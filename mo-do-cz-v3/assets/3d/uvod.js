// Úvod (v3, 2. 12. 2026): stavba domu při posouvání ze snímků fotorealistického videa, ne z 3D modelu.
// Video: zemní vruty v trávě, přijede jeřáb, modul se spustí shora na vruty, jeřáb odjede, stojí jejich skutečný dům
// (konečný snímek = jejich fotka z reference Kouřim). Nakonec se setmí a rozsvítí okna (večerní snímek ve stejném záběru).
// Snímky: assets/snimky/{d,hd,m}/NNNN.webp a snimky.json. Bez knihoven. Postup jako dumrazdva.cz (stavby/README.md).

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const usek = (p, a, b) => clamp((p - a) / (b - a));
const hladce = (t) => t * t * (3 - 2 * t);

// hranice kroků textu (0 úvod, 1 vruty, 2 modul přijede, 3 jeřáb usadí, 4 sítě a dokončení, 5 hotovo)
export const KROKY = [0, 0.06, 0.24, 0.46, 0.68, 0.88];
// část posunu, kterou přehrává video (před ní první snímek, za ní poslední a pak soumrak)
const V0 = 0.04, V1 = 0.84, NOC0 = 0.86, NOC1 = 0.97;
// střed domu v záběru (podíl šířky a výšky snímku), podle konečného snímku
const DUM_X = 0.46, DUM_Y = 0.45;

