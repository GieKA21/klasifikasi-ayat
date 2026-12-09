"""Server aplikasi klasifikasi tematik ayat (FastAPI).

Lokal : uvicorn server:app --port 8000   lalu buka http://localhost:8000
Space : Dockerfile menjalankan server ini di port 7860.
Tampilan (folder docs/) bisa disajikan dari server ini atau dari GitHub Pages;
untuk hosting terpisah, isi alamat API di docs/config.js dan daftarkan domainnya di IZIN_ASAL.
"""
import os
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

import inti

app = FastAPI(title="Klasifikasi Tematik Ayat", docs_url="/api/docs", openapi_url="/api/openapi.json")
IZIN_ASAL = [a for a in os.environ.get("IZIN_ASAL", "https://difa.higieka.web.id").split(",") if a]
app.add_middleware(CORSMiddleware, allow_origins=IZIN_ASAL, allow_methods=["GET", "POST"], allow_headers=["*"])


class Permintaan(BaseModel):
    teks: str | None = Field(default=None, max_length=5000)
    surah: int | None = None
    ayat: int | None = None


@app.get("/api/info")
def info():
    try:
        cfg = inti.paket()["cfg"]
    except FileNotFoundError as e:
        raise HTTPException(503, str(e))
    return {"model": {k: cfg.get(k) for k in ("nama_model", "fungsi_kerugian", "strategi_ambang", "seed")},
            "label": [{"kode": k, "nama": n, "ambang": a}
                      for k, n, a in zip(inti.KODE, cfg["nama_label"], cfg["threshold"])]}


@app.get("/api/surah")
def daftar_surah():
    df = inti.data_uji()
    return [{"surah": int(s), "nama": str(g.nama_surah.iloc[0]), "ayat": sorted(int(a) for a in g.ayat)}
            for s, g in df.groupby("surah")]


@app.post("/api/klasifikasi")
def klasifikasi(p: Permintaan):
    try:
        if p.surah is not None and p.ayat is not None:
            return inti.klasifikasi(surah=p.surah, ayat=p.ayat)
        return inti.klasifikasi(teks=p.teks)
    except FileNotFoundError as e:
        raise HTTPException(503, str(e))
    except (KeyError, ValueError) as e:
        raise HTTPException(422, str(e))


@app.get("/api/kinerja")
def kinerja():
    try:
        return inti.kinerja()
    except FileNotFoundError as e:
        raise HTTPException(503, str(e))


WEB = Path(__file__).resolve().parent / "docs"
app.mount("/", StaticFiles(directory=WEB, html=True), name="web")
