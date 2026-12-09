"""Logika model dan data aplikasi web (tanpa Streamlit).

Model dan ambang batas dibaca dari folder model_final hasil notebook EKSPERIMEN_V2 (Kaggle/Colab).
Masukan model adalah satu teks terjemahan ayat (tanpa konteks ayat sebelumnya).
"""
import json
import os
from functools import lru_cache
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
import torch
from sklearn.metrics import f1_score, hamming_loss
from transformers import AutoModelForSequenceClassification, AutoTokenizer

from preprocessing import pipeline_preprocessing

BASE = Path(__file__).resolve().parent
MODEL_DIR = Path(os.environ.get("DIFA_MODEL_DIR", BASE / "model_final"))
DATA_UJI = BASE / "data" / "data_uji.csv"
KODE = [f"C{i}" for i in range(1, 16)]
NAMA_BAWAAN = [
    "Arkanul Islam", "Iman", "Al-Qur'an", "Ilmu dan Cabang-Cabangnya", "Amal", "Dakwah", "Jihad",
    "Manusia dan Hubungan Kemasyarakatan", "Akhlak", "Peraturan yang Berhubungan dengan Harta",
    "Hal-Hal yang Berkaitan dengan Hukum", "Negara dan Masyarakat", "Pertanian dan Perdagangan",
    "Sejarah dan Kisah-Kisah", "Agama-Agama",
]


def _konfigurasi() -> dict:
    berkas = MODEL_DIR / "konfigurasi_deployment.json"
    if not berkas.exists():
        raise FileNotFoundError("Folder model_final belum berisi model hasil notebook EKSPERIMEN_V2.")
    cfg = json.loads(berkas.read_text(encoding="utf-8"))
    ambang = cfg.get("threshold", 0.50)
    cfg["threshold"] = [float(ambang)] * 15 if isinstance(ambang, (int, float)) else [float(a) for a in ambang]
    cfg["max_length"] = int(cfg.get("max_length", 256))
    cfg.setdefault("ensemble", {"pakai": False, "bobot_indobert": 1.0, "file_svm": None})
    label = cfg.get("label")
    cfg["nama_label"] = [label[str(i)] for i in range(15)] if label else NAMA_BAWAAN
    return cfg


@lru_cache(maxsize=1)
def paket() -> dict:
    cfg = _konfigurasi()
    torch.set_num_threads(max(1, (os.cpu_count() or 2)))
    perangkat = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    tokenizer = AutoTokenizer.from_pretrained(str(MODEL_DIR))
    model = AutoModelForSequenceClassification.from_pretrained(str(MODEL_DIR)).float().to(perangkat).eval()
    svm = joblib.load(MODEL_DIR / cfg["ensemble"]["file_svm"]) if cfg["ensemble"].get("pakai") else None
    return {"cfg": cfg, "tokenizer": tokenizer, "model": model, "perangkat": perangkat, "svm": svm}


@lru_cache(maxsize=1)
def data_uji() -> pd.DataFrame:
    return pd.read_csv(DATA_UJI)


def probabilitas(teks_bersih: list[str], ukuran_batch: int = 32) -> np.ndarray:
    p = paket()
    hasil = []
    for i in range(0, len(teks_bersih), ukuran_batch):
        enc = p["tokenizer"](teks_bersih[i:i + ukuran_batch], truncation=True, max_length=p["cfg"]["max_length"],
                             padding=True, return_tensors="pt").to(p["perangkat"])
        with torch.no_grad():
            hasil.append(torch.sigmoid(p["model"](**enc).logits).float().cpu().numpy())
    prob = np.vstack(hasil)
    if p["svm"] is not None:
        w = float(p["cfg"]["ensemble"]["bobot_indobert"])
        prob_svm = p["svm"]["model"].predict_proba(p["svm"]["vektorisasi"].transform(teks_bersih))
        prob = w * prob + (1 - w) * prob_svm
    return prob


