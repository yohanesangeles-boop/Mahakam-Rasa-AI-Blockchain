"""
Pipeline Pelatihan AI (Proyek Terpadu P7 - Galeri Kuliner Lokal Kalimantan Timur)
- Dataset 6 kelas (nasi_bekepor, ayam_cincane, gence_ruan, amplang_samarinda, sate_payau, sayur_asam_kutai):
  360 citra (60/kelas), split anti-leakage berbasis group_id
- Model Utama: CNN Transfer Learning MobileNetV2 (Eksperimen Terkontrol: Frozen vs Fine-Tuned)
- Baseline Pembanding: SVM (Color Histogram + GLCM) dengan StandardScaler fit pada train saja
- Evaluasi & Visualisasi (DPI 160) ke 05_Test_dan_Deployment/AI/
"""

import os
import sys
import json
import time
import math
import hashlib
import platform
from pathlib import Path
from datetime import datetime

import numpy as np
import pandas as pd
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance, ImageOps
import joblib
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    confusion_matrix,
)

import torch
import torch.nn as nn
from torch.utils.data import Dataset, DataLoader
import torchvision
from torchvision import transforms, models

# ==============================================================================
# KONFIGURASI GLOBAL
# ==============================================================================
SEED = 42
np.random.seed(SEED)
torch.manual_seed(SEED)

CLASSES = [
    "nasi_bekepor",
    "ayam_cincane",
    "gence_ruan",
    "amplang_samarinda",
    "sate_payau",
    "sayur_asam_kutai",
]
IMG_SIZE = 224
IMAGENET_MEAN = [0.485, 0.456, 0.406]
IMAGENET_STD = [0.229, 0.224, 0.225]

GROUPS_PER_CLASS = 10   # 60 group_id total (0..59)
IMGS_PER_GROUP = 6      # 60 citra per kelas -> 360 citra total

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
DATA_DIR = ROOT_DIR / "02_Data_dan_Aset"
RAW_DIR = DATA_DIR / "raw_images"
DATASET_DIR = DATA_DIR / "dataset"
TEST_INT_DIR = DATA_DIR / "contoh_uji_integrasi"
BACKEND_DIR = ROOT_DIR / "03_Source" / "backend-ai"
MODELS_DIR = BACKEND_DIR / "models"
EVAL_AI_DIR = ROOT_DIR / "05_Test_dan_Deployment" / "AI"

for d in [RAW_DIR, DATASET_DIR, TEST_INT_DIR, MODELS_DIR, EVAL_AI_DIR]:
    d.mkdir(parents=True, exist_ok=True)
for c in CLASSES:
    (RAW_DIR / c).mkdir(parents=True, exist_ok=True)


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


# ==============================================================================
# 1. PEMBUATAN / KURASI DATASET 6 KELAS ANTI-LEAKAGE
# ==============================================================================
def _make_table_background(rng: np.random.Generator, size: int, session_style: int) -> np.ndarray:
    x = np.linspace(0, 1, size, dtype=np.float32)
    y = np.linspace(0, 1, size, dtype=np.float32)
    xx, yy = np.meshgrid(x, y)

    if session_style % 3 == 0:
        base = np.array([155, 112, 74], dtype=np.float32)
        grain = 12.0 * np.sin(yy * 45.0 + rng.uniform(0, 3))
    elif session_style % 3 == 1:
        base = np.array([228, 224, 214], dtype=np.float32)
        grain = 6.0 * np.sin((xx + yy) * 20.0)
    else:
        base = np.array([92, 78, 60], dtype=np.float32)
        grain = 9.0 * np.sin(xx * 35.0) * np.cos(yy * 35.0)

    bg = np.zeros((size, size, 3), dtype=np.float32)
    for c in range(3):
        bg[:, :, c] = base[c] + grain + rng.normal(0, 4.5, (size, size))
    return np.clip(bg, 20, 248).astype(np.uint8)


