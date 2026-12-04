// Film při posouvání: snímky na plátně, titulek u každé kapitoly, na konci se poslední snímek zmenší do karty.
// Data snímků: snimky/snimky.js (window.FILM = { pocet, kapitoly: { a: [od, po], b, c, d } }).
(() => {
  'use strict';
  const F = window.FILM;
  const jeviste = document.querySelector('.jeviste');
  if (!F || !jeviste) return;

  const scena = jeviste.querySelector('.scena');
  const ram = jeviste.querySelector('.platno');
  const canvas = jeviste.querySelector('.platno__film');
  const ctx = canvas.getContext('2d');
  const stin = jeviste.querySelector('.platno__stin');
  const titulky = jeviste.querySelector('.titulky');
  const snura = jeviste.querySelector('.snura');
  const plna = jeviste.querySelector('.snura__plna');
  const prohlaseni = jeviste.querySelector('.prohlaseni');
  const hlavicka = document.querySelector('.hlavicka');
  const meneRuchu = matchMedia('(prefers-reduced-motion: reduce)');
  const uzky = matchMedia('(max-width: 759px), (max-aspect-ratio: 1/1)');

  // Časová osa v násobcích výšky okna: kapitola filmu, zastavení na klíčovém snímku, na konci karta.
  const USEKY = [['a', 170], ['stuj', 10], ['b', 100], ['stuj', 8], ['c', 110], ['stuj', 8], ['d', 140], ['stuj', 22], ['karta', 80]];
  const zacatek = {};
  const delka = {};
  let CELKEM = 0;
  for (const u of USEKY) {
    u.push(CELKEM);
    if (u[0] !== 'stuj') { zacatek[u[0]] = CELKEM; delka[u[0]] = u[1]; }
    CELKEM += u[1];
  }
  const misto = (kap, podil) => zacatek[kap] + podil * delka[kap];
  const KONEC_FILMU = zacatek.karta;
  const KLICOVE = [0, F.kapitoly.a[1], F.kapitoly.b[1], F.kapitoly.c[1], F.kapitoly.d[1]];

  // Titulky: [jméno, od, do] na časové ose. Náběh a doběh 5 jednotek.
  const TEXTY = [
    ['uvod', -10, misto('a', 0.07)],
    ['faze', misto('a', 0.08), zacatek.b - 3],
    ['b', misto('b', 0.06), zacatek.c - 3],
    ['c', misto('c', 0.08), misto('c', 0.6)],
    ['d1', misto('c', 0.86), misto('d', 0.3)],
    ['d2', misto('d', 0.68), KONEC_FILMU + 6],
  ].map(([jmeno, od, po]) => ({ el: titulky.querySelector(`[data-t="${jmeno}"]`), od, po }));
  // Fáze stavby podle podílu kapitoly A (odečteno ze snímků klipu).
  const FAZE = [0.17, 0.33, 0.5, 0.68, 0.86];
  const fazeEl = [...titulky.querySelectorAll('.titulek--faze span')];
  // Kolíky na šňůře: kde na ose začíná která část.
  const KOLIKY = { a: 0, b: zacatek.b, c: zacatek.c, d1: misto('c', 0.86), d2: misto('d', 0.68) };
  const kolikyEl = [...snura.querySelectorAll('li')];
  kolikyEl.forEach((li) => { li.style.setProperty('--p', (KOLIKY[li.dataset.k] / KONEC_FILMU * 100).toFixed(2) + '%'); });

  const mezi = (x, a, b) => Math.min(b, Math.max(a, x));

  function snimekV(t) {
    let posledni = 0;
    for (const [kap, d, s] of USEKY) {
      if (kap === 'karta') break;
      if (kap === 'stuj') { if (t < s + d) return posledni; continue; }
      const [od, po] = F.kapitoly[kap];
      if (t < s + d) return od + (po - od) * ((t - s) / d);
      posledni = po;
    }
    return F.pocet - 1;
  }

  // Snímky: napřed každý 16., pak 8., 4., 2. a zbytek, aby šlo posouvat hned.
  let sada = '';
  let obr = [];
  let kresleno = '';
  function nacti() {
    const moje = sada;
    const poradi = [];
    const mam = new Set();
    for (const krok of [16, 8, 4, 2, 1]) {
      for (let i = 0; i < F.pocet; i += krok) if (!mam.has(i)) { mam.add(i); poradi.push(i); }
    }
    let bezi = 0;
    let dalsi = 0;
    const pust = () => {
      while (bezi < 6 && dalsi < poradi.length) {
        const i = poradi[dalsi++];
        const im = new Image();
        im.decoding = 'async';
        bezi++;
        im.onload = im.onerror = () => {
          bezi--;
          if (moje === sada && im.naturalWidth) { obr[i] = im; kresleno = ''; pozadej(); }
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
    nacti();
  }
  function nejblizsi(i) {
    if (obr[i]) return i;
    for (let d = 1; d < F.pocet; d++) {
      if (obr[i - d]) return i - d;
      if (obr[i + d]) return i + d;
    }
    return -1;
  }
  function pokryj(im, alfa) {
    const cw = canvas.width, ch = canvas.height;
    const m = Math.max(cw / im.naturalWidth, ch / im.naturalHeight);
    const w = im.naturalWidth * m, h = im.naturalHeight * m;
    ctx.globalAlpha = alfa;
    ctx.drawImage(im, (cw - w) / 2, (ch - h) / 2, w, h);
    ctx.globalAlpha = 1;
  }
  function kresli(f) {
    // Při stavbě kamera stojí, sousední snímky se proto prolínají. Kde se kamera hýbe, prolnutí by zdvojilo hrany.
    const stavba = f < F.kapitoly.a[1];
    const i = stavba ? Math.floor(f) : Math.round(f);
    const a = stavba ? f - i : 0;
    const z = nejblizsi(i);
    if (z < 0) return;
    const prolni = z === i && a > 0.03 && !!obr[i + 1];
    const klic = `${z}|${prolni ? a.toFixed(3) : 0}|${canvas.width}x${canvas.height}`;
    if (klic === kresleno) return;
    kresleno = klic;
    pokryj(obr[z], 1);
    if (prolni) pokryj(obr[i + 1], a);     // mezi dvěma snímky se prolíná, posun je plynulý
  }
  const karta = { meritko: 1, vrch: 0, okraj: 0 };
  function rozmery() {
    const mensi = uzky.matches;
    karta.okraj = parseFloat(getComputedStyle(hlavicka.querySelector('.lista')).paddingLeft) || 20;
    karta.meritko = mensi ? 1 - 2 * karta.okraj / ram.offsetWidth : 0.58;
    karta.vrch = hlavicka.offsetHeight + (mensi ? 12 : 24);
    scena.style.setProperty('--karta-vrch', karta.vrch + 'px');
    scena.style.setProperty('--karta-sirka', (ram.offsetWidth * karta.meritko).toFixed(1) + 'px');
    scena.style.setProperty('--karta-vyska', (ram.offsetHeight * karta.meritko).toFixed(1) + 'px');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(ram.offsetWidth * dpr), h = Math.round(ram.offsetHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; kresleno = ''; }
  }

  const stav = { t: 0, snimek: 0, karta: 0 };
  let ceka = false;
  function pozadej() { if (!ceka) { ceka = true; requestAnimationFrame(krok); } }

  function krok() {
    ceka = false;
    const r = jeviste.getBoundingClientRect();
    const draha = jeviste.offsetHeight - scena.offsetHeight;
    const t = draha > 0 ? mezi(-r.top / draha, 0, 1) * CELKEM : 0;
    const klid = meneRuchu.matches;

    // snímek
    let f = snimekV(t);
    if (klid) f = KLICOVE.reduce((nej, k) => (Math.abs(k - f) < Math.abs(nej - f) ? k : nej), 0);
    kresli(f);

    // titulky
    for (const { el, od, po } of TEXTY) {
      const o = mezi((t - od) / 5, 0, 1) * mezi((po - t) / 5, 0, 1);
      el.style.opacity = o.toFixed(3);
      el.style.setProperty('--y', klid ? '0px' : ((1 - o) * 14).toFixed(1) + 'px');
    }
    const podilA = (t - zacatek.a) / delka.a;
    const faze = FAZE.filter((h) => podilA >= h).length;
    fazeEl.forEach((s, i) => s.classList.toggle('je', i === faze));

    // šňůra
    const postup = mezi(t / KONEC_FILMU, 0, 1);
    snura.style.setProperty('--postup', postup.toFixed(4));
    let aktivni = 'a';
    for (const [k, m] of Object.entries(KOLIKY)) if (t >= m) aktivni = k;
    kolikyEl.forEach((li) => li.classList.toggle('je', li.dataset.k === aktivni));

    // karta: poslední snímek se zmenší a posadí na papír pod hlavičku
    const k0 = mezi((t - zacatek.karta) / delka.karta, 0, 1);
    const k = k0 * k0 * (3 - 2 * k0);
    // Počítač: karta vlevo pod lištou, prohlášení vedle ní. Telefon: karta nahoře s okraji jako text, prohlášení pod ní.
    const mensi = uzky.matches;
    const meritko = 1 - (1 - karta.meritko) * k;
    const dolu = k * karta.vrch;
    const vpravo = mensi ? 0 : k * karta.okraj;
    ram.style.transform = `translate3d(${vpravo.toFixed(1)}px, ${dolu.toFixed(1)}px, 0) scale(${meritko.toFixed(4)})`;
    ram.style.borderRadius = (k * 12 / meritko).toFixed(1) + 'px';
    scena.style.setProperty('--papir', k.toFixed(3));
    const pryc = (1 - mezi(k0 * 2.5, 0, 1)).toFixed(3);
    stin.style.opacity = pryc;
    snura.style.opacity = pryc;
    const p = mezi((k0 - 0.5) / 0.4, 0, 1);
    prohlaseni.style.opacity = p.toFixed(3);
    prohlaseni.style.transform = `translateY(${klid ? 0 : ((1 - p) * 24).toFixed(1)}px)`;

    hlavicka.dataset.rezim = (k > 0.3 || r.bottom <= hlavicka.offsetHeight) ? 'papir' : 'film';

    stav.t = t; stav.snimek = f < F.kapitoly.a[1] ? f : Math.round(f); stav.karta = k;
  }

  jeviste.style.height = `calc(100svh + ${CELKEM}svh)`;
  zvolSadu();
  rozmery();
  krok();
  addEventListener('scroll', pozadej, { passive: true });
  addEventListener('resize', () => { rozmery(); zvolSadu(); pozadej(); });
  uzky.addEventListener('change', () => { zvolSadu(); rozmery(); pozadej(); });
  meneRuchu.addEventListener('change', pozadej);
  window.__film = { stav, nacteno: () => obr.filter(Boolean).length, celkem: CELKEM, konecFilmu: KONEC_FILMU, misto };
})();
