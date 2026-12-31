const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const M = require("./mantik.js");
const { SOZLUK } = require("./sozluk.js");
const kod = fs.readFileSync(path.join(__dirname, "kelimeler.js"), "utf8");
const { ALTIN_KELIMELER, GUNUN_KELIMELERI } = new Function(
  "coz",
  `${kod}; return { ALTIN_KELIMELER, GUNUN_KELIMELERI };`,
)(M.coz);

const taze = (kelime) => [...kelime].map((harf) => ({ harf, taze: true }));
const bayat = (kelime) => [...kelime].map((harf) => ({ harf, taze: false }));

test("altın kelimeler 5-8 harfli ve sözlükte var", () => {
  assert.equal(ALTIN_KELIMELER.length, 30);
  for (const kelime of ALTIN_KELIMELER)
    assert.ok(kelime.length >= 5 && kelime.length <= 8 && SOZLUK.has(kelime), kelime);
});

test("her bölümün puan hedefi var", () => {
  ALTIN_KELIMELER.forEach((_, i) => assert.ok(M.hedefPuan(i + 1) >= 160, `bölüm ${i + 1}`));
  assert.equal(M.hedefPuan(ALTIN_KELIMELER.length + 1), undefined);
});

test("bölüm dizilişi herkese aynı, bütün toplar tavana bağlı", () => {
  ALTIN_KELIMELER.forEach((altin, i) => {
    const toplar = M.bolumKur(i + 1, altin);
    assert.deepEqual(toplar, M.bolumKur(i + 1, altin));
    assert.equal(M.kopanToplar(toplar).length, 0);
    assert.ok(
      M.kurulabilir(
        altin,
        toplar.map((t) => t.harf),
      ),
    );
    assert.equal(toplar.filter((t) => t.halkali).length, Math.ceil(altin.length / 2));
  });
});

function altinIcinAtis(kur, altin) {
  let enAz = Infinity;
  for (let deneme = 0; deneme < 60 && enAz > M.baslangicAtisi(altin.length); deneme++) {
    const rastgele = M.rastgeleUret(deneme);
    let toplar = kur();
    const el = [];
    let atis = 0;
    while (!M.kurulabilir(altin, el) && atis < 25) {
      const vurulan = new Set();
      for (let d = 7; d <= 173; d += 2) {
        const { hedef } = M.atisYolu(toplar, (d * Math.PI) / 180);
        if (hedef) vurulan.add(hedef);
      }
      if (!vurulan.size) break;
      const eksik = [...altin].filter(
        (h) => el.filter((e) => e === h).length < [...altin].filter((a) => a === h).length,
      );
      const degeri = (top) => {
        const gelen = M.dusenToplar(toplar, top);
        return gelen.filter((t) => eksik.includes(t.harf)).length * 3 + gelen.length * 0.3 + rastgele() * 2;
      };
      const top = [...vurulan].map((t) => [degeri(t), t]).sort((a, b) => b[0] - a[0])[0][1];
      const dusen = M.dusenToplar(toplar, top);
      toplar = toplar.filter((t) => !dusen.includes(t));
      el.push(...dusen.map((t) => t.harf));
      atis++;
    }
    if (M.kurulabilir(altin, el)) enAz = Math.min(enAz, atis);
  }
  return enAz;
}

test("bomba ve joker harf dizilişini bozmaz, altın kelimenin harflerine dokunmaz", () => {
  ALTIN_KELIMELER.forEach((altin, i) => {
    const bolum = i + 1;
    const eski = M.bolumKur(bolum, altin);
    const yeni = M.bolumKur(bolum, altin, true);
    assert.deepEqual(yeni, M.bolumKur(bolum, altin, true));
    const sayi = { bomba: yeni.filter((t) => t.bomba).length, joker: yeni.filter((t) => t.harf === M.JOKER).length };
    assert.deepEqual(sayi, M.ozelTopSayisi(bolum), `bölüm ${bolum}`);
    if (bolum < 5) assert.deepEqual(yeni, eski);
    yeni.forEach((top, j) => {
      assert.equal(top.id, eski[j].id);
      assert.ok(top.harf === M.JOKER || top.harf === eski[j].harf);
      assert.ok(!(top.halkali && (top.bomba || top.harf === M.JOKER)));
    });
    assert.ok(
      M.kurulabilir(
        altin,
        yeni.map((t) => t.harf),
      ),
    );
  });
});

