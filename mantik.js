const HARF_PUANI = {
  a: 1,
  b: 3,
  c: 4,
  ç: 4,
  d: 3,
  e: 1,
  f: 7,
  g: 5,
  ğ: 8,
  h: 5,
  ı: 2,
  i: 1,
  j: 10,
  k: 1,
  l: 1,
  m: 2,
  n: 1,
  o: 2,
  ö: 7,
  p: 5,
  r: 1,
  s: 2,
  ş: 4,
  t: 1,
  u: 2,
  ü: 3,
  v: 7,
  y: 3,
  z: 4,
  "*": 0,
};
const JOKER = "*";
const UNLULER = "aeıioöuü";
const HARF_SIKLIGI =
  "aaaaaaaaaaaaeeeeeeeeeiiiiiiiiııııınnnnnnnrrrrrrrlllllllkkkkkkddddmmmmttttyyyssssuuuuoooobbbüüüşşzzzgghhççccppvğğöf";

const SUTUN = 8;
const SATIR = 6;
const SATIR_ARALIGI = 0.866;
const DOLULUK = [1, 0.9, 0.78, 0.68, 0.6, 0.5];
const NAMLU = { x: 4, y: 7.15 };
const KIVILCIM_YARICAPI = 0.14;
const CARPMA_MESAFESI = 0.56;
const ADIM = 0.03;

const EL_SINIRI = 16;
const KUL_SINIRI = 16;
const EN_KISA_KELIME = 3;
const ALTIN_BONUSU = 50;
const KALAN_ATIS_BONUSU = 5;
const KUL_YILDIZI_UZUNLUGU = 5;
const USTALIK_ATISI = 5;
const HEDIYE_HARFLER = ["k", "ü", "l"];

const ALFABE = "abcçdefgğhıijklmnoöprsştuüvyz";

function kaydir(metin, adim) {
  return [...metin]
    .map((harf) => {
      const sira = ALFABE.indexOf(harf);
      if (sira < 0) return harf;
      return ALFABE[(sira + adim + ALFABE.length) % ALFABE.length];
    })
    .join("");
}
const sifrele = (metin) => kaydir(metin, 7);
const coz = (metin) => kaydir(metin, -7);

