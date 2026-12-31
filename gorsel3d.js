// 3D görüntünün oyuna bağlandığı yer: manzara tuvali, 3D top, soba ve hayvan resimleri, kalite ayarı.
// 3D açılamazsa (eski tarayıcı, zayıf cihaz, hata) hiçbir şey vermez ve oyun 2D çizimle sürer.
// © 2026 Mert Atan. Kullanım koşulları LICENSE dosyasında.
const Gorsel3D = (() => {
  const { ag, T, isik } = Motor3D;

  // Cihaz zorlandıkça aşağı inilir. 0: 3D kapalı.
  const BASAMAKLAR = [
    null,
    { yogunluk: 1.25, ornek: 2, golge: 1024, golgeOrnek: 8, yumusakGolge: false, hacim: 10, kil: 9, doku: 256, detay: 0.65 },
    { yogunluk: 1.5, ornek: 4, golge: 1536, golgeOrnek: 10, yumusakGolge: true, hacim: 14, kil: 14, doku: 512, detay: 0.85 },
    { yogunluk: 2, ornek: 4, golge: 2048, golgeOrnek: 16, yumusakGolge: true, hacim: 22, kil: 20, doku: 512, detay: 1 },
  ];
  const TAM_SINIR = 18; // ms: bir kare bundan uzun sürerse yalnız hareketliler yenilenir
  const HAFIF_SINIR = 27; // ms: o da uzun sürerse manzara hareketsiz durur
  const HIZLI = 11;
  const KARE_ARASI = 1000 / 30;

  const sakin = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const zorla = new URLSearchParams(location.search).get("kalite"); // deneme için: ?kalite=0..3

  // Kalite ilerlemeden ayrı durur, kayıt kodunu etkilemez.
  const AYAR = "koz:gorsel";
  function ayarOku() {
    try {
      const a = JSON.parse(localStorage.getItem(AYAR));
      return a && typeof a === "object" ? a : {};
    } catch {
      return {};
    }
  }
  function ayarYaz(yeni) {
    try {
      localStorage.setItem(AYAR, JSON.stringify({ ...ayarOku(), ...yeni }));
    } catch {
      // Kayıt kapalıysa her açılışta yeniden ölçülür.
    }
  }

  function ilkBasamak() {
    if (/^[0-3]$/.test(zorla || "")) return Number(zorla);
    const { k, acilis } = ayarOku();
    if (acilis >= 2) return 0; // iki kez açılırken çöktü, bu cihazda 3D deneme
    if (k >= 1 && k <= 3) return k;
    return (navigator.deviceMemory || 4) <= 2 || (navigator.hardwareConcurrency || 4) <= 2 ? 1 : 2;
  }

  let basamak = ilkBasamak();
  let motor = null;
  let tuval = null;
  let istenen = null; // en son istenen manzara
  let kurulan = null; // ekranda duran manzara
  let hareketli = false;
  let hafif = false; // sabit manzara hazır resimden gelir
  let resimler = new Map(); // top, soba ve hayvan resimleri
  let durduruldu = 0;
  let calisiyor = false;
  let kurZamani;

  function kapat() {
    basamak = 0;
    motor = null;
    kurulan = null;
    hareketli = false;
    resimler = new Map();
    tuval?.remove();
    tuval = null;
    yenile();
  }
  // Arka plandan dönünce bazı telefonlar tuvali boşaltır, son manzara yeniden çizilir
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && motor?.hazir() && kurulan) guvenle(() => motor.kare(performance.now() / 1000, hafif))();
  });
  const yenile = () => typeof Sahne !== "undefined" && Sahne.ciz();

  async function baslat(arka) {
    if (calisiyor || !basamak) return;
    calisiyor = true;
    if (!zorla) ayarYaz({ acilis: (ayarOku().acilis || 0) + 1 });
    try {
      tuval = document.createElement("canvas");
      tuval.id = "arka3d";
      tuval.setAttribute("aria-hidden", "true");
      arka.after(tuval);
      const m = Motor3D.kur(tuval);
      if (!m) throw new Error("WebGL2 yok");
      tuval.addEventListener("webglcontextlost", kapat);
      await m.derle();
      if (!basamak) return;
      motor = m;
      kurManzara();
      requestAnimationFrame(dongu);
    } catch (hata) {
      console.warn("3D görüntü açılamadı, 2D sürüyor.", hata);
      kapat();
    }
    if (!zorla) ayarYaz({ acilis: 0 });
  }

  /** arkaplan.js 2D manzarayı çizdikten sonra çağırır. 3D hazır olunca onun üstüne belirir. */
  function manzara(arka, sira, tema) {
    if (!basamak) return;
    const kutu = arka.parentElement.getBoundingClientRect();
    const alan = document.getElementById("sahne").getBoundingClientRect();
    if (!kutu.width || !kutu.height) return;
    istenen = { sira, yer: tema.yer.ad, vakit: tema.vakit.ad, en: kutu.width, boy: kutu.height, alanEn: Math.min(alan.width, (alan.height / 8.05) * 8) };
    if (!motor) return baslat(arka);
    if (kurulan && kurulan.sira !== sira) {
      tuval.style.transition = "none";
      tuval.style.opacity = 0;
      resimler = new Map();
    } else if (kurulan && kurulan.en === istenen.en && kurulan.boy === istenen.boy && kurulan.alanEn === istenen.alanEn) return;
    clearTimeout(kurZamani);
    kurZamani = setTimeout(guvenle(kurManzara), kurulan?.sira === sira ? 180 : 0);
  }

  const guvenle = (is) => () => {
    try {
      is();
    } catch (hata) {
      console.warn("3D çizim durdu, 2D sürüyor.", hata);
      kapat();
    }
  };

  function kurManzara() {
    if (!motor || !istenen) return;
    const { en, boy } = istenen;
    const k = BASAMAKLAR[basamak];
    const yogunluk = Math.min(k.yogunluk, window.devicePixelRatio || 1);
    motor.kaliteAyarla(k);
    tuval.width = Math.round(en * yogunluk);
    tuval.height = Math.round(boy * yogunluk);
    motor.boyutla(tuval.width, tuval.height);
    motor.sahneKur(Sahneler3D.kur({ ...istenen, detay: k.detay }));
    kurulan = { ...istenen, basamak };
    resimler = new Map();
    const tam = olc(false);
    hafif = tam > TAM_SINIR;
    const sure = hafif ? olc(true) : tam;
    Object.assign(kurulan, { tam, sure });
    if (!zorla) {
      // Bir kez aşağı inen cihaz yeniden yukarı denenmez, iki basamak arasında gidip gelmesin
      const { indi } = ayarOku();
      if (sure > HAFIF_SINIR && basamak > 1) return basamakDegistir(basamak - 1, true);
      if (tam < HIZLI && basamak < 3 && !indi) return basamakDegistir(basamak + 1);
      ayarYaz({ k: basamak });
    }
    hareketli = !sakin && sure <= HAFIF_SINIR;
    sayac = { basla: 0, adet: 0 };
    tuval.style.transition = sakin ? "none" : "opacity 0.45s";
    tuval.style.opacity = 1;
    yenile();
  }
  /** Bir karenin ortanca süresi (ms). İlk kare hazırlık içerir, ölçüme katılmaz. */
  function olc(hafifMi) {
    motor.kare(0, hafifMi);
    motor.bekle();
    const sureler = [1, 2, 3].map(() => {
      const basla = performance.now();
      motor.kare(0, hafifMi);
      motor.bekle();
      return performance.now() - basla;
    });
    return sureler.sort((a, b) => a - b)[1];
  }
  function basamakDegistir(yeni, indi = false) {
    basamak = yeni;
    ayarYaz(indi ? { k: yeni, indi } : { k: yeni });
    kurManzara();
  }

  // ---------- Hareket ----------

  let sonKare = 0;
  let sayac = { basla: 0, adet: 0 };
  function dongu(simdi) {
    if (!motor) return;
    requestAnimationFrame(dongu);
    if (!hareketli || kurulan?.sira !== istenen.sira) return;
    // Toplar uçarken ve pencere açıkken ekran kartı oyuna kalsın
    if (simdi < durduruldu || document.querySelector("dialog[open]")) {
      sayac = { basla: 0, adet: 0 };
      return;
    }
    if (simdi - sonKare < KARE_ARASI - 4) return;
    const ara = simdi - sonKare;
    sonKare = simdi;
    guvenle(() => motor.kare(simdi / 1000, hafif))();
    // Isınan telefon yavaşlarsa önce hafif kareye geçilir, yetmezse hareket durur
    if (ara > 400) sayac = { basla: simdi, adet: 0 };
    else if (++sayac.adet === 60) {
      if ((simdi - sayac.basla) / 60 > 62) hafif ? (hareketli = false) : (hafif = true);
      sayac = { basla: simdi, adet: 0 };
    }
  }
  const duraklat = () => (durduruldu = performance.now() + 120);

  // ---------- Oyun parçalarının 3D resimleri ----------

  /** Resim bir kez çizilir, sonra her karede hazır kullanılır. */
  function resim(anahtar, ciz) {
    if (!motor?.hazir() || kurulan?.sira !== istenen?.sira) return null;
    if (!resimler.has(anahtar)) {
      try {
        resimler.set(anahtar, ciz());
      } catch (hata) {
        console.warn("3D parça çizilemedi.", hata);
        resimler.set(anahtar, null);
      }
    }
    return resimler.get(anahtar);
  }

  const TOP_BOLGE = 1.14; // resmin yarı genişliği, top yarıçapı cinsinden
  function top(renk, halkali, yaricap) {
    const en = Math.max(8, Math.round(yaricap * 2 * TOP_BOLGE));
    return resim(`top ${renk} ${halkali} ${en}`, () => {
      const k = ag(1);
      k.kure(T(), { r: renk, p: 0.24, d: 0, s: 0.4 }, { seg: 72 });
      if (halkali) {
        k.halka(T(0, 0, 0.12).rx(Math.PI / 2), 0.965, 0.1, { r: "#ffb300", m: 0.3, p: 0.25, e: 0.3 }, { seg: 90, kat: 18 });
        k.halka(T(0, 0, 0.1).rx(Math.PI / 2), 1.075, 0.035, { r: "#2c2629", m: 0.6, p: 0.4 }, { seg: 90 });
      }
      return motor.parca({ opak: k.bitir(), bolge: [-TOP_BOLGE, -TOP_BOLGE, TOP_BOLGE, TOP_BOLGE], en });
    });
  }

  // Soba parçaları oyun birimiyle ölçülür (1 birim = bir top çapı).
  const DEMIR = { r: "#5a5054", p: 0.36, m: 0.8, d: 10, s: 1.2 };
  const PIRINC = { r: "#e0a84a", p: 0.22, m: 1 };
  const SOBA = {
    govde: {
      bolge: [-1.6, 0, 1.6, 0.95],
      ciz(k) {
        k.kutu(T(0, 0.3, 0), 3, 0.98, 0.9, DEMIR, 0.16);
        k.kutu(T(0, 0.77, 0.02), 3.1, 0.07, 0.96, { ...DEMIR, r: "#7a6e72" }, 0.03);
        k.kutu(T(0, 0.385, 0.45), 2.72, 0.62, 0.08, PIRINC, 0.04);
        k.kutu(T(0, 0.385, 0.47), 2.6, 0.52, 0.1, { r: "#6e1d0c", p: 0.6, d: 9, s: 0.8, e: 0.5 }, 0.05);
        for (const x of [-1.42, 1.42]) for (const y of [0.12, 0.64]) k.kure(T(x, y, 0.45).s(0.04), PIRINC, { seg: 14 });
      },
    },
    boru: {
      bolge: [-0.42, -0.35, 0.42, 0.86],
      ciz(k) {
        k.torna(T(), [[0.27, -0.35], [0.27, 0.0], [0.27, 0.3], [0.27, 0.62]], DEMIR, { seg: 48 });
        k.torna(T(), [[0.27, 0.6], [0.345, 0.64], [0.35, 0.72], [0.34, 0.8], [0.25, 0.82]], { ...DEMIR, r: "#7a6e72" }, { seg: 48 });
        k.halka(T(0, 0.18, 0), 0.275, 0.025, PIRINC);
      },
    },
    kova: {
      bolge: [-1.1, 0, 1.1, 0.92],
      ciz(k) {
        k.torna(T(0, 0, 0).s(1, 1, 0.35), [[0.86, -0.1], [0.9, 0.2], [0.94, 0.5], [0.98, 0.76]], { ...DEMIR, r: "#6a6266" }, { seg: 60 });
        k.halka(T(0, 0.76, 0).s(1, 1, 0.35), 0.98, 0.04, { ...DEMIR, r: "#8a7f83" });
        k.halka(T(0, 0.14, 0).s(1, 1, 0.36), 0.9, 0.022, PIRINC);
      },
    },
  };
  function soba(ad, birim) {
    const { bolge, ciz } = SOBA[ad];
    const en = Math.max(8, Math.round((bolge[2] - bolge[0]) * birim));
    const r = resim(`soba ${ad} ${en}`, () => {
      const k = ag(1);
      ciz(k);
      return motor.parca({ opak: k.bitir(), bolge, en, isik: { ortam: 0.8 } });
    });
    return r && { resim: r, bolge };
  }

  // ----- Hayvan: 2D çizim şişirilip kabartma yapılır, üstüne tüy ekilir -----

  const ALAN = { x: -12, y: -20, en: 124 }; // hayvanın 100 birimlik çizim alanından taşan kısım
  const TUY = { aslan: 0.045, koyun: 0.05, kurbaga: 0, kaplumbaga: 0, fok: 0, penguen: 0.012, fil: 0, ejderha: 0, ordek: 0.018, tavuk: 0.02, zurafa: 0.014, zebra: 0.014, inek: 0.014, kirpi: 0.03 };

  function kabart(cizim) {
    const N = 124;
    const c = document.createElement("canvas");
    c.width = c.height = N;
    const g = c.getContext("2d", { willReadFrequently: true });
    g.drawImage(cizim, 0, 0, N, N);
    const { data } = g.getImageData(0, 0, N, N);
    const dolu = (i) => data[i * 4 + 3] > 120;
    // Poisson denklemi: kenarda sıfır, içeri doğru balon gibi yükselen yüzey
    let h = new Float32Array(N * N);
    for (let tur = 0; tur < 130; tur++)
      for (let y = 1; y < N - 1; y++)
        for (let x = 1; x < N - 1; x++) {
          const i = y * N + x;
          if (dolu(i)) h[i] += 1.85 * ((h[i - 1] + h[i + 1] + h[i - N] + h[i + N] + 1) / 4 - h[i]);
        }
    const enCok = h.reduce((a, b) => Math.max(a, b), 1);
    const bombe = (x, y, X, Y, rx, ry) => Math.sqrt(Math.max(0, 1 - ((x - X) / rx) ** 2 - ((y - Y) / ry) ** 2));
    h = h.map((v, i) => {
      if (!dolu(i)) return 0;
      const x = ((i % N) / N) * ALAN.en + ALAN.x;
      const y = (Math.floor(i / N) / N) * ALAN.en + ALAN.y;
      return Math.sqrt(Math.max(0, v) / enCok) * 0.13 + bombe(x, y, 50, 47, 34, 30) * 0.13 + bombe(x, y, 50, 61, 17, 12) * 0.035;
    });
    for (let tur = 0; tur < 2; tur++) {
      const o = h.slice();
      for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const i = y * N + x; h[i] = (o[i] * 4 + o[i - 1] + o[i + 1] + o[i - N] + o[i + N]) / 8; }
    }
    const oku = (u, v) => h[Math.min(N - 1, Math.round((1 - v) * (N - 1))) * N + Math.min(N - 1, Math.round(u * (N - 1)))];
    const koyu = (u, v) => {
      const i = Math.min(N - 1, Math.round((1 - v) * (N - 1))) * N + Math.min(N - 1, Math.round(u * (N - 1)));
      return data[i * 4] + data[i * 4 + 1] + data[i * 4 + 2] < 150;
    };
    return { N, oku, koyu };
  }

  function hayvan(ad, boy) {
    const en = Math.max(16, Math.round((boy * ALAN.en) / 100));
    const r = resim(`hayvan ${ad} ${en}`, () => {
      const cizim = document.createElement("canvas");
      cizim.width = cizim.height = 512;
      const o = 512 / ALAN.en;
      Hayvanlar.ciz(cizim.getContext("2d"), ad, (50 - ALAN.x) * o, (100 - ALAN.y) * o, 100 * o);
      const { N, oku, koyu } = kabart(cizim);
      const tuyBoyu = TUY[ad] ?? 0.026;
      const yuz = [[37, 47, 9], [63, 47, 9], [50, 57, 9], [50, 65, 8]];
      const yuzey = (f, k) => f.yuzey(N - 1, N - 1, (u, v) => [u, 1 - v, oku(u, 1 - v)], { r: "#ffffff", p: 0.7, s: 9, k }, T(), { cevrim: false });
      const opak = ag(1);
      yuzey(opak, 0);
      let kil = null;
      if (tuyBoyu) {
        kil = ag(1);
        yuzey(kil, (x, y) => {
          const [X, Y] = [x * ALAN.en + ALAN.x, (1 - y) * ALAN.en + ALAN.y];
          const yakin = Math.min(...yuz.map(([a, b, q]) => Math.hypot(X - a, Y - b) / q));
          if (koyu(x, y) && yakin < 1.3) return 0;
          return tuyBoyu * 2 * Math.max(0, Math.min(1, (yakin - 0.85) * 1.6));
        });
        kil = kil.bitir();
      }
      const buyuk = motor.parca({ opak: opak.bitir(), kil, resim: cizim, bolge: [0, 0, 1, 1], en: en * 2, isik: { ortam: 0.35, gunesRenk: [1.15, 1.12, 1.05], dolgu: [0.42, 0.42, 0.45] } });
      // İki kat büyük çizilip küçültülür: tüylerin ve kenarların tırtığı gider
      const c = document.createElement("canvas");
      c.width = c.height = en;
      const g = c.getContext("2d");
      g.imageSmoothingQuality = "high";
      g.drawImage(buyuk, 0, 0, en, en);
      return c;
    });
    return r && { resim: r, x: (ALAN.x - 50) / 100, y: (ALAN.y - 100) / 100, en: ALAN.en / 100 };
  }

  return { manzara, top, soba, hayvan, duraklat, TOP_BOLGE, durum: () => ({ basamak, hareketli, hafif, tam: kurulan?.tam, sure: kurulan?.sure }) };
})();
