---
title: Klasifikasi Tematik Ayat
emoji: 📖
colorFrom: green
colorTo: yellow
sdk: docker
app_port: 7860
pinned: false
---

# Klasifikasi Multi-Label Terjemahan Ayat Al-Qur'an (IndoBERT)

Aplikasi web penelitian skripsi Nadifa Qalbiyah (Teknik Informatika UIN Alauddin Makassar).
Server FastAPI (`server.py`) memuat model dari `model_final/` dan menyajikan tampilan dari `docs/`.

- `GET  /api/info` – identitas model dan ambang batas 15 label
- `GET  /api/surah` – daftar surah dan ayat data uji
- `POST /api/klasifikasi` – `{"surah": 2, "ayat": 7}` atau `{"teks": "..."}`
- `GET  /api/kinerja` – metrik seluruh data uji dan tabel perbandingan

Jalankan lokal: `pip install -r requirements.txt` lalu `uvicorn server:app --port 8000`, buka http://localhost:8000.
