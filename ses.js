// KÖZ'ün sesleri. Hepsi tarayıcıda üretilir, ses dosyası yoktur. Motor ses-kiti.js'te (Game-Anything).
// Ses hiçbir bilgiyi tek başına taşımaz: sessiz oynayan da her şeyi ekranda görür.
// © 2026 Mert Atan. Kullanım koşulları LICENSE dosyasında.
const Ses = (() => {
  const MODLAR = ["efekt", "hepsi", "kapali"];
  const kit = window.GAAudio?.create({ storageKey: "koz:ses-ayar", persist: false, volumes: { sfx: 0.5, music: 0.3, amb: 0.4 } });
  const PENTATONIK = [0, 200, 400, 700, 900, 1200, 1400, 1600, 1900, 2100, 2400]; // sent
  const nota = (i) => PENTATONIK[Math.min(PENTATONIK.length - 1, Math.max(0, i))];

  let mod = Kayit.oku("koz:ses");
  if (!MODLAR.includes(mod)) mod = "efekt";
  let yer = { ad: "ev", vakit: "gunduz" };
  let gerilim = 0;
  let dogaZamani = 0;

  // ---------- KÖZ'e özel sesler: (ctx, cikis, t, k) => bitiş zamanı ----------

  function zarf(ctx, cikis, t, tepe, sure, atak = 0.003) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(tepe, t + atak);
    g.gain.exponentialRampToValueAtTime(tepe * 1e-3, t + atak + sure);
    g.connect(cikis);
    return g;
  }
  function ton(ctx, cikis, t, { tur = "sine", bas, son = bas, tepe, sure, atak }) {
    const o = ctx.createOscillator();
    o.type = tur;
    o.frequency.setValueAtTime(bas, t);
    if (son !== bas) o.frequency.exponentialRampToValueAtTime(son, t + sure);
    o.connect(zarf(ctx, cikis, t, tepe, sure, atak));
    o.start(t);
    o.stop(t + sure + 0.1);
  }
  function hisirti(ctx, cikis, t, k, { tur, bas, son = bas, tepe, sure, atak, kaynak = k.noise }) {
    const n = ctx.createBufferSource();
    n.buffer = kaynak;
    n.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = tur;
    f.Q.value = 0.8;
    f.frequency.setValueAtTime(bas, t);
    f.frequency.exponentialRampToValueAtTime(son, t + sure);
    n.connect(f).connect(zarf(ctx, cikis, t, tepe, sure, atak));
    n.start(t, Math.random());
    n.stop(t + sure + (atak || 0) + 0.1);
  }
  const TARIFLER = {
    // Borudan çıkan puf
    ates(ctx, c, t, k) {
      ton(ctx, c, t, { bas: 210 * k.p, son: 70, tepe: 0.7, sure: 0.16 });
      hisirti(ctx, c, t, k, { tur: "lowpass", bas: 1800, son: 300, tepe: 0.5, sure: 0.2 });
      return t + 0.25;
    },
    // Harf topu: tahta ksilofon
    top(ctx, c, t, k) {
      ton(ctx, c, t, { bas: 523 * k.p, tepe: 0.42, sure: 0.3 });
      ton(ctx, c, t, { bas: 2092 * k.p, tepe: 0.1, sure: 0.07 });
      hisirti(ctx, c, t, k, { tur: "bandpass", bas: 2500, tepe: 0.15, sure: 0.02 });
      return t + 0.35;
    },
    // Küle dökülme
    kul(ctx, c, t, k) {
      hisirti(ctx, c, t, k, { tur: "bandpass", bas: 1500, son: 350, tepe: 0.45, sure: 0.4, atak: 0.05 });
      return t + 0.5;
    },
    // Doğa sesleri
    kus(ctx, c, t, k) {
      const adet = 2 + Math.floor(Math.random() * 3);
      for (let i = 0; i < adet; i++)
        ton(ctx, c, t + i * 0.13, { bas: 2300 * k.p, son: 3300 * k.p, tepe: 0.07, sure: 0.09, atak: 0.015 });
      return t + adet * 0.13 + 0.1;
    },
    cirCir(ctx, c, t, k) {
      for (let i = 0; i < 6; i++)
        ton(ctx, c, t + i * 0.06 + (i > 2 ? 0.25 : 0), { bas: 4100 * k.p, tepe: 0.035, sure: 0.035, atak: 0.008 });
      return t + 0.75;
    },
    dalga(ctx, c, t, k) {
      hisirti(ctx, c, t, k, { tur: "lowpass", bas: 500, son: 1100, tepe: 0.32, sure: 2.6, atak: 1.4 });
      return t + 4.2;
    },
    ruzgar(ctx, c, t, k) {
      hisirti(ctx, c, t, k, { tur: "bandpass", bas: 320, son: 620, tepe: 0.35, sure: 2.4, atak: 1.6 });
      return t + 4.2;
    },
    citirti(ctx, c, t, k) {
      for (let i = 0; i < 5; i++)
        hisirti(ctx, c, t + Math.random() * 0.9, k, { tur: "bandpass", bas: 1400 + Math.random() * 1800, tepe: 0.22, sure: 0.02 });
      return t + 1;
    },
    pirilti(ctx, c, t, k) {
      ton(ctx, c, t, { bas: 1046 * k.p, tepe: 0.05, sure: 1.6, atak: 0.3 });
      ton(ctx, c, t + 0.5, { bas: 1568 * k.p, tepe: 0.04, sure: 1.8, atak: 0.3 });
      return t + 2.8;
    },
  };
  if (kit) Object.assign(GAAudio.recipes, TARIFLER);

  const DOGA = { ev: "citirti", orman: "kus", sahil: "dalga", savan: "ruzgar", kar: "ruzgar", ciftlik: "kus", sehir: "ruzgar", bambu: "kus", bahce: "kus", uzay: "pirilti" };
  function dogaSesi() {
    if (yer.vakit === "gece" && DOGA[yer.ad] === "kus") return "cirCir";
    return DOGA[yer.ad] || "ruzgar";
  }

  // ---------- Çalma ----------

  /** gecikme saniye, perde sent. Ses açılamazsa oyun sessizce sürer. */
  function cal(ad, { gecikme = 0, perde = 0, ...ayar } = {}) {
    if (!kit || mod === "kapali") return;
    try {
      const ctx = kit.context();
      if (ctx && ctx.state === "suspended" && document.hidden) return;
      kit.play(ad, { ...ayar, pitchCents: perde, at: ctx ? ctx.currentTime + gecikme : 0 });
    } catch (hata) {
      console.warn("Ses çalınamadı", hata);
    }
  }

  function dogayiSurdur() {
    clearTimeout(dogaZamani);
    if (mod !== "hepsi") return;
    dogaZamani = setTimeout(() => {
      if (!document.hidden) cal(dogaSesi(), { bus: "amb" });
      dogayiSurdur();
    }, 3500 + Math.random() * 4500);
  }

  function muzigiAyarla() {
    if (!kit?.context()) return;
    if (mod === "hepsi") {
      kit.music.start();
      kit.music.intensity(gerilim);
      dogayiSurdur();
    } else {
      kit.music.stop();
      clearTimeout(dogaZamani);
    }
  }

  // Tarayıcı ancak dokunuştan sonra ses açtırır. Tuvalde "click" oluşmadığı için pointerup da dinlenir.
  function ac() {
    if (!kit || mod === "kapali" || kit.context()?.state === "running") return;
    try {
      Promise.resolve(kit.unlock()).then(muzigiAyarla, () => {});
    } catch {
      // Ses yoksa oyun sessiz oynanır.
    }
  }
  if (kit) {
    for (const olay of ["pointerup", "touchend", "click", "keydown"]) addEventListener(olay, ac, true);
    document.addEventListener("visibilitychange", () => {
      const ctx = kit.context();
      if (!ctx) return;
      if (document.hidden) ctx.suspend();
      else if (mod !== "kapali") ctx.resume().catch(() => {});
    });
  }

  function modDegistir() {
    mod = MODLAR[(MODLAR.indexOf(mod) + 1) % MODLAR.length];
    Kayit.yaz("koz:ses", mod);
    kit?.setMuted(mod === "kapali");
    ac();
    muzigiAyarla();
    cal("confirm");
    return mod;
  }
  kit?.setMuted(mod === "kapali");

  return {
    mod: () => mod,
    modDegistir,
    /** Manzara değişince doğa sesi de değişir. */
    yerAyarla: (ad, vakit) => (yer = { ad, vakit }),
    /** 0 rahat, 1 son atış. Atış azaldıkça müziğe bas, ritim ve ezgi eklenir. */
    gerilimAyarla(deger) {
      gerilim = Math.max(0, Math.min(1, deger));
      if (mod === "hepsi" && kit?.context()) kit.music.intensity(gerilim);
    },
    ates: () => cal("ates"),
    topVuruldu: () => cal("top", { vary: false }),
    zincir(adet) {
      for (let i = 0; i < Math.min(adet, 10); i++) cal("top", { gecikme: 0.07 * (i + 1), perde: nota(i + 1), vary: false });
      if (adet >= 3) cal("thud");
    },
    harf: (sira) => cal("top", { perde: nota(sira), gainDb: -7, vary: false }),
    sil: () => cal("tick"),
    hata: () => cal("deny"),
    /** Her harf rengiyle birlikte: yeşil tiz, sarı orta, gri pes. */
    renkler(renkler) {
      const perde = { yesil: 1200, sari: 700, gri: -900 };
      renkler.forEach((renk, i) => cal("top", { gecikme: i * 0.07, perde: perde[renk], gainDb: -4, vary: false }));
      if (renkler.includes("gri")) cal("kul", { gecikme: renkler.length * 0.07 + 0.1 });
    },
    altin: () => cal("success", { gecikme: 0.35 }),
    ekAtis: () => cal("coin", { gecikme: 0.55 }),
    sonAtis: () => cal("warn"),
    bitti: (gecti) => cal(gecti ? "success" : "failure", { replaceStinger: true }),
  };
})();
