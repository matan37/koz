// Zorluk simülasyonu: bilgisayar her bölümü defalarca oynar. Çalıştır: node denge.js
// © 2026 Mert Atan. Kullanım koşulları LICENSE dosyasında.
const fs = require("fs");
const path = require("path");
const M = require("./mantik.js");
const { YAYGIN } = require("./sozluk.js");
const oku = (dosya) => fs.readFileSync(path.join(__dirname, dosya), "utf8");
const { ALTIN_KELIMELER, GUNUN_KELIMELERI } = new Function(
  "coz",
  oku("kelimeler.js") + "; return { ALTIN_KELIMELER, GUNUN_KELIMELERI };",
)(M.coz);

const TEKRAR = 12;
const HAVUZ = [...new Set([...YAYGIN, ...ALTIN_KELIMELER, ...GUNUN_KELIMELERI])];

// devam: altın kelimeyi bulunca bitirmek yerine kalan atışları kullansın mı?
function oyna({ altin, hedef, toplar }, rastgele, devam = false) {
  let atis = M.baslangicAtisi(altin.length);
  let el = [];
  let puan = 0;
  let buldu = false;
  let altinAtisi = 0;
  const kul = [];
  const kelimeler = [];
  const bildigi = HAVUZ.filter(() => rastgele() < 0.35); // insan her kelimeyi bilmez
  let adaylar = HAVUZ.filter((k) => k.length === altin.length && rastgele() < (k === altin ? 0.8 : 0.6));

  // Kelimeyi önce taze harflerle kurar.
  const harfleriSec = (kelime) => {
    const kalan = [...el].sort((a, b) => b.taze - a.taze);
    return [...kelime].map(
      (harf) =>
        kalan.splice(
          kalan.findIndex((h) => h.harf === harf),
          1,
        )[0],
    );
  };
  const kelimeYaz = (kelime) => {
    const secilen = harfleriSec(kelime);
    const renkler = M.renklendir(kelime, altin);
    atis += M.ekAtis(secilen);
    puan += M.tamPuan(kelime) + (kelime === altin ? M.ALTIN_BONUSU : 0);
    el = el.filter((h) => !secilen.includes(h));
    secilen.forEach(({ harf }, i) => (renkler[i] === "gri" ? M.kuleAt(kul, harf) : el.push({ harf, taze: false })));
    kelimeler.push(kelime);
    adaylar = adaylar.filter((k) => k !== kelime && M.renklendir(kelime, k).join() === renkler.join());
    if (kelime === altin) {
      buldu = true;
      altinAtisi = atis;
    }
  };

  for (let tur = 0; tur < 100 && (devam || !buldu); tur++) {
    const harfler = el.map((h) => h.harf);
    const aday = adaylar.filter((k) => M.kurulabilir(k, harfler));
    if (!buldu && aday.length && adaylar.length < 40) {
      kelimeYaz(aday[Math.floor(rastgele() * aday.length)]);
      continue;
    }
    const deger = M.tamPuan;
    const enIyi = bildigi
      .filter((k) => k.length >= (atis ? 4 : 3) && !kelimeler.includes(k) && M.kurulabilir(k, harfler))
      .sort((a, b) => deger(b) - deger(a))[0];
    if (enIyi && (el.length >= 7 || !atis)) {
      kelimeYaz(enIyi);
      continue;
    }
    if (!atis) break;
    const vurulabilen = new Set();
    for (let derece = 8; derece <= 172; derece += 2) {
      const { hedef } = M.atisYolu(toplar, (derece * Math.PI) / 180);
      if (hedef) vurulabilen.add(hedef);
    }
    if (!vurulabilen.size) break;
    const unluAz = harfler.filter((h) => M.UNLULER.includes(h)).length < el.length * 0.42;
    const istek = (t) => (t.halkali ? 5 : 0) + (M.UNLULER.includes(t.harf) === unluAz ? 2 : 0) + rastgele();
    const hedef = [...vurulabilen].map((t) => [istek(t), t]).sort((a, b) => b[0] - a[0])[0][1];
    toplar = toplar.filter((t) => t !== hedef);
    const kopan = M.kopanToplar(toplar);
    toplar = toplar.filter((t) => !kopan.includes(t));
    el.push(...[hedef, ...kopan].map(({ harf }) => ({ harf, taze: true })));
    puan += M.harfPuanlari([hedef, ...kopan].map(({ harf }) => harf));
    atis--;
    M.fazlayiYak(el, kul, buldu ? "" : altin);
  }
  if (buldu) puan += M.kalanAtisOdulu(atis);
  const kulKelimesi = bildigi.filter((k) => M.kurulabilir(k, kul)).sort((a, b) => M.tamPuan(b) - M.tamPuan(a))[0] || "";
  if (kulKelimesi) puan += M.tamPuan(kulKelimesi);
  return {
    puan,
    buldu,
    kelime: kelimeler.length,
    yildiz: M.yildizlar({ puan, hedef, buldu, kulKelimesi, altinAtisi }),
  };
}

function raporla(ad, oyun, tohum) {
  const sonuclar = Array.from({ length: TEKRAR }, (_, t) => oyna(oyun, M.rastgeleUret(tohum * 100 + t), true));
  const yuzde = (f) => `%${Math.round((sonuclar.filter(f).length / TEKRAR) * 100)}`.padEnd(5);
  const ort = (f) => (sonuclar.reduce((t, s) => t + f(s), 0) / TEKRAR).toFixed(0);
  console.log(
    ad.padEnd(10),
    `${oyun.altin.length} harf  puan ${ort((s) => s.puan)}`.padEnd(18),
    `hedef ${oyun.hedef}`.padEnd(11),
    `1. yıldız ${yuzde((s) => s.yildiz[0])} altın ${yuzde((s) => s.buldu)} 3. yıldız ${yuzde((s) => s.yildiz[2])}`,
    `kelime ${ort((s) => s.kelime)}`,
  );
}

ALTIN_KELIMELER.forEach((altin, i) => {
  const bolum = i + 1;
  raporla(`bölüm ${bolum}`, { altin, hedef: M.hedefPuan(bolum), toplar: M.bolumKur(bolum, altin) }, bolum);
});
for (let gun = 1; gun <= 15; gun++) {
  const altin = GUNUN_KELIMELERI[M.gununSirasi(gun, GUNUN_KELIMELERI.length)];
  raporla(`gün ${gun}`, { altin, hedef: M.GUNLUK_HEDEF, toplar: M.gunlukKur(gun, altin) }, 500 + gun);
}
