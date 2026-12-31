// Bölümlerdeki karakter ve eşyalar: bıyıklı amca, ağaçta kalan kedi, çay bardağı ve arkadaşları.
// Her model S (sahne) ve M (yeri, dönüşü, boyu) alır. Tabanı (0, 0, 0) noktasıdır, yüzü +z yönüne bakar.
// S: { k: opak ağ, f: tüylü ağ, c: saydam ağ, grup(pivot, t => dönüşüm), lamba(nokta, renk, uzaklık, titrek) }
// © 2026 Mert Atan. Kullanım koşulları LICENSE dosyasında.
const Modeller = (() => {
  const { T, isik } = Motor3D;
  const KOYU = "#241a18";
  const { sin, cos, abs, PI, hypot, floor, atan2 } = Math;
  const TAU = PI * 2;
  const iki = (ciz) => [-1, 1].forEach(ciz);
  /** Modelin sahnedeki büyüklüğü. Tüy boyu dünya biriminde olduğu için bununla çarpılır. */
  const buyukluk = (M) => hypot(M.m[4], M.m[5], M.m[6]);

  /** Saydam buhar perdesi. */
  function buhar(S, M, en, boy, guc = 0.8) {
    S.c.yuzey(8, 12, (u, v) => [(u - 0.5) * en, (1 - v) * boy, 0], { r: "#fff6ea", d: 31, p: guc, a: (u, v) => sin(PI * u) ** 2 * sin(PI * Math.min(1, v * 0.9 + 0.1)) ** 1.5 }, M, { cevrim: false });
  }
  /** Toplamalı ışık konisi: tepede dar, aşağıda geniş. */
  function huzme(S, M, r0, r1, boy, renk, guc, g = 0) {
    S.c.torna(M, [[r1, 0], [(r0 + r1) / 2, boy / 2], [r0, boy]], { r: renk, d: 30, e: guc, g, a: (u, v) => (1 - v) ** 1.4 }, { seg: 36 });
  }

  /** Verilen S'nin kopyası: çizilen her parça g hareket grubuna girer. */
  function gruplu(S, g) {
    const MAL = { yuzey: 3, kure: 1, torna: 2, boru: 3, halka: 3, kutu: 4 }; // malzemenin kaçıncı girdi olduğu
    const sar = (ag) => Object.fromEntries(Object.entries(MAL).map(([ad, n]) => [ad, (...p) => ag[ad](...p.map((x, i) => (i === n ? { ...x, g } : x)))]));
    return { ...S, k: sar(S.k), f: sar(S.f), c: sar(S.c) };
  }

  // ---------- Bıyıklı amca ----------

  function amca(S, M, { sapka = "kasket", kol = "selam", yelek = "#5a3d2b", gomlek = "#e9e2d2", pantolon = "#3d4250", biyik = "#2a1c16", sac = "#4a3a32", atki = null, onluk = null } = {}) {
    const { k, f } = S;
    const ten = "#e3a983";
    const b = buyukluk(M);
    iki((y) => {
      k.boru(M, [[0.15 * y, 0.62, 0], [0.17 * y, 0.34, 0.02], [0.17 * y, 0.08, 0]], (t) => 0.135 - t * 0.02, { r: pantolon, p: 0.9, d: 8, s: 2 });
      k.kure(M.t(0.18 * y, 0.075, 0.07).s(0.115, 0.08, 0.19), { r: "#2b1d17", p: 0.3 }, { seg: 24 });
    });
    // Göbekli gövde: önü açık yelek, içinde gömlek
    k.kure(
      M.t(0, 0.9, 0).s(0.41, 0.46, 0.35),
      { r: (x, y, z) => (onluk && z > 0.1 && abs(x) < 0.62 && y < 0.35 ? onluk : z > 0 && abs(x) < 0.2 + y * 0.22 ? gomlek : yelek), p: 0.85, d: 8, s: 1.5 },
      { seg: 72 },
    );
    k.halka(M.t(0, 0.62, 0.005).s(1, 1, 0.87), 0.345, 0.032, { r: "#33221a", p: 0.45 });
    for (const y of [0.78, 0.92, 1.06]) k.kure(M.t(0, y, 0.352 - (y - 0.9) ** 2 * 0.9).s(0.022), { r: "#d8b25a", m: 1, p: 0.3 }, { seg: 10 });
    // Kollar
    const kolCiz = (y, eller, g = 0) => {
      k.boru(M, [[0.3 * y, 1.16, 0], ...eller.map(([a, c, d]) => [a * y, c, d])], (t) => 0.105 - t * 0.032, { r: gomlek, p: 0.9, d: 8, s: 2, g });
      const [a, c, d] = eller[eller.length - 1];
      k.kure(M.t(a * y, c, d).s(0.085, 0.09, 0.075), { r: ten, p: 0.6, g }, { seg: 20 });
      k.kure(M.t(a * y - 0.07 * y, c + 0.03, d + 0.03).s(0.03, 0.055, 0.03), { r: ten, p: 0.6, g }, { seg: 10 });
    };
    if (kol === "selam") {
      const g = S.grup(M.nokta(0.36, 1.12, 0), (t) => T().rz(0.16 * sin(t * 3.2) - 0.05));
      kolCiz(1, [[0.55, 1.12, 0.06], [0.66, 1.34, 0.12], [0.66, 1.56, 0.14]], g);
      for (const i of [-1, 0, 1]) k.boru(M, [[0.66 + i * 0.045, 1.6, 0.14], [0.66 + i * 0.07, 1.72, 0.15]], 0.026, { r: ten, p: 0.6, g }, { seg: 8, kat: 4 });
    } else {
      kolCiz(1, [[0.52, 0.98, 0.1], [0.5, 0.9, 0.28], [0.36, 1.0, 0.42]]);
      if (kol === "cay") cay(S, M.t(0.36, 1.04, 0.46).s(0.36));
      if (kol === "simit") simit(S, M.t(0.36, 1.08, 0.5).rx(1.35), 0.15);
    }
    kolCiz(-1, [[0.52, 0.98, 0.03], [0.55, 0.8, 0.12], [0.44, 0.7, 0.24]]);
    amcaBasi(S, M, { sapka, biyik, sac, atki });
  }

  /** Boyundan yukarısı. Baş M'nin 1,56 birim üstündedir. */
  function amcaBasi(S, M, { sapka = "kasket", biyik = "#2a1c16", sac = "#4a3a32", atki = null } = {}) {
    const { k, f } = S;
    const ten = "#e3a983";
    const b = buyukluk(M);
    const B = M.t(0, 1.56, 0.02);
    k.boru(M, [[0, 1.2, 0], [0, 1.42, 0.01]], 0.12, { r: ten, p: 0.6 });
    k.kure(
      B.s(0.29, 0.31, 0.28),
      { r: (x, y, z) => (z < 0.12 && y > -0.45 && !(y < 0.1 && z > -0.2) ? sac : hypot(abs(x) - 0.55, y + 0.22) < 0.24 && z > 0 ? "#dc8f72" : ten), p: 0.55, d: 0, s: 1 },
      { seg: 80 },
    );
    iki((y) => {
      k.kure(B.t(0.29 * y, -0.01, -0.01).s(0.045, 0.08, 0.055), { r: ten, p: 0.6 }, { seg: 14 });
      k.kure(B.t(0.105 * y, 0.055, 0.235).s(0.056, 0.064, 0.04), { r: "#ffffff", p: 0.15 }, { seg: 18 });
      k.kure(B.t(0.1 * y, 0.05, 0.268).s(0.03, 0.035, 0.014), { r: "#2a1a12", p: 0.06 }, { seg: 14 });
      f.boru(B, [[0.04 * y, 0.135, 0.268], [0.11 * y, 0.165, 0.255], [0.19 * y, 0.13, 0.215]], (t) => 0.026 - 0.012 * t, { r: biyik, p: 0.9, k: 0.022 * b, s: 5 });
      // Kıvrık palabıyık
      f.boru(
        B,
        [[0.0, -0.105, 0.3], [0.1 * y, -0.125, 0.292], [0.2 * y, -0.115, 0.235], [0.285 * y, -0.05, 0.17], [0.3 * y, 0.02, 0.15]],
        (t) => 0.058 * (1 - t) ** 0.7 + 0.008,
        { r: biyik, p: 0.8, k: 0.028 * b, s: 5 },
        { seg: 18 },
      );
    });
    k.kure(B.t(0, -0.03, 0.29).s(0.072, 0.075, 0.075), { r: "#d98e6c", p: 0.45 }, { seg: 24 });
    k.boru(B, [[-0.06, -0.19, 0.25], [0, -0.205, 0.262], [0.06, -0.19, 0.25]], 0.013, { r: "#8c3b30", p: 0.5 }, { seg: 8 });
    if (sapka === "kasket") {
      k.kure(B.t(0, 0.19, -0.02).s(0.325, 0.16, 0.33), { r: "#5b5f6b", p: 0.95, d: 15, s: 2 });
      k.kure(B.t(0, 0.165, 0.24).rx(0.2).s(0.225, 0.022, 0.15), { r: "#4a4d58", p: 0.9 });
    } else if (sapka === "bere") {
      k.kure(B.t(0, 0.13, -0.02).s(0.315, 0.27, 0.315), { r: "#b23a34", p: 0.95, d: 8, s: 2 }, { alt: 0.56 });
      k.halka(B.t(0, 0.12, -0.02), 0.3, 0.05, { r: "#f1e6d4", p: 0.95, d: 8, s: 3 });
      f.kure(B.t(0, 0.43, -0.02).s(0.075), { r: "#f1e6d4", p: 0.95, k: 0.05 * b, s: 4 }, { seg: 20 });
    } else if (sapka === "hasir") {
      k.torna(B.t(0, 0.13, -0.01), [[0.56, -0.02], [0.5, 0.0], [0.31, 0.02], [0.28, 0.14], [0.22, 0.25], [0.0, 0.27]], { r: (x, y) => (y > 0.02 && y < 0.08 ? "#a33a2a" : "#dcb566"), p: 0.9, d: 8, s: 2 });
    } else if (sapka === "migfer") {
      S.c.kure(B.s(0.45), { r: "#bfe0ff", p: 0.05, m: 0.06 });
      k.halka(M.t(0, 1.24, 0), 0.3, 0.06, { r: "#e8edf2", p: 0.35 });
    }
    if (atki) {
      k.halka(M.t(0, 1.27, 0.01).s(1, 1.2, 1), 0.2, 0.075, { r: atki, p: 0.95, d: 8, s: 3 });
      k.kutu(M.t(0.14, 1.05, 0.33).rx(-0.12), 0.13, 0.42, 0.05, { r: atki, p: 0.95, d: 8, s: 3 }, 0.02);
    }
  }

  // ---------- Kedi ----------

  /** Oturan tüylü kedi. korkmus: gözleri kocaman, ağzı açık. g: bütün gövdeyi oynatan hareket grubu. */
  function kedi(S, M, { renk = "#e8933c", serit = "#b9611f", acik = "#fff1e2", korkmus = false, g = 0 } = {}) {
    const { k, f } = S;
    const tuy = 0.045 * buyukluk(M);
    const post = { r: renk, p: 0.9, k: tuy, s: 5, g };
    f.kure(M.t(0, 0.31, -0.02).s(0.24, 0.32, 0.23), { ...post, r: (x, y, z) => (z > 0.45 && abs(x) < 0.55 ? acik : sin(y * 15) > 0.45 && z < 0.3 ? serit : renk) }, { seg: 52 });
    f.kure(
      M.t(0, 0.74, 0.07).s(0.265, 0.225, 0.22),
      { ...post, k: tuy * 0.7, r: (x, y, z) => (z > 0.5 && y < -0.1 && abs(x) < 0.6 ? acik : y > 0.25 && sin(x * 17 + 1.57) > 0.4 && z > -0.2 ? serit : renk) },
      { seg: 60 },
    );
    const KULAK = [[0.1, -0.03], [0.09, 0.05], [0.05, 0.13], [0.002, 0.22]];
    iki((y) => {
      f.torna(M.t(0.155 * y, 0.87, 0.05).rz(-0.28 * y).s(1, 1, 0.55), KULAK, { ...post, k: tuy * 0.4 }, { seg: 20 });
      k.torna(M.t(0.153 * y, 0.885, 0.092).rz(-0.28 * y).s(0.62, 0.68, 0.3), KULAK, { r: "#eba59a", p: 0.8, g }, { seg: 14 });
      const r = korkmus ? 0.075 : 0.06;
      k.kure(M.t(0.1 * y, 0.775, 0.255).s(r, r * 1.12, 0.045), { r: korkmus ? "#f4f7d8" : "#c8d95a", p: 0.08, g }, { seg: 22 });
      k.kure(M.t(0.098 * y, 0.775, 0.29).s(korkmus ? 0.034 : 0.026, korkmus ? 0.038 : 0.05, 0.018), { r: "#120d0c", p: 0.05, g }, { seg: 14 });
      k.kure(M.t(0.098 * y + 0.016, 0.797, 0.307).s(0.011), { r: "#ffffff", p: 0.1, e: 1, g }, { seg: 8 });
      f.boru(M, [[0.1 * y, 0.42, 0.12], [0.11 * y, 0.2, 0.2], [0.1 * y, 0.045, 0.22]], (t) => 0.075 - t * 0.012, { ...post, k: tuy * 0.6 });
      f.kure(M.t(0.1 * y, 0.05, 0.25).s(0.075, 0.055, 0.095), { ...post, r: acik, k: tuy * 0.5 }, { seg: 20 });
      f.kure(M.t(0.2 * y, 0.13, 0.0).s(0.12, 0.14, 0.18), post, { seg: 24 });
      f.kure(M.t(0.045 * y, 0.675, 0.275).s(0.06, 0.045, 0.045), { ...post, r: acik, k: tuy * 0.35 }, { seg: 20 });
      for (const a of [-0.02, 0.012, 0.045]) k.boru(M, [[0.08 * y, 0.675 + a * 0.4, 0.3], [0.2 * y, 0.68 + a, 0.3], [0.33 * y, 0.665 + a * 1.7, 0.25]], 0.0035, { r: "#ffffff", p: 0.4, g }, { seg: 5, kat: 4 });
    });
    k.kure(M.t(0, 0.71, 0.312).s(0.026, 0.019, 0.02), { r: "#d9626b", p: 0.25, g }, { seg: 14 });
    if (korkmus) k.kure(M.t(0, 0.63, 0.292).s(0.03, 0.036, 0.018), { r: "#6a1f24", p: 0.4, g }, { seg: 14 });
    const kuyruk = g || S.grup(M.nokta(0.12, 0.1, -0.15), (t) => T().rz(0.18 * sin(t * 2.1)).ry(0.25 * sin(t * 1.3)));
    f.boru(M, [[0.1, 0.1, -0.16], [0.32, 0.1, -0.18], [0.46, 0.26, -0.12], [0.42, 0.48, -0.08], [0.5, 0.6, -0.06]], (t) => 0.055 - t * 0.012, { ...post, g: kuyruk, r: (x, y) => (y > 0.52 ? acik : sin(y * 40) > 0.3 ? serit : renk) });
  }

  // ---------- Ağaçlar ----------

  const yumru = (tohum) => (x, y, z) => 1 + 0.13 * sin(x * 5 + tohum) * sin(y * 6 + tohum * 2) + 0.09 * sin(z * 9 + x * 7 + tohum * 3) + 0.05 * sin(y * 17 + x * 13);

  function yaprakKumesi(S, M, r, renk, tohum = 0, tuylu = true) {
    const mal = { r: (x, y) => (y > 0.25 ? renk[0] : y > -0.35 ? renk[1] : renk[2]), p: 0.8, d: 7, s: 1.1, w: 0.45 };
    if (tuylu) S.f.kure(M.s(r, r * 0.82, r), { ...mal, k: 0.13 * buyukluk(M), s: 0.75 }, { seg: 40, kabart: yumru(tohum) });
    else S.k.kure(M.s(r, r * 0.82, r), mal, { seg: 30, kabart: yumru(tohum) });
  }
  const YAPRAK = { yaz: ["#8fc24a", "#5f9a35", "#3f7429"], guz: ["#f0a33c", "#d9702a", "#a84a20"], bahar: ["#ffd3e0", "#f49fbf", "#cf6f98"], gece: ["#6fae6a", "#3f8250", "#2a5f3f"] };

  /** Dalında kedi mahsur kalmış ağaç. dalY: dalın yerden yüksekliği. */
  function agacKedi(S, M, { yaprak = "yaz", dalY = 0.95, kediRenk = {} } = {}) {
    const { k } = S;
    const kabuk = { r: "#7a5638", p: 0.95, d: 3, s: 0.8 };
    k.boru(M, [[0.62, -0.1, -0.15], [0.55, 0.7, -0.12], [0.62, 1.6, -0.15], [0.5, 2.6, -0.2]], (t) => 0.25 - 0.13 * t + 0.16 * (1 - t) ** 9, kabuk, { seg: 28, kat: 14 });
    k.boru(M, [[0.56, dalY - 0.2, -0.1], [0.2, dalY - 0.03, 0.02], [-0.3, dalY - 0.02, 0.06], [-0.78, dalY + 0.1, 0.02]], (t) => 0.115 - 0.075 * t, kabuk, { seg: 18, kat: 10 });
    k.boru(M, [[0.6, 1.7, -0.15], [1.0, 2.1, -0.1], [1.25, 2.4, -0.1]], (t) => 0.1 - 0.05 * t, kabuk);
    k.boru(M, [[0.55, 1.9, -0.15], [0.1, 2.3, -0.1], [-0.2, 2.6, -0.1]], (t) => 0.1 - 0.05 * t, kabuk);
    const renk = YAPRAK[yaprak];
    [[-0.35, 2.75, -0.1, 0.62], [0.5, 3.15, -0.25, 0.85], [1.3, 2.65, -0.15, 0.62], [0.45, 2.45, -0.75, 0.7], [-0.9, dalY + 0.16, -0.02, 0.2]].forEach(([x, y, z, r], i) => yaprakKumesi(S, M.t(x, y, z), r, renk, i * 1.7));
    kedi(S, M.t(-0.22, dalY + 0.05, 0.07).ry(0.12).s(0.62), { korkmus: true, ...kediRenk });
  }

  function agac(S, M, yaprak = "yaz", tohum = 0, tuylu = false) {
    S.k.boru(M, [[0, -0.1, 0], [0.05, 0.8, 0], [0, 1.7, 0]], (t) => 0.17 - 0.08 * t, { r: "#6b4a32", p: 0.95, d: 3, s: 0.8 }, { seg: 14, kat: 5 });
    const renk = YAPRAK[yaprak];
    [[0, 2.2, 0, 0.85], [-0.55, 1.85, 0.1, 0.55], [0.55, 1.95, -0.1, 0.6]].forEach(([x, y, z, r], i) => yaprakKumesi(S, M.t(x, y, z), r, renk, tohum + i, tuylu));
  }

  function camAgaci(S, M, renk = ["#3f8a58", "#2a6a45"], kar = false) {
    S.k.boru(M, [[0, -0.1, 0], [0, 0.6, 0]], 0.09, { r: "#5a3a28", p: 0.95, d: 3 }, { seg: 10, kat: 3 });
    for (let i = 0; i < 5; i++) {
      const [y, r] = [0.35 + i * 0.44, 0.78 - i * 0.14];
      S.k.yuzey(
        26,
        6,
        (u, v) => {
          const q = Math.max(0.002, r * v * (1 + 0.13 * v * sin(u * TAU * 9 + i * 2)));
          return [q * cos(u * TAU), y + 0.72 * (1 - v) - 0.09 * v * v * (1 + sin(u * TAU * 9 + i * 2)), q * sin(u * TAU)];
        },
        { r: (x, yy, z, u, v) => (kar && v < 0.62 + 0.2 * sin(u * 40) ? "#f4f9ff" : v > 0.6 ? renk[0] : renk[1]), p: 0.85, d: 7, s: 1, w: 0.25 },
        M,
      );
    }
  }

  // ---------- Çay, semaver, kahve ----------

  /** İnce belli bardak, tabağı, kaşığı ve şekerleriyle. */
  function cay(S, M) {
    const { k, c } = S;
    const CAM = [[0.0, 0.05], [0.15, 0.05], [0.195, 0.11], [0.19, 0.2], [0.145, 0.33], [0.142, 0.42], [0.175, 0.55], [0.2, 0.68]];
    const tabakRengi = (x, y, z) => {
      const q = hypot(x, z);
      if (q > 0.4 || (q > 0.29 && q < 0.31)) return "#c8202c";
      return q > 0.33 && q < 0.375 && sin(atan2(z, x) * 14) > 0.2 ? "#d9a63c" : "#fbf7f0";
    };
    k.torna(M, [[0.0, 0.0], [0.2, 0.0], [0.36, 0.035], [0.45, 0.09], [0.44, 0.1], [0.34, 0.055], [0.2, 0.03], [0.0, 0.03]], { r: tabakRengi, p: 0.12 }, { seg: 90, kat: 8 });
    k.boru(M, [[0.24, 0.09, 0.2], [0.34, 0.11, 0.05], [0.5, 0.17, -0.16]], 0.011, { r: "#d8dce2", m: 1, p: 0.15 }, { seg: 10 });
    k.kure(M.t(0.2, 0.085, 0.255).ry(0.6).s(0.05, 0.014, 0.075), { r: "#d8dce2", m: 1, p: 0.15 }, { seg: 20 });
    k.kutu(M.t(-0.27, 0.09, 0.13).ry(0.4).rz(0.1), 0.085, 0.07, 0.085, { r: "#ffffff", p: 0.7, d: 6, s: 4 }, 0.012);
    k.kutu(M.t(-0.3, 0.095, 0.0).ry(-0.3), 0.085, 0.07, 0.085, { r: "#ffffff", p: 0.7, d: 6, s: 4 }, 0.012);
    const ic = CAM.map(([r, y]) => [Math.max(0, r - 0.014), y + 0.008]);
    // Tavşan kanı: aşağısı koyu, yüzeye yakın kızıl
    k.torna(M, [...ic.slice(0, 7), [0.0, 0.558]], { r: (x, y) => (y > 0.5 ? "#e0561a" : y > 0.3 ? "#c43a10" : "#a32408"), p: 0.08, e: 0.45 }, { seg: 48 });
    c.torna(M, CAM, { r: "#ffffff", p: 0.04, m: 0.05 }, { seg: 56 });
    k.halka(M.t(0, 0.682, 0), 0.199, 0.006, { r: "#e8c56a", m: 1, p: 0.2 }, { kat: 8 });
    iki((y) => buhar(S, M.t(0.03 * y, 0.6, 0.03 * y), 0.42, 0.75));
  }

  function semaver(S, M) {
    const { k } = S;
    const pirinc = { r: "#e3a84a", m: 1, p: 0.22, d: 11, s: 1.4 };
    const duz = { r: "#eab75c", m: 1, p: 0.16 };
    const seramik = { r: "#fbf7f0", p: 0.12 };
    iki((x) => iki((z) => k.kure(M.t(0.26 * x, 0.05, 0.26 * z).s(0.07, 0.06, 0.07), duz, { seg: 14 })));
    k.torna(M, [[0.0, 0.08], [0.36, 0.08], [0.38, 0.12], [0.24, 0.18], [0.17, 0.27], [0.24, 0.36], [0.42, 0.52], [0.47, 0.78], [0.45, 1.0], [0.36, 1.12], [0.2, 1.17], [0.2, 1.27], [0.0, 1.28]], pirinc, { seg: 64 });
    for (const [y, r] of [[0.53, 0.42], [1.03, 0.43], [0.27, 0.175]]) k.halka(M.t(0, y, 0), r, 0.018, duz);
    iki((y) => {
      k.boru(M, [[0.44 * y, 0.95, 0], [0.62 * y, 1.02, 0], [0.66 * y, 0.84, 0], [0.47 * y, 0.72, 0]], 0.028, duz);
      k.boru(M, [[0.6 * y, 0.98, 0], [0.655 * y, 0.94, 0], [0.655 * y, 0.86, 0]], 0.042, { r: "#3a231a", p: 0.35 });
    });
    k.boru(M, [[0, 0.6, 0.42], [0, 0.6, 0.62], [0, 0.52, 0.67]], (t) => 0.042 - 0.012 * t, duz);
    k.boru(M, [[0, 0.6, 0.55], [0, 0.72, 0.55]], 0.016, duz);
    k.kure(M.t(0, 0.74, 0.55).s(0.07, 0.022, 0.03), { r: "#3a231a", p: 0.35 }, { seg: 14 });
    // Tepedeki demlik
    const D = M.t(0, 1.27, 0);
    k.torna(D, [[0.0, 0.0], [0.17, 0.0], [0.25, 0.09], [0.25, 0.2], [0.15, 0.31], [0.0, 0.34]], { ...seramik, r: (x, y) => (y > 0.12 && y < 0.17 ? "#c8202c" : "#fbf7f0") }, { seg: 48 });
    k.kure(D.t(0, 0.37, 0).s(0.035), { r: "#c8202c", p: 0.15 }, { seg: 14 });
    k.boru(D, [[0.22, 0.1, 0], [0.34, 0.17, 0], [0.38, 0.28, 0]], (t) => 0.045 - 0.022 * t, seramik);
    k.boru(D, [[-0.22, 0.24, 0], [-0.37, 0.25, 0], [-0.36, 0.08, 0], [-0.23, 0.07, 0]], 0.02, seramik);
    buhar(S, D.t(0.42, 0.25, 0.02), 0.4, 0.6);
  }

  function kahve(S, M) {
    const { k } = S;
    const C = M.t(-0.3, 0, -0.1);
    k.torna(C, [[0.0, 0.0], [0.25, 0.0], [0.27, 0.05], [0.24, 0.25], [0.18, 0.4], [0.22, 0.5], [0.205, 0.5], [0.165, 0.42], [0.0, 0.41]], { r: "#d9764a", m: 1, p: 0.24, d: 11, s: 2.5 }, { seg: 56 });
    k.boru(C, [[-0.2, 0.46, 0], [-0.55, 0.56, 0.02], [-0.85, 0.7, 0.04]], (t) => 0.02 + 0.014 * t, { r: "#6b4226", p: 0.6, d: 2 });
    const F = M.t(0.32, 0, 0.12);
    k.torna(F, [[0.0, 0.0], [0.14, 0.0], [0.27, 0.05], [0.265, 0.062], [0.13, 0.025], [0.0, 0.025]], { r: (x, y, z) => (hypot(x, z) > 0.22 ? "#2458a8" : "#fbf7f0"), p: 0.12 }, { seg: 56 });
    const fincanRengi = (x, y, z) => (y > 0.18 && hypot(x, z) < 0.125 ? "#4a2614" : sin(atan2(z, x) * 10) * sin(y * 40) > 0.35 ? "#2458a8" : "#fbf7f0");
    k.torna(F, [[0.0, 0.04], [0.08, 0.04], [0.13, 0.12], [0.15, 0.24], [0.14, 0.24], [0.12, 0.2], [0.0, 0.2]], { r: fincanRengi, p: 0.14 }, { seg: 72 });
    k.boru(F, [[0.14, 0.2, 0], [0.21, 0.19, 0], [0.2, 0.11, 0], [0.125, 0.1, 0]], 0.013, { r: "#fbf7f0", p: 0.12 });
    k.kutu(M.t(0.05, 0.05, 0.42).ry(0.5), 0.12, 0.09, 0.1, { r: "#f4a9b8", p: 0.6 }, 0.02);
    buhar(S, F.t(0, 0.2, 0), 0.3, 0.6);
    buhar(S, C.t(0, 0.42, 0), 0.35, 0.6);
  }

  // ---------- Simit ----------

  function simit(S, M, r = 0.2) {
    S.k.yuzey(
      18,
      70,
      (u, v) => {
        const b = r * 0.3 * (1 + 0.13 * sin(v * TAU * 9 + u * TAU));
        const q = r + b * cos(u * TAU);
        return [q * cos(v * TAU), b * sin(u * TAU), q * sin(v * TAU)];
      },
      { r: (x, y, z, u, v) => (sin(u * 71 + v * 390) * sin(v * 517 - u * 43) > 0.42 ? "#f3d9a0" : "#a9591f"), p: 0.45, d: 4, s: 3 },
      M,
    );
  }

  function simitArabasi(S, M) {
    const { k, c } = S;
    const altin = { r: "#e8c56a", m: 1, p: 0.22 };
    k.kutu(M.t(0, 0.72, 0), 1.5, 0.46, 0.75, { r: "#c62a24", p: 0.3 }, 0.05);
    k.kutu(M.t(0, 0.72, 0.378), 1.3, 0.28, 0.02, { r: "#fbf0dc", p: 0.4 }, 0.01);
    k.kutu(M.t(0, 0.96, 0), 1.58, 0.05, 0.82, { r: "#8a5630", p: 0.45, d: 2 }, 0.02);
    iki((y) => {
      const W = M.t(0.48 * y, 0.33, 0.42).rx(PI / 2);
      k.halka(W, 0.3, 0.028, { r: "#2b2326", p: 0.6 });
      k.halka(W, 0.265, 0.014, altin);
      for (let i = 0; i < 6; i++) k.boru(W.ry((i * PI) / 6), [[-0.27, 0, 0], [0.27, 0, 0]], 0.012, altin, { seg: 8, kat: 2 });
      k.kure(W.s(0.05), altin, { seg: 14 });
      iki((z) => k.boru(M, [[0.72 * y, 0.96, 0.34 * z], [0.72 * y, 1.82, 0.34 * z]], 0.02, altin, { seg: 10, kat: 2 }));
    });
    // Çizgili tente
    k.yuzey(48, 8, (u, v) => [(u - 0.5) * 1.8, 1.98 - 0.24 * v - 0.04 * abs(sin(u * PI * 8)) * v * v, -0.4 + 0.98 * v], { r: (x, y, z, u) => (floor(u * 8 + 0.001) % 2 ? "#fff6ea" : "#d8322a"), p: 0.8, d: 8, s: 2 }, M, { cevrim: false });
    c.kutu(M.t(0, 1.26, 0), 1.36, 0.56, 0.62, { r: "#e8f4ff", p: 0.04, m: 0.05 }, 0.02);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4 - (i % 2); j++) simit(S, M.t(-0.48 + i * 0.32, 1.035 + j * 0.1, 0.06 * (j % 2)).ry(j), 0.125);
    S.lamba(M.nokta(0, 1.7, 0.2), isik("#ffcf8a", 0.8), 3);
  }

  // ---------- Bahçe, tarla, sahil ----------

  function karpuz(S, M) {
    const { k } = S;
    const kabuk = (x, y, z) => {
      const a = atan2(z, x) * 5;
      return sin(a * 2 + 0.9 * sin(y * 9) + 0.5 * sin(y * 23 + a)) > 0.25 ? "#1d5a2a" : "#6fb04a";
    };
    const dilim = (v) => (v > 0.95 ? "#3f7a34" : v > 0.88 ? "#eef2cf" : v > 0.82 ? "#f58a7a" : "#e3303a");
    k.kure(M.t(-0.38, 0.46, -0.2).rz(0.35).s(0.52, 0.47, 0.5), { r: kabuk, p: 0.22 }, { seg: 90 });
    // Yarım karpuz: kesik yüzü oyuncuya bakar
    const Y = M.t(0.34, 0.4, 0.25).rx(1.05).ry(0.3);
    k.kure(Y.s(0.42), { r: kabuk, p: 0.22 }, { seg: 70, ust: 0.5 });
    k.yuzey(56, 16, (u, v) => [0.42 * Math.max(0.002, v) * cos(u * TAU), 0.012 * (1 - v), 0.42 * Math.max(0.002, v) * sin(u * TAU)], { r: (x, y, z, u, v) => dilim(v), p: 0.22, d: 4, s: 1 }, Y);
    for (let i = 0; i < 16; i++) {
      const [a, r] = [i * 2.4, 0.09 + 0.2 * ((i * 0.618) % 1)];
      k.kure(Y.t(r * cos(a), 0.012, r * sin(a)).ry(-a).s(0.024, 0.01, 0.014), { r: "#1d1210", p: 0.15 }, { seg: 10 });
    }
    k.yuzey(24, 14, (u, v) => [0.32 * v * cos(PI * u), 0.32 * v * sin(PI * u), 0], { r: (x, y, z, u, v) => dilim(v), p: 0.25 }, M.t(-0.2, 0.02, 0.5).ry(0.4).rx(-0.35), { cevrim: false });
  }

  function semsiye(S, M) {
    const { k } = S;
    const E = M.rz(0.16);
    k.boru(E, [[0, -0.1, 0], [0, 2.25, 0]], 0.028, { r: "#f4efe6", p: 0.35 }, { kat: 3 });
    k.yuzey(
      80,
      12,
      (u, v) => {
        const q = 1.15 * Math.max(0.002, v) * (1 + 0.02 * abs(sin(u * PI * 8)));
        return [q * cos(u * TAU), 2.24 - 0.5 * v ** 2.1 - 0.035 * v * abs(cos(u * PI * 8)), q * sin(u * TAU)];
      },
      { r: (x, y, z, u) => (floor(u * 8 + 0.001) % 2 ? "#fff6ea" : "#e8432e"), p: 0.75, d: 8, s: 1.5 },
      E,
    );
    k.kure(E.t(0, 2.27, 0).s(0.05), { r: "#e8432e", p: 0.4 }, { seg: 14 });
    // Plaj topu ve havlu
    const TOP = ["#ffffff", "#e8432e", "#ffffff", "#2f86c9", "#ffffff", "#f2b233"];
    k.kure(M.t(0.72, 0.22, 0.55).rz(0.5).s(0.22), { r: (x, y, z) => TOP[floor((atan2(z, x) / TAU + 0.5) * 5.999)], p: 0.2 }, { seg: 60 });
    k.kutu(M.t(-0.35, 0.02, 0.45).ry(0.25), 0.7, 0.035, 1.25, { r: "#2f86c9", p: 0.95, d: 12, s: 0.7 }, 0.015);
  }

  function marti(S, M) {
    const { k } = S;
    k.boru(M, [[0, -0.2, 0], [0, 0.85, 0]], 0.13, { r: "#7a5c42", p: 0.95, d: 3, s: 1.2 }, { seg: 18, kat: 6 });
    k.kure(M.t(0, 0.85, 0).s(0.135, 0.03, 0.135), { r: "#a58562", p: 0.9 }, { seg: 18 });
    k.halka(M.t(0, 0.6, 0), 0.135, 0.03, { r: "#d9c39a", p: 0.95, d: 8, s: 4 });
    const beyaz = { r: "#ffffff", p: 0.7 };
    const B = M.t(0, 0.88, 0).ry(-0.7).s(1.25);
    iki((y) => {
      k.boru(B, [[0.04, 0, 0.05 * y], [0.0, 0.14, 0.05 * y]], 0.011, { r: "#f28a2e", p: 0.5 }, { seg: 8, kat: 2 });
      k.kure(B.t(-0.05, 0.31, 0.13 * y).rz(0.2).s(0.27, 0.1, 0.05), { r: (x) => (x < -0.55 ? "#2b2f36" : "#9aa6b2"), p: 0.7 }, { seg: 26 });
      k.kure(B.t(0.255, 0.53, 0.062 * y).s(0.017), { r: "#141014", p: 0.05 }, { seg: 10 });
    });
    k.kure(B.t(0, 0.29, 0).rz(0.25).s(0.25, 0.15, 0.15), beyaz);
    k.boru(B, [[0.14, 0.33, 0], [0.2, 0.44, 0], [0.22, 0.5, 0]], (t) => 0.1 - 0.02 * t, beyaz);
    k.kure(B.t(0.22, 0.52, 0).s(0.09, 0.085, 0.08), beyaz, { seg: 24 });
    k.boru(B, [[0.28, 0.515, 0], [0.38, 0.505, 0], [0.42, 0.475, 0]], (t) => 0.028 - 0.02 * t, { r: "#f2a02e", p: 0.35 }, { seg: 10 });
    simit(S, B.t(0.4, 0.42, 0).rx(1.4).s(0.55), 0.13); // simidi kapmış
  }

  function denizFeneri(S, M, yanik = true) {
    const { k } = S;
    k.torna(M, [[0.62, -0.2], [0.55, 0.15], [0.42, 1.3], [0.33, 2.7], [0.45, 2.78], [0.45, 2.86], [0.0, 2.87]], { r: (x, y) => (y > 2.7 ? "#3a3f4a" : floor(y / 0.52) % 2 ? "#d8322a" : "#fbf5ea"), p: 0.6 }, { seg: 48, kat: 14 });
    k.torna(M, [[0.2, 2.86], [0.2, 3.2]], { r: "#ffe2a0", e: yanik ? 6 : 0.3, p: 0.2 }, { kat: 2 });
    k.halka(M.t(0, 3.02, 0), 0.42, 0.014, { r: "#3a3f4a", p: 0.5 });
    k.torna(M, [[0.34, 3.18], [0.3, 3.24], [0.12, 3.44], [0.0, 3.56]], { r: "#c62a24", p: 0.4 });
    k.kutu(M.t(0, 0.35, 0.53).rx(-0.09), 0.24, 0.48, 0.06, { r: "#5a3a28", p: 0.7, d: 2 });
    if (!yanik) return;
    const g = S.grup(M.nokta(0, 3.02, 0), (t) => T().ry(t * 0.45 + 0.5));
    iki((y) => huzme(S, M.t(0, 3.02, 0).rz((PI / 2) * y).t(0, -7, 0), 0.12, 0.95, 7, "#ffe2a0", 0.5, g));
    S.lamba(M.nokta(0, 3.0, 0.6), isik("#ffd98a", 5), 9);
  }

  function balon(S, M) {
    const { k } = S;
    const g = S.grup([0, 0, 0], (t) => T(0.1 * sin(t * 0.5), 0.14 * sin(t * 0.8), 0));
    const RENK = ["#e8432e", "#fff1d6", "#f2a02e", "#fff1d6"];
    k.torna(M.t(0, 0.75, 0), [[0.16, 0.0], [0.34, 0.28], [0.72, 0.8], [0.86, 1.25], [0.72, 1.68], [0.36, 1.95], [0.0, 2.02]], { r: (x, y, z, u) => (y > 1.12 && y < 1.3 ? (floor(u * 32) % 2 ? "#2458a8" : "#fff1d6") : RENK[floor(u * 16) % 4]), p: 0.75, d: 8, s: 1, g, e: 0.12 }, { seg: 128, kat: 9 });
    k.kutu(M.t(0, 0.26, 0), 0.34, 0.26, 0.34, { r: "#a5713e", p: 0.9, d: 8, s: 3, g }, 0.04);
    iki((x) => iki((z) => k.boru(M, [[0.15 * x, 0.36, 0.15 * z], [0.13 * x, 0.8, 0.13 * z]], 0.008, { r: "#4a3626", p: 0.8, g }, { seg: 6, kat: 2 })));
    k.kure(M.t(0, 0.68, 0).s(0.05, 0.1, 0.05), { r: "#ffb04a", e: 6, g }, { seg: 14 });
    kedi(S, M.t(0, 0.24, 0.02).s(0.32), { g });
    S.lamba(M.nokta(0, 0.8, 0.5), isik("#ff9a3c", 1.4), 3, true);
  }

  function kampAtesi(S, M) {
    const { k } = S;
    const dal = { r: "#6b4a32", p: 0.9, d: 3 };
    const mavi = { r: "#2f5fa0", p: 0.25 };
    for (let i = 0; i < 9; i++) k.kure(M.ry((i / 9) * TAU).t(0.46, 0.05, 0).s(0.13, 0.09, 0.11), { r: "#8a8680", p: 0.95, d: 9, s: 1.5 }, { seg: 16, kabart: yumru(i) });
    for (let i = 0; i < 5; i++) k.boru(M.ry(i * 1.26), [[0.34, 0.06, 0], [0.02, 0.36, 0.04]], 0.05, { r: "#5a3a28", p: 0.95, d: 3, s: 2 }, { seg: 12, kat: 3 });
    const g = S.grup(M.nokta(0, 0.1, 0), (t) => T().s(1 + 0.07 * sin(t * 11), 1 + 0.14 * sin(t * 8.3) + 0.07 * sin(t * 17), 1));
    [["#ff5a14", 0.21, 0.72, 2.4, -0.1], ["#ff9a2a", 0.15, 0.54, 4, 0.04], ["#ffe08a", 0.09, 0.34, 6, 0.14]].forEach(([r, q, y, e, z]) => k.torna(M.t(0, 0.08, z), [[0.02, 0], [q, y * 0.22], [q * 0.72, y * 0.55], [q * 0.25, y * 0.85], [0.0, y]], { r, e, g }, { seg: 20 }));
    // Üstünde asılı çaydanlık
    iki((y) => k.boru(M, [[0.62 * y, 0, 0], [0.6 * y, 1.3, 0]], 0.025, dal, { seg: 8, kat: 2 }));
    k.boru(M, [[-0.7, 1.27, 0], [0.7, 1.27, 0]], 0.022, dal, { seg: 8, kat: 2 });
    k.boru(M, [[0, 1.27, 0], [0, 1.1, 0]], 0.008, { r: "#2b2326", p: 0.5 }, { seg: 6, kat: 2 });
    const C = M.t(0, 0.8, 0);
    k.torna(C, [[0.0, 0.0], [0.17, 0.0], [0.2, 0.07], [0.17, 0.19], [0.08, 0.24], [0.0, 0.26]], mavi);
    k.boru(C, [[0.16, 0.08, 0], [0.28, 0.15, 0], [0.3, 0.23, 0]], (t) => 0.035 - 0.017 * t, mavi, { seg: 10 });
    k.boru(C, [[-0.15, 0.2, 0], [0, 0.34, 0], [0.15, 0.2, 0]], 0.012, { r: "#d8dce2", m: 1, p: 0.3 }, { seg: 8 });
    buhar(S, C.t(0.3, 0.22, 0), 0.3, 0.6);
    S.lamba(M.nokta(0, 0.6, 0.35), isik("#ff8a34", 6), 8, true);
  }

  function kardanAdam(S, M) {
    const { k, f } = S;
    const kar = { r: "#f7fbff", p: 0.75, d: 6, s: 0.8 };
    const atki = { r: "#c62a24", p: 0.95, d: 8, s: 2.5 };
    const komur = { r: "#1b1718", p: 0.55, d: 9, s: 4 };
    k.kure(M.t(0, 0.42, 0).s(0.56, 0.5, 0.54), kar, { seg: 56, kabart: (x, y, z) => 1 + 0.015 * sin(x * 7) * sin(z * 6 + y * 5) });
    k.kure(M.t(0, 1.08, 0).s(0.41, 0.38, 0.4), kar, { seg: 48 });
    const B = M.t(0, 1.61, 0.02);
    k.kure(B.s(0.295), kar, { seg: 48 });
    iki((y) => k.kure(B.t(0.1 * y, 0.07, 0.262).s(0.036), komur, { seg: 12 }));
    for (const y of [0.95, 1.1, 1.25]) k.kure(M.t(0, y, 0.39 - abs(y - 1.08) * 0.15).s(0.04), komur, { seg: 12 });
    k.torna(B.t(0, 0.0, 0.25).rx(PI / 2 + 0.1), [[0.05, 0.0], [0.042, 0.1], [0.024, 0.24], [0.002, 0.36]], { r: "#ee7a22", p: 0.6 }, { seg: 18 });
    // Kardan adamın da bıyığı var
    iki((y) => f.boru(B, [[0, -0.09, 0.285], [0.1 * y, -0.115, 0.265], [0.19 * y, -0.08, 0.215], [0.24 * y, -0.01, 0.18]], (t) => 0.042 * (1 - t) + 0.007, { r: "#4a3626", p: 0.9, k: 0.03 * buyukluk(M), s: 5 }));
    k.halka(M.t(0, 1.38, 0.0).s(1, 1.15, 1), 0.25, 0.08, atki);
    k.kutu(M.t(0.17, 1.12, 0.385).rx(-0.05).rz(0.08), 0.15, 0.48, 0.06, atki, 0.025);
    k.torna(B.t(0, 0.2, -0.02).rz(-0.1), [[0.36, 0.0], [0.35, 0.025], [0.225, 0.035], [0.215, 0.32], [0.2, 0.345], [0.0, 0.35]], { r: (x, y) => (y > 0.05 && y < 0.11 ? "#c62a24" : "#2b2326"), p: 0.7, d: 8, s: 3 }, { kat: 8 });
    iki((y) => {
      k.boru(M, [[0.36 * y, 1.18, 0], [0.66 * y, 1.3, 0.05], [0.88 * y, 1.55, 0.08]], (t) => 0.028 - 0.012 * t, { r: "#5a3a28", p: 0.95, d: 3, s: 3 }, { seg: 8 });
      k.boru(M, [[0.72 * y, 1.36, 0.06], [0.92 * y, 1.36, 0.1]], 0.012, { r: "#5a3a28", p: 0.95 }, { seg: 6, kat: 2 });
    });
  }

  function korkuluk(S, M) {
    const { k, f } = S;
    const b = buyukluk(M);
    const tahta = { r: "#7a5638", p: 0.95, d: 3, s: 2 };
    const ekose = { r: "#c8463a", p: 0.95, d: 15, s: 1.4 };
    const saman = { r: "#e3bd5e", p: 0.95, k: 0.16 * b, s: 1.6 };
    k.boru(M, [[0, -0.1, 0], [0, 1.6, 0]], 0.045, tahta, { seg: 10, kat: 3 });
    k.boru(M, [[-0.82, 1.24, 0], [0.82, 1.24, 0]], 0.035, tahta, { seg: 10, kat: 3 });
    k.torna(M, [[0.33, 0.58], [0.3, 0.8], [0.27, 1.1], [0.2, 1.33], [0.08, 1.38]], ekose);
    iki((y) => {
      k.boru(M, [[0.14 * y, 1.26, 0], [0.42 * y, 1.24, 0], [0.68 * y, 1.18, 0]], (t) => 0.115 - 0.01 * t, ekose);
      f.kure(M.t(0.74 * y, 1.18, 0).s(0.07, 0.09, 0.07), saman, { seg: 18 });
    });
    f.torna(M, [[0.3, 0.5], [0.3, 0.6]], saman, { kat: 3 });
    const B = M.t(0, 1.6, 0.02);
    k.kure(B.s(0.25, 0.27, 0.24), { r: "#d9b67c", p: 0.95, d: 8, s: 3 }, { seg: 36 });
    iki((y) => {
      k.kure(B.t(0.09 * y, 0.05, 0.215).s(0.035), { r: KOYU, p: 0.25 }, { seg: 12 });
      k.boru(B, [[0.0, -0.13, 0.225], [0.09 * y, -0.12, 0.215], [0.15 * y, -0.07, 0.19]], 0.011, { r: KOYU, p: 0.9 }, { seg: 6 });
      f.boru(B, [[0, -0.045, 0.245], [0.09 * y, -0.06, 0.24], [0.17 * y, -0.02, 0.19]], (t) => 0.026 * (1 - t) + 0.006, { r: "#8a5a26", p: 0.95, k: 0.045 * b, s: 2.5 });
    });
    k.torna(B.t(0, 0.14, 0).rz(0.1), [[0.52, -0.03], [0.44, 0.0], [0.26, 0.03], [0.2, 0.2], [0.09, 0.33], [0.0, 0.35]], { r: (x, y) => (y > 0.04 && y < 0.1 ? "#3a5f8a" : "#d9ab4e"), p: 0.95, d: 8, s: 2 }, { seg: 44 });
    // Koluna konmuş karga: korkuluk pek korkutmuyor
    const K = M.t(0.55, 1.33, 0).ry(-0.5);
    const kara = { r: "#20222c", p: 0.45 };
    k.kure(K.t(0, 0.1, 0).rz(0.35).s(0.15, 0.085, 0.085), kara, { seg: 22 });
    k.kure(K.t(0.11, 0.21, 0).s(0.062), kara, { seg: 18 });
    k.torna(K.t(0.15, 0.205, 0).rz(-PI / 2 - 0.1), [[0.025, 0.0], [0.002, 0.11]], { r: "#3a3a40", p: 0.4 }, { seg: 10 });
    iki((y) => k.kure(K.t(0.135, 0.23, 0.05 * y).s(0.013), { r: "#ffffff", p: 0.1 }, { seg: 8 }));
  }

  // ---------- Işıklı şeyler ----------

  function sokakLambasi(S, M, yanik = true) {
    const { k } = S;
    const demir = { r: "#2e3a3a", p: 0.45, m: 0.6 };
    k.torna(M, [[0.2, 0.0], [0.19, 0.1], [0.1, 0.2], [0.055, 0.4], [0.045, 1.6], [0.04, 2.7]], demir, { seg: 20 });
    k.boru(M, [[0, 2.6, 0], [-0.05, 2.9, 0.02], [-0.3, 3.02, 0.05], [-0.52, 2.9, 0.08]], 0.035, demir);
    const F = M.t(-0.54, 2.5, 0.08);
    k.torna(F, [[0.21, 0.28], [0.15, 0.36], [0.04, 0.42], [0.0, 0.44]], demir);
    k.torna(F, [[0.0, 0.0], [0.09, 0.02], [0.15, 0.14], [0.16, 0.28]], { r: "#ffd98a", e: yanik ? 5 : 0.1, p: 0.2 }, { seg: 24 });
    if (!yanik) return;
    huzme(S, M.t(-0.54, 0, 0.08), 0.15, 1.0, 2.6, "#ffcf7a", 0.22);
    S.lamba(M.nokta(-0.54, 2.3, 0.5), isik("#ffc873", 6), 7);
  }

  function lambaKedi(S, M) {
    sokakLambasi(S, M);
    kedi(S, M.t(-0.36, 3.02, 0.05).s(0.55), { renk: "#6d6a72", serit: "#46434b", korkmus: true });
  }

  function tasFener(S, M) {
    const { k } = S;
    const tas = { r: "#a7a69c", p: 0.95, d: 9, s: 0.9 };
    k.torna(M, [[0.46, 0.0], [0.42, 0.14], [0.2, 0.22], [0.16, 0.6], [0.2, 0.84], [0.4, 0.92], [0.4, 1.02], [0.0, 1.03]], tas, { seg: 32 });
    iki((x) => iki((z) => k.kutu(M.t(0.23 * x, 1.2, 0.23 * z), 0.12, 0.4, 0.12, tas, 0.03)));
    k.kutu(M.t(0, 1.2, 0), 0.4, 0.34, 0.4, { r: "#ffb85a", e: 3.2 }, 0.04);
    k.yuzey(
      40,
      8,
      (u, v) => {
        const q = 0.68 * Math.max(0.002, v) * (1 + 0.09 * cos(u * TAU * 4));
        return [q * cos(u * TAU), 1.86 - 0.42 * v ** 0.6 + 0.12 * v ** 6, q * sin(u * TAU)];
      },
      tas,
      M,
    );
    k.kure(M.t(0, 1.92, 0).s(0.1, 0.13, 0.1), tas, { seg: 18 });
    S.lamba(M.nokta(0, 1.2, 0.6), isik("#ffab4a", 3.4), 6, true);
  }

  function kagitFenerler(S, M) {
    const { k } = S;
    iki((y) => k.boru(M, [[1.05 * y, -0.1, -0.1], [1.0 * y, 2.5, -0.1]], 0.06, { r: "#8aa84a", p: 0.6, d: 2, s: 0.7 }, { seg: 12, kat: 3 }));
    k.boru(M, [[-1.0, 2.45, -0.1], [0, 2.2, -0.1], [1.0, 2.45, -0.1]], 0.012, { r: "#3a2a20", p: 0.9 }, { seg: 6 });
    [["#ff5a34", -0.62, 1.72, 1], ["#ffb03c", 0.0, 1.45, 1.25], ["#ff6f8a", 0.62, 1.72, 1]].forEach(([r, x, y, b], i) => {
      const g = S.grup(M.nokta(x, 2.3, -0.1), (t) => T().rz(0.1 * sin(t * 1.2 + i * 1.9)));
      const F = M.t(x, y, -0.1).s(b);
      k.boru(F, [[0, 0.24, 0], [0, 0.55, 0]], 0.007, { r: "#3a2a20", g }, { seg: 6, kat: 2 });
      k.yuzey(
        40,
        40,
        (u, v) => {
          const q = 0.27 * sin(PI * (0.12 + 0.76 * v)) * (1 + 0.035 * sin(v * 70));
          return [q * cos(u * TAU), 0.24 * cos(PI * v), q * sin(u * TAU)];
        },
        { r, e: 1.5, p: 0.8, g },
        F,
      );
      for (const t of [0.24, -0.24]) k.torna(F.t(0, t - 0.02, 0), [[0.11, 0], [0.11, 0.04]], { r: "#2b2326", g }, { seg: 18, kat: 2 });
      k.boru(F, [[0, -0.24, 0], [0, -0.48, 0]], (t) => 0.016 + 0.016 * t, { r: "#ffcf5a", p: 0.8, g }, { seg: 8, kat: 3 });
    });
    S.lamba(M.nokta(0, 1.5, 0.7), isik("#ff9a4a", 3.6), 6);
  }

  function nazarBoncugu(S, M, r, g) {
    [["#1a3fae", 1, 0.3, 0], ["#ffffff", 0.66, 0.12, 0.215], ["#5fc0ee", 0.44, 0.09, 0.27], ["#10131f", 0.22, 0.06, 0.32]].forEach(([renk, q, d, z]) => S.k.kure(M.t(0, 0, z * r).s(q * r, q * r, d * r), { r: renk, p: 0.06, g }));
  }
  function nazarAgaci(S, M) {
    const { k } = S;
    const kabuk = { r: "#8a6a4c", p: 0.95, d: 3, s: 1 };
    k.boru(M, [[0.1, -0.1, -0.1], [0.0, 0.8, -0.1], [0.12, 1.5, -0.1], [0.05, 2.1, -0.1]], (t) => 0.17 - 0.09 * t, kabuk, { seg: 20 });
    const DAL = [[[0.05, 1.2], [-0.5, 1.65], [-1.0, 1.75]], [[0.1, 1.4], [0.6, 1.8], [1.05, 1.8]], [[0.05, 1.9], [-0.35, 2.3], [-0.7, 2.45]], [[0.05, 1.95], [0.4, 2.35], [0.75, 2.5]]];
    DAL.forEach((d) => k.boru(M, d.map(([x, y]) => [x, y, 0]), (t) => 0.07 - 0.05 * t, kabuk, { seg: 10 }));
    const g = [0, 1].map((i) => S.grup(M.nokta(0, 2, 0), (t) => T().rz(0.035 * sin(t * 1.5 + i * 2))));
    [[-0.95, 1.74, 0.55, 0.19], [-0.5, 1.64, 0.4, 0.25], [0.55, 1.76, 0.5, 0.22], [1.0, 1.8, 0.35, 0.18], [-0.65, 2.44, 0.3, 0.16], [0.7, 2.47, 0.3, 0.17]].forEach(([x, y, ip, r], i) => {
      k.boru(M, [[x, y, 0.02], [x, y - ip, 0.06]], 0.008, { r: "#e8e2d4", g: g[i % 2] }, { seg: 6, kat: 2 });
      nazarBoncugu(S, M.t(x, y - ip - r, 0.06), r, g[i % 2]);
    });
  }

  function mantarEv(S, M) {
    const { k } = S;
    k.torna(M, [[0.52, -0.05], [0.5, 0.2], [0.4, 0.7], [0.42, 1.1]], { r: "#f3e6cc", p: 0.8 });
    k.torna(M, [[0.3, 0.95], [0.75, 0.88], [1.0, 1.0], [0.95, 1.25], [0.62, 1.68], [0.25, 1.88], [0.0, 1.92]], { r: "#d42f26", p: 0.3 }, { seg: 64 });
    [[0.2, 1.75, 0.45, 0.13], [-0.45, 1.6, 0.42, 0.15], [0.6, 1.4, 0.55, 0.14], [0.05, 1.3, 0.93, 0.15], [-0.75, 1.2, 0.55, 0.12], [-0.4, 1.15, 0.87, 0.09]].forEach(([x, y, z, r]) => k.kure(M.t(x, y, z).s(r, r, r * 0.6), { r: "#fff8ec", p: 0.7 }, { seg: 20 }));
    k.kutu(M.t(-0.08, 0.34, 0.45).rx(-0.1), 0.32, 0.62, 0.08, { r: "#7a4a2a", p: 0.7, d: 2, s: 1.5 }, 0.035);
    k.kure(M.t(0.03, 0.33, 0.51).s(0.025), { r: "#e8c56a", m: 1, p: 0.2 }, { seg: 10 });
    k.kure(M.t(0.25, 0.62, 0.37).ry(0.55).s(0.12, 0.12, 0.05), { r: "#ffc85a", e: 3.5 }, { seg: 22 });
    k.halka(M.t(0.25, 0.62, 0.385).ry(0.55).rx(PI / 2), 0.125, 0.022, { r: "#7a4a2a", p: 0.7 });
    k.boru(M, [[0.5, 1.5, -0.1], [0.52, 2.05, -0.1]], 0.09, { r: "#9a5a44", p: 0.9, d: 1, s: 1.5 }, { seg: 14, kat: 3 });
    buhar(S, M.t(0.52, 2.05, -0.1), 0.4, 0.7);
    S.lamba(M.nokta(0.3, 0.65, 0.9), isik("#ffb84a", 2.4), 4.5);
  }

  function ufo(S, M) {
    const { k, c } = S;
    const g = S.grup([0, 0, 0], (t) => T(0.05 * sin(t * 0.7), 0.05 * sin(t * 1.1), 0));
    const U = M.t(0, 2.0, 0);
    k.torna(U, [[0.0, -0.16], [0.35, -0.15], [0.85, -0.02], [1.0, 0.06], [0.85, 0.14], [0.45, 0.26], [0.0, 0.28]], { r: "#c3ccd8", m: 1, p: 0.24, d: 10, s: 1, g }, { seg: 72 });
    c.kure(U.t(0, 0.22, 0).s(0.44, 0.4, 0.44), { r: "#a8f0d8", p: 0.05, m: 0.1, g }, { alt: 0.52 });
    for (let i = 0; i < 12; i++) k.kure(U.ry((i / 12) * TAU).t(0.93, 0.0, 0).s(0.055), { r: ["#ffd23f", "#ff5a7a", "#5af0c0"][i % 3], e: 4, g }, { seg: 12 });
    // İçindeki uzaylı: o da bıyıklı
    k.kure(U.t(0, 0.36, 0).s(0.17, 0.2, 0.16), { r: "#8fdc6a", p: 0.5, g }, { seg: 26 });
    iki((y) => {
      k.kure(U.t(0.07 * y, 0.4, 0.13).rz(-0.4 * y).s(0.05, 0.068, 0.035), { r: "#120d16", p: 0.05, g }, { seg: 16 });
      S.f.boru(U, [[0, 0.3, 0.165], [0.07 * y, 0.295, 0.155], [0.14 * y, 0.33, 0.12]], (t) => 0.02 * (1 - t) + 0.005, { r: "#2f5a24", k: 0.025 * buyukluk(M), s: 4, g });
    });
    huzme(S, M, 0.3, 0.85, 1.9, "#8affd0", 0.55);
    // Işık huzmesinde yukarı çekilen şaşkın kedi
    const kg = S.grup(M.nokta(0, 1.0, 0), (t) => T(0, 0.16 * sin(t * 0.9), 0).ry(0.5 * sin(t * 0.6)).rz(0.16 * sin(t * 0.8)));
    kedi(S, M.t(0, 0.62, 0).s(0.72), { korkmus: true, g: kg });
    S.lamba(M.nokta(0, 1.55, 0.3), isik("#7affc8", 3), 5);
  }

  /** Oyunun adını aldığı şey: kapağında köz görünen döküm soba. */
  function soba(S, M) {
    const { k } = S;
    const demir = { r: "#3a3436", p: 0.42, m: 0.75, d: 10, s: 1 };
    const emaye = { r: "#c83a2a", p: 0.22 };
    iki((x) => iki((z) => k.boru(M, [[0.32 * x, 0.2, 0.24 * z], [0.4 * x, 0.0, 0.3 * z]], 0.035, demir, { seg: 10, kat: 2 })));
    k.kutu(M.t(0, 0.68, 0), 0.95, 0.98, 0.72, demir, 0.08);
    k.kutu(M.t(0, 1.2, 0), 1.06, 0.07, 0.82, demir, 0.03);
    k.kutu(M.t(0, 0.68, 0.37), 0.66, 0.56, 0.05, { ...demir, r: "#4a4245" }, 0.03);
    k.kutu(M.t(0, 0.7, 0.39), 0.48, 0.34, 0.03, { r: "#ff5a1a", e: 2.6, d: 9, s: 2 }, 0.01);
    for (let i = -2; i <= 2; i++) k.boru(M, [[i * 0.09, 0.52, 0.415], [i * 0.09, 0.88, 0.415]], 0.014, demir, { seg: 8, kat: 2 });
    k.boru(M, [[0, 1.2, -0.1], [0, 2.6, -0.1], [0, 4.2, -0.1], [0, 7, -0.1]], 0.13, demir, { seg: 20, kat: 3 });
    k.halka(M.t(0, 2.2, -0.1), 0.135, 0.02, demir);
    // Üstünde demlenen çaydanlık
    const C = M.t(0.26, 1.24, 0.12);
    k.torna(C, [[0.0, 0.0], [0.17, 0.0], [0.2, 0.07], [0.16, 0.2], [0.0, 0.25]], emaye);
    k.kure(C.t(0, 0.27, 0).s(0.03), { r: KOYU, p: 0.3 }, { seg: 10 });
    k.boru(C, [[0.16, 0.08, 0], [0.27, 0.15, 0], [0.29, 0.23, 0]], (t) => 0.034 - 0.016 * t, emaye, { seg: 10 });
    k.boru(C, [[-0.14, 0.18, 0], [0, 0.36, 0], [0.14, 0.18, 0]], 0.013, { r: KOYU, p: 0.4 }, { seg: 8 });
    buhar(S, C.t(0.29, 0.22, 0), 0.3, 0.7);
    S.lamba(M.nokta(0, 0.7, 0.9), isik("#ff6a24", 4.5), 6, true);
  }

  // ---------- Arkada dolaşanlar: kızakçı, panda, ağ atan kahraman ----------

  /** Kırmızı kızakta oturan amca. Yüzü ve kızağın burnu +z yönüne bakar. */
  function kizakci(S, M) {
    const { k } = S;
    const kirmizi = { r: "#d81f26", p: 0.25 };
    const demir = { r: "#d9dee6", m: 1, p: 0.25 };
    k.kure(M.t(0, 0.015, 0).s(0.62, 0.012, 1.05), { r: "#8fa6cc", p: 1 }, { seg: 28 }); // yere düşen gölge
    iki((y) => {
      k.boru(M, [[0.34 * y, 0.05, -0.85], [0.34 * y, 0.05, 0.2], [0.34 * y, 0.08, 0.75], [0.33 * y, 0.3, 1.02], [0.3 * y, 0.46, 0.9]], 0.035, demir, { seg: 10 });
      for (const z of [-0.6, 0, 0.5]) k.boru(M, [[0.33 * y, 0.05, z], [0.28 * y, 0.28, z]], 0.025, demir, { seg: 8, kat: 2 });
    });
    for (const x of [-0.24, -0.08, 0.08, 0.24]) k.kutu(M.t(x, 0.3, -0.05), 0.14, 0.05, 1.7, kirmizi, 0.02);
    k.yuzey(10, 12, (u, v) => [(u - 0.5) * 0.62, 0.3 + 0.42 * v * v, 0.78 + 0.22 * sin(v * 2)], kirmizi, M, { cevrim: false });
    const pantolon = { r: "#2f3a56", p: 0.9, d: 8, s: 2 };
    iki((y) => {
      k.boru(M, [[0.14 * y, 0.46, -0.3], [0.19 * y, 0.6, 0.12], [0.17 * y, 0.42, 0.5]], (t) => 0.14 - 0.03 * t, pantolon);
      k.kure(M.t(0.17 * y, 0.45, 0.6).s(0.1, 0.16, 0.09), { r: "#2b1d17", p: 0.4 }, { seg: 20 });
    });
    k.kure(M.t(0, 0.82, -0.36).s(0.38, 0.44, 0.34), { r: "#2f7a52", p: 0.9, d: 8, s: 1.5 }, { seg: 50 });
    const kolu = { r: "#2f7a52", p: 0.9, d: 8, s: 2 };
    const eldiven = { r: "#f2b233", p: 0.9, d: 8, s: 3 };
    // Bir eliyle ipi tutar, öbürünü sevinçle havaya kaldırır
    k.boru(M, [[-0.3, 1.06, -0.34], [-0.42, 0.84, -0.05], [-0.24, 0.8, 0.28]], 0.09, kolu);
    k.kure(M.t(-0.22, 0.8, 0.32).s(0.09), eldiven, { seg: 16 });
    k.boru(M, [[-0.22, 0.8, 0.32], [-0.12, 0.62, 0.7], [0, 0.72, 1.0]], 0.012, { r: "#f3e8d6" }, { seg: 6 });
    k.boru(M, [[0.3, 1.06, -0.34], [0.54, 1.24, -0.3], [0.6, 1.56, -0.28]], 0.09, kolu);
    k.kure(M.t(0.61, 1.64, -0.28).s(0.095, 0.11, 0.09), eldiven, { seg: 16 });
    amcaBasi(S, M.t(0, -0.12, -0.36), { sapka: "bere", atki: "#f2b233" });
    // Atkının ucu arkaya uçar
    k.yuzey(6, 16, (u, v) => [-0.1 + (u - 0.5) * 0.15 + 0.05 * sin(v * 6), 1.18 + 0.1 * sin(v * 7), -0.5 - 0.75 * v], { r: "#f2b233", p: 0.95, d: 8, s: 3 }, M, { cevrim: false });
  }

  /** Solundaki bambuya sarılmış panda. Bambu (-0.36, y, -0.02) çizgisindedir. kol: sallanan kolun grubu. */
  function panda(S, M, kolGrubu) {
    const { k, f } = S;
    const b = buyukluk(M);
    const beyaz = { r: "#fbf7ef", p: 0.9, s: 5, k: 0.05 * b };
    const siyah = { r: "#262226", p: 0.9, s: 5, k: 0.045 * b };
    f.kure(M.t(0, 0.52, 0).s(0.36, 0.42, 0.32), { ...beyaz, r: (x, y) => (y > 0.38 ? "#262226" : "#fbf7ef") }, { seg: 46 });
    f.kure(M.t(0.02, 1.16, 0.06).s(0.36, 0.31, 0.3), beyaz, { seg: 50 });
    iki((y) => {
      f.kure(M.t(0.02 + 0.27 * y, 1.42, 0.0).s(0.115, 0.115, 0.07), siyah, { seg: 20 });
      f.kure(M.t(0.02 + 0.14 * y, 1.17, 0.3).rz(-0.5 * y).s(0.075, 0.1, 0.05), { ...siyah, k: 0.012 * b }, { seg: 20 });
      k.kure(M.t(0.02 + 0.13 * y, 1.185, 0.345).s(0.036), { r: "#ffffff", p: 0.1 }, { seg: 14 });
      k.kure(M.t(0.02 + 0.127 * y, 1.185, 0.366).s(0.022), { r: "#120d0c", p: 0.05 }, { seg: 12 });
    });
    f.kure(M.t(0.02, 1.05, 0.29).s(0.125, 0.09, 0.09), { ...beyaz, k: 0.015 * b }, { seg: 22 });
    k.kure(M.t(0.02, 1.09, 0.385).s(0.045, 0.032, 0.03), { r: "#1c1719", p: 0.25 }, { seg: 14 });
    k.boru(M, [[-0.04, 1.02, 0.372], [0.02, 0.995, 0.382], [0.08, 1.02, 0.372]], 0.01, { r: "#5a2a2c", p: 0.5 }, { seg: 6 });
    f.boru(M, [[-0.22, 0.86, 0.06], [-0.42, 0.95, 0.2], [-0.54, 0.95, 0.02]], 0.105, siyah);
    f.boru(M, [[-0.14, 0.25, 0.08], [-0.34, 0.22, 0.26], [-0.55, 0.2, 0.08]], 0.12, siyah);
    f.boru(M, [[0.16, 0.24, 0.1], [0.12, 0.08, 0.32], [-0.2, 0.06, 0.32]], 0.12, siyah);
    k.kure(M.t(-0.24, 0.06, 0.38).s(0.075, 0.075, 0.05), { r: "#e8a5a0", p: 0.8 }, { seg: 14 });
    const K = gruplu(S, kolGrubu);
    K.f.boru(M, [[0.24, 0.84, 0.05], [0.46, 0.96, 0.1], [0.56, 1.22, 0.14]], 0.1, siyah);
    K.f.kure(M.t(0.57, 1.3, 0.15).s(0.12), siyah, { seg: 20 });
    K.k.kure(M.t(0.57, 1.3, 0.25).s(0.06, 0.055, 0.03), { r: "#e8a5a0", p: 0.8 }, { seg: 12 });
  }

  /**
   * Oyunun kendi kahramanı: turkuaz tulumlu, turuncu atkılı, göğsünde köz alevi olan maskeli biri.
   * Tutunan eli (0, 0, 0) noktasındadır, gövdesi aşağı sarkar, +x yönüne uçar.
   */
  function kahraman(S, M) {
    const { k } = S;
    const tulum = { r: "#12858c", p: 0.45, d: 8, s: 3 };
    const koyu = { r: "#173a52", p: 0.5 };
    const turuncu = { r: "#ff8a1f", p: 0.4 };
    k.kure(M.s(0.075, 0.09, 0.075), turuncu, { seg: 16 });
    k.boru(M, [[0, 0, 0], [0.03, -0.28, 0.02], [0.02, -0.56, 0.08]], (t) => 0.055 + 0.025 * t, tulum);
    k.boru(M, [[0.02, -0.02, 0], [0.03, -0.17, 0.01]], 0.068, turuncu);
    // Gövde: omuzları geniş, beli ince
    k.torna(M.t(-0.02, -1.14, 0).rz(-0.1).s(1, 1, 0.72), [[0.02, -0.04], [0.15, 0.0], [0.15, 0.14], [0.2, 0.36], [0.23, 0.5], [0.13, 0.62], [0.02, 0.66]], tulum, { seg: 36 });
    k.halka(M.t(-0.02, -1.1, 0).rz(-0.1).s(1, 1, 0.74), 0.155, 0.03, turuncu);
    iki((z) => {
      // Köz alevi iki yandan da görünür
      k.kure(M.t(0.04, -0.74, 0.155 * z).s(0.075, 0.1, 0.018), { r: "#ffb52e", e: 1.6 }, { seg: 14 });
      k.torna(M.t(0.05, -0.7, 0.155 * z).rz(-0.15).s(1, 1, 0.3), [[0.06, 0], [0.035, 0.09], [0.0, 0.17]], { r: "#ff6a1f", e: 1.6 }, { seg: 12 });
    });
    // Baş: maske, tek parça parlak gözlük
    k.kure(M.t(0.09, -0.36, 0).s(0.17, 0.19, 0.165), tulum, { seg: 40 });
    k.kure(M.t(0.125, -0.345, 0).s(0.15, 0.062, 0.155), { r: "#ffe08a", p: 0.08, e: 0.9 }, { seg: 28 });
    k.halka(M.t(0.03, -0.53, 0).rz(-0.15), 0.105, 0.05, turuncu);
    k.yuzey(6, 22, (u, v) => [-0.06 - 0.85 * v, -0.52 + 0.12 * sin(v * 7) + (u - 0.5) * (0.17 - 0.06 * v), 0.05 * sin(v * 9)], { ...turuncu, d: 8, s: 3 }, M, { cevrim: false });
    // Boştaki kol ileri uzanır
    k.boru(M, [[-0.02, -0.62, 0.14], [0.2, -0.72, 0.24], [0.44, -0.6, 0.22]], (t) => 0.075 - 0.02 * t, tulum);
    k.kure(M.t(0.48, -0.58, 0.22).s(0.07), turuncu, { seg: 14 });
    // Bir diz karında, öbür bacak geride
    k.boru(M, [[0.0, -1.16, 0.08], [0.28, -1.2, 0.1], [0.24, -1.48, 0.1]], (t) => 0.1 - 0.03 * t, koyu);
    k.boru(M, [[-0.03, -1.16, -0.08], [-0.22, -1.46, -0.09], [-0.56, -1.62, -0.09]], (t) => 0.1 - 0.03 * t, koyu);
    for (const [x, y, z, a] of [[0.27, -1.55, 0.1, 0], [-0.64, -1.62, -0.09, -1.3]]) k.kure(M.t(x, y, z).rz(a).s(0.12, 0.065, 0.07), turuncu, { seg: 16 });
  }

  return { gruplu, kizakci, panda, kahraman, amca, kedi, agacKedi, agac, camAgaci, cay, semaver, kahve, simit, simitArabasi, karpuz, semsiye, marti, denizFeneri, balon, kampAtesi, kardanAdam, korkuluk, sokakLambasi, lambaKedi, tasFener, kagitFenerler, nazarAgaci, mantarEv, ufo, soba, yumru };
})();
