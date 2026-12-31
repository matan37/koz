<div align="center">

<a href="https://matan37.github.io/koz/"><img src="gorseller/afis.svg" width="100%" alt="KÖZ: Harfleri vur, kelime kur, altın kelimeyi bul"></a>

<br>

<a href="https://matan37.github.io/koz/"><img src="https://img.shields.io/badge/%C5%9E%C4%B0MD%C4%B0%20OYNA-f2701d?style=for-the-badge" height="46" alt="Şimdi oyna"></a>

**Ücretsiz. Kurulum yok. Telefonda da bilgisayarda da çalışır.**

![HTML](https://img.shields.io/badge/HTML-2c2629?style=flat-square&logo=html5&logoColor=ff9a2e)
![CSS](https://img.shields.io/badge/CSS-2c2629?style=flat-square)
![JavaScript](https://img.shields.io/badge/JavaScript-2c2629?style=flat-square&logo=javascript&logoColor=ffc93c)
![Kütüphanesiz](https://img.shields.io/badge/kurulum-gerekmez-e2461d?style=flat-square)

</div>

---

<table>
<tr>
<td width="340"><img src="gorseller/oynanis.webp" width="330" alt="Oynanış: zincir kopuyor, REYHANİ yazılıyor, arkada panda bambudan kayıyor"></td>
<td>

## Nasıl oynanır?

🎯 **Vur.** Sürükleyip nişan al, bırakınca ateş eder. Vurduğun harf eline düşer ve hemen puan verir.

⛓️ **Kopar.** Tavanla bağı kesilen harfler bedavaya gelir.

✍️ **Kur.** Elinde kalan harflerle yazabildiğin kadar kelime yaz. Uzun kelime çok daha fazla puan verir.

🥇 **Bul.** Her bölümde gizli bir altın kelime var. Renkler sana ipucu verir.

🔥 **Külden çıkar.** Tutmayan harfler küle gider. Sonda külden bir kelime daha kurarsın.

</td>
</tr>
</table>

### Renkler ne diyor?

| Renk | Anlamı |
|:---:|---|
| 🟩 | Altın kelimede var, yeri doğru |
| 🟨 | Altın kelimede var, yeri başka |
| ⬜ | Altın kelimede yok, küle gider |

## 30 bölüm, 30 hayvan, 3D manzaralar

<div align="center"><img src="gorseller/manzaralar.webp" width="100%" alt="Oyundan beş 3D bölüm: orman, kar, bambu, çiftlik ve uzay"></div>

- 👆 **Oynayarak öğren:** İlk oyunda ipuçları adım adım gösterir, kural okumak gerekmez.
- ⚔️ **Meydan oku:** Puanını linkle gönder, arkadaşın aynı toplarla seni geçmeye çalışsın.
- 🔥 **Combo:** Üst üste isabetli atışlarda harf puanı 3 katına kadar çıkar.
- 💣 **Özel toplar:** Bomba komşularını düşürür, joker istediğin harf olur.
- 🏅 **Rozetler:** 15 rozet, hepsi jeton kazandırır.
- 🧊 **3D manzaralar:** Gölge, yansıma, sis ve tüylü hayvanlar. Hepsi tarayıcıda, kütüphanesiz çizilir.
- 🎭 **Arkada hayat var:** Şehirde ağ atan kahraman, karda kızakla kayan adam, çiftlikte el sallayan çiftçi, bambudan kayan panda. Çay bardağını, bıyıklı amcayı ve ağaçta kalan kediyi de ara.
- 📱 **Cihazına uyar:** Zayıf cihazda görüntü kalitesini kendisi düşürür, 3D açılamazsa oyun 2D sürer.
- 📒 **Kelime defteri:** Yazdığın her kelime, puanıyla birlikte listede durur.
- 📅 **Günün oyunu:** Herkese aynı toplar, tek hak. Serini bozma.
- 🪙 **Jeton ve mağaza:** Hedef puanı geçtikçe jeton kazan, ekstra atış ya da ipucu al. Gerçek para yok.
- ⏱️ **Süreli bölümler:** 10, 15, 20, 25 ve 30. bölümlerde atışların için 5 dakikan var.
- 🎆 **Piksel efektleri:** Kıvılcım, zincir patlaması, havai fişek ve konfeti.
- 🎵 **Uyarlanan müzik:** Atışın azaldıkça bas, ritim ve ezgi eklenir. Hoparlör düğmesinden açılır.
- 💾 **Kaldığın yerden devam:** İlerlemen tarayıcında durur, kodla başka cihaza taşınır.
- ♿ **Rahat oynanış:** Klavyeyle ve sessiz oynanır. "Hareketi azalt" ayarına uyar.

<details>
<summary><b>⌨️ Klavye kısayolları</b></summary>
<br>

| Tuş | Ne yapar |
|:---:|---|
| <kbd>←</kbd> <kbd>→</kbd> | Nişan al |
| <kbd>Boşluk</kbd> | Ateş et |
| Harfler | Kelimeye harf ekle |
| <kbd>⌫</kbd> | Son harfi sil |
| <kbd>Enter</kbd> | Kelimeyi onayla |

</details>

<details>
<summary><b>🛠️ Geliştirenler için</b></summary>
<br>

Oyunu açmak için `index.html` dosyasını tarayıcıda aç. Testler için Node.js 18 veya üstü gerekir.

```bash
node --test      # kural testleri
node denge.js    # zorluk simülasyonu
```

| Dosya | İçinde ne var |
|---|---|
| `index.html` | Oyunun sayfası, düğmeler ve pencereler |
| `stil.css` | Renkler ve sayfa düzeni |
| `uygulama.webmanifest` | Oyunu telefonun ana ekranına ekleme ayarları |
| `mantik.js` | Oyunun kuralları, ekrandan bağımsız |
| `oyun.js` | Oyunun akışı, dokunma, klavye, kayıt |
| `cizim.js` | Toplar, soba ve animasyonlar |
| `efektler.js` | Piksel efektleri: alev, kıvılcım, havai fişek, konfeti |
| `his.js` | Vuruşta kısa donma ve ekran sarsıntısı |
| `ses.js` | Oyunun sesleri, müziği ve doğa sesleri |
| `ses-kiti.js` | Ses motoru |
| `hayvanlar.js` | 30 hayvanın çizimi |
| `arkaplan.js` | 30 manzaranın çizimi |
| `motor3d.js` | 3D motoru: ışık, gölge, yansıma, tüy, sis, parlama (WebGL2, kütüphanesiz) |
| `modeller3d.js` | 3D karakterler ve eşyalar |
| `sahneler3d.js` | 30 bölümün 3D sahnesi |
| `gorsel3d.js` | 3D'yi oyuna bağlar, kaliteyi cihaza göre ayarlar (`?kalite=0..3` ile denenir) |
| `kayit.js` | İlerlemeyi tarayıcıda saklama |
| `kelimeler.js` | Altın kelimeler ve günün kelimeleri (şifreli) |
| `sozluk.js` | Kabul edilen kelimeler |
| `test.js` | Kural testleri |
| `denge.js` | Zorluk simülasyonu |

</details>

## Kullanılan açık kaynak

- Piksel efektleri: [pixelfx](https://github.com/patch-gg/pixelfx) (MIT)
- Ses motoru ve vuruş hissi: [Game-Anything](https://github.com/HKUDS/Game-Anything) (MIT)

Lisans metinleri ilgili dosyaların başında durur.

## Hak sahibi

© 2026 Mert Atan. Tüm hakları saklıdır. Oyunu oynamak ve bağlantısını paylaşmak serbest, kodu ya da çizimleri kullanmak için izin gerekir. Ayrıntılar [LICENSE](LICENSE) dosyasında.
