// KÖZ'ün kuralları. Ekranla ilgili hiçbir şey bilmez, bu yüzden tek başına test edilebilir.
// Ölçü birimi bir top çapıdır: oyun alanı 8 top genişliğindedir.
// © 2026 Mert Atan. Kullanım koşulları LICENSE dosyasında.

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
};
const UNLULER = "aeıioöuü";
// Türkçede sık geçen harf burada daha çok yer kaplar, toplara daha sık düşer.
const HARF_SIKLIGI =
  "aaaaaaaaaaaaeeeeeeeeeiiiiiiiiııııınnnnnnnrrrrrrrlllllllkkkkkkddddmmmmttttyyyssssuuuuoooobbbüüüşşzzzgghhççccppvğğöf";

const SUTUN = 8;
const SATIR = 6;
const SATIR_ARALIGI = 0.866; // √3 / 2: toplar petek gibi iç içe dursun
const DOLULUK = [1, 0.9, 0.78, 0.68, 0.6, 0.5]; // aşağı satırlar daha seyrek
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

/** Harfleri alfabede kaydırır. Amaç altın kelimeler koda bakınca hemen okunmasın. */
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

/** Tohumlu rastgele sayı üreteci (mulberry32). Aynı tohum hep aynı diziyi verir. */
function rastgeleUret(tohum) {
  return () => {
    tohum = (tohum + 0x6d2b79f5) | 0;
    let x = Math.imul(tohum ^ (tohum >>> 15), 1 | tohum);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/** Listeyi yerinde karıştırır (Fisher-Yates). */
function karistir(liste, rastgele = Math.random) {
  for (let i = liste.length - 1; i > 0; i--) {
    const j = Math.floor(rastgele() * (i + 1));
    [liste[i], liste[j]] = [liste[j], liste[i]];
  }
  return liste;
}

// ---------- Toplar ----------

/** Topun merkezi. Tek numaralı satırlar yarım top sağa kayıktır. */
function topKonumu(top) {
  return { x: top.sutun + 0.5 + (top.satir % 2 ? 0.5 : 0), y: 0.5 + top.satir * SATIR_ARALIGI };
}

function komsuMu(a, b) {
  const p = topKonumu(a);
  const q = topKonumu(b);
  return a !== b && Math.hypot(p.x - q.x, p.y - q.y) < 1.05;
}

/** Bölümün toplarını dizer. Aynı bölüm herkese aynı gelir, yarış adil olur. */
function bolumKur(bolum, altin) {
  const rastgele = rastgeleUret(bolum * 7919 + 13);
  const toplar = [];
  for (let satir = 0; satir < SATIR; satir++) {
    const genislik = satir % 2 ? SUTUN - 1 : SUTUN;
    for (let sutun = 0; sutun < genislik; sutun++) {
      const top = { satir, sutun };
      // Üst satır tavana asılıdır. Diğerleri ancak üstlerinde bir top varsa durabilir.
      const asili = satir === 0 || toplar.some((ust) => ust.satir === satir - 1 && komsuMu(ust, top));
      if (satir === 0 || (asili && rastgele() < DOLULUK[satir])) toplar.push(top);
    }
  }
  // Altın kelimenin harfleri tavan dışındaki toplara saklanır, yarısı halkayla işaretlenir.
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
  return toplar;
}

/**
 * Kıvılcımı küçük adımlarla ilerletir. Yan duvardan seker, ilk değdiği topta durur.
 * Dönen noktalar çizgiyi çizmek için, hedef ise vurulan top (ıskalarsa null).
 */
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

/** Tavana bağı kopan toplar. Tavandan başlayıp komşudan komşuya gezer (DFS), ulaşamadığı düşer. */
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

// ---------- Kelimeler ----------

function harfleriSay(harfler) {
  const sayim = {};
  for (const harf of harfler) sayim[harf] = (sayim[harf] || 0) + 1;
  return sayim;
}

/** Bu harfler kelimeyi kurmaya yetiyor mu? Her harf bir kez kullanılır. */
function kurulabilir(kelime, harfler) {
  const kalan = harfleriSay(harfler);
  for (const harf of kelime) {
    if (!kalan[harf]) return false;
    kalan[harf]--;
  }
  return true;
}

/** "yesil" altın kelimede ve yeri doğru, "sari" yeri yanlış, "gri" altın kelimede yok. */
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

/** Kelimenin puanı. Elde kalan harf de her yeni kelimede tam sayılır, ama aynı kelime iki kez yazılamaz. */
function tamPuan(kelime) {
  const toplam = [...kelime].reduce((t, harf) => t + HARF_PUANI[harf], 0);
  return toplam * uzunlukCarpani(kelime.length);
}

/** Toplanan harfler eline düştüğü anda kendi puanını verir. */
const harfPuanlari = (harfler) => harfler.reduce((t, harf) => t + HARF_PUANI[harf], 0);

/**
 * Oyunun puanı nereden geldi? Hepsi oyunun durumundan hesaplanır, ayrıca saklanmaz.
 * Böylece eski kayıtlar da yeni kurala göre puanlanır.
 */
function puanDokumu({ toplanan, kelimeler, altin, atis, avBitti, kulKelimesi }) {
  const buldu = kelimeler.includes(altin);
  const dokum = {
    harf: harfPuanlari(toplanan),
    kelime: kelimeler.reduce((t, kelime) => t + tamPuan(kelime), 0),
    altin: buldu ? ALTIN_BONUSU : 0,
    kalanAtis: buldu && avBitti ? kalanAtisOdulu(atis) : 0,
    kul: kulKelimesi ? tamPuan(kulKelimesi) : 0,
  };
  return { ...dokum, toplam: Object.values(dokum).reduce((a, b) => a + b, 0) };
}

/** 5 yeni harf +1 atış, 6 yeni harf +2 atış... Geri dönen harf burada sayılmaz, yoksa atış hiç bitmezdi. */
const ekAtis = (harfler) => Math.max(0, harfler.filter(({ taze }) => taze).length - 4);

/** Kelime girilebilir mi? Sorun yoksa null, varsa nedenini döndürür. */
function kelimeHatasi(kelime, kullanilanlar, sozluk) {
  if (kelime.length < EN_KISA_KELIME) return "kisa";
  if (!sozluk.has(kelime)) return "sozlukte-yok";
  if (kullanilanlar.includes(kelime)) return "tekrar";
  return null;
}

/**
 * El dolunca fazla harfler küle gider. Altın kelimeye gereken harf asla yanmaz.
 * Altın kelime bulunduysa (altin boş verilir) önce daha önce kullanılmış harfler yanar.
 */
function fazlayiYak(el, kul, altin) {
  while (!altin && el.length > EL_SINIRI && el.some(({ taze }) => !taze)) {
    const i = el.findIndex(({ taze }) => !taze);
    kuleAt(kul, el.splice(i, 1)[0].harf);
  }
  const gereken = harfleriSay(altin);
  while (el.length > EL_SINIRI) {
    const eldeki = harfleriSay(el.map(({ harf }) => harf));
    let i = el.length - 1;
    while (i > 0 && eldeki[el[i].harf] <= (gereken[el[i].harf] || 0)) i--;
    kuleAt(kul, el.splice(i, 1)[0].harf);
  }
}

/** Çekmece doluysa harf duman olup gider. */
function kuleAt(kul, harf) {
  if (kul.length < KUL_SINIRI) kul.push(harf);
}

// ---------- Bölüm ----------

const baslangicAtisi = (altinUzunlugu) => altinUzunlugu + 7;
// Her bölümün hedefi kendi toplarına göre: altını bulduktan sonra da kelime yazan oyuncunun ortalamasının biraz altı (denge.js).
const HEDEFLER = [
  160, 180, 250, 170, 190, 190, 370, 220, 250, 220, 320, 270, 310, 190, 460, 200, 400, 270, 290, 220, 490, 240, 660, 480,
  410, 360, 300, 390, 510, 350,
];
const hedefPuan = (bolum) => HEDEFLER[bolum - 1];
const GUNLUK_HEDEF = 170;
/** Altın kelimeyi bulan, kalan atışlarını kullanabilir ya da bitirip her biri için puan alabilir. */
const kalanAtisOdulu = (kalanAtis) => KALAN_ATIS_BONUSU * kalanAtis;

/** Bölümü geçemeyen takılıp kalmasın: 3. denemede altın kelimenin ilk harfi, 5. denemede ilk ikisi açılır. */
function yardimHarfSayisi(deneme) {
  if (deneme >= 5) return 2;
  return deneme >= 3 ? 1 : 0;
}

/** Üç yıldızın hangileri alındı? Altını erken bulanın külü az olur, onun için ikinci yol var. */
function yildizlar({ puan, hedef, buldu, kulKelimesi, altinAtisi }) {
  return [puan >= hedef, buldu, kulKelimesi.length >= KUL_YILDIZI_UZUNLUGU || (buldu && altinAtisi >= USTALIK_ATISI)];
}

// ---------- Süreli bölümler ----------

/** İlk 9 bölüm süresizdir. 10. bölümden başlayarak her 5. bölümde atış yapmak için bu kadar saniye var. Süresizse 0. */
const bolumSuresi = (bolum) => (bolum >= 10 && bolum % 5 === 0 ? 300 : 0);

// ---------- Oyun parası ve mağaza ----------

const HEDEF_JETONU = 20; // hedef puan ilk kez geçilince
const TEKRAR_JETONU = 5; // hedefi daha önce geçilmiş bölümde yine geçilince
const EN_COK_JETON = 36 ** 3 - 1; // kayıt kodunda üç haneye sığsın
const MAGAZA = { atis: { fiyat: 20, adet: 2 }, ipucu: { fiyat: 30 } };

/** Oyun bitince kazanılan jeton. enIyi: bu oyundan önceki en iyi puan. */
function hedefJetonu(puan, hedef, enIyi = 0) {
  if (puan < hedef) return 0;
  return enIyi >= hedef ? TEKRAR_JETONU : HEDEF_JETONU;
}

/** Para gelmeden önce oynayanlar geçtikleri hedeflerin jetonunu alır. */
function baslangicParasi(ilerleme) {
  const gecilen = HEDEFLER.filter((hedef, i) => tamSayi(ilerleme?.[i + 1]?.p) >= hedef).length;
  return { k: gecilen * HEDEF_JETONU, h: 0 };
}

/** Para: { k: bugüne kadar kazanılan, h: harcanan }. İkisi de sadece artar, birleştirmek kolay olur. */
function paraTemizle(para) {
  const k = tamSayi(para?.k, EN_COK_JETON);
  return { k, h: tamSayi(para?.h, k) };
}

/** Büyükler kalır: eski kodu geri yüklemek harcanan jetonu geri getirmez. */
function paraBirlestir(a, b) {
  const [x, z] = [paraTemizle(a), paraTemizle(b)];
  return paraTemizle({ k: Math.max(x.k, z.k), h: Math.max(x.h, z.h) });
}

const bakiye = ({ k, h }) => k - h;

/** Bu ürün şimdi alınabilir mi? Alınabiliyorsa null, yoksa nedenini döndürür. */
function satinAlmaEngeli(urun, { jeton, gunluk, avda, alinan, sureBitti, buldu, ipucuVar, kapaliYuva }) {
  if (gunluk) return "gunluk";
  if (!avda) return "bitti";
  if (urun === "ipucu" && ipucuVar) return "ipucu-acik";
  if (alinan) return "alindi";
  if (urun === "atis" && sureBitti) return "sure";
  if (urun === "ipucu" && (buldu || !kapaliYuva)) return "gerek-yok";
  return jeton < MAGAZA[urun].fiyat ? "jeton" : null;
}

// ---------- Günün oyunu ----------

/** Yerel tarihe göre günün numarası: 23 Aralık 2026 = 1 */
function gunNumarasi(tarih) {
  const bugun = Date.UTC(tarih.getFullYear(), tarih.getMonth(), tarih.getDate());
  return Math.round((bugun - Date.UTC(2026, 11, 23)) / 86400000) + 1;
}

/** Kelimeler bitince başa döner. */
const gununSirasi = (gun, adet) => (((gun - 1) % adet) + adet) % adet;

/** O günün top dizilişi. Kelimeler başa dönse bile diziliş farklı olur. */
const gunlukKur = (gun, altin) => bolumKur(1000 + gun, altin);

/** Günün oyunu bitince seriyi günceller. Aynı gün ya da eski bir gün ikinci kez sayılmaz. */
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

// ---------- Kaydı birleştirme ve taşıma ----------

const tamSayi = (deger, enCok = 1e6) => (Number.isFinite(deger) && deger > 0 ? Math.min(enCok, Math.floor(deger)) : 0);

/** Bir bölümün ilerlemesi: { y: yıldız, p: en iyi puan, d: deneme sayısı, g: bölüm geçildi mi } */
function ilerlemeTemizle(kayit) {
  const y = tamSayi(kayit?.y, 3);
  // Eski kayıtlarda g yoktu, bir yıldız yetiyordu. Açılmış bölümler geri kilitlenmesin.
  const g = typeof kayit?.g === "boolean" ? kayit.g : y > 0;
  return { y, g, p: tamSayi(kayit?.p), d: tamSayi(kayit?.d) || (kayit ? 1 : 0) };
}

/** İki kaydın her bölümde iyi olanını alır. Hiçbir ilerleme kaybolmaz. */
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

/** Daha yeni gün oynanmış seri geçerlidir, rekorun büyüğü kalır. */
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

/** İlerlemeyi mesajla gönderilebilecek kısa bir koda çevirir: KOZ2-(bölümler)-(seri)-(para)-(kontrol) */
function kayitKoduYap(ilerleme, seri, para, bolumSayisi) {
  let son = 0;
  for (let bolum = 1; bolum <= bolumSayisi; bolum++) if (ilerleme?.[bolum]) son = bolum;
  let bolumler = "";
  for (let bolum = 1; bolum <= son; bolum++) {
    const { y, g, p, d } = ilerlemeTemizle(ilerleme[bolum]);
    bolumler += kodla(y + (g ? 4 : 0), 1) + kodla(p, 2) + kodla(d, 1);
  }
  const seriKodu = seri ? kodla(seri.seri, 2) + kodla(seri.rekor, 2) + kodla(seri.oyun, 2) + kodla(seri.son, 3) : "";
  const { k, h } = paraTemizle(para);
  const govde = `${bolumler}-${seriKodu}-${kodla(k, 3)}${kodla(h, 3)}`;
  return `KOZ2-${govde}-${kodKontrolu(govde)}`.toUpperCase();
}

/** Kodu çözer. Eksik ya da hatalı kopyalanmışsa null döner. Para gelmeden önceki KOZ1 kodları da geçerlidir. */
function kayitKoduCoz(kod, bolumSayisi) {
  const metin = String(kod).replace(/\s/g, "").toLowerCase();
  const eslesme = /^(?:koz1-([0-9a-z]*-[0-9a-z]*)|koz2-([0-9a-z]*-[0-9a-z]*-[0-9a-z]{6}))-([0-9a-z]{2})$/.exec(metin);
  if (!eslesme) return null;
  const govde = eslesme[1] ?? eslesme[2];
  if (kodKontrolu(govde) !== eslesme[3]) return null;
  const [bolumler, seriKodu, paraKodu] = govde.split("-");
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
  return { ilerleme, seri, para };
}

if (typeof module !== "undefined") {
  module.exports = {
    HARF_PUANI,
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
