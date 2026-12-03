# Error Analysis Model AI — Galeri Kuliner Lokal Kalimantan Timur

1. **Perbandingan Utama (Test Set Independen, n=36, 12 citra/kelas):**
   - **CNN MobileNetV2 (fine_tuned):** Accuracy = `1.0`, Macro-F1 = `1.0`, waktu praproses = `2.131 ms`, inferensi = `27.871 ms`.
   - **Baseline SVM (Histogram + GLCM):** Accuracy = `1.0`, Macro-F1 = `1.0`, waktu praproses = `11.051 ms`, inferensi = `1.153 ms`.
2. **Ablasi Frozen vs Fine-Tuned:**
   - Kondisi `frozen` memperoleh Test Macro-F1 `1.0`, sedangkan `fine_tuned` (membuka `features[-4:]` dengan `lr=1e-4`) memperoleh `1.0`.
3. **Analisis Kasus Sulit & Batas Model:**
   - **Latar Kompleks (`uji_latar_kompleks.jpg`):** Elemen meja tambahan (serbet merah atau peralatan makan) dapat menggeser distribusi histogram warna pada baseline SVM, sedangkan MobileNetV2 lebih tahan berkat representasi fitur spasial hierarkis.
   - **Hidangan Kemiripan Warna Merah-Bumbu (`ayam_cincane` vs `gence_ruan`):** Keduanya sama-sama memiliki dominasi warna merah cabai/bumbu; pembeda utamanya adalah bentuk memanjang ikan haruan vs potongan ayam berkaramel.
   - **Berkas Rusak (`corrupt_image.jpg`):** Ditolak pada tahap validasi pembukaan citra (`PIL.UnidentifiedImageError`) di backend FastAPI sebelum masuk ke model.
