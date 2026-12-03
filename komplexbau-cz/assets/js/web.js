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
    const sel = $('#razeni');
    const skupiny = $$('.skupina', kat);
    const prazdno = $('.prazdno', kat);
    const obnov = () => {
      const c = $('input[name="pokoje"]:checked', kat).value;
      const s = $('#f-stoji').checked;
      const n = new URLSearchParams();
      if (c !== 'vse') n.set('pokoje', c);
      if (s) n.set('stoji', '1');
      history.replaceState(null, '', location.pathname + (n.toString() ? '?' + n : ''));
      let vidim = 0;
      skupiny.forEach(g => {
        const karty = $$('.karta', g).filter(k => !s || k.hasAttribute('data-stoji'));
        const zobraz = (c === 'vse' || g.id === 'pokoje-' + c) && karty.length > 0;
        g.hidden = !zobraz;
        if (zobraz) vidim += karty.length;
      });
      if (prazdno) prazdno.style.display = vidim ? 'none' : 'block';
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
