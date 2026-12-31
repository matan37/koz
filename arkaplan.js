// Bölümlerin manzaraları. 10 yer x 3 vakit (gündüz, gün batımı, gece) = 30 farklı görünüm.
// © 2026 Mert Atan. Kullanım koşulları LICENSE dosyasında.
const Manzara = (() => {
  const VAKITLER = [
    { ad: "gunduz", ust: null, alt: null, ortu: null },
    { ad: "batim", ust: "#5a2a6b", alt: "#f0713c", ortu: "#7a1f4a59" },
    { ad: "gece", ust: "#0b1230", alt: "#2b3f7a", ortu: "#0a1238a6" },
  ];

  // Her yer: gündüz gökyüzü renkleri, o yerin hayvanları (gündüz, batım, gece) ve çizimi
  const YERLER = [
    { ad: "ev", gok: ["#d64a2f", "#d64a2f"], hayvanlar: ["kedi", "kopek", "hamster"], ciz: ev },
    { ad: "orman", gok: ["#1d6f8f", "#7cc3b0"], hayvanlar: ["tilki", "ayi", "baykus"], ciz: orman },
    { ad: "sahil", gok: ["#1668b0", "#6cc4e8"], hayvanlar: ["ordek", "kaplumbaga", "fok"], ciz: sahil },
    { ad: "savan", gok: ["#b3541e", "#f4c168"], hayvanlar: ["aslan", "zebra", "zurafa"], ciz: savan },
    { ad: "kar", gok: ["#2f6fb5", "#bfe0f5"], hayvanlar: ["penguen", "kutupAyisi", "geyik"], ciz: kar },
    { ad: "ciftlik", gok: ["#1f77b8", "#a8dcf0"], hayvanlar: ["inek", "koyun", "tavuk"], ciz: ciftlik },
    { ad: "sehir", gok: ["#35509a", "#e79a8a"], hayvanlar: ["rakun", "kirpi", "fare"], ciz: sehir },
    { ad: "bambu", gok: ["#0f6b57", "#8fd08a"], hayvanlar: ["panda", "maymun", "kaplan"], ciz: bambu },
    { ad: "bahce", gok: ["#7a3f9e", "#f2a7c3"], hayvanlar: ["tavsan", "kurbaga", "sincap"], ciz: bahce },
    { ad: "uzay", gok: ["#1b1147", "#5a2d86"], hayvanlar: ["koala", "fil", "ejderha"], ciz: uzay },
  ];

  let g;
  let W = 0;
  let H = 0;
  let rastgele;

  /** 1. bölümden başlayan sıra numarası için yer, vakit ve hayvan. */
  function tema(sira) {
    const i = (((sira - 1) % 30) + 30) % 30;
    const yer = YERLER[i % 10];
    const vakitNo = Math.floor(i / 10);
    return { yer, vakit: VAKITLER[vakitNo], hayvan: yer.hayvanlar[vakitNo], sira: i + 1 };
  }

  // ---------- Çizim yardımcıları. x ve y 0-1 arası oran, b ise ekrana göre birim ----------

  const birim = () => Math.min(W, H * 0.9) / 100;
  function daire(x, y, r, renk) {
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fillStyle = renk;
    g.fill();
  }
  function cokgen(noktalar, renk) {
    g.beginPath();
    noktalar.forEach(([x, y]) => g.lineTo(x, y));
    g.closePath();
    g.fillStyle = renk;
    g.fill();
  }
  function dortgen(x, y, en, boy, renk) {
    g.fillStyle = renk;
    g.fillRect(x, y, en, boy);
  }
  /** Dalgalı tepe: ekranın altına kadar dolu. */
  function tepe(y, yukseklik, dalga, kayma, renk) {
    g.beginPath();
    g.moveTo(0, H);
    for (let x = 0; x <= W + 8; x += 8) {
      const t = (x / Math.max(W, 400)) * dalga * Math.PI * 2 + kayma;
      g.lineTo(x, H * y - (Math.sin(t) + Math.sin(t * 0.47 + 1) * 0.6) * H * yukseklik);
    }
    g.lineTo(W, H);
    g.fillStyle = renk;
    g.fill();
  }
  /** Bir şekli ekran genişliğine eşit aralıkla, hafif rastgele dizer. */
  function sirala(aralik, ciz) {
    const b = birim();
    const adet = Math.ceil(W / (aralik * b)) + 1;
    for (let i = 0; i < adet; i++) ciz((i + 0.15 + rastgele() * 0.6) * aralik * b, 0.8 + rastgele() * 0.45, i);
  }
  function bulut(x, y, r, renk) {
    for (const [dx, dy, k] of [
      [-1.3, 0.15, 0.7],
      [-0.4, -0.25, 1],
      [0.6, -0.1, 0.85],
      [1.4, 0.2, 0.6],
    ])
      daire(x + dx * r, y + dy * r, r * k, renk);
  }
  function yildizlar(adet) {
    for (let i = 0; i < adet; i++) daire(rastgele() * W, rastgele() * H * 0.75, 0.6 + rastgele() * 1.3, "#ffffffcc");
  }
  function cam(x, y, boy, renk, golge) {
    for (let i = 0; i < 3; i++) {
      const ust = y - boy * (0.45 + i * 0.27);
      const en = boy * (0.34 - i * 0.07);
      cokgen(
        [
          [x - en, ust + boy * 0.38],
          [x, ust],
          [x + en, ust + boy * 0.38],
        ],
        renk,
      );
      cokgen(
        [
          [x, ust],
          [x + en, ust + boy * 0.38],
          [x + en * 0.2, ust + boy * 0.38],
        ],
        golge,
      );
    }
    dortgen(x - boy * 0.04, y - boy * 0.08, boy * 0.08, boy * 0.12, "#5a3a28");
  }

  // ---------- Yerler ----------

  function ev() {
    dortgen(0, 0, W, H, "#a8361f"); // derz rengi
    const [en, boy] = [62, 28];
    for (let s = 0; s * boy < H; s++) {
      for (let k = -1; k * en < W; k++) {
        const x = k * en + (s % 2 ? en / 2 : 0);
        dortgen(x + 1.5, s * boy + 1.5, en - 3, boy - 3, (s * 7 + k * 5) % 6 === 0 ? "#c8432a" : "#d95034");
      }
    }
    dortgen(0, H * 0.9, W, H * 0.1, "#8a3a24");
    dortgen(0, H * 0.89, W, 5, "#f0b48a");
  }

  function orman() {
    tepe(0.62, 0.05, 1.3, 0, "#3f8f7c");
    sirala(17, (x, k) => cam(x, H * 0.76, 34 * birim() * k, "#2f7a5c", "#286a50"));
    tepe(0.84, 0.02, 1.6, 2, "#25603f");
    sirala(26, (x, k) => cam(x, H * 0.95, 48 * birim() * k, "#1e5538", "#17452d"));
    tepe(0.94, 0.012, 2, 1, "#184a2c");
  }

  function sahil() {
    const b = birim();
    bulut(W * 0.2, H * 0.32, 6 * b, "#ffffffb0");
    bulut(W * 0.82, H * 0.42, 5 * b, "#ffffff90");
    dortgen(0, H * 0.6, W, H * 0.4, "#1a86a8");
    for (let i = 0; i < 9; i++)
      dortgen(rastgele() * W, H * (0.62 + i * 0.024), (10 + rastgele() * 16) * b, 2.5, "#8fdcea90");
    const x = W * 0.72;
    const y = H * 0.62;
    cokgen(
      [
        [x - 9 * b, y],
        [x + 9 * b, y],
        [x + 6 * b, y + 4 * b],
        [x - 6 * b, y + 4 * b],
      ],
      "#a8402a",
    );
    cokgen(
      [
        [x, y - 20 * b],
        [x + 10 * b, y - 2 * b],
        [x, y - 2 * b],
      ],
      "#fff6ea",
    );
    cokgen(
      [
        [x - 1 * b, y - 16 * b],
        [x - 8 * b, y - 2 * b],
        [x - 1 * b, y - 2 * b],
      ],
      "#f2b233",
    );
    tepe(0.88, 0.012, 1, 0.5, "#fff1cf");
    tepe(0.9, 0.012, 1, 0.5, "#eec886");
  }

  function savan(vakit) {
    const b = birim();
    if (vakit === "gunduz") daire(W * 0.74, H * 0.42, 13 * b, "#ffe9a8");
    tepe(0.7, 0.02, 1, 1, "#c97a35");
    sirala(58, (x, k) => {
      const y = H * 0.84;
      const boy = 34 * b * k;
      cokgen(
        [
          [x - 1.5 * b, y],
          [x - 0.8 * b, y - boy],
          [x + 0.8 * b, y - boy],
          [x + 1.5 * b, y],
        ],
        "#5b3520",
      );
      for (const [dx, dy, r] of [
        [-0.42, 0.98, 0.42],
        [0.35, 1.04, 0.5],
        [0, 1.16, 0.4],
      ]) {
        g.beginPath();
        g.ellipse(x + dx * boy, y - dy * boy, r * boy, r * boy * 0.26, 0, 0, Math.PI * 2);
        g.fillStyle = "#6f7d2c";
        g.fill();
      }
    });
    tepe(0.84, 0.012, 1.4, 0, "#b0641f");
    sirala(5, (x, k) =>
      cokgen(
        [
          [x - b, H * 0.97],
          [x + b * 0.5, H * 0.97 - 9 * b * k],
          [x + b * 1.5, H * 0.97],
        ],
        "#8f4d18",
      ),
    );
    tepe(0.95, 0.008, 2, 2, "#8f4d18");
  }

  function kar() {
    const b = birim();
    sirala(46, (x, k) => {
      const ust = H * 0.72 - 52 * b * k;
      cokgen(
        [
          [x - 40 * b, H * 0.8],
          [x, ust],
          [x + 40 * b, H * 0.8],
        ],
        "#6f9cc9",
      );
      cokgen(
        [
          [x, ust],
          [x + 40 * b, H * 0.8],
          [x + 8 * b, H * 0.8],
        ],
        "#5b88b8",
      );
      cokgen(
        [
          [x - 11 * b, ust + 16 * b],
          [x, ust],
          [x + 11 * b, ust + 16 * b],
          [x + 4 * b, ust + 13 * b],
          [x, ust + 18 * b],
          [x - 5 * b, ust + 12 * b],
        ],
        "#ffffff",
      );
    });
    tepe(0.8, 0.02, 1.2, 0, "#dcecf8");
    sirala(30, (x, k) => cam(x, H * 0.9, 26 * b * k, "#3f7f86", "#33696f"));
    tepe(0.9, 0.015, 1.5, 2, "#ffffff");
    for (let i = 0; i < 60; i++) daire(rastgele() * W, rastgele() * H * 0.9, 1 + rastgele() * 2, "#ffffffd0");
  }

  function ciftlik() {
    const b = birim();
    bulut(W * 0.16, H * 0.34, 6 * b, "#ffffffb8");
    bulut(W * 0.6, H * 0.28, 5 * b, "#ffffff98");
    tepe(0.72, 0.03, 1.1, 0, "#7fb24a");
    const x = W * 0.8;
    const y = H * 0.78;
    dortgen(x - 14 * b, y - 20 * b, 28 * b, 20 * b, "#b8322a");
    cokgen(
      [
        [x - 17 * b, y - 20 * b],
        [x - 9 * b, y - 32 * b],
        [x + 9 * b, y - 32 * b],
        [x + 17 * b, y - 20 * b],
      ],
      "#6e2320",
    );
    dortgen(x - 6 * b, y - 13 * b, 12 * b, 13 * b, "#fff1e2");
    dortgen(x - 5 * b, y - 12 * b, 10 * b, 12 * b, "#8a2621");
    tepe(0.82, 0.018, 1.4, 1.5, "#5f9a38");
    for (let i = 0; i * 9 * b < W + 9 * b; i++) dortgen(i * 9 * b, H * 0.82, 2.4 * b, 11 * b, "#fff6ea");
    dortgen(0, H * 0.84, W, 1.8 * b, "#fff6ea");
    dortgen(0, H * 0.84 + 4.5 * b, W, 1.8 * b, "#fff6ea");
    tepe(0.93, 0.01, 2, 0, "#477c28");
  }

  function sehir(vakit) {
    const b = birim();
    const gece = vakit === "gece";
    for (const [y, aralik, renk, enAz, fark] of [
      [0.86, 13, "#6a6aa8", 38, 26],
      [0.95, 17, "#39406e", 26, 30],
    ]) {
      for (let x = -4 * b; x < W; x += aralik * b) {
        const boy = (enAz + rastgele() * fark) * b;
        dortgen(x, H * y - boy, (aralik - 1.5) * b, boy + H * 0.2, renk);
        for (let py = H * y - boy + 4 * b; py < H * 0.95; py += 6 * b) {
          for (let px = x + 2.4 * b; px < x + (aralik - 4) * b; px += 4 * b) {
            if (rastgele() < 0.55) dortgen(px, py, 1.9 * b, 2.8 * b, gece ? "#ffe08a" : "#ffd9a080");
          }
        }
      }
    }
    dortgen(0, H * 0.95, W, H * 0.05, "#262b4d");
  }

  function bambu() {
    const b = birim();
    tepe(0.6, 0.05, 1, 0, "#4fa37a");
    for (const [aralik, en, renk, bogum] of [
      [9, 2.6, "#4e9a55", "#3f8447"],
      [15, 4.4, "#6cb84a", "#4f9634"],
    ]) {
      sirala(aralik, (x, k) => {
        dortgen(x, 0, en * b, H, renk);
        for (let y = k * 9 * b; y < H; y += 17 * b) {
          dortgen(x - 0.4 * b, y, (en + 0.8) * b, 1.1 * b, bogum);
          if (rastgele() < 0.5) {
            const yon = rastgele() < 0.5 ? -1 : 1;
            cokgen(
              [
                [x + en * b * 0.5, y],
                [x + yon * 9 * b, y - 5 * b],
                [x + yon * 13 * b, y + 1 * b],
                [x + yon * 6 * b, y + 1.5 * b],
              ],
              bogum,
            );
          }
        }
      });
    }
    tepe(0.92, 0.012, 2, 0, "#2f7440");
  }

  function bahce() {
    const b = birim();
    tepe(0.66, 0.04, 1.2, 0, "#b77bc0");
    tepe(0.76, 0.025, 1, 2, "#7aa84f");
    const RENKLER = ["#ff6f91", "#ffd23f", "#ffffff", "#ff9a3c", "#e04a7a"];
    for (const [y, aralik, r] of [
      [0.86, 10, 2.2],
      [0.95, 13, 3.2],
    ]) {
      tepe(y, 0.012, 1.5, y * 9, y < 0.9 ? "#5f9440" : "#477c30");
      sirala(aralik, (x, k, i) => {
        const ust = H * y - 9 * b * k;
        dortgen(x - 0.4 * b, ust, 0.9 * b, H - ust, "#3b6b28");
        for (let p = 0; p < 6; p++)
          daire(x + Math.cos(p * 1.047) * r * b, ust + Math.sin(p * 1.047) * r * b, r * 0.72 * b, RENKLER[i % 5]);
        daire(x, ust, r * 0.7 * b, "#8a4a1e");
      });
    }
  }

  function uzay() {
    const b = birim();
    yildizlar(130);
    daire(W * 0.2, H * 0.34, 12 * b, "#f2a05a");
    g.save();
    g.translate(W * 0.2, H * 0.34);
    g.rotate(-0.35);
    g.beginPath();
    g.ellipse(0, 0, 21 * b, 5 * b, 0, 0, Math.PI * 2);
    g.lineWidth = 2 * b;
    g.strokeStyle = "#ffe0b0c0";
    g.stroke();
    g.restore();
    daire(W * 0.84, H * 0.52, 8 * b, "#58c1c9");
    daire(W * 0.84 - 2 * b, H * 0.52 - 2 * b, 3 * b, "#8fe0dd");
    tepe(0.88, 0.02, 1.1, 0, "#8a7fb8");
    sirala(24, (x, k) => {
      g.beginPath();
      g.ellipse(x, H * 0.94, 7 * b * k, 2 * b * k, 0, 0, Math.PI * 2);
      g.fillStyle = "#6f649e";
      g.fill();
    });
  }

  /** Manzarayı tuvale bir kez çizer. Bölüm ya da ekran boyutu değişince yeniden çağrılır. */
  function ciz(tuval, sira) {
    const kutu = tuval.parentElement.getBoundingClientRect();
    if (!kutu.width || !kutu.height) return;
    const yogunluk = Math.min(2, window.devicePixelRatio || 1);
    W = kutu.width;
    H = kutu.height;
    tuval.width = Math.round(W * yogunluk);
    tuval.height = Math.round(H * yogunluk);
    const { yer, vakit, sira: no } = tema(sira);
    const evde = yer.ad === "ev";
    rastgele = rastgeleUret(no * 97);

    // Gökyüzü
    const ana = tuval.getContext("2d");
    g = ana;
    g.setTransform(yogunluk, 0, 0, yogunluk, 0, 0);
    const gok = g.createLinearGradient(0, 0, 0, H * 0.8);
    const uzayda = yer.ad === "uzay";
    gok.addColorStop(0, uzayda ? yer.gok[0] : vakit.ust || yer.gok[0]);
    gok.addColorStop(1, uzayda ? ["#5a2d86", "#a8326b", "#12406e"][VAKITLER.indexOf(vakit)] : vakit.alt || yer.gok[1]);
    g.fillStyle = gok;
    g.fillRect(0, 0, W, H);
    if (vakit.ad === "gece" && !evde && !uzayda) {
      yildizlar(70);
      daire(W * 0.82, H * 0.36, 7 * birim(), "#fff3cf");
      daire(W * 0.82 + 3 * birim(), H * 0.36 - 1.5 * birim(), 5.5 * birim(), "#1a2753");
    }
    if (vakit.ad === "batim" && !evde && !uzayda) daire(W * 0.24, H * 0.56, 12 * birim(), "#ffd27a");

    // Manzara ayrı katmana çizilir, üstüne vaktin rengi sadece dolu yerlere sürülür
    const katman = document.createElement("canvas");
    katman.width = tuval.width;
    katman.height = tuval.height;
    g = katman.getContext("2d");
    g.setTransform(yogunluk, 0, 0, yogunluk, 0, 0);
    yer.ciz(vakit.ad);
    if (vakit.ortu && !uzayda) {
      g.globalCompositeOperation = "source-atop";
      g.fillStyle = yer.ad === "sehir" && vakit.ad === "gece" ? "#0a123860" : vakit.ortu;
      g.fillRect(0, 0, W, H);
    }
    ana.drawImage(katman, 0, 0, W, H);

    // Üstteki beyaz yazılar her manzarada okunsun
    const golge = ana.createLinearGradient(0, 0, 0, Math.min(190, H * 0.4));
    golge.addColorStop(0, "#00000066");
    golge.addColorStop(0.7, "#00000052");
    golge.addColorStop(1, "#00000000");
    ana.fillStyle = golge;
    ana.fillRect(0, 0, W, H * 0.4);
    Gorsel3D.manzara(tuval, sira, tema(sira)); // hazır olunca bunun üstüne belirir
  }

  return { ciz, tema };
})();