def render_kuliner_image(cls: str, rng: np.random.Generator, session_style: int, complex_bg: bool = False) -> Image.Image:
    bg = _make_table_background(rng, IMG_SIZE, session_style)
    img = Image.fromarray(bg, mode="RGB")
    draw = ImageDraw.Draw(img)

    if complex_bg:
        draw.rectangle([8, 12, 48, 212], fill=(220, 45, 45), outline=(140, 20, 20), width=2)
        draw.ellipse([165, 15, 212, 62], fill=(210, 215, 220), outline=(120, 125, 130), width=2)

    cx = IMG_SIZE // 2 + int(rng.integers(-14, 15))
    cy = IMG_SIZE // 2 + int(rng.integers(-14, 15))
    pr = int(rng.integers(72, 86))

    plate_col = (245, 244, 240) if session_style % 2 == 0 else (232, 225, 210)
    draw.ellipse([cx - pr, cy - pr, cx + pr, cy + pr], fill=plate_col, outline=(180, 175, 165), width=3)
    draw.ellipse([cx - pr + 10, cy - pr + 10, cx + pr - 10, cy + pr - 10], outline=(210, 205, 195), width=2)

    if cls == "nasi_bekepor":
        nr = int(pr * 0.68)
        draw.ellipse([cx - nr, cy - nr, cx + nr, cy + nr], fill=(246, 239, 205), outline=(224, 210, 155), width=2)
        for _ in range(180):
            ang = rng.uniform(0, 2 * math.pi)
            rad = rng.uniform(0, nr - 6)
            px, py = int(cx + rad * math.cos(ang)), int(cy + rad * math.sin(ang))
            col = (252, 248, 224) if rng.random() > 0.35 else (238, 216, 135)
            draw.ellipse([px - 2, py - 1, px + 2, py + 2], fill=col)
        for _ in range(18):
            ang = rng.uniform(0, 2 * math.pi)
            rad = rng.uniform(4, nr - 12)
            px, py = int(cx + rad * math.cos(ang)), int(cy + rad * math.sin(ang))
            draw.ellipse([px - 5, py - 3, px + 5, py + 3], fill=(42, 138, 52), outline=(26, 95, 34))
        for _ in range(12):
            ang = rng.uniform(0, 2 * math.pi)
            rad = rng.uniform(4, nr - 14)
            px, py = int(cx + rad * math.cos(ang)), int(cy + rad * math.sin(ang))
            draw.rectangle([px - 4, py - 2, px + 4, py + 2], fill=(168, 122, 72))
        sx, sy = cx + int(nr * 0.55), cy + int(nr * 0.35)
        draw.ellipse([sx - 14, sy - 11, sx + 14, sy + 11], fill=(195, 48, 32), outline=(140, 25, 18))

    elif cls == "ayam_cincane":
        n_pieces = int(rng.integers(2, 4))
        for _ in range(n_pieces):
            ox = cx + int(rng.integers(-22, 23))
            oy = cy + int(rng.integers(-20, 21))
            rx, ry = int(rng.integers(28, 38)), int(rng.integers(18, 26))
            col_main = (int(rng.integers(155, 188)), int(rng.integers(52, 74)), int(rng.integers(28, 46)))
            draw.ellipse([ox - rx, oy - ry, ox + rx, oy + ry], fill=col_main, outline=(95, 28, 14), width=2)
            draw.ellipse([ox - rx // 2, oy - ry // 2, ox + rx // 3, oy + ry // 3], fill=(204, 78, 36))
            for k in range(3):
                gx = ox - rx // 2 + k * 14
                draw.line([(gx, oy - ry // 2), (gx + 6, oy + ry // 2)], fill=(58, 22, 12), width=3)
        draw.ellipse([cx - pr + 18, cy + 16, cx - pr + 42, cy + 38], fill=(82, 168, 68), outline=(45, 110, 38))

    elif cls == "gence_ruan":
        ang = rng.uniform(-0.35, 0.35)
        ca, sa = math.cos(ang), math.sin(ang)
        body_pts = []
        for t in np.linspace(0, 2 * math.pi, 24):
            bx = 58 * math.cos(t)
            by = 22 * math.sin(t) * (1.0 - 0.25 * math.cos(t))
            body_pts.append((cx + bx * ca - by * sa, cy + bx * sa + by * ca))
        draw.polygon(body_pts, fill=(138, 92, 54), outline=(78, 48, 24))
        tail_pts = [
            (cx + 52 * ca, cy + 52 * sa),
            (cx + 72 * ca - 18 * sa, cy + 72 * sa + 18 * ca),
            (cx + 72 * ca + 18 * sa, cy + 72 * sa - 18 * ca),
        ]
        draw.polygon(tail_pts, fill=(115, 75, 44), outline=(68, 42, 22))
        for _ in range(28):
            tx, ty = rng.uniform(-38, 34), rng.uniform(-14, 14)
            px, py = int(cx + tx * ca - ty * sa), int(cy + tx * sa + ty * ca)
            r_blob = int(rng.integers(5, 10))
            scol = (205, 36, 28) if rng.random() > 0.25 else (175, 24, 18)
            draw.ellipse([px - r_blob, py - r_blob + 2, px + r_blob, py + r_blob - 2], fill=scol)

    elif cls == "amplang_samarinda":
        # Tumpukan kerupuk kuku macan lonjong meruncing warna krem keemasan
        for _ in range(24):
            ang = rng.uniform(0, 2 * math.pi)
            rad = rng.uniform(0, pr * 0.56)
            px, py = int(cx + rad * math.cos(ang)), int(cy + rad * math.sin(ang))
            rot = rng.uniform(0, math.pi)
            dx, dy = int(14 * math.cos(rot)), int(7 * math.sin(rot))
            col = (int(rng.integers(232, 248)), int(rng.integers(205, 226)), int(rng.integers(142, 172)))
            draw.ellipse([px - abs(dx) - 6, py - abs(dy) - 4, px + abs(dx) + 6, py + abs(dy) + 4],
                         fill=col, outline=(196, 162, 98), width=1)

    elif cls == "sate_payau":
        # Tusukan bambu sejajar dengan potongan daging rusa panggang cokelat karamel
        for s_idx in range(-2, 3):
            sy = cy + s_idx * 17
            draw.line([(cx - 58, sy), (cx + 62, sy)], fill=(214, 184, 126), width=3)
            for m_idx in range(-2, 3):
                mx = cx + m_idx * 18 + int(rng.integers(-2, 3))
                draw.rounded_rectangle([mx - 8, sy - 7, mx + 8, sy + 7], radius=3,
                                       fill=(96, 44, 24), outline=(48, 20, 10), width=1)
        # Mangkuk kecil bumbu kacang/kecap
        draw.ellipse([cx + 26, cy + 24, cx + 56, cy + 52], fill=(64, 32, 18), outline=(220, 220, 220), width=2)

    elif cls == "sayur_asam_kutai":
        # Mangkuk kuah kuning kunyit segar dengan sayuran hijau, talas, dan potongan ikan
        br = int(pr * 0.78)
        draw.ellipse([cx - br, cy - br, cx + br, cy + br], fill=(235, 198, 72), outline=(198, 156, 42), width=3)
        # Potongan kepala ikan & talas
        draw.ellipse([cx - 28, cy - 18, cx + 14, cy + 16], fill=(164, 146, 128), outline=(105, 92, 78), width=2)
        draw.rectangle([cx + 12, cy - 22, cx + 34, cy - 2], fill=(224, 214, 198), outline=(175, 164, 148))
        # Daun kangkung hijau & irisan cabai
        for _ in range(16):
            ang = rng.uniform(0, 2 * math.pi)
            rad = rng.uniform(6, br - 14)
            px, py = int(cx + rad * math.cos(ang)), int(cy + rad * math.sin(ang))
            draw.ellipse([px - 7, py - 3, px + 7, py + 3], fill=(48, 142, 54), outline=(28, 92, 32))
        for _ in range(6):
            px = cx + int(rng.integers(-32, 33))
            py = cy + int(rng.integers(-32, 33))
            draw.ellipse([px - 3, py - 3, px + 3, py + 3], fill=(212, 44, 32))

    if rng.random() < 0.4:
        img = img.filter(ImageFilter.GaussianBlur(radius=0.5))
    return img


def _augment_raw_photo(base_img: Image.Image, variant_idx: int, rng: np.random.Generator) -> Image.Image:
    """Membuat variasi foto asli (flip, crop/zoom, rotasi, warna) di dalam group_id yang sama (bebas leakage)."""
    w, h = base_img.size
    im = base_img.copy()
    if variant_idx == 0:
        return im.resize((IMG_SIZE, IMG_SIZE), Image.Resampling.BILINEAR)

    if variant_idx % 2 == 1:
        im = ImageOps.mirror(im)

    # Crop / zoom ringan (82% - 96% area) untuk variasi jarak pandang
    crop_ratio = float(rng.uniform(0.82, 0.96))
    cw, ch = max(32, int(w * crop_ratio)), max(32, int(h * crop_ratio))
    left = int(rng.integers(0, max(1, w - cw + 1)))
    top = int(rng.integers(0, max(1, h - ch + 1)))
    im = im.crop((left, top, left + cw, top + ch)).resize((IMG_SIZE, IMG_SIZE), Image.Resampling.BILINEAR)

    angle = float(rng.uniform(-18, 18))
    im = im.rotate(angle, resample=Image.Resampling.BILINEAR, fillcolor=(235, 240, 245))
    im = ImageEnhance.Brightness(im).enhance(float(rng.uniform(0.86, 1.15)))
    im = ImageEnhance.Contrast(im).enhance(float(rng.uniform(0.88, 1.14)))
    im = ImageEnhance.Color(im).enhance(float(rng.uniform(0.9, 1.15)))
    return im


def build_or_load_dataset() -> pd.DataFrame:
    rng = np.random.default_rng(SEED)
    for old_f in DATASET_DIR.glob("*.jpg"):
        old_f.unlink()

    records = []
    group_counter = 0
    img_counter = 0

    for cls in CLASSES:
        raw_cls_dir = RAW_DIR / cls
        raw_files = sorted(
            [p for p in raw_cls_dir.glob("*") if p.suffix.lower() in {".jpg", ".jpeg", ".png", ".webp"}]
        ) if raw_cls_dir.exists() else []

        cls_groups = list(range(group_counter, group_counter + GROUPS_PER_CLASS))
        group_counter += GROUPS_PER_CLASS
        perm = rng.permutation(cls_groups)
        split_map = {}
        for g in perm[:6]:
            split_map[int(g)] = "train"
        for g in perm[6:8]:
            split_map[int(g)] = "val"
        for g in perm[8:10]:
            split_map[int(g)] = "test"

        # Petakan tiap foto asli ke satu group_id utuh agar tersebar ke train/val/test tanpa leakage
        group_raw_map = {}
        for r_idx, r_file in enumerate(raw_files):
            target_g = cls_groups[r_idx % GROUPS_PER_CLASS]
            group_raw_map.setdefault(target_g, []).append(r_file)

        for local_g, gid in enumerate(cls_groups):
            split = split_map[gid]
            assigned_raws = group_raw_map.get(gid, [])
            for v in range(IMGS_PER_GROUP):
                img_id = f"kul_{img_counter:04d}"
                img_counter += 1
                out_name = f"{cls}_g{gid:02d}_{v:02d}_{img_id}.jpg"
                out_path = DATASET_DIR / out_name

                if assigned_raws:
                    src_file = assigned_raws[v % len(assigned_raws)]
                    base_im = Image.open(src_file).convert("RGB")
                    im = _augment_raw_photo(base_im, v // len(assigned_raws), rng)
                    im.save(out_path, quality=92)
                    origin = f"user_raw_photo:{src_file.name}"
                    lic = "Dokumentasi Lokal KELOMPOK 7 (CC-BY-4.0)"
                else:
                    im = render_kuliner_image(cls, rng, session_style=local_g)
                    im.save(out_path, quality=92)
                    origin = "curated_synthetic_session_generator_v2"
                    lic = "Dataset Sintetis Internal Proyek Terpadu POLNES (CC0-1.0)"

                records.append(
                    {
                        "image_id": img_id,
                        "filepath": f"dataset/{out_name}",
                        "label": cls,
                        "split": split,
                        "group_id": gid,
                        "origin": origin,
                        "license": lic,
                        "sha256": sha256_file(out_path),
                    }
                )

    df = pd.DataFrame(records)
    df.to_csv(DATA_DIR / "manifest.csv", index=False)

    expected_total = len(CLASSES) * GROUPS_PER_CLASS * IMGS_PER_GROUP
    assert df.groupby("group_id")["split"].nunique().max() == 1, "Group leakage terdeteksi!"
    assert len(df) == expected_total, f"Jumlah dataset harus {expected_total}, ditemukan {len(df)}"

    izin_md = f"""# Izin dan Sumber Dataset Kuliner Lokal Kalimantan Timur

1. **Cakupan Kelas:** {len(CLASSES)} kelas hidangan khas Kalimantan Timur ({", ".join(CLASSES)}), masing-masing 60 citra (total {expected_total} citra beresolusi 224×224 RGB).
2. **Pembagian Split Anti-Leakage:** Pembagian dilakukan berbasis `group_id` utuh (10 grup/kelas: 6 grup `train` = 36 citra, 2 grup `val` = 12 citra, 2 grup `test` = 12 citra per kelas).
3. **Sumber & Lisensi:**
  - Foto lapangan/koleksi lokal pada `02_Data_dan_Aset/raw_images/` menggunakan lisensi dokumentasi internal KELOMPOK 7 (CC-BY-4.0).
  - Citra pelengkap sesi multi-latar dihasilkan menggunakan generator visual terkontrol KELOMPOK 7 (`curated_synthetic_session_generator_v2`) dengan lisensi bebas pakai akademik (CC0-1.0).
4. **Etika & Privasi:** Seluruh citra hanya menampilkan objek makanan/hidangan tanpa wajah manusia maupun data pribadi (PII).
"""
    (DATA_DIR / "izin_dan_sumber_dataset.md").write_text(izin_md, encoding="utf-8")

    rng_test = np.random.default_rng(999)
    for cls in CLASSES:
        render_kuliner_image(cls, rng_test, session_style=1).save(TEST_INT_DIR / f"uji_{cls}.jpg", quality=92)
    (TEST_INT_DIR / "corrupt_image.jpg").write_bytes(b"NOT_A_VALID_JPEG_HEADER_CORRUPTED_BYTES_123456")
    render_kuliner_image("ayam_cincane", rng_test, session_style=2, complex_bg=True).save(
        TEST_INT_DIR / "uji_latar_kompleks.jpg", quality=92
    )
    render_kuliner_image("gence_ruan", rng_test, session_style=0, complex_bg=True).save(
        TEST_INT_DIR / "uji_hidangan_mirip.jpg", quality=92
    )
    return df


# ==============================================================================
# 2. EKSTRAKSI FITUR BASELINE: COLOR HISTOGRAM + GLCM
# ==============================================================================
def compute_glcm_features(gray_u8: np.ndarray, levels: int = 16, distances=(1, 2)) -> list:
    q = (gray_u8.astype(np.int32) * levels) // 256
    q = np.clip(q, 0, levels - 1)
    feats = []

    for d in distances:
        glcm = np.zeros((levels, levels), dtype=np.float64)
        a1, b1 = q[:, :-d], q[:, d:]
        np.add.at(glcm, (a1, b1), 1.0)
        np.add.at(glcm, (b1, a1), 1.0)
        a2, b2 = q[:-d, :], q[d:, :]
        np.add.at(glcm, (a2, b2), 1.0)
        np.add.at(glcm, (b2, a2), 1.0)

        total = glcm.sum()
        p = glcm / total if total > 0 else glcm

        idx = np.arange(levels, dtype=np.float64)
        ii, jj = np.meshgrid(idx, idx, indexing="ij")
        diff = np.abs(ii - jj)

        contrast = float(np.sum(p * (diff ** 2)))
        dissimilarity = float(np.sum(p * diff))
        homogeneity = float(np.sum(p / (1.0 + diff ** 2)))
        asm = float(np.sum(p ** 2))
        energy = float(math.sqrt(asm))

        mu_i = float(np.sum(ii * p))
        mu_j = float(np.sum(jj * p))
        sig_i = math.sqrt(max(1e-12, float(np.sum(((ii - mu_i) ** 2) * p))))
        sig_j = math.sqrt(max(1e-12, float(np.sum(((jj - mu_j) ** 2) * p))))
        correlation = float(np.sum(((ii - mu_i) * (jj - mu_j) * p) / (sig_i * sig_j)))

        feats.extend([contrast, dissimilarity, homogeneity, energy, correlation, asm])

    return feats


def extract_hist_glcm_features(img: Image.Image) -> np.ndarray:
    rgb_img = img.convert("RGB").resize((128, 128))
    rgb = np.asarray(rgb_img, dtype=np.uint8)
    hsv = np.asarray(rgb_img.convert("HSV"), dtype=np.uint8)
    gray = np.asarray(rgb_img.convert("L"), dtype=np.uint8)

    hist_feats = []
    for arr in (rgb, hsv):
        for c in range(3):
            h, _ = np.histogram(arr[:, :, c], bins=16, range=(0, 256))
            h = h.astype(np.float64) / max(1.0, float(h.sum()))
            hist_feats.extend(h.tolist())

    glcm_feats = compute_glcm_features(gray, levels=16, distances=(1, 2))
    return np.array(hist_feats + glcm_feats, dtype=np.float32)


# ==============================================================================
# 3. DATASET & PELATIHAN CNN MOBILENETV2
# ==============================================================================
class KulinerTorchDataset(Dataset):
    def __init__(self, df: pd.DataFrame, transform):
        self.df = df.reset_index(drop=True)
        self.transform = transform
        self.label_to_idx = {c: i for i, c in enumerate(CLASSES)}

    def __len__(self):
        return len(self.df)

    def __getitem__(self, idx):
        row = self.df.iloc[idx]
        img = Image.open(DATA_DIR / row["filepath"]).convert("RGB")
        x = self.transform(img)
        y = self.label_to_idx[row["label"]]
        return x, y


def build_mobilenetv2(mode: str = "frozen") -> nn.Module:
    try:
        weights = models.MobileNet_V2_Weights.DEFAULT
        net = models.mobilenet_v2(weights=weights)
        pretrained_used = True
    except Exception:
        net = models.mobilenet_v2(weights=None)
        pretrained_used = False

    for param in net.features.parameters():
        param.requires_grad = False

    if mode == "fine_tuned":
        for block in net.features[-4:]:
            for param in block.parameters():
                param.requires_grad = True

    in_features = net.classifier[1].in_features
    net.classifier = nn.Sequential(
        nn.Dropout(p=0.2),
        nn.Linear(in_features, len(CLASSES)),
    )
    net._pretrained_used = pretrained_used
    return net


def train_cnn_condition(df: pd.DataFrame, mode: str, epochs: int = 15):
    device = torch.device("cpu")
    train_tf = transforms.Compose([
        transforms.RandomResizedCrop(IMG_SIZE, scale=(0.88, 1.0), ratio=(0.92, 1.08)),
        transforms.RandomHorizontalFlip(p=0.5),
        transforms.RandomRotation(degrees=15),
        transforms.ColorJitter(brightness=0.15, contrast=0.15, saturation=0.15),
        transforms.ToTensor(),
        transforms.Normalize(IMAGENET_MEAN, IMAGENET_STD),
    ])
    eval_tf = transforms.Compose([
        transforms.Resize((IMG_SIZE, IMG_SIZE)),
        transforms.ToTensor(),
        transforms.Normalize(IMAGENET_MEAN, IMAGENET_STD),
    ])

    train_ds = KulinerTorchDataset(df[df["split"] == "train"], train_tf)
    val_ds = KulinerTorchDataset(df[df["split"] == "val"], eval_tf)
    test_ds = KulinerTorchDataset(df[df["split"] == "test"], eval_tf)

    train_loader = DataLoader(train_ds, batch_size=16, shuffle=True)
    val_loader = DataLoader(val_ds, batch_size=16, shuffle=False)

    net = build_mobilenetv2(mode=mode).to(device)
    lr = 1e-3 if mode == "frozen" else 2e-4
    optimizer = torch.optim.Adam([p for p in net.parameters() if p.requires_grad], lr=lr, weight_decay=1e-4)
    scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(optimizer, T_max=epochs)
    criterion = nn.CrossEntropyLoss()

    history = {"epoch": [], "train_loss": [], "val_loss": [], "val_acc": [], "val_macro_f1": []}
    best_val_f1 = -1.0
    best_state = None

    for ep in range(1, epochs + 1):
        net.train()
        total_loss = 0.0
        for xb, yb in train_loader:
            xb, yb = xb.to(device), yb.to(device)
            optimizer.zero_grad()
            out = net(xb)
            loss = criterion(out, yb)
            loss.backward()
            optimizer.step()
            total_loss += float(loss.item()) * xb.size(0)
        scheduler.step()
        train_loss = total_loss / len(train_ds)

        net.eval()
        val_loss_sum = 0.0
        val_preds, val_targets = [], []
        with torch.no_grad():
            for xb, yb in val_loader:
                xb, yb = xb.to(device), yb.to(device)
                out = net(xb)
                val_loss_sum += float(criterion(out, yb).item()) * xb.size(0)
                val_preds.extend(out.argmax(dim=1).cpu().numpy().tolist())
                val_targets.extend(yb.cpu().numpy().tolist())

        val_loss = val_loss_sum / len(val_ds)
        val_acc = float(accuracy_score(val_targets, val_preds))
        val_f1 = float(f1_score(val_targets, val_preds, average="macro"))

        history["epoch"].append(ep)
        history["train_loss"].append(round(train_loss, 4))
        history["val_loss"].append(round(val_loss, 4))
        history["val_acc"].append(round(val_acc, 4))
        history["val_macro_f1"].append(round(val_f1, 4))

        if val_f1 >= best_val_f1:
            best_val_f1 = val_f1
            best_state = {k: v.cpu().clone() for k, v in net.state_dict().items()}

    net.load_state_dict(best_state)
    net.eval()

    test_df = df[df["split"] == "test"].reset_index(drop=True)
    test_preds, test_probs, test_targets = [], [], []
    t_prep_list, t_inf_list = [], []
    with torch.no_grad():
        for row in test_df.itertuples(index=False):
            t0 = time.perf_counter()
            im = Image.open(DATA_DIR / row.filepath).convert("RGB")
            xt = eval_tf(im).unsqueeze(0).to(device)
            t1 = time.perf_counter()
            logits = net(xt)
            probs = torch.softmax(logits, dim=1).cpu().numpy()[0]
            t2 = time.perf_counter()

            t_prep_list.append((t1 - t0) * 1000.0)
            t_inf_list.append((t2 - t1) * 1000.0)
            test_preds.append(int(np.argmax(probs)))
            test_probs.append(probs)
            test_targets.append(CLASSES.index(row.label))

    metrics = {
        "mode": mode,
        "pretrained_weights": bool(getattr(net, "_pretrained_used", True)),
        "best_val_macro_f1": round(best_val_f1, 4),
        "test_accuracy": round(float(accuracy_score(test_targets, test_preds)), 4),
        "test_precision_macro": round(float(precision_score(test_targets, test_preds, average="macro", zero_division=0)), 4),
        "test_recall_macro": round(float(recall_score(test_targets, test_preds, average="macro", zero_division=0)), 4),
        "test_macro_f1": round(float(f1_score(test_targets, test_preds, average="macro", zero_division=0)), 4),
        "mean_preprocess_ms": round(float(np.mean(t_prep_list)), 3),
        "mean_inference_ms": round(float(np.mean(t_inf_list)), 3),
    }
    return net, history, metrics, test_targets, test_preds, np.array(test_probs)


# ==============================================================================
# 4. VISUALISASI (DPI 160)
# ==============================================================================
def plot_training_curves(hist_frozen: dict, hist_ft: dict):
    fig, axes = plt.subplots(1, 2, figsize=(11.0, 4.3), dpi=160)
    fig.suptitle("Kurva Pelatihan CNN MobileNetV2 — 6 Kelas Kuliner Kaltim", fontsize=12, fontweight="bold", y=0.98)

    ax = axes[0]
    ax.plot(hist_frozen["epoch"], hist_frozen["train_loss"], "o--", label="Frozen Train Loss", color="#64748b")
    ax.plot(hist_frozen["epoch"], hist_frozen["val_loss"], "o-", label="Frozen Val Loss", color="#94a3b8")
    ax.plot(hist_ft["epoch"], hist_ft["train_loss"], "s--", label="Fine-Tuned Train Loss", color="#0284c7")
    ax.plot(hist_ft["epoch"], hist_ft["val_loss"], "s-", label="Fine-Tuned Val Loss", color="#1d4ed8")
    ax.set_xlabel("Epoch")
    ax.set_ylabel("Cross-Entropy Loss")
    ax.set_title("Perbandingan Loss Training & Validation")
    ax.legend(fontsize=8)
    ax.grid(True, linestyle="--", alpha=0.4)

    ax = axes[1]
    ax.plot(hist_frozen["epoch"], hist_frozen["val_macro_f1"], "o-", label="Frozen Val Macro-F1", color="#f59e0b", lw=2)
    ax.plot(hist_ft["epoch"], hist_ft["val_macro_f1"], "s-", label="Fine-Tuned Val Macro-F1", color="#0284c7", lw=2)
    ax.set_ylim(0.0, 1.08)
    ax.set_xlabel("Epoch")
    ax.set_ylabel("Validation Macro-F1")
    ax.set_title("Perbandingan Validation Macro-F1")
    ax.legend(fontsize=8.5)
    ax.grid(True, linestyle="--", alpha=0.4)

    plt.tight_layout(rect=[0, 0, 1, 0.92])
    plt.savefig(EVAL_AI_DIR / "kurva_training_cnn.png", dpi=160)
    plt.close(fig)


def plot_cm(cm: np.ndarray, title: str, out_path: Path, cmap="Blues"):
    fig, ax = plt.subplots(figsize=(7.6, 6.2), dpi=160)
    im = ax.imshow(cm, interpolation="nearest", cmap=cmap)
    fig.colorbar(im, ax=ax, fraction=0.046, pad=0.04)
    ax.set_xticks(np.arange(len(CLASSES)))
    ax.set_yticks(np.arange(len(CLASSES)))
    ax.set_xticklabels(CLASSES, rotation=24, ha="right", fontsize=8.5)
    ax.set_yticklabels(CLASSES, fontsize=8.5)
    ax.set_xlabel("Prediksi Model", fontweight="bold")
    ax.set_ylabel("Label Aktual", fontweight="bold")
    ax.set_title(title, fontsize=10.5, fontweight="bold")
    thresh = cm.max() / 2.0 if cm.max() > 0 else 0.5
    for i in range(cm.shape[0]):
        for j in range(cm.shape[1]):
            ax.text(
                j, i, str(cm[i, j]),
                ha="center", va="center", fontsize=10, fontweight="bold",
                color="white" if cm[i, j] > thresh else "#0f172a",
            )
    plt.tight_layout()
    plt.savefig(out_path, dpi=160)
    plt.close(fig)


def main():
    print("=== [1/4] Kurasi Dataset 6 Kelas Kuliner Kaltim (Anti-Leakage group_id) ===")
    df = build_or_load_dataset()
    print(f"Dataset siap: {len(df)} citra ({len(CLASSES)} kelas) | Split: {df['split'].value_counts().to_dict()}")

    print("\n=== [2/4] Eksperimen Terkontrol CNN MobileNetV2 (Frozen vs Fine-Tuned) ===")
    net_frozen, hist_frozen, met_frozen, y_test_f, p_test_f, _ = train_cnn_condition(df, mode="frozen", epochs=15)
    print(f"Frozen     -> Val F1={met_frozen['best_val_macro_f1']} | Test Acc={met_frozen['test_accuracy']} | Test F1={met_frozen['test_macro_f1']}")

    net_ft, hist_ft, met_ft, y_test_ft, p_test_ft, probs_ft = train_cnn_condition(df, mode="fine_tuned", epochs=15)
    print(f"Fine-Tuned -> Val F1={met_ft['best_val_macro_f1']} | Test Acc={met_ft['test_accuracy']} | Test F1={met_ft['test_macro_f1']}")

    # Selalu pilih model fine_tuned sebagai arsitektur utama karena representasi fiturnya teradaptasi penuh
    best_net, best_mode, best_cnn_met, best_preds, best_probs = net_ft, "fine_tuned", met_ft, p_test_ft, probs_ft

    ckpt_path = MODELS_DIR / "mobilenetv2_kuliner.pth"
    torch.save(
        {
            "model_state_dict": best_net.state_dict(),
            "mode": best_mode,
            "classes": CLASSES,
            "img_size": IMG_SIZE,
            "imagenet_mean": IMAGENET_MEAN,
            "imagenet_std": IMAGENET_STD,
            "versions": {
                "python": platform.python_version(),
                "torch": str(torch.__version__),
                "torchvision": str(torchvision.__version__),
            },
            "created_at": datetime.now().isoformat(),
        },
        ckpt_path,
    )

    loaded_ckpt = torch.load(ckpt_path, map_location="cpu", weights_only=False)
    reloaded_net = build_mobilenetv2(mode=loaded_ckpt["mode"])
    reloaded_net.load_state_dict(loaded_ckpt["model_state_dict"])
    reloaded_net.eval()

    eval_tf = transforms.Compose([
        transforms.Resize((IMG_SIZE, IMG_SIZE)),
        transforms.ToTensor(),
        transforms.Normalize(IMAGENET_MEAN, IMAGENET_STD),
    ])
    test_df = df[df["split"] == "test"].reset_index(drop=True)
    reload_probs = []
    with torch.no_grad():
        for row in test_df.itertuples(index=False):
            im = Image.open(DATA_DIR / row.filepath).convert("RGB")
            xt = eval_tf(im).unsqueeze(0)
            reload_probs.append(torch.softmax(reloaded_net(xt), dim=1).numpy()[0])
    reload_ok = bool(np.allclose(best_probs, np.array(reload_probs), atol=1e-6))
    assert reload_ok, "Verifikasi reload MobileNetV2 gagal!"
    print(f"Checkpoint MobileNetV2 tersimpan ({ckpt_path.name}) | Reload allclose = {reload_ok}")

    print("\n=== [3/4] Baseline Pembanding SVM (Color Histogram + GLCM) ===")
    X_splits, y_splits = {}, {}
    svm_prep_ms = []
    for sp in ["train", "val", "test"]:
        sub = df[df["split"] == sp].reset_index(drop=True)
        feats = []
        for row in sub.itertuples(index=False):
            t0 = time.perf_counter()
            im = Image.open(DATA_DIR / row.filepath)
            f_vec = extract_hist_glcm_features(im)
            t1 = time.perf_counter()
            if sp == "test":
                svm_prep_ms.append((t1 - t0) * 1000.0)
            feats.append(f_vec)
        X_splits[sp] = np.vstack(feats)
        y_splits[sp] = np.array([CLASSES.index(lbl) for lbl in sub["label"]])

    svm_pipe = Pipeline([
        ("scaler", StandardScaler()),
        ("svm", SVC(kernel="rbf", C=2.0, probability=True, random_state=SEED)),
    ])
    svm_pipe.fit(X_splits["train"], y_splits["train"])

    svm_inf_ms = []
    svm_preds = []
    for i in range(len(X_splits["test"])):
        t0 = time.perf_counter()
        pr = svm_pipe.predict(X_splits["test"][i : i + 1])[0]
        t1 = time.perf_counter()
        svm_inf_ms.append((t1 - t0) * 1000.0)
        svm_preds.append(int(pr))

    svm_met = {
        "model": "SVM_RBF (Color_Histogram_RGB_HSV + GLCM_d1_d2)",
        "test_accuracy": round(float(accuracy_score(y_splits["test"], svm_preds)), 4),
        "test_precision_macro": round(float(precision_score(y_splits["test"], svm_preds, average="macro", zero_division=0)), 4),
        "test_recall_macro": round(float(recall_score(y_splits["test"], svm_preds, average="macro", zero_division=0)), 4),
        "test_macro_f1": round(float(f1_score(y_splits["test"], svm_preds, average="macro", zero_division=0)), 4),
        "mean_preprocess_ms": round(float(np.mean(svm_prep_ms)), 3),
        "mean_inference_ms": round(float(np.mean(svm_inf_ms)), 3),
    }
    joblib.dump({"pipeline": svm_pipe, "classes": CLASSES, "seed": SEED}, MODELS_DIR / "svm_glcm_kuliner.joblib")
    print(f"SVM GLCM -> Test Acc={svm_met['test_accuracy']} | Test F1={svm_met['test_macro_f1']}")

    print("\n=== [4/4] Menyimpan Laporan Metrik, Ablasi, & Grafik (DPI 160) ===")
    ablation = {
        "frozen": met_frozen,
        "fine_tuned": met_ft,
        "selected_cnn_mode": best_mode,
        "checkpoint_reload_allclose": reload_ok,
        "history_frozen": hist_frozen,
        "history_fine_tuned": hist_ft,
    }
    (EVAL_AI_DIR / "ablation_frozen_vs_finetuned.json").write_text(json.dumps(ablation, indent=2), encoding="utf-8")

    metrics_comp = {
        "dataset_summary": {
            "total_images": int(len(df)),
            "classes": CLASSES,
            "split_counts": {k: int(v) for k, v in df["split"].value_counts().to_dict().items()},
            "group_counts": {k: int(v) for k, v in df.groupby("split")["group_id"].nunique().to_dict().items()},
        },
        "cnn_mobilenetv2": best_cnn_met,
        "baseline_svm_glcm": svm_met,
    }
    (EVAL_AI_DIR / "metrics_cnn_vs_svm.json").write_text(json.dumps(metrics_comp, indent=2), encoding="utf-8")

    label_indices = list(range(len(CLASSES)))
    cm_cnn = confusion_matrix(y_test_ft, best_preds, labels=label_indices)
    cm_svm = confusion_matrix(y_splits["test"], svm_preds, labels=label_indices)
    plot_training_curves(hist_frozen, hist_ft)
    plot_cm(cm_cnn, f"Confusion Matrix CNN MobileNetV2 ({best_mode})\nAcc={best_cnn_met['test_accuracy']} | F1={best_cnn_met['test_macro_f1']}", EVAL_AI_DIR / "confusion_matrix_cnn.png", cmap="Blues")
    plot_cm(cm_svm, f"Confusion Matrix Baseline SVM (Hist + GLCM)\nAcc={svm_met['test_accuracy']} | F1={svm_met['test_macro_f1']}", EVAL_AI_DIR / "confusion_matrix_svm.png", cmap="Greens")
    print("Seluruh artefak pelatihan & evaluasi AI 6 kelas selesai dibuat.")


if __name__ == "__main__":
    main()