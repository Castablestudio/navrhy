/* All Things Garden Buildings, návrh webu. Bez JS stránka funguje (konfigurátor sčítá přes CSS, scéna ukáže poslední snímek). */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = () => innerWidth <= 760;
  const gbp = (n) => '£' + Math.round(n).toLocaleString('en-GB');

  /* hlavička a menu */
  const top = $('#top-bar'), hero = $('#hero'), menuBtn = $('.top__menu'), menu = $('#menu');
  new IntersectionObserver(([e]) => top.classList.toggle('is-solid', !e.isIntersecting), { rootMargin: '-72px 0px 0px 0px' }).observe(hero);
  const setMenu = (open) => {
    menuBtn.setAttribute('aria-expanded', String(open)); menu.hidden = !open;
    document.documentElement.classList.toggle('menu-open', open); menuBtn.textContent = open ? 'Close' : 'Menu';
  };
  menuBtn.addEventListener('click', () => setMenu(menu.hidden));
  $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); menuBtn.focus(); } });

  /* úvod: vstup a film */
  requestAnimationFrame(() => hero.classList.add('is-in'));
  const vid = $('.hero__video'), pause = $('.hero__pause');
  let heroVisible = true, userPaused = reduce;
  const loadHero = () => {
    vid.src = small() ? vid.dataset.tall : vid.dataset.wide;
    vid.addEventListener('playing', () => vid.classList.add('is-playing'), { once: true });
    pause.hidden = false;
    if (!userPaused) vid.play().catch(() => {});
    syncPause();
  };
  const syncPause = () => { pause.textContent = vid.paused ? 'Play film' : 'Pause film'; pause.setAttribute('aria-pressed', String(!vid.paused)); };
  pause.addEventListener('click', () => {
    if (vid.paused) { userPaused = false; vid.play().catch(() => {}); vid.classList.add('is-playing'); } else { userPaused = true; vid.pause(); }
  });
  vid.addEventListener('play', syncPause); vid.addEventListener('pause', syncPause);
  new IntersectionObserver(([e]) => { heroVisible = e.isIntersecting; if (!vid.src) return; if (heroVisible && !userPaused) vid.play().catch(() => {}); else if (!heroVisible) vid.pause(); }).observe(hero);
  if (document.readyState === 'complete') loadHero(); else addEventListener('load', loadHero, { once: true });

  /* volby velikosti v úvodu → konfigurátor */
  $$('.pick__o').forEach((a) => a.addEventListener('click', () => {
    const r = document.getElementById(a.dataset.model); if (r) { r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); }
  }));

  /* scéna stavby: skutečné snímky z jejich TikToků, posouvání = čas */
  const story = $('#how'), cv = $('.story__cv'), ctx = cv.getContext('2d');
  const CH = [{ od: 0, n: 16, w: .15 }, { od: 16, n: 22, w: .16 }, { od: 38, n: 52, w: .25 }, { od: 90, n: 16, w: .14 }, { od: 106, n: 76, w: .30 }];
  const N = 182, frames = new Array(N), loaded = new Array(N).fill(false);
  let set = small() ? 'm' : 'd', started = false, want = 0, drawn = -1, cur = 0;
  const off = document.createElement('canvas'); off.width = 27; off.height = 48; const octx = off.getContext('2d');
  const chEls = $$('.story__ch li'), railEls = $$('.story__rail span');
  const order = []; { const seen = new Set(); for (const s of [32, 16, 8, 4, 2, 1]) for (let i = 0; i < N; i += s) if (!seen.has(i)) { seen.add(i); order.push(i); } if (!seen.has(N - 1)) order.push(N - 1); }
  const startLoad = () => {
    if (started) return; started = true;
    let k = 0, active = 0;
    const next = () => {
      while (active < 6 && k < order.length) {
        const i = order[k++]; const im = new Image(); active++;
        im.decoding = 'async';
        im.onload = () => { frames[i] = im; loaded[i] = true; active--; if (Math.abs(i - want) < 3 || drawn < 0) schedule(); next(); };
        im.onerror = () => { active--; next(); };
        im.src = `assets/frames/${set}/${String(i).padStart(3, '0')}.webp`;
      }
      window.__stavba = { nacteno: loaded.filter(Boolean).length, celkem: N, snimek: Math.round(want), kapitola: cur };
    };
    next();
  };
  new IntersectionObserver(([e]) => { if (e.isIntersecting) startLoad(); }, { rootMargin: '150% 0px' }).observe(story);
  const progress = () => {
    const r = story.getBoundingClientRect(); const span = r.height - innerHeight;
    return Math.min(1, Math.max(0, -r.top / span));
  };
  const toFrame = (p) => { // váhy kapitol: krátké kapitoly dostanou víc posunu, ať jde text přečíst
    let acc = 0;
    for (let c = 0; c < CH.length; c++) {
      const k = CH[c];
      if (p <= acc + k.w || c === CH.length - 1) { const t = Math.min(1, Math.max(0, (p - acc) / k.w)); return { f: k.od + t * (k.n - 1), c, t }; }
      acc += k.w;
    }
  };
  const nearest = (i) => { for (let d = 0; d < N; d++) { if (loaded[i - d]) return i - d; if (loaded[i + d]) return i + d; } return -1; };
  const size = () => {
    const dpr = Math.min(2, devicePixelRatio || 1);
    const w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; drawn = -1; }
  };
  const cover = (W, H, iw, ih) => { const s = Math.max(W / iw, H / ih); return [(W - iw * s) / 2, (H - ih * s) / 2, iw * s, ih * s]; };
  const draw = () => {
    size();
    const W = cv.width, H = cv.height; const f = want; const a = Math.floor(f), b = Math.min(N - 1, a + 1), fr = f - a;
    const ia = loaded[a] ? a : nearest(a); if (ia < 0) return;
    const A = frames[ia], B = loaded[b] && ia === a ? frames[b] : null;
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    if (W / H < .8) { // telefon: snímek přes celou obrazovku
      ctx.globalAlpha = 1; ctx.drawImage(A, ...cover(W, H, A.width, A.height));
      if (B && fr > .02) { ctx.globalAlpha = fr; ctx.drawImage(B, ...cover(W, H, B.width, B.height)); ctx.globalAlpha = 1; }
    } else { // počítač: rozmazané pozadí ze stejného snímku a ostrý záběr vpravo
      octx.drawImage(A, 0, 0, off.width, off.height);
      ctx.globalAlpha = 1; ctx.drawImage(off, ...cover(W, H, off.width, off.height));
      ctx.fillStyle = 'rgba(14,16,18,.58)'; ctx.fillRect(0, 0, W, H);
      const bh = Math.round(H * .84), bw = Math.round(bh * 9 / 16);
      const cx = Math.min(W * .7, W - bw / 2 - W * .05), x = Math.round(cx - bw / 2), y = Math.round((H - bh) / 2 + H * .02);
      const r = Math.round(8 * (W / cv.clientWidth));
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 60; ctx.shadowOffsetY = 20;
      ctx.beginPath(); ctx.roundRect(x, y, bw, bh, r); ctx.fillStyle = '#111'; ctx.fill(); ctx.restore();
      ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, bw, bh, r); ctx.clip();
      ctx.drawImage(A, ...cover(bw, bh, A.width, A.height).map((v, i) => v + (i === 0 ? x : i === 1 ? y : 0)));
      if (B && fr > .02) { ctx.globalAlpha = fr; ctx.drawImage(B, ...cover(bw, bh, B.width, B.height).map((v, i) => v + (i === 0 ? x : i === 1 ? y : 0))); ctx.globalAlpha = 1; }
      ctx.restore();
    }
    drawn = f;
  };
  let raf = 0;
  const schedule = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; update(); }); };
  const update = () => {
    const p = progress(); const m = toFrame(p); want = m.f;
    if (m.c !== cur || !chEls.some((e) => e.classList.contains('is-on'))) {
      cur = m.c; chEls.forEach((e, i) => e.classList.toggle('is-on', i === cur));
    }
    railEls.forEach((e, i) => { e.style.setProperty('--f', i < m.c ? 1 : i === m.c ? m.t.toFixed(3) : 0); e.classList.toggle('is-on', i <= m.c); });
    story.classList.toggle('is-going', p > .03);
    if (started) draw();
    if (window.__stavba) Object.assign(window.__stavba, { snimek: Math.round(want), kapitola: cur, nacteno: loaded.filter(Boolean).length });
  };
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', () => { const s = small() ? 'm' : 'd'; if (s !== set && started) { set = s; } schedule(); });
  update();

  /* konfigurátor: součet = součet vybraných položek, nic se nepíše ručně */
  const cfg = $('#cfg'), lines = $('.sum__lines'), num = $('.sum__num'), nameEl = $('.sum__name'), status = $('.sum__status');
  const barTotal = $('.bar__total b');
  let last = null;
  let tw = 0;
  const tween = (el, a, b) => {
    cancelAnimationFrame(tw); if (reduce || a === b) { el.textContent = gbp(b); return; }
    const t0 = performance.now(), d = 380;
    const step = (t) => { const k = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - k, 3); el.textContent = gbp(a + (b - a) * e); if (k < 1) tw = requestAnimationFrame(step); };
    tw = requestAnimationFrame(step);
  };
  const price = (inp) => parseInt(inp.style.getPropertyValue('--p') || '0', 10) || 0;
  const visible = (inp) => inp.closest('.opts') ? inp.closest('.opts').dataset.for === cfg.querySelector('input[name=model]:checked').id : true;
  const state = () => {
    const model = cfg.querySelector('input[name=model]:checked');
    const items = $$('.opts input:checked', cfg).filter(visible).filter((i) => i.value);
    const total = price(model) + items.reduce((s, i) => s + price(i), 0);
    return { model, items, total, bespoke: model.id === 'mbes' };
  };
  const spec = (s) => [s.model.value, ...s.items.map((i) => i.value + (price(i) ? ` (+${gbp(price(i))})` : ''))].join('\n') + (s.bespoke ? '' : `\nShop total: ${gbp(s.total)}`);
  const render = (ev) => {
    const s = state();
    nameEl.textContent = s.model.dataset.label;
    lines.innerHTML = '';
    const add = (t, p) => { const li = document.createElement('li'); li.innerHTML = '<span></span><b></b>'; li.firstChild.textContent = t; li.lastChild.textContent = p; lines.append(li); };
    if (!s.bespoke) add('Building', gbp(price(s.model)));
    s.items.forEach((i) => add(i.value, price(i) ? '+' + gbp(price(i)) : s.bespoke ? 'to price' : 'included'));
    if (s.bespoke) num.textContent = 'Priced with you'; else tween(num, last && !last.bespoke ? last.total : s.total, s.total);
    num.style.fontSize = s.bespoke ? '26px' : '';
    if (barTotal) barTotal.textContent = s.bespoke ? 'Bespoke' : gbp(s.total);
    if (ev && ev.target && ev.target.matches('input')) {
      const t = ev.target;
      status.textContent = t.name === 'model' ? `${t.dataset.label} selected.` : t.type === 'checkbox' ? `${t.value} ${t.checked ? 'added' : 'removed'}.` : t.value ? `${t.value} added.` : 'Option removed.';
    }
    last = s;
  };
  cfg.addEventListener('change', render);
  cfg.addEventListener('submit', (e) => e.preventDefault());
  render();
  const toForm = (e) => {
    const s = state(); const f = $('#f-spec'); f.value = spec(s);
    const use = $('#f-use'); if (s.model.id === 'm102') use.value = 'Games room or garden bar';
    if (e) { e.preventDefault(); $('#enquire').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); setTimeout(() => $('#f-name').focus({ preventScroll: true }), reduce ? 0 : 700); }
  };
  $$('.sum__go, [data-send]').forEach((a) => a.addEventListener('click', toForm));

  /* dlaždice TikTok: smyčka při najetí, na telefonu když je vidět */
  const tiles = $$('.tile');
  const playTile = (t, on) => {
    const v = $('video', t); if (!v) return;
    if (on) { if (!v.src) v.src = v.dataset.src; v.play().then(() => v.classList.add('is-playing')).catch(() => {}); }
    else { v.pause(); v.classList.remove('is-playing'); }
  };
  if (!reduce) {
    if (matchMedia('(hover: hover)').matches) tiles.forEach((t) => { t.addEventListener('mouseenter', () => playTile(t, true)); t.addEventListener('mouseleave', () => playTile(t, false)); t.addEventListener('focus', () => playTile(t, true)); t.addEventListener('blur', () => playTile(t, false)); });
    else { const io = new IntersectionObserver((es) => es.forEach((e) => playTile(e.target, e.intersectionRatio > .7)), { threshold: [0, .7, 1] }); tiles.forEach((t) => io.observe(t)); }
  }

  /* lišta na telefonu: po úvodu; v konfigurátoru ukazuje součet */
  const bar = $('#bar'), price$ = $('#price');
  let pastHero = false, inCfg = false;
  const syncBar = () => { bar.classList.toggle('is-on', pastHero); bar.classList.toggle('is-cfg', inCfg); };
  new IntersectionObserver(([e]) => { pastHero = !e.isIntersecting; syncBar(); }).observe(hero);
  new IntersectionObserver(([e]) => { inCfg = e.isIntersecting; syncBar(); }, { rootMargin: '-30% 0px -30% 0px' }).observe(price$);
  new IntersectionObserver(([e]) => bar.classList.toggle('is-story', e.isIntersecting), { rootMargin: '-10% 0px -10% 0px' }).observe(story);
  new IntersectionObserver(([e]) => { if (e.isIntersecting) bar.classList.remove('is-on'); else syncBar(); }, { threshold: .15 }).observe($('#enquire'));

  /* poptávka: v náhledu otevře e-mail se vším vyplněným */
  const form = $('#form'), ok = $('.form__ok');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (form.website.value) return; // past na roboty
    let bad = null;
    const check = (el, okv) => { const err = el.closest('.fld').querySelector('.err'); el.setAttribute('aria-invalid', String(!okv)); if (err) err.hidden = okv; if (!okv && !bad) bad = el; };
    check(form.name, form.name.value.trim().length > 1);
    check(form.phone, form.phone.value.replace(/\D/g, '').length >= 10);
    check(form.email, /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.value.trim()));
    check(form.postcode, form.postcode.value.trim().length >= 5);
    check(form.optin, form.optin.checked);
    if (bad) { bad.focus(); return; }
    const body = [`Name: ${form.name.value}`, `Phone: ${form.phone.value}`, `Email: ${form.email.value}`, `Postcode: ${form.postcode.value}`, `For: ${form.use.value}`, '', 'Spec:', form.spec.value || '(not chosen)', '', form.message.value].join('\n');
    location.href = `mailto:sales@gardenbuildinguk.co.uk?subject=${encodeURIComponent('Garden building enquiry, ' + form.postcode.value)}&body=${encodeURIComponent(body)}`;
    ok.hidden = false; ok.textContent = 'Your email app should now be open with the enquiry filled in. Press send there and we will call you back.';
  });
})();
