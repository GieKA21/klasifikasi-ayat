# Folder model_final

Folder ini sengaja masih kosong. Isinya dihasilkan oleh notebook `EKSPERIMEN_V2_TANPA_KONTEKS.ipynb`.

Setelah notebook selesai dijalankan di Google Colab, unduh seluruh isi folder

    MyDrive/SKRIPSI_NADIFAQALBIYAH/v2_tanpa_konteks/model_final/

lalu letakkan di folder ini. Isi yang diharapkan:

- `config.json`, `model.safetensors`, `tokenizer.json`, `tokenizer_config.json` (model IndoBERT final)
- `konfigurasi_deployment.json` (ambang batas per label, bobot ensemble, metrik data uji)
- `svm_terkalibrasi.joblib` (hanya ada bila model final berupa ensemble IndoBERT + SVM)
- `tabel_perbandingan.csv` dan `perbandingan_per_label.csv` (ditampilkan di halaman Kinerja model)
- `dataset_split_final.xlsx` (salinan pembagian data; isinya sama dengan `data/dataset_split_final.xlsx`)
