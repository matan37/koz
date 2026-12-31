// KÖZ'ün akışı: atış, kelime onayı, kül, yıldızlar ve kayıt. Kurallar mantik.js'te, çizim cizim.js'te.
// © 2026 Mert Atan. Kullanım koşulları LICENSE dosyasında.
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

  // ---------- Kayıt ----------

  const { oku, yaz } = Kayit;

  /** İlerleme: { bolum: { y: yıldız, p: en iyi puan, d: deneme sayısı, g: bölüm geçildi mi } } */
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
  /** Satın alınan ipuçları: { bolum: açılan harfin sırası }. Tekrar denemede de açık kalır. */
  const ipucularOku = () => {
    const kayit = oku("koz:ipucular");
    return kayit && typeof kayit === "object" ? kayit : {};
  };
  const bugun = () => gunNumarasi(new Date());
  const bolumAcik = (bolum) => bolum === 1 || ilerlemeOku(bolum - 1).g;

  // ---------- Oyunun durumu ----------

  let oyun; // kaydedilen kısım
  let toplar = []; // tavanda kalan toplar
  let secili = []; // kelimeye konan harflerin sırası
  let mesgul = false; // animasyon oynarken dokunuşları yok say
  let aci = Math.PI / 2;
  let nisanAliyor = false;

  // Oyun ya bir bölümdür (bolum dolu, gun null) ya da günün oyunudur (gun dolu, bolum null).
  const altinBul = ({ bolum, gun }) =>
    gun ? GUNUN_KELIMELERI[gununSirasi(gun, GUNUN_KELIMELERI.length)] : ALTIN_KELIMELER[bolum - 1];
  const toplariKur = (o) => (o.gun ? gunlukKur(o.gun, altinBul(o)) : bolumKur(o.bolum, altinBul(o)));

  function yeniOyun({ bolum = null, gun = null }) {
    const altin = altinBul({ bolum, gun });
    return {
      bolum,
      gun,
      kalanToplar: toplariKur({ bolum, gun }).map((top) => top.id),
      el: [], // { harf, taze }
      kul: [],
      kelimeler: [],
      atis: baslangicAtisi(altin.length),
      altinAtisi: 0, // altın kelime bulunduğunda kaç atış kalmıştı
      puan: 0,
      asama: "av", // av -> kul -> son
      kulKelimesi: "",
      hediye: false,
      deneme: 0, // ilk atışta verilir
      sure: bolumSuresi(bolum), // kalan saniye, süresiz bölümde hep 0
      alinan: false, // bu denemede mağazadan bir şey alındı mı
      kazanc: 0, // oyun bitince kazanılan jeton
    };
  }

  const altin = () => altinBul(oyun);
  // Bölüm numarası manzarayı ve hayvanı belirler. Günün oyununda her gün başkası gelir.
  const temaSirasi = () => (oyun.gun ? ((oyun.gun * 7) % 30) + 1 : oyun.bolum);
  const hedef = () => (oyun.gun ? GUNLUK_HEDEF : hedefPuan(oyun.bolum));
  const buldu = () => oyun.kelimeler.includes(altin());
  const sureli = () => bolumSuresi(oyun.bolum) > 0;
  const sureBitti = () => sureli() && oyun.sure <= 0;
  /** Süre bittiyse uzun kelime de atış kazandırmaz. */
  const kelimeninAtisi = (harfler) => (sureBitti() ? 0 : ekAtis(harfler));
  const eldekiHarfler = () => (oyun.asama === "kul" ? oyun.kul.map((harf) => ({ harf, taze: true })) : oyun.el);
  const seciliHarfler = () => {
    const harfler = eldekiHarfler();
    return secili.map((i) => harfler[i]);
  };
  /** Puan her zaman oyunun durumundan hesaplanır: toplanan harfler, kelimeler ve ödüller. */
  function dokum() {
    const kalan = new Set(oyun.kalanToplar);
    return puanDokumu({
      toplanan: toplariKur(oyun)
        .filter((top) => !kalan.has(top.id))
        .map((top) => top.harf),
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

  /** Kelimelerden öğrenilenler: altın kelimede olan ve olmayan harfler. */
  function harfBilgisi() {
    const bilinenler = new Set();
    const yoklar = new Set();
    for (const kelime of oyun.kelimeler) {
      renklendir(kelime, altin()).forEach((renk, i) => (renk === "gri" ? yoklar : bilinenler).add(kelime[i]));
    }
    // Kelimede fazladan geçen harf gri olur ama altın kelimede yine de vardır.
    for (const harf of bilinenler) yoklar.delete(harf);
    return { bilinenler, yoklar };
  }

  /** İlk sürümün kaydını yeni biçime çevirir. */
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

  /** Bozuk ya da elle değiştirilmiş kaydı kabul etmez. Geçersizse null döner. */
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
    const kimlik = { bolum: gunlukMu ? null : k.bolum, gun: gunlukMu ? k.gun : null };
    if (![k.kalanToplar, k.el, k.kul, k.kelimeler].every(Array.isArray)) return null;
    const topSayisi = toplariKur(kimlik).length;
    const tamam =
      k.kalanToplar.every((id) => sayiMi(id, topSayisi - 1)) &&
      k.el.length <= EL_SINIRI &&
      k.el.every((h) => h && harfMi(h.harf) && typeof h.taze === "boolean") &&
      k.kul.length <= KUL_SINIRI &&
      k.kul.every(harfMi) &&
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
      altinAtisi: sayiMi(k.altinAtisi, 200) ? k.altinAtisi : k.atis, // önceki sürümde bu alan yoktu
      puan: k.puan,
      asama: k.asama,
      kulKelimesi: kulTamam ? k.kulKelimesi : "",
      hediye: k.hediye === true,
      deneme: sayiMi(k.deneme, 100000) ? k.deneme : 1,
      // Para ve süre gelmeden önceki kayıtlarda bunlar yoktu.
      sure: Number.isFinite(k.sure) && k.sure >= 0 && k.sure <= bolumSuresi(kimlik.bolum) ? k.sure : bolumSuresi(kimlik.bolum),
      alinan: k.alinan === true,
      kazanc: sayiMi(k.kazanc, 1000) ? k.kazanc : 0,
    };
  }

  /** Günün oyunu ile bölüm ayrı saklanır, birinden öbürüne geçince ikisi de kaybolmaz. */
  function kaydet() {
    oyunuYaz();
    yaz("koz:zaman", Date.now());
  }
  function oyunuYaz() {
    oyun.puan = toplamPuan();
    yaz(oyun.gun ? "koz:gun" : "koz:oyun", oyun);
    yaz("koz:son", oyun.gun ? "gun" : "bolum");
  }

  /** Geçilmemiş ilk bölüm. Yarım oyun kaydı kaybolsa bile oyuncu 1. bölüme düşmez. */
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

  /** sessiz: oyuncu istemeden açılıyor (sayfa açılışı gibi), en yeni hamle sayılmaz. */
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

  // ---------- Kaydı taşıma ----------

  const KAYIT_YERI = {
    tarayici: "İlerlemen sadece bu tarayıcıda duruyor. Başka telefonda ya da tarayıcıda sürdürmek için kodunu al.",
    yok: "Dikkat: bu pencere kayıt tutmuyor, kapatınca ilerlemen gider. Oyunu Safari ya da Chrome'da aç.",
  };

  async function koduKopyala() {
    const kod = kayitKoduYap(oku("koz:ilerleme"), seriOku(), paraOku(), BOLUM_SAYISI);
    $("kod").value = kod; // kopyalama izni yoksa elle seçilebilsin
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
    // Yarım bir oyunu yoksa sıradaki bölüme götür
    if (!oyun.gun && (!oyun.deneme || oyun.asama === "son")) oyunuAc(yeniOyun({ bolum: siradakiBolum() }));
    else kaydet();
    $("kod").value = "";
    bolumleriCiz();
    ciz();
    $("kodDurum").textContent = `Yüklendi! Sıradaki bölümün: ${siradakiBolum()}.`;
  }

  // ---------- Yazılar ----------

  let ipucuZamani;
  function ipucuGoster(metin = ipucuMetni(), gecici = false) {
    clearTimeout(ipucuZamani);
    $("ipucu").textContent = metin;
    if (gecici) ipucuZamani = setTimeout(() => ipucuGoster(), 2600);
  }

  function ipucuMetni() {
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
    if (oyun.kelimeler.length) return "Sarı ve yeşiller altın kelimede var, elinde kaldı. Onlarla yeni kelimeler yaz!";
    if (!oyun.el.length && oyun.gun) return "Günün oyunu: herkese aynı toplar, tek hak. Nişan al, bırak!";
    if (!oyun.el.length && hediyeHarfSayisi()) return "Hediye: altın kelimenin başı yukarıda açıldı. Bu sefer olacak!";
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

  // ---------- Çizim ----------

  function ciz() {
    const bilgi = harfBilgisi();
    skoruYaz(toplamPuan());
    sureyiCiz();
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
  }

  // Puan hedefine sayarak çıkar. Yeni oyunda ya da hareket azaltılmışsa hemen yazılır.
  let gorunenPuan = 0;
  let gorunenOyun = null;
  let skorIstegi = 0;
  function skoruYaz(yeni) {
    cancelAnimationFrame(skorIstegi);
    const eski = gorunenPuan;
    const yazdir = (puan) => {
      gorunenPuan = puan;
      $("skor").innerHTML = `<b>${puan} puan</b><small>hedef ${hedef()}</small>`;
    };
    const ayniOyun = gorunenOyun === oyun;
    gorunenOyun = oyun;
    $("skor").setAttribute("aria-label", `${yeni} puan, hedef ${hedef()}. Kelimelerini görmek için dokun.`);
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

  /** Geçilemeyen bölümde hediye açılan ilk harflerin sayısı. */
  function hediyeHarfSayisi() {
    if (oyun.gun || oyun.asama === "son") return 0;
    const { d, g } = ilerlemeOku(oyun.bolum);
    return g ? 0 : yardimHarfSayisi(oyun.deneme || d + 1);
  }

  /** Mağazadan alınan ipucunun açtığı harfin sırası, yoksa -1. */
  function alinanIpucu() {
    const sira = oyun.gun ? undefined : ipucularOku()[oyun.bolum];
    return Number.isInteger(sira) && sira >= 0 && sira < altin().length ? sira : -1;
  }

  /** Altın kelimenin yazılan kelimelerle yeri kesinleşen harfleri, gerisi boş. */
  function acilanHarfler() {
    const acilan = Array(altin().length).fill("");
    for (const kelime of oyun.kelimeler) {
      renklendir(kelime, altin()).forEach((renk, i) => {
        if (renk === "yesil") acilan[i] = kelime[i];
      });
    }
    return acilan;
  }

  /** İpucunun açacağı yer: hediyeler baştan açıldığı için o sondan açar. Kapalı yer kalmadıysa -1. */
  const acilacakYuva = () => acilanHarfler().findLastIndex((harf, i) => !harf && i >= hediyeHarfSayisi());

  /** Altın kelimenin sadece yeri kesinleşen, hediye edilen ve ipucuyla açılan harfleri görünür. */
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
    // Harf seçilmemişken kelimenin yerinde yazılmış kelimeler durur.
    $("kelime").hidden = !secili.length;
    $("kelimelerim").hidden = secili.length > 0;
    $("kelimelerim").innerHTML = oyun.kelimeler.length
      ? [...oyun.kelimeler]
          .reverse()
          .map((k) => `<span class="${k === altin() ? "altinKelime" : ""}">${buyuk(k)} <b>${kelimeKazanci(k)}</b></span>`)
          .join("")
      : "<i>Yazdığın kelimeler burada birikir.</i>";
    $("kelime").innerHTML = secili
      .map((i, sira) => `<button data-sira="${sira}">${buyuk(harfler[i].harf)}</button>`)
      .join("");
    $("el").innerHTML = harfler
      .map(({ harf }, i) => {
        let renk = UNLULER.includes(harf) ? "unlu" : "";
        if (oyun.asama === "kul") renk = "kul-harfi";
        else if (bilinenler.has(harf)) renk = "bilinen";
        const alindi = secili.includes(i);
        return `<button data-sira="${i}" class="${renk} ${alindi ? "secili" : ""}" ${alindi ? 'disabled="disabled"' : ""}>${buyuk(harf)}<small>${HARF_PUANI[harf]}</small></button>`;
      })
      .join("");
    $("deger").textContent = degerMetni();
  }

  const kelimeKazanci = (kelime) => tamPuan(kelime) + (kelime === altin() ? ALTIN_BONUSU : 0);

  /** Yazılan kelimeler, renkleri ve puanın nereden geldiği. */
  function puanlariGoster() {
    const d = dokum();
    $("puanlarBaslik").textContent = `${d.toplam} puan`;
    const eksik = hedef() - d.toplam;
    $("puanlarHedef").textContent = eksik > 0 ? `Hedef ${hedef()}, ${eksik} puan kaldı. Geçersen ${hedefJetonu(hedef(), hedef(), enIyiPuan())} jeton kazanırsın.` : `Hedef ${hedef()}, geçtin!`;
    const satirlar = [
      ["Topladığın harfler", d.harf],
      [`Kelimeler (${oyun.kelimeler.length})`, d.kelime],
      ["Altın kelime ödülü", d.altin],
      ["Kalan atış ödülü", d.kalanAtis],
      [`Kül kelimesi${oyun.kulKelimesi ? ` (${buyuk(oyun.kulKelimesi)})` : ""}`, d.kul],
    ].filter(([, puan], i) => puan || i < 2);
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
    $("yildiz").innerHTML = yildizDurumu()
      .map((alindi, i) => `<li class="${alindi ? "var" : ""}">${YILDIZ} ${metinler[i]}</li>`)
      .join("");
    if (Kayit.nerede() === "yok") cumleler.push("Dikkat: bu pencere kayıt tutmuyor!");
    $("ozet").textContent = cumleler.join(" ");
    $("tekrar").hidden = Boolean(oyun.gun); // günün oyununda tek hak var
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
    // Bölüm geçilmediyse tek yol tekrar denemek.
    $("sonraki").hidden = !gecildi;
    $("tekrar").className = gecildi ? "" : "ana";
    $("sonraki").disabled = sonuncu;
    $("sonraki").style.opacity = sonuncu ? 0.4 : 1;
    $("sonraki").textContent = sonuncu ? "Son bölüm" : "Sonraki bölüm";
  }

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
    // Dün oynanmadıysa seri zaten kopmuştur.
    const gunSayisi = seri && seri.son >= bugun() - 1 ? seri.seri : 0;
    const seriMetni = gunSayisi ? `, seri ${gunSayisi}` : "";
    if (kayit?.asama === "son") return `Bugün oynadın${seriMetni}`;
    return `${kayit?.deneme ? "Yarım kaldı" : "Seni bekliyor"}${seriMetni}`;
  }

  function bolumleriCiz() {
    $("gunlukDurum").textContent = gunlukDurumMetni();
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

  // ---------- Süre ----------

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

  /** Süre ilk atışla başlar. Animasyonda, pencere açıkken ve oyun arkadayken durur. */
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
    const gecen = Math.min(1, (simdi - sonTik) / 1000); // uyuyan telefon süreyi yemesin
    sonTik = simdi;
    if (!sureIsliyor()) return;
    const eski = oyun.sure;
    oyun.sure = Math.max(0, eski - gecen);
    if (sureBitti()) {
      // Bölüm bitmez, sadece atışlar biter. Eldeki harflerle kelime yazılabilir.
      oyun.atis = 0;
      nisanAliyor = false;
      kaydet();
      Ses.sonAtis();
      ciz();
      return ipucuGoster();
    }
    sureyiCiz();
    if (Math.ceil(eski / 5) !== Math.ceil(oyun.sure / 5)) oyunuYaz(); // sayfa yenilenince süre başa dönmesin
    if (eski > SURE_UYARISI && oyun.sure <= SURE_UYARISI) {
      Ses.sonAtis();
      ipucuGoster(`Son ${SURE_UYARISI} saniye!`, true);
    }
  }

  // ---------- Mağaza ----------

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
    denemeyiBaslat(); // alınan şey, bölüm yanlışlıkla baştan açılıp silinmesin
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

  // ---------- Atış ----------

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
    if (!yol.hedef) return ipucuGoster("Orada harf yok. Atışın gitmedi.", true);

    mesgul = true;
    const eskiToplar = toplar;
    const kalan = toplar.filter((top) => top !== yol.hedef);
    const kopan = kopanToplar(kalan);
    const gelen = [yol.hedef, ...kopan];
    const eskiKul = oyun.kul.length;
    denemeyiBaslat();
    const yeniToplar = kalan.filter((top) => !kopan.includes(top));
    oyun.kalanToplar = yeniToplar.map((top) => top.id);
    oyun.atis--;
    oyun.el.push(...gelen.map(({ harf }) => ({ harf, taze: true })));
    const elTasti = oyun.el.length > EL_SINIRI;
    if (elTasti) secili = []; // sıralar değişeceği için seçim sıfırlanır
    fazlayiYak(oyun.el, oyun.kul, buldu() ? "" : altin());
    kaydet(); // önce kaydet: animasyon sırasında sayfa kapansa da atış geri alınamaz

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
    if (oyun.atis === 1 && !buldu()) Ses.sonAtis();
    if (elTasti)
      ipucuGoster(
        oyun.kul.length > eskiKul
          ? "Elin doldu, fazla harf küle gitti. Kelime kur!"
          : "Elin de kül de dolu. Kelime kur!",
        true,
      );
    else {
      const kazanc = harfPuanlari(gelen.map(({ harf }) => harf));
      if (kopan.length) ipucuGoster(`Zinciri kopardın: ${gelen.length} harf, +${kazanc} puan!`, true);
      else ipucuGoster(`${buyuk(yol.hedef.harf)} aldın: +${kazanc} puan`, true);
    }
  }

  function nisanAl(olay) {
    const { x, y } = Sahne.namluyaGore(olay.clientX, olay.clientY);
    nisanAliyor = y > 0.15; // namlunun altına çekmek atıştan vazgeçmektir
    if (nisanAliyor) aciAyarla(Math.atan2(y, x));
    sahneyiCiz();
  }
  function aciAyarla(yeniAci) {
    aci = Math.max(0.12, Math.min(Math.PI - 0.12, yeniAci));
  }

  // ---------- Kelime ----------

  function harfSec(sira) {
    if (mesgul || oyun.asama === "son" || secili.includes(sira) || secili.length >= EN_UZUN_KELIME) return;
    if (!eldekiHarfler()[sira]) return;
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
    // Griler küle gider. Sarı ve yeşiller ele döner ama ek atış için artık yeni sayılmaz.
    oyun.el = oyun.el.filter((harf) => !harfler.includes(harf));
    harfler.forEach(({ harf }, i) => {
      if (renkler[i] === "gri") kuleAt(oyun.kul, harf);
      else oyun.el.push({ harf, taze: false });
    });
    // Altın kelime oyunu bitirmez. Atış kaldıysa devam edip etmemek oyuncunun kararı.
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
    ciz();
    ipucuGoster();
  }

  function kelimeyiSars() {
    if (sakin) return;
    const kareler = [0, -7, 7, -4, 4, 0].map((x) => ({ transform: `translateX(${x}px)` }));
    $("kelime").animate(kareler, 300);
  }

  // ---------- Bölüm sonu ----------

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
          g: eski.g || buldu(), // bölümü altın kelime geçirir
        });
      }
    } else return;
    secili = [];
    kaydet();
    ciz();
    ipucuGoster();
  }

  async function sonucuKopyala() {
    const yildiz = yildizDurumu().filter(Boolean).length;
    const satirlar = [
      `KÖZ, ${oyun.gun ? `gün #${oyun.gun}` : `bölüm ${oyun.bolum}`}: ${toplamPuan()} puan ${"★".repeat(yildiz)}${"☆".repeat(3 - yildiz)}${oyun.gun ? "" : ` (${oyun.deneme || 1}. deneme)`}`,
      `${buldu() ? "Altın kelimeyi buldum." : "Altın kelime kaçtı."} Seninki kaç?`,
    ];
    try {
      await navigator.clipboard.writeText(satirlar.join("\n"));
      $("paylas").textContent = "Kopyalandı";
    } catch {
      $("paylas").textContent = "Kopyalanamadı";
    }
    setTimeout(() => ($("paylas").textContent = "Sonucu kopyala"), 1800);
  }

  // ---------- Girdi ----------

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
    // iPhone nişan alırken sayfayı kaydırmasın, Kitaplar uygulaması da sayfa çevirmesin.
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
        // Yakalama olmasa da nişan çalışır.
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
    $("sonraki").onclick = () => (oyun.gun ? bolumeDon() : oyunuAc(yeniOyun({ bolum: oyun.bolum + 1 })));
    $("paylas").onclick = sonucuKopyala;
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
        // Günün oyunundan yarım kalan bölüme kaldığı yerden dön.
        $("bolumListesi").close();
        return bolumeDon();
      }
      // Yarım kalan bölüm yanlış dokunuşla silinmesin: ikinci dokunuş gerekir.
      if (yarida && !dugme.dataset.onay) {
        dugme.dataset.onay = "1";
        dugme.textContent = "Baştan?";
        return;
      }
      $("bolumListesi").close();
      oyunuAc(yeniOyun({ bolum }));
    };
    for (const dugme of document.querySelectorAll(".kapat")) dugme.onclick = () => dugme.closest("dialog").close();

    // Fareyle basılan düğme seçili kalmasın, yoksa sonraki Enter yine o düğmeye basar.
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
        // Önce ek atış kazandıran yeni harfi seç
        const secim = uygun.find((h) => h.taze) || uygun[0];
        if (secim) harfSec(secim.i);
      }
    });

    // Oyun başka sekmede de açıksa ikisi aynı kalsın.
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

  // ---------- Başlangıç ----------

  for (const ornek of document.querySelectorAll(".mini")) {
    const renkler = ornek.dataset.renk.split(" ");
    ornek.innerHTML = [...ornek.dataset.kelime].map((harf, i) => `<b class="${renkler[i]}">${harf}</b>`).join("");
  }
  if (!oku("koz:para")) yaz("koz:para", baslangicParasi(oku("koz:ilerleme")));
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
})();