test("bomba komşularını, yanındaki bombayı ve boşta kalanları düşürür", () => {
  const [a, b, c, d, uzak] = [
    { satir: 0, sutun: 0 },
    { satir: 1, sutun: 0, bomba: true },
    { satir: 2, sutun: 1, bomba: true },
    { satir: 3, sutun: 1 },
    { satir: 0, sutun: 6 },
  ];
  const toplar = [a, b, c, d, uzak];
  const dusen = M.dusenToplar(toplar, b);
  assert.equal(dusen[0], b);
  assert.deepEqual(new Set(dusen), new Set([a, b, c, d]));
  assert.equal(dusen.length, 4);
  assert.deepEqual(M.dusenToplar(toplar, uzak), [uzak]);
});

test("combo: isabette artar, 3 kattan fazla olmaz, bilinmeyen harfi ele vermez", () => {
  const sade = { harf: "k" };
  assert.equal(M.isabetliMi([sade], new Set()), false);
  assert.equal(M.isabetliMi([sade], new Set("k")), true);
  assert.equal(M.isabetliMi([{ harf: "k", halkali: true }], new Set()), true);
  assert.equal(M.isabetliMi([sade, sade], new Set()), true);
  assert.deepEqual([0, 1, 2, 3, 9].map(M.comboCarpani), [1, 1, 2, 3, 3]);
});

test("rozet bir kez verilir, eski ilerlemeden de anlaşılır", () => {
  const adlar = (durum, alinan = []) => M.yeniRozetler(durum, alinan).map(({ id }) => id);
  assert.deepEqual(adlar({}), []);
  assert.deepEqual(adlar(M.gecmisDurum(undefined, undefined)), []);
  assert.deepEqual(adlar({ uzunluk: 8 }), ["harf7", "harf8"]);
  assert.deepEqual(adlar({ uzunluk: 8 }, ["harf7"]), ["harf8"]);
  const eski = M.gecmisDurum({ 1: { y: 3, p: 510, d: 1 }, 2: { y: 0, p: 9, d: 1, g: false } }, { seri: 3, rekor: 90 });
  assert.deepEqual(adlar(eski), ["altin", "puan500", "yildiz3", "seri3"]);
  assert.deepEqual(M.rozetBirlestir(["seri3", "uydurma"], ["altin", "seri3"]), ["altin", "seri3"]);
  assert.deepEqual(M.rozetBirlestir("bozuk", null), []);
});

test("meydan okuma linki gidip gelir, bozuk link yok sayılır", () => {
  for (const m of [
    { bolum: 7, gun: null, puan: 465 },
    { bolum: null, gun: 9, puan: 210 },
  ])
    assert.deepEqual(M.meydanCoz(M.meydanYaz(m), 30), m);
  for (const cop of [null, undefined, "", "7", "31-100", "0-5", "7-0", "7-1e9", "g-5", "<b>-1"])
    assert.equal(M.meydanCoz(cop, 30), null, String(cop));
});

test("el dolunca joker yanmaz", () => {
  const el = [...taze("çilekzzzzzzzzzzz"), { harf: M.JOKER, taze: true }];
  const kul = [];
  M.fazlayiYak(el, kul, "çilek");
  assert.equal(el.length, M.EL_SINIRI);
  assert.ok(el.some(({ harf }) => harf === M.JOKER) && !kul.includes(M.JOKER));
});

test("her bölümün altın kelimesi verilen atışla toplanabilir", () => {
  ALTIN_KELIMELER.forEach((altin, i) => {
    const gereken = altinIcinAtis(() => M.bolumKur(i + 1, altin, true), altin);
    assert.ok(gereken <= M.baslangicAtisi(altin.length), `bölüm ${i + 1}: ${gereken} atış gerekiyor`);
  });
});

