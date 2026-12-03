# Indeks Portofolio Kecerdasan Buatan & Teknologi Blockchain (M1–M14)

**KELOMPOK 7 — Kelas TIM 5B | D4 Teknik Informatika Multimedia POLNES**  
Anggota: Y Nai Kaki (246651045), Suci Tonglo (246652001), Ian Maulana (246651046), Faiq Rafli Raihan (246652003).

## Portofolio AI (M1–M14)
- **M1–M3 (Dasar AI, Pencarian & Fitur Citra):** Pipeline ekstraksi fitur Color Histogram RGB/HSV & GLCM pada `03_Source/backend-ai/train_pipeline.py`.
- **M4 (Klasifikasi Klasik):** Baseline `SVM (RBF)` dengan `StandardScaler` fit pada `train` saja (`03_Source/backend-ai/models/svm_glcm_kuliner.joblib`).
- **M5 (Unsupervised Learning — K-Means):** Ekstraksi 5 warna dominan hidangan Kaltim pada `04_Portofolio_AI_dan_Blockchain/Portofolio_AI/kmeans_palet_kuliner.py` -> [`palet_kuliner.png`](Portofolio_AI/palet_kuliner.png).
- **M6–M7 (Deep Learning & Transfer Learning CNN):** Eksperimen terkontrol `MobileNetV2` (`frozen` vs `fine_tuned`) dan evaluasi pada `05_Test_dan_Deployment/AI/`.
- **M8–M14 (LLM Berkonteks, Guardrail, & Deployment API):** `03_Source/backend-ai/app/llm_service.py`, `evaluate_llm_scenarios.py` (`10/10 PASS`), dan `03_Source/backend-ai/app/main.py`.

## Portofolio Blockchain (M1–M14)
- **M1–M2 (Kriptografi Hash & Merkle Tree):** Implementasi SHA-256 & Merkle Proof katalog kuliner pada `04_Portofolio_AI_dan_Blockchain/Portofolio_Blockchain/merkle_katalog_kuliner.py` -> [`merkle_proof_output.json`](Portofolio_Blockchain/merkle_proof_output.json).
- **M3–M7 (Smart Contract Solidity & ERC-721):** `03_Source/blockchain/contracts/GaleriKulinerNFT.sol` (`ERC721URIStorage` + `AccessControl`).
- **M8–M10 (Automated Testing, Coverage, & Gas):** 14 unit tests (`14 passing`), coverage Statements `95.45%` & Lines `96.15%`, dan `gas_report.json` di `05_Test_dan_Deployment/Blockchain/`.
- **M11–M14 (IPFS & Integrasi Web3 DApp):** Pinning content-addressed IPFS + `ethers` v6 pada `03_Source/frontend/src/App.jsx`.
