// Alamat server API (FastAPI) yang dijalankan di laptop dan dibuka lewat Cloudflare Tunnel.
// Kosongkan bila tampilan disajikan oleh server yang sama (misalnya saat uji lokal di http://localhost:8000).
export const API_BASE = location.hostname === "difa.higieka.web.id" ? "https://difa-api.higieka.web.id" : "";