test("kıvılcım topların arasından sızmaz, her açıda biter", () => {
  const toplar = M.bolumKur(1, ALTIN_KELIMELER[0]);
  for (let a = 0.12; a < Math.PI - 0.12; a += 0.005) {
    const { hedef, noktalar } = M.atisYolu(toplar, a);
    assert.ok(hedef, `açı ${a}`);
    for (const { x } of noktalar) assert.ok(x >= 0 && x <= M.SUTUN);
  }
  assert.equal(M.atisYolu([], Math.PI / 2).hedef, null);
});

test("tavana bağı kopan toplar düşer", () => {
  const toplar = [
    { satir: 0, sutun: 0 },
    { satir: 1, sutun: 0 },
    { satir: 2, sutun: 0 },
    { satir: 0, sutun: 5 },
  ];
  assert.equal(M.kopanToplar(toplar).length, 0);
  assert.deepEqual(M.kopanToplar(toplar.filter((_, i) => i !== 1)), [toplar[2]]);
});

test("puan dökümü: harf, kelime, altın, kalan atış ve kül ayrı ayrı toplanır", () => {
  const oyun = { toplanan: [..."kalemğ"], kelimeler: ["kale", "kalem"], altin: "kalem", atis: 3, avBitti: false, kulKelimesi: "" };
  const { toplam, ...parcalar } = M.puanDokumu(oyun);
  assert.deepEqual(parcalar, { harf: 14, combo: 0, kelime: 8 + 18, altin: 50, kalanAtis: 0, kul: 0 });
  assert.equal(toplam, 90);
  assert.equal(M.puanDokumu({ ...oyun, comboPuani: 12 }).toplam, 102);
  assert.equal(M.puanDokumu({ ...oyun, avBitti: true, kulKelimesi: "kül" }).toplam, 90 + 15 + 5);
  assert.equal(M.puanDokumu({ ...oyun, kelimeler: ["kale"], avBitti: true }).toplam, 14 + 8);
});

test("geri dönen harfle bedava atış kazanılmaz", () => {
  assert.equal(M.ekAtis(taze("kalem")), 1);
  assert.equal(M.ekAtis(taze("kaplan")), 2);
  assert.equal(M.ekAtis(bayat("kaplan")), 0);
  assert.equal(M.ekAtis([...taze("kale"), ...bayat("m")]), 0);
});

test("el dolunca altın kelimenin harfleri yanmaz", () => {
  const el = taze("çilekzzzzzzzzzzzzzz");
  const kul = [];
  M.fazlayiYak(el, kul, "çilek");
  assert.equal(el.length, M.EL_SINIRI);
  assert.ok(
    M.kurulabilir(
      "çilek",
      el.map((h) => h.harf),
    ),
  );
  const ters = taze("zzzzzzzzzzzzzzçilek");
  M.fazlayiYak(ters, kul, "çilek");
  assert.ok(
    M.kurulabilir(
      "çilek",
      ters.map((h) => h.harf),
    ),
  );
  assert.ok(kul.length <= M.KUL_SINIRI);
  const sonra = [...bayat("çilek"), ...taze("abcdefgğhıjkl")];
  M.fazlayiYak(sonra, [], "");
  assert.equal(sonra.length, M.EL_SINIRI);
  assert.equal(sonra.filter((h) => h.taze).length, 13);
});

test("yıldızlar: altını erken bulan kül yıldızını da alır", () => {
  const temel = { puan: 0, hedef: 70, buldu: false, kulKelimesi: "", altinAtisi: 9 };
  assert.deepEqual(M.yildizlar(temel), [false, false, false]);
  assert.deepEqual(M.yildizlar({ ...temel, buldu: true }), [false, true, true]);
  assert.deepEqual(M.yildizlar({ ...temel, buldu: true, altinAtisi: 4 }), [false, true, false]);
  assert.deepEqual(M.yildizlar({ ...temel, kulKelimesi: "kalem" }), [false, false, true]);
  assert.equal(M.yildizlar({ ...temel, puan: 70 })[0], true);
});

test("uydurma, kısa ve tekrar kelime kabul edilmez", () => {
  assert.equal(M.kelimeHatasi("lopuz", [], SOZLUK), "sozlukte-yok");
  assert.equal(M.kelimeHatasi("al", [], SOZLUK), "kisa");
  assert.equal(M.kelimeHatasi("kalem", ["kalem"], SOZLUK), "tekrar");
});

