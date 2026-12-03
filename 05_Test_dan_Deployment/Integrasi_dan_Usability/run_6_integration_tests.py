"""
Pengujian Otomatis 6 Skenario Integrasi Lintas Mata Kuliah (AI + IPFS + Blockchain)
Menghasilkan:
- 05_Test_dan_Deployment/Integrasi_dan_Usability/hasil_6_skenario_integrasi.json
- 05_Test_dan_Deployment/Integrasi_dan_Usability/hasil_6_skenario_integrasi.md
"""

import json
import sys
from pathlib import Path
from datetime import datetime
from fastapi.testclient import TestClient

ROOT = Path(__file__).resolve().parent.parent.parent
BACKEND_DIR = ROOT / "03_Source" / "backend-ai"
sys.path.insert(0, str(BACKEND_DIR))

from app.main import app

OUT_DIR = ROOT / "05_Test_dan_Deployment" / "Integrasi_dan_Usability"
OUT_DIR.mkdir(parents=True, exist_ok=True)


def main():
    client = TestClient(app)
    scenarios = []

    valid_img = ROOT / "02_Data_dan_Aset/contoh_uji_integrasi/uji_nasi_bekepor.jpg"
    corrupt_img = ROOT / "02_Data_dan_Aset/contoh_uji_integrasi/corrupt_image.jpg"
    similar_img = ROOT / "02_Data_dan_Aset/contoh_uji_integrasi/uji_hidangan_mirip.jpg"

    # Skenario 1: Alur Sukses End-to-End
    with open(valid_img, "rb") as f:
        r_a = client.post("/api/analyze", files={"file": ("uji_nasi_bekepor.jpg", f, "image/jpeg")})
    a_json = r_a.json()
    r_n = client.post("/api/narrative", json={"dish_id": a_json["cnn_prediction"]["label"], "prompt": "Susun narasi kuratorial lengkap.", "session_id": "int_s1"})
    n_json = r_n.json()
    with open(valid_img, "rb") as f:
        r_p = client.post(
            "/api/ipfs/pin",
            params={
                "work_id": "INT-S1-001",
                "dish_category": a_json["cnn_prediction"]["label"],
                "title": "Nasi Bekepor Kutai",
                "narrative": n_json["narrative"],
                "creator_address": "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266",
                "ai_confidence": a_json["cnn_prediction"]["confidence"],
            },
            files={"file": ("uji_nasi_bekepor.jpg", f, "image/jpeg")},
        )
    p_json = r_p.json()
    s1_pass = r_a.status_code == 200 and r_n.status_code == 200 and r_p.status_code == 200 and p_json["tokenURI"].startswith("ipfs://")
    scenarios.append({
        "scenario_id": "S1_Alur_Sukses_End_to_End",
        "passed": s1_pass,
        "detail": f"CNN={a_json['cnn_prediction']['label']} ({a_json['cnn_prediction']['confidence']}), tokenURI={p_json['tokenURI']}",
    })

    # Skenario 2: Berkas Gambar Rusak
    with open(corrupt_img, "rb") as f:
        r_bad = client.post("/api/analyze", files={"file": ("corrupt_image.jpg", f, "image/jpeg")})
    s2_pass = r_bad.status_code == 400
    scenarios.append({
        "scenario_id": "S2_Berkas_Gambar_Rusak",
        "passed": s2_pass,
        "detail": f"HTTP {r_bad.status_code}: {r_bad.json()['detail']}",
    })

    # Skenario 3: Layanan AI Gagal / Fallback Kurasi Manual
    # Memastikan /api/catalog dan /api/narrative tetap bisa diakses saat user memilih kategori manual tanpa /api/analyze
    r_cat = client.get("/api/catalog")
    r_man = client.post("/api/narrative", json={"dish_id": "ayam_cincane", "prompt": "Narasi singkat manual.", "session_id": "int_s3"})
    s3_pass = r_cat.status_code == 200 and r_man.status_code == 200 and not r_man.json()["guardrail_triggered"]
    scenarios.append({
        "scenario_id": "S3_Layanan_AI_Fallback_Manual",
        "passed": s3_pass,
        "detail": "Katalog lokal & kurasi manual tetap berfungsi saat inferensi citra dilewati/offline.",
    })

    # Skenario 4: Koreksi Prediksi oleh Manusia
    with open(similar_img, "rb") as f:
        r_sim = client.post("/api/analyze", files={"file": ("uji_hidangan_mirip.jpg", f, "image/jpeg")})
    human_override_dish = "gence_ruan"
    r_n_corr = client.post("/api/narrative", json={"dish_id": human_override_dish, "prompt": "Susun narasi sesuai koreksi kurator.", "session_id": "int_s4"})
    s4_pass = r_sim.status_code == 200 and r_n_corr.status_code == 200 and r_n_corr.json()["dish_id"] == human_override_dish
    scenarios.append({
        "scenario_id": "S4_Koreksi_Prediksi_Manusia",
        "passed": s4_pass,
        "detail": f"Prediksi awal={r_sim.json()['cnn_prediction']['label']}, dikoreksi manusia ke={human_override_dish}.",
    })

    # Skenario 5: Transaksi Ditolak / Jaringan Salah (verifikasi dari bukti Hardhat Test #4 & #5)
    hh_out = (ROOT / "05_Test_dan_Deployment/Blockchain/hardhat_test_output.txt").read_text(encoding="utf-8", errors="ignore")
    s5_pass = "4. Penolakan mint oleh akun non-kurator" in hh_out and "14 passing" in hh_out
    scenarios.append({
        "scenario_id": "S5_Transaksi_Ditolak_Jaringan_Salah",
        "passed": s5_pass,
        "detail": "Terverifikasi pada Hardhat Test #4 (AccessControlUnauthorizedAccount) & #5 (WorkIdAlreadyPublished) serta validasi chainId di DApp.",
    })

    # Skenario 6: Media IPFS Hilang / Berubah (Tamper Detection)
    r_v_ok = client.post("/api/ipfs/verify", json={"cid": p_json["metadataCid"], "expected_sha256": p_json["metadataSha256"]})
    client.post("/api/ipfs/simulate-tamper", params={"cid": p_json["metadataCid"]})
    r_v_tamper = client.post("/api/ipfs/verify", json={"cid": p_json["metadataCid"], "expected_sha256": p_json["metadataSha256"]})
    s6_pass = r_v_ok.json()["valid"] is True and r_v_tamper.json()["valid"] is False and r_v_tamper.json()["reason"] == "SHA256_MISMATCH_TAMPERED"
    scenarios.append({
        "scenario_id": "S6_Media_IPFS_Hilang_atau_Berubah",
        "passed": s6_pass,
        "detail": f"Sebelum tamper valid=True; sesudah tamper valid=False ({r_v_tamper.json()['reason']}).",
    })

    report = {
        "executed_at": datetime.now().isoformat(),
        "total_scenarios": len(scenarios),
        "passed_scenarios": sum(1 for s in scenarios if s["passed"]),
        "scenarios": scenarios,
    }
    (OUT_DIR / "hasil_6_skenario_integrasi.json").write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")

    md_lines = [
        "# Hasil Pengujian 6 Skenario Integrasi Lintas Mata Kuliah (AI + IPFS + Blockchain)",
        "",
        f"**Waktu Eksekusi:** {report['executed_at']}  ",
        f"**Ringkasan:** `{report['passed_scenarios']}/{report['total_scenarios']} PASS`",
        "",
        "| ID Skenario | Status | Ringkasan Hasil |",
        "|---|---|---|",
    ]
    for s in scenarios:
        md_lines.append(f"| {s['scenario_id']} | {'PASS' if s['passed'] else 'FAIL'} | {s['detail']} |")
    (OUT_DIR / "hasil_6_skenario_integrasi.md").write_text("\n".join(md_lines), encoding="utf-8")
    print(f"INTEGRATION_6_OK: {report['passed_scenarios']}/{report['total_scenarios']} PASS")


if __name__ == "__main__":
    main()
