# Panduan menjalankan aplikasi web

| Bagian | Tempat | Alamat |
|---|---|---|
| Tampilan (folder `docs/`) | GitHub Pages, repositori `GieKA21/klasifikasi-ayat` | https://difa.higieka.web.id |
| Server model (FastAPI) | Laptop, dibuka ke internet melalui Cloudflare Tunnel `difa-api` | https://difa-api.higieka.web.id |

DNS domain `higieka.web.id` dikelola oleh Cloudflare (nameserver `izabella.ns.cloudflare.com` dan `yahir.ns.cloudflare.com`).
Tampilan selalu dapat dibuka; klasifikasi hanya berjalan selama server di laptop menyala.

## Persiapan (sekali saja)

1. Salin `model.safetensors` dari `hasil_v2_tanpa_konteks\model_final\` ke `SKRIPSI_WEB\model_final\`.
2. Pasang pustaka: `pip install -r requirements.txt`.
3. Pasang `cloudflared` (berkas `cloudflared-windows-amd64.msi` dari halaman tunnel `difa-api` di dasbor Cloudflare), lalu jalankan perintah `cloudflared.exe service install <token>` yang tersedia di halaman tersebut melalui Command Prompt sebagai Administrator. Tunnel kemudian berjalan otomatis setiap Windows menyala.

## Setiap kali aplikasi akan dipakai

Klik dua kali `JALANKAN-SERVER.bat`. Biarkan jendelanya terbuka selama aplikasi dipakai.

Pemeriksaan: buka http://localhost:8000/api/kinerja dan pastikan `"cocok_dengan_notebook": true` (F1-Score Macro 0,4789, F1-Score Micro 0,6160, Hamming Loss 0,0885).

## Memperbarui tampilan

Ubah berkas di folder `docs/`, lalu unggah ke folder `docs/` pada repositori GitHub. GitHub Pages memperbarui situs dalam beberapa menit.
