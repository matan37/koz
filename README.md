# KÖZ

Türkçe harf vurma ve kelime oyunu. Saf HTML, CSS ve JavaScript, kurulum gerekmez.

Harf toplarını vur, elindekilerle kelime kur, gizli altın kelimeyi ara. Tutmayan harfler küle gider,
oyun sonunda külden bir kelime daha çıkarırsın. 30 bölüm ve her gün yenilenen günün oyunu var.

Oynamak için `index.html` dosyasını tarayıcıda aç.

| Dosya | İçinde ne var |
|---|---|
| `mantik.js` | Oyunun kuralları, ekrandan bağımsız |
| `oyun.js` | Oyunun akışı, dokunma, klavye, kayıt |
| `cizim.js` | Toplar, soba ve animasyonlar |
| `hayvanlar.js` | 30 hayvanın çizimi |
| `arkaplan.js` | 30 manzaranın çizimi |
| `kayit.js` | İlerlemeyi tarayıcıda saklama |
| `kelimeler.js` | Altın kelimeler ve günün kelimeleri (şifreli) |
| `sozluk.js` | Kabul edilen kelimeler |
| `test.js` | Kural testleri: `node --test` |
| `denge.js` | Zorluk simülasyonu: `node denge.js` |

Testler için Node.js 18 veya üstü gerekir.
