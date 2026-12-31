// Bölümlerin altın kelimeleri: ilk kelime 1. bölümün. Uzunluk 5-8 harf olmalı.
// Kelimeler şifreli durur ki koda bakan oyunu bozmasın. Kendi kelimeni eklemek için:
// tarayıcı konsoluna sifrele("elma") yaz, çıkan metni listenin SONUNA ekle.
// © 2026 Mert Atan. Kullanım koşulları LICENSE dosyasında.
const ALTIN_KELIMELER = coz(`
  ıösjr yuğub şgzgs rjşjy ğcscb bgygr egmşcy vjetöy yçflgy şcbkgr ğgyigr rgvsgt vöyötı kcbğus
  rjzbgtj vjthjyj rgyothg rjsjğjr vgbgbjz ljfjljt rcşğgyg vgvgbeg vuybgrgs iuticyşg ıörusgbg
  zgtigsej eushcscr ğözörsjb gzbyutub şcdgkkgr
`).trim().split(/\s+/);

// Günün oyununun kelimeleri. Her gün sıradaki kelime gelir, sırayı bozma.
const GUNUN_KELIMELERI = coz(`
  ğçeçr şgrgz zgsut ruyrc zgyge rgaor löfjş iumcş vyjtz iusgv rçyjr lçtja vjşğj zumcr bösrö gygğg
  içmşj yjzöş ğöğjy rofos söşgt ijylö icşgt hjdöf ğgngy egbgr rüvyç gyşcb sgşğg zumgt rgmob şjsjr
  rcfje zgğct zgröt ıuygv zohgr agyro şubuy ğoıgr ruşac rgdct agvrg zurgr ijtöf icdgy fgkjy lçşça
  zönöy şozoy hgiij ğgteu eçfşj ıjröı eçfçr bjtöz şjygr koyot söşut jrygt ncfcy rcşga ğgijş lcycy
  ygieu ijşöy vgşcr ğgnıj ngkbg egfgy ğjğjr vgtig jpijy ıgbgs ıgtbg ıgioy zgsıg egdga şjedj bgğgr
  hjzcy igslg yurjb bcfgr rgsjş rutgr rcfjt jesçs gzsgt zjğfj zgğgn tjnöy rüvjr jrşjr zjyıj bgdgt
  ljeör dgsöf ıöflö ğgsor bgdcr yjıjs röygf ğjegf ngegs koyıg fjşöt rcrsg yuşgt eosgt surcş bgğsu
  vgfgy ğösjb ıöıjr ıuhcr bjvzö fjğyg ğgsut rüşçy zgntj şgeoz zöslö njsdg zjdlö ngegb lçyja rgvgr
  ngdcf içmçt ngdsc röbgv fgşgt rgndj lçtje şçför içteg bcyac şgijt bgbös ajrjy zöegn gsbot rosoı
  vösub ejaös nofso acğgb zgnös uyşgt zgğoy tözgt üyijr rçıçr bjrtj öthöy rgegr egyoa ıuyğg vjyij
  ajnöy gragş nuyuf şcbsc
`).trim().split(/\s+/);
