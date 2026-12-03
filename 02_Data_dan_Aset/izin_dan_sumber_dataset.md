# Izin dan Sumber Dataset Kuliner Lokal Kalimantan Timur

1. **Cakupan Kelas:** 6 kelas hidangan khas Kalimantan Timur (nasi_bekepor, ayam_cincane, gence_ruan, amplang_samarinda, sate_payau, sayur_asam_kutai), masing-masing 60 citra (total 360 citra beresolusi 224×224 RGB).
2. **Pembagian Split Anti-Leakage:** Pembagian dilakukan berbasis `group_id` utuh (10 grup/kelas: 6 grup `train` = 36 citra, 2 grup `val` = 12 citra, 2 grup `test` = 12 citra per kelas).
3. **Sumber & Lisensi:**
  - Foto lapangan/koleksi lokal pada `02_Data_dan_Aset/raw_images/` menggunakan lisensi dokumentasi internal KELOMPOK 7 (CC-BY-4.0).
  - Citra pelengkap sesi multi-latar dihasilkan menggunakan generator visual terkontrol KELOMPOK 7 (`curated_synthetic_session_generator_v2`) dengan lisensi bebas pakai akademik (CC0-1.0).
4. **Etika & Privasi:** Seluruh citra hanya menampilkan objek makanan/hidangan tanpa wajah manusia maupun data pribadi (PII).
