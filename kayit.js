// Kaydın tutulduğu yer: oyuncunun tarayıcısı.
// © 2026 Mert Atan. Kullanım koşulları LICENSE dosyasında.
const Kayit = (() => {
  const bellek = {}; // tarayıcı kayda izin vermezse oyun yine de çalışsın

  const tarayiciTutuyor = (() => {
    try {
      localStorage.setItem("koz:deneme", "1");
      const tamam = localStorage.getItem("koz:deneme") === "1";
      localStorage.removeItem("koz:deneme");
      return tamam;
    } catch {
      return false;
    }
  })();

  function oku(anahtar) {
    try {
      const metin = localStorage.getItem(anahtar);
      return metin === null ? bellek[anahtar] : JSON.parse(metin);
    } catch {
      return bellek[anahtar];
    }
  }

  function yaz(anahtar, deger) {
    bellek[anahtar] = deger;
    try {
      localStorage.setItem(anahtar, JSON.stringify(deger));
    } catch {
      // Kayıt kapalı ya da dolu: bellekteki kopya yeter.
    }
  }

  /** "tarayici" ya da "yok" */
  const nerede = () => (tarayiciTutuyor ? "tarayici" : "yok");

  return { oku, yaz, nerede };
})();
