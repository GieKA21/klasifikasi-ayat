import { api, angka, persen, el, isiInfoModel } from "./umum.js";

const main = document.getElementById("kinerja");
const isi = document.getElementById("isi-kinerja");

const NAMA_KOLOM = {
  model: "Model", ambang: "Ambang batas", f1_macro: "F1-Score Macro", f1_micro: "F1-Score Micro",
  hamming_loss: "Hamming Loss", subset_accuracy: "Akurasi subset",
  nama: "Kategori", f1: "F1-Score", positif_uji: "Ayat positif di data uji",
};

function tabel(id, judul, kolom, baris, sorot) {
  return el("div", { class: "bungkus-tabel", tabindex: "0", role: "region", "aria-labelledby": id },
    el("table", {},
      el("caption", { id }, judul),
      el("thead", {}, el("tr", {}, kolom.map((k, i) =>
        el("th", { scope: "col", class: i ? "angka-sel" : null }, NAMA_KOLOM[k] ?? k)))),
      el("tbody", {}, baris.map((b) => el("tr", { class: sorot?.(b) ? "unggul" : null },
        kolom.map((k, i) => i
          ? el("td", { class: "angka-sel", "data-label": NAMA_KOLOM[k] ?? k },
              typeof b[k] === "number" ? angka(b[k]) : String(b[k] ?? "–").replace(".", ","))
          : el("th", { scope: "row" }, b[k])))))));
}

async function muat() {
  try {
    const k = await api("/api/kinerja");
    const kartuAngka = [
      ["F1-Score Macro", angka(k.f1_macro)], ["F1-Score Micro", angka(k.f1_micro)],
      ["Hamming Loss", angka(k.hamming_loss)],
      ["Ayat benar seluruhnya", `${k.ayat_sempurna} (${persen(k.ayat_sempurna / k.jumlah_ayat)})`],
    ];
    const bagian = [
      el("section", { class: "kartu", "aria-labelledby": "j-ringkas" },
        el("h2", { id: "j-ringkas" }, k.model.nama_model ?? "Model akhir"),
        el("p", { class: "bantuan" },
          `Fungsi kerugian ${k.model.fungsi_kerugian ?? "–"} · ambang batas ${k.model.strategi_ambang ?? "–"} · seed ${k.model.seed ?? "–"}`),
        el("dl", { class: "ringkasan" }, kartuAngka.map(([a, b]) =>
          el("div", { class: "angka" }, el("dt", {}, a), el("dd", {}, b))))),
    ];
    if (k.tabel_perbandingan.length) {
      const kolom = Object.keys(k.tabel_perbandingan[0]);
      bagian.push(el("section", { class: "kartu", style: { "margin-block-start": "1.25rem" } },
        tabel("j-banding", "Perbandingan model pada data uji (IndoBERT: rata-rata ± simpangan baku tiga seed)",
          kolom, k.tabel_perbandingan, (b) => b.model === k.model.nama_model)));
    }
    bagian.push(el("section", { class: "kartu", style: { "margin-block-start": "1.25rem" } },
      tabel("j-label", "F1-Score dan ambang batas setiap kategori",
        ["nama", "f1", "ambang", "positif_uji"],
        k.per_label.map((l) => ({ nama: `${l.kode} · ${l.nama}`, f1: l.f1, ambang: l.ambang, positif_uji: l.positif_uji })))));
    isi.replaceChildren(...bagian);
  } catch (e) {
    isi.replaceChildren(el("p", { class: "pesan galat", role: "alert" },
      e.message.includes("Failed to fetch")
        ? "Server model belum bisa dihubungi. Bila server baru dibangunkan, tunggu sekitar satu menit lalu muat ulang."
        : e.message));
  } finally {
    main.setAttribute("aria-busy", "false");
  }
}

muat();
isiInfoModel();
