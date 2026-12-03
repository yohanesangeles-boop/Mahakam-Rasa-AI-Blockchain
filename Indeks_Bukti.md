# Indeks Bukti Proyek Akhir Terpadu (P7 – Galeri Kuliner Lokal Kalimantan Timur)

Dokumen ini merupakan daftar tautan cepat seluruh artefak Kecerdasan Buatan (TIM-501), Teknologi Blockchain (TIM4201), Integrasi End-to-End, dan Portofolio KELOMPOK 7 (TIM 5B POLNES).

## 1. Data & Aset Terkurasi (`02_Data_dan_Aset/`)
- Katalog Fakta Kuliner Terkurasi: [`02_Data_dan_Aset/katalog_fakta_kuliner.json`](02_Data_dan_Aset/katalog_fakta_kuliner.json)
- Manifest Dataset (180 citra, anti-leakage `group_id`): [`02_Data_dan_Aset/manifest.csv`](02_Data_dan_Aset/manifest.csv)
- Izin & Sumber Dataset: [`02_Data_dan_Aset/izin_dan_sumber_dataset.md`](02_Data_dan_Aset/izin_dan_sumber_dataset.md)
- Contoh Uji Integrasi (Valid, Corrupt, Latar Kompleks, Mirip): [`02_Data_dan_Aset/contoh_uji_integrasi/`](02_Data_dan_Aset/contoh_uji_integrasi/)

## 2. Source Code (`03_Source/`)
- Pipeline Pelatihan CNN MobileNetV2 & SVM GLCM: [`03_Source/backend-ai/train_pipeline.py`](03_Source/backend-ai/train_pipeline.py)
- Layanan Narasi LLM Berkonteks Katalog: [`03_Source/backend-ai/app/llm_service.py`](03_Source/backend-ai/app/llm_service.py)
- Evaluasi 10 Skenario LLM: [`03_Source/backend-ai/evaluate_llm_scenarios.py`](03_Source/backend-ai/evaluate_llm_scenarios.py)
- Backend FastAPI + IPFS Store: [`03_Source/backend-ai/app/main.py`](03_Source/backend-ai/app/main.py)
- Dependencies Python: [`03_Source/backend-ai/requirements.txt`](03_Source/backend-ai/requirements.txt)
- Smart Contract ERC-721: [`03_Source/blockchain/contracts/GaleriKulinerNFT.sol`](03_Source/blockchain/contracts/GaleriKulinerNFT.sol)
- 14 Automated Tests Hardhat: [`03_Source/blockchain/test/GaleriKulinerNFT.test.js`](03_Source/blockchain/test/GaleriKulinerNFT.test.js)
- Skrip Deploy & Gas Report: [`03_Source/blockchain/scripts/deploy.js`](03_Source/blockchain/scripts/deploy.js)

## 3. Bukti Pengujian AI (`05_Test_dan_Deployment/AI/`)
- Metrik CNN vs SVM: [`05_Test_dan_Deployment/AI/metrics_cnn_vs_svm.json`](05_Test_dan_Deployment/AI/metrics_cnn_vs_svm.json)
- Ablasi Frozen vs Fine-Tuned MobileNetV2: [`05_Test_dan_Deployment/AI/ablation_frozen_vs_finetuned.json`](05_Test_dan_Deployment/AI/ablation_frozen_vs_finetuned.json)
- Analisis Kesalahan AI: [`05_Test_dan_Deployment/AI/error_analysis_ai.md`](05_Test_dan_Deployment/AI/error_analysis_ai.md)
- Kurva Training CNN: [`05_Test_dan_Deployment/AI/kurva_training_cnn.png`](05_Test_dan_Deployment/AI/kurva_training_cnn.png)
- Confusion Matrix CNN: [`05_Test_dan_Deployment/AI/confusion_matrix_cnn.png`](05_Test_dan_Deployment/AI/confusion_matrix_cnn.png)
- Confusion Matrix SVM: [`05_Test_dan_Deployment/AI/confusion_matrix_svm.png`](05_Test_dan_Deployment/AI/confusion_matrix_svm.png)
- Laporan 10 Skenario LLM: [`05_Test_dan_Deployment/AI/llm_10_scenarios_report.json`](05_Test_dan_Deployment/AI/llm_10_scenarios_report.json)

## 4. Bukti Pengujian Blockchain (`05_Test_dan_Deployment/Blockchain/`)
- Output 14 Automated Tests Hardhat: [`05_Test_dan_Deployment/Blockchain/hardhat_test_output.txt`](05_Test_dan_Deployment/Blockchain/hardhat_test_output.txt)
- Laporan Coverage Solidity: [`05_Test_dan_Deployment/Blockchain/coverage_report.txt`](05_Test_dan_Deployment/Blockchain/coverage_report.txt)
- Laporan Gas Deploy, Mint, & Transfer: [`05_Test_dan_Deployment/Blockchain/gas_report.json`](05_Test_dan_Deployment/Blockchain/gas_report.json)
- ABI Kontrak `GaleriKulinerNFT`: [`05_Test_dan_Deployment/Blockchain/GaleriKulinerNFT_ABI.json`](05_Test_dan_Deployment/Blockchain/GaleriKulinerNFT_ABI.json)

## 5. Kontribusi & Portofolio
- Log Kontribusi KELOMPOK 7: [`07_Kontribusi/kontribusi_kelompok4.csv`](07_Kontribusi/kontribusi_kelompok4.csv)
