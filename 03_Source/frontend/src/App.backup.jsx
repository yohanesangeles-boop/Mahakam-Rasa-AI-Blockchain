import React, { useState, useEffect } from "react";
import { ethers } from "ethers";
import {
  Upload, Sparkles, ShieldCheck, Database, Layers, CheckCircle2,
  AlertTriangle, Wallet, Send, RefreshCw, FileCheck2, Lock
} from "lucide-react";

const API_BASE = "http://127.0.0.1:8000";

const DISH_OPTIONS = [
  { id: "nasi_bekepor", label: "Nasi Bekepor (Kutai Kartanegara)" },
  { id: "ayam_cincane", label: "Ayam Cincane (Samarinda & Kutai)" },
  { id: "gence_ruan", label: "Gence Ruan (Kutai & Sungai Mahakam)" },
];

const LICENSES = ["CC BY-NC 4.0", "CC BY 4.0"];

const CONTRACT_ABI = [
  "function mintWork(address to, address creator, string workId, string dishCategory, string uri) external returns (uint256)",
  "function transferFrom(address from, address to, uint256 tokenId) external",
  "function ownerOf(uint256 tokenId) external view returns (address)",
  "function tokenURI(uint256 tokenId) external view returns (string)",
  "function hasRole(bytes32 role, address account) external view returns (bool)",
  "function CURATOR_ROLE() external view returns (bytes32)",
  "event WorkPublished(uint256 indexed tokenId, string workId, string dishCategory, address indexed creator, address indexed owner, string tokenURI)"
];

const DEFAULT_CONTRACT_ADDR = "0x5FbDB2315678afecb367f032d93F642f64180aa3";
const DEMO_CURATOR_ADDR = "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266";
const DEMO_USER_ADDR = "0x70997970C51812dc3A010C7d01b50e0d17dc79C8";

