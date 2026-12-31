// KÖZ'ün 3D motoru. Kütüphanesiz, düz WebGL2. Oyunu bilmez: ağ (mesh) alır, resim verir.
// Kare sırası: gölge haritası -> ayna (düzlemsel yansıma) -> sahne -> sis ve ışık demeti -> parlama -> ton eşleme.
// © 2026 Mert Atan. Kullanım koşulları LICENSE dosyasında.
const Motor3D = (() => {
  // ---------- Matris (sütun sıralı, 16 sayı) ----------

  const carp = (a, b) => {
    const o = new Array(16);
    for (let s = 0; s < 4; s++)
      for (let r = 0; r < 4; r++)
        o[s * 4 + r] = a[r] * b[s * 4] + a[4 + r] * b[s * 4 + 1] + a[8 + r] * b[s * 4 + 2] + a[12 + r] * b[s * 4 + 3];
    return o;
  };
  const BIRIM = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const topla = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const cikar = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const vektorel = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const nokta = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const birimle = (a) => {
    const u = Math.hypot(a[0], a[1], a[2]) || 1;
    return [a[0] / u, a[1] / u, a[2] / u];
  };

  /** Zincirlenebilir dönüşüm: T(x, y, z).ry(1).s(2) */
  class Don {
    constructor(m = BIRIM) {
      this.m = m;
    }
    t(x, y = 0, z = 0) {
      return new Don(carp(this.m, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]));
    }
    s(x, y = x, z = x) {
      return new Don(carp(this.m, [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]));
    }
    rx(a) {
      const [c, s] = [Math.cos(a), Math.sin(a)];
      return new Don(carp(this.m, [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]));
    }
    ry(a) {
      const [c, s] = [Math.cos(a), Math.sin(a)];
      return new Don(carp(this.m, [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]));
    }
    rz(a) {
      const [c, s] = [Math.cos(a), Math.sin(a)];
      return new Don(carp(this.m, [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]));
    }
    nokta(x = 0, y = 0, z = 0) {
      const { m } = this;
      return [0, 1, 2].map((i) => m[i] * x + m[4 + i] * y + m[8 + i] * z + m[12 + i]);
    }
  }
  const T = (x = 0, y = 0, z = 0) => new Don().t(x, y, z);

  function bak(goz, hedef, yukari) {
    const z = birimle(cikar(goz, hedef));
    const x = birimle(vektorel(yukari, z));
    const y = vektorel(z, x);
    return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -nokta(x, goz), -nokta(y, goz), -nokta(z, goz), 1];
  }

  // ---------- Renk ----------

  const renkler = new Map();
  /** "#rrggbb" -> [0-255] */
  function rgb(renk) {
    if (typeof renk !== "string") return renk;
    let c = renkler.get(renk);
    if (!c) renkler.set(renk, (c = [1, 3, 5].map((i) => parseInt(renk.slice(i, i + 2), 16))));
    return c;
  }
  /** Ekran rengini ışık hesabında kullanılan doğrusal renge çevirir. */
  const isik = (renk, guc = 1) => rgb(renk).map((k) => (k / 255) ** 2.2 * guc);

  // ---------- Ağ kurucu ----------

  const BOYUT = 44; // bir köşenin bayt sayısı
  const bayt = (x) => Math.max(0, Math.min(255, Math.round(x)));

  /**
   * Köşeleri tek tampona biriktirir, böylece bütün sahne tek çizim çağrısıdır.
   * Malzeme: r renk (ya da konumdan renk veren işlev), a görünürlük, p pürüz, m metal, d doku katmanı,
   * s doku sıklığı, e ışıma, g hareket grubu, k tüy boyu, w rüzgâr.
   */
  function ag(detay = 1) {
    let kap = 8192;
    let veri = new ArrayBuffer(kap * BOYUT);
    let f32 = new Float32Array(veri);
    let i16 = new Int16Array(veri);
    let u8 = new Uint8Array(veri);
    let adet = 0;
    let sira = new Uint32Array(32768);
    let siraAdet = 0;

    function buyut() {
      kap *= 2;
      const yeni = new ArrayBuffer(kap * BOYUT);
      new Uint8Array(yeni).set(u8);
      veri = yeni;
      f32 = new Float32Array(veri);
      i16 = new Int16Array(veri);
      u8 = new Uint8Array(veri);
    }

    /** f(u, v) -> [x, y, z] yüzeyini üçgenlere böler. cevrim: u yönünde kapalı yüzey. */
    function yuzey(nu, nv, f, mal, don, { cevrim = true, normal = null, sabit = false } = {}) {
      if (!sabit) {
        nu = Math.max(3, Math.round(nu * (cevrim ? detay : Math.max(0.7, detay))));
        nv = Math.max(1, Math.round(nv > 3 ? nv * detay : nv));
      }
      const m = (don || T()).m;
      const olcek = [0, 4, 8].map((i) => Math.hypot(m[i], m[i + 1], m[i + 2]));
      const yon = nokta(vektorel([m[0], m[1], m[2]], [m[4], m[5], m[6]]), [m[8], m[9], m[10]]) < 0 ? -1 : 1;
      const en = nu + 3; // iki yanda birer fazla sütun, dikişte normal kırılmasın
      const yerel = new Array(en * (nv + 1));
      const dunya = new Array(en * (nv + 1));
      for (let j = 0; j <= nv; j++)
        for (let i = -1; i <= nu + 1; i++) {
          const p = f(cevrim ? i / nu : Math.max(0, Math.min(1, i / nu)), j / nv);
          const n = j * en + i + 1;
          yerel[n] = p;
          dunya[n] = [0, 1, 2].map((a) => m[a] * p[0] + m[4 + a] * p[1] + m[8 + a] * p[2] + m[12 + a]);
        }
      const bas = adet;
      const { r = "#ffffff", a: gor = 1, p = 0.7, m: metal = 0, d = 0, s = 1, e = 0, g = 0, k = 0, w = 0 } = mal;
      for (let j = 0; j <= nv; j++)
        for (let i = 0; i <= nu; i++) {
          if (adet >= kap) buyut();
          const n = j * en + i + 1;
          const [P, L] = [dunya[n], yerel[n]];
          let N;
          if (normal) {
            const y = normal(L);
            N = birimle([0, 1, 2].map((a) => m[a] * y[0] + m[4 + a] * y[1] + m[8 + a] * y[2]));
          } else {
            const du = cikar(dunya[n + 1], dunya[n - 1]);
            const dv = cikar(dunya[Math.min(nv, j + 1) * en + i + 1], dunya[Math.max(0, j - 1) * en + i + 1]);
            N = birimle(vektorel(du, dv)).map((x) => x * yon);
          }
          const o = adet * 11;
          f32[o] = P[0];
          f32[o + 1] = P[1];
          f32[o + 2] = P[2];
          for (let a = 0; a < 3; a++) {
            f32[o + 3 + a] = L[a] * olcek[a];
            i16[o * 2 + 12 + a] = Math.max(-1, Math.min(1, N[a])) * 32767;
          }
          const b = adet * BOYUT + 32;
          const c = rgb(typeof r === "function" ? r(L[0], L[1], L[2], i / nu, j / nv) : r);
          u8[b] = c[0];
          u8[b + 1] = c[1];
          u8[b + 2] = c[2];
          u8[b + 3] = bayt((typeof gor === "function" ? gor(i / nu, j / nv) : gor) * 255);
          u8[b + 4] = bayt(p * 255);
          u8[b + 5] = bayt(metal * 255);
          u8[b + 6] = d;
          u8[b + 7] = bayt((e / 8) * 255);
          u8[b + 8] = bayt(s * 16);
          u8[b + 9] = g;
          u8[b + 10] = bayt((typeof k === "function" ? k(P[0], P[1], P[2]) : k) * 510);
          u8[b + 11] = bayt((typeof w === "function" ? w(L[0], L[1], L[2]) : w) * 255);
          adet++;
        }
      if (siraAdet + nu * nv * 6 > sira.length) {
        const yeni = new Uint32Array((siraAdet + nu * nv * 6) * 2);
        yeni.set(sira);
        sira = yeni;
      }
      for (let j = 0; j < nv; j++)
        for (let i = 0; i < nu; i++) {
          const a = bas + j * (nu + 1) + i;
          const b = a + nu + 1;
          sira[siraAdet++] = a;
          sira[siraAdet++] = b;
          sira[siraAdet++] = a + 1;
          sira[siraAdet++] = a + 1;
          sira[siraAdet++] = b;
          sira[siraAdet++] = b + 1;
        }
    }

    // ----- Hazır şekiller -----

    const TAU = Math.PI * 2;
    const UC = 0.0015;
    /** Yarıçapı 1 küre. kabart(x, y, z) yüzeyi içeri dışarı oynatır. */
    function kure(don, mal, { seg = 40, kabart = null, ust = 0, alt = 1 } = {}) {
      yuzey(
        seg,
        seg * 0.7 * (alt - ust),
        (u, v) => {
          const f = Math.PI * Math.max(UC, Math.min(1 - UC, ust + (alt - ust) * v));
          const q = [Math.sin(f) * Math.cos(u * TAU), Math.cos(f), Math.sin(f) * Math.sin(u * TAU)];
          if (!kabart) return q;
          const b = kabart(q[0], q[1], q[2]);
          return [q[0] * b, q[1] * b, q[2] * b];
        },
        mal,
        don,
      );
    }
    const ara = (n, t) => {
      // Catmull-Rom: noktalardan geçen yumuşak eğri
      const x = Math.max(0, Math.min(1, t)) * (n.length - 1);
      const i = Math.min(n.length - 2, Math.floor(x));
      const f = x - i;
      const [a, b, c, d] = [n[Math.max(0, i - 1)], n[i], n[i + 1], n[Math.min(n.length - 1, i + 2)]];
      return b.map(
        (_, k) =>
          0.5 *
          (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f),
      );
    };
    /** Çömlekçi tornası: [yarıçap, yükseklik] profilini alttan üste döndürür. */
    function torna(don, profil, mal, { seg = 40, kat = 6 } = {}) {
      yuzey(
        seg,
        (profil.length - 1) * kat,
        (u, v) => {
          const [r, y] = ara(profil, 1 - v);
          const q = Math.max(0.0008, r);
          return [q * Math.cos(u * TAU), y, q * Math.sin(u * TAU)];
        },
        mal,
        don,
      );
    }
    /** Noktalardan geçen boru. kalin(t) uçtan uca kalınlık verir. */
    function boru(don, noktalar, kalin, mal, { seg = 14, kat = 7 } = {}) {
      const r = typeof kalin === "function" ? kalin : () => kalin;
      yuzey(
        seg,
        (noktalar.length - 1) * kat,
        (u, v) => {
          const p = ara(noktalar, v);
          const y = birimle(cikar(ara(noktalar, v + 0.01), ara(noktalar, v - 0.01)));
          const x = birimle(vektorel(Math.abs(y[1]) > 0.94 ? [1, 0, 0.02] : [0, 1, 0], y));
          const z = vektorel(x, y);
          const q = Math.max(0.0008, r(v));
          return [0, 1, 2].map((a) => p[a] + q * (Math.cos(u * TAU) * x[a] - Math.sin(u * TAU) * z[a]));
        },
        mal,
        don,
      );
    }
    function halka(don, R, r, mal, { seg = 48, kat = 14, yay = 1 } = {}) {
      yuzey(
        kat,
        seg * yay,
        (u, v) => {
          const q = R + r * Math.cos(u * TAU);
          return [q * Math.cos(v * TAU * yay), r * Math.sin(u * TAU), q * Math.sin(v * TAU * yay)];
        },
        mal,
        don,
      );
    }
    /** Köşeleri yuvarlak kutu, ortası (0, 0, 0). */
    function kutu(don, en, boy, derin, mal, yar = 0.04) {
      const h = [en / 2, boy / 2, derin / 2];
      const r = Math.min(yar, ...h.map((x) => x * 0.98));
      const dizi = (x) => [-x, -x + r * 0.35, -x + r, x - r, x - r * 0.35, x];
      const ice = (p) => p.map((x, a) => Math.max(-h[a] + r, Math.min(h[a] - r, x)));
      for (const [a, b, c] of [
        [0, 1, 2],
        [1, 2, 0],
        [2, 0, 1],
      ])
        for (const taraf of [1, -1]) {
          const [A, B] = [dizi(h[a]), dizi(h[b])];
          const yonler = new Map();
          yuzey(
            5,
            5,
            (u, v) => {
              const p = [0, 0, 0];
              p[a] = A[Math.round(u * 5)];
              p[b] = B[Math.round(v * 5)];
              p[c] = h[c] * taraf;
              const q = ice(p);
              const y = birimle(cikar(p, q));
              const sonuc = [0, 1, 2].map((i) => q[i] + y[i] * r);
              yonler.set(sonuc, y);
              return sonuc;
            },
            mal,
            don,
            { cevrim: false, sabit: true, normal: (p) => yonler.get(p) },
          );
        }
    }
    /** Yer: x ve z aralığında yükseklik işlevi. Yakın taraf daha sık örülür. */
    function arazi(x0, x1, zYakin, zUzak, yukseklik, mal, nx = 90, nz = 90) {
      yuzey(
        nx,
        nz,
        (u, v) => {
          const x = x0 + (x1 - x0) * u;
          const z = zYakin + (zUzak - zYakin) * v ** 1.8;
          return [x, yukseklik(x, z), z];
        },
        mal,
        null,
        { cevrim: false },
      );
    }

    return {
      yuzey,
      kure,
      torna,
      boru,
      halka,
      kutu,
      arazi,
      bitir: () => ({ veri: new Uint8Array(veri, 0, adet * BOYUT), sira: sira.subarray(0, siraAdet), adet }),
    };
  }

  // ---------- Gölgelendiriciler ----------

  const ORTAK = `#version 300 es
precision highp float;precision highp int;precision highp sampler2DArray;precision highp sampler2DShadow;precision highp samplerCube;
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float gur(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*gur(p);p=p*2.03+7.1;a*=.5;}return s;}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
`;
  const TAM = `#version 300 es
out vec2 vU;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);vU=p*.5+.5;gl_Position=vec4(p,1,1);}`;

  // Bütün dokular burada formülle üretilir: xy normal haritası, z parlaklık, w ikinci renk maskesi.
  const DOKU = `${ORTAK}in vec2 vU;out vec4 o;uniform int uK;
float pn(vec2 p,float n){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(h21(mod(i,n)),h21(mod(i+vec2(1,0),n)),f.x),mix(h21(mod(i+vec2(0,1),n)),h21(mod(i+1.,n)),f.x),f.y);}
float pf(vec2 u,float n){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*pn(u*n,n);n*=2.;a*=.5;}return s;}
vec3 vor(vec2 u,float n){vec2 p=u*n,i=floor(p),f=fract(p);float a=9.,b=9.,k=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){
vec2 g=vec2(x,y),c=mod(i+g,n);vec2 r=g+vec2(h21(c),h21(c+91.7))*.8+.1-f;float d=dot(r,r);if(d<a){b=a;a=d;k=h21(c+17.3);}else if(d<b)b=d;}
return vec3(sqrt(a),sqrt(b),k);}
vec3 yuk(vec2 u){float h=.5,c=.8,m=0.;
if(uK==0){h=pf(u,24.)*.25;c=.72+pf(u,6.)*.3;}
else if(uK==1){vec2 p=u*vec2(4,10);float s=floor(p.y);p.x+=mod(s,2.)*.5;vec2 f=fract(p),k=vec2(mod(floor(p.x),4.),s);
vec2 d=min(f,1.-f)*vec2(1.,.42);float e=smoothstep(.015,.075,min(d.x,d.y)+(pf(u,32.)-.5)*.03);h=e*(.75+.25*h21(k))+pf(u,40.)*.25;c=mix(.8,.5+.45*h21(k+3.)+.2*pf(u,20.),e);m=1.-e;}
else if(uK==2){float s=floor(u.x*5.),y=fract(u.y+h21(vec2(s,3)));float g=pn(vec2(u.x*90.,y*5.+pn(vec2(u.x*20.,y*6.),20.)*1.),90.);
float a=min(fract(u.x*5.),1.-fract(u.x*5.));float e=smoothstep(0.,.035,a);h=e*.8+g*.16;c=(.5+.3*h21(vec2(s,9))+g*.28)*mix(.3,1.,e);}
else if(uK==3){float g=pf(vec2(u.x*3.+pf(u,4.)*.25,u.y*.5),8.);h=abs(sin((u.x*9.+pf(u,5.)*1.1)*6.2832))*.8+g*.5;c=.35+h*.55;}
else if(uK==4){h=pf(u,16.);c=.45+h*.8;}
else if(uK==5){h=.5+.35*sin((u.y*9.+pf(u,4.)*.9)*6.2832)+pf(u,64.)*.25;c=.72+h*.22;}
else if(uK==6){h=pf(u,8.)*.6+step(.985,pn(u*200.,200.))*.4;c=.93+h*.08;}
else if(uK==7){vec3 v=vor(u,16.);h=(1.-v.x)*.9+v.z*.3;c=.45+.65*v.z*(1.-v.x*.6)+.1;}
else if(uK==8){vec2 p=u*vec2(20,20);p.y+=abs(fract(p.x)-.5)*1.1;vec2 f=fract(p)-.5;h=1.-dot(f,f)*2.6;c=.55+.5*h;}
else if(uK==9){vec3 v=vor(u+pf(u,6.)*.06,5.);h=smoothstep(.0,.16,v.y-v.x)*.55+pf(u,12.)*.7;c=.45+h*.42+v.z*.14;}
else if(uK==10){h=pn(vec2(u.x*4.,u.y*170.),170.)*.12+pf(u,8.)*.1;c=.85+h*.6;}
else if(uK==11){vec3 v=vor(u,13.);h=v.x*v.x*1.1;c=.9+.1*v.x;}
else if(uK==12){vec2 p=abs(fract(u*vec2(4,4))-.5);float q=p.x+p.y;m=step(.14,q)*step(q,.25)+step(q,.07)+step(.44,q)*step(q,.5);
m=clamp(m+step(.46,p.x)*step(fract(u.y*24.),.5),0.,1.);h=pn(u*vec2(80,160),160.)*.5+m*.2;c=.7+h*.35;}
else if(uK==13){vec2 p=u*vec2(4,6),f=fract(p);m=step(.24,f.x)*step(f.x,.76)*step(.2,f.y)*step(f.y,.78);m*=.35+.65*step(.42,h21(floor(p)));h=1.-m*.5+pf(u,30.)*.1;c=.8+pf(u,10.)*.25;}
else if(uK==14){vec3 v=vor(u,6.),w=vor(u+.37,15.);float a=smoothstep(.38,.3,v.x)*.6-smoothstep(.3,.12,v.x)*.9,b=smoothstep(.34,.28,w.x)*.3-smoothstep(.28,.1,w.x)*.45;h=.6+a*.6+b*.6+pf(u,20.)*.25;c=.6+a*.2+b*.15+pf(u,8.)*.35;}
else{vec2 p=fract(u*5.);float a=step(p.x,.4),b=step(p.y,.4);m=a*.5+b*.5;h=pn(u*160.,160.)*.3;c=.9+h*.2;}
return vec3(h,c,m);}
void main(){float e=1./512.;vec3 a=yuk(vU);vec2 g=vec2(yuk(vU+vec2(e,0)).x-a.x,yuk(vU+vec2(0,e)).x-a.x)*9.;
o=vec4(clamp(-g*.5+.5,0.,1.),clamp(a.y*.75,0.,1.),a.z);}`;

  const GOK = `uniform vec3 uUst,uUfuk,uAlt,uGunes,uGunesRenk;uniform vec4 uGok;uniform float uZaman;
vec3 gok(vec3 d){float y=max(d.y,0.);vec3 c=mix(uUfuk,uUst,pow(min(1.,y*1.7),.6));
if(d.y<0.)c=mix(uUfuk,uAlt,min(1.,-d.y*8.));
float s=max(dot(d,uGunes),0.);c+=uGunesRenk*(pow(s,10.)*.05+pow(s,90.)*.14);
if(uGok.y>0.&&d.y>-.02){vec2 p=floor(d.xy/max(.2,-d.z+1.2)*420.);float r=h21(p);c+=step(.9965,r)*uGok.y*(.4+h21(p+5.))*vec3(1,.96,.88);}
if(uGok.w>0.){float n=fbm(d.xy*3.+2.),q=fbm(d.yx*4.+n*2.);c+=uGok.w*(vec3(.55,.12,.45)*pow(n,2.5)+vec3(.05,.25,.5)*pow(q,3.))*2.2;}
if(uGok.x>0.&&d.y>.015){vec2 p=d.xz/(d.y+.12)*.8;p.x+=uZaman*.012;float n=fbm(p),b=smoothstep(.5,.82,n+uGok.x*.22);
float k=fbm(p+uGunes.xz*.25);vec3 r=mix(uUfuk*.75+.08*uGunesRenk,uUfuk+uGunesRenk*.28,clamp((n-k)*3.+.6,0.,1.));c=mix(c,r,b*.85*smoothstep(.015,.12,d.y));}
c+=uGunesRenk*uGok.z*smoothstep(.9988,.9993,s);return c;}
`;

  const KOSE = `layout(location=0)in vec3 aP;layout(location=1)in vec3 aL;layout(location=2)in vec3 aN;layout(location=3)in vec4 aR;layout(location=4)in vec4 aM;layout(location=5)in vec4 aE;
uniform mat4 uVP,uG[12];uniform float uZaman;
vec3 yerlestir(out vec3 N){mat4 G=uG[int(aE.y*255.+.5)];vec3 P=(G*vec4(aP,1)).xyz;N=mat3(G)*aN;
float w=aE.w*.09;P.x+=w*sin(uZaman*1.4+aP.x*.8+aP.z*.6);P.y+=w*.4*sin(uZaman*1.9+aP.x+aP.y);return P;}`;

  const ANA_V = (tanim) => `${ORTAK}${tanim}
${KOSE}
uniform float uKat;out vec3 vP,vN,vL;centroid out vec4 vR,vM,vE;out float vK;
void main(){vec3 N;vec3 P=yerlestir(N);vK=0.;
#ifdef KIL
vK=(float(gl_InstanceID)+1.)/uKat;float yan=1.-max(N.y,0.);
P+=normalize(N+vec3(.22*sin(uZaman*1.1+aP.x*1.7+aP.z*2.),-.5*yan,.1)*vK)*aE.z*.5*vK;
#endif
vP=P;vN=N;vL=aL;vR=aR;vM=aM;vE=aE;gl_Position=uVP*vec4(P,1);
#ifdef KIL
if(aE.z<.004)vK=9.; // tüysüz yer: parça gölgelendirici atar
#endif
}`;

  const ANA_F = (tanim) => `${ORTAK}${tanim}
in vec3 vP,vN,vL;centroid in vec4 vR,vM,vE;in float vK;out vec4 o;
uniform vec3 uGoz,uGunes,uGunesRenk,uDolgu;uniform sampler2DArray uDoku;uniform samplerCube uCevre;uniform sampler2DShadow uGolge;uniform sampler2D uGolgeHam,uYansima;
uniform mat4 uIsikM;uniform vec4 uGolgeA,uNP[4];uniform vec3 uNR[4];uniform vec4 uAyna;uniform vec2 uBoyut;uniform float uZaman,uKes,uOrtam;uniform vec3 uSuRenk;
#ifdef HAYVAN
uniform sampler2D uResim;
#endif
// Yumuşak gölge: önce engelin uzaklığı aranır, uzaktaki engelin kenarı daha çok dağılır.
float golge(vec3 P,vec3 N){if(uGolgeA.x<.5)return 1.;vec4 q=uIsikM*vec4(P+N*uGolgeA.z,1);vec3 s=q.xyz*.5+.5;
if(any(lessThan(s,vec3(0)))||any(greaterThan(s,vec3(1))))return 1.;
float a=ign(gl_FragCoord.xy)*6.2832,r=uGolgeA.y*2.;int n=int(uGolgeA.x);
if(uGolgeA.w>.01){float e=0.,k=0.;for(int i=0;i<8;i++){float t=sqrt((float(i)+.5)/8.),b=a+float(i)*2.39996;float d=textureLod(uGolgeHam,s.xy+vec2(cos(b),sin(b))*t*uGolgeA.y*7.,0.).r;if(d<s.z-.0002){e+=d;k+=1.;}}
if(k<.5)return 1.;r=clamp((s.z-e/k)*uGolgeA.w,uGolgeA.y*1.2,uGolgeA.y*9.);}
float g=0.;for(int i=0;i<n;i++){float t=sqrt((float(i)+.5)/float(n)),b=a+float(i)*2.39996;g+=texture(uGolge,vec3(s.xy+vec2(cos(b),sin(b))*t*r,s.z-.00016));}
return g/float(n);}
vec3 brdf(vec3 N,vec3 V,vec3 L,vec3 alb,vec3 f0,float p,float dif){float nl=dot(N,L);
#ifdef KIL
nl=(nl+.35)/1.35;
#endif
if(nl<=0.)return vec3(0);vec3 H=normalize(V+L);float nh=max(dot(N,H),0.),nv=max(dot(N,V),.05),a=p*p;a*=a;float d=nh*nh*(a-1.)+1.;
float k=(p+1.)*(p+1.)/8.;float g=1./((nv*(1.-k)+k)*(nl*(1.-k)+k)*4.);
vec3 F=f0+(1.-f0)*pow(1.-max(dot(H,V),0.),5.);return(alb*dif*(1.-F)+min(F*a/(3.1416*d*d)*g*3.1416,vec3(6.)))*nl;}
void main(){if(vP.y<uKes)discard;vec3 N=normalize(vN),V=normalize(uGoz-vP);if(dot(N,V)<-.25)N=-N;
int kat=int(vM.z*255.+.5);float pur=max(vM.x,.045),met=vM.y,s=vE.x*15.9375;vec3 alb=pow(clamp(vR.rgb,0.,1.),vec3(2.2));float isi=vM.w*8.;
#ifdef CAM
if(kat==31){vec2 u=vL.xy;float e=gur(vec2(u.x*5.,u.y*3.-uZaman*.9))*gur(vec2(u.x*9.+3.,u.y*5.-uZaman*1.4));
float b=vR.a*smoothstep(.08,.6,e)*vM.x;o=vec4((alb*uOrtam*.6+uGunesRenk*.05)*b,b*.6);return;}
if(kat==30){float f=pow(abs(dot(N,V)),1.6);o=vec4(alb*isi*f*vR.a,0);return;}
#endif
#ifdef HAYVAN
vec4 res=texture(uResim,vL.xy);if(res.a<.45)discard;alb=pow(res.rgb/res.a,vec3(2.2));float koyu=smoothstep(.05,.012,dot(alb,vec3(.33)));pur=mix(.72,.12,koyu);
#else
#ifdef SU
vec2 w=vP.xz*uAyna.w;float t=uZaman*.5;vec2 q=vec2(fbm(w+vec2(t,t*.4)),fbm(w*1.3+vec2(9.-t*.7,t)))-.48;q+=(vec2(fbm(w*4.+t),fbm(w*4.3-t))-.48)*.45;
N=normalize(vec3(q.x*uAyna.z,1,q.y*uAyna.z));alb=uSuRenk;pur=.06;met=0.;
#else
// Üç yönden doku: yüzey açılmadan her şekle oturur. Normal haritası yüzeyin kendi eksenlerine çevrilir.
vec3 x1=dFdx(vP),x2=dFdy(vP),l1=dFdx(vL),l2=dFdy(vL),yg=abs(cross(l1,l2)),ag=pow(yg/(max(max(yg.x,yg.y),yg.z)+1e-9),vec3(4));ag/=dot(ag,vec3(1))+1e-6;
vec3 pa=cross(x2,N),pb=cross(N,x1),ek=vec3(0);vec4 td=vec4(0);
for(int i=0;i<3;i++){vec2 u=i==0?vL.zy:i==1?vL.xz:vL.xy,d1=i==0?l1.zy:i==1?l1.xz:l1.xy,d2=i==0?l2.zy:i==1?l2.xz:l2.xy;
vec4 t=textureGrad(uDoku,vec3(u*s,float(kat)),d1*s,d2*s);td+=t*ag[i];vec3 X=pa*d1.x+pb*d2.x,Y=pa*d1.y+pb*d2.y;float k=inversesqrt(max(max(dot(X,X),dot(Y,Y)),1e-16));ek+=(X*(t.x-.502)+Y*(t.y-.502))*k*ag[i];}
if(s>.01){N=normalize(N+ek*1.5);alb*=td.z*1.45;pur=clamp(pur+(td.z-.6)*.18,.045,1.);
if(kat==1)alb=mix(alb,vec3(.34,.27,.22),td.w);else if(kat==12)alb=mix(alb,vec3(.78,.62,.4),td.w);else if(kat==15)alb*=1.-td.w*.72;
else if(kat==13){alb=mix(alb,vec3(.05,.07,.1),step(.1,td.w));pur=mix(pur,.12,step(.1,td.w));isi*=td.w;if(isi>0.)alb=mix(alb,vec3(1.,.62,.25),step(.5,td.w));}}
#endif
#endif
#ifdef KIL
float r=h31(floor(vL*(s>0.?s*14.:70.))+.5);if(vK>r*.75+.25*h31(floor(vL*31.)+.5))discard;alb*=.5+.75*vK;pur=.85;met=0.;
#endif
vec3 f0=mix(vec3(.04),alb,met),R=reflect(-V,N);float nv=max(dot(N,V),0.);
vec3 c=brdf(N,V,uGunes,alb,f0,pur,1.-met)*uGunesRenk;if(dot(c,c)>0.)c*=golge(vP,normalize(vN));
c+=brdf(N,V,normalize(vec3(.35,.5,1.)),alb,f0,max(pur,.3),1.-met)*uDolgu;
for(int i=0;i<4;i++){if(uNP[i].w<=0.)continue;vec3 L=uNP[i].xyz-vP;float d=length(L),z=max(0.,1.-d/uNP[i].w);if(z>0.)c+=brdf(N,V,L/d,alb,f0,max(pur,.2),1.-met)*uNR[i]*z*z/(.35+d*d);}
// Dolaylı ışık: sahnenin kendisi küp haritaya çizilmişti, komşu yüzeylerin rengi buradan yansır.
vec3 dol=(textureLod(uCevre,N,5.).rgb*2.+textureLod(uCevre,normalize(N+vec3(.6,.3,0)),5.).rgb+textureLod(uCevre,normalize(N+vec3(-.6,.3,0)),5.).rgb)*.25;
vec3 yan=textureLod(uCevre,R,sqrt(pur)*5.6).rgb;
#ifndef KIL
if(uAyna.y>.5&&abs(vP.y-uAyna.x)<.035&&vN.y>.8){vec2 u=gl_FragCoord.xy/uBoyut+N.xz*vec2(.09,.13);yan=mix(yan,textureLod(uYansima,u,0.).rgb,smoothstep(.75,.35,pur));}
#endif
vec4 e0=pur*vec4(-1,-.0275,-.572,.022)+vec4(1,.0425,1.04,-.04);float a4=min(e0.x*e0.x,exp2(-9.28*nv))*e0.x+e0.y;vec2 ab=vec2(-1.04,1.04)*a4+e0.zw;
vec3 pay=f0*ab.x+ab.y;
#ifdef CAM
float fr=.04+.96*pow(1.-nv,4.);vec3 ay=yan*fr*1.3+brdf(N,V,uGunes,vec3(0),vec3(.04),.08,0.)*uGunesRenk*.6;float al=clamp(vM.y+fr*.5,0.,.95);o=vec4(ay+alb*uOrtam*vM.y*.6+alb*isi,al);return;
#endif
c+=(dol*alb*(1.-met)+yan*pay)*uOrtam;c+=alb*isi;
#ifdef SU
c+=pow(max(dot(R,uGunes),0.),220.)*uGunesRenk*2.;
#endif
o=vec4(min(c,vec3(40)),1);}`;

  const GOLGE_V = `#version 300 es
precision highp float;${KOSE}
void main(){vec3 N;gl_Position=uVP*vec4(yerlestir(N),1);}`;
  const GOLGE_F = `#version 300 es
precision mediump float;void main(){}`;

  const GOK_F = `${ORTAK}${GOK}in vec2 vU;out vec4 o;uniform mat3 uYon;uniform vec4 uMercek;
void main(){vec2 n=vU*2.-1.;o=vec4(gok(normalize(uYon*vec3((n-uMercek.zw)*uMercek.xy,-1))),1);}`;

  // Sis, hacimli ışık ve köşe gölgesi yarım çözünürlükte tek geçişte hesaplanır.
  const HACIM_F = `${ORTAK}in vec2 vU;layout(location=0)out vec4 o;layout(location=1)out vec4 oA;
uniform sampler2D uDerin;uniform sampler2DShadow uGolge;uniform mat4 uIsikM;uniform vec4 uMercek;uniform vec3 uGoz,uGunes,uGunesRenk,uSisRenk;uniform vec4 uSis;uniform vec2 uYakin;uniform float uAdim;
float dz(vec2 u){float d=textureLod(uDerin,u,0.).r;return uYakin.x*uYakin.y/(uYakin.y-d*(uYakin.y-uYakin.x));}
vec3 yol(vec2 u){return vec3((u*2.-1.-uMercek.zw)*uMercek.xy,-1);}
void main(){float z=dz(vU);vec3 y=yol(vU);vec3 P=y*z;float g=ign(gl_FragCoord.xy);
vec2 px=1./vec2(textureSize(uDerin,0));float ao=1.;
if(z<60.){vec3 a=yol(vU+vec2(px.x,0))*dz(vU+vec2(px.x,0))-P,a2=P-yol(vU-vec2(px.x,0))*dz(vU-vec2(px.x,0));if(abs(a2.z)<abs(a.z))a=a2;
vec3 b=yol(vU+vec2(0,px.y))*dz(vU+vec2(0,px.y))-P,b2=P-yol(vU-vec2(0,px.y))*dz(vU-vec2(0,px.y));if(abs(b2.z)<abs(b.z))b=b2;
vec3 N=normalize(cross(a,b));float t=0.;const int n=10;float r=.55;
for(int i=0;i<n;i++){float k=(float(i)+.5)/float(n),q=g*6.2832+float(i)*2.39996;vec2 u=vU+vec2(cos(q),sin(q))*k*r/(z*uMercek.xy*2.);vec3 D=yol(u)*dz(u)-P;float d=dot(D,D);t+=max(0.,dot(D,N)-.004*z)/(d+.02)*smoothstep(r*r*2.5,0.,d);}
ao=clamp(1.-t*.84/float(n),0.,1.);}
float U=length(y),son=min(z,uSis.z);vec3 d=y/U;float ad=son*U/uAdim,T=1.;vec3 S=vec3(0);float m=dot(d,uGunes);float hg=.115/pow(1.27-m,1.5)+.04;
for(float i=0.;i<uAdim;i++){vec3 q=uGoz+d*ad*(i+g);float yo=uSis.x*exp(-max(q.y,0.)*uSis.y);vec3 s=(uIsikM*vec4(q,1)).xyz*.5+.5;float l=(all(greaterThan(s,vec3(0)))&&all(lessThan(s,vec3(1))))?textureLod(uGolge,vec3(s.xy,s.z-.0003),0.):1.;
float e=exp(-yo*ad);S+=T*(1.-e)*(uSisRenk+uGunesRenk*l*hg*uSis.w);T*=e;}
if(z>son){float yo=uSis.x*exp(-max(uGoz.y+d.y*son*U*1.5,0.)*uSis.y),e=exp(-yo*min(z-son,160.)*U);S+=T*(1.-e)*(uSisRenk+uGunesRenk*hg*uSis.w*.6);T*=e;}
o=vec4(S,T);oA=vec4(ao,0,0,1);}`;
  const BULANIK_F = `#version 300 es
precision highp float;in vec2 vU;layout(location=0)out vec4 o;layout(location=1)out vec4 oA;uniform sampler2D uA,uB,uDerin;
void main(){vec2 p=1./vec2(textureSize(uA,0));float d=1.-textureLod(uDerin,vU,0.).r,w=0.;vec4 a=vec4(0),b=vec4(0);
for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 u=vU+vec2(x,y)*p;float e=1.-textureLod(uDerin,u,0.).r,k=max(.002,1.-abs(e-d)/(d+1e-5)*9.);a+=texture(uA,u)*k;b+=texture(uB,u)*k;w+=k;}o=a/w;oA=b/w;}`;
  const ASAGI_F = `#version 300 es
precision highp float;in vec2 vU;out vec4 o;uniform sampler2D uA,uB;uniform float uIlk;
vec3 al(vec2 u){vec3 c=texture(uA,u).rgb;if(uIlk>.5){vec4 v=texture(uB,u);c=c*v.a+v.rgb;float p=max(c.r,max(c.g,c.b));c*=max(p-1.15,0.)/max(p,.001);c=min(c,vec3(7.));}return c;}
void main(){vec2 p=1./vec2(textureSize(uA,0));o=vec4((al(vU)*2.+al(vU+p)+al(vU-p)+al(vU+vec2(p.x,-p.y))+al(vU+vec2(-p.x,p.y)))/6.,1);}`;
  const YUKARI_F = `#version 300 es
precision highp float;in vec2 vU;out vec4 o;uniform sampler2D uA;
void main(){vec2 p=1.2/vec2(textureSize(uA,0));vec3 c=vec3(0);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)c+=texture(uA,vU+vec2(x,y)*p).rgb*float((2-abs(x))*(2-abs(y)));o=vec4(c*.043,1);}`;
  const TON = `vec3 ton(vec3 c){c*=.72;return clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);}
vec3 bitir(vec3 c){c=pow(ton(c),vec3(1./2.2));float l=dot(c,vec3(.3,.59,.11));return clamp(mix(vec3(l),c,1.14),0.,1.);}`;
  const SON_F = `${ORTAK}${TON}in vec2 vU;out vec4 o;uniform sampler2D uA,uB,uC,uD;uniform float uPoz;uniform vec2 uUstKarart;
void main(){vec4 v=texture(uB,vU);vec3 c=texture(uA,vU).rgb*mix(1.,texture(uC,vU).r,.85)*v.a+v.rgb;c+=texture(uD,vU).rgb*.24;c=bitir(c*uPoz);
vec2 q=vU-.5;c*=1.-dot(q,q)*.42;c*=1.-.3*smoothstep(uUstKarart.x,uUstKarart.y,vU.y);o=vec4(c+(ign(gl_FragCoord.xy)-.5)/200.,1);}`;
  // Bir kez çizilmiş sabit manzarayı rengi ve derinliğiyle geri koyar, üstüne hareketliler çizilir.
  const TABAN_F = `${ORTAK}in vec2 vU;out vec4 o;uniform sampler2D uA,uDerin;void main(){o=texture(uA,vU);gl_FragDepth=textureLod(uDerin,vU,0.).r;}`;
  const PARCA_F = `${ORTAK}${TON}in vec2 vU;out vec4 o;uniform sampler2D uA;uniform float uPoz;
void main(){vec4 c=texture(uA,vU);o=c.a<.004?vec4(0):vec4(bitir(c.rgb/c.a*uPoz),min(c.a,1.));}`;

  // ---------- GPU ----------

  function kur(tuval, secenek = {}) {
    const gl = tuval.getContext("webgl2", { alpha: false, antialias: false, depth: false, ...secenek });
    if (!gl) return null;
    if (!gl.getExtension("EXT_color_buffer_float") && !gl.getExtension("EXT_color_buffer_half_float")) return null;
    const enCokOrnek = Math.max(1, ...(gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES) || []));
    const paralel = gl.getExtension("KHR_parallel_shader_compile");
    const bos = gl.createVertexArray();

    const KAYNAK = {
      ana: [ANA_V(""), ANA_F("")],
      kil: [ANA_V("#define KIL"), ANA_F("#define KIL")],
      cam: [ANA_V("#define CAM"), ANA_F("#define CAM")],
      su: [ANA_V("#define SU"), ANA_F("#define SU")],
      hayvan: [ANA_V("#define HAYVAN"), ANA_F("#define HAYVAN")],
      hayvanKil: [ANA_V("#define HAYVAN\n#define KIL"), ANA_F("#define HAYVAN\n#define KIL")],
      golge: [GOLGE_V, GOLGE_F],
      doku: [TAM, DOKU],
      gok: [TAM, GOK_F],
      hacim: [TAM, HACIM_F],
      bulanik: [TAM, BULANIK_F],
      asagi: [TAM, ASAGI_F],
      yukari: [TAM, YUKARI_F],
      son: [TAM, SON_F],
      parca: [TAM, PARCA_F],
      taban: [TAM, TABAN_F],
    };
    const prog = {};
    for (const [ad, [v, f]] of Object.entries(KAYNAK)) {
      const p = gl.createProgram();
      const parcalar = [
        [gl.VERTEX_SHADER, v],
        [gl.FRAGMENT_SHADER, f],
      ].map(([tur, kod]) => {
        const s = gl.createShader(tur);
        gl.shaderSource(s, kod);
        gl.compileShader(s);
        gl.attachShader(p, s);
        return s;
      });
      gl.linkProgram(p);
      prog[ad] = { p, parcalar, yer: new Map() };
    }

    /** Derleme arka planda bitsin, oyun donmasın. Hata varsa söz reddedilir. */
    async function derle() {
      for (const [ad, { p, parcalar }] of Object.entries(prog)) {
        while (paralel && !gl.isContextLost() && !gl.getProgramParameter(p, paralel.COMPLETION_STATUS_KHR))
          await new Promise((b) => setTimeout(b, 16));
        if (!gl.getProgramParameter(p, gl.LINK_STATUS))
          throw new Error(`${ad}: ${parcalar.map((s) => gl.getShaderInfoLog(s)).join("\n")} ${gl.getProgramInfoLog(p)}`);
        await new Promise((b) => setTimeout(b, 0));
      }
    }

    let simdiki;
    const kullan = (ad) => {
      simdiki = prog[ad];
      gl.useProgram(simdiki.p);
    };
    const yer = (ad) => {
      if (!simdiki.yer.has(ad)) simdiki.yer.set(ad, gl.getUniformLocation(simdiki.p, ad));
      return simdiki.yer.get(ad);
    };
    /** Sayı ve dizileri uzunluğuna göre gönderir. */
    function ver(degerler) {
      for (const [ad, d] of Object.entries(degerler)) {
        const y = yer(ad);
        if (!y) continue;
        if (typeof d === "number") gl.uniform1f(y, d);
        else if (d.length === 2) gl.uniform2fv(y, d);
        else if (d.length === 3) gl.uniform3fv(y, d);
        else if (d.length === 4) gl.uniform4fv(y, d);
        else if (d.length === 9) gl.uniformMatrix3fv(y, false, d);
        else gl.uniformMatrix4fv(y, false, d);
      }
    }
    function dokuBagla(degerler) {
      Object.entries(degerler).forEach(([ad, [tur, t, ornek = null]], i) => {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(tur, t);
        gl.bindSampler(i, ornek);
        const y = yer(ad);
        if (y) gl.uniform1i(y, i);
      });
    }
    function tamEkran() {
      gl.bindVertexArray(bos);
      gl.disable(gl.DEPTH_TEST);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    function doku(en, boy, bicim, { tur = gl.TEXTURE_2D, suzgec = gl.LINEAR, mip = 1 } = {}) {
      const t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(tur, t);
      gl.texStorage2D(tur, mip, bicim, en, boy);
      gl.texParameteri(tur, gl.TEXTURE_MIN_FILTER, mip > 1 ? gl.LINEAR_MIPMAP_LINEAR : suzgec);
      gl.texParameteri(tur, gl.TEXTURE_MAG_FILTER, suzgec);
      gl.texParameteri(tur, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(tur, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    }
    /** Çizim hedefi. ornek > 1 ise kenarları yumuşatan çok örnekli tampon da kurulur. */
    function hedef(en, boy, { renkler: bicimler = [gl.RGBA16F], derinlik = false, ornek = 1 } = {}) {
      ornek = Math.min(ornek, enCokOrnek);
      const h = { en, boy, renk: [], fb: gl.createFramebuffer(), cok: null, sil };
      const tampon = [];
      gl.bindFramebuffer(gl.FRAMEBUFFER, h.fb);
      bicimler.forEach((b, i) => {
        h.renk.push(doku(en, boy, b));
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, h.renk[i], 0);
      });
      gl.drawBuffers(bicimler.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
      if (derinlik) {
        h.derin = doku(en, boy, gl.DEPTH_COMPONENT24, { suzgec: gl.NEAREST });
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, h.derin, 0);
      }
      if (ornek > 1) {
        h.cok = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, h.cok);
        for (const [ek, b] of [
          [gl.COLOR_ATTACHMENT0, bicimler[0]],
          [gl.DEPTH_ATTACHMENT, gl.DEPTH_COMPONENT24],
        ]) {
          const rb = gl.createRenderbuffer();
          gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
          gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ornek, b, en, boy);
          gl.framebufferRenderbuffer(gl.FRAMEBUFFER, ek, gl.RENDERBUFFER, rb);
          tampon.push(rb);
        }
      }
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error("çizim hedefi kurulamadı");
      function sil() {
        h.renk.forEach((t) => gl.deleteTexture(t));
        if (h.derin) gl.deleteTexture(h.derin);
        tampon.forEach((t) => gl.deleteRenderbuffer(t));
        gl.deleteFramebuffer(h.fb);
        if (h.cok) gl.deleteFramebuffer(h.cok);
      }
      return h;
    }
    function hedefeCiz(h, cok = false) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, h ? (cok && h.cok) || h.fb : null);
      gl.viewport(0, 0, h ? h.en : tuval.width, h ? h.boy : tuval.height);
    }
    function cozumle(h) {
      if (!h.cok) return;
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, h.cok);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, h.fb);
      gl.blitFramebuffer(0, 0, h.en, h.boy, 0, 0, h.en, h.boy, gl.COLOR_BUFFER_BIT | (h.derin ? gl.DEPTH_BUFFER_BIT : 0), gl.NEAREST);
    }

    /** Ağı ekran kartına yükler. Hareketli üçgenler sıranın sonuna alınır, ayrı çizilebilsin. */
    function yukle({ veri, sira: ham, adet }) {
      if (!adet) return null;
      const kose = new Uint8Array(veri.buffer || veri, veri.byteOffset || 0);
      const sira = new Uint32Array(ham.length);
      let sabit = 0;
      for (const hareketli of [false, true])
        for (let i = 0, n = hareketli ? sabit : 0; i < ham.length; i += 3) {
          if (kose[ham[i] * BOYUT + 41] > 0 !== hareketli) continue;
          sira.set([ham[i], ham[i + 1], ham[i + 2]], n);
          n += 3;
          if (!hareketli) sabit = n;
        }
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      const [vb, ib] = [gl.createBuffer(), gl.createBuffer()];
      gl.bindBuffer(gl.ARRAY_BUFFER, vb);
      gl.bufferData(gl.ARRAY_BUFFER, veri, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, sira, gl.STATIC_DRAW);
      [
        [3, gl.FLOAT, false, 0],
        [3, gl.FLOAT, false, 12],
        [3, gl.SHORT, true, 24],
        [4, gl.UNSIGNED_BYTE, true, 32],
        [4, gl.UNSIGNED_BYTE, true, 36],
        [4, gl.UNSIGNED_BYTE, true, 40],
      ].forEach(([n, tur, oranli, kayma], i) => {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, n, tur, oranli, BOYUT, kayma);
      });
      gl.bindVertexArray(null);
      return {
        vao,
        n: sira.length,
        sabit,
        sil() {
          gl.deleteVertexArray(vao);
          gl.deleteBuffer(vb);
          gl.deleteBuffer(ib);
        },
      };
    }
    /** bolum: "sabit" ya da "hareketli" üçgenler; boşsa hepsi. */
    function agCiz(a, kopya = 0, bolum = null) {
      if (!a) return;
      const bas = bolum === "hareketli" ? a.sabit : 0;
      const n = (bolum === "sabit" ? a.sabit : a.n) - bas;
      if (!n) return;
      gl.bindVertexArray(a.vao);
      if (kopya) gl.drawElementsInstanced(gl.TRIANGLES, n, gl.UNSIGNED_INT, bas * 4, kopya);
      else gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_INT, bas * 4);
    }

    // ----- Bir kez üretilenler -----

    const KATMAN = 16;
    let dokular;
    const hamOrnek = gl.createSampler();
    gl.samplerParameteri(hamOrnek, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.samplerParameteri(hamOrnek, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.samplerParameteri(hamOrnek, gl.TEXTURE_COMPARE_MODE, gl.NONE);

    function dokulariUret(boyut) {
      const mip = Math.log2(boyut) + 1;
      dokular = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, dokular);
      gl.texStorage3D(gl.TEXTURE_2D_ARRAY, mip, gl.RGBA8, boyut, boyut, KATMAN);
      const fb = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.viewport(0, 0, boyut, boyut);
      kullan("doku");
      gl.disable(gl.BLEND);
      for (let i = 0; i < KATMAN; i++) {
        gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, dokular, 0, i);
        gl.uniform1i(yer("uK"), i);
        tamEkran();
      }
      gl.deleteFramebuffer(fb);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, dokular);
      gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
      if (aniso) gl.texParameterf(gl.TEXTURE_2D_ARRAY, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    }

    // ----- Sahne -----

    const YAKIN = 0.3;
    const UZAK = 320;
    const CEVRE = 128;
    let sahne = null; // yüklenmiş ağlar ve ışık
    let kalite = null;
    let hedefler = null;
    let golgeH = null;
    let cevreler = null;
    const GRUP = 12; // 0 hareketsiz, 11 tanesi oynar
    const gruplar = new Float32Array(16 * GRUP);
    let taban = null; // sabit manzaranın hazır resmi

    function kaliteAyarla(k) {
      if (kalite && golgeH && kalite.golge !== k.golge) {
        golgeH.sil();
        golgeH = null;
      }
      kalite = k;
      if (!dokular) dokulariUret(k.doku);
      if (!golgeH) {
        const t = doku(k.golge, k.golge, gl.DEPTH_COMPONENT24);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
        const fb = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0);
        gl.drawBuffers([gl.NONE]);
        gl.readBuffer(gl.NONE);
        golgeH = {
          t,
          fb,
          sil() {
            gl.deleteTexture(t);
            gl.deleteFramebuffer(fb);
          },
        };
      }
      if (!cevreler) {
        cevreler = [0, 1].map(() => doku(CEVRE, CEVRE, gl.RGBA16F, { tur: gl.TEXTURE_CUBE_MAP, mip: 8 }));
      }
    }

    function boyutla(en, boy) {
      if (hedefler?.en === en && hedefler.boy === boy && hedefler.kalite === kalite) return;
      hedefler?.sil();
      hedefler = null;
      taban?.sil();
      taban = null;
      const yari = [Math.max(1, en >> 1), Math.max(1, boy >> 1)];
      const ana = hedef(en, boy, { derinlik: true, ornek: kalite.ornek });
      const ayna = hedef(...yari, { derinlik: true });
      const hacim = [0, 1].map(() => hedef(...yari, { renkler: [gl.RGBA16F, gl.RGBA8] }));
      const parlama = [];
      for (let [e, b] = yari; parlama.length < 6 && e > 4 && b > 4; e >>= 1, b >>= 1) parlama.push(hedef(e, b));
      hedefler = {
        en,
        boy,
        kalite,
        ana,
        ayna,
        hacim,
        parlama,
        sil: () => [ana, ayna, ...hacim, ...parlama].forEach((h) => h.sil()),
      };
    }

    /**
     * s: { agOpak, agKil, agCam, agSu, isik, goz, mercek, golgeKutu, sonda, su3, lambalar, hareket(t, grup), ustKarart }
     * Ağları yükler, sonra çevre haritasını iki turda çizer: önce gök, sonra göğün aydınlattığı sahne.
     */
    function sahneKur(s) {
      if (sahne) for (const a of [sahne.opak, sahne.kil, sahne.cam, sahne.su]) a?.sil();
      sahne = { ...s, opak: yukle(s.agOpak), kil: yukle(s.agKil), cam: yukle(s.agCam), su: yukle(s.agSu) };
      sahne.agOpak = sahne.agKil = sahne.agCam = sahne.agSu = null; // köşeler artık ekran kartında
      const [R, D] = [s.golgeKutu.r, 70];
      const m = s.golgeKutu.m;
      const g = s.isik.gunes;
      const bakis = bak(topla(m, g.map((x) => x * D)), m, Math.abs(g[1]) > 0.98 ? [1, 0, 0] : [0, 1, 0]);
      sahne.isikM = carp([1 / R, 0, 0, 0, 0, 1 / R, 0, 0, 0, 0, -1 / D, 0, 0, 0, -1, 1], bakis);
      if (taban) taban.hazir = false;
      hareketEt(0);
      golgeCiz(0);
      cevreCiz();
    }

    function hareketEt(t) {
      for (let i = 0; i < GRUP; i++) gruplar.set(BIRIM, i * 16);
      sahne.hareket?.(t, (i, don) => gruplar.set(don.m, i * 16));
    }

    function golgeCiz(t, bolum) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, golgeH.fb);
      gl.viewport(0, 0, kalite.golge, kalite.golge);
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      kullan("golge");
      ver({ uVP: sahne.isikM, uZaman: t });
      gl.uniformMatrix4fv(yer("uG[0]"), false, gruplar);
      agCiz(sahne.opak, 0, bolum);
      agCiz(sahne.kil, 0, bolum);
    }

    const gokDegerleri = (t) => {
      const i = sahne.isik;
      return { uUst: i.ust, uUfuk: i.ufuk, uAlt: i.alt, uGunes: i.gunes, uGunesRenk: i.gunesRenk, uGok: i.gok, uZaman: t };
    };

    /** Bütün malzeme gölgelendiricilerinin ortak girdileri. */
    function malzeme(ad, { VP, goz, t = 0, cevre = cevreler[1], golgeli = true, ayna = null, kes = -1000, boyut = [1, 1], ek = {}, isikEk = null, G = gruplar, resim = null }) {
      kullan(ad);
      const i = isikEk || sahne.isik;
      const su = sahne.su3 || {};
      ver({
        uVP: VP,
        uGoz: goz,
        uZaman: t,
        uGunes: i.gunes,
        uGunesRenk: i.gunesRenk,
        uDolgu: i.dolgu,
        uOrtam: i.ortam ?? 1,
        uIsikM: sahne.isikM,
        uGolgeA: golgeli ? [kalite.golgeOrnek, 1 / kalite.golge, 0.03, kalite.yumusakGolge ? 0.32 : 0] : [0, 0, 0, 0],
        uAyna: [su.y ?? -99, ayna ? 1 : 0, su.dalga ?? 0.1, su.siklik ?? 1],
        uSuRenk: su.renk || [0, 0, 0],
        uKes: kes,
        uBoyut: boyut,
        uKat: kalite.kil,
        ...ek,
      });
      gl.uniformMatrix4fv(yer("uG[0]"), false, G);
      const np = new Float32Array(16);
      const nr = new Float32Array(12);
      if (!isikEk)
        (sahne.lambalar || []).slice(0, 4).forEach((l, n) => {
          np.set([...l.p, l.u], n * 4);
          const k = l.titrek ? 1 + 0.18 * Math.sin(t * 9 + n) + 0.12 * Math.sin(t * 23) : 1;
          nr.set(
            l.r.map((x) => x * k),
            n * 3,
          );
        });
      gl.uniform4fv(yer("uNP[0]"), np);
      gl.uniform3fv(yer("uNR[0]"), nr);
      dokuBagla({
        uDoku: [gl.TEXTURE_2D_ARRAY, dokular],
        uCevre: [gl.TEXTURE_CUBE_MAP, cevre],
        uGolge: [gl.TEXTURE_2D, golgeH.t],
        uGolgeHam: [gl.TEXTURE_2D, golgeH.t, hamOrnek],
        uYansima: [gl.TEXTURE_2D, ayna],
        uResim: [gl.TEXTURE_2D, resim],
      });
    }

    function gokCiz(yon, mercek, t) {
      kullan("gok");
      ver({ ...gokDegerleri(t), uYon: yon, uMercek: mercek });
      gl.disable(gl.BLEND);
      gl.depthMask(false);
      tamEkran();
      gl.depthMask(true);
      gl.enable(gl.DEPTH_TEST);
    }

    function cevreCiz() {
      const YUZLER = [
        [[1, 0, 0], [0, -1, 0]],
        [[-1, 0, 0], [0, -1, 0]],
        [[0, 1, 0], [0, 0, 1]],
        [[0, -1, 0], [0, 0, -1]],
        [[0, 0, 1], [0, -1, 0]],
        [[0, 0, -1], [0, -1, 0]],
      ];
      const fb = gl.createFramebuffer();
      const db = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, db);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, CEVRE, CEVRE);
      const p = sahne.sonda;
      const n = 0.05;
      const izd = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -(UZAK + n) / (UZAK - n), -1, 0, 0, (-2 * UZAK * n) / (UZAK - n), 0];
      for (let tur = 0; tur < 2; tur++) {
        YUZLER.forEach(([yon, yukari], i) => {
          gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
          gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, cevreler[tur], 0);
          gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, db);
          gl.viewport(0, 0, CEVRE, CEVRE);
          gl.depthMask(true);
          gl.clear(gl.DEPTH_BUFFER_BIT);
          const g = bak(p, topla(p, yon), yukari);
          gokCiz([g[0], g[4], g[8], g[1], g[5], g[9], g[2], g[6], g[10]], [1, 1, 0, 0], 0);
          if (!tur) return;
          malzeme("ana", { VP: carp(izd, g), goz: p, cevre: cevreler[0] });
          agCiz(sahne.opak);
          agCiz(sahne.kil);
        });
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_CUBE_MAP, cevreler[tur]);
        gl.generateMipmap(gl.TEXTURE_CUBE_MAP);
      }
      gl.deleteFramebuffer(fb);
      gl.deleteRenderbuffer(db);
    }

    const DUZ = [1, 0, 0, 0, 1, 0, 0, 0, 1];
    function aynaCiz(VP, t, bolum) {
      if (!sahne.su3) return;
      const { goz, mercek, su3 } = sahne;
      const y = su3.y;
      hedefeCiz(hedefler.ayna);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gokCiz([1, 0, 0, 0, -1, 0, 0, 0, 1], mercek, t);
      malzeme("ana", { VP: carp(VP, T(0, 2 * y, 0).s(1, -1, 1).m), goz: [goz[0], 2 * y - goz[1], goz[2]], t, kes: y + 0.004 });
      agCiz(sahne.opak, 0, bolum);
      agCiz(sahne.kil, 0, bolum);
    }
    function katiCiz(ortak, bolum) {
      malzeme("ana", ortak);
      agCiz(sahne.opak, 0, bolum);
      agCiz(sahne.kil, 0, bolum);
    }
    function kilCiz(ortak, bolum) {
      if (!sahne.kil) return;
      malzeme("kil", ortak);
      agCiz(sahne.kil, kalite.kil, bolum);
    }

    /** Hareket etmeyen her şeyi bir kez çizip saklar. */
    function tabanCiz(VP, ortak) {
      const { ana, en, boy } = hedefler;
      if (!taban) taban = hedef(en, boy, { derinlik: true });
      golgeCiz(0, "sabit");
      aynaCiz(VP, 0, "sabit");
      hedefeCiz(ana, true);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gokCiz(DUZ, sahne.mercek, 0);
      katiCiz(ortak, "sabit");
      kilCiz(ortak, "sabit");
      cozumle(ana);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, ana.fb);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, taban.fb);
      gl.blitFramebuffer(0, 0, en, boy, 0, 0, en, boy, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST);
      taban.hazir = true;
    }

    /**
     * Sahnenin bir karesini tuvale çizer.
     * hafif: sabit manzara hazır resimden gelir, yalnız su, buhar ve hareketliler yeniden çizilir.
     */
    function kare(t, hafif = false) {
      const { ana, ayna, hacim, parlama, en, boy } = hedefler;
      const { goz, mercek, isik: i } = sahne;
      const boyut = [en, boy];
      const izd = [1 / mercek[0], 0, 0, 0, 0, 1 / mercek[1], 0, 0, -mercek[2], -mercek[3], -(UZAK + YAKIN) / (UZAK - YAKIN), -1, 0, 0, (-2 * UZAK * YAKIN) / (UZAK - YAKIN), 0];
      const VP = carp(izd, T(-goz[0], -goz[1], -goz[2]).m);
      const ortak = { VP, goz, t, ayna: sahne.su3 ? ayna.renk[0] : null, boyut };
      if (t && sahne.hareket) hareketEt(t);
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      const bolum = hafif ? "hareketli" : null;
      if (hafif) {
        if (!taban?.hazir) tabanCiz(VP, { ...ortak, t: 0 });
        hedefeCiz(ana, true);
        kullan("taban");
        dokuBagla({ uA: [gl.TEXTURE_2D, taban.renk[0]], uDerin: [gl.TEXTURE_2D, taban.derin] });
        gl.bindVertexArray(bos);
        gl.enable(gl.DEPTH_TEST);
        gl.depthFunc(gl.ALWAYS);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.depthFunc(gl.LESS);
      } else {
        if (t) golgeCiz(t);
        if (taban) taban.hazir = false; // gölge ve ayna değişti
        aynaCiz(VP, t);
        hedefeCiz(ana, true);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        gokCiz(DUZ, mercek, t);
      }
      katiCiz(ortak, bolum);
      if (sahne.su) {
        malzeme("su", ortak);
        agCiz(sahne.su);
      }
      kilCiz(ortak, bolum);
      if (sahne.cam) {
        malzeme("cam", ortak);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.depthMask(false);
        agCiz(sahne.cam);
        gl.depthMask(true);
        gl.disable(gl.BLEND);
      }
      cozumle(ana);

      const D = [gl.TEXTURE_2D, ana.derin];
      hedefeCiz(hacim[0]);
      kullan("hacim");
      ver({ uIsikM: sahne.isikM, uMercek: mercek, uGoz: goz, uGunes: i.gunes, uGunesRenk: i.gunesRenk, uSisRenk: i.sisRenk, uSis: i.sis, uYakin: [YAKIN, UZAK], uAdim: kalite.hacim });
      dokuBagla({ uDerin: D, uGolge: [gl.TEXTURE_2D, golgeH.t] });
      tamEkran();
      hedefeCiz(hacim[1]);
      kullan("bulanik");
      dokuBagla({ uA: [gl.TEXTURE_2D, hacim[0].renk[0]], uB: [gl.TEXTURE_2D, hacim[0].renk[1]], uDerin: D });
      tamEkran();

      kullan("asagi");
      parlama.forEach((h, n) => {
        hedefeCiz(h);
        ver({ uIlk: n ? 0 : 1 });
        dokuBagla({ uA: [gl.TEXTURE_2D, n ? parlama[n - 1].renk[0] : ana.renk[0]], uB: [gl.TEXTURE_2D, hacim[1].renk[0]] });
        tamEkran();
      });
      kullan("yukari");
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      for (let n = parlama.length - 1; n > 0; n--) {
        hedefeCiz(parlama[n - 1]);
        dokuBagla({ uA: [gl.TEXTURE_2D, parlama[n].renk[0]] });
        tamEkran();
      }
      gl.disable(gl.BLEND);

      hedefeCiz(null);
      kullan("son");
      ver({ uPoz: i.poz, uUstKarart: sahne.ustKarart });
      dokuBagla({
        uA: [gl.TEXTURE_2D, ana.renk[0]],
        uB: [gl.TEXTURE_2D, hacim[1].renk[0]],
        uC: [gl.TEXTURE_2D, hacim[1].renk[1]],
        uD: [gl.TEXTURE_2D, parlama[0].renk[0]],
      });
      tamEkran();
    }

    // Işığı bölümden bağımsız: harflerin rengi gece de aynı okunsun. Yansıması bölümün çevresinden gelir.
    const PARCA_ISIK = { gunes: birimle([-0.5, 0.8, 0.75]), gunesRenk: [1.55, 1.5, 1.4], dolgu: [0.55, 0.55, 0.6], ortam: 0.35 };

    function resimYukle(resim) {
      const t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, resim);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    }

    /**
     * Küçük bir 3D parçayı (top, soba, hayvan) saydam zeminli resme çevirir.
     * bolge: [sol, alt, sağ, üst] dünya birimi; resim: hayvanın 2D çizimi (varsa bolge 0-1 arasıdır).
     */
    function parca({ opak, kil = null, resim = null, bolge, en, isik: isikEk = {} }) {
      const [x0, y0, x1, y1] = bolge;
      const boy = Math.max(1, Math.round((en * (y1 - y0)) / (x1 - x0)));
      const h = hedef(en, boy, { derinlik: true, ornek: 4 });
      const cikis = hedef(en, boy, { renkler: [gl.RGBA8] });
      const VP = [2 / (x1 - x0), 0, 0, 0, 0, 2 / (y1 - y0), 0, 0, 0, 0, -0.1, 0, -(x1 + x0) / (x1 - x0), -(y1 + y0) / (y1 - y0), 0, 1];
      const G = new Float32Array(16 * GRUP);
      for (let i = 0; i < GRUP; i++) G.set(BIRIM, i * 16);
      const doku2 = resim && resimYukle(resim);
      hedefeCiz(h, true);
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const ortak = { VP, goz: [(x0 + x1) / 2, (y0 + y1) / 2 + 2, 40], golgeli: false, isikEk: { ...PARCA_ISIK, ...isikEk }, G, resim: doku2 };
      for (const [a, kopya, ad] of [
        [opak, 0, resim ? "hayvan" : "ana"],
        [kil, kalite.kil + 8, resim ? "hayvanKil" : "kil"],
      ]) {
        const y = a && yukle(a);
        if (!y) continue;
        malzeme(ad, { ...ortak, ek: { uKat: kopya || 1 } });
        agCiz(y, kopya);
        y.sil();
      }
      cozumle(h);
      hedefeCiz(cikis);
      kullan("parca");
      ver({ uPoz: 1 });
      dokuBagla({ uA: [gl.TEXTURE_2D, h.renk[0]] });
      tamEkran();
      const piksel = new Uint8Array(en * boy * 4);
      gl.readPixels(0, 0, en, boy, gl.RGBA, gl.UNSIGNED_BYTE, piksel);
      const c = document.createElement("canvas");
      c.width = en;
      c.height = boy;
      const g2 = c.getContext("2d");
      const veri = g2.createImageData(en, boy);
      for (let y = 0; y < boy; y++) veri.data.set(piksel.subarray((boy - 1 - y) * en * 4, (boy - y) * en * 4), y * en * 4);
      g2.putImageData(veri, 0, 0);
      if (doku2) gl.deleteTexture(doku2);
      h.sil();
      cikis.sil();
      return c;
    }

    /** Ekran kartının işi gerçekten bitirmesini bekler, süre ölçümü için. */
    function bekle() {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    }

    return { gl, derle, kaliteAyarla, boyutla, sahneKur, kare, parca, bekle, hazir: () => Boolean(sahne) && !gl.isContextLost() };
  }

  return { kur, ag, T, isik, rgb, birimle, topla };
})();