def metrik_ayat(y: np.ndarray, pred: np.ndarray) -> dict:
    tp = int(((y == 1) & (pred == 1)).sum()); fp = int(((y == 0) & (pred == 1)).sum())
    fn = int(((y == 1) & (pred == 0)).sum()); tn = int(((y == 0) & (pred == 0)).sum())
    return {"tp": tp, "fp": fp, "fn": fn, "tn": tn, "hamming_loss": (fp + fn) / 15,
            "precision": tp / (tp + fp) if tp + fp else 0.0,
            "recall": tp / (tp + fn) if tp + fn else 0.0,
            "f1": 2 * tp / (2 * tp + fp + fn) if 2 * tp + fp + fn else 0.0}


def klasifikasi(teks: str | None = None, surah: int | None = None, ayat: int | None = None) -> dict:
    """Klasifikasi satu ayat data uji (surah+ayat) atau satu teks bebas dari pengguna."""
    cfg = paket()["cfg"]
    asli, sumber = None, None
    if surah is not None and ayat is not None:
        df = data_uji()
        baris = df[(df.surah == surah) & (df.ayat == ayat)]
        if baris.empty:
            raise KeyError("Ayat tidak ada di data uji.")
        b = baris.iloc[0]
        teks, bersih = str(b.terjemahan), str(b.teks_final)
        asli = b[KODE].to_numpy(dtype=int)
        sumber = {"surah": int(b.surah), "nama_surah": str(b.nama_surah), "ayat": int(b.ayat)}
    else:
        bersih = pipeline_preprocessing(teks or "")
        if not bersih:
            raise ValueError("Teks kosong setelah preprocessing.")
    prob = probabilitas([bersih])[0]
    ambang = np.array(cfg["threshold"])
    pred = (prob >= ambang).astype(int)
    label = []
    for i in range(15):
        item = {"kode": KODE[i], "nama": cfg["nama_label"][i], "prob": float(prob[i]),
                "ambang": float(ambang[i]), "prediksi": int(pred[i])}
        if asli is not None:
            a, q = int(asli[i]), int(pred[i])
            item["asli"] = a
            item["status"] = "TP" if a and q else "FP" if q else "FN" if a else "TN"
        label.append(item)
    return {"teks": teks, "teks_bersih": bersih, "sumber": sumber, "label": label,
            "metrik": metrik_ayat(asli, pred) if asli is not None else None}


@lru_cache(maxsize=1)
def kinerja() -> dict:
    """Evaluasi seluruh data uji (dihitung sekali) beserta tabel perbandingan dari notebook."""
    p, df = paket(), data_uji()
    y = df[KODE].to_numpy(dtype=int)
    pred = (probabilitas(df.teks_final.astype(str).tolist()) >= np.array(p["cfg"]["threshold"])).astype(int)
    sempurna = int((y == pred).all(axis=1).sum())
    per_label = f1_score(y, pred, average=None, zero_division=0)

    def csv(nama):
        f = MODEL_DIR / nama
        return json.loads(pd.read_csv(f).to_json(orient="records")) if f.exists() else []

    cfg = p["cfg"]
    hasil = {
        "model": {k: cfg.get(k) for k in ("nama_model", "fungsi_kerugian", "strategi_ambang", "seed")},
        "jumlah_ayat": len(df), "ayat_sempurna": sempurna,
        "f1_macro": float(f1_score(y, pred, average="macro", zero_division=0)),
        "f1_micro": float(f1_score(y, pred, average="micro", zero_division=0)),
        "hamming_loss": float(hamming_loss(y, pred)),
        "per_label": [{"kode": KODE[i], "nama": cfg["nama_label"][i], "f1": float(per_label[i]),
                       "ambang": cfg["threshold"][i], "positif_uji": int(y[:, i].sum())} for i in range(15)],
        "tabel_perbandingan": csv("tabel_perbandingan.csv"),
        "metrik_notebook": cfg.get("metrik_test", {}),
    }
    m = hasil["metrik_notebook"]
    hasil["cocok_dengan_notebook"] = bool(m) and all(abs(hasil[k] - m[k]) < 1e-3 for k in ("f1_macro", "f1_micro", "hamming_loss"))
    return hasil
