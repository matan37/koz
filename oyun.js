(() => {
  const $ = (id) => document.getElementById(id);
  const buyuk = (metin) => metin.toLocaleUpperCase("tr");
  const bekle = (ms) => new Promise((bitti) => setTimeout(bitti, ms));
  const sakin = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const BOLUM_SAYISI = ALTIN_KELIMELER.length;
  const EN_UZUN_KELIME = 12;
  const YILDIZ =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 2l3 7 7 .6-5.4 4.8 1.7 7.2L12 17.6 5.7 21.6l1.7-7.2L2 9.6 9 9z"/></svg>';

  const SAAT =
    '<svg class="saat" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 8v5l3 2M9 2h6"/></svg>';

  const HATALAR = {
    kisa: () => "En az 3 harf seç.",
    "sozlukte-yok": (kelime) => `${buyuk(kelime)} sözlükte yok.`,
    tekrar: () => "Bu kelimeyi zaten kullandın.",
  };

  const { oku, yaz } = Kayit;
  const SITE = "https://matan37.github.io/koz/";

  const ilerlemeOku = (bolum) => ilerlemeTemizle(oku("koz:ilerleme")?.[bolum]);
  function ilerlemeYaz(bolum, kayit) {
    const hepsi = oku("koz:ilerleme");
    yaz("koz:ilerleme", { ...(hepsi && typeof hepsi === "object" ? hepsi : {}), [bolum]: kayit });
  }
  const seriOku = () => {
    const kayit = oku("koz:seri");
    return kayit && Number.isInteger(kayit.seri) ? kayit : undefined;
  };
  const paraOku = () => paraTemizle(oku("koz:para"));
  const rozetleriOku = () => rozetTemizle(oku("koz:rozetler"));
  const ipucularOku = () => {
    const kayit = oku("koz:ipucular");
    return kayit && typeof kayit === "object" ? kayit : {};
  };
  const bugun = () => gunNumarasi(new Date());
  const bolumAcik = (bolum) => bolum === 1 || ilerlemeOku(bolum - 1).g || ilerlemeOku(bolum).d > 0;

  let oyun;
  let toplar = [];
  let secili = [];
  let jokerHarfi = {};
  let mesgul = false;
  let aci = Math.PI / 2;
  let nisanAliyor = false;

  const altinBul = ({ bolum, gun }) =>
    gun ? GUNUN_KELIMELERI[gununSirasi(gun, GUNUN_KELIMELERI.length)] : ALTIN_KELIMELER[bolum - 1];
  const toplariKur = (o) => (o.gun ? gunlukKur(o.gun, altinBul(o)) : bolumKur(o.bolum, altinBul(o), o.ozel));

  function yeniOyun({ bolum = null, gun = null }) {
    const altin = altinBul({ bolum, gun });
    const ozel = !gun;
    return {
      bolum,
      gun,
      ozel,
      kalanToplar: toplariKur({ bolum, gun, ozel }).map((top) => top.id),
      el: [],
      kul: [],
      kelimeler: [],
      atis: baslangicAtisi(altin.length),
      altinAtisi: 0,
      combo: 0,
      comboPuani: 0,
      puan: 0,
      asama: "av",
      kulKelimesi: "",
      hediye: false,
      deneme: 0,
      sure: bolumSuresi(bolum),
      alinan: false,
      kazanc: 0,
    };
  }

  const altin = () => altinBul(oyun);
  const temaSirasi = () => (oyun.gun ? ((oyun.gun * 7) % 30) + 1 : oyun.bolum);
  const hedef = () => (oyun.gun ? GUNLUK_HEDEF : hedefPuan(oyun.bolum));
  const buldu = () => oyun.kelimeler.includes(altin());
  const sureli = () => bolumSuresi(oyun.bolum) > 0;
  const sureBitti = () => sureli() && oyun.sure <= 0;
  const kelimeninAtisi = (harfler) => (sureBitti() ? 0 : ekAtis(harfler));
  const eldekiHarfler = () => (oyun.asama === "kul" ? oyun.kul.map((harf) => ({ harf, taze: true })) : oyun.el);
  const seciliHarfler = () => {
    const harfler = eldekiHarfler();
    return secili.map((i) => (harfler[i].harf === JOKER ? { ...harfler[i], harf: jokerHarfi[i] } : harfler[i]));
  };
  function dokum() {
    const kalan = new Set(oyun.kalanToplar);
    return puanDokumu({
      toplanan: toplariKur(oyun)
        .filter((top) => !kalan.has(top.id))
        .map((top) => top.harf),
      comboPuani: oyun.comboPuani,
      kelimeler: oyun.kelimeler,
      altin: altin(),
      atis: oyun.atis,
      avBitti: oyun.asama !== "av",
      kulKelimesi: oyun.kulKelimesi,
    });
  }
  const toplamPuan = () => dokum().toplam;
  const yildizDurumu = () =>
    yildizlar({
      puan: toplamPuan(),
      hedef: hedef(),
      buldu: buldu(),
      kulKelimesi: oyun.kulKelimesi,
      altinAtisi: oyun.altinAtisi,
    });

  function harfBilgisi() {
    const bilinenler = new Set();
    const yoklar = new Set();
    for (const kelime of oyun.kelimeler) {
      renklendir(kelime, altin()).forEach((renk, i) => (renk === "gri" ? yoklar : bilinenler).add(kelime[i]));
    }
    for (const harf of bilinenler) yoklar.delete(harf);
    return { bilinenler, yoklar };
  }

  function eskiKaydiCevir(kayit) {
    if (!kayit || !Array.isArray(kayit.toplar) || !Array.isArray(kayit.soz)) return kayit;
    return {
      bolum: kayit.lv,
      kalanToplar: kayit.toplar.map((top) => top.id),
      el: kayit.el.map((harf) => ({ harf, taze: true })),
      kul: kayit.kul,
      kelimeler: kayit.soz.map((soz) => soz.w),
      atis: kayit.atis,
      puan: kayit.puan,
      asama: kayit.faz,
      kulKelimesi: kayit.kulBest,
      hediye: kayit.hediye,
      deneme: 1,
    };
  }

  function kaydiDogrula(ham) {
    let k;
    try {
      k = eskiKaydiCevir(ham);
    } catch {
      return null;
    }
    const sayiMi = (deger, enCok) => Number.isInteger(deger) && deger >= 0 && deger <= enCok;
    const harfMi = (harf) => typeof harf === "string" && Object.hasOwn(HARF_PUANI, harf);
    if (!k) return null;
    const gunlukMu = k.gun !== undefined && k.gun !== null;
    if (gunlukMu ? !sayiMi(k.gun, 100000) || k.gun < 1 : !sayiMi(k.bolum, BOLUM_SAYISI) || k.bolum < 1) return null;
    const kimlik = { bolum: gunlukMu ? null : k.bolum, gun: gunlukMu ? k.gun : null, ozel: !gunlukMu && k.ozel === true };
    if (![k.kalanToplar, k.el, k.kul, k.kelimeler].every(Array.isArray)) return null;
    const topSayisi = toplariKur(kimlik).length;
    const tamam =
      k.kalanToplar.every((id) => sayiMi(id, topSayisi - 1)) &&
      k.el.length <= EL_SINIRI &&
      k.el.every((h) => h && harfMi(h.harf) && typeof h.taze === "boolean") &&
      k.kul.length <= KUL_SINIRI &&
      k.kul.every((harf) => harfMi(harf) && harf !== JOKER) &&
      k.kelimeler.every((kelime) => typeof kelime === "string" && SOZLUK.has(kelime)) &&
      sayiMi(k.atis, 200) &&
      sayiMi(k.puan, 100000) &&
      ["av", "kul", "son"].includes(k.asama);
    if (!tamam) return null;
    const kulTamam = SOZLUK.has(k.kulKelimesi) && kurulabilir(k.kulKelimesi, k.kul);
    return {
      ...kimlik,
      kalanToplar: k.kalanToplar,
      el: k.el,
      kul: k.kul,
      kelimeler: k.kelimeler,
      atis: k.atis,
      altinAtisi: sayiMi(k.altinAtisi, 200) ? k.altinAtisi : k.atis,
      combo: sayiMi(k.combo, 200) ? k.combo : 0,
      comboPuani: sayiMi(k.comboPuani, 10000) ? k.comboPuani : 0,
      puan: k.puan,
      asama: k.asama,
      kulKelimesi: kulTamam ? k.kulKelimesi : "",
      hediye: k.hediye === true,
      deneme: sayiMi(k.deneme, 100000) ? k.deneme : 1,
      sure: Number.isFinite(k.sure) && k.sure >= 0 && k.sure <= bolumSuresi(kimlik.bolum) ? k.sure : bolumSuresi(kimlik.bolum),
      alinan: k.alinan === true,
      kazanc: sayiMi(k.kazanc, 1000) ? k.kazanc : 0,
    };
  }

  function kaydet() {
    oyunuYaz();
    yaz("koz:zaman", Date.now());
  }
  function oyunuYaz() {
    oyun.puan = toplamPuan();
    yaz(oyun.gun ? "koz:gun" : "koz:oyun", oyun);
    yaz("koz:son", oyun.gun ? "gun" : "bolum");
  }

  function siradakiBolum() {
    let bolum = 1;
    while (bolum < BOLUM_SAYISI && ilerlemeOku(bolum).g) bolum++;
    return bolum;
  }

  function gunlukKaydi() {
    const kayit = kaydiDogrula(oku("koz:gun"));
    return kayit && kayit.gun === bugun() ? kayit : null;
  }
  const gunluguAc = () => oyunuAc(gunlukKaydi() || yeniOyun({ gun: Math.max(1, bugun()) }));

  function bolumeDon(sessiz = false) {
    const kayit = kaydiDogrula(oku("koz:oyun"));
    oyunuAc(kayit && !kayit.gun ? kayit : yeniOyun({ bolum: siradakiBolum() }), sessiz);
  }

  function oyunuAc(yeni, sessiz = false) {
    oyun = yeni;
    const kalan = new Set(oyun.kalanToplar);
    toplar = toplariKur(oyun).filter((top) => kalan.has(top.id));
    secili = [];
    aci = Math.PI / 2;
    nisanAliyor = false;
    bitirOnayi = 0;
    if (sessiz) oyunuYaz();
    else kaydet();
    manzarayiCiz();
    ciz();
    ipucuGoster();
  }

  const KAYIT_YERI = {
    tarayici: "İlerlemen sadece bu tarayıcıda duruyor. Başka telefonda ya da tarayıcıda sürdürmek için kodunu al.",
    yok: "Dikkat: bu pencere kayıt tutmuyor, kapatınca ilerlemen gider. Oyunu Safari ya da Chrome'da aç.",
  };

  async function koduKopyala() {
    const kod = kayitKoduYap(oku("koz:ilerleme"), seriOku(), paraOku(), rozetleriOku(), BOLUM_SAYISI);
    $("kod").value = kod;
    try {
      await navigator.clipboard.writeText(kod);
      $("kodDurum").textContent = "Kod kopyalandı. Kendine mesaj at, öbür yerde buraya yapıştır.";
    } catch {
      $("kod").select();
      $("kodDurum").textContent = "Kodun kutuda, seçip kopyala.";
    }
  }

  function koduYukle() {
    const gelen = kayitKoduCoz($("kod").value, BOLUM_SAYISI);
    if (!gelen) {
      $("kodDurum").textContent = "Bu kod eksik ya da hatalı. Tamamını yapıştırdığından emin ol.";
      return;
    }
    yaz("koz:ilerleme", ilerlemeBirlestir(oku("koz:ilerleme"), gelen.ilerleme, BOLUM_SAYISI));
    yaz("koz:para", paraBirlestir(paraOku(), gelen.para));
    const seri = seriBirlestir(seriOku(), gelen.seri);
    if (seri) yaz("koz:seri", seri);
    yaz("koz:rozetler", rozetBirlestir(rozetleriOku(), gelen.rozetler));
    ogreticiyiYaz("bitti");
    eskiRozetleriVer();
    if (!oyun.gun && (!oyun.deneme || oyun.asama === "son")) oyunuAc(yeniOyun({ bolum: siradakiBolum() }));
    else kaydet();
    $("kod").value = "";
    bolumleriCiz();
    ciz();
    $("kodDurum").textContent = `Yüklendi! Sıradaki bölümün: ${siradakiBolum()}.`;
  }

  let ipucuZamani;
  function ipucuGoster(metin = ipucuMetni(), gecici = false) {
    clearTimeout(ipucuZamani);
    $("ipucu").textContent = metin;
    $("ipucu").className = ogreticiMetni() ? "ogretici" : "";
    if (gecici) ipucuZamani = setTimeout(() => ipucuGoster(), 2600);
  }

  function ipucuMetni() {
    const ders = ogreticiMetni();
    if (ders) return ders;
    if (oyun.asama === "kul") {
      if (oyun.hediye) return "Külünden kelime çıkmıyordu, sana K, Ü, L hediye. Son bir kelime kur.";
      return "Son iş: küldeki harflerden en puanlı kelimeyi kur, sonra Bitir.";
    }
    if (oyun.asama === "son") {
      if (buldu()) return `Altın kelimeyi buldun: ${buyuk(altin())}!`;
      if (oyun.gun) return `Günün altın kelimesi ${buyuk(altin())} idi. Yarın yenisi var.`;
      if (ilerlemeOku(oyun.bolum).g) return "Bu sefer altın kelimeyi bulamadın ama bölümü daha önce geçmiştin.";
      const yardim = yardimHarfSayisi(oyun.deneme + 1) > yardimHarfSayisi(oyun.deneme);
      return `Bölümü geçemedin, altın kelimeyi bulman gerek. ${yardim ? "Yeni denemende bir harf hediye!" : "Tekrar dene!"}`;
    }
    if (buldu() && oyun.atis) {
      return `Altın kelime tamam! Atmaya devam et ya da Bitir: kalan ${oyun.atis} atış +${kalanAtisOdulu(oyun.atis)} puan.`;
    }
    if (sureBitti()) return "Süre bitti, artık atış yok. Elindekilerle kelime kur ya da Bitir.";
    if (!oyun.atis) {
      const alabilir = !magazaEngeli("atis");
      return `Atışın bitti. Kelime kur, ${alabilir ? "mağazadan atış al" : "elindekileri kullan"} ya da Bitir.`;
    }
    if (sureli() && !oyun.deneme) {
      return `Süreli bölüm: atışlar için ${oyun.sure / 60} dakikan var. Süre ilk atışınla başlar.`;
    }
    const rakip = meydan();
    if (rakip && !oyun.el.length && !oyun.kelimeler.length) return `Arkadaşın burada ${rakip.puan} puan yaptı. Geç bakalım!`;
    if (oyun.kelimeler.length) return "Sarı ve yeşiller altın kelimede var, elinde kaldı. Onlarla yeni kelimeler yaz!";
    if (!oyun.el.length && oyun.gun) return "Günün oyunu: herkese aynı toplar, tek hak. Nişan al, bırak!";
    if (!oyun.el.length && hediyeHarfSayisi()) return "Hediye: altın kelimenin başı yukarıda açıldı. Bu sefer olacak!";
    if (!oyun.el.length && toplar.some((top) => top.bomba)) return "Fitilli top bomba: vurursan komşularını da düşürür.";
    if (!oyun.el.length && toplar.some((top) => top.harf === JOKER)) return "Yıldızlı topu vur: joker, istediğin harfin yerine geçer.";
    if (!oyun.el.length) return "Sürükleyip nişan al, bırakınca ateş eder. Halkalı toplar altın kelimeden.";
    if (oyun.el.length < 4) return "Harf eline düştü. Birkaç tane daha topla.";
    return "Şimdi alttaki harflere dokunup kelime kur, Onayla.";
  }

  function degerMetni() {
    const harfler = seciliHarfler();
    const kulde = oyun.asama === "kul";
    if (harfler.length >= EN_KISA_KELIME) {
      const puan = tamPuan(harfler.map(({ harf }) => harf).join(""));
      const ek = kulde ? 0 : kelimeninAtisi(harfler);
      const carpan = uzunlukCarpani(harfler.length);
      return `${puan / carpan} × ${carpan} = ${puan} puan${ek ? `, +${ek} atış` : ""}`;
    }
    if (kulde && oyun.kulKelimesi) return `Kül kelimen: ${buyuk(oyun.kulKelimesi)}, ${tamPuan(oyun.kulKelimesi)} puan`;
    return eldekiHarfler().length ? "En az 3 harf seç." : "Elin boş. Harf vur.";
  }

  function ciz() {
    const bilgi = harfBilgisi();
    skoruYaz(toplamPuan());
    sureyiCiz();
    $("combo").hidden = oyun.combo < 2 || oyun.asama !== "av";
    $("combo").textContent = `Combo ×${comboCarpani(oyun.combo)}`;
    $("jeton").textContent = bakiye(paraOku());
    sesDurumunuGuncelle();
    $("bolumSec").textContent = oyun.gun ? "Günlük" : `Bölüm ${oyun.bolum}`;
    const gunlukBekliyor = !oyun.gun && gunlukKaydi()?.asama !== "son";
    $("bolumSec").className = gunlukBekliyor ? "bekliyor" : "";
    $("oyna").hidden = oyun.asama === "son";
    $("son").hidden = oyun.asama !== "son";
    yuvalariCiz();
    eliCiz(bilgi);
    if (oyun.asama === "son") sonucuCiz();
    sahneyiCiz(bilgi);
    if (!mesgul && ogreticiMetni()) ipucuGoster();
  }

  let gorunenPuan = 0;
  let gorunenOyun = null;
  let skorIstegi = 0;
  function skoruYaz(yeni) {
    cancelAnimationFrame(skorIstegi);
    const eski = gorunenPuan;
    const rakip = meydan();
    const yazdir = (puan) => {
      gorunenPuan = puan;
      $("skor").innerHTML = `<b>${puan} puan</b><small>${rakip ? `rakip ${rakip.puan}` : `hedef ${hedef()}`}</small>`;
    };
    const ayniOyun = gorunenOyun === oyun;
    gorunenOyun = oyun;
    $("skor").setAttribute("aria-label", `${yeni} puan, hedef ${hedef()}${rakip ? `, arkadaşının puanı ${rakip.puan}` : ""}. Kelimelerini görmek için dokun.`);
    if (sakin || document.hidden || yeni <= eski || !ayniOyun) return yazdir(yeni);
    const basla = performance.now();
    const adim = (simdi) => {
      const t = Math.min(1, Math.max(0, (simdi - basla) / 500));
      yazdir(Math.round(eski + (yeni - eski) * (1 - (1 - t) ** 3)));
      if (t < 1) skorIstegi = requestAnimationFrame(adim);
    };
    yazdir(eski);
    skorIstegi = requestAnimationFrame(adim);
  }

  function sesDurumunuGuncelle() {
    const { yer, vakit } = Manzara.tema(temaSirasi());
    Ses.yerAyarla(yer.ad, vakit.ad);
    const rahat = buldu() || oyun.asama !== "av";
    Ses.gerilimAyarla(rahat ? 0.4 : 1 - oyun.atis / baslangicAtisi(altin().length));
  }

  const SES_YAZISI = { efekt: "Ses: sadece efekt", hepsi: "Ses: efekt ve müzik", kapali: "Ses kapalı" };
  function sesDugmesiniCiz() {
    const cizgi = {
      efekt: '<path d="M16 9.5a4 4 0 0 1 0 5"/>',
      hepsi: '<path d="M16 9.5a4 4 0 0 1 0 5M18.8 6.5a8 8 0 0 1 0 11"/>',
      kapali: '<path d="M16.5 9.5l5 5M21.5 9.5l-5 5"/>',
    }[Ses.mod()];
    $("ses").innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9.5v5h4l5 4.5v-14l-5 4.5z"/>${cizgi}</svg>`;
    $("ses").setAttribute("aria-label", `${SES_YAZISI[Ses.mod()]}. Değiştirmek için dokun.`);
  }

  const manzarayiCiz = () => Manzara.ciz($("arka"), temaSirasi());

  function sahneyiCiz(bilgi = harfBilgisi()) {
    const atabilir = oyun.asama === "av" && oyun.atis > 0 && !mesgul;
    $("parmak").hidden = !(atabilir && ogreticiAdimi() === 1 && !nisanAliyor);
    Sahne.ciz({
      ...bilgi,
      toplar,
      aci,
      nisanAliyor,
      atis: oyun.atis,
      kulSayisi: oyun.kul.length,
      hayvan: Manzara.tema(temaSirasi()).hayvan,
      yol: atabilir ? atisYolu(toplar, aci) : null,
    });
  }

  function hediyeHarfSayisi() {
    if (oyun.gun || oyun.asama === "son") return 0;
    const { d, g } = ilerlemeOku(oyun.bolum);
    return g ? 0 : yardimHarfSayisi(oyun.deneme || d + 1);
  }

  function alinanIpucu() {
    const sira = oyun.gun ? undefined : ipucularOku()[oyun.bolum];
    return Number.isInteger(sira) && sira >= 0 && sira < altin().length ? sira : -1;
  }

  function acilanHarfler() {
    const acilan = Array(altin().length).fill("");
    for (const kelime of oyun.kelimeler) {
      renklendir(kelime, altin()).forEach((renk, i) => {
        if (renk === "yesil") acilan[i] = kelime[i];
      });
    }
    return acilan;
  }

  const acilacakYuva = () => acilanHarfler().findLastIndex((harf, i) => !harf && i >= hediyeHarfSayisi());

  function yuvalariCiz() {
    const acilan = acilanHarfler();
    const hediye = hediyeHarfSayisi();
    const alinan = alinanIpucu();
    $("yuvalar").innerHTML = acilan
      .map((harf, i) => `<b class="${harf ? "yesil" : ""}">${buyuk(harf || (i < hediye || i === alinan ? altin()[i] : ""))}</b>`)
      .join("");
  }

  function eliCiz({ bilinenler }) {
    const harfler = eldekiHarfler();
    $("kelime").hidden = !secili.length;
    $("kelimelerim").hidden = secili.length > 0;
    $("kelimelerim").innerHTML = oyun.kelimeler.length
      ? [...oyun.kelimeler]
          .reverse()
          .map((k) => `<span class="${k === altin() ? "altinKelime" : ""}">${buyuk(k)} <b>${kelimeKazanci(k)}</b></span>`)
          .join("")
      : "<i>Yazdığın kelimeler burada birikir.</i>";
    $("kelime").innerHTML = seciliHarfler()
      .map(({ harf }, sira) => `<button data-sira="${sira}">${buyuk(harf)}</button>`)
      .join("");
    const parlayan = ogreticiHarfi();
    $("onayla").classList.toggle("parla", parlayan === "onayla");
    $("el").innerHTML = harfler
      .map(({ harf }, i) => {
        const joker = harf === JOKER;
        let renk = joker ? "joker" : UNLULER.includes(harf) ? "unlu" : "";
        if (oyun.asama === "kul") renk = "kul-harfi";
        else if (bilinenler.has(harf)) renk = "bilinen";
        const alindi = secili.includes(i);
        return `<button data-sira="${i}" class="${renk} ${alindi ? "secili" : ""} ${i === parlayan ? "parla" : ""}" ${joker ? 'aria-label="Joker"' : ""} ${alindi ? 'disabled="disabled"' : ""}>${joker ? "★" : `${buyuk(harf)}<small>${HARF_PUANI[harf]}</small>`}</button>`;
      })
      .join("");
    $("deger").textContent = degerMetni();
  }

  const kelimeKazanci = (kelime) => tamPuan(kelime) + (kelime === altin() ? ALTIN_BONUSU : 0);

  function puanlariGoster() {
    const d = dokum();
    $("puanlarBaslik").textContent = `${d.toplam} puan`;
    const eksik = hedef() - d.toplam;
    $("puanlarHedef").textContent = eksik > 0 ? `Hedef ${hedef()}, ${eksik} puan kaldı. Geçersen ${hedefJetonu(hedef(), hedef(), enIyiPuan())} jeton kazanırsın.` : `Hedef ${hedef()}, geçtin!`;
    const satirlar = [
      ["Topladığın harfler", d.harf],
      ["Combo", d.combo],
      [`Kelimeler (${oyun.kelimeler.length})`, d.kelime],
      ["Altın kelime ödülü", d.altin],
      ["Kalan atış ödülü", d.kalanAtis],
      [`Kül kelimesi${oyun.kulKelimesi ? ` (${buyuk(oyun.kulKelimesi)})` : ""}`, d.kul],
    ].filter(([ad, puan]) => puan || /^(Topladığın|Kelimeler)/.test(ad));
    $("dokum").innerHTML = satirlar.map(([ad, puan]) => `<div><dt>${ad}</dt><dd>${puan}</dd></div>`).join("");
    $("kelimeListesi").innerHTML = oyun.kelimeler.length
      ? oyun.kelimeler
          .map((kelime) => {
            const renkler = renklendir(kelime, altin());
            const harfler = [...kelime].map((harf, i) => `<b class="${renkler[i]}">${buyuk(harf)}</b>`).join("");
            return `<li><span class="mini" role="img" aria-label="${buyuk(kelime)}">${harfler}</span><strong>${tamPuan(kelime)}</strong></li>`;
          })
          .join("")
      : "<li>Henüz kelime yazmadın.</li>";
    let genel = 0;
    for (let bolum = 1; bolum <= BOLUM_SAYISI; bolum++) {
      genel += Math.max(ilerlemeOku(bolum).p, bolum === oyun.bolum ? d.toplam : 0);
    }
    $("genelToplam").innerHTML = `Bütün bölümlerdeki en iyi puanlarının toplamı: <strong>${genel}</strong>`;
    $("puanlar").showModal();
  }

  function sonucuCiz() {
    const metinler = [
      `${hedef()} puanı geç`,
      oyun.gun ? "Altın kelimeyi bul" : "Altın kelimeyi bul (bölümü bu geçirir)",
      `Külden ${KUL_YILDIZI_UZUNLUGU}+ harf çıkar ya da altını ${USTALIK_ATISI}+ atış kala bul`,
    ];
    const enUzun = oyun.kelimeler.reduce((a, b) => (b.length > a.length ? b : a), "");
    const seri = seriOku();
    const cumleler = [
      oyun.gun ? `Serin ${seri?.seri || 0} gün, rekorun ${seri?.rekor || 0} puan.` : `${oyun.deneme || 1}. deneme.`,
    ];
    if (enUzun) cumleler.push(`${oyun.kelimeler.length} kelime, en uzunu ${buyuk(enUzun)}.`);
    cumleler.push(oyun.kulKelimesi ? `Külünden ${buyuk(oyun.kulKelimesi)} çıktı.` : "Külden kelime çıkmadı.");
    const kulunEnIyisi = enPuanliKulKelimesi();
    if (kulunEnIyisi && (!oyun.kulKelimesi || tamPuan(kulunEnIyisi) > tamPuan(oyun.kulKelimesi))) {
      cumleler.push(`${buyuk(kulunEnIyisi)} de çıkardı (${tamPuan(kulunEnIyisi)} puan).`);
    }
    $("puan").textContent = `${toplamPuan()} puan`;
    $("kazanc").hidden = !oyun.kazanc;
    $("kazanc").textContent = `Hedefi geçtin: +${oyun.kazanc} jeton. Toplam ${bakiye(paraOku())} jetonun var.`;
    const rakip = meydan();
    $("meydanSonucu").hidden = !rakip;
    if (rakip) $("meydanSonucu").textContent = meydanSonucu(rakip);
    $("yildiz").innerHTML = yildizDurumu()
      .map((alindi, i) => `<li class="${alindi ? "var" : ""}">${YILDIZ} ${metinler[i]}</li>`)
      .join("");
    if (Kayit.nerede() === "yok") cumleler.push("Dikkat: bu pencere kayıt tutmuyor!");
    $("ozet").textContent = cumleler.join(" ");
    $("tekrar").hidden = Boolean(oyun.gun);
    $("tekrar").className = "";
    $("sonraki").hidden = false;
    if (oyun.gun) {
      $("sonraki").disabled = false;
      $("sonraki").style.opacity = 1;
      $("sonraki").textContent = "Bölümlere dön";
      return;
    }
    const gecildi = ilerlemeOku(oyun.bolum).g;
    const sonuncu = oyun.bolum >= BOLUM_SAYISI;
    const linkle = linkleGeldi();
    $("sonraki").hidden = !gecildi && !linkle;
    $("tekrar").className = gecildi ? "" : "ana";
    $("sonraki").disabled = sonuncu && !linkle;
    $("sonraki").style.opacity = $("sonraki").disabled ? 0.4 : 1;
    if (linkle) $("sonraki").textContent = `${siradakiBolum()}. bölümü oyna`;
    else $("sonraki").textContent = sonuncu ? "Son bölüm" : "Sonraki bölüm";
  }

  const linkleGeldi = () => !oyun.gun && oyun.bolum > 1 && !ilerlemeOku(oyun.bolum - 1).g;

  function enPuanliKulKelimesi() {
    let enIyi = "";
    for (const kelime of YAYGIN) {
      if (enIyi && tamPuan(kelime) <= tamPuan(enIyi)) continue;
      if (kurulabilir(kelime, oyun.kul) && !kelimeHatasi(kelime, oyun.kelimeler, SOZLUK)) enIyi = kelime;
    }
    return enIyi;
  }

  function gunlukDurumMetni() {
    const kayit = gunlukKaydi();
    const seri = seriOku();
    const gunSayisi = seri && seri.son >= bugun() - 1 ? seri.seri : 0;
    const seriMetni = gunSayisi ? `, seri ${gunSayisi}` : "";
    if (kayit?.asama === "son") return `Bugün oynadın${seriMetni}`;
    return `${kayit?.deneme ? "Yarım kaldı" : "Seni bekliyor"}${seriMetni}`;
  }

  function bolumleriCiz() {
    $("gunlukDurum").textContent = gunlukDurumMetni();
    $("rozetSayisi").textContent = `${rozetleriOku().length}/${ROZETLER.length}`;
    $("kodDurum").textContent = KAYIT_YERI[Kayit.nerede()];
    $("bolumler").innerHTML = ALTIN_KELIMELER.map((_, i) => {
      const bolum = i + 1;
      const { y: yildiz } = ilerlemeOku(bolum);
      const saat = bolumSuresi(bolum) ? SAAT : "";
      const yildizCizimi = [1, 2, 3]
        .map((n) => YILDIZ.replace("<svg", `<svg class="${yildiz >= n ? "var" : ""}"`))
        .join("");
      return `<button data-bolum="${bolum}" class="${bolum === oyun.bolum ? "bu" : ""}" ${bolumAcik(bolum) ? "" : 'disabled="disabled"'} aria-label="Bölüm ${bolum}, ${yildiz} yıldız${saat ? ", süreli" : ""}">${bolum}${saat}<span>${yildizCizimi}</span></button>`;
    }).join("");
  }

  const SURE_UYARISI = 30;
  const sureYazisi = (saniye) => {
    const tam = Math.ceil(saniye);
    return `${Math.floor(tam / 60)}:${String(tam % 60).padStart(2, "0")}`;
  };

  function sureyiCiz() {
    $("sure").hidden = !sureli() || oyun.asama !== "av";
    $("sure").textContent = sureYazisi(oyun.sure);
    $("sure").className = oyun.sure <= SURE_UYARISI ? "azaldi" : "";
  }

  const sureIsliyor = () =>
    sureli() &&
    !sureBitti() &&
    oyun.deneme > 0 &&
    oyun.asama === "av" &&
    !mesgul &&
    !document.hidden &&
    !document.querySelector("dialog[open]");

  let sonTik = performance.now();
  function sureyiIslet() {
    const simdi = performance.now();
    const gecen = Math.min(1, (simdi - sonTik) / 1000);
    sonTik = simdi;
    if (!sureIsliyor()) return;
    const eski = oyun.sure;
    oyun.sure = Math.max(0, eski - gecen);
    if (sureBitti()) {
      oyun.atis = 0;
      nisanAliyor = false;
      kaydet();
      Ses.sonAtis();
      ciz();
      return ipucuGoster();
    }
    sureyiCiz();
    if (Math.ceil(eski / 5) !== Math.ceil(oyun.sure / 5)) oyunuYaz();
    if (eski > SURE_UYARISI && oyun.sure <= SURE_UYARISI) {
      Ses.sonAtis();
      ipucuGoster(`Son ${SURE_UYARISI} saniye!`, true);
    }
  }

  const ogreticiAdimi = () => oku("koz:ogretici");
  const ogreticiyiYaz = (adim) => yaz("koz:ogretici", adim);

  function onerilenKelime() {
    if (ogreticiAdimi() !== 2 || oyun.asama !== "av") return "";
    const harfler = oyun.el.map(({ harf }) => harf);
    let oneri = "";
    for (const kelime of YAYGIN) {
      if (kelime.length <= oneri.length || kelime.length < EN_KISA_KELIME || kelime.length > 5) continue;
      if (kelime !== altin() && kurulabilir(kelime, harfler)) oneri = kelime;
    }
    return oneri;
  }

  function ogreticiHarfi() {
    const oneri = onerilenKelime();
    const yazilan = seciliHarfler()
      .map(({ harf }) => harf)
      .join("");
    if (!oneri || !oneri.startsWith(yazilan)) return null;
    if (oneri === yazilan) return "onayla";
    return oyun.el.findIndex(({ harf }, i) => harf === oneri[yazilan.length] && !secili.includes(i));
  }

  function ogreticiMetni() {
    if (oyun.asama !== "av") return null;
    const adim = ogreticiAdimi();
    if (adim === 1) return "Parmağını sürükleyip nişan al, bırakınca ateş eder. Hadi bir harf vur!";
    if (adim === 2) {
      const oneri = onerilenKelime();
      if (oneri && ogreticiHarfi() === "onayla") return `${buyuk(oneri)} hazır. Şimdi Onayla'ya bas!`;
      if (oneri) return `Elindekilerle ${buyuk(oneri)} yazabilirsin. Parlayan harflere sırayla dokun.`;
      if (oyun.atis) return "Harf eline düştü. Altın halkalı toplar gizli kelimenin harfleri, onları kovala!";
    }
    if (adim === 3 && oyun.atis && !buldu()) return "Hepsi bu! Yeni harfler vur, renkleri izle, altın kelimeyi bul.";
    return null;
  }

  function renkleriAnlat(kelime, renkler) {
    ogreticiyiYaz(3);
    $("renkOrnek").innerHTML = [...kelime].map((harf, i) => `<b class="${renkler[i]}">${buyuk(harf)}</b>`).join("");
    const harfler = (renk) => [...new Set([...kelime].filter((_, i) => renkler[i] === renk))].map(buyuk).join(", ");
    const satirlar = [
      ["yesil", "Yeşil", "altın kelimede var, yeri de doğru."],
      ["sari", "Sarı", "altın kelimede var ama yeri başka."],
      ["gri", "Gri", "altın kelimede yok, küle gitti."],
    ];
    $("renkAnlami").innerHTML = satirlar
      .map(([renk, ad, anlam]) => `<li><b class="${renk}">${ad}</b> ${harfler(renk) ? `${harfler(renk)}: ` : ""}${anlam}</li>`)
      .join("");
    $("renkDersi").showModal();
  }

  let rozetZamani;
  function rozetKontrol(durum) {
    const yeni = yeniRozetler(durum, rozetleriOku());
    if (!yeni.length) return;
    const jeton = yeni.reduce((t, rozet) => t + rozet.jeton, 0);
    yaz("koz:rozetler", rozetBirlestir(rozetleriOku(), yeni.map(({ id }) => id)));
    const para = paraOku();
    yaz("koz:para", paraTemizle({ ...para, k: para.k + jeton }));
    $("jeton").textContent = bakiye(paraOku());
    $("rozetBildirimi").innerHTML =
      `${YILDIZ}<span><b>${yeni.length > 1 ? `${yeni.length} yeni rozet` : `Yeni rozet: ${yeni[0].ad}`}</b>` +
      `<small>${yeni.length > 1 ? yeni.map(({ ad }) => ad).join(", ") : yeni[0].nasil} · +${jeton} jeton</small></span>`;
    $("rozetBildirimi").classList.add("acik");
    Ses.ekAtis();
    clearTimeout(rozetZamani);
    rozetZamani = setTimeout(() => $("rozetBildirimi").classList.remove("acik"), 4000);
  }
  const eskiRozetleriVer = () => rozetKontrol(gecmisDurum(oku("koz:ilerleme"), seriOku()));

  function rozetleriCiz() {
    const alinan = rozetleriOku();
    $("rozetListesi").innerHTML = ROZETLER.map(
      ({ id, ad, nasil, jeton }) =>
        `<li class="${alinan.includes(id) ? "var" : ""}">${YILDIZ}<span><b>${ad}</b><small>${nasil}</small></span>` +
        `<strong>${alinan.includes(id) ? "Alındı" : `+${jeton}`}</strong></li>`,
    ).join("");
  }

  function meydan() {
    const m = oku("koz:meydan");
    if (!m || typeof m !== "object" || !tamSayi(m.puan)) return null;
    if ((m.bolum || null) !== oyun.bolum || (m.gun || null) !== oyun.gun) return null;
    return m.gecildi && oyun.asama !== "son" ? null : m;
  }

  function meydanSonucu({ puan }) {
    const fark = toplamPuan() - puan;
    if (fark > 0) return `Arkadaşını ${fark} puanla geçtin! O ${puan} yapmıştı.`;
    if (!fark) return `Arkadaşınla berabere kaldın: ${puan}.`;
    return `Arkadaşın ${puan} yapmıştı, ${-fark} puan kaldı.`;
  }

  async function meydanOku() {
    const puan = toplamPuan();
    const yildiz = yildizDurumu().filter(Boolean).length;
    const yer = oyun.gun ? "KÖZ'de günün oyununda" : `KÖZ'ün ${oyun.bolum}. bölümünde`;
    const link = puan ? `${SITE}?meydan=${meydanYaz({ ...oyun, puan })}` : SITE;
    const metin = `${yer} ${puan} puan yaptım ${"★".repeat(yildiz)}${"☆".repeat(3 - yildiz)} Geç bakalım!\n${link}`;
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      try {
        return await navigator.share({ text: metin });
      } catch (hata) {
        if (hata.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(metin);
      $("paylas").textContent = "Link kopyalandı";
    } catch {
      $("paylas").textContent = "Kopyalanamadı";
    }
    setTimeout(() => ($("paylas").textContent = "Meydan oku"), 1800);
  }

  function meydanLinkiniAc() {
    const gelen = meydanCoz(new URLSearchParams(location.search).get("meydan"), BOLUM_SAYISI);
    if (!gelen) return;
    try {
      history.replaceState(null, "", location.pathname);
    } catch {
    }
    if (gelen.gun && gelen.gun !== bugun()) {
      return ipucuGoster("Bu meydan okuma başka bir günün oyunuydu. Bugünkünü Bölüm düğmesinden aç!", true);
    }
    const acik = kaydiDogrula(oku("koz:oyun"));
    const yarim = acik && !acik.gun && acik.deneme > 0 && acik.asama !== "son" ? acik : null;
    $("meydanMetni").textContent =
      `${gelen.gun ? "Günün oyununda" : `${gelen.bolum}. bölümde`} ${gelen.puan} puan yaptı. Toplar aynı, sıra sende!`;
    const silinir = yarim && gelen.bolum && yarim.bolum !== gelen.bolum;
    $("meydanUyari").hidden = !silinir;
    if (silinir) $("meydanUyari").textContent = `Kabul edersen yarım kalan ${yarim.bolum}. bölümün baştan başlar.`;
    $("meydanKabul").onclick = () => {
      $("meydan").close();
      yaz("koz:meydan", gelen);
      if (gelen.gun) return gunluguAc();
      if (yarim?.bolum === gelen.bolum) return bolumeDon();
      oyunuAc(yeniOyun({ bolum: gelen.bolum }));
    };
    $("meydan").showModal();
  }

  const enIyiPuan = () => (oyun.gun ? 0 : ilerlemeOku(oyun.bolum).p);

  const magazaEngeli = (urun) =>
    satinAlmaEngeli(urun, {
      jeton: bakiye(paraOku()),
      gunluk: Boolean(oyun.gun),
      avda: oyun.asama === "av",
      alinan: oyun.alinan,
      sureBitti: sureBitti(),
      buldu: buldu(),
      ipucuVar: alinanIpucu() >= 0,
      kapaliYuva: acilacakYuva() >= 0,
    });

  const ENGELLER = {
    gunluk: () => "Günün oyununda kapalı",
    bitti: () => "Atışlar bitince kapanır",
    "ipucu-acik": () => "Bu bölümde açtın",
    alindi: () => "Bu denemede hakkın bitti",
    sure: () => "Süre bitti",
    "gerek-yok": () => "Kapalı harf kalmadı",
    jeton: (urun) => `${MAGAZA[urun].fiyat - bakiye(paraOku())} jeton eksik`,
  };

  function magazayiCiz() {
    $("magazaBakiye").textContent = `${bakiye(paraOku())} jetonun var.`;
    for (const dugme of document.querySelectorAll("#urunler button")) {
      const { urun } = dugme.dataset;
      const engel = magazaEngeli(urun);
      dugme.disabled = Boolean(engel);
      dugme.querySelector("small").textContent = engel ? ENGELLER[engel](urun) : dugme.dataset.aciklama;
      dugme.querySelector("strong").textContent = `${MAGAZA[urun].fiyat} jeton`;
    }
  }

  function satinAl(urun) {
    if (mesgul || magazaEngeli(urun)) return magazayiCiz();
    denemeyiBaslat();
    const para = paraOku();
    yaz("koz:para", { ...para, h: para.h + MAGAZA[urun].fiyat });
    oyun.alinan = true;
    let mesaj = `+${MAGAZA.atis.adet} atış aldın!`;
    if (urun === "atis") oyun.atis += MAGAZA.atis.adet;
    else {
      const sira = acilacakYuva();
      yaz("koz:ipucular", { ...ipucularOku(), [oyun.bolum]: sira });
      mesaj = `Altın kelimenin ${sira + 1}. harfi: ${buyuk(altin()[sira])}`;
    }
    kaydet();
    $("magaza").close();
    Ses.ekAtis();
    ciz();
    ipucuGoster(mesaj, true);
  }

  function denemeyiBaslat() {
    if (oyun.deneme) return;
    if (oyun.gun) {
      oyun.deneme = 1;
      return;
    }
    const ilerleme = ilerlemeOku(oyun.bolum);
    oyun.deneme = ilerleme.d + 1;
    ilerlemeYaz(oyun.bolum, { ...ilerleme, d: oyun.deneme });
  }

  async function atesEt() {
    if (mesgul || oyun.asama !== "av") return;
    if (!oyun.atis) return ipucuGoster();
    const yol = atisYolu(toplar, aci);
    if (!yol.hedef) {
      const comboVardi = oyun.combo > 1;
      if (oyun.combo) {
        oyun.combo = 0;
        kaydet();
        ciz();
      }
      return ipucuGoster(`Orada harf yok. ${comboVardi ? "Combo sıfırlandı ama atışın" : "Atışın"} gitmedi.`, true);
    }

    mesgul = true;
    const eskiToplar = toplar;
    const gelen = dusenToplar(toplar, yol.hedef);
    const kopan = gelen.slice(1);
    const eskiKul = oyun.kul.length;
    denemeyiBaslat();
    const yeniToplar = toplar.filter((top) => !gelen.includes(top));
    const harfPuani = harfPuanlari(gelen.map(({ harf }) => harf));
    const eskiCombo = oyun.combo;
    oyun.combo = isabetliMi(gelen, harfBilgisi().bilinenler) ? oyun.combo + 1 : 0;
    const carpan = comboCarpani(oyun.combo);
    oyun.comboPuani += harfPuani * (carpan - 1);
    if (ogreticiAdimi() === 1) ogreticiyiYaz(2);
    else if (ogreticiAdimi() === 3) ogreticiyiYaz("bitti");
    oyun.kalanToplar = yeniToplar.map((top) => top.id);
    oyun.atis--;
    oyun.el.push(...gelen.map(({ harf }) => ({ harf, taze: true })));
    const elTasti = oyun.el.length > EL_SINIRI;
    if (elTasti) secili = [];
    fazlayiYak(oyun.el, oyun.kul, buldu() ? "" : altin());
    kaydet();

    const vurusSesi = () => {
      Ses.topVuruldu();
      Ses.zincir(kopan.length);
    };
    try {
      if (!sakin) {
        toplar = eskiToplar;
        sahneyiCiz();
        Ses.ates();
        await Sahne.kivilcimUcur(yol);
        vurusSesi();
        toplar = yeniToplar;
        sahneyiCiz();
        await Sahne.toplariDusur(gelen);
      } else vurusSesi();
    } finally {
      toplar = yeniToplar;
      mesgul = false;
      ciz();
    }
    rozetKontrol({ combo: oyun.combo, dusen: gelen.length, bomba: gelen.some((top) => top.bomba), puan: toplamPuan() });
    if (oyun.atis === 1 && !buldu()) Ses.sonAtis();
    if (elTasti)
      ipucuGoster(
        oyun.kul.length > eskiKul
          ? "Elin doldu, fazla harf küle gitti. Kelime kur!"
          : "Elin de kül de dolu. Kelime kur!",
        true,
      );
    else {
      const kazanc = harfPuani * carpan;
      const combo = carpan > 1 ? `Combo ×${carpan}! ` : "";
      if (yol.hedef.bomba) ipucuGoster(`${combo}Güm! ${gelen.length} harf, +${kazanc} puan!`, true);
      else if (kopan.length) ipucuGoster(`${combo}Zinciri kopardın: ${gelen.length} harf, +${kazanc} puan!`, true);
      else if (ogreticiMetni()) ipucuGoster();
      else if (yol.hedef.harf === JOKER) ipucuGoster("Joker aldın! Dokun, istediğin harfi seç.", true);
      else ipucuGoster(`${combo}${buyuk(yol.hedef.harf)} aldın: +${kazanc} puan${eskiCombo > 1 && !oyun.combo ? ". Combo bitti." : ""}`, true);
    }
  }

  function nisanAl(olay) {
    const { x, y } = Sahne.namluyaGore(olay.clientX, olay.clientY);
    nisanAliyor = y > 0.15;
    if (nisanAliyor) aciAyarla(Math.atan2(y, x));
    sahneyiCiz();
  }
  function aciAyarla(yeniAci) {
    aci = Math.max(0.12, Math.min(Math.PI - 0.12, yeniAci));
  }

  let jokerSirasi = -1;
  function harfSec(sira, yerine) {
    if (mesgul || oyun.asama === "son" || secili.includes(sira) || secili.length >= EN_UZUN_KELIME) return;
    const secilen = eldekiHarfler()[sira];
    if (!secilen) return;
    if (secilen.harf === JOKER) {
      if (!yerine) {
        jokerSirasi = sira;
        return $("jokerSec").showModal();
      }
      jokerHarfi[sira] = yerine;
    }
    secili.push(sira);
    Ses.harf(secili.length - 1);
    ciz();
  }

  async function kelimeyiOnayla() {
    if (mesgul || oyun.asama === "son") return;
    const harfler = seciliHarfler();
    const kelime = harfler.map(({ harf }) => harf).join("");
    const hata = kelimeHatasi(kelime, oyun.kelimeler, SOZLUK);
    if (hata) {
      Ses.hata();
      if (hata === "sozlukte-yok") kelimeyiSars();
      return ipucuGoster(HATALAR[hata](kelime), true);
    }
    if (oyun.asama === "kul") return kulKelimesiniSec(kelime);

    mesgul = true;
    const renkler = renklendir(kelime, altin());
    const altinMi = kelime === altin();
    const ek = kelimeninAtisi(harfler);
    const puan = tamPuan(kelime);
    oyun.atis += ek;
    if (altinMi) oyun.altinAtisi = oyun.atis;
    oyun.kelimeler.push(kelime);
    const jokerli = secili.some((i) => oyun.el[i].harf === JOKER);
    oyun.el = oyun.el.filter((_, i) => !secili.includes(i));
    harfler.forEach(({ harf }, i) => {
      if (renkler[i] === "gri") kuleAt(oyun.kul, harf);
      else oyun.el.push({ harf, taze: false });
    });
    if (altinMi && !oyun.atis) kulAsamasinaHazirla();
    kaydet();

    [...$("kelime").children].forEach((dugme, i) =>
      setTimeout(() => (dugme.className = renkler[i]), sakin ? 0 : i * 70),
    );
    if (altinMi) ipucuGoster(`Altın kelime! ${puan} puan, +${ALTIN_BONUSU} bonus`);
    else ipucuGoster(`${buyuk(kelime)}: +${puan} puan${ek ? `, +${ek} atış` : ""}`);
    if (!sakin && (altinMi || kelime.length >= 5)) Sahne.hayvanSevin();
    Ses.renkler(renkler);
    if (altinMi) Ses.altin();
    else if (ek) Ses.ekAtis();
    if (altinMi) Pikseller.altinKelime();
    else if (renkler.includes("gri")) Sahne.kulTuttur();
    await bekle(1000 + kelime.length * 40);

    mesgul = false;
    secili = [];
    if (ogreticiAdimi() === 2) renkleriAnlat(kelime, renkler);
    else if (ogreticiAdimi() === 3) ogreticiyiYaz("bitti");
    ciz();
    ipucuGoster();
    rozetKontrol({
      altin: altinMi,
      uzunluk: kelime.length,
      joker: jokerli,
      kelimeSayisi: oyun.kelimeler.length,
      puan: toplamPuan(),
    });
  }

  function kelimeyiSars() {
    if (sakin) return;
    const kareler = [0, -7, 7, -4, 4, 0].map((x) => ({ transform: `translateX(${x}px)` }));
    $("kelime").animate(kareler, 300);
  }

  function kulAsamasinaHazirla() {
    oyun.asama = "kul";
    const kelimeVar = YAYGIN.some(
      (kelime) => kurulabilir(kelime, oyun.kul) && !kelimeHatasi(kelime, oyun.kelimeler, SOZLUK),
    );
    if (!kelimeVar) {
      oyun.kul = [...oyun.kul.slice(0, KUL_SINIRI - HEDIYE_HARFLER.length), ...HEDIYE_HARFLER];
      oyun.hediye = true;
    }
  }

  function kulKelimesiniSec(kelime) {
    const dahaIyi = !oyun.kulKelimesi || tamPuan(kelime) > tamPuan(oyun.kulKelimesi);
    if (dahaIyi) oyun.kulKelimesi = kelime;
    if (dahaIyi) Ses.ekAtis();
    else Ses.sil();
    secili = [];
    kaydet();
    ciz();
    if (dahaIyi) ipucuGoster(`${buyuk(kelime)}: ${tamPuan(kelime)} puan. Daha iyisi varsa dene, yoksa Bitir.`);
    else ipucuGoster(`${buyuk(kelime)} olur ama ${buyuk(oyun.kulKelimesi)} daha puanlı.`, true);
  }

  let bitirOnayi = 0;
  function bitirOnaylandi(soru) {
    if (Date.now() - bitirOnayi < 2500) {
      bitirOnayi = 0;
      return true;
    }
    bitirOnayi = Date.now();
    ipucuGoster(soru, true);
    return false;
  }

  function bitir() {
    if (mesgul) return;
    if (oyun.asama === "av") {
      const soru = buldu()
        ? `Bitirirsen kalan ${oyun.atis} atış +${kalanAtisOdulu(oyun.atis)} puan olur. Onaylamak için tekrar bas.`
        : `${oyun.atis} atışın var. Yine de bitirmek için tekrar bas.`;
      if (oyun.atis && !bitirOnaylandi(soru)) return;
      kulAsamasinaHazirla();
    } else if (oyun.asama === "kul") {
      if (!oyun.kulKelimesi && !bitirOnaylandi("Külden kelime kurmadın. Yine de bitirmek için tekrar bas.")) return;
      oyun.asama = "son";
      if (buldu()) Pikseller.bolumGecildi();
      Ses.bitti(buldu());
      const yildiz = yildizDurumu().filter(Boolean).length;
      oyun.kazanc = hedefJetonu(toplamPuan(), hedef(), enIyiPuan());
      const para = paraOku();
      yaz("koz:para", paraTemizle({ ...para, k: para.k + oyun.kazanc }));
      if (oyun.gun) {
        yaz("koz:seri", seriGuncelle(seriOku(), oyun.gun, yildiz, toplamPuan()));
      } else {
        const eski = ilerlemeOku(oyun.bolum);
        ilerlemeYaz(oyun.bolum, {
          d: eski.d,
          y: Math.max(eski.y, yildiz),
          p: Math.max(eski.p, toplamPuan()),
          g: eski.g || buldu(),
        });
      }
      const rakip = meydan();
      const gecti = Boolean(rakip) && toplamPuan() > rakip.puan;
      if (gecti) yaz("koz:meydan", { ...rakip, gecildi: true });
      rozetKontrol({ ...gecmisDurum(oku("koz:ilerleme"), seriOku()), puan: toplamPuan(), meydan: gecti });
    } else return;
    secili = [];
    kaydet();
    ciz();
    ipucuGoster();
  }

  function harfSil() {
    if (mesgul || !secili.length) return;
    secili.pop();
    Ses.sil();
    ciz();
  }

  function eliKaristir() {
    if (mesgul || oyun.asama === "son") return;
    karistir(oyun.asama === "kul" ? oyun.kul : oyun.el);
    secili = [];
    kaydet();
    ciz();
  }

  function nisanOlaylari() {
    const { tuval } = Sahne;
    let basili = false;
    for (const tur of ["touchstart", "touchmove"]) {
      tuval.addEventListener(tur, (olay) => olay.preventDefault(), { passive: false });
    }
    const atabilir = () => !mesgul && oyun.asama === "av";
    tuval.onpointerdown = (olay) => {
      if (!atabilir() || !olay.isPrimary || olay.button > 0) return;
      basili = true;
      try {
        tuval.setPointerCapture(olay.pointerId);
      } catch {
      }
      nisanAl(olay);
    };
    tuval.onpointermove = (olay) => {
      if (atabilir() && olay.isPrimary && (basili || olay.pointerType === "mouse")) nisanAl(olay);
    };
    tuval.onpointerup = (olay) => {
      if (!basili || !olay.isPrimary) return;
      basili = false;
      if (!atabilir()) return;
      nisanAl(olay);
      const ates = nisanAliyor;
      if (olay.pointerType !== "mouse") nisanAliyor = false;
      if (ates) atesEt();
      else sahneyiCiz();
    };
    tuval.onpointercancel = tuval.onpointerleave = () => {
      basili = false;
      nisanAliyor = false;
      sahneyiCiz();
    };
  }

  function olaylariBagla() {
    nisanOlaylari();
    $("el").onclick = ({ target }) => {
      const dugme = target.closest("button");
      if (dugme) harfSec(Number(dugme.dataset.sira));
    };
    $("kelime").onclick = ({ target }) => {
      const dugme = target.closest("button");
      if (!dugme || mesgul) return;
      secili.splice(Number(dugme.dataset.sira), 1);
      ciz();
    };
    $("sil").onclick = harfSil;
    $("karistir").onclick = eliKaristir;
    $("onayla").onclick = kelimeyiOnayla;
    $("bitir").onclick = bitir;
    $("tekrar").onclick = () => oyunuAc(yeniOyun({ bolum: oyun.bolum }));
    $("sonraki").onclick = () => (oyun.gun ? bolumeDon() : oyunuAc(yeniOyun({ bolum: linkleGeldi() ? siradakiBolum() : oyun.bolum + 1 })));
    $("paylas").onclick = meydanOku;
    sesDugmesiniCiz();
    $("ses").onclick = () => {
      Ses.modDegistir();
      sesDugmesiniCiz();
      ipucuGoster(SES_YAZISI[Ses.mod()], true);
    };
    $("skor").onclick = $("dokumAc").onclick = $("kelimelerim").onclick = () => !mesgul && puanlariGoster();
    $("magazaAc").onclick = () => {
      if (mesgul) return;
      magazayiCiz();
      $("magaza").showModal();
    };
    $("urunler").onclick = ({ target }) => {
      const dugme = target.closest("button");
      if (dugme) satinAl(dugme.dataset.urun);
    };
    $("yardim").onclick = () => $("kural").showModal();
    $("dersiAc").onclick = () => {
      ogreticiyiYaz(oyun.el.length ? 2 : 1);
      $("kural").close();
      ciz();
      ipucuGoster();
    };
    $("rozetlerAc").onclick = () => {
      rozetleriCiz();
      $("bolumListesi").close();
      $("rozetler").showModal();
    };
    $("jokerHarfleri").innerHTML = [...ALFABE].map((harf) => `<button data-harf="${harf}">${buyuk(harf)}</button>`).join("");
    $("jokerHarfleri").onclick = ({ target }) => {
      const { harf } = target.closest("button")?.dataset || {};
      if (!harf) return;
      $("jokerSec").close();
      harfSec(jokerSirasi, harf);
    };
    $("bolumSec").onclick = () => {
      if (mesgul) return;
      bolumleriCiz();
      $("bolumListesi").showModal();
    };
    $("kodAl").onclick = koduKopyala;
    $("kodYukle").onclick = koduYukle;
    $("gunluk").onclick = () => {
      $("bolumListesi").close();
      gunluguAc();
    };
    $("bolumler").onclick = ({ target }) => {
      const dugme = target.closest("button");
      if (!dugme) return;
      const bolum = Number(dugme.dataset.bolum);
      const acikOlan = oyun.gun ? kaydiDogrula(oku("koz:oyun")) : oyun;
      const yarida = bolum === acikOlan?.bolum && acikOlan.asama !== "son" && acikOlan.deneme > 0;
      if (yarida && oyun.gun) {
        $("bolumListesi").close();
        return bolumeDon();
      }
      if (yarida && !dugme.dataset.onay) {
        dugme.dataset.onay = "1";
        dugme.textContent = "Baştan?";
        return;
      }
      $("bolumListesi").close();
      oyunuAc(yeniOyun({ bolum }));
    };
    for (const dugme of document.querySelectorAll(".kapat, .vazgec")) dugme.onclick = () => dugme.closest("dialog").close();

    addEventListener("click", ({ detail }) => detail > 0 && document.activeElement?.blur());

    addEventListener("keydown", (olay) => {
      if (olay.ctrlKey || olay.metaKey || oyun.asama === "son" || document.querySelector("dialog[open]")) return;
      const dugmede = olay.target.closest?.("button");
      if (olay.key === "ArrowLeft" || olay.key === "ArrowRight") {
        olay.preventDefault();
        aciAyarla(aci + (olay.key === "ArrowLeft" ? 0.03 : -0.03));
        nisanAliyor = true;
        sahneyiCiz();
      } else if (olay.key === " " && !dugmede) {
        olay.preventDefault();
        if (!olay.repeat) atesEt();
      } else if (olay.key === "Enter" && !dugmede) {
        olay.preventDefault();
        if (!olay.repeat) kelimeyiOnayla();
      } else if (olay.key === "Backspace") {
        olay.preventDefault();
        harfSil();
      } else if (olay.key.length === 1) {
        const harf = olay.key.toLocaleLowerCase("tr");
        const uygun = eldekiHarfler()
          .map((h, i) => ({ ...h, i }))
          .filter((h) => h.harf === harf && !secili.includes(h.i));
        const secim = uygun.find((h) => h.taze) || uygun[0];
        if (secim) return harfSec(secim.i);
        const joker = eldekiHarfler().findIndex((h, i) => h.harf === JOKER && !secili.includes(i));
        if (joker >= 0 && ALFABE.includes(harf)) harfSec(joker, harf);
      }
    });

    addEventListener("storage", ({ key }) => {
      const kayit = key === (oyun.gun ? "koz:gun" : "koz:oyun") && !mesgul && kaydiDogrula(oku(key));
      if (!kayit) return;
      oyun = kayit;
      const kalan = new Set(oyun.kalanToplar);
      toplar = toplariKur(oyun).filter((top) => kalan.has(top.id));
      secili = [];
      ciz();
      ipucuGoster();
    });
  }

  for (const ornek of document.querySelectorAll(".mini[data-kelime]")) {
    const renkler = ornek.dataset.renk.split(" ");
    ornek.innerHTML = [...ornek.dataset.kelime].map((harf, i) => `<b class="${renkler[i]}">${harf}</b>`).join("");
  }
  if (!oku("koz:para")) yaz("koz:para", baslangicParasi(oku("koz:ilerleme")));
  if (oku("koz:ogretici") === undefined) {
    const oynamis = ["koz:ilerleme", "koz:seri", "koz:gun"].some((anahtar) => oku(anahtar));
    ogreticiyiYaz(oynamis ? "bitti" : 1);
  }
  olaylariBagla();
  setInterval(sureyiIslet, 250);
  const yarimGunluk = oku("koz:son") === "gun" && gunlukKaydi();
  if (yarimGunluk) oyunuAc(yarimGunluk, true);
  else bolumeDon(true);
  Sahne.olc();
  const boyutGozcusu = new ResizeObserver(() => {
    Sahne.olc();
    manzarayiCiz();
  });
  boyutGozcusu.observe($("sahne"));
  boyutGozcusu.observe($("duvar"));
  document.fonts?.ready.then(() => Sahne.ciz());

  const perdeKalkinca = (is) => {
    const perde = $("perde");
    const acik = () => !perde || perde.classList.contains("acik");
    if (acik()) return is();
    const gozcu = new MutationObserver(() => {
      if (!acik()) return;
      gozcu.disconnect();
      is();
    });
    gozcu.observe(perde, { attributes: true });
  };
  perdeKalkinca(() => {
    eskiRozetleriVer();
    meydanLinkiniAc();
  });
})();
