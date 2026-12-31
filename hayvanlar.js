// Her bölümün hayvanı. Hepsi aynı iskeletten çizilir: gövde, kulak, yüz, göz, burun.
// Çizim alanı 100 x 100 birimdir, hayvan (50, 100) noktasında oturur.
// © 2026 Mert Atan. Kullanım koşulları LICENSE dosyasında.
const Hayvanlar = (() => {
  const KOYU = "#2b2326";

  /**
   * renk: post rengi, acik: karın ve ağız çevresi, kulak: kulak biçimi, ic: kulak içi rengi,
   * burun: burun rengi, gaga: gaga rengi (varsa ağız yerine), yanak: yanak rengi,
   * once / sonra: yüzden önce ve sonra çizilen özel parçalar (yele, boynuz, çizgi...).
   */
  const TURLER = {
    kedi: {
      renk: "#f0a04b",
      acik: "#fff1e2",
      kulak: "sivri",
      ic: "#f7c9a8",
      burun: "#d9626b",
      sonra: ["biyik", "alinCizgisi"],
    },
    kopek: { renk: "#c98b52", acik: "#fff1e2", kulak: "sarkik", ic: "#8a5630", burun: KOYU, sonra: ["dil"] },
    hamster: {
      renk: "#e9b872",
      acik: "#fff6ea",
      kulak: "kucuk",
      ic: "#f3a9a0",
      burun: "#d9626b",
      yanak: "#f7b7a3",
      sonra: ["disler"],
    },
    tilki: {
      renk: "#e8672c",
      acik: "#fff1e2",
      kulak: "sivri",
      ic: "#3b2a2a",
      burun: KOYU,
      once: [],
      sonra: ["tilkiYanagi"],
    },
    ayi: { renk: "#8a5a3a", acik: "#d9ae84", kulak: "yuvarlak", ic: "#d9ae84", burun: KOYU },
    baykus: { renk: "#8b6b4e", acik: "#e8d3b0", kulak: "tepelik", gaga: "#f2a73b", buyukGoz: true, sonra: ["tuyler"] },
    ordek: { renk: "#ffd23f", acik: "#ffe58a", gaga: "#f28a2e", sonra: ["perce"] },
    kaplumbaga: { renk: "#7cb85c", acik: "#cfe3a1", burun: "#4d7a3a", once: ["kabuk"], yanak: "#a5d07f" },
    fok: { renk: "#8c9aa8", acik: "#dfe6ec", burun: KOYU, sonra: ["biyik"] },
    aslan: {
      renk: "#efb44c",
      acik: "#fff0d0",
      kulak: "yuvarlak",
      ic: "#c9822b",
      burun: "#7a3f22",
      once: ["yele"],
      sonra: ["biyik"],
    },
    zebra: {
      renk: "#f7f5f2",
      acik: "#4a4346",
      kulak: "yaprak",
      ic: "#4a4346",
      burun: "#f7f5f2",
      sonra: ["zebraCizgisi"],
    },
    zurafa: {
      renk: "#f2c46a",
      acik: "#fbe6bb",
      kulak: "yan",
      ic: "#e0a04a",
      burun: "#8a5630",
      once: ["zurafaBoynuzu"],
      sonra: ["benek"],
    },
    penguen: {
      renk: "#2f3b52",
      acik: "#ffffff",
      gaga: "#f2a73b",
      sonra: [],
      once: [],
      yuzMaskesi: true,
      yanak: "#f9c9b0",
    },
    kutupAyisi: { renk: "#f4f7fb", acik: "#dfe7f0", kulak: "yuvarlak", ic: "#c9d5e3", burun: KOYU, sonra: ["atki"] },
    geyik: { renk: "#b57643", acik: "#f3dcc0", kulak: "yan", ic: "#f3c9a8", burun: "#d63b3b", once: ["geyikBoynuzu"] },
    inek: {
      renk: "#fdf8f3",
      acik: "#f3b3ad",
      kulak: "yan",
      ic: "#f3b3ad",
      burun: "#b5655f",
      once: ["boynuz"],
      sonra: ["inekBenegi", "can"],
    },
    koyun: {
      renk: "#5a4c4a",
      acik: "#7a6966",
      kulak: "yan",
      ic: "#8d7a76",
      burun: "#2b2326",
      once: ["yun"],
      govde: "#f7f1e8",
      sonra: ["perceYun"],
    },
    tavuk: { renk: "#fffaf2", acik: "#ffffff", gaga: "#f2a73b", once: ["ibik"], sonra: ["gerdan"] },
    rakun: { renk: "#8f8c94", acik: "#f1eef2", kulak: "sivri", ic: "#3b363c", burun: KOYU, once: [], maske: true },
    kirpi: {
      renk: "#e8c39a",
      acik: "#fbe7cd",
      kulak: "kucuk",
      ic: "#d99b78",
      burun: KOYU,
      once: ["diken"],
      yanak: "#f0a58f",
    },
    fare: {
      renk: "#a9b0bb",
      acik: "#eef0f4",
      kulak: "kocaman",
      ic: "#f2b5b8",
      burun: "#e07a86",
      sonra: ["biyik", "disler"],
    },
    panda: {
      renk: "#ffffff",
      acik: "#ffffff",
      kulak: "yuvarlak",
      kulakRenk: "#2b2326",
      ic: "#2b2326",
      burun: KOYU,
      govde: "#2b2326",
      gozLekesi: true,
      sonra: ["bambu"],
    },
    maymun: {
      renk: "#8a5a3a",
      acik: "#f2cfa5",
      kulak: "yanYuvarlak",
      ic: "#f2cfa5",
      burun: "#6b4228",
      yuzMaskesi: true,
    },
    kaplan: {
      renk: "#f28c28",
      acik: "#fff4e3",
      kulak: "yuvarlak",
      ic: "#fff4e3",
      burun: "#d9626b",
      sonra: ["kaplanCizgisi", "biyik"],
    },
    tavsan: {
      renk: "#efe6e0",
      acik: "#ffffff",
      kulak: "uzun",
      ic: "#f5b8bd",
      burun: "#e07a86",
      yanak: "#f8cfd0",
      sonra: ["disler"],
    },
    kurbaga: { renk: "#5fae4b", acik: "#cfe89a", kulak: "kurbagaGozu", yanak: "#f29f9f", genisAgiz: true },
    sincap: {
      renk: "#c0622f",
      acik: "#fbe3c8",
      kulak: "puskul",
      ic: "#8a3f1c",
      burun: KOYU,
      once: ["kabarikKuyruk"],
      sonra: ["disler"],
    },
    koala: {
      renk: "#98a2ae",
      acik: "#e6eaef",
      kulak: "kocaman",
      ic: "#e9d3d8",
      burun: "#39343a",
      buyukBurun: true,
      once: [],
      sonra: [],
    },
    fil: { renk: "#8fa3bd", acik: "#b9c8da", kulak: "fil", ic: "#e3b7c0", sonra: ["hortum"], agizYok: true },
    ejderha: {
      renk: "#3fa37a",
      acik: "#f6dd8a",
      kulak: "kanat",
      ic: "#f2a73b",
      burun: "#23694c",
      once: ["ejderBoynuzu"],
      sonra: ["ates"],
    },
  };

  let g; // o an çizilen tuval

  function elips(x, y, rx, ry, renk, aci = 0) {
    g.beginPath();
    g.ellipse(x, y, rx, ry, aci, 0, Math.PI * 2);
    g.fillStyle = renk;
    g.fill();
  }
  function sekil(yol, renk) {
    g.fillStyle = renk;
    g.fill(new Path2D(yol));
  }
  function cizgi(yol, renk, kalinlik) {
    g.strokeStyle = renk;
    g.lineWidth = kalinlik;
    g.lineCap = "round";
    g.lineJoin = "round";
    g.stroke(new Path2D(yol));
  }
  /** Aynı parçayı sola ve aynalayıp sağa çizer. */
  function ikiYana(ciz) {
    ciz();
    g.save();
    g.translate(100, 0);
    g.scale(-1, 1);
    ciz();
    g.restore();
  }

  const KULAKLAR = {
    sivri: (t) => {
      sekil("M21 42L20 8Q34 12 46 24Z", t.renk);
      sekil("M25 34L25 16Q32 19 39 26Z", t.ic);
    },
    sarkik: (t) => sekil("M26 28Q8 26 10 52Q12 68 22 64Q30 56 32 34Z", t.ic),
    yuvarlak: (t) => {
      elips(24, 24, 12, 12, t.kulakRenk || t.renk);
      elips(24, 25, 6.5, 6.5, t.ic);
    },
    kucuk: (t) => {
      elips(26, 24, 8.5, 9, t.renk);
      elips(26, 25, 4.5, 5, t.ic);
    },
    kocaman: (t) => {
      elips(18, 28, 17, 17, t.renk);
      elips(18, 29, 10.5, 10.5, t.ic);
    },
    yan: (t) => {
      elips(14, 36, 13, 7, t.renk, 0.35);
      elips(14, 36.5, 8, 3.8, t.ic, 0.35);
    },
    yanYuvarlak: (t) => {
      elips(17, 48, 11, 12, t.renk);
      elips(17, 48, 6.5, 7.5, t.ic);
    },
    yaprak: (t) => {
      elips(27, 18, 7.5, 15, t.renk, -0.3);
      elips(27, 19, 3.8, 10, t.ic, -0.3);
    },
    uzun: (t) => {
      elips(36, 7, 8.5, 24, t.renk, -0.12);
      elips(36, 8, 4.4, 17, t.ic, -0.12);
    },
    puskul: (t) => {
      sekil("M24 36L20 6L30 16Q38 20 42 28Z", t.renk);
      sekil("M20 6L30 16L24 22Z", t.ic);
    },
    tepelik: (t) => sekil("M20 40L16 12Q32 18 44 24Z", t.renk),
    kurbagaGozu: (t) => {
      elips(31, 25, 13, 13, t.renk);
      elips(31, 25, 9, 9, "#ffffff");
      elips(32, 26, 5, 5.6, KOYU);
      elips(33.6, 23.6, 1.7, 1.7, "#ffffff");
    },
    fil: (t) => {
      elips(9, 46, 20, 25, t.renk, 0.1);
      elips(10, 47, 13, 18, t.ic, 0.1);
    },
    kanat: (t) => {
      sekil("M22 78Q4 74 -6 50Q4 56 8 52Q10 44 6 36Q24 50 32 72Z", t.ic);
      sekil("M22 40L8 26Q22 22 34 30Z", t.renk);
    },
  };

  const PARCALAR = {
    biyik: () => ikiYana(() => cizgi("M30 60L10 56M30 64L11 68", "#ffffffd0", 1.8)),
    alinCizgisi: () => cizgi("M50 21V31M42 23L44 31M58 23L56 31", "#c9722a", 3),
    dil: () => sekil("M45 70H55V76Q50 83 45 76Z", "#ea6d7a"),
    disler: () => sekil("M45.500 68H54.500V75H45.500Z", "#ffffff"),
    tilkiYanagi: () => ikiYana(() => sekil("M19 50Q32 54 40 66Q34 76 27 70Q19 62 19 50Z", "#fff1e2")),
    tuyler: () => cizgi("M40 84q4 4 8 0M52 84q4 4 8 0M46 91q4 4 8 0", "#8b6b4e", 2.4),
    perce: () => cizgi("M50 20Q46 10 40 9M50 20Q51 9 57 7", "#ffd23f", 4),
    kabuk: () => {
      elips(50, 86, 45, 30, "#4d7a3a");
      cizgi("M12 80Q24 74 26 100M88 80Q76 74 74 100M18 66L30 76M82 66L70 76", "#6d9a4d", 3);
    },
    yele: () => {
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        elips(50 + Math.cos(a) * 34, 47 + Math.sin(a) * 32, 13, 13, i % 2 ? "#a8561c" : "#bf6a24");
      }
    },
    zebraCizgisi: () => {
      sekil("M44 6Q50 0 56 6L54 26H46Z", "#2b2326");
      ikiYana(() => cizgi("M20 40L32 43M19 50L29 51M30 26L38 34M26 82L36 86M24 92L35 95", "#2b2326", 4));
    },
    zurafaBoynuzu: () =>
      ikiYana(() => {
        cizgi("M40 24L37 6", "#d99b45", 5);
        elips(37, 5, 5, 5, "#7a4a22");
      }),
    benek: () => {
      for (const [x, y, r] of [
        [28, 34, 5],
        [72, 36, 4.5],
        [50, 26, 4],
        [34, 86, 5],
        [64, 90, 6],
        [48, 94, 4],
      ])
        elips(x, y, r, r * 0.8, "#b8742c");
    },
    atki: () => {
      sekil("M24 72Q50 84 76 72V81Q50 93 24 81Z", "#d63b3b");
      sekil("M60 82L72 80L74 98H62Z", "#b92f2f");
    },
    geyikBoynuzu: () => ikiYana(() => cizgi("M38 24Q30 14 28 -4M31 9Q22 8 17 -1M29 1Q34 -2 35 -8", "#7a4a2a", 4.5)),
    boynuz: () => ikiYana(() => sekil("M34 24Q22 22 21 6Q30 14 42 20Z", "#e8d3a5")),
    inekBenegi: () => {
      sekil("M58 21Q80 24 81 46Q70 50 60 42Q54 32 58 21Z", "#3b3134");
      elips(30, 88, 8, 6, "#3b3134");
      eldekiGoz(63);
    },
    can: () => {
      cizgi("M32 76Q50 84 68 76", "#b5402e", 4);
      sekil("M44 82H56L59 94H41Z", "#f2b233");
    },
    yun: () => {
      for (const [x, y, r] of [
        [22, 30, 13],
        [36, 18, 13],
        [52, 14, 13],
        [67, 20, 13],
        [79, 32, 13],
        [18, 84, 14],
        [82, 84, 14],
        [30, 76, 14],
        [70, 76, 14],
      ])
        elips(x, y, r, r, "#f7f1e8");
    },
    perceYun: () => {
      for (const x of [38, 50, 62]) elips(x, 24, 9, 8, "#f7f1e8");
    },
    ibik: () => {
      for (const [x, y] of [
        [39, 17],
        [50, 11],
        [61, 17],
      ])
        elips(x, y, 8, 9, "#d63b3b");
    },
    gerdan: () => elips(50, 77, 5, 7, "#d63b3b"),
    diken: () => {
      let yol = "";
      for (let i = 0; i <= 17; i++) {
        const a = Math.PI * (0.86 + (i / 17) * 1.28);
        yol += `M${50 + Math.cos(a - 0.12) * 32} ${54 + Math.sin(a - 0.12) * 32}L${50 + Math.cos(a) * 52} ${56 + Math.sin(a) * 50}L${50 + Math.cos(a + 0.12) * 32} ${54 + Math.sin(a + 0.12) * 32}Z`;
      }
      elips(50, 56, 41, 40, "#6b4a35");
      sekil(yol, "#6b4a35");
    },
    bambu: () => {
      cizgi("M80 100L86 58", "#5a9a3c", 6);
      cizgi("M81.500 90h5M83.500 76h5", "#3f7a28", 2);
      sekil("M86 62Q98 50 102 58Q94 66 86 62ZM86 60Q78 46 72 52Q78 62 86 60Z", "#6fb54a");
    },
    kaplanCizgisi: () => {
      cizgi("M50 20V32M41 21L44 30M59 21L56 30", "#3b2417", 3.6);
      ikiYana(() => cizgi("M19 46L30 48M20 56L29 55M24 86L34 88M23 94L33 95", "#3b2417", 3.6));
    },
    kabarikKuyruk: () => {
      sekil("M66 100Q104 96 100 58Q98 32 80 34Q92 46 84 62Q78 74 64 82Z", "#a84f22");
      sekil("M74 94Q94 86 92 58Q90 46 86 42Q92 54 86 68Q82 80 70 88Z", "#d98a52");
    },
    hortum: () => {
      cizgi("M50 56Q50 78 58 84Q66 88 69 80", "#738ba9", 14);
      cizgi("M50 56Q50 78 58 84Q66 88 69 80", "#9db0c9", 10);
      cizgi("M45 66h9M47 74h9", "#7288a3", 2);
      ikiYana(() => sekil("M37 66Q32 76 38 82Q42 76 42 68Z", "#ffffff"));
    },
    ejderBoynuzu: () => {
      ikiYana(() => sekil("M34 26Q24 14 28 -2Q36 10 44 20Z", "#f6dd8a"));
      sekil("M44 20L50 4L56 20Z", "#f2a73b");
    },
    ates: () => {
      sekil("M58 68Q78 62 96 74Q88 74 90 80Q80 76 74 82Q70 74 58 74Z", "#f2662b");
      sekil("M60 69Q74 67 84 74Q76 73 73 77Q68 72 60 73Z", "#ffd23f");
    },
  };

  function eldekiGoz(x, y = 47, r = 4.4) {
    elips(x, y, r, r * 1.12, KOYU);
    elips(x + r * 0.35, y - r * 0.4, r * 0.36, r * 0.36, "#ffffff");
  }

  function yuzuCiz(t) {
    if (t.yuzMaskesi) {
      ikiYana(() => elips(39, 48, 13, 14, t.acik));
      elips(50, 60, 19, 14, t.acik);
    }
    if (t.maske) ikiYana(() => elips(35, 48, 13, 9, "#3b363c", -0.35));
    if (t.gozLekesi) ikiYana(() => elips(36, 47, 8.5, 10, KOYU, 0.5));
    if (!t.yuzMaskesi && !t.gaga && !t.agizYok && !t.genisAgiz) elips(50, 62, 16, 11.5, t.acik);
    if (t.yanak) ikiYana(() => elips(28, 61, 6, 4.5, t.yanak));
    if (t.buyukGoz) {
      ikiYana(() => {
        elips(37, 46, 13, 13, t.acik);
        elips(37, 46, 9.5, 9.5, "#ffffff");
      });
      eldekiGoz(38, 46, 6);
      eldekiGoz(62, 46, 6);
    } else if (t.kulak !== "kurbagaGozu") {
      const acikGoz = t.gozLekesi || t.maske;
      for (const x of [37, 63]) {
        if (acikGoz) elips(x, 47, 5.4, 6, "#ffffff");
        eldekiGoz(x, 47, acikGoz ? 3.9 : 4.4);
      }
    }
    if (t.gaga) sekil("M38 58Q50 48 62 58Q50 72 38 58Z", t.gaga);
    else if (t.genisAgiz) cizgi("M31 56Q50 72 69 56", "#2f6b26", 3);
    else if (t.buyukBurun) elips(50, 56, 7.5, 10.5, t.burun);
    else if (!t.agizYok) {
      cizgi("M50 60V65M50 65Q45 70 41 66M50 65Q55 70 59 66", t.acik === "#4a4346" ? "#f7f5f2" : KOYU, 2.2);
      elips(50, 57, 5.2, 3.8, t.burun);
    }
  }

  /** Hayvanı (x, y) tabanında, verilen boyda çizer. */
  function ciz(tuval, ad, x, y, boy) {
    const t = TURLER[ad];
    g = tuval;
    g.save();
    g.translate(x, y);
    g.scale(boy / 100, boy / 100);
    g.translate(-50, -100);
    for (const parca of t.once || []) PARCALAR[parca]();
    // Gövde ve karın
    sekil("M22 100Q20 66 50 64Q80 66 78 100Z", t.govde || t.renk);
    if (!t.govde) sekil("M34 100Q34 76 50 75Q66 76 66 100Z", t.acik);
    ikiYana(() => elips(33, 97, 9, 5, t.govde || t.renk));
    if (t.kulak) ikiYana(() => KULAKLAR[t.kulak](t));
    elips(50, 47, 33, 29, t.renk);
    yuzuCiz(t);
    for (const parca of t.sonra || []) PARCALAR[parca]();
    g.restore();
  }

  return { ciz, adlar: Object.keys(TURLER) };
})();
