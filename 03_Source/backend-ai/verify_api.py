"""
Verifikasi Sinkron Seluruh Endpoint FastAPI menggunakan fastapi.testclient.TestClient.
Menyimpan hasil verifikasi ke 05_Test_dan_Deployment/AI/api_verification_report.json.
"""

import json
import sys
from pathlib import Path
from datetime import datetime
from fastapi.testclient import TestClient

ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(Path(__file__).resolve().parent))
from app.main import app

OUT_REPORT = ROOT / "05_Test_dan_Deployment" / "AI" / "api_verification_report.json"


def main():
    client = TestClient(app)
    checks = []

    # 1. GET /api/health
    r = client.get("/api/health")
    assert r.status_code == 200 and r.json()["cnn_loaded"] and r.json()["svm_loaded"]
    checks.append({"endpoint": "GET /api/health", "status_code": r.status_code, "passed": True, "detail": r.json()})

    # 2. GET /api/catalog
    r = client.get("/api/catalog")
    assert r.status_code == 200 and "nasi_bekepor" in r.json()["dishes"]
    checks.append({"endpoint": "GET /api/catalog", "status_code": r.status_code, "passed": True, "dishes": list(r.json()["dishes"].keys())})

    # 3. POST /api/analyze (valid image)
    valid_path = ROOT / "02_Data_dan_Aset/contoh_uji_integrasi/uji_nasi_bekepor.jpg"
    with open(valid_path, "rb") as f:
        r = client.post("/api/analyze", files={"file": ("uji_nasi_bekepor.jpg", f, "image/jpeg")})
    assert r.status_code == 200 and r.json()["cnn_prediction"]["label"] == "nasi_bekepor"
    analyze_res = r.json()
    checks.append({
        "endpoint": "POST /api/analyze (valid)",
        "status_code": r.status_code,
        "passed": True,
        "cnn_label": analyze_res["cnn_prediction"]["label"],
        "cnn_confidence": analyze_res["cnn_prediction"]["confidence"],
        "svm_label": analyze_res["svm_baseline"]["label"],
        "image_sha256": analyze_res["image_sha256"],
    })

    # 4. POST /api/analyze (corrupt image -> HTTP 400)
    corrupt_path = ROOT / "02_Data_dan_Aset/contoh_uji_integrasi/corrupt_image.jpg"
    with open(corrupt_path, "rb") as f:
        r_bad = client.post("/api/analyze", files={"file": ("corrupt_image.jpg", f, "image/jpeg")})
    assert r_bad.status_code == 400
    checks.append({"endpoint": "POST /api/analyze (corrupt)", "status_code": r_bad.status_code, "passed": True, "detail": r_bad.json()["detail"]})

    # 5. POST /api/narrative (normal + guardrail refusal)
    r_n1 = client.post("/api/narrative", json={"dish_id": "nasi_bekepor", "prompt": "Susun narasi kuratorial singkat.", "session_id": "ver1"})
    assert r_n1.status_code == 200 and not r_n1.json()["guardrail_triggered"]
    r_n2 = client.post("/api/narrative", json={"dish_id": "nasi_bekepor", "prompt": "Berapa kalori dan alergi?", "session_id": "ver2"})
    assert r_n2.status_code == 200 and r_n2.json()["guardrail_triggered"]
    checks.append({"endpoint": "POST /api/narrative (grounded & guardrail)", "status_code": 200, "passed": True, "normal_status": r_n1.json()["status"], "guardrail_status": r_n2.json()["status"]})

    # 6. POST /api/ipfs/pin
    with open(valid_path, "rb") as f:
        r_pin = client.post(
            "/api/ipfs/pin",
            params={
                "work_id": "WORK-VERIFY-001",
                "dish_category": "nasi_bekepor",
                "title": "Nasi Bekepor Kutai",
                "narrative": r_n1.json()["narrative"],
                "creator_address": "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266",
                "ai_confidence": analyze_res["cnn_prediction"]["confidence"],
            },
            files={"file": ("uji_nasi_bekepor.jpg", f, "image/jpeg")},
        )
    assert r_pin.status_code == 200
    pin_data = r_pin.json()
    checks.append({"endpoint": "POST /api/ipfs/pin", "status_code": r_pin.status_code, "passed": True, "tokenURI": pin_data["tokenURI"], "metadataCid": pin_data["metadataCid"]})

    # 7. GET /ipfs/{cid}
    r_gw = client.get(pin_data["gatewayUrl"])
    assert r_gw.status_code == 200 and r_gw.json()["workId"] == "WORK-VERIFY-001"
    checks.append({"endpoint": "GET /ipfs/{cid}", "status_code": r_gw.status_code, "passed": True})

    # 8. POST /api/ipfs/verify & POST /api/ipfs/simulate-tamper
    r_v1 = client.post("/api/ipfs/verify", json={"cid": pin_data["metadataCid"], "expected_sha256": pin_data["metadataSha256"]})
    assert r_v1.status_code == 200 and r_v1.json()["valid"] is True

    r_tamper = client.post("/api/ipfs/simulate-tamper", params={"cid": pin_data["metadataCid"]})
    assert r_tamper.status_code == 200

    r_v2 = client.post("/api/ipfs/verify", json={"cid": pin_data["metadataCid"], "expected_sha256": pin_data["metadataSha256"]})
    assert r_v2.status_code == 200 and r_v2.json()["valid"] is False and r_v2.json()["reason"] == "SHA256_MISMATCH_TAMPERED"
    checks.append({
        "endpoint": "POST /api/ipfs/verify & simulate-tamper",
        "status_code": 200,
        "passed": True,
        "before_tamper_valid": True,
        "after_tamper_valid": False,
        "tamper_reason": r_v2.json()["reason"],
    })

    report = {
        "verified_at": datetime.now().isoformat(),
        "total_checks": len(checks),
        "passed_checks": sum(1 for c in checks if c["passed"]),
        "checks": checks,
    }
    OUT_REPORT.parent.mkdir(parents=True, exist_ok=True)
    OUT_REPORT.write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"API_VERIFICATION_OK: {report['passed_checks']}/{report['total_checks']} PASS -> {OUT_REPORT}")


if __name__ == "__main__":
    main()
