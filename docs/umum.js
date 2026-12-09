import { API_BASE } from "./config.js";

export async function api(jalur, opsi = {}) {
  const r = await fetch(API_BASE + jalur, {
    ...opsi,
    headers: { "Content-Type": "application/json", ...(opsi.headers || {}) },
  });
  if (!r.ok) {
    let pesan = `Server menjawab ${r.status}`;
    try { pesan = (await r.json()).detail || pesan; } catch { /* bukan JSON */ }
    throw new Error(pesan);
  }
  return r.json();
}

const fmt = new Intl.NumberFormat("id-ID", { minimumFractionDigits: 4, maximumFractionDigits: 4 });
export const angka = (x) => (typeof x === "number" ? fmt.format(x) : x ?? "–");
export const persen = (x) => new Intl.NumberFormat("id-ID", { style: "percent", maximumFractionDigits: 1 }).format(x);

// Membuat elemen dengan atribut dan anak; teks selalu sebagai textContent (aman dari injeksi HTML).
export function el(tag, attr = {}, ...anak) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attr)) {
    if (v == null || v === false) continue;
    if (k === "style") for (const [p, nilai] of Object.entries(v)) e.style.setProperty(p, nilai);
    else e.setAttribute(k, v === true ? "" : v);
  }
  for (const a of anak.flat()) if (a != null) e.append(a instanceof Node ? a : document.createTextNode(String(a)));
  return e;
}

// Cadangan untuk peramban yang belum mendukung atribut command/commandfor.
if (!("command" in HTMLButtonElement.prototype)) {
  document.addEventListener("click", (ev) => {
    const b = ev.target.closest("button[commandfor]");
    if (!b) return;
    const d = document.getElementById(b.getAttribute("commandfor"));
    const c = b.getAttribute("command");
    if (c === "show-modal") d?.showModal();
    else if (c === "close") d?.close();
  });
}

// Mengisi dialog "Tentang model" dari /api/info.
export async function isiInfoModel() {
  const wadah = document.getElementById("rincian-model");
  if (!wadah) return null;
  try {
    const info = await api("/api/info");
    const m = info.model;
    wadah.replaceChildren(
      el("dt", {}, "Model"), el("dd", {}, m.nama_model ?? "–"),
      el("dt", {}, "Fungsi kerugian"), el("dd", {}, m.fungsi_kerugian ?? "–"),
      el("dt", {}, "Ambang batas"), el("dd", {}, m.strategi_ambang ?? "–"),
      el("dt", {}, "Seed"), el("dd", {}, m.seed ?? "–"),
      el("dt", {}, "Masukan"), el("dd", {}, "Satu teks terjemahan ayat (tanpa konteks ayat sebelumnya)"),
    );
    return info;
  } catch (e) {
    wadah.replaceChildren(el("dt", {}, "Status"), el("dd", {}, e.message));
    return null;
  }
}
