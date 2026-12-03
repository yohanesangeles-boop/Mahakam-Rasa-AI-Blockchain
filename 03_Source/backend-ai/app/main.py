"""
Backend FastAPI Lengkap — Proyek Terpadu P7 Galeri Kuliner Lokal Kalimantan Timur
Menyediakan:
- GET  /api/health
- GET  /api/catalog
- POST /api/analyze
- POST /api/narrative
- POST /api/ipfs/pin
- GET  /ipfs/{cid}
- POST /api/ipfs/verify
- POST /api/ipfs/simulate-tamper
"""

import io
import os
import json
import time
import hashlib
import platform
from pathlib import Path
from typing import Optional

import numpy as np
import joblib
import torch
from torchvision import transforms, models
import torch.nn as nn
from PIL import Image, UnidentifiedImageError
from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from pydantic import BaseModel

from app.llm_service import load_catalog, generate_grounded_narrative
from train_pipeline import (
    CLASSES,
    IMG_SIZE,
    IMAGENET_MEAN,
    IMAGENET_STD,
    extract_hist_glcm_features,
    build_mobilenetv2,
)

BASE_DIR = Path(__file__).resolve().parent.parent
MODELS_DIR = BASE_DIR / "models"
IPFS_DIR = BASE_DIR / "ipfs_storage"
IPFS_DIR.mkdir(parents=True, exist_ok=True)

CNN_CKPT_PATH = MODELS_DIR / "mobilenetv2_kuliner.pth"
SVM_CKPT_PATH = MODELS_DIR / "svm_glcm_kuliner.joblib"

