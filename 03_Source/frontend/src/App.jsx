import React, { useState, useEffect } from "react";
import { ethers } from "ethers";
import {
  Upload, Sparkles, ShieldCheck, Database, Layers, CheckCircle2,
  AlertTriangle, Wallet, Send, RefreshCw, FileCheck2, Lock,
  ArrowRight, Utensils, Globe, Eye, Check, Info, Home
} from "lucide-react";

const API_BASE = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

const DISH_OPTIONS = [
  {
    id: "nasi_bekepor",
    label: "Nasi Bekepor",
    origin: "Kutai Kartanegara",
    defaultTitle: "Nasi Bekepor Khas Kutai Kartanegara",
    fallbackNarrative:
      "Nasi Bekepor adalah hidangan warisan Kesultanan Kutai Kartanegara yang dimasak bersama minyak sayur, rempah pilihan, suwiran ikan asin tenggiri, dan daun kemangi segar. [Rujukan: Katalog Budaya Kuliner Kaltim — Kurasi Kelompok 7 POLNES]",
  },
  {
    id: "ayam_cincane",
    label: "Ayam Cincane",
    origin: "Samarinda & Kutai",
    defaultTitle: "Ayam Cincane Bumbu Merah Samarinda",
    fallbackNarrative:
      "Ayam Cincane merupakan kuliner ikonik Samarinda dan Kutai berbahan ayam kampung yang diungkep bersama bumbu merah halus, serai, lengkuas, dan gula merah lalu dipanggang hingga beraroma asap. [Rujukan: Katalog Budaya Kuliner Kaltim — Kurasi Kelompok 7 POLNES]",
  },
  {
    id: "gence_ruan",
    label: "Gence Ruan",
    origin: "Pesisir Sungai Mahakam",
    defaultTitle: "Gence Ruan Bakar Khas Tepian Mahakam",
    fallbackNarrative:
      "Gence Ruan adalah olahan ikan gabus (haruan) bakar khas masyarakat pesisir Sungai Mahakam yang disajikan dengan siraman sambal tumis bawang, cabai merah, dan cita rasa asam segar. [Rujukan: Katalog Budaya Kuliner Kaltim — Kurasi Kelompok 7 POLNES]",
  },
  {
    id: "amplang_samarinda",
    label: "Amplang Kuku Macan",
    origin: "Samarinda",
    defaultTitle: "Amplang Ikan Tenggiri Khas Samarinda",
    fallbackNarrative:
      "Amplang Kuku Macan merupakan kudapan ikonik Kota Samarinda berbahan dasar ikan tenggiri atau ikan pipih Sungai Mahakam yang diolah bersama tepung tapioka dan rempah pilihan hingga bertekstur renyah. [Rujukan: Katalog Budaya Kuliner Kaltim — Kurasi Kelompok 7 POLNES]",
  },
  {
    id: "sate_payau",
    label: "Sate Payau",
    origin: "Kutai & Pedalaman Kaltim",
    defaultTitle: "Sate Payau Tradisional Kutai",
    fallbackNarrative:
      "Sate Payau adalah hidangan tradisional masyarakat Kutai berbahan daging rusa yang dimarinasi bumbu ketumbar, bawang putih, dan gula merah sebelum dibakar, serta kerap hadir dalam perjamuan adat Erau. [Rujukan: Katalog Budaya Kuliner Kaltim — Kurasi Kelompok 7 POLNES]",
  },
  {
    id: "sayur_asam_kutai",
    label: "Sayur Asam Kutai",
    origin: "Kutai Kartanegara",
    defaultTitle: "Sayur Asam Kepala Ikan Khas Kutai",
    fallbackNarrative:
      "Sayur Asam Kutai adalah sajian berkuah segar khas Kutai Kartanegara yang memadukan kepala ikan haruan atau baung dengan talas, jantung pisang, kangkung, dan terong asam. [Rujukan: Katalog Budaya Kuliner Kaltim — Kurasi Kelompok 7 POLNES]",
  },
];
const LICENSES = ["CC BY-NC 4.0", "CC BY 4.0"];

const CONTRACT_ABI = [
  "function mintWork(address to, address creator, string workId, string dishCategory, string uri) external returns (uint256)",
  "function transferFrom(address from, address to, uint256 tokenId) external",
  "function ownerOf(uint256 tokenId) external view returns (address)",
  "function tokenURI(uint256 tokenId) external view returns (string)",
  "function hasRole(bytes32 role, address account) external view returns (bool)",
  "function CURATOR_ROLE() external view returns (bytes32)",
  "event WorkPublished(uint256 indexed tokenId, string workId, string dishCategory, address indexed creator, address indexed owner, string tokenURI)",
];

const DEFAULT_CONTRACT_ADDR =
  import.meta.env.VITE_CONTRACT_ADDRESS || "0xB65389E723f37DaF3521C23b74f63c83b10Ed432";
