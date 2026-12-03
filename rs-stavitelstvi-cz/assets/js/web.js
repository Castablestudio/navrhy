// RS Stavitelství Plzeň: náhled nového webu. Bez knihoven; bez JS je vidět všech 38 domů s oběma cenami.
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const klidne = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const kc = n => n.toLocaleString('cs-CZ').replace(/\s/g, ' ') + ' Kč';
  const uloz = (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) { /* soukromý režim */ } };
  const nacti = k => { try { return sessionStorage.getItem(k); } catch (e) { return null; } };

  // menu na telefonu: panel přes celou výšku, odkazy najíždějí postupně (CSS)
  const lista = $('.lista'), menuTl = $('.lista-menu');
  if (lista && menuTl) {
    const zavri = () => { lista.classList.remove('otevreno'); menuTl.setAttribute('aria-expanded', 'false'); menuTl.setAttribute('aria-label', 'Otevřít menu'); document.body.style.overflow = ''; };
    menuTl.addEventListener('click', () => {
      const ted = !lista.classList.contains('otevreno');
      lista.classList.toggle('otevreno', ted);
      menuTl.setAttribute('aria-expanded', String(ted));
      menuTl.setAttribute('aria-label', ted ? 'Zavřít menu' : 'Otevřít menu');
      document.body.style.overflow = ted ? 'hidden' : '';
    });
    $$('.lista-panel a').forEach(a => a.addEventListener('click', zavri));
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && lista.classList.contains('otevreno')) { zavri(); menuTl.focus(); } });
  }

  // odhalení sekcí při posunu, jednou
  const odhal = $$('.odhal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(zaznamy => zaznamy.forEach(z => { if (z.isIntersecting) { z.target.classList.add('videt'); io.unobserve(z.target); } }), { rootMargin: '0px 0px -8% 0px' });
    odhal.forEach(el => io.observe(el));
    // věta: řádky ztmavnou, když projdou čárou v 60 % výšky okna
    const radky = $$('.veta-radek');
    if (klidne) radky.forEach(r => r.classList.add('videt'));
    else {
      const io2 = new IntersectionObserver(zaznamy => zaznamy.forEach(z => { if (z.isIntersecting) { z.target.classList.add('videt'); io2.unobserve(z.target); } }), { rootMargin: '0px 0px -40% 0px' });
      radky.forEach(r => io2.observe(r));
    }
  } else odhal.concat($$('.veta-radek')).forEach(el => el.classList.add('videt'));

  // režim ceny: na klíč, nebo hrubá stavba; platí napříč stránkami (sessionStorage) a v adrese katalogu
  const q = new URLSearchParams(location.search);
  let rezim = q.get('cena') === 'hruba' ? 'hruba' : (nacti('rs-cena') === 'hruba' ? 'hruba' : 'klic');
  const prepinace = $$('[data-rezim]');
  const nastavPrepinace = () => { prepinace.forEach(p => { p.checked = rezim === 'hruba'; }); document.documentElement.classList.toggle('rezim-hruba', rezim === 'hruba'); };

  // cenovka na stránce domu
  const cenovka = $('.cenovka');
  const obnovCenovku = () => {
    if (!cenovka) return;
    const n = Number(cenovka.dataset[rezim]);
    $('[data-cena]', cenovka).textContent = kc(n);
    $('[data-co]', cenovka).textContent = rezim === 'hruba' ? 'cena hrubé stavby, bez DPH' : 'cena kompletní výstavby na klíč, bez DPH';
    $$('.podil-popis [data-r]', cenovka).forEach(d => d.classList.toggle('aktivni', d.dataset.r === rezim));
    const l = $('[data-cena-lista]');
    if (l) l.textContent = kc(n) + (rezim === 'hruba' ? ' hrubá stavba' : ' na klíč');
  };

  // katalog: rozpočet, typ a režim ceny přepočítají ceny i výběr
  const katalog = $('#domy');
  let obnovKatalog = () => {};
  if (katalog) {
    const mriz = $('.domy-mriz', katalog), karty = $$('.dum', mriz), pocet = $('.katalog-pocet', katalog);
    const dalsi = $('.katalog-dalsi button', katalog), prazdno = $('.katalog-prazdno', katalog);
    const NAJEDNOU = matchMedia('(min-width: 640px)').matches ? 9 : 6;
    let rozpocet = ['4', '6', 'nad6'].includes(q.get('rozpocet')) ? q.get('rozpocet') : '';
    let druh = ['prizemni', 'podkrovi'].includes(q.get('typ')) ? q.get('typ') : '';
    let vse = false;
    const radio = (n, v) => { const r = $(`input[name="${n}"][value="${v}"]`, katalog); if (r) r.checked = true; };
    const sedi = n => rozpocet === '4' ? n <= 4e6 : rozpocet === '6' ? n <= 6e6 : rozpocet === 'nad6' ? n > 6e6 : true;
    const TEXT_R = { '': '', '4': ' do 4 mil. Kč', '6': ' do 6 mil. Kč', 'nad6': ' nad 6 mil. Kč' };
    const domu = n => n === 1 ? 'dům' : n >= 2 && n <= 4 ? 'domy' : 'domů';
    obnovKatalog = (zapis = true) => {
      const vybrane = karty.filter(k => sedi(Number(k.dataset[rezim])) && (!druh || k.dataset.typ === druh))
        .sort((a, b) => Number(a.dataset[rezim]) - Number(b.dataset[rezim]));
      // přeskládat jen při změně pořadí: přesun karty zdrží líné načítání jejích obrázků
      const ted = $$('.dum', mriz);
      if (vybrane.some((k, i) => ted[i] !== k)) vybrane.forEach(k => mriz.appendChild(k));
      karty.forEach(k => {
        const ok = vybrane.includes(k);
        k.hidden = !ok;
        $('[data-cena]', k).textContent = kc(Number(k.dataset[rezim]));
        $$('.podil-popis [data-r]', k).forEach(d => d.classList.toggle('aktivni', d.dataset.r === rezim));
        if (ok) k.classList.add('videt');
      });
      vybrane.forEach((k, i) => k.classList.toggle('za-hranou', !vse && i >= NAJEDNOU));
      const zbyva = vse ? 0 : Math.max(0, vybrane.length - NAJEDNOU);
      dalsi.hidden = zbyva === 0;
      $('.tlacitko-text', dalsi).textContent = `Zobrazit další ${zbyva === 1 ? 'dům' : 'domy'} (${zbyva})`;
      prazdno.hidden = vybrane.length > 0;
      const n = vybrane.length;
      let popis;
      if (n === 0) popis = 'Žádný dům neodpovídá výběru';
      else if (!rozpocet && !druh) popis = `Všech ${n} domů`;
      else if (druh === 'prizemni') popis = `${n} ${n === 1 ? 'přízemní dům' : n <= 4 ? 'přízemní domy' : 'přízemních domů'}${TEXT_R[rozpocet]}`;
      else popis = `${n} ${domu(n)}${druh === 'podkrovi' ? ' s podkrovím' : ''}${TEXT_R[rozpocet]}`;
      pocet.textContent = popis + (rezim === 'hruba' ? ', ceny hrubé stavby bez DPH' : ', ceny na klíč bez DPH');
      if (zapis) {
        const u = new URL(location.href);
        rozpocet ? u.searchParams.set('rozpocet', rozpocet) : u.searchParams.delete('rozpocet');
        druh ? u.searchParams.set('typ', druh) : u.searchParams.delete('typ');
        rezim === 'hruba' ? u.searchParams.set('cena', 'hruba') : u.searchParams.delete('cena');
        history.replaceState(null, '', u.pathname + u.search + u.hash);
      }
    };
    radio('rozpocet', rozpocet); radio('typ', druh);
    $$('input[name="rozpocet"]', katalog).forEach(r => r.addEventListener('change', () => { rozpocet = r.value; vse = false; obnovKatalog(); }));
    $$('input[name="typ"]', katalog).forEach(r => r.addEventListener('change', () => { druh = r.value; vse = false; obnovKatalog(); }));
    dalsi.addEventListener('click', () => { vse = true; obnovKatalog(false); });
    $('[data-vse]', prazdno).addEventListener('click', () => { rozpocet = ''; radio('rozpocet', ''); obnovKatalog(); $('input[name="rozpocet"]:checked', katalog).focus(); });
    // dlaždice rozpočtu v úvodu: bez načtení stránky
    $$('.dlazdice[data-rozpocet]').forEach(a => a.addEventListener('click', e => {
      e.preventDefault();
      rozpocet = a.dataset.rozpocet; druh = ''; vse = false;
      radio('rozpocet', rozpocet); radio('typ', '');
      obnovKatalog();
      katalog.scrollIntoView({ behavior: klidne ? 'auto' : 'smooth', block: 'start' });
    }));
  }

  prepinace.forEach(p => p.addEventListener('change', () => {
    rezim = p.checked ? 'hruba' : 'klic';
    uloz('rs-cena', rezim);
    nastavPrepinace(); obnovCenovku(); obnovKatalog();
  }));
  nastavPrepinace(); obnovCenovku(); obnovKatalog(false);
  // „podobné domy“ na stránce domu: ceny podle režimu
  if (!katalog) $$('.dum').forEach(k => { $('[data-cena]', k).textContent = kc(Number(k.dataset[rezim])); $$('.podil-popis [data-r]', k).forEach(d => d.classList.toggle('aktivni', d.dataset.r === rezim)); });

  // galerie domu: náhledy přepínají velký obrázek
  const hlavni = $('.galerie-obr');
  $$('.galerie-nahled').forEach(a => a.addEventListener('click', e => {
    if (!hlavni) return;
    e.preventDefault();
    if (a.getAttribute('aria-current') === 'true') return;
    $$('.galerie-nahled').forEach(x => x.removeAttribute('aria-current'));
    a.setAttribute('aria-current', 'true');
    const img = $('img', a);
    hlavni.classList.add('meni');
    setTimeout(() => {
      hlavni.srcset = `${img.src} 800w, ${a.dataset.velky} 1600w`;
      hlavni.src = img.src;
      hlavni.onload = () => hlavni.classList.remove('meni');
      setTimeout(() => hlavni.classList.remove('meni'), 400);
    }, klidne ? 0 : 200);
  }));

  // fotka ve větším náhledu
  const dlg = $('dialog.svetlo');
  if (dlg && typeof dlg.showModal === 'function') {
    const img = $('.svetlo-obr', dlg), pocitadlo = $('.svetlo-pocet', dlg);
    let skupina = [], i = 0;
    const ukaz = () => {
      const a = skupina[i];
      img.src = a.dataset.velky;
      img.alt = (a.querySelector('img') && a.querySelector('img').alt) || a.dataset.alt || '';
      pocitadlo.textContent = skupina.length > 1 ? `${i + 1} z ${skupina.length}` : '';
      dlg.classList.toggle('jedna', skupina.length < 2);
    };
    const otevri = (nazev, od) => { skupina = $$(`a[data-svetlo="${nazev}"]`); i = Math.max(0, skupina.indexOf(od)); ukaz(); dlg.showModal(); };
    $$('a[data-svetlo]').forEach(a => {
      if (a.classList.contains('galerie-nahled')) return;
      a.addEventListener('click', e => { e.preventDefault(); otevri(a.dataset.svetlo, a); });
    });
    const zvetsit = $('.galerie-zvetsit');
    if (zvetsit) zvetsit.addEventListener('click', () => otevri('dum', $('.galerie-nahled[aria-current="true"]') || $('.galerie-nahled')));
    $$('[data-otevri]').forEach(b => b.addEventListener('click', () => otevri(b.dataset.otevri, null)));
    $('.svetlo-zavrit', dlg).addEventListener('click', () => dlg.close());
    $('.svetlo-dal', dlg).addEventListener('click', () => { i = (i + 1) % skupina.length; ukaz(); });
    $('.svetlo-zpet', dlg).addEventListener('click', () => { i = (i - 1 + skupina.length) % skupina.length; ukaz(); });
    dlg.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight' && skupina.length > 1) { i = (i + 1) % skupina.length; ukaz(); }
      if (e.key === 'ArrowLeft' && skupina.length > 1) { i = (i - 1 + skupina.length) % skupina.length; ukaz(); }
    });
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', () => { img.src = 'data:,'; });
  }

  // poptávka: dům z adresy (?dum=) nebo z tlačítka; v náhledu se nic neodesílá
  $$('form.formular').forEach(f => {
    const s = $('select[name="dum"]', f);
    const d = q.get('dum');
    if (d && s && $(`option[value="${CSS.escape(d)}"]`, s)) s.value = d;
    const chyba = (pole, text) => {
      const obal = pole.closest('.pole'), p = $('.pole-chyba', obal);
      obal.classList.toggle('chybne', !!text);
      pole.setAttribute('aria-invalid', text ? 'true' : 'false');
      if (p) p.textContent = text || '';
    };
    const over = pole => {
      const v = pole.value.trim();
      if (pole.name === 'jmeno') return v ? '' : 'Napište prosím jméno.';
      if (pole.name === 'telefon') return !v ? 'Napište prosím telefon.' : (v.replace(/\D/g, '').length < 9 ? 'Telefon má mít aspoň 9 číslic.' : '');
      if (pole.name === 'email') return v && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? 'Email nemá správný tvar, například jan@seznam.cz.' : '';
      return '';
    };
    // chyba se ukáže při opuštění pole a zmizí už při psaní; při opuštění se nemaže, jinak by se tlačítko pod rukou posunulo
    $$('input', f).forEach(p => {
      p.addEventListener('blur', () => { const t = over(p); if (t && p.value.trim()) chyba(p, t); });
      p.addEventListener('input', () => { if (p.getAttribute('aria-invalid') === 'true') chyba(p, over(p)); });
    });
    f.addEventListener('submit', e => {
      e.preventDefault();
      let prvni = null;
      $$('input', f).forEach(p => { const t = over(p); chyba(p, t); if (t && !prvni) prvni = p; });
      const z = $('.formular-zprava', f);
      if (prvni) { z.textContent = ''; prvni.focus(); return; }
      const dum = s && s.value ? s.options[s.selectedIndex].text : 'bez vybraného domu';
      z.textContent = `Toto je náhled nového webu, poptávka se zatím neodesílá. Na hotovém webu přijde na info@rs-stavitelstvi.cz (${dum}).`;
    });
  });
  $$('a[href="#poptavka"][data-dum]').forEach(a => a.addEventListener('click', () => {
    const s = $('#poptavka select[name="dum"]');
    if (s && $(`option[value="${CSS.escape(a.dataset.dum)}"]`, s)) s.value = a.dataset.dum;
  }));

  // stránka domu na telefonu: lišta s cenou, až tlačítko v panelu odjede nahoru (dřív by zakryla cenu) a dokud není vidět formulář
  const listaCena = $('.lista-cena'), panelTl = $('.panel-poptat'), form = $('#poptavka');
  if (listaCena && panelTl && 'IntersectionObserver' in window) {
    let pryc = false, formVidet = false;
    const obnov = () => { const u = pryc && !formVidet; listaCena.classList.toggle('ukaz', u); listaCena.setAttribute('aria-hidden', String(!u)); $('a', listaCena).tabIndex = u ? 0 : -1; };
    // poloha tlačítka při posunu (přes requestAnimationFrame): IntersectionObserver nehlásí skok přes celé tlačítko
    let ceka = false;
    const zmer = () => { ceka = false; pryc = panelTl.getBoundingClientRect().bottom < 0; obnov(); };
    addEventListener('scroll', () => { if (!ceka) { ceka = true; requestAnimationFrame(zmer); } }, { passive: true });
    zmer();
    if (form) new IntersectionObserver(([e]) => { formVidet = e.isIntersecting; obnov(); }).observe(form);
  }
})();
