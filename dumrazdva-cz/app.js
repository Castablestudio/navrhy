// Dumrazdva, návrh webu (Castable, 1. 12. 2026). Stavba domu při posouvání: snímky z videa stavby (snimky/snimky.json)
// se kreslí na plátno podle posunu sekce .stavba. Na telefonu menší snímky (snimky/m/). Bez knihoven.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const top = $('.top');
  addEventListener('scroll', () => top.classList.toggle('scrolled', scrollY > 10), { passive: true });

  // ── náhled: telefon a e-mail se neotevírají ──
  const toast = $('#toast'); let tt;
  const ukaz = (m) => { toast.textContent = m; toast.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('on'), 3000); };
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="tel:"],a[href^="mailto:"]');
    if (a) { e.preventDefault(); ukaz('Ukázka návrhu: telefon a e-mail se v náhledu neotevírají.'); }
  });

  // ── varianta dokončení Bungalovu P ──
  $$('.varianty button').forEach((b) => b.addEventListener('click', () => {
    $$('.varianty button').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
    $('#cena').textContent = b.dataset.cena + ' Kč';
    $('#cena-popis').textContent = b.dataset.popis;
  }));

  // ── před a po ──
  const por = $('#porovnani'), posuv = $('#porovnani-posuv');
  if (por && posuv) posuv.addEventListener('input', () => por.style.setProperty('--x', posuv.value + '%'));

  // ── stavba při posouvání ──
  // Při posouvání se kreslí snímky 1280 px (prolínání sousedních). Na počítači se po zastavení (a hned na úvodu)
  // načte a nakreslí stejný snímek v plném rozlišení 1920 px (snimky/hd/), takže stojící obraz je ostrý.
  const sekce = $('#stavba'), platno = $('#platno'), ctx = platno.getContext('2d'), plakat = $('#plakat'), uvod = $('#uvod');
  const fazeEl = $$('#faze li'), titulky = $$('.titulek');
  const mobil = matchMedia('(max-width: 760px)').matches;
  const MEZE = [0, 0.16, 0.36, 0.58, 0.8]; // začátky fází v posunu 0..1 (pozemek, deska, konstrukce, hrubá stavba, hotovo)
  let snimky = [], hd = [], n = 0, hotovych = 0, posledni = '', aktivni = -1, klid = true, tk = 0;
  window.__stavba = { pripraveno: false, snimek: -1, faze: -1, nacteno: 0, celkem: 0, hd: false };
  const nacten = (img) => img && img.complete && img.naturalWidth > 0;

  function velikost() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    platno.width = Math.round(platno.clientWidth * dpr); platno.height = Math.round(platno.clientHeight * dpr);
    posledni = ''; kresli();
  }
  function nejblizsi(i) { // nejbližší už načtený snímek (při pomalém připojení)
    for (let d = 0; d < n; d++) { if (nacten(snimky[i - d])) return snimky[i - d]; if (nacten(snimky[i + d])) return snimky[i + d]; }
    return null;
  }
  function postup() {
    const r = sekce.getBoundingClientRect();
    return Math.min(1, Math.max(0, -r.top / (r.height - innerHeight)));
  }
  function rozmer(img) { // na počítači přes celou plochu, na výšku telefonu celá šířka domu (střed záběru, okraje oříznuté)
    const W = platno.width, H = platno.height;
    const s = W / H >= 1 ? Math.max(W / img.naturalWidth, H / img.naturalHeight) : (W * 1.45) / img.naturalWidth;
    const w = img.naturalWidth * s, h = img.naturalHeight * s;
    return [(W - w) / 2, W / H >= 1 ? (H - h) * 0.45 : (H - h) * 0.52, w, h];
  }
  function nactiHD(i) {
    if (mobil || !n || hd[i]) return;
    const img = new Image(); img.decoding = 'async';
    img.onload = () => { if (klid && Math.round(postup() * (n - 1)) === i) { posledni = ''; kresli(); } };
    img.src = 'snimky/hd/' + String(i).padStart(4, '0') + '.webp'; hd[i] = img;
  }
  function kresli() {
    if (!n) return;
    const p = postup();
    const fp = p * (n - 1), i0 = Math.floor(fp), i1 = Math.min(n - 1, i0 + 1), a = fp - i0, ir = Math.round(fp);
    const ostry = klid && nacten(hd[ir]) ? hd[ir] : null;
    const klic = ostry ? 'h' + ir : String(Math.round(fp * 40));
    const img0 = ostry || nejblizsi(i0), img1 = !ostry && nacten(snimky[i1]) ? snimky[i1] : null;
    if (img0 && klic !== posledni) {
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      ctx.globalAlpha = 1; ctx.fillStyle = '#151714'; ctx.fillRect(0, 0, platno.width, platno.height);
      ctx.drawImage(img0, ...rozmer(img0));
      if (img1 && img1 !== img0 && a > 0.02) { ctx.globalAlpha = a; ctx.drawImage(img1, ...rozmer(img1)); ctx.globalAlpha = 1; } // prolnutí sousedních snímků
      posledni = klic; window.__stavba.snimek = ostry ? ir : Math.round(fp); window.__stavba.hd = !!ostry;
      if (!plakat.classList.contains('pryc')) { plakat.classList.add('pryc'); window.__stavba.pripraveno = true; }
    }
    let f = 0; MEZE.forEach((m, k) => { if (p >= m) f = k; });
    if (f !== aktivni) {
      aktivni = f; window.__stavba.faze = f;
      fazeEl.forEach((e, k) => e.classList.toggle('aktivni', k === f));
      titulky.forEach((e, k) => e.classList.toggle('aktivni', k === f && p > 0.04));
    }
    titulky[0].classList.toggle('aktivni', f === 0 && p > 0.04);
    const u = Math.max(0, 1 - p / 0.05);
    uvod.style.opacity = u; uvod.style.transform = `translateY(${(1 - u) * -30}px)`; uvod.style.pointerEvents = u < 0.2 ? 'none' : '';
  }
  let ceka = false;
  addEventListener('scroll', () => {
    klid = false; clearTimeout(tk);
    tk = setTimeout(() => { klid = true; const i = Math.round(postup() * (n - 1)); nactiHD(i); nactiHD(Math.min(n - 1, i + 1)); nactiHD(Math.max(0, i - 1)); posledni = ''; kresli(); }, 140);
    if (!ceka) { ceka = true; requestAnimationFrame(() => { ceka = false; kresli(); }); }
  }, { passive: true });
  addEventListener('resize', velikost);

  fetch('snimky/snimky.json').then((r) => r.json()).then((d) => {
    const slozka = mobil ? 'snimky/m/' : 'snimky/d/';
    n = d.pocet; window.__stavba.celkem = n;
    snimky = new Array(n); hd = new Array(n);
    nactiHD(Math.round(postup() * (n - 1))); // úvod hned ostře
    // pořadí načítání: každý 8., pak 4., 2., zbytek (dům se dá posouvat hned, jen hrubší)
    const poradi = []; const videno = new Set();
    for (const krok of [8, 4, 2, 1]) for (let i = 0; i < n; i += krok) if (!videno.has(i)) { videno.add(i); poradi.push(i); }
    if (!videno.has(n - 1)) poradi.push(n - 1);
    let k = 0; const soubezne = 6;
    const dalsi = () => {
      if (k >= poradi.length) return;
      const i = poradi[k++]; const img = new Image(); img.decoding = 'async';
      img.onload = img.onerror = () => { hotovych++; window.__stavba.nacteno = hotovych; if (Math.abs(i - postup() * (n - 1)) < 10) { posledni = ''; kresli(); } dalsi(); };
      img.src = slozka + String(i).padStart(4, '0') + '.webp';
      snimky[i] = img;
    };
    for (let s = 0; s < soubezne; s++) dalsi();
    velikost();
  }).catch(() => {});
  kresli();
})();
