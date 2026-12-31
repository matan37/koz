// KÖZ'ün sahnesi: toplar, nişan çizgisi, soba, hayvan ve animasyonlar. Sadece çizer, kural bilmez.
// © 2026 Mert Atan. Kullanım koşulları LICENSE dosyasında.
const Sahne = (() => {
  const RENK = {
    demir: "#2c2629",
    demirAcik: "#40383b",
    unlu: "#c5e5ea",
    unsuz: "#fff3e4",
    bilinen: "#f2b233",
    yok: "#8f8580",
    altin: "#ffc93c",
    kul: "#c9c1bb",
    yazi: "#2b1a16",
    golge: "#0003",
  };
  const YUKSEKLIK = 8.05; // sahnenin yüksekliği, top çapı cinsinden
  const TOP_YARICAPI = 0.465;

  const tuval = document.getElementById("tuval");
  const g = tuval.getContext("2d");
  const olcu = { en: 0, boy: 0, birim: 40, sol: 0, ust: 0, yogunluk: 1 };
  let sonGorunum = null;
  // Vuruş anında kısa donma ve kamera sarsıntısı. Kararı his.js verir.
  const his = createActionFeel();
  const sakin = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let efekt = { kivilcim: null, dusenler: [], parcalar: [], sevinc: 0 };

  const X = (x) => olcu.sol + x * olcu.birim;
  const Y = (y) => olcu.ust + y * olcu.birim;
  const yaziTipi = (boy) => `700 ${boy}px Rubik, system-ui, sans-serif`;

  /** Ekran boyutu değişince çağrılır. Bir topun kaç piksel olacağını burada hesaplarız. */
  function olc() {
    const kutu = tuval.parentElement.getBoundingClientRect();
    if (!kutu.width || !kutu.height) return;
    const yogunluk = Math.min(3, window.devicePixelRatio || 1);
    tuval.width = Math.round(kutu.width * yogunluk);
    tuval.height = Math.round(kutu.height * yogunluk);
    g.setTransform(yogunluk, 0, 0, yogunluk, 0, 0);
    olcu.yogunluk = yogunluk;
    olcu.en = kutu.width;
    olcu.boy = kutu.height;
    olcu.birim = Math.min(olcu.en / SUTUN, olcu.boy / YUKSEKLIK);
    olcu.sol = (olcu.en - olcu.birim * SUTUN) / 2;
    olcu.ust = olcu.boy - olcu.birim * YUKSEKLIK;
    ciz();
  }

  /** Ekrandaki noktayı namluya göre oyun birimine çevirir (y yukarı doğru artar). */
  function namluyaGore(ekranX, ekranY) {
    const kutu = tuval.getBoundingClientRect();
    return {
      x: (ekranX - kutu.left - olcu.sol) / olcu.birim - NAMLU.x,
      y: NAMLU.y - (ekranY - kutu.top - olcu.ust) / olcu.birim,
    };
  }

  function daire(x, y, yaricap, renk) {
    g.beginPath();
    g.arc(x, y, yaricap, 0, Math.PI * 2);
    g.fillStyle = renk;
    g.fill();
  }

  function halka(x, y, yaricap, kalinlik, renk) {
    g.beginPath();
    g.arc(x, y, yaricap, 0, Math.PI * 2);
    g.lineWidth = kalinlik;
    g.strokeStyle = renk;
    g.stroke();
  }

  function kutu(x, y, en, boy, yaricap, renk) {
    g.beginPath();
    if (g.roundRect) g.roundRect(x, y, en, boy, yaricap);
    else g.rect(x, y, en, boy); // eski tarayıcı: köşeler düz kalır
    g.fillStyle = renk;
    g.fill();
  }

  function yaziYaz(metin, x, y, boy, renk) {
    g.font = yaziTipi(boy);
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = renk;
    g.fillText(metin, x, y);
  }

  function topCiz(top, x, y, { bilinenler, yoklar }, hedefMi) {
    const b = olcu.birim;
    const yaricap = b * TOP_YARICAPI;
    const yok = yoklar.has(top.harf);
    let renk = UNLULER.includes(top.harf) ? RENK.unlu : RENK.unsuz;
    if (yok) renk = RENK.yok;
    else if (bilinenler.has(top.harf)) renk = RENK.bilinen;
    daire(x + b * 0.05, y + b * 0.07, yaricap, RENK.golge);
    const resim = Gorsel3D.top(renk, Boolean(top.halkali), yaricap * olcu.yogunluk);
    if (resim) {
      const r = yaricap * Gorsel3D.TOP_BOLGE;
      g.drawImage(resim, x - r, y - r, r * 2, r * 2);
    } else daire(x, y, yaricap, renk);
    if (top.halkali && !resim) {
      halka(x, y, yaricap, b * 0.085, RENK.demir);
      halka(x, y, yaricap - b * 0.015, b * 0.05, RENK.altin);
    }
    if (hedefMi) halka(x, y, yaricap + b * 0.03, 3, "#fff");
    yaziYaz(top.harf.toLocaleUpperCase("tr"), x, y + b * 0.03, b * 0.5, yok ? "#fff" : RENK.yazi);
  }

  function cerceveCiz() {
    const en = olcu.birim * SUTUN;
    g.fillStyle = "#1c151859"; // manzara arkada kalsın, toplar öne çıksın
    g.fillRect(olcu.sol, 0, en, olcu.boy);
    g.fillStyle = RENK.demir;
    g.fillRect(olcu.sol - 6, 0, 6, olcu.boy);
    g.fillRect(olcu.sol + en, 0, 6, olcu.boy);
    g.fillRect(olcu.sol - 6, Math.max(0, olcu.ust - 6), en + 12, 6);
  }

  function nisanCiz(yol, nisanAliyor) {
    g.save();
    g.setLineDash([2, olcu.birim * 0.24]);
    g.lineCap = "round";
    g.lineWidth = nisanAliyor ? 5 : 3.5;
    g.strokeStyle = nisanAliyor ? "#fff" : "#ffffffb0";
    g.beginPath();
    yol.noktalar.forEach(({ x, y }) => g.lineTo(X(x), Y(y)));
    g.stroke();
    g.restore();
  }

  /** 3D soba parçasını, tabanının ortası (x, y) olacak şekilde çizer. 3D yoksa false döner. */
  function parcaCiz(ad, x, y) {
    const b = olcu.birim;
    const parca = Gorsel3D.soba(ad, b * olcu.yogunluk);
    if (!parca) return false;
    const [sol, alt, sag, ust] = parca.bolge;
    g.drawImage(parca.resim, x + sol * b, y - ust * b, (sag - sol) * b, (ust - alt) * b);
    return true;
  }

  function boruCiz() {
    const b = olcu.birim;
    const parlaklik = g.createLinearGradient(-b * 0.3, 0, b * 0.3, 0);
    parlaklik.addColorStop(0, "#1f1a1c");
    parlaklik.addColorStop(0.35, "#75686d");
    parlaklik.addColorStop(1, RENK.demir);
    g.fillStyle = parlaklik;
    g.fillRect(-b * 0.27, -b * 0.75, b * 0.54, b);
    g.fillStyle = RENK.demirAcik;
    g.fillRect(-b * 0.34, -b * 0.8, b * 0.68, b * 0.16);
  }

  function sobaCiz({ aci, atis, kulSayisi }) {
    const b = olcu.birim;
    const x = X(NAMLU.x);
    // Boru, nişan açısına döner
    g.save();
    g.translate(x, Y(NAMLU.y + 0.25));
    g.rotate(Math.PI / 2 - aci);
    if (!parcaCiz("boru", 0, 0)) boruCiz();
    g.restore();
    // Soba ve kalan atış
    if (!parcaCiz("govde", x, Y(8.05))) {
      kutu(x - b * 1.5, Y(7.25), b * 3, b * 0.9, [b * 0.3, b * 0.3, 0, 0], RENK.demir);
      kutu(x - b * 1.3, Y(7.4), b * 2.6, b * 0.52, 6, "#5e1d10");
    }
    const boy = Math.max(14, b * 0.36);
    yaziYaz(`${atis} atış`, x, Y(7.67), boy, atis && atis <= 2 ? RENK.altin : "#fff"); // son atışlar sarı yanar
    // Kül kovası, harf geldikçe tepesi yükselir
    if (!parcaCiz("kova", X(6.775), Y(8.05))) kutu(X(5.75), Y(7.3), b * 2.05, b * 0.85, [6, 6, 0, 0], RENK.demir);
    if (kulSayisi) {
      const doluluk = Math.min(1, kulSayisi / KUL_SINIRI);
      g.beginPath();
      g.ellipse(X(6.77), Y(7.32), b * (0.3 + 0.6 * doluluk), b * (0.06 + 0.18 * doluluk), 0, Math.PI, 0);
      g.fillStyle = RENK.kul;
      g.fill();
    }
    yaziYaz(`Kül ${kulSayisi}`, X(6.77), Y(7.75), boy, "#fff");
  }

  function hayvanCiz({ hayvan }) {
    const ziplama = Math.abs(Math.sin(efekt.sevinc * Math.PI * 2)) * 0.35;
    const [x, y, boy] = [X(1.2), olcu.boy + olcu.birim * (0.05 - ziplama), olcu.birim * 2.05];
    const kabartma = Gorsel3D.hayvan(hayvan, boy * olcu.yogunluk);
    if (kabartma) g.drawImage(kabartma.resim, x + kabartma.x * boy, y + kabartma.y * boy, kabartma.en * boy, kabartma.en * boy);
    else Hayvanlar.ciz(g, hayvan, x, y, boy);
  }

  function efektleriCiz(gorunum) {
    for (const { top, x, y } of efekt.dusenler) topCiz(top, x, y, gorunum, false);
    if (efekt.kivilcim) {
      const { x, y } = efekt.kivilcim;
      daire(x, y, olcu.birim * 0.17, RENK.altin);
      daire(x, y, olcu.birim * 0.08, "#fff");
    }
    for (const { x, y, gorunurluk } of efekt.parcalar) {
      g.globalAlpha = Math.max(0, gorunurluk);
      daire(x, y, olcu.birim * 0.06, RENK.altin);
    }
    g.globalAlpha = 1;
  }

  /** gorunum: { toplar, bilinenler, yoklar, atis, kulSayisi, aci, nisanAliyor, yol, hayvan } */
  function ciz(gorunum = sonGorunum) {
    sonGorunum = gorunum;
    if (!gorunum || !olcu.en) return;
    g.clearRect(0, 0, olcu.en, olcu.boy);
    const { x: kayma, zoom } = his.camera(performance.now(), sakin);
    g.save();
    g.translate(olcu.en / 2 + kayma, olcu.boy / 2);
    g.scale(zoom, zoom);
    g.translate(-olcu.en / 2, -olcu.boy / 2);
    cerceveCiz();
    const { yol, nisanAliyor } = gorunum;
    for (const top of gorunum.toplar) {
      const { x, y } = topKonumu(top);
      topCiz(top, X(x), Y(y), gorunum, nisanAliyor && yol?.hedef === top);
    }
    if (yol) nisanCiz(yol, nisanAliyor);
    sobaCiz(gorunum);
    hayvanCiz(gorunum);
    efektleriCiz(gorunum);
    g.restore();
  }

  /** Süre boyunca her karede kare(0..1) çağırır ve sahneyi yeniler. */
  function oynat(sure, kare) {
    return new Promise((bitti) => {
      const basla = his.actor("sahne", performance.now()).time;
      // Sekme arka plana geçerse kareler durur. Oyun takılmasın diye bir de süre sınırı var.
      const sinir = setTimeout(sonlandir, sure + 400);
      let sonlandi = false;
      function sonlandir() {
        if (sonlandi) return;
        sonlandi = true;
        clearTimeout(sinir);
        bitti();
      }
      function adim(simdi) {
        if (sonlandi) return;
        Gorsel3D.duraklat();
        const t = Math.min(1, Math.max(0, (his.actor("sahne", simdi).time - basla) / sure));
        kare(t);
        ciz();
        if (t < 1) requestAnimationFrame(adim);
        else sonlandir();
      }
      requestAnimationFrame(adim);
    });
  }

  /** Tuvaldeki noktanın ekrandaki yeri. Piksel efektleri ayrı tuvalde oynar. */
  function ekranda(x, y) {
    const kutu = tuval.getBoundingClientRect();
    return { x: kutu.left + x, y: kutu.top + y };
  }

  async function kivilcimUcur(yol) {
    const { aci } = sonGorunum;
    const agiz = ekranda(
      X(NAMLU.x) + Math.cos(aci) * olcu.birim * 0.8,
      Y(NAMLU.y + 0.25) - Math.sin(aci) * olcu.birim * 0.8,
    );
    Pikseller.atesEdildi(agiz.x, agiz.y, aci);
    const noktalar = yol.noktalar.map(({ x, y }) => ({ x: X(x), y: Y(y) }));
    const mesafeler = [0];
    for (let i = 1; i < noktalar.length; i++) {
      const parca = Math.hypot(noktalar[i].x - noktalar[i - 1].x, noktalar[i].y - noktalar[i - 1].y);
      mesafeler.push(mesafeler[i - 1] + parca);
    }
    const toplam = mesafeler[mesafeler.length - 1];
    await oynat(Math.max(80, Math.min(650, toplam * 0.9)), (t) => {
      const gidilen = t * toplam;
      let i = 1;
      while (i < mesafeler.length - 1 && mesafeler[i] < gidilen) i++;
      const oran = (gidilen - mesafeler[i - 1]) / (mesafeler[i] - mesafeler[i - 1] || 1);
      const [a, b] = [noktalar[i - 1], noktalar[i]];
      efekt.kivilcim = { x: a.x + (b.x - a.x) * oran, y: a.y + (b.y - a.y) * oran };
    });
    efekt.kivilcim = null;
    const [onceki, varis] = noktalar.slice(-2);
    const vurulan = ekranda(varis.x, varis.y);
    Pikseller.topVuruldu(vurulan.x, vurulan.y, Math.atan2(varis.y - onceki.y, varis.x - onceki.x));
  }

  /** İlk top vurulan, diğerleri bağı kopanlar. Hepsi aşağı, oyuncunun eline düşer. */
  async function toplariDusur(toplar) {
    const b = olcu.birim;
    const baslangic = toplar.map((top, i) => {
      const { x, y } = topKonumu(top);
      return { top, x: X(x), y: Y(y), gecikme: i ? Math.random() * 0.15 : 0, savrulma: (Math.random() - 0.5) * b };
    });
    const { x: merkezX, y: merkezY } = baslangic[0];
    if (baslangic.length > 1) Pikseller.zincirKoptu(baslangic.map(({ x, y }) => ekranda(x, y)));
    const zincir = toplar.length - 1;
    const simdi = performance.now();
    his.contact({ owners: ["sahne"], hitStopMs: Math.min(110, 35 + zincir * 20) }, simdi);
    his.focus({ pixels: Math.min(9, 2 + zincir * 1.8), zoom: 1 + Math.min(0.035, zincir * 0.008), duration: 220 + zincir * 30 }, simdi);
    const parcalar = Array.from({ length: 12 }, (_, i) => ({ aci: i * 0.52, hiz: b * (1 + Math.random()) }));
    await oynat(560, (t) => {
      efekt.dusenler = baslangic.map(({ top, x, y, gecikme, savrulma }) => {
        const z = Math.max(0, (t - gecikme) / (1 - gecikme));
        return { top, x: x + savrulma * z, y: y - b * 0.8 * z + (olcu.boy - y + b * 1.8) * z * z };
      });
      efekt.parcalar = parcalar.map(({ aci, hiz }) => ({
        x: merkezX + Math.cos(aci) * hiz * t,
        y: merkezY + Math.sin(aci) * hiz * t,
        gorunurluk: 1 - t * 1.6,
      }));
    });
    efekt = { ...efekt, kivilcim: null, dusenler: [], parcalar: [] };
  }

  /** Güzel kelimede hayvan iki kez zıplar. */
  async function hayvanSevin() {
    const { x, y } = ekranda(X(1.2), olcu.boy - olcu.birim);
    Pikseller.guzelKelime(x, y);
    await oynat(700, (t) => (efekt.sevinc = t));
    efekt.sevinc = 0;
    ciz();
  }

  /** Gri harfler küle düşünce kovadan duman çıkar. */
  function kulTuttur() {
    const { x, y } = ekranda(X(6.77), Y(7.3));
    Pikseller.kuleGitti(x, y);
  }

  return { kulTuttur, tuval, olc, ciz, namluyaGore, kivilcimUcur, toplariDusur, hayvanSevin };
})();
