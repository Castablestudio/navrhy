// Společný skript celého webu: menu, galerie, filtr katalogu a realizací, přepínač cen (Castable, 1. 12. 2026)
(() => {
  const d = document, $ = (s, r = d) => r.querySelector(s), $$ = (s, r = d) => [...r.querySelectorAll(s)];
  d.documentElement.classList.add('js');

  // hlavička: stín po posunu, výška pro mobilní menu
  const top = $('.top');
  if (top) {
    const vyska = () => d.documentElement.style.setProperty('--top-h', top.getBoundingClientRect().bottom + 'px');
    const posun = () => { top.classList.toggle('scrolled', scrollY > 8); vyska(); };
    addEventListener('scroll', posun, { passive: true }); addEventListener('resize', vyska); posun();
  }

  // menu
  const tl = $('.menu-tl');
  if (tl) tl.addEventListener('click', () => {
    const on = !d.body.classList.contains('menu-on');
    d.body.classList.toggle('menu-on', on); tl.setAttribute('aria-expanded', on);
    if (top) d.documentElement.style.setProperty('--top-h', top.getBoundingClientRect().bottom + 'px');
  });
  $$('.skupina-tl').forEach(b => b.addEventListener('click', ev => {
    const s = b.parentElement, on = !s.classList.contains('otevrena');
    $$('.skupina.otevrena').forEach(x => { if (x !== s) { x.classList.remove('otevrena'); $('.skupina-tl', x).setAttribute('aria-expanded', 'false'); } });
    s.classList.toggle('otevrena', on); b.setAttribute('aria-expanded', on); ev.stopPropagation();
  }));
  d.addEventListener('click', ev => {
    if (!ev.target.closest('.skupina') && matchMedia('(min-width: 1081px)').matches)
      $$('.skupina.otevrena').forEach(x => { x.classList.remove('otevrena'); $('.skupina-tl', x).setAttribute('aria-expanded', 'false'); });
  });
  d.addEventListener('keydown', ev => {
    if (ev.key !== 'Escape') return;
    $$('.skupina.otevrena').forEach(x => x.classList.remove('otevrena'));
    if (d.body.classList.contains('menu-on')) tl && tl.click();
  });

  // galerie přes celou obrazovku
  const lb = $('#lb');
  let sada = [], i = 0;
  const ukaz = () => { const img = $('img', lb); img.src = sada[i]; $('.lb-pocet', lb).textContent = (i + 1) + ' / ' + sada.length; };
  const otevri = (g, n) => { sada = $$('a[data-lb]', g).map(a => a.href).filter((u, k, a) => a.indexOf(u) === k); i = Math.max(0, sada.indexOf(n)); ukaz(); lb.hidden = false; d.body.style.overflow = 'hidden'; $('.lb-zavrit', lb).focus(); };
  const zavri = () => { lb.hidden = true; d.body.style.overflow = ''; };
  if (lb) {
    d.addEventListener('click', ev => {
      const a = ev.target.closest('a[data-lb]');
      if (!a) return;
      ev.preventDefault(); otevri(a.closest('[data-galerie]') || d, a.href);
    });
    $('.lb-zavrit', lb).onclick = zavri;
    $('.lb-pred', lb).onclick = () => { i = (i - 1 + sada.length) % sada.length; ukaz(); };
    $('.lb-dalsi', lb).onclick = () => { i = (i + 1) % sada.length; ukaz(); };
    lb.addEventListener('click', ev => { if (ev.target === lb) zavri(); });
    d.addEventListener('keydown', ev => {
      if (lb.hidden) return;
      if (ev.key === 'Escape') zavri();
      if (ev.key === 'ArrowLeft') $('.lb-pred', lb).click();
      if (ev.key === 'ArrowRight') $('.lb-dalsi', lb).click();
    });
    let x0 = null;
    lb.addEventListener('touchstart', ev => { x0 = ev.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', ev => { if (x0 === null) return; const dx = ev.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) (dx > 0 ? $('.lb-pred', lb) : $('.lb-dalsi', lb)).click(); x0 = null; });
  }

  // detail domu: náhledy a ceny
  const hl = $('.dum-hlavni');
  $$('.nahled').forEach(b => b.addEventListener('click', () => {
    $$('.nahled').forEach(x => x.classList.toggle('on', x === b));
    hl.href = b.dataset.velky; $('img', hl).src = b.dataset.velky;
  }));
  $$('.dum-panel .varianty').forEach(v => {
    const bb = $$('button', v), panel = v.closest('.dum-panel');
    bb.forEach(b => b.addEventListener('click', () => {
      bb.forEach(x => x.setAttribute('aria-checked', x === b));
      $('.cena-cislo', panel).textContent = b.dataset.cena; $('.cena-popis', panel).textContent = b.dataset.popis;
    }));
  });

  // mobil: další filtry
  $$('.filtr-vice-tl').forEach(b => b.addEventListener('click', () => { const v = $('#' + b.getAttribute('aria-controls')), on = !v.classList.contains('on'); v.classList.toggle('on', on); b.setAttribute('aria-expanded', on); b.textContent = on ? 'Méně filtrů' : 'Další filtry'; }));

  // filtr katalogu
  const fk = $('#filtr'), domy = $('#domy');
  if (fk && domy) {
    const karty = $$('.kd', domy), poradi = karty.slice();
    const pl = $('#plocha'), ce = $('#cenaf'), raz = $('#razeni');
    const fmt = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    const vyber = f => $$('.chip[data-f="' + f + '"][aria-pressed="true"]', fk).map(b => b.dataset.v);
    const proved = () => {
      const t = vyber('typ'), di = vyber('disp'), mp = +pl.value, mc = +ce.value;
      $('#plocha-h').textContent = mp >= +pl.max ? 'libovolná' : 'do ' + String(Math.round(mp)) + ' m²';
      $('#cena-h').textContent = mc >= +ce.max ? 'libovolná' : 'do ' + fmt(Math.round(mc / 10000) * 10000) + ' Kč';
      let n = 0;
      karty.forEach(k => {
        const ok = (!t.length || t.some(x => k.dataset.typ.split(' ').includes(x))) && (!di.length || di.includes(k.dataset.disp)) &&
          (+k.dataset.plocha <= mp) && (+k.dataset.cena === 0 || +k.dataset.cena <= mc);
        k.classList.toggle('skryto', !ok); n += ok;
      });
      const r = raz.value;
      const s = r ? karty.slice().sort((a, b) => r === 'cena' ? (+a.dataset.cena || 1e12) - (+b.dataset.cena || 1e12) : r === 'plocha' ? a.dataset.plocha - b.dataset.plocha : b.dataset.plocha - a.dataset.plocha) : poradi;
      s.forEach(k => domy.appendChild(k));
      $('#pocet').textContent = n; $('#nic').hidden = n > 0;
      $('#filtr-zrus').hidden = !(t.length || di.length || mp < +pl.max || mc < +ce.max || r);
    };
    $$('.chip', fk).forEach(b => b.addEventListener('click', () => { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); proved(); }));
    [pl, ce, raz].forEach(x => x.addEventListener('input', proved));
    $('#filtr-zrus').addEventListener('click', () => { $$('.chip', fk).forEach(b => b.setAttribute('aria-pressed', 'false')); pl.value = pl.max; ce.value = ce.max; raz.value = ''; proved(); });
  }

  // realizace: filtr, hledání a postupné zobrazení
  const real = $('#real');
  if (real) {
    const karty = $$('.kr', real), fr = $('#filtr-real'), dalsi = $('#dalsi');
    let limit = 36;
    const proved = () => {
      const sk = fr ? $$('.chip[aria-pressed="true"]', fr).map(b => b.dataset.v) : [];
      const r = fr ? $('#rok').value : '', q = fr ? $('#hledat').value.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '') : '';
      let n = 0, vid = 0;
      karty.forEach(k => {
        const ok = (!sk.length || sk.includes(k.dataset.skup)) && (!r || k.dataset.rok === r) &&
          (!q || k.dataset.hledat.normalize('NFD').replace(/[̀-ͯ]/g, '').includes(q));
        n += ok; const v = ok && vid < limit; vid += v; k.classList.toggle('skryto', !v);
      });
      if (fr) $('#pocet').textContent = n;
      $('#nic').hidden = n > 0;
      if (dalsi) dalsi.parentElement.hidden = vid >= n;
    };
    if (fr) { $$('.chip', fr).forEach(b => b.addEventListener('click', () => { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); limit = 36; proved(); })); $('#rok').addEventListener('change', () => { limit = 36; proved(); }); $('#hledat').addEventListener('input', () => { limit = 36; proved(); }); }
    if (dalsi) dalsi.addEventListener('click', () => { limit += 36; proved(); });
    proved();
  }

  // poptávkový formulář: náhled nemá jejich server, odeslání otevře e-mail s vyplněnou zprávou
  $$('form.form').forEach(f => f.addEventListener('submit', ev => {
    ev.preventDefault();
    const pole = $$('label.pole', f).map(l => [$('span', l).textContent, $('input, textarea', l).value.trim()]).filter(x => x[1]);
    const telo = pole.map(([k, v]) => k + ': ' + v).join('\n') + '\n\n' + location.href;
    location.href = 'mailto:' + f.dataset.komu + '?subject=' + encodeURIComponent(f.dataset.predmet) + '&body=' + encodeURIComponent(telo);
  }));

  // blog: další články
  const cl = $('#clanky'), dc = $('#dalsi');
  if (cl && dc) dc.addEventListener('click', () => { const sk = $$('.kb.skryto', cl); sk.slice(0, 18).forEach(k => k.classList.remove('skryto')); if (sk.length <= 18) dc.parentElement.hidden = true; });
})();
