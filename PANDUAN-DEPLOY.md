# Panduan menjalankan dan memasang aplikasi web

Aplikasi terdiri atas dua bagian:

| Bagian | Isi | Tempat |
|---|---|---|
| Server model (API) | `server.py`, `inti.py`, `preprocessing.py`, `data/`, `model_final/`, `Dockerfile`, `requirements.txt`, `README.md` | Hugging Face Space (gratis, CPU) |
| Tampilan | folder `docs/` | GitHub Pages, alamat `https://difa.higieka.web.id` |

Server juga menyajikan folder `docs/`, jadi alamat Space saja sudah dapat dipakai tanpa GitHub Pages.

## 0. Lengkapi folder model_final

Salin dari `hasil_v2_tanpa_konteks\model_final\` ke `SKRIPSI_WEB\model_final\`:

- `model.safetensors` (± 498 MB)
- `svm_terkalibrasi.joblib`
- `tokenizer.json`, `tokenizer_config.json`

Berkas `config.json`, `konfigurasi_deployment.json`, `tabel_perbandingan.csv`, dan `perbandingan_per_label.csv` sudah ada.

## 1. Uji di laptop

```
cd SKRIPSI_WEB
pip install -r requirements.txt
uvicorn server:app --port 8000
```

Buka http://localhost:8000. Halaman **Kinerja model** harus menampilkan F1-Score Macro 0,4789, F1-Score Micro 0,6160, dan Hamming Loss 0,0885. Alamat http://localhost:8000/api/kinerja harus memuat `"cocok_dengan_notebook": true`.

## 2. Server di Hugging Face Space

1. Buat akun di https://huggingface.co, lalu **New Space**: SDK **Docker**, hardware **CPU basic (free)**, visibilitas Public.
2. Unggah seluruh isi `SKRIPSI_WEB` (kecuali folder `__pycache__`) melalui **Files → Add file → Upload files**. Berkas besar (`model.safetensors`) otomatis disimpan sebagai LFS.
3. Di **Settings → Variables**, tambahkan `IZIN_ASAL` = `https://difa.higieka.web.id`.
4. Tunggu status **Running**, lalu buka alamat `https://<akun>-<nama-space>.hf.space`.

Space gratis akan tidur bila lama tidak dipakai. Saat dibuka kembali, server perlu waktu untuk menyala dan memuat model.

## 3. Tampilan di GitHub Pages

1. Isi `docs/config.js` dengan alamat Space:
   `export const API_BASE = "https://<akun>-<nama-space>.hf.space";`
2. Buat repositori publik (misalnya `klasifikasi-ayat`) di akun GitHub, unggah **isi** folder `docs/` ke akar repositori (termasuk berkas `CNAME`).
3. **Settings → Pages**: Source = *Deploy from a branch*, branch `main`, folder `/ (root)`. Custom domain: `difa.higieka.web.id`, lalu centang **Enforce HTTPS** setelah sertifikat terbit.

## 4. DNS di NyanHosting

Tambahkan satu record pada domain `higieka.web.id`:

| Tipe | Nama | Nilai |
|---|---|---|
| CNAME | `difa` | `<akun-github>.github.io` |

Record domain utama untuk portofolio di Netlify tidak perlu diubah. Perubahan DNS dapat memerlukan waktu beberapa menit sampai beberapa jam.
