// Průvod vilou při posouvání: pět záběrů přes celé okno, každý se odkryje zdola, nadpis vyjede po řádcích.
// Na konci se poslední záběr zmenší do karty na papíře. Pohyb dobíhá plynule za posunem (bez přebírání kolečka).
(() => {
  'use strict';
  const pruvod = document.querySelector('.pruvod');
  if (!pruvod) return;
  const scena = pruvod.querySelector('.scena');
  const ramec = pruvod.querySelector('.ramec');
  const zabery = [...pruvod.querySelectorAll('.zaber')];
  const kapitoly = [...pruvod.querySelectorAll('.kapitola')];
  const osa = [...pruvod.querySelectorAll('.osa li')];
  const stin = pruvod.querySelector('.ramec__stin');
  const texty = pruvod.querySelector('.kapitoly');
  const osaEl = pruvod.querySelector('.osa');
  const napoved = pruvod.querySelector('.napoved');
  const hlavicka = document.querySelector('.hlavicka');
  const klid = matchMedia('(prefers-reduced-motion: reduce)');

  const N = zabery.length;
  const DELKA = 115;                 // posun na jednu kapitolu v procentech výšky okna
  const PRECHOD = 0.42;              // poslední část kapitoly, kdy se odkrývá další záběr
  const POSLEDNI = 62;               // poslední kapitola už jen stojí
  const KARTA = 85;                  // zmenšení posledního záběru do karty
  const CELKEM = (N - 1) * DELKA + POSLEDNI + KARTA;
  const mezi = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const hladce = (x) => x * x * (3 - 2 * x);
  const misto = (i, podil) => i * DELKA + podil * (i < N - 1 ? DELKA : POSLEDNI);

  const stav = { t: 0, kapitola: 0, karta: 0, cil: 0 };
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
    // jak moc je odkrytý záběr i (0 až 1); nultý je odkrytý vždy
    const odkryto = zabery.map((_, i) => (i === 0 ? 1 : hladce(mezi((t - (i - PRECHOD) * DELKA) / (PRECHOD * DELKA)))));
    let aktivni = 0;
    zabery.forEach((z, i) => {
      const o = odkryto[i];
      if (o >= 0.5) aktivni = i;
      const vKapitole = mezi((t - i * DELKA) / DELKA, -PRECHOD, 1);
      z.style.setProperty('--c', ((1 - o) * 100).toFixed(2) + '%');
      z.style.setProperty('--s', (1.12 - 0.12 * o + 0.05 * Math.max(0, vKapitole)).toFixed(4));
    });
    kapitoly.forEach((k, i) => {
      const dalsi = i + 1 < N ? odkryto[i + 1] : 0;
      const prisel = i === 0 ? 1 : mezi((odkryto[i] - 0.55) / 0.45);
      const odesel = 1 - mezi(dalsi / 0.22);
      k.style.setProperty('--r', hladce(prisel).toFixed(3));
      k.style.setProperty('--o', (prisel > 0 ? odesel : 0).toFixed(3));
    });
    osa.forEach((li, i) => li.classList.toggle('je', i === aktivni));

    // karta
    const k0 = mezi((t - ((N - 1) * DELKA + POSLEDNI)) / KARTA);
    const k = hladce(k0);
    const meritko = 1 - (innerWidth < 860 ? 0.14 : 0.38) * k;      // na úzkém okně zůstane karta velká
    const dolu = k * (hlavicka.offsetHeight + 28);
    ramec.style.transform = `translate3d(0, ${dolu.toFixed(1)}px, 0) scale(${meritko.toFixed(4)})`;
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
  const slova = odstavec ? [...odstavec.querySelectorAll('.radek')] : [];
  function rozsvit() {
    if (!slova.length) return;
    const r = odstavec.getBoundingClientRect();
    // začne, když je horní okraj v 85 % výšky okna, a skončí, když je spodní okraj ve 75 %
    const p = klid.matches ? 1 : mezi((innerHeight * 0.85 - r.top) / (r.height + innerHeight * 0.1));
    slova.forEach((el, i) => el.style.setProperty('--r', hladce(mezi(p * (slova.length + 1.2) - i)).toFixed(3)));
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

  // další záběry se stáhnou hned po načtení stránky, ne až při odkrytí
  const dotahni = () => zabery.forEach((z) => { z.querySelector('img').loading = 'eager'; });
  if (document.readyState === 'complete') dotahni(); else addEventListener('load', dotahni);

  pruvod.style.height = `calc(100svh + ${CELKEM}svh)`;
  ctiPosun();
  rozsvit();
  addEventListener('scroll', () => { ctiPosun(); rozsvit(); }, { passive: true });
  addEventListener('resize', () => { ctiPosun(); rozsvit(); });
  window.__pruvod = { stav, celkem: CELKEM, misto, pocet: N };
})();
