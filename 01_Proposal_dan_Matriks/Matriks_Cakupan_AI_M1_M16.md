# Matriks Cakupan Kecerdasan Buatan (M1–M16) — KELOMPOK 7 TIM 5B

| Minggu | Topik AI | Implementasi di Proyek P7 | Bukti Artefak | PIC |
|---|---|---|---|---|
| M1 | Pengantar AI & Etika | Batasan non-gizi/alergi & kurasi manusia wajib | `02_Data_dan_Aset/katalog_fakta_kuliner.json` | Y Nai Kaki |
| M2 | Pencarian & Representasi | Pencarian fakta katalog berbasis `dish_id` | `03_Source/backend-ai/app/llm_service.py` | Suci Tonglo |
| M3 | Ekstraksi Fitur Citra | Color Histogram RGB/HSV & tekstur GLCM | `03_Source/backend-ai/train_pipeline.py` | Ian Maulana |
| M4 | Klasifikasi Klasik | Baseline SVM RBF + `StandardScaler` fit train | `03_Source/backend-ai/models/svm_glcm_kuliner.joblib` | Ian Maulana |
| M5 | Unsupervised (K-Means) | Ekstraksi 5 warna dominan hidangan Kaltim | `04_Portofolio_AI_dan_Blockchain/Portofolio_AI/palet_kuliner.png` | Ian Maulana |
| M6 | Neural Network & MLP | Classifier head `Dropout + Linear` | `03_Source/backend-ai/train_pipeline.py` | Y Nai Kaki |
| M7 | CNN & Transfer Learning | Ablasi MobileNetV2 `frozen` vs `fine_tuned` | `05_Test_dan_Deployment/AI/ablation_frozen_vs_finetuned.json` | Y Nai Kaki |
| M8 | UTS Anti-Leakage & Audit | Split `group_id` utuh & verifikasi reload `allclose` | `02_Data_dan_Aset/manifest.csv` | Suci Tonglo |
| M9 | Validasi & Error Analysis | Penolakan citra rusak & analisis latar kompleks | `05_Test_dan_Deployment/AI/error_analysis_ai.md` | Y Nai Kaki |
| M10–M12 | LLM Berkonteks Katalog | Synthesizer narasi berkonteks + memori multi-turn | `03_Source/backend-ai/app/llm_service.py` | Suci Tonglo |
| M13–M14 | Guardrail & Uji LLM | Evaluasi 10 skenario LLM (10/10 PASS) | `05_Test_dan_Deployment/AI/llm_10_scenarios_report.json` | Suci Tonglo |
| M15–M16 | Deployment API & Integrasi | FastAPI + uji 6 skenario integrasi | `05_Test_dan_Deployment/AI/api_verification_report.json` | Y Nai Kaki |
