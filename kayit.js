const Kayit = (() => {
  const bellek = {};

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
    }
  }

  const nerede = () => (tarayiciTutuyor ? "tarayici" : "yok");

  return { oku, yaz, nerede };
})();