app = FastAPI(
    title="API Galeri Kuliner Lokal Kaltim (AI + IPFS)",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

_cnn_model = None
_cnn_meta = None
_svm_bundle = None
_eval_tf = transforms.Compose([
    transforms.Resize((IMG_SIZE, IMG_SIZE)),
    transforms.ToTensor(),
    transforms.Normalize(IMAGENET_MEAN, IMAGENET_STD),
])


def get_models():
    global _cnn_model, _cnn_meta, _svm_bundle
    if _cnn_model is None and CNN_CKPT_PATH.exists():
        ckpt = torch.load(CNN_CKPT_PATH, map_location="cpu", weights_only=False)
        net = models.mobilenet_v2(weights=None)
        in_features = net.classifier[1].in_features
        net.classifier = nn.Sequential(
            nn.Dropout(p=0.2),
            nn.Linear(in_features, len(CLASSES)),
        )
        net.load_state_dict(ckpt["model_state_dict"])
        net.eval()
        _cnn_model = net
        _cnn_meta = ckpt
    if _svm_bundle is None and SVM_CKPT_PATH.exists():
        _svm_bundle = joblib.load(SVM_CKPT_PATH)
    return _cnn_model, _svm_bundle


def make_cid(raw_bytes: bytes) -> str:
    """Menghasilkan Content Identifier deterministik bergaya IPFS (bafy...) dari SHA-256."""
    digest = hashlib.sha256(raw_bytes).hexdigest()
    return f"bafybeig{digest[:46]}"


class NarrativeRequest(BaseModel):
    dish_id: str
    prompt: str
    session_id: str = "default"
    tone: str = "kuratorial"


class IpfsPinRequest(BaseModel):
    work_id: str
    dish_category: str
    title: str
    narrative: str
    creator_address: str
    image_base64: Optional[str] = None
    image_sha256: Optional[str] = None
    ai_confidence: Optional[float] = None


class IpfsVerifyRequest(BaseModel):
    cid: str
    expected_sha256: str


@app.get("/api/health")
def health():
    cnn, svm = get_models()
    return {
        "status": "ok",
        "python": platform.python_version(),
        "torch": torch.__version__,
        "cnn_loaded": cnn is not None,
        "cnn_mode": _cnn_meta.get("mode") if _cnn_meta else None,
        "svm_loaded": svm is not None,
        "classes": CLASSES,
        "ipfs_store_files": len(list(IPFS_DIR.glob("*"))),
    }


@app.get("/api/catalog")
def get_catalog():
    return load_catalog()


@app.post("/api/analyze")
async def analyze_image(file: UploadFile = File(...)):
    raw = await file.read()
    if not raw:
        raise HTTPException(status_code=400, detail="Berkas gambar kosong.")

    file_sha256 = hashlib.sha256(raw).hexdigest()
    try:
        img = Image.open(io.BytesIO(raw)).convert("RGB")
    except (UnidentifiedImageError, Exception) as exc:
        raise HTTPException(
            status_code=400,
            detail=f"Berkas gambar rusak atau format tidak valid: {exc}",
        )

    cnn, svm = get_models()
    if cnn is None or svm is None:
        raise HTTPException(status_code=503, detail="Model AI belum dilatih. Jalankan train_pipeline.py terlebih dahulu.")

    # Inferensi CNN MobileNetV2
    t0 = time.perf_counter()
    xt = _eval_tf(img).unsqueeze(0)
    with torch.no_grad():
        logits = cnn(xt)
        cnn_probs = torch.softmax(logits, dim=1).numpy()[0]
    cnn_ms = (time.perf_counter() - t0) * 1000.0
    cnn_idx = int(np.argmax(cnn_probs))

    # Inferensi Baseline SVM (Histogram + GLCM)
    t1 = time.perf_counter()
    svm_feat = extract_hist_glcm_features(img).reshape(1, -1)
    svm_probs = svm["pipeline"].predict_proba(svm_feat)[0]
    svm_ms = (time.perf_counter() - t1) * 1000.0
    svm_idx = int(np.argmax(svm_probs))

    # Simpan preview ke IPFS store sementara agar siap di-pin
    image_cid = make_cid(raw)
    (IPFS_DIR / image_cid).write_bytes(raw)

    return {
        "filename": file.filename,
        "image_sha256": file_sha256,
        "image_cid_preview": image_cid,
        "cnn_prediction": {
            "label": CLASSES[cnn_idx],
            "confidence": round(float(cnn_probs[cnn_idx]), 4),
            "probabilities": {c: round(float(p), 4) for c, p in zip(CLASSES, cnn_probs)},
            "inference_ms": round(cnn_ms, 3),
        },
        "svm_baseline": {
            "label": CLASSES[svm_idx],
            "confidence": round(float(svm_probs[svm_idx]), 4),
            "probabilities": {c: round(float(p), 4) for c, p in zip(CLASSES, svm_probs)},
            "inference_ms": round(svm_ms, 3),
        },
    }


@app.post("/api/narrative")
def create_narrative(req: NarrativeRequest):
    return generate_grounded_narrative(
        dish_id=req.dish_id,
        prompt=req.prompt,
        session_id=req.session_id,
        tone=req.tone,
    )


@app.post("/api/ipfs/pin")
async def pin_to_ipfs(
    work_id: str,
    dish_category: str,
    title: str,
    narrative: str,
    creator_address: str,
    ai_confidence: float = 0.99,
    file: Optional[UploadFile] = File(None),
):
    if file is not None:
        img_bytes = await file.read()
    else:
        img_bytes = f"{work_id}:{dish_category}:{title}".encode("utf-8")

    image_sha = hashlib.sha256(img_bytes).hexdigest()
    image_cid = make_cid(img_bytes)
    (IPFS_DIR / image_cid).write_bytes(img_bytes)

    metadata = {
        "name": title,
        "description": narrative,
        "workId": work_id,
        "dishCategory": dish_category,
        "creator": creator_address,
        "image": f"ipfs://{image_cid}",
        "imageSha256": image_sha,
        "attributes": [
            {"trait_type": "Kategori Hidangan", "value": dish_category},
            {"trait_type": "Asal Budaya", "value": "Kalimantan Timur"},
            {"trait_type": "Skor Keyakinan CNN", "value": round(ai_confidence, 4)},
        ],
    }
    meta_bytes = json.dumps(metadata, indent=2, ensure_ascii=False).encode("utf-8")
    meta_sha = hashlib.sha256(meta_bytes).hexdigest()
    meta_cid = make_cid(meta_bytes)
    (IPFS_DIR / meta_cid).write_bytes(meta_bytes)

    return {
        "status": "PINNED_LOCAL_IPFS",
        "imageCid": image_cid,
        "imageSha256": image_sha,
        "metadataCid": meta_cid,
        "metadataSha256": meta_sha,
        "tokenURI": f"ipfs://{meta_cid}",
        "gatewayUrl": f"/ipfs/{meta_cid}",
    }


@app.get("/ipfs/{cid}")
def fetch_ipfs(cid: str):
    fpath = IPFS_DIR / cid
    if not fpath.exists():
        raise HTTPException(status_code=404, detail=f"CID '{cid}' tidak ditemukan di IPFS store.")
    data = fpath.read_bytes()
    try:
        json.loads(data.decode("utf-8"))
        return Response(content=data, media_type="application/json")
    except Exception:
        return Response(content=data, media_type="image/jpeg")


@app.post("/api/ipfs/verify")
def verify_ipfs(req: IpfsVerifyRequest):
    fpath = IPFS_DIR / req.cid
    if not fpath.exists():
        return {"valid": False, "reason": "CID_NOT_FOUND", "cid": req.cid}
    actual_sha = hashlib.sha256(fpath.read_bytes()).hexdigest()
    matched = actual_sha == req.expected_sha256
    return {
        "valid": matched,
        "cid": req.cid,
        "expected_sha256": req.expected_sha256,
        "actual_sha256": actual_sha,
        "reason": "OK" if matched else "SHA256_MISMATCH_TAMPERED",
    }


@app.post("/api/ipfs/simulate-tamper")
def simulate_tamper(cid: str):
    """Simulasi uji integrasi #6: memodifikasi konten IPFS agar terdeteksi mismatch SHA-256."""
    fpath = IPFS_DIR / cid
    if not fpath.exists():
        raise HTTPException(status_code=404, detail=f"CID '{cid}' tidak ditemukan.")
    orig = fpath.read_bytes()
    fpath.write_bytes(orig + b"\nTAMPERED_TEST_BYTE")
    return {"status": "TAMPERED_FOR_TEST", "cid": cid}
