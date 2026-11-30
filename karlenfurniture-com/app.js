// Pierluigi ve 3D: model z produktové fotky (Higgsfield, Meshy 7), posouvání řídí kameru, tažení otáčí stolkem.
import * as THREE from 'three';
import { GLTFLoader } from './vendor/loaders/GLTFLoader.js';
import { RoomEnvironment } from './vendor/environments/RoomEnvironment.js';
import { MeshoptDecoder } from './vendor/libs/meshopt_decoder.module.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const story = $('.story'), stage = $('.stage'), canvas = $('#gl');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const state = window.__k3d = { ready: false, frames: 0, color: 'cihla', az: 0, chapter: 0, error: null };

// ---------- drobnosti mimo 3D ----------
const top = $('.top');
addEventListener('scroll', () => top.classList.toggle('scrolled', scrollY > 10), { passive: true });
const toast = $('#toast'); let tt;
const say = (m) => { toast.textContent = m; toast.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('on'), 3200); };
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="tel:"], a[href^="mailto:"]'); if (!a) return;
  e.preventDefault();
  const h = decodeURIComponent(a.getAttribute('href'));
  say((h.startsWith('tel:') ? 'Telefon: vytočí ' + h.slice(4) : 'E-mail: otevře nový e-mail na ' + h.slice(7)) + ' (v náhledu vypnuto)');
});
$$('.dots').forEach((g) => g.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  $$('button', g).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  const img = $('[data-oskar]', g.closest('.item')); img.src = b.dataset.src; img.alt = 'Zrcadlo s poličkou Oskar, ' + b.dataset.alt;
}));

// ---------- 3D ----------
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); }
catch (e) { state.error = 'webgl'; throw e; }
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.85;
const key = new THREE.DirectionalLight(0xfff3e6, 1.4); key.position.set(0.6, 1.2, 0.9); scene.add(key);
scene.add(new THREE.HemisphereLight(0xfff8f0, 0xd9c8b6, 0.35));
const camera = new THREE.PerspectiveCamera(26, 1, 0.01, 20);

const H = 0.4;              // výška stolku v metrech (400 mm)
const W = 0.28, D = 0.30;   // šířka a hloubka podle jejich výkresu (280 a 300 mm)
const pivot = new THREE.Group(); scene.add(pivot);

// měkký stín pod stolkem
const shadowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const r = g.createRadialGradient(128, 128, 10, 128, 128, 128); r.addColorStop(0, 'rgba(40,24,14,.55)'); r.addColorStop(.45, 'rgba(40,24,14,.22)'); r.addColorStop(1, 'rgba(40,24,14,0)');
  g.fillStyle = r; g.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c); })();
const shadow = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.0005; scene.add(shadow);

// kóty rozměrů
const dimMat = new THREE.LineBasicMaterial({ color: 0x1d1a16, transparent: true, opacity: 0 });
const dims = new THREE.Group(); scene.add(dims);
const seg = (pts) => { const g = new THREE.BufferGeometry().setFromPoints(pts.map((p) => new THREE.Vector3(...p))); dims.add(new THREE.LineSegments(g, dimMat)); };
const o = 0.035, t = 0.012, hw = W / 2, hd = D / 2;
seg([[-hw, 0.001, hd + o], [hw, 0.001, hd + o], [-hw, 0.001, hd + o - t], [-hw, 0.001, hd + o + t], [hw, 0.001, hd + o - t], [hw, 0.001, hd + o + t]]);
seg([[hw + o, 0.001, -hd], [hw + o, 0.001, hd], [hw + o - t, 0.001, -hd], [hw + o + t, 0.001, -hd], [hw + o - t, 0.001, hd], [hw + o + t, 0.001, hd]]);
seg([[-hw - o, 0, hd], [-hw - o, H, hd], [-hw - o - t, 0, hd], [-hw - o + t, 0, hd], [-hw - o - t, H, hd], [-hw - o + t, H, hd]]);
const labels = { w: [new THREE.Vector3(0, 0, hd + o + 0.03)], d: [new THREE.Vector3(hw + o + 0.03, 0, 0)], h: [new THREE.Vector3(-hw - o - 0.035, H / 2, hd)] };
const labelEls = Object.fromEntries($$('.dims span').map((s) => [s.dataset.dim, s]));

