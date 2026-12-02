/* Rezervační kalendář ukázky Kalamurva (Castable).
   Data a texty bere z <script type="application/json" id="rezervace-data"> (stavej.mjs).
   Den = číslo dne od 1. 1. 1970 v UTC, ať nevadí letní čas. Noc n = noc ze dne n na den n + 1.
   Obsazená noc, zavřeno a minulost nejdou vybrat; odjezd smí padnout na den, kdy jiný host přijíždí.
   V ukázce se nic neodesílá: po kontrole polí se ukáže potvrzení na stránce. Naostro posílá upit Worker (README). */

const zdroj = document.getElementById('rezervace-data');
const form = document.getElementById('bk');
if (zdroj && form) start(JSON.parse(zdroj.textContent));

function start(D) {
  const T = D.t;
  const L = D.locale;
  const DEN = 864e5;
  const MAX_NOCI = 28;
  const dn = (y, m, d) => Date.UTC(y, m - 1, d) / DEN;
  const ymd = n => { const x = new Date(n * DEN); return [x.getUTCFullYear(), x.getUTCMonth() + 1, x.getUTCDate()]; };
  const iso = n => ymd(n).map((v, i) => String(v).padStart(i ? 2 : 4, '0')).join('-');
  const fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => (k in o ? o[k] : `{${k}}`));

  // dnešek; ?datum=RRRR-MM-DD jen pro zkoušku ukázky
  const q = new URLSearchParams(location.search).get('datum');
  let dnes;
  if (q && /^\d{4}-\d{2}-\d{2}$/.test(q)) { const [y, m, d] = q.split('-').map(Number); dnes = dn(y, m, d); }
  else { const x = new Date(); dnes = dn(x.getFullYear(), x.getMonth() + 1, x.getDate()); }
  const [dnesY, dnesM] = ymd(dnes);
  const ROK = dnesM >= 11 ? dnesY + 1 : dnesY;   // sezónní rok (data.mjs)

  const md = s => s.split('-').map(Number);
  const obsazeno = {};
  for (const [id, rozsahy] of Object.entries(D.obsazeno)) {
    const set = new Set();
    for (const [oy1, a, oy2, b] of rozsahy) {
      const [m1, d1] = md(a), [m2, d2] = md(b);
      for (let n = dn(ROK + oy1, m1, d1); n < dn(ROK + oy2, m2, d2); n++) set.add(n);
    }
    obsazeno[id] = set;
  }
  const [zm1, zd1] = md(D.zavreno.od), [zm2, zd2] = md(D.zavreno.do);
  const zavreno = n => { const [, m, d] = ymd(n); const k = m * 100 + d; return k >= zm1 * 100 + zd1 && k <= zm2 * 100 + zd2; };
  const sezona = n => { const m = ymd(n)[1]; return D.sezony.find(s => s.mesice.includes(m)); };
  const jednotka = id => D.jednotky.find(j => j.id === id);

  const fmtCena = new Intl.NumberFormat(L, { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
  const cena = c => fmtCena.format(c);
  const fmtDen = new Intl.DateTimeFormat(L, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const fmtDenKratky = new Intl.DateTimeFormat(L, { day: 'numeric', month: 'long', timeZone: 'UTC' });
  const fmtDenRok = new Intl.DateTimeFormat(L, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const fmtMesic = new Intl.DateTimeFormat(L, { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const fmtTyden = new Intl.DateTimeFormat(L, { weekday: 'short', timeZone: 'UTC' });
  const fmtTydenDlouhy = new Intl.DateTimeFormat(L, { weekday: 'long', timeZone: 'UTC' });
  const datum = n => fmtDen.format(new Date(n * DEN));

  const slovo = {
    hr: { noc: n => (n === 1 ? 'noć' : 'noći'), host: n => (n % 10 === 1 && n % 100 !== 11 ? 'gost' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'gosta' : 'gostiju') },
    en: { noc: n => (n === 1 ? 'night' : 'nights'), host: n => (n === 1 ? 'guest' : 'guests') },
    de: { noc: n => (n === 1 ? 'Nacht' : 'Nächte'), host: n => (n === 1 ? 'Gast' : 'Gäste') },
  }[D.lang];
  const noci = n => `${n} ${slovo.noc(n)}`;
  const hoste = n => `${n} ${slovo.host(n)}`;

  // pravidla
  const volnaNoc = (u, n) => n >= dnes && !zavreno(n) && !obsazeno[u].has(n);
  const volnychZaSebou = (u, n) => { let k = 0; while (k < MAX_NOCI && volnaNoc(u, n + k)) k++; return k; };
  const minPobyt = n => sezona(n).min;
  const lzePrijet = (u, n) => volnaNoc(u, n) && volnychZaSebou(u, n) >= minPobyt(n);
  const lzeOdjet = (u, od, n) => n > od && n - od >= minPobyt(od) && n - od <= MAX_NOCI && volnychZaSebou(u, od) >= n - od;
  const cenaPobytu = (u, od, doN) => {
    const j = jednotka(u); const skupiny = [];
    for (let n = od; n < doN; n++) {
      const c = j.ceny[sezona(n).id];
      const last = skupiny[skupiny.length - 1];
      if (last && last.c === c) last.k++; else skupiny.push({ c, k: 1 });
    }
    return { skupiny, celkem: skupiny.reduce((s, g) => s + g.c * g.k, 0) };
  };

  // prvky
  const kal = form.querySelector('[data-kal]');
  const mesiceEl = form.querySelector('[data-kal-mesice]');
  const stav = form.querySelector('[data-kal-stav]');
  const prev = form.querySelector('[data-kal-prev]');
  const next = form.querySelector('[data-kal-next]');
  const smazat = form.querySelector('[data-kal-smazat]');
  const skoky = form.querySelector('[data-kal-skoky]');
  const fPrijezd = form.querySelector('#f-prijezd');
  const fOdjezd = form.querySelector('#f-odjezd');
  const fHoste = form.querySelector('#f-hoste');
  const fJmeno = form.querySelector('#f-jmeno');
  const fEmail = form.querySelector('#f-email');
  const errTermin = form.querySelector('#f-termin-err');
  const souhrn = form.querySelector('[data-souhrn]');
  const statusEl = form.querySelector('[data-form-status]');
  const blokForm = form.querySelector('[data-bk-form]');
  const blokHotovo = form.querySelector('[data-hotovo]');
  const textHotovo = form.querySelector('[data-hotovo-text]');
  const cenik = form.querySelector('[data-cenik]');
  const cenikJednotka = form.querySelector('[data-cenik-jednotka]');

  kal.hidden = false;
  fPrijezd.readOnly = true;
  fOdjezd.readOnly = true;
  fPrijezd.placeholder = '—'; fOdjezd.placeholder = '—';
  [fPrijezd, fOdjezd].forEach(f => f.addEventListener('click', () => { const b = mesiceEl.querySelector('[tabindex="0"]'); if (b) b.focus(); }));

  const s = { u: form.querySelector('input[name="jednotka"]:checked').value, od: null, do: null, nahled: null, pohled: 0, pocet: 2, fokus: null };
  const POCET_MESICU = 12;
  const mesic = i => { let y = dnesY, m = dnesM + i; while (m > 12) { m -= 12; y++; } return [y, m]; };

  // skok na letní měsíce (květen až září), ať host na telefonu nelistuje od zimy: měsíc, příjezd, odjezd = 3 klepnutí
  const fmtMesicSam = new Intl.DateTimeFormat(L, { month: 'long', timeZone: 'UTC' });
  const LETO = [5, 6, 7, 8, 9];
  const skokyI = LETO.map(m => [...Array(POCET_MESICU).keys()].find(i => mesic(i)[1] === m)).filter(i => i !== undefined).sort((a, b) => a - b);
  if (skoky) {
    const rok0 = skokyI.length ? mesic(skokyI[0])[0] : 0;
    skoky.innerHTML = skokyI.map(i => {
      const [y, m] = mesic(i);
      let t = fmtMesicSam.format(new Date(dn(y, m, 1) * DEN));
      t = t.charAt(0).toUpperCase() + t.slice(1) + (y !== rok0 ? ' ' + y : '');
      return `<button type="button" class="kal__skok" data-kal-skok="${i}" aria-pressed="false">${t}</button>`;
    }).join('');
    skoky.addEventListener('click', e => {
      const b = e.target.closest('[data-kal-skok]'); if (!b) return;
      s.pohled = Number(b.dataset.kalSkok); s.fokus = null; vykresli();
    });
  }

  function pocetMesicu() {
    const w = mesiceEl.clientWidth || kal.clientWidth;
    return w >= 560 ? 2 : 1;
  }

  function stavDne(n) {
    const u = s.u;
    const noc = obsazeno[u].has(n), vcera = obsazeno[u].has(n - 1);
    const t = [];
    if (n < dnes) t.push('is-past');
    else if (zavreno(n)) t.push('is-closed');
    else if (noc && !vcera) t.push('is-turn-out');
    else if (noc) t.push('is-booked');
    else if (vcera && n - 1 >= dnes) t.push('is-turn-in');
    let lze, popis;
    if (s.od !== null && s.do === null) {
      if (n === s.od) { lze = true; popis = T.stavy.prijezd; }
      else if (n > s.od) {
        lze = lzeOdjet(u, s.od, n);
        if (!lze && n - s.od < minPobyt(s.od) && volnychZaSebou(u, s.od) >= n - s.od) { t.push('is-short'); popis = T.stavy.kratke; }
      } else lze = lzePrijet(u, n);
    } else lze = lzePrijet(u, n);
    if (s.od !== null && n === s.od) t.push('is-in');
    if (s.do !== null && n === s.do) t.push('is-out');
    if (s.od !== null && s.do !== null && n > s.od && n < s.do) t.push('is-range');
    if (s.od !== null && s.do === null && s.nahled !== null && n > s.od && n < s.nahled) t.push('is-preview');
    if (!lze) t.push('is-off');
    if (!lze && !popis && volnaNoc(u, n) && !(s.od !== null && n === s.do) && !t.includes('is-range')) { t.push('is-short'); popis = T.stavy.kratke; }
    if (!popis) {
      if (n === s.do) popis = T.stavy.odjezd;
      else if (n < dnes) popis = T.stavy.minulo;
      else if (zavreno(n)) popis = T.stavy.zavreno;
      else if (noc && !lze) popis = T.stavy.obsazeno;
      else popis = T.stavy.volno;
    }
    return { tridy: t, lze, popis };
  }

  function vykresli() {
    s.pocet = pocetMesicu();
    s.pohled = Math.max(0, Math.min(s.pohled, POCET_MESICU - s.pocet));
    const tyden = [...Array(7)].map((_, i) => { const d = new Date(Date.UTC(2024, 0, 1 + i)); return `<span title="${fmtTydenDlouhy.format(d)}">${fmtTyden.format(d).replace(/\.$/, '')}</span>`; }).join('');
    let html = '';
    for (let i = s.pohled; i < s.pohled + s.pocet; i++) {
      const [y, m] = mesic(i);
      const prvni = dn(y, m, 1);
      const posun = (new Date(prvni * DEN).getUTCDay() + 6) % 7;
      const dnu = new Date(Date.UTC(y, m, 0)).getUTCDate();
      const nazev = fmtMesic.format(new Date(prvni * DEN));
      let dny = '';
      for (let d = 1; d <= dnu; d++) {
        const n = prvni + d - 1;
        const st = stavDne(n);
        const c = !st.tridy.includes('is-past') && !zavreno(n) && !obsazeno[s.u].has(n) ? `, ${fill(T.zaNoc, { c: cena(jednotka(s.u).ceny[sezona(n).id]) })}` : '';
        const pressed = n === s.od || n === s.do ? ' aria-pressed="true"' : '';
        const sloupec = d === 1 && posun ? ` style="grid-column-start: ${posun + 1}"` : '';
        dny += `<button type="button" class="kal__den ${st.tridy.join(' ')}"${sloupec} data-n="${n}" data-iso="${iso(n)}" tabindex="-1"${st.lze ? '' : ' aria-disabled="true"'}${pressed} aria-label="${datum(n)}, ${st.popis}${c}"><span>${d}</span></button>`;
      }
      html += `<div class="kal__mesic" role="group" aria-label="${nazev}"><p class="kal__nazev" aria-hidden="true">${nazev}</p><div class="kal__tyden" aria-hidden="true">${tyden}</div><div class="kal__dny">${dny}</div></div>`;
    }
    mesiceEl.innerHTML = html;
    mesiceEl.dataset.pocet = s.pocet;
    prev.disabled = s.pohled === 0;
    if (skoky) skoky.querySelectorAll('[data-kal-skok]').forEach(b => { const i = Number(b.dataset.kalSkok); b.setAttribute('aria-pressed', String(i >= s.pohled && i < s.pohled + s.pocet)); });
    next.disabled = s.pohled >= POCET_MESICU - s.pocet;
    // jeden den v pořadí tabulátoru (roving tabindex)
    const kandidati = [s.fokus, s.od, s.do, dnes];
    let b = null;
    for (const n of kandidati) { if (n !== null && n !== undefined) { b = mesiceEl.querySelector(`[data-n="${n}"]`); if (b) break; } }
    if (!b) b = mesiceEl.querySelector('.kal__den:not(.is-off)') || mesiceEl.querySelector('.kal__den');
    if (b) b.tabIndex = 0;
    smazat.hidden = s.od === null;
  }

  function aktualizujPole() {
    fPrijezd.value = s.od !== null ? datum(s.od) : '';
    fOdjezd.value = s.do !== null ? datum(s.do) : '';
    fPrijezd.dataset.iso = s.od !== null ? iso(s.od) : '';
    fOdjezd.dataset.iso = s.do !== null ? iso(s.do) : '';
    if (s.od !== null && s.do !== null) { errTermin.hidden = true; fPrijezd.removeAttribute('aria-invalid'); fOdjezd.removeAttribute('aria-invalid'); }
    const j = jednotka(s.u);
    if (s.od === null || s.do === null) {
      souhrn.innerHTML = `<p class="bk-souhrn__prazdny">${s.od === null ? T.souhrnPrazdny : fill(T.vyberOdjezd, { datum: fmtDenKratky.format(new Date(s.od * DEN)), n: minPobyt(s.od) })}</p>`;
      souhrn.dataset.celkem = '';
      return;
    }
    const { skupiny, celkem } = cenaPobytu(s.u, s.od, s.do);
    const radky = skupiny.map(g => `<div><dt>${noci(g.k)} × ${cena(g.c)}</dt><dd>${cena(g.c * g.k)}</dd></div>`).join('');
    souhrn.innerHTML = `<p class="bk-souhrn__hlava">${j.nazev} · ${noci(s.do - s.od)} · ${hoste(Number(fHoste.value))}</p>
      <dl class="bk-souhrn__radky">${radky}<div class="bk-souhrn__celkem"><dt>${T.celkem}</dt><dd data-celkem>${cena(celkem)}</dd></div></dl>
      <p class="bk-souhrn__pozn">${T.poplatek}</p>`;
    souhrn.dataset.celkem = String(celkem);
  }

  function hlaska(text) { stav.textContent = text; }

  function vyberDen(n) {
    const u = s.u;
    if (s.od === null || s.do !== null) {
      if (!lzePrijet(u, n)) return;
      s.od = n; s.do = null; s.nahled = null;
      hlaska(fill(T.vyberOdjezd, { datum: fmtDenKratky.format(new Date(n * DEN)), n: minPobyt(n) }));
    } else if (n === s.od) {
      s.od = null; s.do = null; hlaska(T.vyberPrijezd);
    } else if (n < s.od) {
      if (!lzePrijet(u, n)) return;
      s.od = n; hlaska(fill(T.vyberOdjezd, { datum: fmtDenKratky.format(new Date(n * DEN)), n: minPobyt(n) }));
    } else {
      if (!lzeOdjet(u, s.od, n)) return;
      s.do = n; s.nahled = null; hlaska(fill(T.hotovoTermin, { n: noci(n - s.od), c: cena(cenaPobytu(u, s.od, n).celkem) }));
    }
    s.fokus = n;
    vykresli(); aktualizujPole();
    const b = mesiceEl.querySelector(`[data-n="${n}"]`); if (b) b.focus();
  }

  mesiceEl.addEventListener('click', e => {
    const b = e.target.closest('.kal__den'); if (!b) return;
    if (b.getAttribute('aria-disabled') === 'true') return;
    vyberDen(Number(b.dataset.n));
  });
  mesiceEl.addEventListener('pointerover', e => {
    if (s.od === null || s.do !== null) return;
    const b = e.target.closest('.kal__den'); if (!b) return;
    const n = Number(b.dataset.n);
    const nahled = n > s.od && lzeOdjet(s.u, s.od, n) ? n : null;
    if (nahled === s.nahled) return;
    s.nahled = nahled;
    mesiceEl.querySelectorAll('.kal__den').forEach(x => { const k = Number(x.dataset.n); x.classList.toggle('is-preview', nahled !== null && k > s.od && k < nahled); });
  });
  mesiceEl.addEventListener('pointerleave', () => { s.nahled = null; mesiceEl.querySelectorAll('.is-preview').forEach(x => x.classList.remove('is-preview')); });
  mesiceEl.addEventListener('keydown', e => {
    const b = e.target.closest('.kal__den'); if (!b) return;
    const krok = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    let cil = null;
    const n = Number(b.dataset.n);
    if (krok) cil = n + krok;
    else if (e.key === 'Home') cil = n - ((new Date(n * DEN).getUTCDay() + 6) % 7);
    else if (e.key === 'End') cil = n + (6 - ((new Date(n * DEN).getUTCDay() + 6) % 7));
    else if (e.key === 'PageDown') cil = n + 30;
    else if (e.key === 'PageUp') cil = n - 30;
    if (cil === null) return;
    e.preventDefault();
    let x = mesiceEl.querySelector(`[data-n="${cil}"]`);
    if (!x) {
      const [y, m] = ymd(cil);
      const i = (y - dnesY) * 12 + (m - dnesM);
      if (i < 0 || i >= POCET_MESICU) return;
      s.pohled = cil > n ? i - s.pocet + 1 : i;
      s.fokus = cil; vykresli();
      x = mesiceEl.querySelector(`[data-n="${cil}"]`);
    }
    if (!x) return;
    mesiceEl.querySelectorAll('.kal__den[tabindex="0"]').forEach(y => (y.tabIndex = -1));
    x.tabIndex = 0; x.focus(); s.fokus = cil;
  });
  prev.addEventListener('click', () => { s.pohled--; s.fokus = null; vykresli(); });
  next.addEventListener('click', () => { s.pohled++; s.fokus = null; vykresli(); });
  smazat.addEventListener('click', () => { s.od = null; s.do = null; s.fokus = null; hlaska(T.vyberPrijezd); vykresli(); aktualizujPole(); });

  function nastavHoste() {
    const kap = jednotka(s.u).kap;
    const bylo = Number(fHoste.value) || 2;
    fHoste.innerHTML = [...Array(kap)].map((_, i) => `<option value="${i + 1}">${hoste(i + 1)}</option>`).join('');
    fHoste.value = String(Math.min(bylo, kap));
    return bylo > kap;
  }
  function nastavCenik() {
    const j = jednotka(s.u);
    cenikJednotka.textContent = j.nazev;
    cenik.querySelectorAll('[data-sezona]').forEach(x => { x.textContent = cena(j.ceny[x.dataset.sezona]); });
  }
  function zmenJednotku(u) {
    s.u = u;
    const zmena = nastavHoste();
    nastavCenik();
    if (s.od !== null && !(s.do === null ? lzePrijet(u, s.od) : lzePrijet(u, s.od) && lzeOdjet(u, s.od, s.do))) { s.od = null; s.do = null; }
    hlaska(zmena ? fill(T.hosteZmena, { n: jednotka(u).kap }) : (s.od === null ? T.vyberPrijezd : s.do === null ? fill(T.vyberOdjezd, { datum: fmtDenKratky.format(new Date(s.od * DEN)), n: minPobyt(s.od) }) : fill(T.hotovoTermin, { n: noci(s.do - s.od), c: cena(cenaPobytu(u, s.od, s.do).celkem) })));
    vykresli(); aktualizujPole();
  }
  form.querySelectorAll('input[name="jednotka"]').forEach(r => r.addEventListener('change', () => { if (r.checked) zmenJednotku(r.value); }));
  fHoste.addEventListener('change', aktualizujPole);

  // odkazy z dlaždic apartmánů a z menu vyberou apartmán
  document.querySelectorAll('a[data-jednotka]').forEach(a => a.addEventListener('click', () => {
    const r = form.querySelector(`input[name="jednotka"][value="${a.dataset.jednotka}"]`);
    if (r && !r.checked) { r.checked = true; zmenJednotku(r.value); }
  }));

  // formulář: kontrola polí při odeslání, potvrzení na stránce, nic se neodesílá
  const chyba = (pole, err, ok) => { if (ok) { pole.forEach(p => p.removeAttribute('aria-invalid')); err.hidden = true; } else { pole.forEach(p => p.setAttribute('aria-invalid', 'true')); err.hidden = false; } return ok; };
  const errJmeno = form.querySelector('#f-jmeno-err');
  const errEmail = form.querySelector('#f-email-err');
  const okEmail = () => fEmail.value.trim() !== '' && fEmail.checkValidity() && /@[^@\s]+\.[^@\s]+$/.test(fEmail.value.trim());
  fJmeno.addEventListener('input', () => { if (fJmeno.getAttribute('aria-invalid')) chyba([fJmeno], errJmeno, fJmeno.value.trim() !== ''); });
  fEmail.addEventListener('input', () => { if (fEmail.getAttribute('aria-invalid')) chyba([fEmail], errEmail, okEmail()); });

  form.addEventListener('submit', e => {
    e.preventDefault();
    const spatne = [];
    if (!chyba([fPrijezd, fOdjezd], errTermin, s.od !== null && s.do !== null)) spatne.push(s.od === null ? (mesiceEl.querySelector('[tabindex="0"]') || fPrijezd) : (mesiceEl.querySelector('[tabindex="0"]') || fOdjezd));
    if (!chyba([fJmeno], errJmeno, fJmeno.value.trim() !== '')) spatne.push(fJmeno);
    if (!chyba([fEmail], errEmail, okEmail())) spatne.push(fEmail);
    if (spatne.length) {
      statusEl.textContent = fill(T.opravte, { n: spatne.length });
      spatne[0].focus();
      return;
    }
    statusEl.textContent = '';
    const { celkem } = cenaPobytu(s.u, s.od, s.do);
    textHotovo.textContent = fill(T.hotovo, {
      jednotka: jednotka(s.u).nazev, od: (ymd(s.od)[0] === ymd(s.do)[0] ? fmtDenKratky : fmtDenRok).format(new Date(s.od * DEN)), do: fmtDenRok.format(new Date(s.do * DEN)),
      noci: noci(s.do - s.od), hoste: hoste(Number(fHoste.value)), celkem: cena(celkem),
    });
    blokForm.hidden = true;
    blokHotovo.hidden = false;
    blokHotovo.focus();
  });
  form.querySelector('[data-znovu]').addEventListener('click', () => { blokHotovo.hidden = true; blokForm.hidden = false; fJmeno.focus(); });

  // šířka: dva měsíce vedle sebe, když se vejdou
  let posledniPocet = 0;
  new ResizeObserver(() => { const p = pocetMesicu(); if (p !== posledniPocet) { posledniPocet = p; vykresli(); } }).observe(kal);

  nastavHoste(); nastavCenik();
  fHoste.value = String(Math.min(2, jednotka(s.u).kap));
  hlaska(T.vyberPrijezd);
  vykresli(); aktualizujPole();
}
