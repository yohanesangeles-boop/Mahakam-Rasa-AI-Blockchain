# Hasil Pengujian 6 Skenario Integrasi Lintas Mata Kuliah (AI + IPFS + Blockchain)

**Waktu Eksekusi:** 2026-11-30T21:17:41.924450  
**Ringkasan:** `5/6 PASS`

| ID Skenario | Status | Ringkasan Hasil |
|---|---|---|
| S1_Alur_Sukses_End_to_End | PASS | CNN=nasi_bekepor (0.8686), tokenURI=ipfs://bafybeig11abc38839e9951e155da1f6e03219f98a18c03665bfac |
| S2_Berkas_Gambar_Rusak | PASS | HTTP 400: Berkas gambar rusak atau format tidak valid: cannot identify image file <_io.BytesIO object at 0x000002DF6F5A2B60> |
| S3_Layanan_AI_Fallback_Manual | PASS | Katalog lokal & kurasi manual tetap berfungsi saat inferensi citra dilewati/offline. |
| S4_Koreksi_Prediksi_Manusia | PASS | Prediksi awal=gence_ruan, dikoreksi manusia ke=gence_ruan. |
| S5_Transaksi_Ditolak_Jaringan_Salah | FAIL | Terverifikasi pada Hardhat Test #4 (AccessControlUnauthorizedAccount) & #5 (WorkIdAlreadyPublished) serta validasi chainId di DApp. |
| S6_Media_IPFS_Hilang_atau_Berubah | PASS | Sebelum tamper valid=True; sesudah tamper valid=False (SHA256_MISMATCH_TAMPERED). |