export function spustUvod(sekce, { snimek = null } = {}) {
  const platno = sekce.querySelector('canvas');
  const ctx = platno && platno.getContext('2d');
  if (!ctx) return null;
  const zaklad = new URL('../snimky/', import.meta.url);
  const mobil = matchMedia('(max-width: 767px)').matches;
  const klidPohyb = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let snimky = [], hd = [], n = 0, posledni = '', klid = true, tk = 0, krok = -1;
  const vecer = new Image(); vecer.decoding = 'async';
  vecer.onload = () => { posledni = ''; kresli(); };
  window.__uvod = { pripraveno: false, snimek: -1, krok: -1, nacteno: 0, celkem: 0, hd: false };
  const nacten = (img) => img && img.complete && img.naturalWidth > 0;

  function prubeh() {
    if (snimek != null) return snimek;
    const r = sekce.getBoundingClientRect();
    return clamp(-r.top / Math.max(1, r.height - innerHeight));
  }
  function velikost() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    platno.width = Math.round(platno.clientWidth * dpr); platno.height = Math.round(platno.clientHeight * dpr);
    posledni = ''; kresli();
  }
  // Na počítači je dům vpravo od textu, na telefonu dole pod textem. Co snímek nepokryje, vyplní barva oblohy.
  function rozmer(img) {
    const W = platno.width, H = platno.height, nw = img.naturalWidth, nh = img.naturalHeight;
    if (W / H >= 1.15) {
      const s = Math.max((W * 1.04) / nw, H / nh), w = nw * s, h = nh * s;
      let x = W * 0.65 - DUM_X * w;
      if (x + w < W) x = W - w; // pravý okraj vždy pokrytý
      return [x, (H - h) * 0.42, w, h];
    }
    const s = Math.max((W * 1.6) / nw, (H * 0.5) / nh), w = nw * s, h = nh * s;
    return [W * 0.5 - DUM_X * w, Math.max(H * 0.36, H - h * 0.97) - (DUM_Y - 0.45) * h, w, h];
  }
  function nejblizsi(i) {
    for (let d = 0; d < n; d++) { if (nacten(snimky[i - d])) return snimky[i - d]; if (nacten(snimky[i + d])) return snimky[i + d]; }
    return null;
  }
  function nactiHD(i) {
    if (mobil || !n || hd[i]) return;
    const img = new Image(); img.decoding = 'async';
    img.onload = () => { if (klid && indexy(prubeh())[3] === i) { posledni = ''; kresli(); } };
    img.src = new URL('hd/' + String(i).padStart(4, '0') + '.webp', zaklad); hd[i] = img;
  }
  function indexy(p) {
    const fp = usek(p, V0, V1) * (n - 1), i0 = Math.floor(fp);
    return [fp, i0, Math.min(n - 1, i0 + 1), Math.round(fp)];
  }
  // výplň mimo snímek: barva oblohy ve dne, tmavá modrá v noci
  function vypln(noc) {
    const den = [222, 229, 234], tma = [22, 34, 58];
    return den.map((c, k) => Math.round(c + (tma[k] - c) * noc));
  }
  function nakresli(img, alfa, box) {
    ctx.globalAlpha = alfa; ctx.drawImage(img, ...box); ctx.globalAlpha = 1;
  }
  function prechodOkraju(box, barva) { // měkký přechod snímku do výplně tam, kde snímek nekončí na okraji plátna
    const [x, y, w, h] = box, W = platno.width, H = platno.height, c = barva.join(',');
    if (x > 0.5) {
      const g = ctx.createLinearGradient(x, 0, x + w * 0.22, 0);
      g.addColorStop(0, `rgba(${c},1)`); g.addColorStop(0.35, `rgba(${c},0.55)`); g.addColorStop(1, `rgba(${c},0)`);
      ctx.fillStyle = g; ctx.fillRect(x, 0, w * 0.22, H);
    }
    if (y > 0.5) {
      const g = ctx.createLinearGradient(0, y, 0, y + h * 0.13);
      g.addColorStop(0, `rgba(${c},1)`); g.addColorStop(1, `rgba(${c},0)`);
      ctx.fillStyle = g; ctx.fillRect(0, y, W, h * 0.13);
    }
  }
  function kresli() {
    const p = prubeh();
    const noc = hladce(usek(p, NOC0, NOC1));
    let k = 0; for (let i = 0; i < KROKY.length; i++) if (p >= KROKY[i]) k = i;
    if (k !== krok) { krok = k; sekce.dataset.krok = k; window.__uvod.krok = k; }
    sekce.style.setProperty('--noc', noc.toFixed(3));
    sekce.style.setProperty('--p', p.toFixed(4));
    if (!n) return;
    const [fp, i0, i1, ir] = indexy(p), a = fp - i0;
    const ostry = klid && nacten(hd[ir]) ? hd[ir] : null;
    const klic = (ostry ? 'h' + ir : String(Math.round(fp * 40))) + '|' + Math.round(noc * 60) + '|' + nacten(vecer);
    const img0 = ostry || nejblizsi(i0), img1 = !ostry && nacten(snimky[i1]) ? snimky[i1] : null;
    if (!img0 || klic === posledni) return;
    const W = platno.width, H = platno.height, barva = vypln(noc), box = rozmer(img0);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.globalAlpha = 1; ctx.fillStyle = `rgb(${barva.join(',')})`; ctx.fillRect(0, 0, W, H);
    nakresli(img0, 1, box);
    if (img1 && img1 !== img0 && a > 0.02) nakresli(img1, a, box); // prolnutí sousedních snímků
    if (noc > 0.002 && nacten(vecer)) nakresli(vecer, noc, box);
    prechodOkraju(box, barva);
    posledni = klic; window.__uvod.snimek = ostry ? ir : Math.round(fp); window.__uvod.hd = !!ostry;
    if (!window.__uvod.pripraveno) { window.__uvod.pripraveno = true; sekce.classList.add('h3d--zive'); }
  }

  let ceka = false;
  const posun = () => {
    klid = false; clearTimeout(tk);
    tk = setTimeout(() => {
      klid = true; const i = indexy(prubeh())[3];
      nactiHD(i); nactiHD(Math.min(n - 1, i + 1)); nactiHD(Math.max(0, i - 1)); posledni = ''; kresli();
    }, klidPohyb ? 0 : 140);
    if (!ceka) { ceka = true; requestAnimationFrame(() => { ceka = false; kresli(); }); }
  };
  addEventListener('scroll', posun, { passive: true });
  addEventListener('resize', velikost);

  fetch(new URL('snimky.json', zaklad)).then((r) => r.json()).then((d) => {
    const slozka = mobil ? 'm/' : 'd/';
    n = d.pocet; window.__uvod.celkem = n;
    snimky = new Array(n); hd = new Array(n);
    vecer.src = new URL(mobil ? d.vecer_m : d.vecer, zaklad);
    nactiHD(indexy(prubeh())[3]);
    // pořadí načítání: každý 8., pak 4., 2., zbytek (posouvat jde hned, jen hruběji)
    const poradi = [], videno = new Set();
    for (const s of [8, 4, 2, 1]) for (let i = 0; i < n; i += s) if (!videno.has(i)) { videno.add(i); poradi.push(i); }
    if (!videno.has(n - 1)) poradi.unshift(n - 1);
    let k = 0, hotovych = 0;
    const dalsi = () => {
      if (k >= poradi.length) return;
      const i = poradi[k++], img = new Image(); img.decoding = 'async';
      img.onload = img.onerror = () => {
        hotovych++; window.__uvod.nacteno = hotovych;
        if (Math.abs(i - indexy(prubeh())[0]) < 10) { posledni = ''; kresli(); }
        dalsi();
      };
      img.src = new URL(slozka + String(i).padStart(4, '0') + '.webp', zaklad);
      snimky[i] = img;
    };
    for (let s = 0; s < 6; s++) dalsi();
    velikost();
  }).catch(() => {});
  kresli();
  return { kresli };
}
