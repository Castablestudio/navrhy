/* Lišta nad náhledem webu (navrhy.castable.cz): tlačítka „Chci web spustit“ a „Kolik to stojí?“ a počítadlo otevření.
   Do zařízení návštěvníka neukládá nic (žádné cookies, localStorage ani sessionStorage). Zdroj: castable/weby/hledac/lista/. */
(() => {
  'use strict';
  const lista = document.getElementById('lista');
  const ram = document.getElementById('web');
  if (!lista || !ram) return;

  // Odkaz „domů“ uvnitř webu vede na tuhle stránku. V rámu má být samotný web, ne lišta v liště.
  if (window.top !== window.self) {
    try {
      if (window.parent.location.origin === location.origin && window.parent.document.getElementById('lista')) {
        location.replace('web.html');
        return;
      }
    } catch (e) { /* cizí stránka nás vložila do rámu: lišta funguje dál */ }
  }

  const d = lista.dataset;
  const N = d.n || '';
  const FIRMA = d.firma || '';
  const CENA = d.cena || '';
  const MAIL = d.mail || 'josef@castablestudio.com';
  const API = (d.api || '').replace(/\/+$/, '');
  const JA = new URLSearchParams(location.search).has('ja') ? 1 : 0;
  const ROBOT = navigator.webdriver ? 1 : 0;
  const MOBIL = window.matchMedia('(max-width: 719.98px)').matches ? 1 : 0;
  const VID = crypto.randomUUID ? crypto.randomUUID()
    : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) => (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16));

  // Adresa s „#/podstranka“ otevře rovnou tu podstránku. Čte se hned, než ji přepíše první načtení rámu.
  const KAM = location.hash.startsWith('#/') ? location.hash.slice(2) : '';

  const SLIB = 'Platíte až po spuštění, když se vám web líbí.';
  const ZPET = 'Zpět na náhled';

  /* ---------- počítadlo ---------- */
  const telo = (data) => JSON.stringify(Object.assign({ n: N, v: VID, ja: JA, w: ROBOT }, data));
  const majak = (cesta, data) => {
    if (!API || !N) return false;
    try { return navigator.sendBeacon(API + cesta, telo(data)); } catch (e) { return false; }
  };

  let videtMs = 0;
  let videtOd = document.visibilityState === 'visible' ? performance.now() : null;
  let otevreno = false;
  const celkem = () => videtMs + (videtOd === null ? 0 : performance.now() - videtOd);

  const hlidac = setInterval(() => {
    if (otevreno || celkem() < 2000) return;       // otevření se počítá až po 2 s, kdy je stránka opravdu vidět
    otevreno = true;
    clearInterval(hlidac);
    majak('/o', { m: MOBIL });
  }, 250);

  const odchod = () => {
    if (videtOd !== null) { videtMs += performance.now() - videtOd; videtOd = null; }
    if (otevreno) majak('/d', { s: Math.round(videtMs / 1000) });
  };
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') { if (videtOd === null) videtOd = performance.now(); } else odchod();
  });
  window.addEventListener('pagehide', odchod);

  async function klik(co, pozn) {
    if (!API || !N) throw new Error('chybí adresa');
    const r = await fetch(API + '/k', {
      method: 'POST', keepalive: true,
      headers: { 'content-type': 'text/plain;charset=UTF-8' },
      body: telo(pozn ? { co, pozn } : { co }),
    });
    const j = await r.json().catch(() => null);
    if (!r.ok || !j || j.ok !== true) throw new Error('stav ' + r.status);
  }

  /* ---------- panel ---------- */
  const panel = document.getElementById('lista-panel');
  const zaves = document.getElementById('lista-zaves');
  let spoustec = null;

  const prvek = (tag, vlastnosti = {}, deti = []) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(vlastnosti)) {
      if (k === 'text') e.textContent = v; else if (k === 'trida') e.className = v; else e.setAttribute(k, v);
    }
    for (const dite of deti) e.append(dite);
    return e;
  };
  const tlacitko = (text, hlavni, vlastnosti = {}) => prvek('button', Object.assign({ type: 'button', trida: 'lista__btn' + (hlavni ? ' lista__btn--hlavni' : ''), text }, vlastnosti));

  function zavri() {
    if (panel.hidden) return;
    panel.hidden = true; zaves.hidden = true; ram.inert = false;
    panel.replaceChildren();
    if (spoustec && document.contains(spoustec)) spoustec.focus();
    spoustec = null;
  }

  function ukaz(nadpis, deti, odkud) {
    if (odkud) spoustec = odkud;
    const h = prvek('h2', { id: 'lista-panel-h', tabindex: '-1', text: nadpis });
    panel.replaceChildren(h, ...deti);
    panel.hidden = false; zaves.hidden = false; ram.inert = true;
    h.focus();
  }

  const tlZpet = () => { const b = tlacitko(ZPET, false); b.addEventListener('click', zavri); return b; };

  function chyba() {
    const p = prvek('p', { trida: 'lista__stav', role: 'alert' });
    const predmet = encodeURIComponent('Náhled webu: ' + FIRMA);
    p.append('Odeslání se nepovedlo. Napište mi prosím na ', prvek('a', { href: `mailto:${MAIL}?subject=${predmet}`, text: MAIL }), '.');
    return p;
  }

  function hotovo(nadpis, text) {
    ukaz(nadpis, [prvek('p', { text }), prvek('div', { trida: 'lista__akce' }, [tlZpet()])]);
  }

  function panelSpustit(odkud) {
    majak('/k', { co: 'panel' });
    const pole = prvek('textarea', { id: 'lista-pozn', trida: 'lista__pole', maxlength: '1000', rows: '3' });
    const ano = tlacitko('Ano, chci web spustit', true, { type: 'submit' });
    const stav = prvek('div');
    const form = prvek('form', { novalidate: '' }, [
      prvek('p', { text: 'Napíšu vám na e-mail, co od vás potřebuji ke spuštění. ' + SLIB }),
      prvek('label', { trida: 'lista__popisek', for: 'lista-pozn', text: 'Chcete na webu něco změnit? Vyplnit to nemusíte.' }),
      pole,
      stav,
      prvek('div', { trida: 'lista__akce' }, [ano, tlZpet()]),
    ]);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (ano.disabled) return;
      ano.disabled = true; ano.textContent = 'Odesílám…';
      try {
        await klik('spustit', pole.value.trim());
        hotovo('Děkuji.', 'Ozvu se vám na e-mail.');
      } catch (err) {
        ano.disabled = false; ano.textContent = 'Ano, chci web spustit';
        stav.replaceChildren(chyba());
      }
    });
    ukaz('Spustit web', [form], odkud);
  }

  async function panelCena(odkud) {
    if (CENA) {
      majak('/k', { co: 'cena' });
      const chci = tlacitko('Chci web spustit', true);
      chci.addEventListener('click', () => panelSpustit(null));
      ukaz('Cena webu', [prvek('p', { text: `Celý web stojí ${CENA}. ${SLIB}` }), prvek('div', { trida: 'lista__akce' }, [chci, tlZpet()])], odkud);
      return;
    }
    const stav = prvek('div');
    ukaz('Cena webu', [prvek('p', { text: 'Odesílám…' }), stav], odkud);
    try {
      await klik('cena');
      hotovo('Cena webu', 'Cenu vám pošlu na e-mail.');
    } catch (err) {
      ukaz('Cena webu', [chyba(), prvek('div', { trida: 'lista__akce' }, [tlZpet()])]);
    }
  }

  lista.addEventListener('click', (e) => {
    const b = e.target.closest('[data-akce]');
    if (!b) return;
    if (b.dataset.akce === 'spustit') panelSpustit(b);
    else if (b.dataset.akce === 'cena') panelCena(b);
  });
  zaves.addEventListener('click', zavri);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') zavri(); });

  /* ---------- skrytí lišty ---------- */
  const skryt = document.getElementById('lista-skryt');
  const ousko = document.getElementById('lista-ousko');
  skryt.addEventListener('click', () => { zavri(); document.body.classList.add('lista-skryta'); ousko.focus(); });
  ousko.addEventListener('click', () => { document.body.classList.remove('lista-skryta'); skryt.focus(); });

  /* ---------- web v rámu ---------- */
  const zaklad = new URL('.', location.href).pathname;                 // „/slozka/“
  const stranka = () => {
    try {
      const p = ram.contentWindow.location.pathname;
      return p.startsWith(zaklad) ? p.slice(zaklad.length) : null;
    } catch (e) { return null; }
  };

  function priNacteni() {
    let doc;
    try { doc = ram.contentDocument; } catch (e) { return; }
    if (!doc) return;
    // Cizí weby (Instagram, mapy) se v rámu neotevřou, proto jdou do nového okna.
    doc.addEventListener('click', (e) => {
      const a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (!a) return;
      let u;
      try { u = new URL(a.getAttribute('href'), doc.baseURI); } catch (err) { return; }
      if ((u.protocol === 'http:' || u.protocol === 'https:') && u.host !== location.host) { a.target = '_blank'; a.rel = 'noopener'; }
    }, true);
    // Adresa nahoře drží podstránku, aby šla obnovit nebo poslat dál.
    const s = stranka();
    if (s !== null) {
      const cil = s === 'web.html' || s === '' ? '' : '#/' + s;
      try { history.replaceState(null, '', location.pathname + location.search + cil); } catch (e) { /* nevadí */ }
    }
    if (doc.title) document.title = doc.title;
  }
  ram.addEventListener('load', priNacteni);
  try { if (ram.contentDocument && ram.contentDocument.readyState === 'complete' && ram.contentWindow.location.href !== 'about:blank') priNacteni(); } catch (e) { /* nevadí */ }

  if (KAM && /^[A-Za-z0-9._\-/]+$/.test(KAM) && !KAM.includes('..') && !KAM.startsWith('/')) {
    try { ram.contentWindow.location.replace(new URL(KAM, location.origin + zaklad).href); } catch (e) { /* nevadí */ }
  }
})();