// bílá varianta: z cihlové textury, zrnka zůstanou, barva se posune do bílé
let mats = [], maps = {};
function whiteFrom(tex) {
  const img = tex.image, c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, c.width, c.height), p = d.data;
  let mr = 0, mg = 0, mb = 0, n = 0; for (let i = 0; i < p.length; i += 64) { mr += p[i]; mg += p[i + 1]; mb += p[i + 2]; n++; } mr /= n; mg /= n; mb /= n;
  for (let i = 0; i < p.length; i += 4) {
    const dl = ((p[i] - mr) * .3 + (p[i + 1] - mg) * .59 + (p[i + 2] - mb) * .11) * 1.15;
    p[i] = Math.max(0, Math.min(255, 228 + dl)); p[i + 1] = Math.max(0, Math.min(255, 226 + dl)); p[i + 2] = Math.max(0, Math.min(255, 220 + dl));
  }
  g.putImageData(d, 0, 0); const nt = new THREE.CanvasTexture(c); nt.flipY = tex.flipY; nt.colorSpace = THREE.SRGBColorSpace; nt.anisotropy = 4; return nt;
}
function setColor(c) {
  state.color = c; $$('.sw').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.color === c)));
  if (!mats.length) return; for (const m of mats) { m.map = maps[c] || maps.cihla; m.needsUpdate = true; } kick();
}
$$('.sw').forEach((b) => b.addEventListener('click', () => setColor(b.dataset.color)));

// na telefonu menší soubor (textura 1024 px, 0,4 MB), na počítači ostřejší (2048 px, 0,9 MB)
const glb = matchMedia('(max-width: 900px)').matches ? 'pierluigi-m.glb' : 'pierluigi.glb';
new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load(glb, (g) => {
  const m = g.scene; const box = new THREE.Box3().setFromObject(m); const size = box.getSize(new THREE.Vector3());
  const s = H / size.y; m.scale.setScalar(s); box.setFromObject(m); const c = box.getCenter(new THREE.Vector3());
  m.position.set(-c.x, -box.min.y, -c.z);
  m.traverse((x) => { if (x.isMesh) { x.material.envMapIntensity = 0.9; mats.push(x.material); if (!maps.cihla && x.material.map) maps.cihla = x.material.map; } });
  if (maps.cihla) { try { maps.bila = whiteFrom(maps.cihla); } catch (e) { maps.bila = maps.cihla; } }
  pivot.add(m); state.ready = true; stage.classList.add('loaded'); canvas.classList.add('ready'); setColor(state.color); kick();
}, undefined, (e) => { state.error = String(e); });

// ---------- kamera podle posunutí ----------
// az: úhel kolem stolku (0 = čelo, 90 = bok se zářezem), el: výška pohledu, z: přiblížení (1 = celý stolek), x/y: posun stolku v záběru
const K = {
  wide: [
    { az: 38, el: 14, z: 1.16, x: 0.23, y: 0.03, dim: 0, spin: 1 },
    { az: 24, el: 30, z: 0.62, x: 0.21, y: -0.04, dim: 0, spin: 0.1 },
    { az: 78, el: 18, z: 0.86, x: 0.22, y: 0.01, dim: 0, spin: 0.15 },
    { az: 42, el: 24, z: 1.22, x: 0.2, y: 0.03, dim: 1, spin: 0 },
    { az: -55, el: 12, z: 1.08, x: 0.22, y: 0.03, dim: 0, spin: 1 },
    { az: 35, el: 12, z: 1.16, x: 0.23, y: 0.03, dim: 0, spin: 1 },
  ],
  tall: [
    { az: 38, el: 14, z: 0.86, x: 0, y: 0.25, dim: 0, spin: 1 },
    { az: 24, el: 30, z: 0.6, x: 0, y: 0.24, dim: 0, spin: 0.1 },
    { az: 78, el: 18, z: 0.78, x: 0, y: 0.25, dim: 0, spin: 0.15 },
    { az: 42, el: 24, z: 1.12, x: 0, y: 0.26, dim: 1, spin: 0 },
    { az: -55, el: 12, z: 0.86, x: 0, y: 0.25, dim: 0, spin: 1 },
    { az: 35, el: 12, z: 0.88, x: 0, y: 0.26, dim: 0, spin: 1 },
  ],
};
const ease = (v) => v * v * (3 - 2 * v);
const lerp = (a, b, v) => a + (b - a) * v;
let vw = 1, vh = 1, tall = false, progress = 0;
function resize() {
  vw = stage.clientWidth; vh = stage.clientHeight; tall = vw / vh < 0.95 || vw <= 900;
  renderer.setSize(vw, vh, false); camera.aspect = vw / vh; camera.updateProjectionMatrix(); measure(); kick();
}
function measure() {
  const r = story.getBoundingClientRect(); const span = story.offsetHeight - vh;
  progress = Math.max(0, Math.min(1, -r.top / Math.max(1, span)));
}
addEventListener('resize', resize); addEventListener('scroll', () => { measure(); kick(); }, { passive: true });