test("günün oyunu: 170 gün boyunca kelime geçerli ve verilen atışla toplanabilir", () => {
  assert.equal(new Set(GUNUN_KELIMELERI).size, GUNUN_KELIMELERI.length);
  for (const kelime of GUNUN_KELIMELERI) {
    assert.ok(kelime.length === 5 && SOZLUK.has(kelime), kelime);
    assert.ok(!ALTIN_KELIMELER.includes(kelime), kelime);
  }
  for (let gun = 1; gun <= 170; gun++) {
    const altin = GUNUN_KELIMELERI[M.gununSirasi(gun, GUNUN_KELIMELERI.length)];
    const gereken = altinIcinAtis(() => M.gunlukKur(gun, altin), altin);
    assert.ok(gereken <= M.baslangicAtisi(altin.length), `gün ${gun}: ${gereken} atış gerekiyor`);
  }
});

test("gün numarası kaymaz, seri sadece ardışık günde artar", () => {
  for (let i = 0; i < 800; i++) assert.equal(M.gunNumarasi(new Date(2026, 11, 23 + i, 12)), i + 1);
  let seri = M.seriGuncelle(undefined, 5, 1, 90);
  seri = M.seriGuncelle(seri, 6, 3, 70);
  assert.deepEqual(seri, { seri: 2, rekor: 90, oyun: 2, son: 6 });
  assert.deepEqual(M.seriGuncelle(seri, 6, 3, 999), seri);
  assert.equal(M.seriGuncelle(seri, 8, 2, 0).seri, 1);
  assert.equal(M.seriGuncelle(seri, 7, 0, 0).seri, 0);
});

test("takılan oyuncuya harf hediye edilir", () => {
  assert.deepEqual([1, 2, 3, 4, 5, 9].map(M.yardimHarfSayisi), [0, 0, 1, 1, 2, 2]);
});

test("iki kayıt birleşince hiçbir ilerleme kaybolmaz", () => {
  const a = { 1: { y: 3, p: 120, d: 1, g: true }, 2: { y: 1, p: 80, d: 4, g: false } };
  const b = { 1: { y: 1, p: 150, d: 2, g: true }, 2: { y: 2, p: 70, d: 1, g: true }, 3: { y: 1, p: 90 } };
  const beklenen = {
    1: { y: 3, g: true, p: 150, d: 2 },
    2: { y: 2, g: true, p: 80, d: 4 },
    3: { y: 1, g: true, p: 90, d: 1 },
  };
  assert.deepEqual(M.ilerlemeBirlestir(a, b, 30), beklenen);
  assert.deepEqual(M.ilerlemeBirlestir(b, a, 30), beklenen);
  assert.deepEqual(M.ilerlemeBirlestir(null, "bozuk", 30), {});
  const s = { seri: 4, rekor: 90, oyun: 6, son: 10 };
  assert.deepEqual(M.seriBirlestir(s, { seri: 1, rekor: 120, oyun: 2, son: 11 }), {
    seri: 1,
    rekor: 120,
    oyun: 6,
    son: 11,
  });
  assert.deepEqual(M.seriBirlestir(undefined, s), s);
  assert.equal(M.seriBirlestir(undefined, null), null);
});

test("ilerleme kodu gidip aynen geri gelir, hatalı kod kabul edilmez", () => {
  const ilerleme = {
    1: { y: 3, g: true, p: 210, d: 2 },
    2: { y: 1, g: false, p: 90, d: 3 },
    4: { y: 2, g: true, p: 1200, d: 1 },
  };
  const seri = { seri: 12, rekor: 300, oyun: 40, son: 55 };
  const para = { k: 260, h: 50 };
  const rozetler = ["altin", "bolum30"];
  const kod = M.kayitKoduYap(ilerleme, seri, para, rozetler, 30);
  assert.deepEqual(M.kayitKoduCoz(kod, 30), { ilerleme, seri, para, rozetler });
  assert.deepEqual(M.kayitKoduCoz(`  ${kod.toLowerCase()}\n`, 30), { ilerleme, seri, para, rozetler });
  assert.deepEqual(M.kayitKoduCoz(M.kayitKoduYap(undefined, undefined, undefined, undefined, 30), 30), {
    ilerleme: {},
    seri: null,
    para: { k: 0, h: 0 },
    rozetler: [],
  });
  for (let i = 5; i < kod.length; i++) {
    const bozuk = kod.slice(0, i) + (kod[i] === "A" ? "B" : "A") + kod.slice(i + 1);
    assert.equal(M.kayitKoduCoz(bozuk, 30), null, bozuk);
    assert.equal(M.kayitKoduCoz(kod.slice(0, i), 30), null);
  }
  for (const cop of ["", "merhaba", "KOZ1--", null, undefined]) assert.equal(M.kayitKoduCoz(cop, 30), null);
});