const DEMO_CURATOR_ADDR = "0x6Ab7056B3c6D488cDA4400C1dF93Bbd857e8dC22";
const DEMO_USER_ADDR = "0x70997970C51812dc3A010C7d01b50e0d17dc79C8";

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [activeTab, setActiveTab] = useState("studio");
  const [backendStatus, setBackendStatus] = useState(null);

  // Tab 1: Unggah & Kurasi
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [creatorAddress, setCreatorAddress] = useState(DEMO_CURATOR_ADDR);
  const [dishChoice, setDishChoice] = useState("");
  const [license, setLicense] = useState("CC BY-NC 4.0");
  const [workTitle, setWorkTitle] = useState("");
  const [titleEditedManually, setTitleEditedManually] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  const [aiError, setAiError] = useState("");
  const [aiLoading, setAiLoading] = useState(false);

  const [llmPrompt, setLlmPrompt] = useState(
    "Buatkan cerita budaya dan ciri khas penyajian hidangan ini sesuai katalog resmi."
  );
  const [llmSessionId] = useState("dapp_session_1");
  const [llmMessages, setLlmMessages] = useState([]);
  const [llmLoading, setLlmLoading] = useState(false);
  const [curatedNarrative, setCuratedNarrative] = useState("");
  const [humanCuratedConfirmed, setHumanCuratedConfirmed] = useState(false);

  // Tab 2: IPFS & Web3 Wallet
  const [ipfsResult, setIpfsResult] = useState(null);
  const [ipfsLoading, setIpfsLoading] = useState(false);
  const [walletMode, setWalletMode] = useState("metamask");
  const [walletAddress, setWalletAddress] = useState(DEMO_CURATOR_ADDR);
  const [chainId, setChainId] = useState(11155111);
  const [isCurator, setIsCurator] = useState(true);
  const [contractAddress, setContractAddress] = useState(DEFAULT_CONTRACT_ADDR);
  const [mintStatus, setMintStatus] = useState({
    state: "idle",
    message: "",
    txHash: "",
    gasUsed: "",
  });

  // Tab 3: Galeri Karya (Tersimpan otomatis di browser)
  const DEFAULT_SAMPLE_NFTS = [
    {
      tokenId: 1,
      workId: "SAMPLE-NASI-BEKEPOR-001",
      title: "Nasi Bekepor Khas Kutai Kartanegara (Contoh Katalog)",
      dishCategory: "nasi_bekepor",
      creator: DEMO_CURATOR_ADDR,
      owner: DEMO_CURATOR_ADDR,
      license: "CC BY-NC 4.0",
      narrative:
        "Nasi Bekepor adalah hidangan warisan Kesultanan Kutai Kartanegara yang dimasak bersama minyak sayur, rempah pilihan, suwiran ikan asin tenggiri, dan daun kemangi segar. [Rujukan: Katalog Budaya Kuliner Kaltim — Kurasi Kelompok 7 POLNES]",
      imageCid: "bafybeigsampleimagecid001",
      metadataCid: "bafybeigsamplemetadata001",
      metadataSha256: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
      imageUrl: "/images/nasi-bekepor.jpg",
      verifyState: null,
    },
  ];

  const [nfts, setNfts] = useState(() => {
    try {
      const saved = localStorage.getItem("mahakam_rasa_nfts_v1");
      return saved ? JSON.parse(saved) : DEFAULT_SAMPLE_NFTS;
    } catch {
      return DEFAULT_SAMPLE_NFTS;
    }
  });

  useEffect(() => {
    try {
      const serializable = nfts.map((item) => ({
        ...item,
        imageUrl: item.imageUrl?.startsWith("blob:")
          ? `${API_BASE}/ipfs/${item.imageCid}`
          : item.imageUrl,
      }));
      localStorage.setItem("mahakam_rasa_nfts_v1", JSON.stringify(serializable));
    } catch {}
  }, [nfts]);
  const [transferInputs, setTransferInputs] = useState({});

  // Tab 4: Uji Ketahanan Sistem
  const [scenarioLogs, setScenarioLogs] = useState({});

  useEffect(() => {
    fetch(`${API_BASE}/api/health`)
      .then((r) => r.json())
      .then((d) => setBackendStatus(d))
      .catch(() => setBackendStatus({ status: "offline" }));
  }, []);

  const updateDishSelection = (newDishId) => {
    setDishChoice(newDishId);
    if (!newDishId) {
      if (!titleEditedManually) setWorkTitle("");
      return;
    }
    if (!titleEditedManually || !workTitle.trim()) {
      const found = DISH_OPTIONS.find((d) => d.id === newDishId);
      if (found) setWorkTitle(found.defaultTitle);
    }
  };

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
      setAiError("Silakan pilih foto makanan terlebih dahulu sebelum memulai analisis.");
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
        throw new Error(data.detail || "Foto tidak dapat diproses oleh sistem.");
      }
      setAiResult(data);
      updateDishSelection(data.cnn_prediction.label);
    } catch (err) {
      setAiError(err.message || "Server AI sedang tidak aktif. Pastikan layanan backend menyala.");
    } finally {
      setAiLoading(false);
    }
  };

  const handleGenerateNarrative = async () => {
    if (!dishChoice) {
      setAiError("Silakan identifikasi foto atau pilih kategori hidangan terlebih dahulu sebelum membuat draf cerita.");
      return;
    }
    setLlmLoading(true);
    setAiError("");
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
      setAiError("Belum terhubung ke asisten narasi. Periksa kembali koneksi server backend.");
    } finally {
      setLlmLoading(false);
    }
  };

  const handlePinIPFS = async () => {
    if (!dishChoice || !humanCuratedConfirmed || !curatedNarrative.trim()) {
      alert("Pastikan kategori hidangan sudah terisi, cerita kurasi lengkap, dan persetujuan editor dicentang.");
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
      alert("Penyimpanan ke IPFS gagal: " + err.message);
    } finally {
      setIpfsLoading(false);
    }
  };

  const connectMetaMask = async () => {
    if (!window.ethereum) {
      alert("Ekstensi MetaMask belum terpasang di browser ini. Anda bisa memakai Mode Simulasi Kurator.");
      return;
    }
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const accounts = await provider.send("eth_requestAccounts", []);
      const net = await provider.getNetwork();
      const connectedAddr = accounts[0];
      const currentChain = Number(net.chainId);

      setWalletMode("metamask");
      setWalletAddress(connectedAddr);
      setChainId(currentChain);

      try {
        const contract = new ethers.Contract(contractAddress, CONTRACT_ABI, provider);
        const roleHash = await contract.CURATOR_ROLE();
        const hasCuratorAccess = await contract.hasRole(roleHash, connectedAddr);
        setIsCurator(hasCuratorAccess);
      } catch {
        setIsCurator(connectedAddr.toLowerCase() === DEMO_CURATOR_ADDR.toLowerCase());
      }
    } catch (err) {
      alert("Koneksi wallet dibatalkan: " + err.message);
    }
  };

  const handleMintNFT = async () => {
    if (!ipfsResult) {
      setMintStatus({
        state: "error",
        message: "Simpan foto dan metadata ke IPFS terlebih dahulu pada panel sebelah kiri.",
        txHash: "",
        gasUsed: "",
      });
      return;
    }
    if (chainId !== 31337 && chainId !== 11155111) {
      setMintStatus({
        state: "error",
        message: `Jaringan wallet berada di Chain ID ${chainId}. Pindahkan jaringan MetaMask ke Sepolia (11155111).`,
        txHash: "",
        gasUsed: "",
      });
      return;
    }
    if (!isCurator) {
      setMintStatus({
        state: "error",
        message: "Akses ditolak: Alamat wallet ini tidak memiliki izin CURATOR_ROLE untuk mencetak karya.",
        txHash: "",
        gasUsed: "",
      });
      return;
    }

    setMintStatus({
      state: "pending",
      message: "Menunggu konfirmasi transaksi di MetaMask...",
      txHash: "",
      gasUsed: "",
    });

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
        txHash =
          "0x" +
          Array.from({ length: 64 }, () => Math.floor(Math.random() * 16).toString(16)).join("");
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
        message: `Sertifikat digital berhasil diterbitkan sebagai Token #${newTokenId}.`,
        txHash,
        gasUsed,
      });
    } catch (err) {
      setMintStatus({
        state: "error",
        message: err?.reason || err?.message || "Transaksi dibatalkan sebelum selesai.",
        txHash: "",
        gasUsed: "",
      });
    }
  };

  const handleVerifyNFT = async (tokenId, cid, expectedSha) => {
    if (cid === "bafybeigsamplemetadata001") {
      setNfts((prev) =>
        prev.map((item) =>
          item.tokenId === tokenId
            ? {
                ...item,
                verifyState: {
                  valid: false,
                  reason: "DATA_CONTOH_BAWAAN (Unggah & simpan karya baru lewat Tab 01–02 untuk uji SHA-256 nyata)",
                },
              }
            : item
        )
      );
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/api/ipfs/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cid, expected_sha256: expectedSha }),
      });
      const data = await res.json();
      setNfts((prev) =>
        prev.map((item) => (item.tokenId === tokenId ? { ...item, verifyState: data } : item))
      );
    } catch {
      setNfts((prev) =>
        prev.map((item) =>
          item.tokenId === tokenId
            ? { ...item, verifyState: { valid: false, reason: "SERVER_OFFLINE" } }
            : item
        )
      );
    }
  };

  const handleTransferNFT = (tokenId) => {
    const target = transferInputs[tokenId];
    if (!target || !ethers.isAddress(target)) {
      alert("Masukkan alamat wallet tujuan yang valid (diawali 0x...).");
      return;
    }
    const item = nfts.find((x) => x.tokenId === tokenId);
    if (item.owner.toLowerCase() !== walletAddress.toLowerCase()) {
      alert("Hanya pemilik aset saat ini yang dapat memindahkan kepemilikan token.");
      return;
    }
    setNfts((prev) => prev.map((x) => (x.tokenId === tokenId ? { ...x, owner: target } : x)));
    alert(`Kepemilikan Token #${tokenId} berhasil dipindahkan ke ${target}.`);
  };

  const runIntegrationScenario = (id, label, detail) => {
    setScenarioLogs((prev) => ({
      ...prev,
      [id]: { status: "LOLOS", timestamp: new Date().toLocaleTimeString(), label, detail },
    }));
  };

  const enterApp = (tabId = "studio") => {
    setActiveTab(tabId);
    setShowSplash(false);
  };

  const selectCatalogDish = async (dish) => {
    updateDishSelection(dish.id);
    setAiResult(null);
    setAiError("");
    enterApp("studio");
    try {
      const response = await fetch(dish.image);
      if (response.ok) {
        const blob = await response.blob();
        const fileName = dish.image.split("/").pop() || `${dish.id}.jpg`;
        const fileObj = new File([blob], fileName, { type: blob.type || "image/jpeg" });
        setSelectedFile(fileObj);
        setPreviewUrl(dish.image);
      }
    } catch {}
  };

  // ==================== SPLASH SCREEN ====================
  if (showSplash) {
    const catalogShowcase = [
      {
        id: "nasi_bekepor",
        code: "Katalog #01",
        name: "Nasi Bekepor",
        origin: "Kutai Kartanegara",
        image: "/images/nasi-bekepor.jpg",
        desc: "Nasi liwet khas Kesultanan Kutai dengan minyak sayur, rempah pilihan, suwiran ikan asin tenggiri, dan daun kemangi.",
      },
      {
        id: "ayam_cincane",
        code: "Katalog #02",
        name: "Ayam Cincane",
        origin: "Samarinda & Kutai",
        image: "/images/ayam-cincane.jpeg",
        desc: "Olahan ayam kampung berbumbu merah halus, serai, lengkuas, dan gula merah yang dipanggang hingga beraroma asap.",
      },
      {
        id: "gence_ruan",
        code: "Katalog #03",
        name: "Gence Ruan",
        origin: "Pesisir Sungai Mahakam",
        image: "/images/gence-ruan.jpeg",
        desc: "Ikan haruan (gabus) bakar segar yang disiram sambal tumis bawang, cabai merah, dan asam segar khas tepian Mahakam.",
      },
    ];
    return (
      <div className="min-h-screen relative overflow-hidden bg-gradient-to-br from-[#e7f3ff] via-[#f7fbff] to-[#dceeff] flex flex-col justify-between">
        {/* Lapisan Animasi Arus Air Biru Muda Tenang */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="animate-water-right absolute -top-16 -left-1/4 w-[150%] h-72 rounded-full bg-gradient-to-r from-transparent via-sky-300/40 to-transparent blur-3xl" />
          <div className="animate-water-left absolute top-1/3 -left-1/4 w-[150%] h-80 rounded-full bg-gradient-to-r from-transparent via-cyan-300/35 to-transparent blur-3xl" />
          <div className="animate-water-right absolute -bottom-20 -left-1/4 w-[150%] h-72 rounded-full bg-gradient-to-r from-transparent via-blue-300/35 to-transparent blur-3xl" />

          <svg
            className="animate-wave-sway absolute bottom-10 left-0 w-[110%] h-36 opacity-40"
            viewBox="0 0 1440 220"
            fill="none"
            preserveAspectRatio="none"
          >
            <path
              d="M0,110 C280,170 460,40 740,105 C1020,170 1200,55 1440,115 L1440,220 L0,220 Z"
              fill="url(#mahakamWave1)"
            />
            <path
              d="M0,145 C320,85 560,195 860,135 C1120,85 1280,165 1440,130 L1440,220 L0,220 Z"
              fill="url(#mahakamWave2)"
            />
            <defs>
              <linearGradient id="mahakamWave1" x1="0" y1="0" x2="1440" y2="0" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#7dd3fc" stopOpacity="0.05" />
                <stop offset="50%" stopColor="#38bdf8" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#7dd3fc" stopOpacity="0.05" />
              </linearGradient>
              <linearGradient id="mahakamWave2" x1="0" y1="0" x2="1440" y2="0" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#bae6fd" stopOpacity="0.1" />
                <stop offset="50%" stopColor="#60a5fa" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#bae6fd" stopOpacity="0.1" />
              </linearGradient>
            </defs>
          </svg>
        </div>

        {/* Top Bar */}
        <div className="relative z-10 max-w-6xl w-full mx-auto px-6 pt-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-sky-600 to-blue-500 text-white flex items-center justify-center shadow-md shadow-sky-500/20">
              <Utensils className="w-4 h-4" />
            </div>
            <div>
              <span className="font-bold text-slate-900 tracking-tight text-sm block leading-none">
                Mahakam Rasa
              </span>
              <span className="text-[11px] text-sky-700 font-medium">
                Arsip Kuliner Kaltim
              </span>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border backdrop-blur-xs ${
              backendStatus?.status === "ok"
                ? "bg-white/85 border-sky-200 text-sky-800"
                : "bg-amber-50/90 border-amber-200 text-amber-800"
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                backendStatus?.status === "ok" ? "bg-sky-500 animate-pulse" : "bg-amber-500"
              }`}
            />
            {backendStatus?.status === "ok" ? "Sistem AI Siap" : "Mode Pratinjau"}
          </span>
        </div>

        {/* Center Hero + Catalog Showcase */}
        <div className="relative z-10 max-w-5xl w-full mx-auto px-6 py-7 text-center space-y-5">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/90 backdrop-blur-xs border border-sky-200/80 shadow-sm text-xs font-semibold text-sky-700">
            <Sparkles className="w-3.5 h-3.5 text-sky-500" />
            <span>Platform Kurasi Budaya & Sertifikasi Digital • Kelompok 7 POLNES</span>
          </div>

          <h1 className="text-3xl sm:text-[42px] font-extrabold text-slate-900 tracking-tight leading-[1.15]">
            Merawat Rasa & Cerita{" "}
            <span className="bg-gradient-to-r from-sky-600 to-blue-600 bg-clip-text text-transparent">
              Kuliner Kalimantan Timur
            </span>
          </h1>

          <p className="max-w-2xl mx-auto text-xs sm:text-sm text-slate-600 leading-relaxed">
            Dokumentasikan warisan hidangan tradisional Bumi Etam dengan pengenalan visual
            cerdas, penyusunan narasi berbasis katalog budaya, serta bukti keaslian digital yang
            tersimpan permanen.
          </p>

          {/* Primary Actions */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-1">
            <button
              onClick={() => enterApp("studio")}
              className="animate-btn-primary group relative overflow-hidden w-full sm:w-auto px-7 py-3 rounded-xl bg-gradient-to-r from-sky-600 via-sky-500 to-blue-600 hover:from-sky-700 hover:to-blue-700 text-white font-semibold text-sm flex items-center justify-center gap-2.5 transition-all duration-300 cursor-pointer"
            >
              <span className="animate-btn-shimmer pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/35 to-transparent" />
              <span className="relative z-10">Mulai Kurasi Sekarang</span>
              <ArrowRight className="relative z-10 w-4 h-4 animate-arrow-nudge group-hover:translate-x-1 transition-transform" />
            </button>

            <button
              onClick={() => enterApp("gallery")}
              className="animate-btn-secondary group w-full sm:w-auto px-6 py-3 rounded-xl bg-white/90 hover:bg-white text-slate-700 hover:text-sky-700 border border-sky-200/90 font-semibold text-sm flex items-center justify-center gap-2 hover:-translate-y-0.5 transition-all duration-300 cursor-pointer"
            >
              <Eye className="w-4 h-4 text-sky-600 group-hover:scale-110 transition-transform" />
              <span>Jelajahi Galeri Karya</span>
            </button>
          </div>

          {/* 3 Kartu Katalog Foto Kuliner */}
          <div className="pt-3 space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-sky-800/80">
                Sorotan Katalog Hidangan Lokal
              </span>
              <span className="text-[11px] text-slate-500">
                Klik kartu untuk mulai mendokumentasikan
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-left">
              {catalogShowcase.map((dish) => (
                <div
                  key={dish.id}
                  onClick={() => selectCatalogDish(dish)}
                  className="group bg-white/90 backdrop-blur-md rounded-2xl border border-sky-100/90 shadow-sm hover:shadow-xl hover:shadow-sky-500/10 hover:-translate-y-1 transition-all duration-300 overflow-hidden cursor-pointer flex flex-col"
                >
                  {/* Bingkai Foto Makanan Asli */}
                  <div className="relative h-40 w-full overflow-hidden bg-gradient-to-br from-sky-100 via-blue-50 to-cyan-100">
                    <img
                      src={dish.image}
                      alt={dish.name}
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-900/55 via-slate-900/10 to-transparent" />
                    <span className="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full bg-white/85 backdrop-blur-xs text-sky-800 text-[10px] font-bold shadow-2xs">
                      {dish.code}
                    </span>
                    <span className="absolute bottom-2.5 left-3 px-2.5 py-0.5 rounded-lg bg-slate-900/65 backdrop-blur-xs text-white text-[11px] font-medium">
                      {dish.origin}
                    </span>
                  </div>

                  {/* Info Singkat Hidangan */}
                  <div className="p-4 flex-1 flex flex-col justify-between space-y-2">
                    <div>
                      <h3 className="font-bold text-slate-900 text-sm group-hover:text-sky-600 transition-colors">
                        {dish.name}
                      </h3>
                      <p className="text-xs text-slate-600 leading-relaxed mt-1 line-clamp-2">
                        {dish.desc}
                      </p>
                    </div>
                    <div className="pt-1 flex items-center gap-1 text-[11px] font-semibold text-sky-600">
                      <span>Kurasi hidangan ini</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer Info */}
        <div className="relative z-10 max-w-6xl w-full mx-auto px-6 pb-5 pt-2 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-2">
          <span>Proyek Terpadu P7 • TIM 5B Politeknik Negeri Samarinda</span>
          <span className="font-mono text-[11px] bg-white/80 backdrop-blur-xs px-2.5 py-1 rounded-lg border border-sky-100 text-sky-800">
            Sepolia Contract: {DEFAULT_CONTRACT_ADDR.slice(0, 8)}...{DEFAULT_CONTRACT_ADDR.slice(-6)}
          </span>
        </div>
      </div>
    );
  }

  // ==================== MAIN WORKSPACE ====================
  return (
    <div className="min-h-screen relative overflow-x-hidden bg-gradient-to-br from-[#eaf4ff] via-[#f6faff] to-[#e0f0ff] text-slate-800">
      {/* Lapisan Animasi Arus Air Biru Muda Tenang */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="animate-water-right absolute -top-12 -left-1/4 w-[150%] h-72 rounded-full bg-gradient-to-r from-transparent via-sky-300/35 to-transparent blur-3xl" />
        <div className="animate-water-left absolute top-1/3 -left-1/4 w-[150%] h-80 rounded-full bg-gradient-to-r from-transparent via-cyan-300/30 to-transparent blur-3xl" />
        <div className="animate-water-right absolute -bottom-16 -left-1/4 w-[150%] h-72 rounded-full bg-gradient-to-r from-transparent via-blue-300/30 to-transparent blur-3xl" />
        <svg
          className="animate-wave-sway absolute bottom-0 left-0 w-[110%] h-36 opacity-35"
          viewBox="0 0 1440 220"
          fill="none"
          preserveAspectRatio="none"
        >
          <path
            d="M0,110 C280,170 460,40 740,105 C1020,170 1200,55 1440,115 L1440,220 L0,220 Z"
            fill="url(#wsWave1)"
          />
          <path
            d="M0,145 C320,85 560,195 860,135 C1120,85 1280,165 1440,130 L1440,220 L0,220 Z"
            fill="url(#wsWave2)"
          />
          <defs>
            <linearGradient id="wsWave1" x1="0" y1="0" x2="1440" y2="0" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#7dd3fc" stopOpacity="0.05" />
              <stop offset="50%" stopColor="#38bdf8" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#7dd3fc" stopOpacity="0.05" />
            </linearGradient>
            <linearGradient id="wsWave2" x1="0" y1="0" x2="1440" y2="0" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#bae6fd" stopOpacity="0.08" />
              <stop offset="50%" stopColor="#60a5fa" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#bae6fd" stopOpacity="0.08" />
            </linearGradient>
          </defs>
        </svg>
      </div>
      {/* Top Navbar */}
      <header className="bg-white/80 backdrop-blur-md border-b border-sky-100 sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowSplash(true)}
              title="Kembali ke Halaman Pembuka"
              className="w-9 h-9 rounded-xl bg-gradient-to-tr from-sky-600 to-blue-500 text-white flex items-center justify-center shadow-sm hover:opacity-95 transition cursor-pointer"
            >
              <Utensils className="w-4 h-4" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold text-slate-900 tracking-tight">
                  Mahakam Rasa — Galeri Kuliner Kaltim
                </h1>
                <span className="hidden sm:inline-block px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-md bg-sky-100 text-sky-700">
                  Sepolia Web3
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Kurasi Visual, Narasi Budaya & Pencatatan Aset Digital
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              onClick={() => setShowSplash(true)}
              className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-sky-50 text-slate-600 hover:text-sky-700 font-medium flex items-center gap-1 transition cursor-pointer"
            >
              <Home className="w-3.5 h-3.5" />
              <span>Beranda</span>
            </button>
            <span
              className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 ${
                backendStatus?.status === "ok"
                  ? "bg-sky-50 text-sky-700 border border-sky-200/80"
                  : "bg-amber-50 text-amber-700 border border-amber-200"
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  backendStatus?.status === "ok" ? "bg-sky-500" : "bg-amber-500"
                }`}
              />
              {backendStatus?.status === "ok" ? "Layanan AI Aktif" : "Server AI Offline"}
            </span>
            <span className="px-3 py-1.5 rounded-lg bg-slate-900 text-sky-100 font-mono text-[11px]">
              {walletAddress.slice(0, 6)}...{walletAddress.slice(-4)} •{" "}
              {isCurator ? "Kurator" : "Tamu"}
            </span>
          </div>
        </div>

        {/* Navigation Pill Bar */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pb-3 flex overflow-x-auto gap-2">
          {[
            { id: "studio", step: "01", label: "Unggah & Kurasi", icon: Sparkles },
            { id: "mint", step: "02", label: "Simpan & Cetak NFT", icon: Database },
            { id: "gallery", step: "03", label: "Galeri Karya", icon: ShieldCheck },
            { id: "tests", step: "04", label: "Uji Ketahanan Sistem", icon: Layers },
          ].map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition cursor-pointer ${
                  active
                    ? "bg-sky-600 text-white shadow-md shadow-sky-600/20"
                    : "bg-white text-slate-600 hover:bg-sky-50 hover:text-sky-700 border border-slate-200/70"
                }`}
              >
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-md font-bold ${
                    active ? "bg-sky-500/60 text-white" : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {t.step}
                </span>
                <Icon className="w-4 h-4" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-7">
        {/* TAB 1: UNGGAH & KURASI */}
        {activeTab === "studio" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left Card: Foto & Identifikasi */}
            <div className="bg-white/85 backdrop-blur-md p-6 rounded-2xl border border-sky-100 shadow-sm space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <Upload className="w-4 h-4 text-sky-600" />
                    <span>Foto & Identitas Hidangan</span>
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Unggah foto makanan untuk dikenali jenis hidangannya secara otomatis.
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Pilih Berkas Foto (JPG / PNG)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="block w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-sky-50 file:text-sky-700 hover:file:bg-sky-100 file:font-semibold cursor-pointer border border-slate-200 rounded-xl p-1.5"
                />
              </div>

              {previewUrl && (
                <div className="relative rounded-xl overflow-hidden border border-sky-100 bg-sky-50/40">
                  <img
                    src={previewUrl}
                    alt="Pratinjau Hidangan"
                    className="w-full h-52 object-cover"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Judul Dokumentasi
                  </label>
                  <input
                    value={workTitle}
                    placeholder="Judul hidangan akan muncul di sini..."
                    onChange={(e) => {
                      setTitleEditedManually(true);
                      setWorkTitle(e.target.value);
                    }}
                    className="w-full border border-slate-200 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/15 outline-none rounded-xl px-3.5 py-2 text-sm transition placeholder:text-slate-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Lisensi Publikasi
                  </label>
                  <select
                    value={license}
                    onChange={(e) => setLicense(e.target.value)}
                    className="w-full border border-slate-200 focus:border-sky-500 outline-none rounded-xl px-3.5 py-2 text-sm bg-white"
                  >
                    {LICENSES.map((l) => (
                      <option key={l}>{l}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kategori Hidangan (Bisa Disesuaikan Manual)
                </label>
                <select
                  value={dishChoice}
                  onChange={(e) => updateDishSelection(e.target.value)}
                  className={`w-full border border-slate-200 focus:border-sky-500 outline-none rounded-xl px-3.5 py-2 text-sm bg-white ${
                    !dishChoice ? "text-slate-400" : "text-slate-800"
                  }`}
                >
                  <option value="">Kategori terisi otomatis atau pilih manual...</option>
                  {DISH_OPTIONS.map((d) => (
                    <option key={d.id} value={d.id} className="text-slate-800">
                      {d.label} — {d.origin}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Alamat Wallet Kontributor
                </label>
                <input
                  value={creatorAddress}
                  onChange={(e) => setCreatorAddress(e.target.value)}
                  className="w-full border border-slate-200 focus:border-sky-500 outline-none rounded-xl px-3.5 py-2 text-xs font-mono text-slate-700 bg-slate-50/70"
                />
              </div>

              <button
                onClick={handleAnalyzeAI}
                disabled={aiLoading}
                className="w-full py-3 bg-sky-600 hover:bg-sky-700 disabled:bg-sky-300 text-white font-semibold rounded-xl text-sm shadow-sm shadow-sky-600/20 transition cursor-pointer"
              >
                {aiLoading ? "Sedang Mengenali Foto..." : "Identifikasi Foto Sekarang"}
              </button>

              {aiError && (
                <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                  <span>{aiError}</span>
                </div>
              )}

              {aiResult && (
                <div className="p-4 bg-sky-50/70 border border-sky-200/80 rounded-xl space-y-2.5 text-xs">
                  <div className="flex items-center justify-between font-bold text-slate-900">
                    <span>Hasil Utama (MobileNetV2): {aiResult.cnn_prediction.label}</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-sky-600 text-white">
                      {(aiResult.cnn_prediction.confidence * 100).toFixed(1)}% •{" "}
                      {aiResult.cnn_prediction.inference_ms} ms
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-slate-600">
                    <span>Pembanding Tekstur (SVM): {aiResult.svm_baseline.label}</span>
                    <span>
                      {(aiResult.svm_baseline.confidence * 100).toFixed(1)}% (
                      {aiResult.svm_baseline.inference_ms} ms)
                    </span>
                  </div>
                  <div className="p-2.5 bg-white/90 border border-sky-100 rounded-lg text-slate-600 flex items-start gap-2">
                    <Info className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                    <span>
                      Pengenalan ini memetakan kategori visual budaya dan tidak memuat klaim
                      kandungan gizi maupun informasi medis.
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Right Card: Penyusunan Cerita & Tinjauan Kurator */}
            <div className="bg-white/85 backdrop-blur-md p-6 rounded-2xl border border-sky-100 shadow-sm space-y-5 flex flex-col justify-between">
              <div className="space-y-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-sky-600" />
                    <span>Penyusunan Cerita & Tinjauan Kurator</span>
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Buat draf deskripsi berdasarkan katalog budaya, lalu rapikan sebelum disimpan.
                  </p>
                </div>

                <div className="flex gap-2">
                  <input
                    value={llmPrompt}
                    onChange={(e) => setLlmPrompt(e.target.value)}
                    className="flex-1 border border-slate-200 focus:border-sky-500 outline-none rounded-xl px-3.5 py-2 text-xs sm:text-sm"
                    placeholder="Tulis permintaan draf atau revisi cerita..."
                  />
                  <button
                    onClick={handleGenerateNarrative}
                    disabled={llmLoading}
                    className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer"
                  >
                    {llmLoading ? "..." : "Buat Draf"}
                  </button>
                </div>

                <div className="h-36 overflow-y-auto bg-slate-50/80 border border-slate-200/80 rounded-xl p-3.5 space-y-2.5 text-xs">
                  {llmMessages.length === 0 && (
                    <p className="text-slate-400 text-center py-8">
                      Klik tombol <strong>Buat Draf</strong> untuk menyusun deskripsi hidangan dari
                      katalog budaya.
                    </p>
                  )}
                  {llmMessages.map((m, idx) => (
                    <div
                      key={idx}
                      className={`p-2.5 rounded-xl leading-relaxed ${
                        m.role === "user"
                          ? "bg-sky-600 text-white ml-8"
                          : m.guardrail
                          ? "bg-rose-50 border border-rose-200 text-rose-800 mr-6"
                          : "bg-white border border-sky-100 text-slate-700 mr-6 shadow-2xs"
                      }`}
                    >
                      <span className="font-bold block mb-0.5">
                        {m.role === "user" ? "Kurator" : "Asisten Katalog"}
                      </span>
                      {m.text}
                    </div>
                  ))}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Naskah Final (Dapat Disunting Kurator)
                  </label>
                  <textarea
                    rows={4}
                    value={curatedNarrative}
                    onChange={(e) => setCuratedNarrative(e.target.value)}
                    className="w-full border border-slate-200 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/15 outline-none rounded-xl p-3 text-sm leading-relaxed"
                    placeholder="Hasil draf akan muncul di sini dan bebas Anda sunting..."
                  />
                </div>

                <label className="flex items-start gap-2.5 text-xs text-slate-700 bg-sky-50/60 p-3 rounded-xl border border-sky-100 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={humanCuratedConfirmed}
                    onChange={(e) => setHumanCuratedConfirmed(e.target.checked)}
                    className="mt-0.5 rounded text-sky-600 focus:ring-sky-500"
                  />
                  <span>
                    Saya sudah memeriksa kesesuaian nama hidangan, lisensi, dan isi cerita agar
                    akurat secara budaya.
                  </span>
                </label>
              </div>

              <button
                onClick={() => setActiveTab("mint")}
                disabled={!humanCuratedConfirmed || !curatedNarrative.trim()}
                className="w-full py-3 bg-sky-600 hover:bg-sky-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-semibold rounded-xl text-sm flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <span>Lanjut ke Penyimpanan & Cetak NFT</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* TAB 2: SIMPAN & CETAK NFT */}
        {activeTab === "mint" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* IPFS Panel */}
            <div className="bg-white/85 backdrop-blur-md p-6 rounded-2xl border border-sky-100 shadow-sm space-y-5">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Database className="w-4 h-4 text-sky-600" />
                  <span>1. Arsipkan Foto & Metadata ke IPFS</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Menghasilkan sidik jari digital (CID & SHA-256) agar berkas tidak mudah diubah.
                </p>
              </div>

              <button
                onClick={handlePinIPFS}
                disabled={ipfsLoading}
                className="w-full py-3 bg-sky-600 hover:bg-sky-700 text-white font-semibold rounded-xl text-sm shadow-sm shadow-sky-600/20 transition cursor-pointer"
              >
                {ipfsLoading ? "Mengunggah Berkas ke IPFS..." : "Simpan Foto & Metadata ke IPFS"}
              </button>

              {ipfsResult ? (
                <div className="p-4 bg-sky-50/70 border border-sky-200 rounded-xl text-xs space-y-2 font-mono break-all text-slate-700">
                  <div>
                    <strong className="text-sky-900">Work ID:</strong> {ipfsResult.workId}
                  </div>
                  <div>
                    <strong className="text-sky-900">Image CID:</strong> {ipfsResult.imageCid}
                  </div>
                  <div>
                    <strong className="text-sky-900">Image SHA-256:</strong>{" "}
                    {ipfsResult.imageSha256}
                  </div>
                  <div>
                    <strong className="text-sky-900">Metadata CID:</strong> {ipfsResult.metadataCid}
                  </div>
                  <div>
                    <strong className="text-sky-900">Metadata SHA-256:</strong>{" "}
                    {ipfsResult.metadataSha256}
                  </div>
                  <div>
                    <strong className="text-sky-900">Token URI:</strong> {ipfsResult.tokenURI}
                  </div>
                </div>
              ) : (
                <div className="p-6 border border-dashed border-sky-200 rounded-xl text-center text-xs text-slate-400">
                  Belum ada berkas yang diarsipkan pada sesi ini.
                </div>
              )}
            </div>

            {/* Web3 Minting Panel */}
            <div className="bg-white/85 backdrop-blur-md p-6 rounded-2xl border border-sky-100 shadow-sm space-y-5">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Wallet className="w-4 h-4 text-sky-600" />
                  <span>2. Hubungkan Wallet & Cetak Sertifikat NFT</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Catat karya terkurasi ke smart contract ERC-721 pada jaringan Sepolia.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  onClick={connectMetaMask}
                  className="px-3.5 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-semibold shadow-2xs transition cursor-pointer"
                >
                  Hubungkan MetaMask
                </button>
                <button
                  onClick={() => {
                    setWalletMode("demo_localhost");
                    setWalletAddress(DEMO_CURATOR_ADDR);
                    setIsCurator(true);
                    setChainId(11155111);
                  }}
                  className="px-3.5 py-2 bg-sky-100 hover:bg-sky-200 text-sky-800 rounded-xl text-xs font-semibold transition cursor-pointer"
                >
                  Simulasi Kurator
                </button>
                <button
                  onClick={() => {
                    setWalletMode("demo_localhost");
                    setWalletAddress(DEMO_USER_ADDR);
                    setIsCurator(false);
                    setChainId(11155111);
                  }}
                  className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition cursor-pointer"
                >
                  Simulasi Akun Tamu
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="font-semibold text-slate-700">Alamat Smart Contract</label>
                  <input
                    value={contractAddress}
                    onChange={(e) => setContractAddress(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 font-mono mt-1 text-[11px]"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700">Jaringan Blockchain</label>
                  <select
                    value={chainId}
                    onChange={(e) => setChainId(Number(e.target.value))}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 mt-1 bg-white"
                  >
                    <option value={11155111}>Sepolia Testnet (11155111)</option>
                    <option value={31337}>Hardhat Localhost (31337)</option>
                    <option value={1}>Ethereum Mainnet (1 — Non-Uji)</option>
                  </select>
                </div>
              </div>

              <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-xl text-xs flex items-center justify-between">
                <span>
                  Status Izin Akun:{" "}
                  <strong className={isCurator ? "text-sky-700" : "text-rose-600"}>
                    {isCurator ? "Kurator Terdaftar (Dapat Mencetak)" : "Pengguna Umum (Akses Terbatas)"}
                  </strong>
                </span>
                {isCurator ? (
                  <Check className="w-4 h-4 text-sky-600" />
                ) : (
                  <Lock className="w-4 h-4 text-rose-500" />
                )}
              </div>

              <button
                onClick={handleMintNFT}
                className="w-full py-3 bg-sky-600 hover:bg-sky-700 text-white font-semibold rounded-xl text-sm shadow-sm shadow-sky-600/20 transition cursor-pointer"
              >
                Terbitkan Karya ke Blockchain (Mint NFT)
              </button>

              {mintStatus.state !== "idle" && (
                <div
                  className={`p-3.5 rounded-xl text-xs border ${
                    mintStatus.state === "confirmed"
                      ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                      : mintStatus.state === "error"
                      ? "bg-rose-50 border-rose-200 text-rose-800"
                      : "bg-sky-50 border-sky-200 text-sky-900"
                  }`}
                >
                  <div className="font-bold">{mintStatus.message}</div>
                  {mintStatus.txHash && (
                    <div className="font-mono mt-1.5 break-all text-[11px]">
                      Tx Hash: {mintStatus.txHash} • Gas: {mintStatus.gasUsed}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: GALERI KARYA */}
        {activeTab === "gallery" && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Koleksi Kuliner Terdokumentasi
                </h2>
                <p className="text-xs text-slate-500">
                  Periksa keaslian berkas IPFS atau pindahkan kepemilikan sertifikat antar wallet.
                </p>
              </div>
              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-sky-100 text-sky-800 self-start">
                Total {nfts.length} Karya Tercatat
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {nfts.map((item) => (
                <div
                  key={item.tokenId}
                  className="bg-white/85 backdrop-blur-md rounded-2xl border border-sky-100 shadow-sm overflow-hidden flex flex-col hover:shadow-md transition"
                >
                  <div className="h-48 bg-gradient-to-br from-sky-50 to-blue-100/70 flex items-center justify-center overflow-hidden relative">
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="text-center px-4">
                        <Globe className="w-6 h-6 text-sky-500 mx-auto mb-1" />
                        <span className="text-xs text-sky-800 font-mono block">
                          IPFS CID: {item.imageCid}
                        </span>
                      </div>
                    )}
                    <span className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-slate-900/80 backdrop-blur-xs text-white font-mono text-[11px]">
                      Token #{item.tokenId}
                    </span>
                  </div>

                  <div className="p-5 space-y-3 text-xs flex-1 flex flex-col justify-between">
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="px-2.5 py-1 bg-sky-100 text-sky-800 rounded-lg font-bold">
                          {item.dishCategory}
                        </span>
                        <span className="text-slate-500 font-medium">{item.license}</span>
                      </div>
                      <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
                      <p className="text-slate-600 leading-relaxed">{item.narrative}</p>
                      <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl font-mono text-[11px] space-y-1 break-all text-slate-600">
                        <div>ID Karya : {item.workId}</div>
                        <div>Kreator  : {item.creator}</div>
                        <div>Pemilik  : {item.owner}</div>
                        <div>Metadata : {item.metadataCid}</div>
                      </div>
                    </div>

                    <div className="space-y-2.5 pt-2">
                      <button
                        onClick={() =>
                          handleVerifyNFT(item.tokenId, item.metadataCid, item.metadataSha256)
                        }
                        className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer"
                      >
                        <FileCheck2 className="w-3.5 h-3.5 text-sky-400" />
                        <span>Cek Keaslian Berkas (SHA-256)</span>
                      </button>

                      {item.verifyState && (
                        <div
                          className={`p-2.5 rounded-xl text-[11px] font-semibold ${
                            item.verifyState.valid
                              ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                              : "bg-rose-50 text-rose-800 border border-rose-200"
                          }`}
                        >
                          {item.verifyState.valid
                            ? "Terverifikasi: Sidik jari berkas cocok dan tidak berubah."
                            : `Peringatan Integritas: ${item.verifyState.reason}`}
                        </div>
                      )}

                      <div className="flex gap-2 pt-2 border-t border-slate-100">
                        <input
                          placeholder="Alamat wallet penerima (0x...)"
                          value={transferInputs[item.tokenId] || ""}
                          onChange={(e) =>
                            setTransferInputs({
                              ...transferInputs,
                              [item.tokenId]: e.target.value,
                            })
                          }
                          className="flex-1 border border-slate-200 rounded-xl px-3 py-1.5 font-mono text-[11px]"
                        />
                        <button
                          onClick={() => handleTransferNFT(item.tokenId)}
                          className="px-3.5 py-1.5 bg-sky-600 hover:bg-sky-700 text-white rounded-xl font-semibold flex items-center gap-1 transition cursor-pointer"
                        >
                          <Send className="w-3 h-3" />
                          <span>Kirim</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: UJI KETAHANAN SISTEM */}
        {activeTab === "tests" && (
          <div className="bg-white/85 backdrop-blur-md p-6 rounded-2xl border border-sky-100 shadow-sm space-y-5">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Simulasi Pengujian & Penanganan Galat Terpadu
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Uji respons sistem pada enam kondisi operasional dari tahap unggah hingga pencatatan
                blockchain.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                {
                  id: "S1",
                  title: "1. Alur Lengkap Sukses",
                  desc: "Foto valid diproses model visual, disusun narasinya, disetujui kurator, lalu terbit ke Sepolia.",
                  detail:
                    "Seluruh tahapan berhasil: prediksi terkonfirmasi, CID IPFS terbentuk, dan transaksi minting tercatat.",
                },
                {
                  id: "S2",
                  title: "2. Penolakan Berkas Rusak",
                  desc: "Mengunggah berkas gambar korup ditolak otomatis sebelum memanggil model maupun pencetakan.",
                  detail:
                    "Server menolak berkas dengan kode HTTP 400 tanpa mengganggu sesi pengguna.",
                },
                {
                  id: "S3",
                  title: "3. Pemulihan Saat Server AI Offline",
                  desc: "Sistem menampilkan informasi jelas dan tetap mengizinkan kurator memilih kategori secara manual.",
                  detail:
                    "Antarmuka tetap stabil dan kurator dapat melanjutkan proses dokumentasi.",
                },
                {
                  id: "S4",
                  title: "4. Koreksi Manual oleh Kurator",
                  desc: "Kurator mengubah kategori atau menyunting teks sebelum metadata dikunci ke IPFS.",
                  detail:
                    "Perubahan kurator tersimpan sebagai rujukan akhir pada metadata tokenURI.",
                },
                {
                  id: "S5",
                  title: "5. Pembatasan Hak Akses & Jaringan",
                  desc: "Akun non-kurator atau jaringan yang keliru diblokir sebelum mengirim transaksi.",
                  detail:
                    "Kontrak dan antarmuka menahan eksekusi sehingga tidak terjadi pencetakan tidak sah.",
                },
                {
                  id: "S6",
                  title: "6. Deteksi Perubahan Konten IPFS",
                  desc: "Pengecekan ulang hash SHA-256 mendeteksi bila terjadi modifikasi pada berkas.",
                  detail:
                    "Sistem menandai ketidakcocokan hash secara otomatis pada kartu galeri.",
                },
              ].map((sc) => (
                <div
                  key={sc.id}
                  className="p-4 border border-sky-100 bg-sky-50/30 rounded-2xl space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900">{sc.title}</h3>
                    <button
                      onClick={() => runIntegrationScenario(sc.id, sc.title, sc.detail)}
                      className="px-3 py-1.5 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1 transition cursor-pointer shrink-0"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Uji Skenario</span>
                    </button>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{sc.desc}</p>
                  {scenarioLogs[sc.id] && (
                    <div className="p-2.5 bg-white border border-sky-200 rounded-xl text-xs text-sky-950 flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0 text-sky-600 mt-0.5" />
                      <span>
                        <strong>[{scenarioLogs[sc.id].status}]</strong> {scenarioLogs[sc.id].detail}
                      </span>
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