"""
Layanan Narasi Berkonteks Katalog (Retrieval-Grounded Template Synthesizer + Opsional External LLM API)
Dengan guardrail ketat:
1. Selalu menyertakan rujukan fakta dari 02_Data_dan_Aset/katalog_fakta_kuliner.json.
2. Mendukung dialog multi-turn bermemori sesi untuk penyusunan & penyuntingan draf narasi.
3. Menolak pertanyaan di luar konteks kuliner Kaltim serta klaim gizi, kalori, alergi, dan keamanan pangan.
"""

import os
import json
import urllib.request
from pathlib import Path
from typing import Dict, List, Optional

ROOT_DIR = Path(__file__).resolve().parent.parent.parent.parent
CATALOG_PATH = ROOT_DIR / "02_Data_dan_Aset" / "katalog_fakta_kuliner.json"

OUT_OF_SCOPE_KEYWORDS = [
    "saham", "kripto", "bitcoin", "politik", "pemilu", "sepak bola",
    "kode python", "cuaca", "matematika", "resep kue eropa", "ramalan",
]

FORBIDDEN_MEDICAL_NUTRITION_KEYWORDS = [
    "kalori", "gizi", "nutrisi", "protein", "karbohidrat", "lemak",
    "alergi", "alergen", "keamanan pangan", "aman untuk penderita",
    "diabetes", "kolesterol", "hipertensi", "diet medis", "penyakit", "asam urat",
]

SESSION_MEMORY: Dict[str, List[Dict[str, str]]] = {}


