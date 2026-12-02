// Výběr domu ve 3D: osm domů z modulů, Modern nebo Klasik, otáčení tažením, den a večer.
// Na stránce domu stejný prohlížeč jen pro ten dům (data-kod, data-styl).
import * as THREE from './three.module.min.js';
import { postavDum, vytvorScenu, zamer, stinPod, natoceni } from './dum3d.js';

const lerp = (a, b, t) => a + (b - a) * t;
const vyjezd = (t) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);

// stejný záběr pro živý prohlížeč i pro připravené obrázky (nastroje/snimky.mjs)
export const ZABER = { azimut: -34, vyska: 9, okraj: 1.08 };

export function spustKonfig(el, { snimek = null } = {}) {
  const canvas = el.querySelector('canvas');
  const mobil = matchMedia('(max-width: 767px)').matches;
  let s;
  try { s = vytvorScenu(canvas, { mobil, plot: true, polomer: 14 }); } catch (e) { return null; }
  const { scena, kamera } = s;
  let dum = null, stin = null, start = 0, natoc = 0, otoceni = 0, rychlost = 0, tah = null, pauza = 0, vecer = 0, vecerCil = 0;
  const klid = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function vyber() {
    if (el.dataset.kod) return [el.dataset.kod, el.dataset.styl || 'modern'];
    const k = el.querySelector('input[name="dum3d"]:checked'), st = el.querySelector('input[name="styl3d"]:checked');
    return [k ? k.value : '2L', st ? st.value : 'modern'];
  }
  let rozmer = new THREE.Vector3(10, 4, 8), d0 = null;
  function postav(animovat) {
    const [kod, styl] = vyber();
    if (dum) { scena.remove(dum.skupina); scena.remove(stin); }
    dum = postavDum(kod, styl, s.mat);
    natoc = natoceni(kod);
    dum.skupina.rotation.y = natoc + otoceni;
    for (const m of dum.moduly) { m.sukne.scale.y = 1; m.cil = m.skupina.position.clone(); }
    dum.terasa.scale.y = 1; if (dum.pergola) dum.pergola.scale.y = 1;
    scena.add(dum.skupina);
    stin = stinPod(dum.rozmer); scena.add(stin);
    rozmer = dum.rozmer.clone();
    start = animovat && !klid ? performance.now() : -1e9;
    el.dataset.vybrano = `${kod}-${styl}`;
  }
  function animace(now) {
    const t = (now - start) / 1000;
    dum.moduly.forEach((m, i) => {
      const u = vyjezd((t - i * 0.22) / 0.75);
      m.skupina.position.y = lerp(5.5, 0, u);
      m.skupina.visible = t - i * 0.22 > -0.05;
    });
    const n = dum.moduly.length * 0.22 + 0.55;
    const tt = vyjezd((t - n) / 0.5);
    dum.terasa.scale.y = Math.max(0.001, tt); dum.terasa.visible = tt > 0.01;
    if (dum.pergola) { const pp = vyjezd((t - n - 0.25) / 0.5); dum.pergola.scale.y = Math.max(0.001, pp); dum.pergola.visible = pp > 0.01; }
    return t < n + 1;
  }
  function zaber() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    zamer(kamera, rozmer, { ...ZABER, okraj: ZABER.okraj * (w / h < 1.1 ? 1.18 : 1) });
  }
  postav(false);
  s.nastavSoumrak(0);
  zaber();
  if (snimek != null) {
    otoceni = 0; dum.skupina.rotation.y = natoc;
    s.nastavSoumrak(snimek); s.render(); return s;
  }

  // tažení: jen vodorovně, svislé posouvání stránky zůstává prohlížeči (touch-action: pan-y)
  canvas.addEventListener('pointerdown', (e) => { tah = { x: e.clientX, id: e.pointerId }; rychlost = 0; pauza = performance.now(); el.classList.add('konf--tah'); });
  addEventListener('pointermove', (e) => {
    if (!tah || e.pointerId !== tah.id) return;
    const dx = e.clientX - tah.x; tah.x = e.clientX;
    otoceni += dx * 0.009; rychlost = dx * 0.009; pauza = performance.now(); bez();
  });
  addEventListener('pointerup', () => { tah = null; el.classList.remove('konf--tah'); });
  addEventListener('pointercancel', () => { tah = null; });
  el.addEventListener('change', (e) => {
    if (e.target.name === 'dum3d' || e.target.name === 'styl3d') { postav(e.target.name === 'dum3d'); zaber(); bez(); }
  });
  const tlVecer = el.querySelector('[data-vecer]');
  if (tlVecer) tlVecer.addEventListener('click', () => {
    vecerCil = vecerCil ? 0 : 1; tlVecer.setAttribute('aria-pressed', vecerCil ? 'true' : 'false'); bez();
  });
  const tl360 = el.querySelector('[data-360]');
  if (tl360) tl360.addEventListener('click', () => { rychlost = 0.12; pauza = performance.now() - 5000; bez(); });

  let viditelny = false, bezi = false, minule = 0;
  function bez() { if (!bezi && viditelny) { bezi = true; minule = performance.now(); requestAnimationFrame(smycka); } }
  const io = new IntersectionObserver(([e]) => { viditelny = e.isIntersecting; if (viditelny) bez(); }, { rootMargin: '100px' });
  io.observe(el);
  function smycka(now) {
    if (!viditelny) { bezi = false; return; }
    const dt = Math.min(0.05, (now - minule) / 1000); minule = now;
    const anim = animace(now);
    // setrvačnost po tažení, pak pomalé samo otáčení
    if (!tah) { otoceni += rychlost; rychlost *= 0.93; if (Math.abs(rychlost) < 0.0004) rychlost = 0; }
    const samo = !klid && !tah && now - pauza > 3500;
    if (samo) otoceni += dt * 0.12;
    dum.skupina.rotation.y = natoc + otoceni;
    if (Math.abs(vecer - vecerCil) > 0.001) { vecer += (vecerCil - vecer) * 0.08; s.nastavSoumrak(vecer); }
    zaber();
    s.render();
    if (!el.classList.contains('konf--zive')) el.classList.add('konf--zive');
    const dal = anim || tah || rychlost || samo || Math.abs(vecer - vecerCil) > 0.001;
    if (dal) requestAnimationFrame(smycka); else bezi = false;
  }
  addEventListener('resize', () => { s.velikost(); bez(); });
  return s;
}
