import { api, angka, el, isiInfoModel } from "./umum.js";

const form = document.getElementById("form-klasifikasi");
const pilihSurah = document.getElementById("pilih-surah");
const pilihAyat = document.getElementById("pilih-ayat");
const kotakHasil = document.getElementById("hasil");
const isiHasil = document.getElementById("isi-hasil");
const tombol = document.getElementById("tombol-proses");
let daftarSurah = [];

function isiAyat() {
  const s = daftarSurah.find((x) => String(x.surah) === pilihSurah.value);
  pilihAyat.replaceChildren(...(s?.ayat ?? []).map((a) => el("option", { value: a }, a)));
}

async function muatSurah() {
  try {
    daftarSurah = await api("/api/surah");
    pilihSurah.replaceChildren(...daftarSurah.map((s) =>
      el("option", { value: s.surah }, `${s.surah}. ${s.nama} (${s.ayat.length} ayat)`)));
    pilihSurah.disabled = pilihAyat.disabled = false;
    isiAyat();
  } catch (e) {
    pilihSurah.replaceChildren(el("option", {}, "Gagal memuat"));
    tampilkanGalat(e);
  }
}

function tampilkanGalat(e) {
  const pesan = e.message.includes("Failed to fetch")
    ? "Server model belum bisa dihubungi. Bila server baru dibangunkan, tunggu sekitar satu menit lalu coba lagi."
    : e.message;
  isiHasil.replaceChildren(el("p", { class: "pesan galat", role: "alert" }, pesan));
}

function tabelLabel(h) {
  const adaAsli = h.label[0].asli !== undefined;
  const kepala = ["Kategori", "Probabilitas", "Ambang", adaAsli ? "Status" : "Prediksi"];
  const baris = h.label.map((l) => el("tr", { class: l.prediksi ? "unggul" : null },
    el("th", { scope: "row" }, `${l.kode} · ${l.nama}`),
    el("td", { "data-label": "Probabilitas" }, el("div", { class: "nilai-batang" },
      el("span", { class: "angka-sel" }, angka(l.prob)),
      el("div", { class: `batang${l.prediksi ? " positif" : ""}`, "aria-hidden": "true",
        style: { "--p": l.prob, "--t": l.ambang } }))),
    el("td", { class: "angka-sel", "data-label": "Ambang" }, angka(l.ambang)),
    adaAsli
      ? el("td", { "data-label": "Status" }, el("span", { class: `status ${l.status}` }, l.status))
      : el("td", { "data-label": "Prediksi" }, l.prediksi ? "Ya" : "Tidak"),
  ));
  return el("div", { class: "bungkus-tabel", tabindex: "0", role: "region", "aria-labelledby": "cap-label" },
    el("table", {},
      el("caption", { id: "cap-label" }, "Probabilitas dan ambang batas setiap kategori"),
      el("thead", {}, el("tr", {}, kepala.map((k) => el("th", { scope: "col" }, k)))),
      el("tbody", {}, baris)));
}

function tampilkanHasil(h) {
  const prediksi = h.label.filter((l) => l.prediksi);
  const bagian = [];
  if (h.sumber) bagian.push(el("h3", {}, `QS ${h.sumber.nama_surah}/${h.sumber.surah}: ${h.sumber.ayat}`));
  bagian.push(el("blockquote", { class: "teks-ayat" }, h.teks));
  bagian.push(el("h3", {}, "Kategori yang diprediksi"));
  bagian.push(el("ul", { class: "chip-daftar" }, prediksi.length
    ? prediksi.map((l) => el("li", { class: "chip" }, l.nama))
    : [el("li", { class: "chip kosong" }, "Tidak ada kategori melewati ambang batas")]));
  if (h.metrik) {
    const m = h.metrik;
    const asli = h.label.filter((l) => l.asli).map((l) => l.nama);
    bagian.push(el("p", {}, el("strong", {}, "Label asli: "), asli.join(", ") || "–"));
    bagian.push(el("dl", { class: "ringkasan" },
      [["Hamming Loss", angka(m.hamming_loss)], ["F1-Score", angka(m.f1)], ["Precision", angka(m.precision)],
       ["Recall", angka(m.recall)], ["Label salah", `${m.fp + m.fn} dari 15`]]
        .map(([k, v]) => el("div", { class: "angka" }, el("dt", {}, k), el("dd", {}, v)))));
  }
  bagian.push(tabelLabel(h));
  bagian.push(el("p", { class: "legenda" },
    el("span", {}, "Garis emas: ambang batas"),
    ...(h.metrik ? [el("span", {}, "TP: label asli dan diprediksi · FP: diprediksi, bukan label asli · FN: label asli yang terlewat · TN: bukan label dan tidak diprediksi")] : [])));
  isiHasil.replaceChildren(...bagian);
}

form.addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const mode = new FormData(form).get("mode");
  const muatan = mode === "ayat"
    ? { surah: Number(pilihSurah.value), ayat: Number(pilihAyat.value) }
    : { teks: document.getElementById("isi-teks").value.trim() };
  if (mode === "teks" && !muatan.teks) {
    isiHasil.replaceChildren(el("p", { class: "pesan galat", role: "alert" }, "Isi teks terjemahan terlebih dahulu."));
    return;
  }
  tombol.disabled = true; kotakHasil.setAttribute("aria-busy", "true"); isiHasil.hidden = true;
  try {
    const hasil = await api("/api/klasifikasi", { method: "POST", body: JSON.stringify(muatan) });
    const ganti = () => tampilkanHasil(hasil);
    document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches
      ? document.startViewTransition(ganti) : ganti();
  } catch (e) {
    tampilkanGalat(e);
  } finally {
    tombol.disabled = false; kotakHasil.setAttribute("aria-busy", "false"); isiHasil.hidden = false;
  }
});

pilihSurah.addEventListener("change", isiAyat);
muatSurah();
isiInfoModel();