function rastgeleUret(tohum) {
  return () => {
    tohum = (tohum + 0x6d2b79f5) | 0;
    let x = Math.imul(tohum ^ (tohum >>> 15), 1 | tohum);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function karistir(liste, rastgele = Math.random) {
  for (let i = liste.length - 1; i > 0; i--) {
    const j = Math.floor(rastgele() * (i + 1));
    [liste[i], liste[j]] = [liste[j], liste[i]];
  }
  return liste;
}

function topKonumu(top) {
  return { x: top.sutun + 0.5 + (top.satir % 2 ? 0.5 : 0), y: 0.5 + top.satir * SATIR_ARALIGI };
}

function komsuMu(a, b) {
  const p = topKonumu(a);
  const q = topKonumu(b);
  return a !== b && Math.hypot(p.x - q.x, p.y - q.y) < 1.05;
}

function ozelTopSayisi(bolum) {
  return {
    bomba: bolum >= 5 && bolum % 3 !== 0 ? (bolum > 20 ? 2 : 1) : 0,
    joker: bolum >= 6 && bolum % 2 === 0 ? 1 : 0,
  };
}

function ozelToplariKoy(toplar, altinToplari, bolum) {
  const rastgele = rastgeleUret(bolum * 104729 + 7);
  const { bomba, joker } = ozelTopSayisi(bolum);
  const yerler = karistir(
    toplar.filter((top) => top.satir > 0 && top.satir < 5 && !altinToplari.has(top)),
    rastgele,
  );
  yerler.slice(0, bomba).forEach((top) => (top.bomba = true));
  yerler.slice(bomba, bomba + joker).forEach((top) => (top.harf = JOKER));
}

function bolumKur(bolum, altin, ozel = false) {
  const rastgele = rastgeleUret(bolum * 7919 + 13);
  const toplar = [];
  for (let satir = 0; satir < SATIR; satir++) {
    const genislik = satir % 2 ? SUTUN - 1 : SUTUN;
    for (let sutun = 0; sutun < genislik; sutun++) {
      const top = { satir, sutun };
      const asili = satir === 0 || toplar.some((ust) => ust.satir === satir - 1 && komsuMu(ust, top));
      if (satir === 0 || (asili && rastgele() < DOLULUK[satir])) toplar.push(top);
    }
  }
  const yerler = karistir(
    toplar.filter((top) => top.satir > 0),
    rastgele,
  );
  [...altin].forEach((harf, i) => {
    yerler[i].harf = harf;
    yerler[i].halkali = i < Math.ceil(altin.length / 2);
  });
  toplar.forEach((top, i) => {
    top.id = i;
    top.halkali = Boolean(top.halkali);
    if (!top.harf) top.harf = HARF_SIKLIGI[Math.floor(rastgele() * HARF_SIKLIGI.length)];
  });
  if (ozel) ozelToplariKoy(toplar, new Set(yerler.slice(0, altin.length)), bolum);
  return toplar;
}

function atisYolu(toplar, aci) {
  const merkezler = toplar.map(topKonumu);
  const sol = KIVILCIM_YARICAPI;
  const sag = SUTUN - KIVILCIM_YARICAPI;
  let { x, y } = NAMLU;
  let dx = Math.cos(aci) * ADIM;
  const dy = -Math.sin(aci) * ADIM;
  const noktalar = [{ x, y }];
  for (let i = 0; i < 3000 && y > 0; i++) {
    x += dx;
    y += dy;
    if (x < sol || x > sag) {
      x = x < sol ? sol : sag;
      dx = -dx;
      noktalar.push({ x, y });
    }
    const k = merkezler.findIndex((m) => Math.hypot(m.x - x, m.y - y) < CARPMA_MESAFESI);
    if (k >= 0) return { noktalar: [...noktalar, { x, y }], hedef: toplar[k] };
  }
  return { noktalar: [...noktalar, { x, y }], hedef: null };
}

function kopanToplar(toplar) {
  const bagli = new Set(toplar.filter((top) => top.satir === 0));
  const yigin = [...bagli];
  while (yigin.length) {
    const suanki = yigin.pop();
    for (const top of toplar) {
      if (!bagli.has(top) && komsuMu(suanki, top)) {
        bagli.add(top);
        yigin.push(top);
      }
    }
  }
  return toplar.filter((top) => !bagli.has(top));
}

function dusenToplar(toplar, hedef) {
  const dusen = new Set([hedef]);
  for (const top of dusen) {
    if (top.bomba) toplar.filter((diger) => komsuMu(top, diger)).forEach((diger) => dusen.add(diger));
  }
  const kalan = toplar.filter((top) => !dusen.has(top));
  return [...dusen, ...kopanToplar(kalan)];
}

const EN_COK_CARPAN = 3;

const isabetliMi = (dusen, bilinenler) => dusen.length > 1 || dusen[0].halkali || bilinenler.has(dusen[0].harf);

const comboCarpani = (combo) => Math.max(1, Math.min(EN_COK_CARPAN, combo));

function harfleriSay(harfler) {
  const sayim = {};
  for (const harf of harfler) sayim[harf] = (sayim[harf] || 0) + 1;
  return sayim;
}

function kurulabilir(kelime, harfler) {
  const kalan = harfleriSay(harfler);
  for (const harf of kelime) {
    if (!kalan[harf]) return false;
    kalan[harf]--;
  }
  return true;
}

function renklendir(kelime, altin) {
  const renkler = Array(kelime.length).fill("gri");
  const kalan = {};
  [...altin].forEach((harf, i) => {
    if (kelime[i] === harf) renkler[i] = "yesil";
    else kalan[harf] = (kalan[harf] || 0) + 1;
  });
  [...kelime].forEach((harf, i) => {
    if (renkler[i] === "gri" && kalan[harf] > 0) {
      renkler[i] = "sari";
      kalan[harf]--;
    }
  });
  return renkler;
}

const uzunlukCarpani = (uzunluk) => Math.max(1, uzunluk - 2);

function tamPuan(kelime) {
  const toplam = [...kelime].reduce((t, harf) => t + HARF_PUANI[harf], 0);
  return toplam * uzunlukCarpani(kelime.length);
}

const harfPuanlari = (harfler) => harfler.reduce((t, harf) => t + HARF_PUANI[harf], 0);

function puanDokumu({ toplanan, comboPuani = 0, kelimeler, altin, atis, avBitti, kulKelimesi }) {
  const buldu = kelimeler.includes(altin);
  const dokum = {
    harf: harfPuanlari(toplanan),
    combo: comboPuani,
    kelime: kelimeler.reduce((t, kelime) => t + tamPuan(kelime), 0),
    altin: buldu ? ALTIN_BONUSU : 0,
    kalanAtis: buldu && avBitti ? kalanAtisOdulu(atis) : 0,
    kul: kulKelimesi ? tamPuan(kulKelimesi) : 0,
  };
  return { ...dokum, toplam: Object.values(dokum).reduce((a, b) => a + b, 0) };
}

const ekAtis = (harfler) => Math.max(0, harfler.filter(({ taze }) => taze).length - 4);

function kelimeHatasi(kelime, kullanilanlar, sozluk) {
  if (kelime.length < EN_KISA_KELIME) return "kisa";
  if (!sozluk.has(kelime)) return "sozlukte-yok";
  if (kullanilanlar.includes(kelime)) return "tekrar";
  return null;
}

function fazlayiYak(el, kul, altin) {
  while (!altin && el.length > EL_SINIRI && el.some(({ taze }) => !taze)) {
    const i = el.findIndex(({ taze }) => !taze);
    kuleAt(kul, el.splice(i, 1)[0].harf);
  }
  const gereken = harfleriSay(altin);
  while (el.length > EL_SINIRI) {
    const eldeki = harfleriSay(el.map(({ harf }) => harf));
    let i = el.length - 1;
    while (i > 0 && (el[i].harf === JOKER || eldeki[el[i].harf] <= (gereken[el[i].harf] || 0))) i--;
    kuleAt(kul, el.splice(i, 1)[0].harf);
  }
}

function kuleAt(kul, harf) {
  if (kul.length < KUL_SINIRI) kul.push(harf);
}

const baslangicAtisi = (altinUzunlugu) => altinUzunlugu + 7;
const HEDEFLER = [
  160, 180, 250, 170, 190, 190, 370, 220, 250, 220, 320, 270, 310, 190, 460, 200, 400, 270, 290, 220, 490, 240, 660, 480,
  410, 360, 300, 390, 510, 350,
];
const hedefPuan = (bolum) => HEDEFLER[bolum - 1];
const GUNLUK_HEDEF = 170;
const kalanAtisOdulu = (kalanAtis) => KALAN_ATIS_BONUSU * kalanAtis;

function yardimHarfSayisi(deneme) {
  if (deneme >= 5) return 2;
  return deneme >= 3 ? 1 : 0;
}

function yildizlar({ puan, hedef, buldu, kulKelimesi, altinAtisi }) {
  return [puan >= hedef, buldu, kulKelimesi.length >= KUL_YILDIZI_UZUNLUGU || (buldu && altinAtisi >= USTALIK_ATISI)];
}

const bolumSuresi = (bolum) => (bolum >= 10 && bolum % 5 === 0 ? 300 : 0);

const HEDEF_JETONU = 20;
const TEKRAR_JETONU = 5;
const EN_COK_JETON = 36 ** 3 - 1;
const MAGAZA = { atis: { fiyat: 20, adet: 2 }, ipucu: { fiyat: 30 } };

function hedefJetonu(puan, hedef, enIyi = 0) {
  if (puan < hedef) return 0;
  return enIyi >= hedef ? TEKRAR_JETONU : HEDEF_JETONU;
}

function baslangicParasi(ilerleme) {
  const gecilen = HEDEFLER.filter((hedef, i) => tamSayi(ilerleme?.[i + 1]?.p) >= hedef).length;
  return { k: gecilen * HEDEF_JETONU, h: 0 };
}

function paraTemizle(para) {
  const k = tamSayi(para?.k, EN_COK_JETON);
  return { k, h: tamSayi(para?.h, k) };
}

function paraBirlestir(a, b) {
  const [x, z] = [paraTemizle(a), paraTemizle(b)];
  return paraTemizle({ k: Math.max(x.k, z.k), h: Math.max(x.h, z.h) });
}

const bakiye = ({ k, h }) => k - h;

function satinAlmaEngeli(urun, { jeton, gunluk, avda, alinan, sureBitti, buldu, ipucuVar, kapaliYuva }) {
  if (gunluk) return "gunluk";
  if (!avda) return "bitti";
  if (urun === "ipucu" && ipucuVar) return "ipucu-acik";
  if (alinan) return "alindi";
  if (urun === "atis" && sureBitti) return "sure";
  if (urun === "ipucu" && (buldu || !kapaliYuva)) return "gerek-yok";
  return jeton < MAGAZA[urun].fiyat ? "jeton" : null;
}

const ROZETLER = [
  { id: "altin", ad: "İlk altın", nasil: "Bir altın kelime bul", jeton: 5, kosul: (d) => d.gecilen >= 1 || d.altin },
  { id: "harf7", ad: "Uzun soluk", nasil: "7 harfli kelime yaz", jeton: 10, kosul: (d) => d.uzunluk >= 7 },
  { id: "harf8", ad: "Söz ustası", nasil: "8 harfli kelime yaz", jeton: 20, kosul: (d) => d.uzunluk >= 8 },
  { id: "combo5", ad: "Durdurulamaz", nasil: "Üst üste 5 isabetli atış yap", jeton: 10, kosul: (d) => d.combo >= 5 },
  { id: "cig", ad: "Çığ", nasil: "Tek atışta 6 harf düşür", jeton: 10, kosul: (d) => d.dusen >= 6 },
  { id: "bomba", ad: "Güm!", nasil: "Bir bomba patlat", jeton: 5, kosul: (d) => d.bomba },
  { id: "joker", ad: "Her kalıba girer", nasil: "Jokerle kelime yaz", jeton: 5, kosul: (d) => d.joker },
  { id: "kelime10", ad: "Çenesi düşük", nasil: "Bir oyunda 10 kelime yaz", jeton: 10, kosul: (d) => d.kelimeSayisi >= 10 },
  { id: "puan500", ad: "500 kulübü", nasil: "Bir oyunda 500 puan yap", jeton: 20, kosul: (d) => d.puan >= 500 },
  { id: "yildiz3", ad: "Üçü bir arada", nasil: "Bir bölümde 3 yıldız al", jeton: 10, kosul: (d) => d.yildiz >= 3 },
  { id: "seri3", ad: "Alışkanlık", nasil: "Günün oyununda 3 gün üst üste", jeton: 10, kosul: (d) => d.seri >= 3 },
  { id: "seri7", ad: "Haftanın yıldızı", nasil: "Günün oyununda 7 gün üst üste", jeton: 20, kosul: (d) => d.seri >= 7 },
  { id: "meydan", ad: "Meydan benim", nasil: "Meydan okuyan arkadaşını geç", jeton: 10, kosul: (d) => d.meydan },
  { id: "bolum10", ad: "Yolun üçte biri", nasil: "10 bölüm geç", jeton: 20, kosul: (d) => d.gecilen >= 10 },
  { id: "bolum30", ad: "Köz ustası", nasil: "30 bölümün hepsini geç", jeton: 50, kosul: (d) => d.gecilen >= 30 },
];

const rozetTemizle = (rozetler) =>
  ROZETLER.filter(({ id }) => Array.isArray(rozetler) && rozetler.includes(id)).map(({ id }) => id);

const yeniRozetler = (durum, alinanlar) => ROZETLER.filter(({ id, kosul }) => !alinanlar.includes(id) && kosul(durum));

const rozetBirlestir = (a, b) => rozetTemizle([...rozetTemizle(a), ...rozetTemizle(b)]);

function gecmisDurum(ilerleme, seri) {
  const kayitlar = Object.values(ilerleme && typeof ilerleme === "object" ? ilerleme : {}).map(ilerlemeTemizle);
  return {
    gecilen: kayitlar.filter(({ g }) => g).length,
    yildiz: Math.max(0, ...kayitlar.map(({ y }) => y)),
    puan: Math.max(0, ...kayitlar.map(({ p }) => p), tamSayi(seri?.rekor)),
    seri: tamSayi(seri?.seri),
  };
}

const meydanYaz = ({ bolum, gun, puan }) => `${gun ? `g${gun}` : bolum}-${puan}`;

function meydanCoz(metin, bolumSayisi) {
  const eslesme = /^(g?)([1-9]\d{0,4})-([1-9]\d{0,4})$/.exec(String(metin ?? ""));
  if (!eslesme) return null;
  const [no, puan] = [Number(eslesme[2]), Number(eslesme[3])];
  if (eslesme[1]) return { bolum: null, gun: no, puan };
  return no <= bolumSayisi ? { bolum: no, gun: null, puan } : null;
}

function gunNumarasi(tarih) {
  const bugun = Date.UTC(tarih.getFullYear(), tarih.getMonth(), tarih.getDate());
  return Math.round((bugun - Date.UTC(2026, 11, 23)) / 86400000) + 1;
}

const gununSirasi = (gun, adet) => (((gun - 1) % adet) + adet) % adet;

const gunlukKur = (gun, altin) => bolumKur(1000 + gun, altin);

function seriGuncelle(eski, gun, yildizSayisi, puan) {
  const seri = { seri: 0, rekor: 0, oyun: 0, son: null, ...eski };
  if (seri.son !== null && gun <= seri.son) return seri;
  const ardisik = seri.son === gun - 1;
  seri.seri = yildizSayisi > 0 ? (ardisik ? seri.seri : 0) + 1 : 0;
  seri.rekor = Math.max(seri.rekor, puan);
  seri.oyun++;
  seri.son = gun;
  return seri;
}

const tamSayi = (deger, enCok = 1e6) => (Number.isFinite(deger) && deger > 0 ? Math.min(enCok, Math.floor(deger)) : 0);

function ilerlemeTemizle(kayit) {
  const y = tamSayi(kayit?.y, 3);
  const g = typeof kayit?.g === "boolean" ? kayit.g : y > 0;
  return { y, g, p: tamSayi(kayit?.p), d: tamSayi(kayit?.d) || (kayit ? 1 : 0) };
}

function ilerlemeBirlestir(a, b, bolumSayisi) {
  const sonuc = {};
  for (let bolum = 1; bolum <= bolumSayisi; bolum++) {
    const [ilk, ikinci] = [a, b].map((kayit) => (typeof kayit?.[bolum] === "object" ? kayit[bolum] : null));
    if (!ilk && !ikinci) continue;
    const x = ilerlemeTemizle(ilk);
    const z = ilerlemeTemizle(ikinci);
    sonuc[bolum] = { y: Math.max(x.y, z.y), g: x.g || z.g, p: Math.max(x.p, z.p), d: Math.max(x.d, z.d) };
  }
  return sonuc;
}

function seriBirlestir(a, b) {
  const gecerli = (s) => s && Number.isInteger(s.seri) && Number.isInteger(s.son);
  if (!gecerli(a)) return gecerli(b) ? b : null;
  if (!gecerli(b)) return a;
  const yeni = b.son > a.son || (b.son === a.son && tamSayi(b.oyun) > tamSayi(a.oyun)) ? b : a;
  return {
    seri: tamSayi(yeni.seri),
    rekor: Math.max(tamSayi(a.rekor), tamSayi(b.rekor)),
    oyun: Math.max(tamSayi(a.oyun), tamSayi(b.oyun)),
    son: yeni.son,
  };
}

const kodla = (sayi, hane) =>
  Math.min(36 ** hane - 1, tamSayi(sayi))
    .toString(36)
    .padStart(hane, "0");
const kodKontrolu = (metin) =>
  kodla(
    [...metin].reduce((t, c) => (t * 31 + c.charCodeAt(0)) % 1296, 7),
    2,
  );

const rozetSayisi = (rozetler) =>
  ROZETLER.reduce((t, { id }, i) => t + (rozetTemizle(rozetler).includes(id) ? 2 ** i : 0), 0);
const sayidanRozet = (sayi) => ROZETLER.filter((_, i) => Math.floor(sayi / 2 ** i) % 2).map(({ id }) => id);

function kayitKoduYap(ilerleme, seri, para, rozetler, bolumSayisi) {
  let son = 0;
  for (let bolum = 1; bolum <= bolumSayisi; bolum++) if (ilerleme?.[bolum]) son = bolum;
  let bolumler = "";
  for (let bolum = 1; bolum <= son; bolum++) {
    const { y, g, p, d } = ilerlemeTemizle(ilerleme[bolum]);
    bolumler += kodla(y + (g ? 4 : 0), 1) + kodla(p, 2) + kodla(d, 1);
  }
  const seriKodu = seri ? kodla(seri.seri, 2) + kodla(seri.rekor, 2) + kodla(seri.oyun, 2) + kodla(seri.son, 3) : "";
  const { k, h } = paraTemizle(para);
  const govde = `${bolumler}-${seriKodu}-${kodla(k, 3)}${kodla(h, 3)}-${rozetSayisi(rozetler).toString(36)}`;
  return `KOZ3-${govde}-${kodKontrolu(govde)}`.toUpperCase();
}

function kayitKoduCoz(kod, bolumSayisi) {
  const metin = String(kod).replace(/\s/g, "").toLowerCase();
  const eslesme =
    /^(?:koz1-([0-9a-z]*-[0-9a-z]*)|koz2-([0-9a-z]*-[0-9a-z]*-[0-9a-z]{6})|koz3-([0-9a-z]*-[0-9a-z]*-[0-9a-z]{6}-[0-9a-z]{1,8}))-([0-9a-z]{2})$/.exec(
      metin,
    );
  if (!eslesme) return null;
  const govde = eslesme[1] ?? eslesme[2] ?? eslesme[3];
  if (kodKontrolu(govde) !== eslesme[4]) return null;
  const [bolumler, seriKodu, paraKodu, rozetKodu = "0"] = govde.split("-");
  if (bolumler.length % 4 || bolumler.length > bolumSayisi * 4 || ![0, 9].includes(seriKodu.length)) return null;
  const ilerleme = {};
  for (let i = 0; i < bolumler.length; i += 4) {
    const bayrak = parseInt(bolumler[i], 36);
    if (bayrak > 7) return null;
    const [p, d] = [parseInt(bolumler.slice(i + 1, i + 3), 36), parseInt(bolumler[i + 3], 36)];
    if (bayrak || p || d) ilerleme[i / 4 + 1] = { y: bayrak % 4, g: bayrak >= 4, p, d };
  }
  const parca = (bas, son) => parseInt(seriKodu.slice(bas, son), 36);
  const seri = seriKodu ? { seri: parca(0, 2), rekor: parca(2, 4), oyun: parca(4, 6), son: parca(6, 9) } : null;
  const para = paraKodu
    ? paraTemizle({ k: parseInt(paraKodu.slice(0, 3), 36), h: parseInt(paraKodu.slice(3), 36) })
    : baslangicParasi(ilerleme);
  return { ilerleme, seri, para, rozetler: sayidanRozet(parseInt(rozetKodu, 36)) };
}

if (typeof module !== "undefined") {
  module.exports = {
    HARF_PUANI,
    JOKER,
    ALFABE,
    ozelTopSayisi,
    dusenToplar,
    isabetliMi,
    comboCarpani,
    ROZETLER,
    yeniRozetler,
    rozetBirlestir,
    gecmisDurum,
    meydanYaz,
    meydanCoz,
    UNLULER,
    SUTUN,
    EL_SINIRI,
    KUL_SINIRI,
    HEDIYE_HARFLER,
    sifrele,
    coz,
    rastgeleUret,
    karistir,
    bolumKur,
    atisYolu,
    kopanToplar,
    kurulabilir,
    renklendir,
    tamPuan,
    harfPuanlari,
    puanDokumu,
    ekAtis,
    kelimeHatasi,
    fazlayiYak,
    kuleAt,
    baslangicAtisi,
    hedefPuan,
    ALTIN_BONUSU,
    kalanAtisOdulu,
    yildizlar,
    yardimHarfSayisi,
    bolumSuresi,
    MAGAZA,
    hedefJetonu,
    baslangicParasi,
    paraBirlestir,
    bakiye,
    satinAlmaEngeli,
    ilerlemeBirlestir,
    seriBirlestir,
    kayitKoduYap,
    kayitKoduCoz,
    GUNLUK_HEDEF,
    gunNumarasi,
    gununSirasi,
    gunlukKur,
    seriGuncelle,
  };
}
