// Průvod vilou při posouvání. Dvě filmové scény ze snímků na plátně a dva stojící záběry:
//   0 stavba ze stojící kamery a přiblížení k hotové vile, 1 příchod ke vstupu a průchod dveřmi do haly,
//   2 obývací pokoj, 3 výhled z terasy (oba stojí a pomalu se přibližují).
// Další scéna se vždy odkryje zdola, nadpis kapitoly vyjede po řádcích, na konci se záběr zmenší do karty na papíře.
// Pohyb dobíhá plynule za posunem, kolečko myši stránka nepřebírá. Data snímků: snimky/snimky.js (window.FILM).
(() => {
  'use strict';
  const F = window.FILM;
  const pruvod = document.querySelector('.pruvod');
  if (!pruvod || !F) return;
  const scena = pruvod.querySelector('.scena');
  const ramec = pruvod.querySelector('.ramec');
  const zabery = [...pruvod.querySelectorAll('.zaber')];
  const platna = zabery.map((z) => z.querySelector('canvas'));
  const kapitoly = [...pruvod.querySelectorAll('.kapitola')];
  const osa = [...pruvod.querySelectorAll('.osa li')];
  const stin = pruvod.querySelector('.ramec__stin');
  const hrana = pruvod.querySelector('.hrana');
  const texty = pruvod.querySelector('.kapitoly');
  const osaEl = pruvod.querySelector('.osa');
  const napoved = pruvod.querySelector('.napoved');
  const hlavicka = document.querySelector('.hlavicka');
  const klid = matchMedia('(prefers-reduced-motion: reduce)');
  const uzky = matchMedia('(max-width: 859px)');

  // Časová osa v procentech výšky okna.
  const ODKRYTI = 40;                                        // jak dlouho se odkrývá další záběr
  const ZACATEK = [0, 208, 414, 540];                        // kdy se který záběr začne odkrývat
  const KARTA_OD = 640;
  const KARTA = 80;
  const CELKEM = KARTA_OD + KARTA;
  const S = F.sceny;
  // [čas, snímek ve scéně]: hrubá stavba pomalu, bílé bloky bez oken rychle (model je staví v nesmyslném pořadí),
  // okna a bazén pomalu, pak se setmí a rozsvítí, chvíli stojí, kamera se přiblíží; pak příchod, dveře a hala
  const [kHruba, kOkna, kHotovo, kSvetla] = S[0].klice;
  const KLICE = [
    [[0, 0], [44, kHruba], [60, kOkna], [100, kHotovo], [124, kSvetla], [138, S[0].prvni - 1], [246, S[0].pocet - 1]],
    [[208, 0], [452, S[1].pocet - 1]],
  ];
  // kdy je vidět nadpis které kapitoly: Stavba, Vila, Vstup, Interiér, Výhled
  const TITULKY = [[-20, 104], [128, 204], [240, 384], [448, 536], [572, KARTA_OD + 8]];
  // kde která kapitola stojí v klidu (pro kontrolu)
  const MISTA = [40, 170, 300, 490, 610];
  const mezi = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const hladce = (x) => x * x * (3 - 2 * x);

  function snimekSceny(i, t) {
    const k = KLICE[i];
    if (t <= k[0][0]) return k[0][1];
    for (let j = 1; j < k.length; j++) {
      if (t <= k[j][0]) return k[j - 1][1] + (k[j][1] - k[j - 1][1]) * (t - k[j - 1][0]) / (k[j][0] - k[j - 1][0]);
    }
    return k[k.length - 1][1];
  }

  // Snímky: napřed každý osmý, pak čtvrtý, druhý a zbytek, aby šlo posouvat hned.
  let sada = '';
  let obr = [];
  const kresleno = S.map(() => '');
  function nacti() {
    const moje = sada;
    const poradi = [];
    const mam = new Set();
    for (const krok of [8, 4, 2, 1]) for (let i = 0; i < F.pocet; i += krok) if (!mam.has(i)) { mam.add(i); poradi.push(i); }
    let soubezne = 0;
    let dalsi = 0;
    const pust = () => {
      while (soubezne < 6 && dalsi < poradi.length) {
        const i = poradi[dalsi++];
        const im = new Image();
        im.decoding = 'async';
        soubezne++;
        im.onload = im.onerror = () => {
          soubezne--;
          if (moje === sada && im.naturalWidth) { obr[i] = im; kresleno.fill(''); kresli(ted); }
          pust();
        };
        im.src = `snimky/${moje}/${String(i).padStart(4, '0')}.webp`;
      }
    };
    pust();
  }
  function zvolSadu() {
    const s = uzky.matches ? 'm' : 'd';
    if (s === sada) return;
    sada = s;
    obr = new Array(F.pocet);
    kresleno.fill('');
    nacti();
  }
  function nejblizsi(od, pocet, i) {
    if (obr[od + i]) return i;
    for (let d = 1; d < pocet; d++) {
      if (i - d >= 0 && obr[od + i - d]) return i - d;
      if (i + d < pocet && obr[od + i + d]) return i + d;
    }
    return -1;
  }
  function pokryj(c, im, alfa) {
    const x = c.getContext('2d');
    const m = Math.max(c.width / im.naturalWidth, c.height / im.naturalHeight);
    const w = im.naturalWidth * m, h = im.naturalHeight * m;
    x.globalAlpha = alfa;
    x.drawImage(im, (c.width - w) / 2, (c.height - h) / 2, w, h);
    x.globalAlpha = 1;
  }
  function kresliScenu(i, f) {
    const c = platna[i];
    const { od, pocet, prvni } = S[i];
    // Při stavbě kamera stojí, sousední snímky se prolínají. Kde se kamera hýbe, kreslí se vždy celý snímek.
    // V klidu se kreslí vždy celý snímek: prolnutí dvou hodně odlišných snímků by zůstalo stát jako duch.
    const stavba = f < prvni - 1 && Math.abs(cil - ted) > 0.25;
    const n = stavba ? Math.floor(f) : Math.round(f);
    const a = stavba ? f - n : 0;
    const z = nejblizsi(od, pocet, n);
    if (z < 0) return;
    const prolni = z === n && a > 0.03 && !!obr[od + n + 1];
    const klic = `${z}|${prolni ? a.toFixed(3) : 0}|${c.width}x${c.height}`;
    if (klic === kresleno[i]) return;
    kresleno[i] = klic;
    pokryj(c, obr[od + z], 1);
    if (prolni) pokryj(c, obr[od + n + 1], a);
    c.dataset.je = '1';
  }
  function rozmery() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(ramec.offsetWidth * dpr), h = Math.round(ramec.offsetHeight * dpr);
    for (const c of platna) if (c && (c.width !== w || c.height !== h)) { c.width = w; c.height = h; }
    kresleno.fill('');
  }

  const stav = { t: 0, cil: 0, kapitola: 0, karta: 0, snimek: S.map(() => 0) };
  let cil = 0;
  let ted = 0;
  let bezi = false;

  function ctiPosun() {
    const r = pruvod.getBoundingClientRect();
    const draha = pruvod.offsetHeight - scena.offsetHeight;
    cil = draha > 0 ? mezi(-r.top / draha) * CELKEM : 0;
    stav.cil = cil;
    if (!bezi) { bezi = true; requestAnimationFrame(krok); }
  }
  function krok() {
    const rozdil = cil - ted;
    ted = klid.matches || Math.abs(rozdil) < 0.04 ? cil : ted + rozdil * 0.13;
    kresli(ted);
    if (ted !== cil) requestAnimationFrame(krok); else bezi = false;
  }

  function kresli(t) {
    const odkryto = ZACATEK.map((z, i) => (i === 0 ? 1 : hladce(mezi((t - z) / ODKRYTI))));
    zabery.forEach((z, i) => {
      z.style.setProperty('--c', ((1 - odkryto[i]) * 100).toFixed(2) + '%');
      const zakryta = i + 1 < zabery.length && odkryto[i + 1] >= 1;
      if (platna[i] && odkryto[i] > 0 && !zakryta) {
        let f = snimekSceny(i, t);
        if (klid.matches) {                                  // bez pohybu jen klidové snímky scény
          const klidove = S[i].prvni ? [0, S[i].prvni - 1, S[i].pocet - 1] : [0, S[i].pocet - 1];
          f = klidove.reduce((a, b) => (Math.abs(b - f) < Math.abs(a - f) ? b : a));
        }
        kresliScenu(i, f);
        stav.snimek[i] = Math.round(f);
      }
      if (!platna[i]) z.style.setProperty('--s', (1.1 - 0.1 * odkryto[i] + 0.04 * mezi((t - ZACATEK[i]) / 100)).toFixed(4));
    });

    // hrana právě odkrývané scény: nad ní odcházející scéna ztmavne
    const jede = odkryto.findIndex((o, i) => i > 0 && o > 0 && o < 1);
    if (hrana) {
      hrana.style.height = jede > 0 ? ((1 - odkryto[jede]) * 100).toFixed(2) + '%' : '0';
      hrana.style.opacity = jede > 0 ? Math.min(1, odkryto[jede] * 8, (1 - odkryto[jede]) * 8).toFixed(3) : '0';
    }

    let aktivni = 0;
    kapitoly.forEach((k, i) => {
      const [od, po] = TITULKY[i];
      const prisel = mezi((t - od) / 14);
      const odesel = 1 - mezi((t - (po - 10)) / 10);
      if (t >= od) aktivni = i;
      k.style.setProperty('--r', hladce(prisel).toFixed(3));
      k.style.setProperty('--o', (prisel > 0 ? odesel : 0).toFixed(3));
      k.style.visibility = prisel > 0 && odesel > 0.02 ? 'visible' : 'hidden';      // schovaný nadpis nesmí chytat kliknutí
    });
    osa.forEach((li, i) => li.classList.toggle('je', i === aktivni));

    // karta: poslední záběr se zmenší a posadí na papír pod hlavičku
    const k0 = mezi((t - KARTA_OD) / KARTA);
    const k = hladce(k0);
    const meritko = 1 - (uzky.matches ? 0.14 : 0.38) * k;
    ramec.style.transform = `translate3d(0, ${(k * (hlavicka.offsetHeight + 28)).toFixed(1)}px, 0) scale(${meritko.toFixed(4)})`;
    ramec.style.borderRadius = (k * 6 / meritko).toFixed(1) + 'px';
    const pryc = (1 - mezi(k0 * 3)).toFixed(3);
    stin.style.opacity = pryc;
    texty.style.opacity = pryc;
    if (osaEl) osaEl.style.opacity = pryc;
    napoved.style.setProperty('--n', (1 - mezi(t / 12)).toFixed(3));
    hlavicka.dataset.rezim = (k > 0.3 || pruvod.getBoundingClientRect().bottom <= hlavicka.offsetHeight) ? 'papir' : 'film';

    stav.t = t; stav.kapitola = aktivni; stav.karta = k;
  }

  // prohlášení: řádky vyjíždějí jeden po druhém podle toho, kde je odstavec v okně
  const odstavec = document.querySelector('[data-radky]');
  const radky = odstavec ? [...odstavec.querySelectorAll('.radek')] : [];
  function rozsvit() {
    if (!radky.length) return;
    const r = odstavec.getBoundingClientRect();
    // začne, když je horní okraj v 85 % výšky okna, a skončí, když je spodní okraj ve 75 %
    const p = klid.matches ? 1 : mezi((innerHeight * 0.85 - r.top) / (r.height + innerHeight * 0.1));
    radky.forEach((el, i) => el.style.setProperty('--r', hladce(mezi(p * (radky.length + 1.2) - i)).toFixed(3)));
  }

  // obrázky pod průvodem se jednou odkryjí, když přijdou do okna
  const odhal = [...document.querySelectorAll('.odhal')];
  if ('IntersectionObserver' in window && !klid.matches) {
    const io = new IntersectionObserver((zaznamy) => {
      for (const z of zaznamy) if (z.isIntersecting) { z.target.classList.add('je'); io.unobserve(z.target); }
    }, { threshold: 0.18 });
    odhal.forEach((el) => io.observe(el));
  } else {
    odhal.forEach((el) => el.classList.add('je'));
  }

  // stojící záběr výhledu se stáhne hned po načtení stránky, ne až při odkrytí
  const dotahni = () => zabery.forEach((z) => { const im = z.querySelector(':scope > img'); if (im) im.loading = 'eager'; });
  if (document.readyState === 'complete') dotahni(); else addEventListener('load', dotahni);

  pruvod.style.height = `calc(100svh + ${CELKEM}svh)`;
  zvolSadu();
  rozmery();
  ctiPosun();
  rozsvit();
  addEventListener('scroll', () => { ctiPosun(); rozsvit(); }, { passive: true });
  addEventListener('resize', () => { rozmery(); zvolSadu(); kresli(ted); ctiPosun(); rozsvit(); });
  uzky.addEventListener('change', () => { zvolSadu(); rozmery(); kresli(ted); });
  window.__pruvod = { stav, celkem: CELKEM, pocet: kapitoly.length, mista: MISTA, zacatek: ZACATEK, nacteno: () => obr.filter(Boolean).length, snimku: F.pocet };
})();
