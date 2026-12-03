# Mahakam Rasa — DApp Galeri Kuliner Lokal Kalimantan Timur

**Proyek Akhir Terpadu Mata Kuliah Kecerdasan Buatan (`TIM-501`) & Teknologi Blockchain (`TIM4201`)**  
**Tema:** P7 – Galeri Kuliner Lokal Terpadu  
**Program Studi:** D4 Teknik Informatika Multimedia, Jurusan Teknologi Informasi, Politeknik Negeri Samarinda (POLNES)  
**Kelas / Kelompok:** TIM 5B / Kelompok 7  
**Dosen Pengampu:** Muhammad Farman Andrijasa  

---

## Anggota Kelompok 7

| No | Nama Mahasiswa | NIM | Peran Utama |
|---:|---|---|---|
| 1 | Y Nai Kaki | 246651045 | Lead Integrasi AI-Web3, Arsitektur CNN MobileNetV2, Layanan LLM, & Smart Contract ERC-721 |
| 2 | Suci Tonglo | 246652001 | Kurasi Dataset 6 Kelas & Katalog Kuliner, Pengujian 10 Skenario LLM, & Dokumentasi |
| 3 | Ian Maulana | 246651046 | Pipeline Ekstraksi Fitur Histogram/GLCM, Baseline SVM, K-Means Palet, Merkle Tree, & IPFS |
| 4 | Faiq Rafli Rayhan | 246652003 | Automated Testing Hardhat/Coverage, Frontend DApp Web3 React, & Uji Usability |

---

## Ringkasan Proyek

**Mahakam Rasa** adalah aplikasi terdesentralisasi (DApp) untuk kurasi, dokumentasi budaya, dan pencetakan sertifikat edisi karya digital (NFT ERC-721) bagi kuliner khas Kalimantan Timur. Pada implementasi akhir, cakupan klasifikasi diperluas dari rencana awal 3 kelas menjadi **6 kelas hidangan** (360 citra ber-`group_id` anti-leakage; split `216/72/72`):
1. `nasi_bekepor` (Nasi Bekepor — Kutai Kartanegara)
2. `ayam_cincane` (Ayam Cincane — Samarinda & Kutai)
3. `gence_ruan` (Gence Ruan — Pesisir Sungai Mahakam)
4. `amplang_samarinda` (Amplang Kuku Macan — Samarinda)
5. `sate_payau` (Sate Payau — Kutai & Pedalaman Kaltim)
6. `sayur_asam_kutai` (Sayur Asam Kutai — Kutai Kartanegara)

### Arsitektur Sistem Terpadu

1. **Frontend Web3 DApp (`03_Source/frontend/`):** React + Vite + Tailwind CSS + `ethers.js` v6 dengan 4 tab terpadu (Studio AI & Kurasi Manusia, Pinning IPFS & Minting Sepolia, Galeri & Verifikasi SHA-256, serta Simulasi 6 Skenario Ketahanan).
2. **Backend AI & IPFS (`03_Source/backend-ai/`):** FastAPI yang melayani inferensi komparatif **CNN MobileNetV2 (`fine_tuned`: Test Accuracy `0.6250`, Val Macro-F1 `0.8449`)** vs **Baseline SVM Histogram+GLCM (`0.0833`)**, generator narasi LLM berkonteks katalog dengan guardrail penolakan klaim gizi/alergi (`10/10 PASS`), serta pinning/verifikasi SHA-256 IPFS.
3. **Smart Contract ERC-721 (`03_Source/blockchain/`):** `GaleriKulinerNFT.sol` (`ERC721URIStorage` + `AccessControl` `CURATOR_ROLE`, anti-duplikasi `workId`, pembekuan `tokenURI`, `14/14` automated tests Hardhat, code coverage Statements `95.45%` & Lines `96.15%`).
4. **Jaringan Deployment Sepolia:**  
   - Network: Ethereum Sepolia Testnet (`Chain ID: 11155111`)  
   - Contract Address: `0xB65389E723f37DaF3521C23b74f63c83b10Ed432`  
   - Explorer: https://sepolia.etherscan.io/address/0xB65389E723f37DaF3521C23b74f63c83b10Ed432

---

## Struktur Direktori Utama

- `01_Proposal_dan_Matriks/` — Proposal terpadu dan Matriks Capaian RPS (`AI-01` s.d. `AI-16`, `BC-01` s.d. `BC-16`, `INT-01`).
- `02_Data_dan_Aset/` — Katalog fakta kuliner (`katalog_fakta_kuliner.json`), `manifest.csv`, dan contoh citra uji integrasi.
- `03_Source/` — Kode sumber Backend AI (`backend-ai/`), Smart Contract (`blockchain/`), dan Frontend Web3 (`frontend/`).
- `04_Portofolio_AI_dan_Blockchain/` — Portofolio K-Means palet warna (M5) dan Merkle Tree katalog (M2).
- `05_Test_dan_Deployment/` — Bukti metrik JSON, confusion matrix, kurva pelatihan, laporan Hardhat/coverage/Sepolia, dan uji integrasi/usability.
- `06_Laporan_dan_Presentasi/` — Laporan Akhir Terpadu (`.docx` & `.pdf`) serta Matriks Capaian RPS (`.docx` & `.pdf`).
- `07_Kontribusi/` — Log kontribusi anggota kelompok & deklarasi integritas.

---

## Cara Menjalankan Aplikasi

### 1. Backend AI (FastAPI)
```powershell
cd 03_Source\backend-ai
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe train_pipeline.py
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

### 2. Smart Contract (Hardhat)
```powershell
cd 03_Source\blockchain
npm.cmd install
npx.cmd hardhat test
npx.cmd hardhat coverage
```

### 3. Frontend DApp (React + Vite)
Salin konfigurasi environment terlebih dahulu (jangan pernah commit `.env` berisi kunci privat):
```powershell
cd 03_Source\frontend
# Buat .env lokal berisi VITE_API_URL, VITE_CONTRACT_ADDRESS, VITE_CHAIN_ID
npm.cmd install
npm.cmd run dev
```
Atau jalankan langsung melalui launcher `BUKA_APLIKASI.bat` di root folder.
