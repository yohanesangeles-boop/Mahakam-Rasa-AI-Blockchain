"""
Portofolio AI (M5): Ekstraksi Palet Warna Dominan Kuliner Kaltim Menggunakan K-Means Clustering
Menghasilkan 04_Portofolio_AI_dan_Blockchain/Portofolio_AI/palet_kuliner.png
"""

from pathlib import Path
import numpy as np
from PIL import Image
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from sklearn.cluster import KMeans

ROOT = Path(__file__).resolve().parent.parent.parent
OUT_IMG = Path(__file__).resolve().parent / "palet_kuliner.png"

SAMPLES = [
    ("Nasi Bekepor", ROOT / "02_Data_dan_Aset/contoh_uji_integrasi/uji_nasi_bekepor.jpg"),
    ("Ayam Cincane", ROOT / "02_Data_dan_Aset/contoh_uji_integrasi/uji_ayam_cincane.jpg"),
    ("Gence Ruan", ROOT / "02_Data_dan_Aset/contoh_uji_integrasi/uji_gence_ruan.jpg"),
]


def main():
    fig, axes = plt.subplots(3, 2, figsize=(9.5, 8.0), dpi=160)
    fig.suptitle("Portofolio AI (M5): Ekstraksi 5 Warna Dominan Kuliner Kaltim via K-Means", fontsize=12, fontweight="bold", y=0.98)

    for row_idx, (title, img_path) in enumerate(SAMPLES):
        im = Image.open(img_path).convert("RGB").resize((128, 128))
        arr = np.asarray(im, dtype=np.float32)
        pixels = arr.reshape(-1, 3)

        km = KMeans(n_clusters=5, random_state=42, n_init=10)
        labels = km.fit_predict(pixels)
        centers = km.cluster_centers_.astype(np.uint8)
        counts = np.bincount(labels, minlength=5)
        order = np.argsort(-counts)
        centers = centers[order]
        ratios = counts[order] / counts.sum()

        axes[row_idx, 0].imshow(im)
        axes[row_idx, 0].set_title(title, fontsize=10, fontweight="bold")
        axes[row_idx, 0].axis("off")

        ax_p = axes[row_idx, 1]
        start_x = 0.0
        for col, rat in zip(centers, ratios):
            ax_p.barh([0], [rat], left=[start_x], color=col / 255.0, height=0.6, edgecolor="#1e293b")
            hex_c = "#{:02X}{:02X}{:02X}".format(*col)
            if rat > 0.12:
                ax_p.text(start_x + rat / 2, 0, f"{hex_c}\n{rat*100:.0f}%", ha="center", va="center", fontsize=7.5, fontweight="bold", color="white" if col.mean() < 140 else "black")
            start_x += rat
        ax_p.set_xlim(0, 1)
        ax_p.set_yticks([])
        ax_p.set_xticks([0, 0.25, 0.5, 0.75, 1.0])
        ax_p.set_title(f"Palet K-Means (k=5) — {title}", fontsize=9.5)

    plt.tight_layout(rect=[0, 0, 1, 0.95])
    plt.savefig(OUT_IMG, dpi=160)
    plt.close(fig)
    print("PALET_KMEANS_OK:", OUT_IMG)


if __name__ == "__main__":
    main()
