import re
import unicodedata

def pipeline_preprocessing(teks: str) -> str:
    """
    Pipeline preprocessing teks terjemahan ayat Al-Qur'an (Sama persis dengan Notebook Eksperimen 15):
    1. Unicode Normalization (NFKC)
    2. Case Folding (Lowercase)
    3. Punctuation dan Karakter Nonalfanumerik (hanya pertahankan a-z, 0-9, dan spasi)
    4. Penghapusan Angka / Digit
    5. Whitespace Normalization (normalisasi spasi ganda dan strip)
    """
    t = unicodedata.normalize("NFKC", str(teks))
    t = t.lower()
    t = re.sub(r"[^a-z0-9\s]", " ", t)
    t = re.sub(r"\d+", " ", t)
    t = re.sub(r"\s+", " ", t).strip()
    return t