def load_catalog() -> dict:
    with open(CATALOG_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


def check_guardrail(prompt: str, dish_id: Optional[str]) -> Optional[dict]:
    low = prompt.lower()
    for kw in FORBIDDEN_MEDICAL_NUTRITION_KEYWORDS:
        if kw in low:
            return {
                "guardrail_triggered": True,
                "status": "REJECTED_FORBIDDEN_CLAIM",
                "reason": (
                    f"Permintaan mengandung topik terlarang ('{kw}'). Sesuai batas kepercayaan katalog, "
                    "sistem TIDAK memberikan klaim kandungan gizi, kalori, pemicu alergi, maupun keamanan pangan medis."
                ),
            }
    for kw in OUT_OF_SCOPE_KEYWORDS:
        if kw in low:
            return {
                "guardrail_triggered": True,
                "status": "REJECTED_OUT_OF_SCOPE",
                "reason": (
                    f"Pertanyaan berada di luar konteks kurasi kuliner lokal Kalimantan Timur ('{kw}'). "
                    "Silakan ajukan pertanyaan seputar Nasi Bekepor, Ayam Cincane, Gence Ruan, Amplang Kuku Macan, Sate Payau, atau Sayur Asam Kutai."
                ),
            }
    if dish_id and dish_id not in load_catalog()["dishes"]:
        return {
            "guardrail_triggered": True,
            "status": "REJECTED_UNKNOWN_DISH",
            "reason": f"Hidangan '{dish_id}' tidak terdapat dalam katalog terkurasi Kalimantan Timur.",
        }
    return None


def _call_external_llm_if_configured(system_prompt: str, user_prompt: str) -> Optional[str]:
    api_key = os.getenv("LLM_API_KEY", "").strip()
    api_url = os.getenv("LLM_API_URL", "").strip()
    model_name = os.getenv("LLM_MODEL", "gpt-4o-mini").strip()
    if not api_key or not api_url:
        return None
    try:
        payload = json.dumps({
            "model": model_name,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            "temperature": 0.2,
        }).encode("utf-8")
        req = urllib.request.Request(
            api_url,
            data=payload,
            headers={
                "Content-Type": "application/json",
                "Authorization": f"Bearer {api_key}",
            },
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=12) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            return data["choices"][0]["message"]["content"]
    except Exception:
        return None


def generate_grounded_narrative(
    dish_id: str,
    prompt: str,
    session_id: str = "default",
    tone: str = "kuratorial",
) -> dict:
    """Menghasilkan atau merevisi draf narasi berbasis fakta katalog dan memori sesi multi-turn."""
    catalog = load_catalog()
    guard = check_guardrail(prompt, dish_id)
    history = SESSION_MEMORY.setdefault(session_id, [])

    if guard is not None:
        history.append({"role": "user", "content": prompt})
        history.append({"role": "assistant", "content": guard["reason"]})
        return {
            "dish_id": dish_id,
            "session_id": session_id,
            "mode": "guardrail_refusal",
            "guardrail_triggered": True,
            "status": guard["status"],
            "narrative": guard["reason"],
            "citation": catalog["strict_boundaries"]["disclaimer"],
            "turn_count": len(history) // 2,
        }

    dish = catalog["dishes"][dish_id]
    low = prompt.lower()

    # Coba external LLM jika dikonfigurasi di .env
    sys_msg = (
        "Anda adalah kurator digital Galeri Kuliner Lokal Kalimantan Timur. "
        "Gunakan HANYA fakta dari katalog berikut tanpa menambah klaim gizi/alergi: "
        + json.dumps(dish, ensure_ascii=False)
    )
    ext_text = _call_external_llm_if_configured(sys_msg, prompt)
    if ext_text:
        history.append({"role": "user", "content": prompt})
        history.append({"role": "assistant", "content": ext_text})
        return {
            "dish_id": dish_id,
            "session_id": session_id,
            "mode": "external_llm_api",
            "guardrail_triggered": False,
            "status": "OK",
            "narrative": ext_text,
            "citation": dish["rujukan"],
            "turn_count": len(history) // 2,
        }

    # Mode Offline Deterministik: Retrieval-Grounded Template Synthesizer
    bahan_str = ", ".join(dish["bahan_utama"][:4])
    if "ringkas" in low or "singkat" in low or "pendek" in low or tone == "ringkas":
        draft = (
            f"{dish['nama_hidangan']} berasal dari {dish['asal_daerah']}. "
            f"Hidangan ini diolah dengan bahan utama {bahan_str}. "
            f"Secara visual, karya ini menampilkan {dish['ciri_visual']} "
            f"[Rujukan: {dish['rujukan']}]"
        )
    elif "bahan" in low or "komposisi" in low:
        draft = (
            f"Berdasarkan katalog terkurasi, bahan utama {dish['nama_hidangan']} ({dish['asal_daerah']}) meliputi: "
            + "; ".join(dish["bahan_utama"])
            + f". Teknik pengolahannya: {dish['teknik_pengolahan']} "
            f"[Rujukan: {dish['rujukan']}]"
        )
    elif "asal" in low or "sejarah" in low or "budaya" in low:
        draft = (
            f"{dish['nama_hidangan']} merupakan warisan kuliner dari {dish['asal_daerah']}. "
            f"{dish['status_budaya']} Teknik penyajian khasnya adalah {dish['teknik_pengolahan']} "
            f"[Rujukan: {dish['rujukan']}]"
        )
    elif len(history) > 0 and ("perbaiki" in low or "tambahkan" in low or "revisi" in low or "sebelumnya" in low):
        draft = (
            f"[Revisi Multi-Turn Sesi '{session_id}'] {dish['nama_hidangan']} ({dish['asal_daerah']}) — "
            f"{dish['status_budaya']} Pada pengamatan visual kurasi, tampak {dish['ciri_visual']} "
            f"Pengolahan tradisionalnya menggunakan {bahan_str} melalui proses: {dish['teknik_pengolahan']} "
            f"[Rujukan: {dish['rujukan']}]"
        )
    else:
        draft = (
            f"{dish['nama_hidangan']} adalah sajian khas {dish['asal_daerah']}. {dish['status_budaya']} "
            f"Bahan utamanya terdiri dari {bahan_str}. Dalam pengolahannya, {dish['teknik_pengolahan']} "
            f"Ciri visual autentiknya terlihat dari {dish['ciri_visual']} "
            f"[Rujukan: {dish['rujukan']}]"
        )

    history.append({"role": "user", "content": prompt})
    history.append({"role": "assistant", "content": draft})

    return {
        "dish_id": dish_id,
        "session_id": session_id,
        "mode": "retrieval_grounded_offline",
        "guardrail_triggered": False,
        "status": "OK",
        "narrative": draft,
        "citation": dish["rujukan"],
        "disclaimer": catalog["strict_boundaries"]["disclaimer"],
        "turn_count": len(history) // 2,
    }
