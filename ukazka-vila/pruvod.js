// Průvod vilou při posouvání: pět ostrých záběrů přes celé okno, pohyb dělá stránka z nich (žádné snímky videa).
//   0 hrubá stavba → 1 hotová vila: oba záběry na sobě přesně sedí, vila se odkrývá zdola pod světlou linkou, dům roste
//   1 → 2 vstup: odkrytí zdola   2 → 3 obývací pokoj: záběr se zvětšuje do dveří a pokoj se v nich otevírá
//   3 → 4 výhled: odkrytí zdola   pak se záběr zmenší do karty na papíře
// Pohyb dobíhá plynule za posunem, kolečko myši stránka nepřebírá. Mění se jen transform a clip-path a kreslí se nejvýš dva záběry.
(() => {
  'use strict';
  const pruvod = document.querySelector('.pruvod');
  if (!pruvod) return;
  const scena = pruvod.querySelector('.scena');
  const ramec = pruvod.querySelector('.ramec');
  const zabery = [...pruvod.querySelectorAll('.zaber')];
  const obrazky = zabery.map((z) => z.querySelector('img'));
  const kapitoly = [...pruvod.querySelectorAll('.kapitola')];
  const osa = [...pruvod.querySelectorAll('.osa li')];
  const stin = pruvod.querySelector('.ramec__stin');
  const hrana = pruvod.querySelector('.hrana');
  const texty = pruvod.querySelector('.kapitoly');
  const osaEl = pruvod.querySelector('.osa');
  const napoved = pruvod.querySelector('.napoved');
  const udaje = pruvod.querySelector('.karta__udaje');
  const hlavicka = document.querySelector('.hlavicka');
  const klid = matchMedia('(prefers-reduced-motion: reduce)');
  const uzky = matchMedia('(max-width: 859px)');

  // Časová osa v procentech výšky okna.
  const ZAC = [0, 70, 250, 400, 540];                        // kdy se který záběr začne odkrývat
  const ODK = [0, 110, 44, 70, 44];                          // jak dlouho se odkrývá
  const KARTA_OD = 650;
  const KARTA = 80;
  const CELKEM = KARTA_OD + KARTA;
  const TITULKY = [[-20, 78], [150, 246], [290, 396], [466, 536], [580, KARTA_OD + 8]];
  const MISTA = [20, 210, 340, 505, 620];                    // kde která kapitola stojí v klidu (pro kontrolu)
  const POMER = 2560 / 1429;                                 // poměr stran záběrů
  const DVERE = { x0: 0.35, x1: 0.65, y0: 0.33, y1: 0.75, cx: 0.5, cy: 0.54 };   // dveře na záběru vstupu (podíl šířky a výšky)
  const mezi = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const hladce = (x) => x * x * (3 - 2 * x);

  // Kde jsou dveře v okně a kolikrát se musí záběr zvětšit, aby vyplnily celé okno.
  let g = null;
  function dvere() {
    const W = ramec.offsetWidth, H = ramec.offsetHeight;
    const m = Math.max(W / POMER, H);                        // výška obrázku, který okno pokryje
    const dw = m * POMER, dh = m, ox = (W - dw) / 2, oy = (H - dh) / 2;
    g = { W, H, x0: ox + DVERE.x0 * dw, x1: ox + DVERE.x1 * dw, y0: oy + DVERE.y0 * dh, y1: oy + DVERE.y1 * dh, cx: ox + DVERE.cx * dw, cy: oy + DVERE.cy * dh };
    g.max = Math.max(g.cx / (g.cx - g.x0), (W - g.cx) / (g.x1 - g.cx), g.cy / (g.cy - g.y0), (H - g.cy) / (g.y1 - g.cy)) * 1.03;
    obrazky[2].style.transformOrigin = `${g.cx.toFixed(1)}px ${g.cy.toFixed(1)}px`;
  }

  const stav = { t: 0, cil: 0, kapitola: 0, karta: 0, roste: 0, dvermi: 0 };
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
    const odk = ZAC.map((z, i) => (i === 0 ? 1 : mezi((t - z) / ODK[i])));
    zabery.forEach((z, i) => {
      // dům roste rovnoměrně s posunem, ostatní záběry se odkrývají s rozjezdem a dojezdem
      z.style.setProperty('--c', ((1 - (i === 1 ? odk[i] : hladce(odk[i]))) * 100).toFixed(2) + '%');
      // kreslí se jen záběry, které jsou vidět: začaté a ještě nepřekryté dalším (jinak prohlížeč skládá pět obrazů přes sebe)
      const videt = odk[i] > 0 && !(i + 1 < zabery.length && odk[i + 1] >= 1);
      if (z.dataset.videt !== String(videt)) { z.dataset.videt = String(videt); z.style.visibility = videt ? 'visible' : 'hidden'; }
    });

    // stavba a hotová vila: stejné měřítko, dokud dům roste, aby na sobě seděly
    const s01 = 1 + 0.05 * mezi(t / 180);
    zabery[0].style.setProperty('--s', s01.toFixed(4));
    zabery[1].style.setProperty('--s', (s01 + 0.05 * mezi((t - 180) / 110)).toFixed(4));

    // vstup: po odkrytí se pomalu blíží, pak se zvětší do dveří; pokoj se otevírá přesně ve dveřích
    const d = hladce(odk[3]);
    const s2 = (1.08 - 0.06 * hladce(odk[2]) + 0.03 * mezi((t - 294) / 106)) * Math.pow(g.max / 1.05, d);
    zabery[2].style.setProperty('--s', s2.toFixed(4));
    const z3 = zabery[3];
    if (odk[3] <= 0) { z3.style.clipPath = 'inset(100% 0 0 0)'; } else if (odk[3] >= 1) { z3.style.clipPath = 'inset(0)'; } else {
      const nahore = Math.max(0, g.cy + (g.y0 - g.cy) * s2), vlevo = Math.max(0, g.cx + (g.x0 - g.cx) * s2);
      const vpravo = Math.max(0, g.W - (g.cx + (g.x1 - g.cx) * s2)), dole = Math.max(0, g.H - (g.cy + (g.y1 - g.cy) * s2));
      z3.style.clipPath = `inset(${nahore.toFixed(1)}px ${vpravo.toFixed(1)}px ${dole.toFixed(1)}px ${vlevo.toFixed(1)}px)`;
    }
    z3.style.opacity = mezi(odk[3] * 5).toFixed(3);
    z3.style.setProperty('--s', (1.16 - 0.16 * d + 0.04 * mezi((t - 470) / 110)).toFixed(4));
    zabery[4].style.setProperty('--s', (1.1 - 0.1 * hladce(odk[4]) + 0.04 * mezi((t - 584) / 100)).toFixed(4));

    // hrana u záběrů, které se odkrývají zdola přes jinou scénu: odcházející scéna nad hranou ztmavne
    const jede = [1, 2, 4].find((i) => odk[i] > 0 && odk[i] < 1);
    hrana.dataset.druh = jede === 1 ? 'rust' : 'scena';       // když dům roste, stavba nad linkou netmavne
    hrana.style.height = jede ? ((1 - (jede === 1 ? odk[1] : hladce(odk[jede]))) * 100).toFixed(2) + '%' : '0';
    hrana.style.opacity = jede ? Math.min(1, odk[jede] * 8, (1 - odk[jede]) * 8).toFixed(3) : '0';

    let aktivni = 0;
    let nadpis = 0;                                          // jak moc je právě vidět nějaký nadpis
    kapitoly.forEach((k, i) => {
      const [od, po] = TITULKY[i];
      const prisel = mezi((t - od) / 14);
      const odesel = 1 - mezi((t - (po - 10)) / 10);
      if (t >= od) aktivni = i;
      k.style.setProperty('--r', hladce(prisel).toFixed(3));
      k.style.setProperty('--o', (prisel > 0 ? odesel : 0).toFixed(3));
      nadpis = Math.max(nadpis, prisel > 0 ? Math.min(prisel, odesel) : 0);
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
    stin.style.opacity = (pryc * (0.3 + 0.7 * nadpis)).toFixed(3);       // tmavý podklad jen pod nadpisem; když dům roste, obraz zůstane světlý
    if (udaje) { udaje.style.top = (hlavicka.offsetHeight + 28 + meritko * ramec.offsetHeight + 30).toFixed(0) + 'px'; udaje.style.opacity = mezi(k0 * 2 - 1).toFixed(3); }
    texty.style.opacity = pryc;
    ramec.style.setProperty('--vrch', pryc);
    if (osaEl) osaEl.style.opacity = pryc;
    napoved.style.setProperty('--n', (1 - mezi(t / 12)).toFixed(3));
    hlavicka.dataset.rezim = (k > 0.3 || pruvod.getBoundingClientRect().bottom <= hlavicka.offsetHeight) ? 'papir' : 'film';

    stav.t = t; stav.kapitola = aktivni; stav.karta = k; stav.roste = odk[1]; stav.dvermi = odk[3];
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

  // obrázky pod průvodem se jednou odkryjí, když přijdou do okna; klipy hrají, jen když jsou vidět
  const odhal = [...document.querySelectorAll('.odhal')];
  const zive = [...document.querySelectorAll('video.ziva')];
  if ('IntersectionObserver' in window && !klid.matches) {
    const io = new IntersectionObserver((zaznamy) => {
      for (const z of zaznamy) if (z.isIntersecting) { z.target.classList.add('je'); io.unobserve(z.target); }
    }, { threshold: 0.18 });
    odhal.forEach((el) => io.observe(el));
    const hraj = new IntersectionObserver((zaznamy) => {
      for (const z of zaznamy) {
        if (z.isIntersecting) { const p = z.target.play(); if (p) p.catch(() => {}); } else z.target.pause();
      }
    }, { threshold: 0.3 });
    zive.forEach((v) => hraj.observe(v));
  } else {
    odhal.forEach((el) => el.classList.add('je'));
    zive.forEach((v) => { v.controls = true; });             // bez pohybu klip nehraje sám, pustí si ho člověk
  }

  // další záběry průvodu se stáhnou hned po načtení stránky, ne až při odkrytí
  const dotahni = () => obrazky.forEach((im) => { im.loading = 'eager'; });
  if (document.readyState === 'complete') dotahni(); else addEventListener('load', dotahni);

  pruvod.style.height = `calc(100svh + ${CELKEM}svh)`;
  dvere();
  ctiPosun();
  kresli(ted);
  rozsvit();
  addEventListener('scroll', () => { ctiPosun(); rozsvit(); }, { passive: true });
  addEventListener('resize', () => { dvere(); kresli(ted); ctiPosun(); rozsvit(); });
  window.__pruvod = { stav, celkem: CELKEM, pocet: kapitoly.length, mista: MISTA };
})();