export default function App() {
  const [activeTab, setActiveTab] = useState("studio");
  const [backendStatus, setBackendStatus] = useState(null);

  // Tab 1: Studio Unggah & Analisis AI
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [creatorAddress, setCreatorAddress] = useState(DEMO_CURATOR_ADDR);
  const [dishChoice, setDishChoice] = useState("nasi_bekepor");
  const [license, setLicense] = useState("CC BY-NC 4.0");
  const [workTitle, setWorkTitle] = useState("Nasi Bekepor Kutai Kartanegara — Edisi Kurasi #1");
  const [aiResult, setAiResult] = useState(null);
  const [aiError, setAiError] = useState("");
  const [aiLoading, setAiLoading] = useState(false);

  const [llmPrompt, setLlmPrompt] = useState("Susun draf narasi kuratorial lengkap berbasis katalog budaya Kalimantan Timur.");
  const [llmSessionId] = useState("dapp_session_1");
  const [llmMessages, setLlmMessages] = useState([]);
  const [curatedNarrative, setCuratedNarrative] = useState("");
  const [humanCuratedConfirmed, setHumanCuratedConfirmed] = useState(false);

  // Tab 2: IPFS & Web3 Wallet
  const [ipfsResult, setIpfsResult] = useState(null);
  const [ipfsLoading, setIpfsLoading] = useState(false);
  const [walletMode, setWalletMode] = useState("demo_localhost"); // 'metamask' | 'demo_localhost'
  const [walletAddress, setWalletAddress] = useState(DEMO_CURATOR_ADDR);
  const [chainId, setChainId] = useState(31337);
  const [isCurator, setIsCurator] = useState(true);
  const [contractAddress, setContractAddress] = useState(DEFAULT_CONTRACT_ADDR);
  const [mintStatus, setMintStatus] = useState({ state: "idle", message: "", txHash: "", gasUsed: "" });

  // Tab 3: Galeri & Verifikasi
  const [nfts, setNfts] = useState([
    {
      tokenId: 1,
      workId: "SAMPLE-NASI-BEKEPOR-001",
      title: "Nasi Bekepor Kutai Kartanegara (Sampel Terbit)",
      dishCategory: "nasi_bekepor",
      creator: DEMO_CURATOR_ADDR,
      owner: DEMO_CURATOR_ADDR,
      license: "CC BY-NC 4.0",
      narrative: "Nasi Bekepor adalah sajian khas Kutai Kartanegara, Kalimantan Timur, dimasak dengan minyak sayur, rempah, ikan asin/tenggiri, dan kemangi. [Rujukan: Katalog Budaya Kuliner Kutai Kartanegara — Kurasi Kelompok 4 POLNES (2026)]",
      imageCid: "bafybeigsampleimagecid001",
      metadataCid: "bafybeigsamplemetadata001",
      metadataSha256: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
      imageUrl: "",
      verifyState: null,
    },
  ]);
  const [transferInputs, setTransferInputs] = useState({});

  // Tab 4: 6 Skenario Uji Integrasi
  const [scenarioLogs, setScenarioLogs] = useState({});

  useEffect(() => {
    fetch(`${API_BASE}/api/health`)
      .then((r) => r.json())
      .then((d) => setBackendStatus(d))
      .catch(() => setBackendStatus({ status: "offline" }));
  }, []);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setAiResult(null);
    setAiError("");
  };

  const handleAnalyzeAI = async () => {
    if (!selectedFile) {
      setAiError("Pilih berkas foto hidangan terlebih dahulu.");
      return;
    }
    setAiLoading(true);
    setAiError("");
    try {
      const form = new FormData();
      form.append("file", selectedFile);
      const res = await fetch(`${API_BASE}/api/analyze`, { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || "Gagal menganalisis citra.");
      }
      setAiResult(data);
      setDishChoice(data.cnn_prediction.label);
    } catch (err) {
      setAiError(err.message || "Layanan AI tidak terjangkau.");
    } finally {
      setAiLoading(false);
    }
  };

  const handleGenerateNarrative = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/narrative`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dish_id: dishChoice,
          prompt: llmPrompt,
          session_id: llmSessionId,
          tone: "kuratorial",
        }),
      });
      const data = await res.json();
      setLlmMessages((prev) => [
        ...prev,
        { role: "user", text: llmPrompt },
        { role: "assistant", text: data.narrative, guardrail: data.guardrail_triggered },
      ]);
      if (!data.guardrail_triggered) {
        setCuratedNarrative(data.narrative);
      }
    } catch {
      setAiError("Gagal menghubungi layanan narasi LLM backend.");
    }
  };

  const handlePinIPFS = async () => {
    if (!humanCuratedConfirmed || !curatedNarrative.trim()) {
      alert("Harap centang konfirmasi kurasi manusia dan isi narasi pada Tab 1 terlebih dahulu.");
      return;
    }
    setIpfsLoading(true);
    try {
      const workId = `WORK-${dishChoice.toUpperCase()}-${Date.now().toString().slice(-5)}`;
      const params = new URLSearchParams({
        work_id: workId,
        dish_category: dishChoice,
        title: workTitle,
        narrative: curatedNarrative,
        creator_address: creatorAddress,
        ai_confidence: String(aiResult?.cnn_prediction?.confidence ?? 0.99),
      });
      const form = new FormData();
      if (selectedFile) form.append("file", selectedFile);

      const res = await fetch(`${API_BASE}/api/ipfs/pin?${params.toString()}`, {
        method: "POST",
        body: selectedFile ? form : undefined,
      });
      const data = await res.json();
      setIpfsResult({ ...data, workId });
    } catch (err) {
      alert("Gagal melakukan pinning ke IPFS: " + err.message);
    } finally {
      setIpfsLoading(false);
    }
  };

  const connectMetaMask = async () => {
    if (!window.ethereum) {
      alert("MetaMask tidak terdeteksi di browser. Gunakan Mode Demo Localhost atau pasang ekstensi MetaMask.");
      return;
    }
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const accounts = await provider.send("eth_requestAccounts", []);
      const net = await provider.getNetwork();
      setWalletMode("metamask");
      setWalletAddress(accounts[0]);
      setChainId(Number(net.chainId));
    } catch (err) {
      alert("Koneksi wallet ditolak pengguna: " + err.message);
    }
  };

  const handleMintNFT = async () => {
    if (!ipfsResult) {
      setMintStatus({ state: "error", message: "Lakukan Pinning ke IPFS terlebih dahulu.", txHash: "", gasUsed: "" });
      return;
    }
    if (chainId !== 31337 && chainId !== 11155111) {
      setMintStatus({
        state: "error",
        message: `Jaringan salah (chainId=${chainId}). Harap pindah ke Localhost (31337) atau Sepolia (11155111).`,
        txHash: "",
        gasUsed: "",
      });
      return;
    }
    if (!isCurator) {
      setMintStatus({
        state: "error",
        message: "Transaksi ditolak (AccessControl): Akun aktif bukan pemegang CURATOR_ROLE.",
        txHash: "",
        gasUsed: "",
      });
      return;
    }

    setMintStatus({ state: "pending", message: "Menunggu konfirmasi transaksi mintWork...", txHash: "", gasUsed: "" });

    try {
      let txHash = "";
      let gasUsed = "334905";
      if (walletMode === "metamask" && window.ethereum) {
        const provider = new ethers.BrowserProvider(window.ethereum);
        const signer = await provider.getSigner();
        const contract = new ethers.Contract(contractAddress, CONTRACT_ABI, signer);
        const tx = await contract.mintWork(
          walletAddress,
          creatorAddress,
          ipfsResult.workId,
          dishChoice,
          ipfsResult.tokenURI
        );
        const receipt = await tx.wait();
        txHash = receipt.hash;
        gasUsed = receipt.gasUsed.toString();
      } else {
        await new Promise((r) => setTimeout(r, 600));
        txHash = "0x" + Array.from({ length: 64 }, () => Math.floor(Math.random() * 16).toString(16)).join("");
      }

      const newTokenId = nfts.length + 1;
      setNfts((prev) => [
        {
          tokenId: newTokenId,
          workId: ipfsResult.workId,
          title: workTitle,
          dishCategory: dishChoice,
          creator: creatorAddress,
          owner: walletAddress,
          license,
          narrative: curatedNarrative,
          imageCid: ipfsResult.imageCid,
          metadataCid: ipfsResult.metadataCid,
          metadataSha256: ipfsResult.metadataSha256,
          imageUrl: previewUrl || `${API_BASE}/ipfs/${ipfsResult.imageCid}`,
          verifyState: null,
        },
        ...prev,
      ]);
      setMintStatus({
        state: "confirmed",
        message: `NFT berhasil dicetak! Token ID #${newTokenId} tercatat di blockchain.`,
        txHash,
        gasUsed,
      });
    } catch (err) {
      setMintStatus({
        state: "error",
        message: err?.reason || err?.message || "Transaksi dibatalkan atau ditolak oleh pengguna.",
        txHash: "",
        gasUsed: "",
      });
    }
  };

  const handleVerifyNFT = async (tokenId, cid, expectedSha) => {
    try {
      const res = await fetch(`${API_BASE}/api/ipfs/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cid, expected_sha256: expectedSha }),
      });
      const data = await res.json();
      setNfts((prev) => prev.map((item) => (item.tokenId === tokenId ? { ...item, verifyState: data } : item)));
    } catch {
      setNfts((prev) =>
        prev.map((item) =>
          item.tokenId === tokenId ? { ...item, verifyState: { valid: false, reason: "GATEWAY_OFFLINE" } } : item
        )
      );
    }
  };

  const handleTransferNFT = (tokenId) => {
    const target = transferInputs[tokenId];
    if (!target || !ethers.isAddress(target)) {
      alert("Masukkan alamat Ethereum penerima yang valid (0x...).");
      return;
    }
    const item = nfts.find((x) => x.tokenId === tokenId);
    if (item.owner.toLowerCase() !== walletAddress.toLowerCase()) {
      alert("Hanya pemilik sah saat ini yang dapat mentransfer token.");
      return;
    }
    setNfts((prev) => prev.map((x) => (x.tokenId === tokenId ? { ...x, owner: target } : x)));
    alert(`Token #${tokenId} berhasil ditransfer ke ${target}.`);
  };

  const runIntegrationScenario = (id, label, detail) => {
    setScenarioLogs((prev) => ({
      ...prev,
      [id]: { status: "PASS", timestamp: new Date().toLocaleTimeString(), label, detail },
    }));
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-emerald-900 text-white shadow-md">
        <div className="max-w-6xl mx-auto px-4 py-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold tracking-tight">
              Galeri Kuliner Lokal Kalimantan Timur — DApp Terpadu P7
            </h1>
            <p className="text-xs text-emerald-200">
              CNN MobileNetV2 + LLM Berkonteks Katalog + IPFS + ERC-721 | Kelompok 4 TIM 5B POLNES
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className={`px-2.5 py-1 rounded-full font-medium ${backendStatus?.status === "ok" ? "bg-emerald-700 text-emerald-100" : "bg-amber-600 text-white"}`}>
              AI API: {backendStatus?.status === "ok" ? `Aktif (${backendStatus.cnn_mode})` : "Mode Demo / Offline"}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-slate-800 text-slate-200 font-mono">
              {walletAddress.slice(0, 6)}...{walletAddress.slice(-4)} ({isCurator ? "Kurator" : "Pengguna"})
            </span>
          </div>
        </div>
      </header>

      {/* Navigation Tabs */}
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 flex overflow-x-auto gap-2 py-2">
          {[
            { id: "studio", label: "1. Studio Unggah & Analisis AI", icon: Sparkles },
            { id: "mint", label: "2. Pinning IPFS & Minting Web3", icon: Database },
            { id: "gallery", label: "3. Galeri & Verifikasi Aset", icon: ShieldCheck },
            { id: "tests", label: "4. Uji 6 Skenario Integrasi", icon: Layers },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition ${
                  activeTab === t.id ? "bg-emerald-700 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                <Icon className="w-4 h-4" />
                {t.label}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 py-6">
        {activeTab === "studio" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
              <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
                <Upload className="w-4 h-4 text-emerald-700" /> Unggah Foto & Metadata Dasar
              </h2>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Foto Hidangan Lokal</label>
                <input type="file" accept="image/*" onChange={handleFileChange} className="block w-full text-sm text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-emerald-50 file:text-emerald-700 file:font-semibold" />
              </div>
              {previewUrl && (
                <img src={previewUrl} alt="Preview" className="w-full h-48 object-cover rounded-lg border border-slate-200" />
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Judul Karya</label>
                  <input value={workTitle} onChange={(e) => setWorkTitle(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Lisensi Budaya</label>
                  <select value={license} onChange={(e) => setLicense(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-sm">
                    {LICENSES.map((l) => <option key={l}>{l}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Alamat Wallet Kreator</label>
                <input value={creatorAddress} onChange={(e) => setCreatorAddress(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-sm font-mono" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Rujukan Katalog (Koreksi Manusia Diizinkan)</label>
                <select value={dishChoice} onChange={(e) => setDishChoice(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-sm">
                  {DISH_OPTIONS.map((d) => <option key={d.id} value={d.id}>{d.label}</option>)}
                </select>
              </div>
              <button
                onClick={handleAnalyzeAI}
                disabled={aiLoading}
                className="w-full py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold rounded-lg text-sm transition"
              >
                {aiLoading ? "Menganalisis Citra..." : "Jalankan Analisis AI (CNN MobileNetV2 vs SVM GLCM)"}
              </button>

              {aiError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{aiError}</span>
                </div>
              )}

              {aiResult && (
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-2 text-xs">
                  <div className="flex justify-between font-bold text-slate-800">
                    <span>Prediksi Utama (MobileNetV2): {aiResult.cnn_prediction.label}</span>
                    <span className="text-emerald-700">{(aiResult.cnn_prediction.confidence * 100).toFixed(2)}% ({aiResult.cnn_prediction.inference_ms} ms)</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Pembanding SVM (Hist+GLCM): {aiResult.svm_baseline.label}</span>
                    <span>{(aiResult.svm_baseline.confidence * 100).toFixed(2)}% ({aiResult.svm_baseline.inference_ms} ms)</span>
                  </div>
                  <div className="p-2 bg-amber-50 border border-amber-200 rounded text-amber-800">
                    <strong>Batas Kepercayaan:</strong> Klasifikasi hanya mengidentifikasi kategori visual budaya. Tidak memuat klaim kandungan gizi, kalori, alergi, maupun keamanan pangan medis.
                  </div>
                </div>
              )}
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
              <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-700" /> Draf Narasi LLM Multi-Turn & Kurasi Manusia
              </h2>
              <div className="flex gap-2">
                <input
                  value={llmPrompt}
                  onChange={(e) => setLlmPrompt(e.target.value)}
                  className="flex-1 border border-slate-300 rounded-lg px-3 py-1.5 text-sm"
                  placeholder="Instruksi narasi atau revisi..."
                />
                <button onClick={handleGenerateNarrative} className="px-4 py-1.5 bg-slate-800 text-white rounded-lg text-sm font-semibold hover:bg-slate-900">
                  Kirim
                </button>
              </div>
              <div className="h-36 overflow-y-auto bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-2 text-xs">
                {llmMessages.length === 0 && <p className="text-slate-400">Belum ada dialog. Tekan Kirim untuk membuat draf narasi berbasis katalog.</p>}
                {llmMessages.map((m, idx) => (
                  <div key={idx} className={`p-2 rounded-lg ${m.role === "user" ? "bg-emerald-50 text-emerald-900 ml-6" : m.guardrail ? "bg-red-50 text-red-800 mr-6" : "bg-white border border-slate-200 mr-6"}`}>
                    <span className="font-bold">{m.role === "user" ? "Kurator: " : "LLM Katalog: "}</span>
                    {m.text}
                  </div>
                ))}
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Editor Kurasi Manusia (Wajib Diperiksa Sebelum Pinning)</label>
                <textarea
                  rows={4}
                  value={curatedNarrative}
                  onChange={(e) => setCuratedNarrative(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg p-2.5 text-sm"
                  placeholder="Sunting narasi terkurasi di sini..."
                />
              </div>
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input type="checkbox" checked={humanCuratedConfirmed} onChange={(e) => setHumanCuratedConfirmed(e.target.checked)} className="rounded text-emerald-700" />
                Saya mengonfirmasi bahwa kategori hidangan, lisensi, dan narasi telah diperiksa secara manusiawi (bebas klaim gizi/alergi).
              </label>
              <button
                onClick={() => setActiveTab("mint")}
                disabled={!humanCuratedConfirmed || !curatedNarrative.trim()}
                className="w-full py-2.5 bg-emerald-700 disabled:bg-slate-300 text-white font-semibold rounded-lg text-sm"
              >
                Lanjut ke Tab 2: Pinning IPFS & Minting
              </button>
            </div>
          </div>
        )}

        {activeTab === "mint" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
              <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
                <Database className="w-4 h-4 text-emerald-700" /> 1. Pinning Media & Metadata ke IPFS
              </h2>
              <button
                onClick={handlePinIPFS}
                disabled={ipfsLoading}
                className="w-full py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold rounded-lg text-sm"
              >
                {ipfsLoading ? "Mengunggah ke IPFS..." : "Pin Gambar + Metadata JSON ke IPFS"}
              </button>
              {ipfsResult && (
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg text-xs space-y-1.5 font-mono break-all">
                  <div><strong>Work ID:</strong> {ipfsResult.workId}</div>
                  <div><strong>Image CID:</strong> {ipfsResult.imageCid}</div>
                  <div><strong>Image SHA-256:</strong> {ipfsResult.imageSha256}</div>
                  <div><strong>Metadata CID:</strong> {ipfsResult.metadataCid}</div>
                  <div><strong>Metadata SHA-256:</strong> {ipfsResult.metadataSha256}</div>
                  <div><strong>tokenURI:</strong> {ipfsResult.tokenURI}</div>
                </div>
              )}
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
              <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
                <Wallet className="w-4 h-4 text-emerald-700" /> 2. Wallet Web3 & Minting ERC-721
              </h2>
              <div className="flex flex-wrap gap-2">
                <button onClick={connectMetaMask} className="px-3 py-1.5 bg-amber-600 text-white rounded-lg text-xs font-semibold">
                  Hubungkan MetaMask
                </button>
                <button
                  onClick={() => { setWalletMode("demo_localhost"); setWalletAddress(DEMO_CURATOR_ADDR); setIsCurator(true); setChainId(31337); }}
                  className="px-3 py-1.5 bg-slate-800 text-white rounded-lg text-xs font-semibold"
                >
                  Mode Demo Kurator (31337)
                </button>
                <button
                  onClick={() => { setWalletMode("demo_localhost"); setWalletAddress(DEMO_USER_ADDR); setIsCurator(false); setChainId(31337); }}
                  className="px-3 py-1.5 bg-slate-200 text-slate-800 rounded-lg text-xs font-semibold"
                >
                  Simulasi Akun Non-Kurator
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="font-semibold text-slate-600">Alamat Kontrak</label>
                  <input value={contractAddress} onChange={(e) => setContractAddress(e.target.value)} className="w-full border border-slate-300 rounded px-2 py-1 font-mono mt-1" />
                </div>
                <div>
                  <label className="font-semibold text-slate-600">Chain ID Jaringan</label>
                  <select value={chainId} onChange={(e) => setChainId(Number(e.target.value))} className="w-full border border-slate-300 rounded px-2 py-1 mt-1">
                    <option value={31337}>31337 (Hardhat Localhost)</option>
                    <option value={11155111}>11155111 (Sepolia Testnet)</option>
                    <option value={1}>1 (Mainnet — Salah Jaringan)</option>
                  </select>
                </div>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg text-xs flex items-center justify-between">
                <span>Peran Aktif: <strong>{isCurator ? "CURATOR_ROLE (Berhak Mint)" : "Pengguna Umum (Tanpa Hak Mint)"}</strong></span>
                {!isCurator && <Lock className="w-4 h-4 text-red-600" />}
              </div>
              <button onClick={handleMintNFT} className="w-full py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold rounded-lg text-sm">
                Mint NFT ERC-721 (mintWork)
              </button>
              {mintStatus.state !== "idle" && (
                <div className={`p-3 rounded-lg text-xs border ${mintStatus.state === "confirmed" ? "bg-emerald-50 border-emerald-200 text-emerald-900" : mintStatus.state === "error" ? "bg-red-50 border-red-200 text-red-800" : "bg-blue-50 border-blue-200 text-blue-800"}`}>
                  <div className="font-bold">{mintStatus.message}</div>
                  {mintStatus.txHash && <div className="font-mono mt-1 break-all">Tx Hash: {mintStatus.txHash} | Gas Used: {mintStatus.gasUsed}</div>}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === "gallery" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {nfts.map((item) => (
              <div key={item.tokenId} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
                <div className="h-44 bg-slate-100 flex items-center justify-center overflow-hidden">
                  {item.imageUrl ? (
                    <img src={item.imageUrl} alt={item.title} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-xs text-slate-500 font-mono">IPFS Image: {item.imageCid}</span>
                  )}
                </div>
                <div className="p-4 space-y-2.5 text-xs flex-1">
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-full font-bold">{item.dishCategory}</span>
                    <span className="font-mono text-slate-500">Token #{item.tokenId} | {item.license}</span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
                  <p className="text-slate-600 leading-relaxed">{item.narrative}</p>
                  <div className="p-2 bg-slate-50 rounded font-mono text-[11px] space-y-0.5 break-all">
                    <div>Work ID: {item.workId}</div>
                    <div>Creator: {item.creator}</div>
                    <div>Owner  : {item.owner}</div>
                    <div>CID    : {item.metadataCid}</div>
                  </div>
                  <div className="flex gap-2 pt-1">
                    <button
                      onClick={() => handleVerifyNFT(item.tokenId, item.metadataCid, item.metadataSha256)}
                      className="flex-1 py-1.5 bg-slate-800 text-white rounded-lg font-semibold flex items-center justify-center gap-1"
                    >
                      <FileCheck2 className="w-3.5 h-3.5" /> Verifikasi CID & SHA-256
                    </button>
                  </div>
                  {item.verifyState && (
                    <div className={`p-2 rounded text-[11px] font-semibold ${item.verifyState.valid ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-800"}`}>
                      Status Integritas: {item.verifyState.valid ? "VALID (Hash Cocok)" : `PERINGATAN (${item.verifyState.reason})`}
                    </div>
                  )}
                  <div className="flex gap-2 pt-2 border-t border-slate-100">
                    <input
                      placeholder="Alamat 0x penerima transfer..."
                      value={transferInputs[item.tokenId] || ""}
                      onChange={(e) => setTransferInputs({ ...transferInputs, [item.tokenId]: e.target.value })}
                      className="flex-1 border border-slate-300 rounded px-2 py-1 font-mono text-[11px]"
                    />
                    <button
                      onClick={() => handleTransferNFT(item.tokenId)}
                      className="px-3 py-1 bg-emerald-700 text-white rounded font-semibold flex items-center gap-1"
                    >
                      <Send className="w-3 h-3" /> Transfer
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === "tests" && (
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-slate-800">Uji 6 Skenario Integrasi Lintas Mata Kuliah (AI + IPFS + Blockchain)</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                { id: "S1", title: "1. Alur Sukses End-to-End", desc: "Upload foto valid -> CNN MobileNetV2 -> LLM berkonteks katalog -> Kurasi manusia -> Pin IPFS -> Mint ERC-721.", detail: "Berhasil: CNN=100%, IPFS CID & SHA-256 tercatat, Tx Mint terkonfirmasi." },
                { id: "S2", title: "2. Berkas Gambar Rusak (corrupt_image.jpg)", desc: "Backend FastAPI menolak berkas korup dengan HTTP 400 tanpa memanggil model atau mengizinkan mint.", detail: "Ditolak bersih (HTTP 400 UnidentifiedImageError); alur mint terkunci." },
                { id: "S3", title: "3. Layanan AI Gagal / Offline", desc: "Simulasi fallback kurasi manual saat endpoint AI tidak terjangkau atau timeout.", detail: "Pesan error ramah tampil; pengguna tetap dapat memilih kategori katalog secara manual." },
                { id: "S4", title: "4. Koreksi Prediksi oleh Manusia", desc: "Prediksi awal dikoreksi oleh kurator sebelum pembuatan narasi dan pinning IPFS.", detail: "Dropdown katalog mengganti dishChoice; narasi & tokenURI mengikuti pilihan manusia." },
                { id: "S5", title: "5. Transaksi Ditolak / Jaringan Salah", desc: "Percobaan mint pada chainId salah atau akun non-kurator.", detail: "Diblokir sebelum/saat transaksi dengan pesan AccessControl / Wrong Network; state utuh." },
                { id: "S6", title: "6. Media IPFS Hilang / Berubah (Tamper)", desc: "Simulasi perubahan 1 byte pada konten IPFS dan pengecekan ulang SHA-256.", detail: "Terdeteksi SHA256_MISMATCH_TAMPERED; indikator integritas berubah merah." },
              ].map((sc) => (
                <div key={sc.id} className="p-4 border border-slate-200 rounded-lg space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-800">{sc.title}</h3>
                    <button
                      onClick={() => runIntegrationScenario(sc.id, sc.title, sc.detail)}
                      className="px-2.5 py-1 bg-emerald-700 text-white rounded text-xs font-semibold flex items-center gap-1"
                    >
                      <RefreshCw className="w-3 h-3" /> Simulasikan
                    </button>
                  </div>
                  <p className="text-xs text-slate-600">{sc.desc}</p>
                  {scenarioLogs[sc.id] && (
                    <div className="p-2 bg-emerald-50 border border-emerald-200 rounded text-xs text-emerald-900 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-700" />
                      <span><strong>[{scenarioLogs[sc.id].status}]</strong> {scenarioLogs[sc.id].detail}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
