// 30 bölümün 3D manzarası: 10 yer x 3 vakit. Yer adları arkaplan.js'teki YERLER ile aynıdır.
// Kamera sabittir. Karakterler, topların arkasında kalmayacakları boş yere konur.
// © 2026 Mert Atan. Kullanım koşulları LICENSE dosyasında.
const Sahneler3D = (() => {
  const { T, isik, birimle, ag } = Motor3D;
  const { sin, cos, abs, hypot, max, min, floor, PI } = Math;
  const GOZ_Y = 1.6;
  const ODAK = 1.374; // ekran yüksekliği cinsinden
  const UFUK = 0.64; // ufuk çizgisi, yukarıdan

  const h2 = (x, y) => {
    const s = sin(x * 127.1 + y * 311.7) * 43758.5453;
    return s - floor(s);
  };
  function gurultu(x, y) {
    const [i, j] = [floor(x), floor(y)];
    const [f, g] = [x - i, y - j].map((t) => t * t * (3 - 2 * t));
    const a = h2(i, j) * (1 - f) + h2(i + 1, j) * f;
    return a * (1 - g) + (h2(i, j + 1) * (1 - f) + h2(i + 1, j + 1) * f) * g;
  }
  const kademe = (a, b, x) => {
    const t = max(0, min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const karis = (a, b, t) => {
    const [p, q] = [a, b].map(Motor3D.rgb);
    return p.map((x, i) => x + (q[i] - x) * max(0, min(1, t)));
  };

  /** Hangi bölümde kim var: [ana karakter, boyu, ayarları] ve bilgisayarda solda duran ikincisi. */
  const KADRO = {
    ev: [
      [["cay", 1.15], ["soba", 1.75]],
      [["amca", 2.05, { kol: "cay" }], ["soba", 1.75]],
      [["semaver", 1.7], ["soba", 1.75]],
    ],
    orman: [
      [["agacKedi", 3.9, {}], ["mantarEv", 2.1]],
      [["kampAtesi", 1.4], ["amca", 2.05, { sapka: "bere", kol: "cay", yelek: "#8a4a2a" }]],
      [["mantarEv", 2.1], ["agacKedi", 3.9, { yaprak: "gece", kediRenk: { renk: "#5d5a62", serit: "#3b3840" } }]],
    ],
    sahil: [
      [["semsiye", 2.35], ["marti", 1.7]],
      [["marti", 1.7], ["amca", 2.05, { sapka: "hasir", yelek: "#2f86c9", kol: "simit" }]],
      [["denizFeneri", 3.6], ["kampAtesi", 1.4]],
    ],
    savan: [
      [["amca", 2.05, { sapka: "hasir", yelek: "#8a7a4a", gomlek: "#e8d9a8" }], ["balon", 2.8]],
      [["balon", 2.8], ["kampAtesi", 1.4]],
      [["kampAtesi", 1.4], ["amca", 2.05, { sapka: "hasir", kol: "cay", yelek: "#8a7a4a" }]],
    ],
    kar: [
      [["kardanAdam", 2.0], ["amca", 2.05, { sapka: "bere", atki: "#2f86c9", yelek: "#33557a" }]],
      [["amca", 2.05, { sapka: "bere", atki: "#e8b23a", yelek: "#7a2f34", kol: "cay" }], ["kardanAdam", 2.0]],
      [["kardanAdam", 2.0], ["sokakLambasi", 3.05]],
    ],
    ciftlik: [
      [["karpuz", 1.05], ["korkuluk", 2.15]],
      [["korkuluk", 2.15], ["karpuz", 1.05]],
      [["agacKedi", 3.9, { yaprak: "gece" }], ["karpuz", 1.05]],
    ],
    sehir: [
      [["simitArabasi", 2.0], ["amca", 2.05, { kol: "simit", onluk: "#fbf5ea", yelek: "#a33a2a" }]],
      [["amca", 2.05, { yelek: "#4a5a3a" }], ["simitArabasi", 2.0]],
      [["lambaKedi", 3.6], ["simitArabasi", 2.0], ["kedi", 1.0, { renk: "#6d6a72", serit: "#46434b" }]],
    ],
    bambu: [
      [["cay", 1.15], ["tasFener", 2.05]],
      [["tasFener", 2.05], ["kagitFenerler", 2.5]],
      [["kagitFenerler", 2.5], ["semaver", 1.7]],
    ],
    bahce: [
      [["nazarAgaci", 2.6], ["amca", 2.05, { sapka: "hasir", kol: "cay", yelek: "#7a4a8a" }]],
      [["semaver", 1.7], ["agacKedi", 3.9, { yaprak: "bahar" }]],
      [["kahve", 0.95], ["nazarAgaci", 2.6]],
    ],
    uzay: [
      [["amca", 2.05, { sapka: "migfer", yelek: "#dfe6ee", gomlek: "#f2a02e", pantolon: "#dfe6ee" }], ["ufo", 2.75]],
      [["ufo", 2.75], ["amca", 2.05, { sapka: "migfer", yelek: "#dfe6ee", gomlek: "#2f86c9", pantolon: "#dfe6ee" }]],
      [["cay", 1.15], ["ufo", 2.75]],
    ],
  };

  // ---------- Vaktin ışığı ----------

  function vakitIsigi(vakit, k) {
    const yon = (px, py) => birimle([((px - 0.5) * k.en) / (ODAK * k.boy), (UFUK - py) / ODAK, -1]);
    if (vakit === "batim")
      return { ust: isik("#4a3a86"), ufuk: isik("#ff9a5a", 1.05), alt: isik("#5a3a3a"), gunes: yon(k.portre ? 0.16 : 0.2, 0.46), gunesRenk: [5.2, 2.5, 1.0], dolgu: [0.62, 0.42, 0.4], gok: [0.5, 0, 1.6, 0], sis: [0.017, 0.22, 42, 0.95], sisRenk: isik("#c9705e", 0.75), poz: 1.0, ortam: 1.15 };
    if (vakit === "gece")
      return { ust: isik("#0c1640"), ufuk: isik("#3a5596", 0.8), alt: isik("#141a30"), gunes: yon(k.portre ? 0.86 : 0.8, 0.27), gunesRenk: [0.85, 1.1, 1.75], dolgu: [0.2, 0.25, 0.42], gok: [0.35, 1.3, 7, 0], sis: [0.015, 0.2, 42, 0.8], sisRenk: isik("#33487e", 0.42), poz: 1.35, ortam: 1.25 };
    return { ust: isik("#2f7fd0"), ufuk: isik("#cfe8f5", 0.95), alt: isik("#6a7a4a"), gunes: birimle([-0.62, 0.72, 0.42]), gunesRenk: [3.3, 3.0, 2.5], dolgu: [0.22, 0.24, 0.28], gok: [0.02, 0, 0, 0], sis: [0.003, 0.1, 42, 0.45], sisRenk: isik("#b4d6f0", 0.75), poz: 1.12, ortam: 1 };
  }

  // ---------- Yerler. Her biri zemini ve arkayı kurar, ışığı kendine göre değiştirebilir ----------

  /** Çim: uzaktaki zemin düz, yakındaki tüylü ağla gerçek çimen. */
  function cimen(S, zemin, renk, boy = 0.17) {
    const r = (x, y, z) => karis(renk[0], renk[1], gurultu(x * 0.9, z * 0.9) * 0.7 + gurultu(x * 4, z * 4) * 0.45);
    S.k.arazi(-S.genis, S.genis, -4.5, -120, zemin, { r, p: 0.95, d: 4, s: 0.5 });
    const x1 = S.yari(20) + 1;
    S.f.arazi(-x1, x1, -4.8, -20, (x, z) => zemin(x, z) + 0.004, { r, p: 0.95, s: 1.7, k: (x, y, z) => boy * (0.55 + 0.6 * gurultu(x * 1.3, z * 1.3)) * (1 - kademe(-14, -20, z)) }, 80, 60);
  }
  /** Ağaçları iki yana ve arkaya dizer, ortası oyun alanına kalır. */
  function diz(S, adet, zYakin, zUzak, ciz) {
    for (let i = 0; i < adet; i++) {
      const z = zYakin + (zUzak - zYakin) * ((i + S.rastgele() * 0.7) / adet);
      const x = (S.rastgele() * 2 - 1) * (S.yari(-z) + 2);
      ciz(x, z, S.rastgele(), i);
    }
  }
  const tepeler = (yuk, basla = 16, sik = 0.045) => (x, z) => kademe(-basla, -70, z) * yuk * (0.35 + gurultu(x * sik + 5, z * sik)) + 0.05 * gurultu(x * 0.7, z * 0.7) * kademe(-9, -14, z);
  function golet(S, x, z, rx, rz, su) {
    S.s.yuzey(48, 6, (u, v) => { const a = u * PI * 2; const q = max(0.02, v) * (1 + 0.14 * sin(a * 3 + 1) + 0.07 * sin(a * 5)); return [x + rx * q * cos(a), su.y, z + rz * q * sin(a)]; }, {}, null);
    S.su3 = su;
  }

  const YER = {
    ev(S) {
      const { k, vakit, isik: I } = S;
      const Z = -12.5;
      const px = S.portre ? 1.15 : S.yari(-Z) * 0.6;
      const pencereler = S.portre ? [px] : [-px * 1.1, px];
      const tugla = { r: "#b2523a", p: 0.92, d: 1, s: 0.3 };
      // Duvar pencerelerin çevresinden örülür, güneş gerçekten camdan girer
      const [en, alt, ust] = [1.0, 1.75, 4.6];
      const X = [-16, ...pencereler.flatMap((x) => [x - en, x + en]), 16];
      for (let i = 0; i < X.length; i += 2) k.kutu(T((X[i] + X[i + 1]) / 2, 4, Z - 0.2), X[i + 1] - X[i], 8, 0.4, tugla, 0.01);
      for (const x of pencereler) {
        k.kutu(T(x, alt / 2, Z - 0.2), en * 2, alt, 0.4, tugla, 0.01);
        k.kutu(T(x, (8 + ust) / 2, Z - 0.2), en * 2, 8 - ust, 0.4, tugla, 0.01);
        const cerceve = { r: "#f3e8d6", p: 0.5, d: 2, s: 0.6 };
        for (const y of [-1, 0, 1]) k.kutu(T(x + y * (en - 0.05), (alt + ust) / 2, Z), 0.1, ust - alt, 0.16, cerceve, 0.02);
        for (const y of [alt, (alt + ust) / 2 + 0.4, ust]) k.kutu(T(x, y, Z), en * 2 + 0.1, 0.1, 0.18, cerceve, 0.02);
        k.kutu(T(x, alt - 0.06, Z + 0.22), en * 2 + 0.5, 0.09, 0.5, cerceve, 0.03);
        // Perdeler ve saksı
        for (const y of [-1, 1]) k.yuzey(50, 8, (u, v) => [x + y * (en + 0.32 - (u - 0.1) * 0.62), ust + 0.2 - v * 3.1, Z + 0.22 + 0.06 * sin(u * 34)], { r: "#e9c48a", p: 0.95, d: 12, s: 0.35 }, null, { cevrim: false });
        k.boru(T(), [[x - en - 0.6, ust + 0.22, Z + 0.24], [x + en + 0.6, ust + 0.22, Z + 0.24]], 0.03, { r: "#6b4226", p: 0.4 }, { seg: 10, kat: 2 });
        k.torna(T(x + 0.5, alt - 0.01, Z + 0.25), [[0.11, 0], [0.16, 0.26], [0.18, 0.28], [0.0, 0.26]], { r: "#b85c34", p: 0.8 }, { seg: 20 });
        S.f.kure(T(x + 0.5, alt + 0.42, Z + 0.25).s(0.24, 0.2, 0.2), { r: "#5a9a3c", p: 0.9, k: 0.16, s: 0.9 }, { seg: 22, kabart: Modeller.yumru(2) });
      }
      k.yuzey(2, 2, (u, v) => [-16 + 32 * u, 0, -3 + (Z + 3) * v], { r: "#9a5e34", p: 0.3, d: 2, s: 0.32 }, null, { cevrim: false });
      k.kutu(T(0, 0.14, Z + 0.06), 32, 0.28, 0.12, { r: "#6b3d22", p: 0.5, d: 2, s: 0.5 }, 0.03);
      k.kutu(T(0, 0.015, -8.6), S.portre ? 4.6 : 9.5, 0.03, 3.4, { r: "#9c2a2a", p: 0.95, d: 12, s: 0.5 }, 0.01);
      // Yan duvarlar ve tavan ışığı içeride tutar
      for (const y of [-1, 1]) k.kutu(T(16 * y, 4, -6), 0.4, 8, 16, tugla, 0.01);
      k.kutu(T(0, 8.1, -7), 33, 0.2, 12, { r: "#d9b994", p: 0.9 }, 0.01);
      // Raf ve üstündekiler
      const rx = S.portre ? -1.7 : -S.yari(-Z) * 0.24;
      k.kutu(T(rx, 2.6, Z + 0.3), 2.2, 0.08, 0.5, { r: "#7a4a2a", p: 0.5, d: 2, s: 0.5 }, 0.02);
      [["#e8c56a", -0.7, 0.24], ["#3a7a8a", -0.2, 0.32], ["#c8462f", 0.3, 0.2], ["#f0e2c8", 0.75, 0.28]].forEach(([r, x, b]) => k.torna(T(rx + x, 2.64, Z + 0.3).s(b), [[0.4, 0], [0.62, 0.5], [0.4, 1.1], [0.28, 1.35], [0.36, 1.5], [0.0, 1.48]], { r, p: 0.18 }, { seg: 26 }));
      const gece = vakit === "gece";
      I.gunes = birimle(vakit === "batim" ? [0.34, 0.42, -1] : [0.3, 0.62, -1]);
      I.gunesRenk = gece ? [1.3, 1.7, 2.8] : vakit === "batim" ? [9, 4.4, 1.8] : [8, 7.2, 5.8];
      I.dolgu = gece ? [0.3, 0.22, 0.2] : [0.62, 0.52, 0.45];
      I.sis = [0.028, 0.02, 14, gece ? 0.75 : 0.5];
      I.sisRenk = isik(gece ? "#3a2f4a" : "#a06a48", 0.35);
      I.ortam = gece ? 1.5 : 1.9;
      I.gok[2] = 0;
      S.su3 = { y: 0 };
      S.lamba([S.portre ? -1.4 : 0, 5.2, -9], isik("#ffc98a", gece ? 9 : 3.5), 13);
    },

    orman(S) {
      const z0 = tepeler(9);
      cimen(S, z0, ["#4f8a34", "#7fae48"]);
      diz(S, 46, -15, -62, (x, z, q) => Modeller.camAgaci(S, T(x, z0(x, z), z).ry(q * 6).s(1.5 + q * 1.3), q > 0.5 ? ["#3f8a58", "#2a6a45"] : ["#4f9a50", "#2f7440"]));
      diz(S, 9, -13, -18, (x, z, q, i) => {
        if (abs(x) > (S.portre ? 1.8 : 3)) S.k.kure(T(x, z0(x, z) + 0.1, z).s(0.5 + q * 0.4, 0.35 + q * 0.2, 0.45), { r: "#7f857c", p: 0.95, d: 9, s: 0.5 }, { seg: 24, kabart: Modeller.yumru(i) });
      });
      cicekler(S, 26, z0, ["#ffffff", "#ffd23f", "#e8705a"]);
      S.isik.sis[0] *= 1.6;
    },

    sahil(S) {
      const z0 = (x, z) => -1.6 * kademe(-9.5, -17, z + 0.7 * sin(x * 0.35)) + 0.03 * gurultu(x, z);
      S.k.arazi(-S.genis, S.genis, -4.5, -24, z0, { r: (x, y, z) => (y < -0.1 ? "#c79a62" : "#efd096"), p: 0.95, d: 5, s: 0.35 }, 100, 80);
      S.s.yuzey(2, 2, (u, v) => [-260 + 520 * u, -0.13, -9 - 260 * v], {}, null, { cevrim: false });
      S.su3 = { y: -0.13, dalga: 0.17, siklik: 0.75, renk: S.vakit === "gece" ? isik("#0d2f4a") : S.vakit === "batim" ? isik("#1f5a72", 0.8) : isik("#1590ae", 0.9) };
      S.isik.alt = isik("#2a7a94", 0.6);
      // Yelkenli
      const Y = T(S.portre ? -1.6 : -S.yari(30) * 0.42, -0.15, -30).ry(0.35).s(1.5);
      S.k.kure(Y.t(0, 0.25, 0).s(1.7, 0.55, 0.55), { r: "#a8402a", p: 0.4, d: 2, s: 0.6 }, { ust: 0.5 });
      S.k.kutu(Y.t(0, 0.27, 0), 3.0, 0.06, 0.8, { r: "#d9a86a", p: 0.6, d: 2 }, 0.02);
      S.k.boru(Y, [[0.2, 0.2, 0], [0.2, 4.2, 0]], 0.05, { r: "#6b4226", p: 0.6 }, { seg: 8, kat: 2 });
      for (const [a, b, r] of [[0.3, 1.9, "#fff6ea"], [0.1, -1.4, "#f2b233"]]) S.k.yuzey(10, 10, (u, v) => [a + (b - a) * u * v, 4.1 - 3.4 * v, 0.35 * sin(PI * u) * v], { r, p: 0.9, d: 8, s: 0.6 }, Y, { cevrim: false });
      for (let i = 0; i < 7; i++) {
        const x = (i - 3) * S.yari(9) * 0.31 + S.rastgele() * 0.6;
        S.k.kure(T(x, 0.02, -7 - S.rastgele() * 3).ry(i).s(0.1, 0.05, 0.13), { r: ["#f4b9a0", "#fff1e2", "#c9a0b8"][i % 3], p: 0.35, d: 10, s: 3 }, { seg: 16 });
      }
      // Ufuktaki adalar
      for (const [x, b] of [[0.75, 7], [-0.8, 5], [0.45, 4]]) S.k.kure(T(x * S.yari(95), -1, -95).s(b * 2.4, b, b), { r: "#5a7a5a", p: 0.95, d: 9, s: 0.1 }, { seg: 24, kabart: Modeller.yumru(x) });
    },

    savan(S) {
      const z0 = tepeler(5, 24, 0.03);
      cimen(S, z0, ["#c08a3a", "#e0b45a"], 0.26);
      diz(S, 9, -17, -48, (x, z, q, i) => {
        const M = T(x, z0(x, z), z).s(1.7 + q);
        S.k.boru(M, [[0, -0.1, 0], [0.12, 0.8, 0], [-0.05, 1.5, 0]], (t) => 0.13 - 0.05 * t, { r: "#6b4530", p: 0.95, d: 3 }, { seg: 12, kat: 4 });
        for (const [a, b, r] of [[-0.55, 1.6, 0.75], [0.5, 1.72, 0.8], [0, 1.9, 0.7]]) S.k.kure(M.t(a, b, 0).s(r, r * 0.24, r * 0.8), { r: "#7f8f34", p: 0.9, d: 7, s: 1, w: 0.2 }, { seg: 26, kabart: Modeller.yumru(i + a) });
      });
      for (const [x, b] of [[-0.7, 6], [0.55, 9]]) S.k.torna(T(x * S.yari(80), 0, -80), [[b * 1.5, -1], [b * 1.05, b * 0.35], [b * 0.8, b * 0.72], [b * 0.7, b * 0.78], [0, b * 0.8]], { r: "#b8643a", p: 0.95, d: 9, s: 0.12 }, { seg: 30 });
      golet(S, S.portre ? 0.2 : 1.6, -12.5, S.portre ? 1.6 : 4.2, 1.5, { y: 0.09, dalga: 0.06, siklik: 1.2, renk: isik("#4a7a80", 0.6) });
      if (S.vakit === "gunduz") Object.assign(S.isik, { ust: isik("#4a94c8"), ufuk: isik("#ffe2a8"), alt: isik("#b8803a"), sisRenk: isik("#f2cf94", 0.7) });
    },

    kar(S) {
      const z0 = tepeler(6, 18);
      const yol = kizakYolu(S, z0);
      S.k.arazi(-S.genis, S.genis, -4.5, -120, z0, { r: "#f2f8ff", p: 0.75, d: 6, s: 0.4 });
      for (const [x, b, z] of [[-0.75, 26, -100], [0.1, 20, -110], [0.8, 30, -105], [-0.25, 15, -85], [0.5, 14, -82]])
        S.k.yuzey(60, 24, (u, v) => { const a = u * PI * 2; const q = max(0.003, v) * (1 + 0.16 * sin(a * 5 + x * 9) + 0.08 * sin(a * 11 + v * 6)); return [q * cos(a) * b * 1.1, b * (1 - v) ** 1.25 * (1 + 0.05 * sin(a * 7)), q * sin(a) * b * 0.8]; }, { r: (p, y, q, u, v) => (v < 0.42 + 0.12 * sin(u * 47) ? "#ffffff" : "#7f9ac0"), p: 0.9, d: 9, s: 0.08 }, T(x * S.yari(-z), -1, z));
      diz(S, 30, -16, -55, (x, z, q) => yol(x, z) > 2.6 && Modeller.camAgaci(S, T(x, z0(x, z), z).ry(q * 6).s(1.4 + q * 1.2), ["#3f7f86", "#2f666c"], true));
      golet(S, S.portre ? -0.1 : 0.6, -11.5, S.portre ? 2.1 : 5.4, 2.0, { y: 0.07, dalga: 0.012, siklik: 0.8, renk: isik("#9fcbe6", 0.55) });
      S.isik.alt = isik("#dce9f5", 0.7);
      if (S.vakit === "gece") S.isik.sis[0] *= 1.4;
      // Yağan kar
      for (let i = 0; i < 90; i++) {
        const z = -6 - S.rastgele() * 14;
        S.k.kure(T((S.rastgele() * 2 - 1) * S.yari(-z), S.rastgele() * 7, z).s(0.018 + S.rastgele() * 0.02), { r: "#ffffff", e: 0.35, w: 1 }, { seg: 6 });
      }
    },

    ciftlik(S) {
      const z0 = tepeler(7, 20);
      cimen(S, z0, ["#5f9a38", "#8fbe50"]);
      // Ekili tarla şeritleri
      for (let i = 0; i < 9; i++) S.k.boru(T(), [[-S.yari(26), 0.1, -19 - i * 1.3], [0, 0.16, -19.4 - i * 1.3], [S.yari(26), 0.1, -19 - i * 1.3]], 0.32, { r: i % 2 ? "#8a5a34" : "#c9a83e", p: 0.95, d: 4, s: 0.8 }, { seg: 10, kat: 12 });
      const A = T(S.portre ? -1.9 : -S.yari(24) * 0.36, 0, -25).ry(0.45).s(1.3);
      const kirmizi = { r: "#b8322a", p: 0.8, d: 2, s: 0.4 };
      S.k.kutu(A.t(0, 1.4, 0), 4, 2.8, 3.4, kirmizi, 0.03);
      S.k.yuzey(4, 2, (u, v) => [[-2, -1.35, 0, 1.35, 2][Math.round(u * 4)], [2.8, 3.9, 4.6, 3.9, 2.8][Math.round(u * 4)] * (1 - v) + 2.7 * v, 1.7], kirmizi, A, { cevrim: false, sabit: true, normal: () => [0, 0, 1] });
      for (const y of [-1, 1]) {
        S.k.kutu(A.t(1.72 * y, 3.38, 0).rz(-1.02 * y), 1.55, 0.12, 3.9, { r: "#5a5f6b", p: 0.7, d: 2, s: 0.5 }, 0.02);
        S.k.kutu(A.t(0.68 * y, 4.28, 0).rz(-0.48 * y), 1.6, 0.12, 3.9, { r: "#5a5f6b", p: 0.7, d: 2, s: 0.5 }, 0.02);
      }
      S.k.kutu(A.t(0, 1.05, 1.72), 1.7, 2.1, 0.08, { r: "#fff1e2", p: 0.7 }, 0.02);
      S.k.kutu(A.t(0, 1.0, 1.76), 1.45, 1.9, 0.08, { r: "#8a2621", p: 0.8, d: 2, s: 0.5 }, 0.02);
      S.k.kutu(A.t(0, 3.4, 1.74), 0.6, 0.6, 0.08, { r: "#ffd98a", p: 0.3, e: S.vakit === "gece" ? 3 : 0 }, 0.02);
      const beyaz = { r: "#fbf5ea", p: 0.8, d: 2, s: 0.7 };
      for (let x = -S.yari(17) - 1; x < S.yari(17) + 1; x += 1.25) S.k.kutu(T(x, 0.5, -17), 0.13, 1.05, 0.07, beyaz, 0.02);
      for (const y of [0.35, 0.75]) S.k.kutu(T(0, y, -16.95), S.yari(17) * 2 + 3, 0.1, 0.05, beyaz, 0.02);
      // Ahırın önünden el sallayan çiftçi
      const cx = S.portre ? -S.yari(18.6) * 0.42 : -S.yari(18.6) * 0.35;
      Modeller.amca(S, T(cx, z0(cx, -18.6), -18.6).ry(0.2).s(S.portre ? 1.35 : 1.5), { sapka: "hasir", yelek: "#3a6fb0", gomlek: "#f2dfb0", pantolon: "#3a5f9a" });
      diz(S, 9, -32, -60, (x, z, q, i) => Modeller.agac(S, T(x, z0(x, z), z).s(1.6 + q), S.vakit === "batim" ? "guz" : "yaz", i));
      cicekler(S, 20, z0, ["#ffffff", "#ffd23f"]);
    },

    sehir(S) {
      const gece = S.vakit === "gece";
      const e = gece ? 2.6 : S.vakit === "batim" ? 1.1 : 0;
      S.k.yuzey(2, 2, (u, v) => [-60 + 120 * u, 0, -4 - 60 * v], { r: "#4a4c56", p: gece ? 0.3 : 0.42, d: 9, s: 0.45 }, null, { cevrim: false });
      S.k.kutu(T(0, 0.02, -15.6), 90, 0.22, 2.4, { r: "#9a948c", p: 0.8, d: 9, s: 0.6 }, 0.04);
      const RENK = ["#d98a6a", "#e8c48a", "#8fa6b8", "#c26a5a", "#a8b08a", "#d9b0a0"];
      for (const [z, en, enAz, fark, koyu] of [[-19, 3.0, 3.6, 3.4, 0], [-31, 4.2, 8, 7, 0.35]]) {
        let i = floor(S.rastgele() * 6);
        for (let x = -S.yari(-z) - 4; x < S.yari(-z) + 4; x += en + 0.12) {
          const b = enAz + S.rastgele() * fark;
          const renk = karis(RENK[i++ % 6], "#5a6a8a", koyu);
          S.k.kutu(T(x + en / 2, b / 2, z), en, b, 3, { r: renk, p: 0.85, d: 13, s: 0.25, e }, 0.05);
          S.k.kutu(T(x + en / 2, b + 0.06, z), en + 0.24, 0.16, 3.24, { r: karis(renk, "#ffffff", 0.35), p: 0.8 }, 0.04);
          if (!koyu && i % 2) S.k.yuzey(20, 4, (u, v) => [x + 0.3 + (en - 0.6) * u, 1.5 - 0.3 * v, z + 1.5 + 0.8 * v], { r: (a, y, c, u) => (floor(u * 9.99) % 2 ? "#fff6ea" : RENK[i % 6]), p: 0.8 }, null, { cevrim: false });
        }
      }
      // Galata Kulesi
      const G = T(S.portre ? -2.2 : -S.yari(48) * 0.38, 0, -48).s(2.3);
      S.k.torna(G, [[1.35, 0], [1.3, 3.8], [1.28, 5.4], [1.5, 5.6], [1.5, 6.1], [1.2, 6.2], [1.2, 7.0]], { r: "#c9b394", p: 0.95, d: 1, s: 0.35 }, { seg: 40 });
      S.k.torna(G, [[1.45, 6.95], [0.9, 7.9], [0.35, 8.9], [0.0, 9.6]], { r: "#5a6472", p: 0.5 }, { seg: 40 });
      for (let i = 0; i < 9; i++) S.k.kutu(G.ry((i / 9) * PI * 2).t(0, 6.55, 1.2), 0.3, 0.55, 0.08, { r: "#ffd98a", e: max(0.2, e) }, 0.02);
      agliGecis(S);
      S.su3 = { y: 0 };
      S.isik.sis[0] *= 1.3;
      S.isik.alt = isik("#4a4c56", 0.7);
    },

    bambu(S) {
      const z0 = tepeler(6, 18);
      cimen(S, z0, ["#3f7a34", "#6aa644"], 0.13);
      diz(S, S.portre ? 60 : 110, -13, -40, (x, z, q, i) => {
        const r = 0.09 + q * 0.09;
        const renk = q > 0.5 ? "#7fbf4a" : "#5a9f50";
        const [ex, y0] = [sin(i * 3) * 0.5, z0(x, z)];
        S.k.yuzey(12, 30, (u, v) => { const y = 13 * (1 - v); const b = abs(((y * 0.9 + i) % 1) - 0.5) > 0.455 ? 1.22 : 1; return [r * b * cos(u * PI * 2) + ex * (y / 13) ** 2, y - 0.1, r * b * sin(u * PI * 2)]; }, { r: (a, y) => (abs(((y * 0.9 + 0.09 + i) % 1) - 0.5) > 0.44 ? "#d9e6a0" : renk), p: 0.35, w: 0.4 }, T(x, y0, z));
        for (let j = 0; j < 5; j++) {
          const M = T(x + ex * 0.2, y0 + 1.6 + j * 1.15 + q, z).ry(i + j * 2.4).rz(-0.35);
          S.k.yuzey(6, 5, (u, v) => [0.1 + 1.0 * v, -0.25 * v * v, (u - 0.5) * 0.24 * sin(PI * (0.08 + 0.92 * v))], { r: "#6fb54a", p: 0.6, w: 1 }, M, { cevrim: false });
        }
      });
      kayanPanda(S, z0);
      golet(S, S.portre ? -0.2 : 0.4, -11.2, S.portre ? 1.7 : 4.6, 1.5, { y: 0.09, dalga: 0.05, siklik: 1.1, renk: isik("#1f6a5a", 0.6) });
      for (let i = 0; i < 9; i++) S.k.kure(T((S.portre ? -0.2 : 0.4) + (S.portre ? 1.8 : 4.8) * cos(i * 0.7), 0.06, -11.2 + 1.55 * sin(i * 0.7)).s(0.3 + 0.1 * sin(i * 5), 0.17, 0.25), { r: "#8d938a", p: 0.9, d: 9, s: 0.7 }, { seg: 20, kabart: Modeller.yumru(i) });
      S.isik.sis[0] *= 1.8;
      S.isik.sis[3] *= 1.5;
      if (S.vakit === "gunduz") S.isik.gunes = birimle([-0.45, 0.75, -0.55]);
      if (S.vakit === "gunduz") S.isik.dolgu = [0.7, 0.75, 0.6];
    },

    bahce(S) {
      const z0 = tepeler(6, 20);
      cimen(S, z0, ["#4f8a34", "#86b84a"]);
      diz(S, 12, -17, -40, (x, z, q, i) => Modeller.agac(S, T(x, z0(x, z), z).s(1.2 + q * 0.7), i % 3 ? "bahar" : "yaz", i));
      golet(S, S.portre ? -0.2 : 0.5, -11.8, S.portre ? 1.6 : 4.4, 1.6, { y: 0.09, dalga: 0.05, siklik: 1, renk: isik("#2a7a86", 0.6) });
      // Nilüferler
      for (let i = 0; i < 5; i++) {
        const [x, z] = [(S.portre ? -0.2 : 0.5) + (S.portre ? 1.0 : 3.0) * cos(i * 2.3), -11.8 + 0.8 * sin(i * 2.3)];
        S.k.kure(T(x, 0.1, z).s(0.26, 0.012, 0.26), { r: "#4f9a3c", p: 0.4 }, { seg: 20 });
        for (let j = 0; j < 8; j++) S.k.kure(T(x, 0.15, z).ry(j * 0.785).rz(0.7).t(0.08, 0, 0).s(0.09, 0.018, 0.04), { r: "#ffc2d6", p: 0.5 }, { seg: 10 });
      }
      cicekler(S, S.portre ? 50 : 120, z0, ["#ff6f91", "#ffd23f", "#ffffff", "#ff9a3c", "#c86fe0"], 1.5);
      if (S.vakit === "gece") for (let i = 0; i < 26; i++) S.k.kure(T((S.rastgele() * 2 - 1) * S.yari(9), 0.4 + S.rastgele() * 2.4, -7 - S.rastgele() * 7).s(0.022), { r: "#e8ff7a", e: 7, w: 1 }, { seg: 8 });
    },

    uzay(S) {
      const z0 = (x, z) => tepeler(5, 15, 0.07)(x, z) + 0.1 * gurultu(x * 1.2, z * 1.2) * kademe(-9, -12, z);
      S.k.arazi(-S.genis, S.genis, -4.5, -90, z0, { r: "#a79cc8", p: 0.95, d: 14, s: 0.2 }, 100, 90);
      const v = ["gunduz", "batim", "gece"].indexOf(S.vakit);
      const [gx, gy] = S.portre ? [-3.4, 15] : [-S.yari(60) * 0.5, 15];
      const P = T(gx * (S.portre ? 2.2 : 1), gy, -60);
      const sr = [["#f2a05a", "#d9743a", "#ffd9a0"], ["#7ac8d9", "#4a8fb8", "#d9f4f2"], ["#c88af0", "#8a5ac8", "#f0d0ff"]][v];
      S.k.kure(P.s(5), { r: (x, y) => sr[floor(abs(sin(y * 9 + 0.4 * sin(x * 6))) * 2.99)], p: 0.7 }, { seg: 70 });
      S.k.yuzey(90, 5, (u, w) => { const q = 6.4 + 3.4 * w; return [q * cos(u * PI * 2), 0, q * sin(u * PI * 2)]; }, { r: (x, y, z, u, w) => (floor(w * 5) % 2 ? sr[2] : sr[1]), p: 0.8, e: 0.12 }, P.rz(-0.35).rx(0.28));
      S.k.kure(T(S.portre ? 5.2 : S.yari(60) * 0.62, 12, -60).s(2.4), { r: "#58c1c9", p: 0.8, d: 14, s: 0.12 }, { seg: 40 });
      for (let i = 0; i < 12; i++) {
        const [x, z] = [(S.rastgele() * 2 - 1) * S.yari(16), -13 - S.rastgele() * 12];
        S.k.kure(T(x, z0(x, z) + 0.05, z).s(0.35 + S.rastgele() * 0.5), { r: "#8a7fb0", p: 0.95, d: 9, s: 0.5 }, { seg: 20, kabart: Modeller.yumru(i) });
      }
      // Işıldayan kristaller
      for (let i = 0; i < 8; i++) {
        const [x, z] = [(i / 7 - 0.5) * 2 * S.yari(14), -14 - (i % 3) * 1.5];
        for (let j = 0; j < 3; j++) S.k.torna(T(x + j * 0.22, z0(x, z), z).rz((j - 1) * 0.4), [[0.1, -0.1], [0.12, 0.5 + j * 0.2], [0.0, 0.85 + j * 0.25]], { r: ["#5af0e0", "#ff7ad9", "#a88aff"][i % 3], e: 1.1, p: 0.1 }, { seg: 6, kat: 2 });
      }
      const u = [["#120c3a", "#5a2d86"], ["#1a0c34", "#a8326b"], ["#060f28", "#12406e"]][v];
      Object.assign(S.isik, { ust: isik(u[0]), ufuk: isik(u[1], 0.8), alt: isik("#5a5080", 0.6), gunes: birimle([-0.55, 0.6, 0.5]), gunesRenk: [2.6, 2.4, 2.5], dolgu: [0.3, 0.28, 0.45], gok: [0, 1.6, 0, 0.55], sis: [0.012, 0.25, 40, 0.3], sisRenk: isik(u[1], 0.5), poz: 1.1, ortam: 1.5 });
    },
  };

  // ---------- Arkada dolaşanlar ----------

  /** Kırmızı kızak tepeden aşağı, sağdan sola kayar. Dönen işlev bir noktanın kızak yoluna uzaklığını verir. */
  function kizakYolu(S, zemin) {
    const [z0, z1] = [-42, -14.6];
    const [x0, x1] = [S.yari(-z0) + 3, -S.yari(-z1) - 3];
    const nokta = (s) => {
      const z = z0 + (z1 - z0) * s;
      const x = x0 + (x1 - x0) * s ** 1.15 + 0.9 * sin(s * 13) * (1 - s * 0.4);
      return [x, zemin(x, z), z];
    };
    const g = S.grup([0, 0, 0], (t) => {
      const sure = 9;
      const s = ((t + sure * 0.8) % (sure + 3)) / sure; // ilk karede kızak ekranda dursun
      if (s >= 1) return T(0, -50, 0);
      const e = s * (0.75 + 0.25 * s); // aşağı indikçe hızlanır
      const [a, b] = [nokta(e), nokta(e + 0.004)];
      const [dx, dy, dz] = b.map((v, i) => v - a[i]);
      return T(...a).ry(Math.atan2(dx, dz)).rx(-Math.atan2(dy, hypot(dx, dz))).rz(0.09 * sin(e * 13 + 1.4)).s(1.8);
    });
    Modeller.kizakci(Modeller.gruplu(S, g), T());
    // Karda kalan iz
    for (const y of [-1, 1])
      S.k.yuzey(2, 160, (u, v) => { const p = nokta(v); const q = nokta(v + 0.004); const b = hypot(q[0] - p[0], q[2] - p[2]); const k = y * 0.61 + (u - 0.5) * 0.14; const x = p[0] - ((q[2] - p[2]) / b) * k; const z = p[2] + ((q[0] - p[0]) / b) * k; return [x, zemin(x, z) + 0.02, z]; }, { r: "#a9c0e0", p: 1 }, null, { cevrim: false });
    const yol = Array.from({ length: 60 }, (_, i) => nokta(i / 59));
    return (x, z) => min(...yol.map((p) => hypot(p[0] - x, p[2] - z)));
  }

  /** Panda el sallayarak bambudan kayar, aşağıda biraz durur, geri tırmanır. */
  function kayanPanda(S, zemin) {
    const z = -12.6;
    const x = -S.yari(-z) * (S.portre ? 0.5 : 0.36);
    const y0 = zemin(x, z);
    const b = S.portre ? 1.15 : 1.4;
    const ust = 4.6;
    const yuk = (t) => {
      const s = (t + 2.6) % 13;
      if (s < 5) return ust * (1 - kademe(0, 1, s / 5)); // kayar
      if (s < 7) return 0;
      if (s < 12) return ust * ((s - 7) / 5 + 0.025 * sin((s - 7) * 7.5)); // tırmanır
      return ust;
    };
    const M = T(x, y0 + 0.12, z).ry(0.12).s(b);
    const g = S.grup([0, 0, 0], (t) => T(0, yuk(t), 0));
    const kol = S.grup(M.nokta(0.24, 0.84, 0.05), (t) => T(0, yuk(t), 0).rz(0.32 * sin(t * 5.5) - 0.12));
    Modeller.panda(Modeller.gruplu(S, g), M, kol);
    const [bx, , bz] = M.nokta(-0.36, 0, -0.02);
    S.k.yuzey(20, 60, (u, v) => { const y = 13 * (1 - v); const r = 0.15 * (abs(((y * 0.8) % 1) - 0.5) > 0.465 ? 1.16 : 1); return [bx + r * cos(u * PI * 2), y0 + y - 0.1, bz + r * sin(u * PI * 2)]; }, { r: (a, y) => (abs((((y - y0 + 0.1) * 0.8 + 0.05) % 1) - 0.5) > 0.44 ? "#e3edaa" : "#8fcf4e"), p: 0.3 }, null);
  }

  /** Maskeli kahraman binaların önünden ağ atarak geçer, sonra ters yönden döner. */
  function agliGecis(S) {
    const z = -16.6;
    const [IP, A, SALLA, UCUS] = [5.4, 0.78, 1.45, 0.6]; // ip boyu, açı, sallanma ve uçuş süresi
    const [boy, tepe, ara] = [1.65, 11, 1.5];
    const adim = 2 * IP * sin(A) + ara;
    const adet = Math.ceil((2 * S.yari(-z) + 6) / adim);
    const gecis = adet * (SALLA + UCUS);
    const bas = (-adet * adim) / 2;
    const M0 = [0, -0.9]; // gövdenin ortası, tutunan ele göre
    const durum = (t) => {
      const u = t + (SALLA + UCUS) * (S.portre ? 0.62 : 1.1);
      const tur = floor(u / (gecis + 4));
      const w = u - tur * (gecis + 4);
      if (w >= gecis) return null;
      const n = floor(w / (SALLA + UCUS));
      const s = w - n * (SALLA + UCUS);
      const yon = tur % 2 ? -1 : 1;
      const kanca = bas + n * adim + IP * sin(A);
      const orta = (aci, kx) => { const e = aci * 0.85; return [kx + IP * sin(aci) - boy * M0[1] * sin(e), tepe - IP * cos(aci) + boy * M0[1] * cos(e), e]; };
      if (s < SALLA) {
        const q = s / SALLA;
        const aci = -A + 2 * A * (0.35 * q + 0.65 * kademe(0, 1, q));
        return { yon, aci, kanca, p: orta(aci, kanca) };
      }
      const q = (s - SALLA) / UCUS;
      const [a, b] = [orta(A, kanca), orta(-A, kanca + adim)];
      return { yon, p: [a[0] + (b[0] - a[0]) * q, a[1] + 2.4 * q * (1 - q), a[2] + (b[2] - a[2] - (n % 2 ? 0 : PI * 2)) * q] };
    };
    const sakla = T(0, -60, 0);
    const govde = S.grup([0, 0, 0], (t) => {
      const d = durum(t);
      if (!d) return sakla;
      return T(d.yon * d.p[0], d.p[1], z).ry(d.yon < 0 ? PI : 0).rz(d.p[2]).s(boy).t(0, -M0[1], 0);
    });
    const ip = S.grup([0, 0, 0], (t) => {
      const d = durum(t);
      if (!d || d.aci === undefined) return sakla;
      return T(d.yon * d.kanca, tepe, z).rz(d.yon * d.aci);
    });
    Modeller.kahraman(Modeller.gruplu(S, govde), T());
    S.k.boru(T(), [[0, 0.2, 0], [0, -IP / 2, 0], [0, -IP, 0]], 0.03, { r: "#ffffff", p: 0.5, e: 0.5, g: ip }, { seg: 6, kat: 8 });
    // Elin üstünde ağın dolandığı yer
    for (let i = 0; i < 4; i++) S.k.halka(T(0, -IP + 0.12 + i * 0.12, 0).rx(0.3 * (i % 2 ? 1 : -1)), 0.05, 0.012, { r: "#ffffff", e: 0.4, g: ip }, { seg: 12, kat: 5 });
  }

  function cicekler(S, adet, zemin, renkler, olcek = 1) {
    for (let i = 0; i < adet; i++) {
      const z = -7.2 - S.rastgele() * 7;
      const x = (S.rastgele() * 2 - 1) * S.yari(-z);
      const M = T(x, zemin(x, z), z).ry(S.rastgele() * 6).s((0.75 + S.rastgele() * 0.5) * olcek);
      const renk = renkler[i % renkler.length];
      S.k.boru(M, [[0, 0, 0], [0.02, 0.17, 0], [0, 0.32, 0.02]], 0.008, { r: "#4f8a34", p: 0.8, w: 0.5 }, { seg: 5, kat: 2 });
      for (let j = 0; j < 6; j++) S.k.kure(M.t(0, 0.33, 0.03).rx(0.6).ry(j * 1.047).t(0.055, 0, 0).s(0.042, 0.012, 0.028), { r: renk, p: 0.7, w: 0.5 }, { seg: 8 });
      S.k.kure(M.t(0, 0.34, 0.035).s(0.028), { r: renk === "#ffd23f" ? "#8a4a1e" : "#ffc83a", p: 0.8, w: 0.5 }, { seg: 8 });
    }
  }

  /**
   * Bölümün sahnesini kurar.
   * en, boy: tuvalin ekran boyutu; alanEn: topların kapladığı genişlik; detay: üçgen sıklığı.
   */
  function kur({ yer, vakit, sira, en, boy, alanEn, detay }) {
    const yan = (en - alanEn) / 2; // oyun alanının yanında kalan boşluk
    const portre = yan < 130;
    const yari = (d) => (en / 2 / (ODAK * boy)) * d; // d uzaklığında ekranın yarı genişliği
    const I = vakitIsigi(vakit, { en, boy, portre });
    const hareketler = [];
    const S = {
      k: ag(detay),
      f: ag(detay),
      c: ag(detay),
      s: ag(1),
      vakit,
      portre,
      yari,
      genis: max(45, yari(120) + 5),
      rastgele: rastgeleUret(sira * 97 + 5),
      isik: I,
      su3: null,
      lambalar: [],
      grup(pivot, f) {
        if (hareketler.length >= 11) return 0;
        const [x, y, z] = pivot;
        hareketler.push((t) => {
          const m = f(t).m;
          // pivot çevresinde döndür: T(p) * f(t) * T(-p)
          return { m: [...m.slice(0, 12), m[12] + x - (m[0] * x + m[4] * y + m[8] * z), m[13] + y - (m[1] * x + m[5] * y + m[9] * z), m[14] + z - (m[2] * x + m[6] * y + m[10] * z), 1] };
        });
        return hareketler.length;
      },
      lamba: (p, r, u, titrek = false) => S.lambalar.push({ p, r, u, titrek }),
    };

    /** Ekrandaki noktanın yerdeki karşılığı. */
    const yerde = (px, oran) => {
      const d = (GOZ_Y * ODAK) / (oran - UFUK);
      return T(((px - en / 2) * d) / (ODAK * boy), 0, -d);
    };
    const [ana, ikinci, darAna] = KADRO[yer][["gunduz", "batim", "gece"].indexOf(vakit)];
    const koy = ([ad, b, ayar = {}], M, hedefBoy) => {
      const agacMi = ad === "agacKedi";
      // Dar ekranda ağacın alçak dalı görünür, gövdesi topların arkasına uzanır
      const o = agacMi ? (portre ? 0.95 : 1.05) : (hedefBoy / b) * (ad === "karpuz" ? 0.72 : 1);
      Modeller[ad](S, M.s(o), agacMi ? { dalY: portre ? 0.3 : 1.15, ...ayar } : ayar);
    };
    // Lambalardan önce karakterlerinki gelsin: en çok dört lamba işlenir
    if (portre) koy(darAna || ana, yerde(en * 0.8, 0.905).ry(-0.12), ana[0] === "ufo" ? 1.5 : 1.22);
    else {
      const boyu = min(3, (yan / (ODAK * boy)) * 8 * 0.8);
      const uzaklik = alanEn / 2 + yan * 0.46;
      koy(ana, yerde(en / 2 + uzaklik, 0.93).ry(-0.2), boyu);
      koy(ikinci, yerde(en / 2 - uzaklik * 1.02, 0.89).ry(0.22), boyu * 1.02);
    }
    YER[yer](S);

    return {
      agOpak: S.k.bitir(),
      agKil: S.f.bitir(),
      agCam: S.c.bitir(),
      agSu: S.s.bitir(),
      isik: I,
      su3: S.su3,
      lambalar: S.lambalar,
      goz: [0, GOZ_Y, 0],
      mercek: [en / (2 * ODAK * boy), 1 / (2 * ODAK), 0, 1 - 2 * UFUK],
      golgeKutu: { m: [0, 1.5, -12], r: max(9, min(19, yari(17) + 2)) },
      sonda: [0, 1.7, yer === "ev" ? -7 : -6],
      ustKarart: [max(0.6, 1 - 190 / boy), min(0.98, 1 - 90 / boy)],
      hareket: (t, ver) => hareketler.forEach((f, i) => ver(i + 1, f(t))),
    };
  }

  return { kur, KADRO };
})();