// tažení otáčí stolkem (vodorovně), svislé posouvání stránky zůstává
let yaw = 0, vel = 0, drag = null;
let lastTouch = -1e9;
canvas.addEventListener('pointerdown', (e) => { lastTouch = performance.now(); drag = { x: e.clientX, t: performance.now() }; canvas.setPointerCapture(e.pointerId); story.classList.add('moved'); });
canvas.addEventListener('pointermove', (e) => { if (!drag) return; lastTouch = performance.now(); const dx = e.clientX - drag.x; drag.x = e.clientX; yaw += dx * 0.012; vel = dx * 0.012; kick(); });
const up = () => { drag = null; }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);

let spinAngle = 0, last = performance.now(), running = false, visible = true;
new IntersectionObserver(([en]) => { visible = en.isIntersecting; kick(); }).observe(story);
function kick() { if (!running && visible) { running = true; last = performance.now(); requestAnimationFrame(frame); } }
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const keys = tall ? K.tall : K.wide; const f = progress * (keys.length - 1); const i = Math.min(keys.length - 2, Math.floor(f)); const v = ease(f - i);
  const a = keys[i], b = keys[i + 1]; const k = {}; for (const p in a) k[p] = lerp(a[p], b[p], v);
  state.chapter = Math.round(f); story.classList.toggle('past-hero', f > 0.35);
  if (!drag) { yaw += vel; vel *= Math.pow(0.04, dt); if (Math.abs(vel) < 1e-4) vel = 0; }
  // po chvíli bez dotyku se stolek vrátí do záběru kapitoly (zářez, rozměry jsou vidět, i když si ho někdo otočil)
  if (!drag && vel === 0 && now - lastTouch > 2500) { const home = Math.round(yaw / (2 * Math.PI)) * 2 * Math.PI; yaw = home + (yaw - home) * Math.pow(0.25, dt); if (Math.abs(yaw - home) < 1e-3) yaw = home; }
  if (!reduce && state.ready) spinAngle += dt;
  const sway = reduce ? 0 : Math.sin(spinAngle * 0.45) * 0.42 * k.spin;   // jemné pohupování ±24°, ne dokola: záběry kapitol sedí
  pivot.rotation.y = yaw + sway;

  const el = THREE.MathUtils.degToRad(k.el), az = THREE.MathUtils.degToRad(k.az);
  const fitH = (H * 1.55) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
  const fitW = (0.42 * 1.55) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect);
  const dist = Math.max(fitH, tall ? fitW * 1.15 : fitW) * k.z;
  const target = new THREE.Vector3(0, H * (k.z < 0.7 ? 0.62 : 0.5), 0);
  camera.position.set(target.x + Math.sin(az) * Math.cos(el) * dist, target.y + Math.sin(el) * dist, target.z + Math.cos(az) * Math.cos(el) * dist);
  camera.lookAt(target);
  camera.setViewOffset(vw, vh, -k.x * vw, k.y * vh, vw, vh);
  state.az = k.az;

  dimMat.opacity = k.dim; dims.rotation.y = pivot.rotation.y; shadow.rotation.z = 0;
  for (const [n, [p]] of Object.entries(labels)) {
    const el2 = labelEls[n]; if (!el2) continue;
    const w = p.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), dims.rotation.y).project(camera);
    el2.style.opacity = k.dim; el2.style.transform = `translate(${(w.x * 0.5 + 0.5) * vw}px, ${(-w.y * 0.5 + 0.5) * vh}px) translate(-50%, -50%)`;
  }
  renderer.render(scene, camera); state.frames++;
  const moving = drag || vel !== 0 || yaw % (2 * Math.PI) !== 0 || (!reduce && state.ready && k.spin > 0.01);
  if (moving && visible) requestAnimationFrame(frame); else running = false;
}
resize();