test("para gelmeden önce alınmış KOZ1 kodu hâlâ yüklenir, geçilen hedeflerin jetonu verilir", () => {
  assert.deepEqual(M.kayitKoduCoz("KOZ1-75U212I300006XC1-0C8C1401J-RS", 30), {
    ilerleme: {
      1: { y: 3, g: true, p: 210, d: 2 },
      2: { y: 1, g: false, p: 90, d: 3 },
      4: { y: 2, g: true, p: 1200, d: 1 },
    },
    seri: { seri: 12, rekor: 300, oyun: 40, son: 55 },
    para: { k: 40, h: 0 },
    rozetler: [],
  });
});

test("rozetlerden önce alınmış KOZ2 kodu hâlâ yüklenir", () => {
  assert.deepEqual(M.kayitKoduCoz("KOZ2-75U212I300006XC1-0C8C1401J-07801E-IG", 30), {
    ilerleme: {
      1: { y: 3, g: true, p: 210, d: 2 },
      2: { y: 1, g: false, p: 90, d: 3 },
      4: { y: 2, g: true, p: 1200, d: 1 },
    },
    seri: { seri: 12, rekor: 300, oyun: 40, son: 55 },
    para: { k: 260, h: 50 },
    rozetler: [],
  });
});

test("hedefi ilk geçiş 20, sonrakiler 5 jeton", () => {
  assert.equal(M.hedefJetonu(159, 160, 0), 0);
  assert.equal(M.hedefJetonu(160, 160, 159), 20);
  assert.equal(M.hedefJetonu(300, 160, 160), 5);
  assert.equal(M.hedefJetonu(100, 160, 160), 0);
});

test("harcanan jeton eski kayıtla geri gelmez, bozuk para kaydı eksiye düşmez", () => {
  assert.deepEqual(M.paraBirlestir({ k: 60, h: 50 }, { k: 40, h: 0 }), { k: 60, h: 50 });
  assert.equal(M.bakiye(M.paraBirlestir({ k: 10, h: 999 }, "bozuk")), 0);
  assert.equal(M.bakiye(M.paraBirlestir(null, undefined)), 0);
});

test("mağaza: denemede tek alım, günün oyununda kapalı", () => {
  const durum = {
    jeton: 30,
    gunluk: false,
    avda: true,
    alinan: false,
    sureBitti: false,
    buldu: false,
    ipucuVar: false,
    kapaliYuva: true,
  };
  const engel = (urun, fark) => M.satinAlmaEngeli(urun, { ...durum, ...fark });
  assert.equal(engel("atis"), null);
  assert.equal(engel("ipucu"), null);
  assert.equal(engel("ipucu", { jeton: 29 }), "jeton");
  assert.equal(engel("atis", { gunluk: true }), "gunluk");
  assert.equal(engel("atis", { avda: false }), "bitti");
  assert.equal(engel("atis", { alinan: true }), "alindi");
  assert.equal(engel("atis", { sureBitti: true }), "sure");
  assert.equal(engel("ipucu", { ipucuVar: true }), "ipucu-acik");
  assert.equal(engel("atis", { ipucuVar: true }), null);
  assert.equal(engel("ipucu", { buldu: true }), "gerek-yok");
});

test("sadece 10, 15, 20, 25 ve 30. bölümler süreli", () => {
  const sureliler = ALTIN_KELIMELER.map((_, i) => i + 1).filter((bolum) => M.bolumSuresi(bolum) > 0);
  assert.deepEqual(sureliler, [10, 15, 20, 25, 30]);
  assert.equal(M.bolumSuresi(null), 0);
});
