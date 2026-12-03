// Komplex Bau, náhled webu. Bez knihoven; stránka funguje i bez tohoto souboru (CSS :has, details, odkazy).
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // katalog: filtr velikosti a „už stojí“ má vlastní adresu (?pokoje=3&stoji=1), řazení
  const kat = $('.katalog');
  if (kat) {
    const q = new URLSearchParams(location.search);
    const h = location.hash.match(/^#pokoje-(\d)$/);
    const p = q.get('pokoje') || (h && h[1]);
    if (p && $('#f-' + p)) $('#f-' + p).checked = true;
    if (q.get('stoji') === '1') $('#f-stoji').checked = true;
    let max = +q.get('max') || 0;
    const pozn = $('.filtr-max', kat);
    const sel = $('#razeni');
    const skupiny = $$('.skupina', kat);
    const prazdno = $('.prazdno', kat);
    const obnov = () => {
      const c = $('input[name="pokoje"]:checked', kat).value;
      const s = $('#f-stoji').checked;
      const n = new URLSearchParams();
      if (c !== 'vse') n.set('pokoje', c);
      if (s) n.set('stoji', '1');
      if (max) n.set('max', max);
      history.replaceState(null, '', location.pathname + (n.toString() ? '?' + n : ''));
      let vidim = 0;
      skupiny.forEach(g => {
        $$('.karta', g).forEach(k => { k.hidden = !!max && +k.dataset.cena > max; });
        const karty = $$('.karta', g).filter(k => (!s || k.hasAttribute('data-stoji')) && !k.hidden);
        const zobraz = (c === 'vse' || g.id === 'pokoje-' + c) && karty.length > 0;
        g.hidden = !zobraz;
        if (zobraz) vidim += karty.length;
      });
      if (prazdno) prazdno.style.display = vidim ? 'none' : 'block';
      if (pozn) {
        pozn.hidden = !max;
        if (max) pozn.innerHTML = `Rozpočet do ${max.toLocaleString('cs-CZ').replace(/\s/g, '\u00a0')}\u00a0Kč · <button type="button">Zrušit</button>`;
      }
    };
    const serad = () => {
      const [klic, smer] = sel.value.split('-');
      skupiny.forEach(g => {
        const m = $('.mrizka', g);
        $$('.karta', m).sort((a, b) => (parseFloat(a.dataset[klic]) - parseFloat(b.dataset[klic])) * (smer === 'dolu' ? -1 : 1))
          .forEach(k => m.appendChild(k));
      });
    };
    kat.addEventListener('change', e => { if (e.target === sel) serad(); else obnov(); });
    if (pozn) pozn.addEventListener('click', e => { if (e.target.closest('button')) { max = 0; obnov(); } });
    obnov();
    if (p) { const g = $('#pokoje-' + p); if (g && location.hash) g.scrollIntoView(); }
  }

  // formuláře: v náhledu se nic neodesílá; dům se předvyplní z adresy (?dum=)
  const q = new URLSearchParams(location.search);
  $$('form.formular').forEach(f => {
    const d = q.get('dum');
    const s = $('select[name="dum"]', f);
    if (d && s && $(`option[value="${CSS.escape(d)}"]`, s)) s.value = d;
    f.addEventListener('submit', e => {
      e.preventDefault();
      const z = $('.zprava', f);
      z.textContent = 'Toto je náhled nového webu. Formulář zatím nic neodesílá; na hotovém webu poptávka přijde na info@komplexbau.cz.';
      z.classList.add('ukaz');
      z.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    });
  });
  $$('a[href^="#poptavka"][data-dum]').forEach(a => a.addEventListener('click', () => {
    const s = $('#poptavka select[name="dum"]');
    if (s) s.value = a.dataset.dum;
  }));

  // fotky ze stavby: větší náhled v dialogu (bez JS se otevře soubor)
  const dlg = $('dialog.svetlo');
  if (dlg) {
    const img = $('img', dlg);
    $$('a[data-svetlo]').forEach(a => a.addEventListener('click', e => {
      e.preventDefault();
      img.src = a.href; img.alt = $('img', a).alt;
      dlg.showModal();
    }));
    $('button', dlg).addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  }

  // úvod: video se pustí jen bez „omezit pohyb“ a bez šetření dat; do té doby je vidět fotka
  const vid = $('.uvod-video');
  if (vid && !matchMedia('(prefers-reduced-motion: reduce)').matches && !(navigator.connection && navigator.connection.saveData)) {
    vid.preload = 'auto';
    vid.addEventListener('playing', () => vid.classList.add('hraje'), { once: true });
    vid.play().catch(() => {});
  }

  // výběr domu podle rozpočtu: karty do rozpočtu od nejdražší, víc než 8 jen v katalogu
  const vyber = $('#vyber');
  if (vyber) {
    const rozsah = $('#rozpocet', vyber), cislo = $('#rozpocet-cislo', vyber), pocet = $('#vyber-pocet', vyber);
    const mriz = $('.vyber-vysledky', vyber), odkaz = $('#vyber-katalog', vyber);
    const karty = $$('.karta', mriz);
    const kc = n => n.toLocaleString('cs-CZ').replace(/\s/g, ' ') + ' Kč';
    const domu = n => n === 1 ? '1 dům' : (n >= 2 && n <= 4 ? n + ' domy' : n + ' domů');
    const vejde = n => (n >= 2 && n <= 4 ? 'vejdou' : 'vejde');
    const VEL = { 2: '2+kk nebo 2+1', 3: '3+kk nebo 3+1', 4: '4+kk', 5: '5+kk' };
    const obnov = () => {
      const max = +rozsah.value, pok = $('input[name="pokoje"]:checked', vyber).value;
      rozsah.style.setProperty('--p', ((max - rozsah.min) / (rozsah.max - rozsah.min) * 100) + '%');
      cislo.textContent = kc(max);
      const vel = karty.filter(k => pok === 'vse' || k.dataset.pokoje === pok);
      const ano = vel.filter(k => +k.dataset.cena <= max).sort((a, b) => b.dataset.cena - a.dataset.cena);
      const ne = vel.filter(k => +k.dataset.cena > max).sort((a, b) => a.dataset.cena - b.dataset.cena);
      karty.forEach(k => { k.hidden = true; });
      const ukaz = ano.length ? ano : ne.slice(0, 4);
      ukaz.forEach(k => { k.hidden = false; mriz.appendChild(k); });
      karty.filter(k => k.hidden).forEach(k => mriz.appendChild(k));
      if (ano.length) {
        pocet.innerHTML = `Do rozpočtu se ${vejde(ano.length)} <b>${domu(ano.length)}</b>` + (pok === 'vse' ? '.' : ` ${VEL[pok]}.`);
      } else {
        pocet.innerHTML = `Dům ${pok === 'vse' ? '' : VEL[pok] + ' '}do ${kc(max)} v katalogu není. Nejlevnější ${ne.length > 1 ? 'jsou tyto' : 'je tento'}:`;
      }
      const q = new URLSearchParams();
      if (pok !== 'vse') q.set('pokoje', pok);
      if (ano.length) q.set('max', max);
      odkaz.href = 'domy/' + (q.toString() ? '?' + q : '');
      $('.tlacitko-text', odkaz).textContent = ano.length ? `Zobrazit ${domu(ano.length).replace(' ', ' ')} v katalogu` : 'Celý katalog';
    };
    const zmena = () => { mriz.classList.add('meni'); obnov(); };  // karty naskočí jen po změně, ne při načtení
    rozsah.addEventListener('input', zmena);
    vyber.addEventListener('change', e => { if (e.target.name === 'pokoje') zmena(); });
    $('form', vyber).addEventListener('submit', e => e.preventDefault());
    obnov();
  }

  // mapa: najetí na místo v seznamu zvýrazní bod a naopak
  const mapa = $('#mista');
  if (mapa) {
    const zvyr = (i, on) => $$(`[data-bod="${i}"]`, mapa).forEach(el => el.classList.toggle('zvyrazni', on));
    $$('[data-bod]', mapa).forEach(el => {
      const i = el.dataset.bod;
      ['mouseenter', 'focusin'].forEach(t => el.addEventListener(t, () => zvyr(i, true)));
      ['mouseleave', 'focusout'].forEach(t => el.addEventListener(t, () => zvyr(i, false)));
    });
  }

  // stránka domu na telefonu: lišta s cenou až když tlačítko v panelu odjede nahoru, u formuláře zase zmizí
  const lista = $('.lista-dum'), akce = $('.dum-akce'), form = $('#poptavka');
  if (lista && akce && 'IntersectionObserver' in window) {
    let akceNahore = false, formVidet = false;
    const obnovListu = () => lista.classList.toggle('ukaz', akceNahore && !formVidet);
    new IntersectionObserver(([e]) => { akceNahore = !e.isIntersecting && e.boundingClientRect.top < 0; obnovListu(); }).observe(akce);
    if (form) new IntersectionObserver(([e]) => { formVidet = e.isIntersecting; obnovListu(); }).observe(form);
  } else if (lista) lista.classList.add('ukaz');

  // mobilní menu se po kliknutí zavře
  $$('.menu-mobil nav a').forEach(a => a.addEventListener('click', () => a.closest('details').removeAttribute('open')));
})();
