// Karlen · jedna šablona produktové stránky ve 3D (v2, 30. 11. 2026).
// Všechno bere z katalog.json: název, podtitulek, ceny variant, barvy (vzorek z fotek variant, RAL z popisu),
// rozměry, materiál, dobu výroby, fotky a 3D model. Kapitoly, záběry kamery, kóty i přebarvení se počítají
// z rozměrů a umístění (na zem / na zeď), ne ručně pro jeden produkt. Nový produkt = nový řádek v katalogu.
import * as THREE from 'three';
import { GLTFLoader } from './vendor/loaders/GLTFLoader.js';
import { MeshoptDecoder } from './vendor/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from './vendor/environments/RoomEnvironment.js';

const $ = (k) => document.querySelector(`[data-k="${k}"]`);
const K = (window.__k3d = { ready: false, frames: 0, barva: null, velikost: null, kapitola: 'uvod', az: 0, produkt: null, bez3d: false });
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const kc = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' Kč';
const velke = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const mobil = matchMedia('(max-width: 900px)').matches;
const pomalu = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ── data ────────────────────────────────────────────────────────────────
const data = await (await fetch('katalog.json')).json();
const chci = new URLSearchParams(location.search).get('p');
const s3d = data.produkty.filter((p) => p.model).sort((a, b) => b.cena_od - a.cena_od);
const P = data.produkty.find((p) => p.handle === chci) || s3d[0] || data.produkty[0];
K.produkt = P.handle;

const iBarva = P.moznosti.findIndex((m) => m.druh === 'barva');
const iVel = P.moznosti.findIndex((m) => m.druh === 'velikost');
const vyber = P.moznosti.map((m, i) => (i === iBarva && P.model?.zdrojova_barva && m.hodnoty.includes(P.model.zdrojova_barva) ? P.model.zdrojova_barva : m.hodnoty[0]));
const barvaInfo = (nazev) => P.barvy.find((b) => b.nazev === nazev);
const varianta = () => P.varianty.find((v) => v.hodnoty.every((h, i) => h === vyber[i])) || P.varianty[0];
const rozmery = () => (iVel >= 0 ? P.rozmery[vyber[iVel]] : null) || P.rozmery['*'] || null;
const ruzneCeny = new Set(P.varianty.map((v) => v.cena)).size > 1;

// ── texty ───────────────────────────────────────────────────────────────
document.title = `${P.nazev} | Karlen`;
document.querySelector('meta[name="description"]').content = P.podtitulek;
$('nazev').textContent = P.nazev;
$('nazev2').textContent = P.nazev;
$('podtitulek').textContent = P.podtitulek;
$('cena').textContent = (ruzneCeny ? 'od ' : '') + kc(P.cena_od);
{ const w = P.nazev.split(' ').slice(-1)[0]; $('nav-produkt').textContent = /^[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ]/.test(w) ? w : 'Produkt'; }

function vzorniky(el, velke) {
  const b = P.barvy;
  if (iBarva < 0 || !b.length) { el.hidden = true; return; }
  el.innerHTML = b.map((x) => x.hex
    ? `<button type="button" class="vzor" role="radio" style="--c:${x.hex}" data-barva="${esc(x.nazev)}" aria-label="${esc(x.nazev)}" title="${esc(x.nazev)}${x.ral ? ' · RAL ' + x.ral : ''}"></button>`
    : `<button type="button" class="vzor vzor--text" role="radio" data-barva="${esc(x.nazev)}">${esc(x.nazev)}</button>`).join('');
  if (velke) el.classList.add('barvy--velke');
}
vzorniky($('barvy-uvod'));

// kapitoly 3D příběhu podle toho, co o produktu víme
const kap = [];
const d0 = rozmery();
if (P.model) {
  if (P.material || P.material_veta) kap.push(['material', 'Materiál', `<h2>${esc(velke(P.material || 'Materiál'))}</h2>${P.material_veta ? `<p>${esc(P.material_veta)}</p>` : ''}`]);
  if (d0) {
    const vel = iVel >= 0 ? P.moznosti[iVel].hodnoty.filter((h) => P.rozmery[h]) : [];
    kap.push(['rozmery', 'Rozměry', `<h2>Rozměry</h2><dl class="rozmery-cisla" data-k="rozmery-cisla"></dl>${vel.length > 1 ? `<div class="tlacitka" role="radiogroup" aria-label="Velikost">${vel.map((h) => `<button type="button" class="tl" role="radio" data-velikost="${esc(h)}">${esc(h)}</button>`).join('')}</div>` : ''}`]);
  }
  if (P.model.animace?.length) kap.push(['uvnitr', 'Uvnitř', `<h2>Uvnitř</h2>${P.veta_uvnitr ? `<p>${esc(P.veta_uvnitr)}</p>` : ''}`]);
  if (P.barvy.filter((b) => b.hex).length > 1) kap.push(['barvy', 'Barvy', `<h2>Barvy</h2><div class="barvy" data-k="barvy-kap" role="radiogroup" aria-label="Barva"></div><p class="barvy-legenda" data-k="barvy-legenda"></p>`]);
  if (P.doba_vyroby) kap.push(['vyroba', 'Výroba', `<h2>Vyrobeno v Česku</h2><p>Po kusech a po malých sériích. Doba výroby: ${esc(P.doba_vyroby)}.</p>`]);
}
const kapEl = $('kapitoly');
kapEl.insertAdjacentHTML('beforeend', kap.map(([id, jm, html], i) => `<article class="kap" data-kap="${id}" id="${id}"><div class="kap-karta"><p class="cislo">${String(i + 1).padStart(2, '0')} · ${jm}</p>${html}</div></article>`).join(''));
const uvod = kapEl.querySelector('.kap--uvod');
const karta = document.createElement('div'); karta.className = 'kap-karta';
while (uvod.firstChild) karta.appendChild(uvod.firstChild);
uvod.appendChild(karta);
if ($('barvy-kap')) vzorniky($('barvy-kap'), true);
if (!d0 || !P.model) $('odkaz-rozmery').hidden = true;

// provedení
const mozEl = $('moznosti');
mozEl.innerHTML = P.moznosti.map((m, i) => `<div class="volba"><p class="volba-nazev">${esc(velke(m.nazev))} <b data-k="volba-${i}"></b></p>${i === iBarva
  ? `<div class="barvy" data-k="barvy-panel" role="radiogroup" aria-label="${esc(m.nazev)}"></div>`
  : `<div class="tlacitka" role="radiogroup" aria-label="${esc(m.nazev)}">${m.hodnoty.map((h) => `<button type="button" class="tl" role="radio" data-volba="${i}" data-hodnota="${esc(h)}">${esc(h)}</button>`).join('')}</div>`}</div>`).join('');
if ($('barvy-panel')) vzorniky($('barvy-panel'));
if (P.na_miru) $('na-miru').innerHTML = 'Jinou barvu nebo rozměr domluvíte na <a href="mailto:hello@karlenfurniture.com">hello@karlenfurniture.com</a>.';

// galerie a kolekce
const fotky = P.fotky.slice(0, P.fotky.length >= 9 ? 9 : 5); // velká + 4 nebo 8 malých = plné řádky
if (fotky.length < 5) $('galerie').classList.add('stejne');
$('galerie').innerHTML = fotky.map((f, i) => `<figure><img src="${f}" alt="${esc(P.nazev)}, fotka ${i + 1}" loading="lazy" width="1400" height="1400"></figure>`).join('');
$('galerie-h').textContent = `Fotky: ${P.nazev}`;
$('kolekce').innerHTML = data.produkty.filter((p) => p.handle !== P.handle).map((p) => {
  const vice = new Set(p.varianty.map((v) => v.cena)).size > 1;
  return `<a class="karta" href="?p=${encodeURIComponent(p.handle)}"><div class="karta-foto">${p.model ? '<span class="znacka-3d">3D</span>' : ''}<img src="${p.fotky[0]}" alt="" loading="lazy" width="1400" height="1400"></div><h3>${esc(p.nazev)}</h3><p>${vice ? 'od ' : ''}${kc(p.cena_od)}</p></a>`;
}).join('');

// ── stav výběru ─────────────────────────────────────────────────────────
let naBarvu = () => {}, naVelikost = () => {};
function obnov() {
  const v = varianta(), b = iBarva >= 0 ? barvaInfo(vyber[iBarva]) : null, r = rozmery();
  K.barva = iBarva >= 0 ? vyber[iBarva] : null; K.velikost = iVel >= 0 ? vyber[iVel] : null;
  document.querySelectorAll('[data-barva]').forEach((e) => e.setAttribute('aria-checked', String(e.dataset.barva === K.barva)));
  document.querySelectorAll('[data-velikost]').forEach((e) => e.setAttribute('aria-checked', String(e.dataset.velikost === K.velikost)));
  document.querySelectorAll('[data-volba]').forEach((e) => e.setAttribute('aria-checked', String(vyber[+e.dataset.volba] === e.dataset.hodnota)));
  P.moznosti.forEach((m, i) => { const e = $('volba-' + i); if (e) e.textContent = vyber[i]; });
  if ($('barvy-legenda')) $('barvy-legenda').textContent = b ? `${velke(b.nazev)}${b.ral ? ' · RAL ' + b.ral : ''}` : '';
  $('cena-varianty').textContent = kc(v.cena);
  const foto = v.fotka || P.fotky[0];
  const img = $('foto-varianty'); if (img.getAttribute('src') !== foto) { img.src = foto; img.alt = `${P.nazev}, ${vyber.join(', ')}`; }
  const rz = r ? [r.w && ['Šířka', r.w], r.d && ['Hloubka', r.d], r.h && ['Výška', r.h]].filter(Boolean) : [];
  if ($('rozmery-cisla')) $('rozmery-cisla').innerHTML = rz.map(([n, x]) => `<div><dt>${n}</dt><dd>${x}<small>mm</small></dd></div>`).join('');
  $('parametry').innerHTML = [
    P.material && ['Materiál', velke(P.material)],
    rz.length && ['Rozměry', rz.map(([, x]) => x).join(' × ') + ' mm'],
    b && ['Barva', velke(b.nazev) + (b.ral ? ` (RAL ${b.ral})` : '')],
    P.doba_vyroby && ['Doba výroby', P.doba_vyroby],
  ].filter(Boolean).map(([n, x]) => `<dt>${n}</dt><dd>${esc(x)}</dd>`).join('');
}
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-barva],[data-velikost],[data-volba]');
  if (t?.dataset.barva !== undefined) { vyber[iBarva] = t.dataset.barva; obnov(); naBarvu(); }
  else if (t?.dataset.velikost !== undefined) { vyber[iVel] = t.dataset.velikost; obnov(); naVelikost(); }
  else if (t?.dataset.volba !== undefined) { const i = +t.dataset.volba; vyber[i] = t.dataset.hodnota; obnov(); if (i === iBarva) naBarvu(); if (i === iVel) naVelikost(); }
});
obnov();

// ── náhled: košík a kontakty nic neodešlou ───────────────────────────────
const toast = $('toast'); let tt;
const ukaz = (m) => { toast.textContent = m; toast.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('on'), 3200); };
let vKosiku = 0;
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="tel:"],a[href^="mailto:"]');
  if (a) { e.preventDefault(); ukaz('Ukázka návrhu: telefon a e-mail se v náhledu neotevírají.'); }
  if (e.target.closest('[data-akce="do-kosiku"]')) { $('kosik-pocet').textContent = ++vKosiku; ukaz(`${P.nazev}, ${vyber.join(', ')}: v košíku. Ukázka návrhu, nic se neobjedná.`); }
  if (e.target.closest('[data-akce="kosik"]')) ukaz('Ukázka návrhu: košík napojí Shopify.');
});
const top = document.querySelector('.top');
addEventListener('scroll', () => top.classList.toggle('scrolled', scrollY > 10), { passive: true });

// ── bez 3D modelu: velká fotka v úvodu ───────────────────────────────────
if (!P.model) {
  document.body.classList.add('bez-3d');
  kapEl.insertAdjacentHTML('beforeend', `<div class="uvod-foto"><img src="${P.fotky[0]}" alt="${esc(P.nazev)}" width="1400" height="1400"></div>`);
  K.bez3d = true; K.ready = true;
} else {
  await spust3d();
}

// ── 3D ──────────────────────────────────────────────────────────────────
// Studiové světlo: světlý strop, šedý horizont, tmavší podlaha a tři softboxy. Zrcadla a lak v něm vypadají jako na produktové fotce.
function studio(r) {
  const POZADI = 8.0; // jas bílého pozadí za produktem
  const sc = new THREE.Scene();
  sc.add(new THREE.Mesh(new THREE.SphereGeometry(20, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 v; void main(){ v = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec3 v; void main(){ float y = v.y; vec3 h = vec3(.80,.79,.77); vec3 c = y > 0. ? mix(h, vec3(1.), pow(y, .55)) : mix(h, vec3(.42,.40,.38), pow(-y, .45)); gl_FragColor = vec4(c, 1.); }',
  })));
  const box = (w, h, p, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k), side: THREE.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); sc.add(m); };
  box(7, 4, [-6, 7, 5], 3.4); box(4, 7, [8, 3, 3], 2.2); box(9, 2.5, [0, 3, -10], 1.4);
  box(20, 3.4, [0, 2.6, -11], POZADI); // bílé pozadí ateliéru nízko za produktem: na vodorovné desce při pohledu zešikma udělá světlý závoj jako na produktových fotkách
  return new THREE.PMREMGenerator(r).fromScene(sc, 0.02).texture;
}

async function spust3d() {
  const M = P.model, zed = P.umisteni === 'zed';
  const plakat = $('plakat'); plakat.src = varianta().fotka || P.fotky[0];
  const canvas = document.getElementById('gl');
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(devicePixelRatio, mobil ? 2 : 1.75));
  r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 0.98; r.outputColorSpace = THREE.SRGBColorSpace;
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.environment = studio(r); scene.environmentIntensity = 0.9;
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd9d6d0, 0.25));

  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(mobil ? M.mobil : M.pc);
  const model = gltf.scene; let mat = null; const lak = [];
  model.traverse((o) => {
    if (!o.isMesh) return; o.castShadow = true; o.receiveShadow = true;
    for (const m of [].concat(o.material)) {
      if (m.map) { m.map.anisotropy = r.capabilities.getMaxAnisotropy(); if (!mat) mat = m; }
      if (M.akcent?.material && m.name === M.akcent.material) lak.push(m);
      if (m.name === 'zrcadlo') m.envMapIntensity = 1.5; // zrcadlo odráží světlé studio
    }
  });
  const skup = new THREE.Group(); skup.add(model); scene.add(skup);
  const W = M.rozmery_mm.sirka / 1000, H = M.rozmery_mm.vyska / 1000, D = M.rozmery_mm.hloubka / 1000;
  const R = Math.hypot(W, H, D) / 2;
  // animace z modelu (posuvná dvířka apod.) se přehrává posouváním v kapitole Uvnitř
  const mixer = gltf.animations.length ? new THREE.AnimationMixer(model) : null;
  const akce = mixer ? gltf.animations.map((c) => { const a = mixer.clipAction(c); a.play(); a.paused = true; return a; }) : [];

  // stín: podlaha, nebo stěna za zrcadlem
  const sun = new THREE.DirectionalLight(0xfffdf8, 1.1);
  sun.castShadow = true; sun.shadow.mapSize.set(mobil ? 1024 : 2048, mobil ? 1024 : 2048);
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.01;
  Object.assign(sun.shadow.camera, { left: -R * 3, right: R * 3, top: R * 3, bottom: -R * 3, near: 0.01, far: R * 14 });
  sun.position.set(...(zed ? [-0.7 * R * 3, H / 2 + 1.1 * R * 3, 1.5 * R * 3] : [-0.3 * R * 3, 3.2 * R * 3, 0.55 * R * 3]));
  sun.target.position.set(0, H / 2, 0); scene.add(sun, sun.target);
  const plocha = new THREE.Mesh(new THREE.PlaneGeometry(R * 14, R * 14), new THREE.ShadowMaterial({ opacity: zed ? 0.12 : 0.13 }));
  plocha.receiveShadow = true;
  if (zed) plocha.position.set(0, H / 2, -D / 2 - 0.002); else plocha.rotation.x = -Math.PI / 2;
  scene.add(plocha);
  if (!zed) { // kontaktní stín: rozmazaný obrys půdorysu
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    const rozmaz = (x, y, w, h, blur, barva) => { g.shadowColor = barva; g.shadowBlur = blur; g.shadowOffsetX = 1000; g.fillStyle = '#000'; g.fillRect(x - 1000, y, w, h); };
    rozmaz(28, 28, 200, 200, 40, 'rgba(20,18,16,.3)'); rozmaz(44, 44, 168, 168, 16, 'rgba(20,18,16,.85)');
    const ao = new THREE.Mesh(new THREE.PlaneGeometry(W * 256 / 168, D * 256 / 168), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, opacity: 0.8 }));
    ao.rotation.x = -Math.PI / 2; ao.position.y = 0.0015; skup.add(ao);
  }

  // barvy variant: lakovaný materiál dostane barvu varianty; materiál s texturou (terrazzo) se přebarví v textuře
  const ak = M.akcent, zdroj = M.zdrojova_barva;
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const lum = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  let puvodni = null; const cache = new Map();
  if (mat && ak && !ak.material) {
    const im = mat.map.image, mezi = document.createElement('canvas'); mezi.width = im.width; mezi.height = im.height;
    const g = mezi.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); puvodni = g.getImageData(0, 0, im.width, im.height);
    cache.set(zdroj, mat.map);
  }
  function textura(nazev) {
    if (!puvodni) return null;
    if (cache.has(nazev)) return cache.get(nazev);
    const b = barvaInfo(nazev); if (!b?.hex) return null;
    const src = rgb(ak.barva), Ls = lum(src) || 1, zf = barvaInfo(zdroj)?.hex;
    const k = zf ? Ls / (lum(rgb(zf)) || Ls) : 1, T = rgb(b.hex).map((x) => Math.min(255, x * k));
    const d = new ImageData(new Uint8ClampedArray(puvodni.data), puvodni.width, puvodni.height), p = d.data;
    const h0 = ak.odstin;
    for (let i = 0; i < p.length; i += 4) {
      const r_ = p[i], g_ = p[i + 1], b_ = p[i + 2];
      let ano;
      if (ak.vyrovnano) ano = Math.abs(r_ - src[0]) + Math.abs(g_ - src[1]) + Math.abs(b_ - src[2]) < 70;
      else {
        const mx = Math.max(r_, g_, b_), mn = Math.min(r_, g_, b_), dd = mx - mn; if (!dd || dd / mx < 0.12) continue;
        let h = mx === r_ ? ((g_ - b_) / dd) % 6 : mx === g_ ? (b_ - r_) / dd + 2 : (r_ - g_) / dd + 4; h = (h * 60 + 360) % 360;
        const dh = Math.abs(h - h0) % 360; ano = Math.min(dh, 360 - dh) < 26;
      }
      if (!ano) continue;
      const f = ak.vyrovnano ? 1 : lum([r_, g_, b_]) / Ls;
      p[i] = Math.min(255, T[0] * f); p[i + 1] = Math.min(255, T[1] * f); p[i + 2] = Math.min(255, T[2] * f);
    }
    const c = document.createElement('canvas'); c.width = d.width; c.height = d.height; c.getContext('2d').putImageData(d, 0, 0);
    const t = new THREE.CanvasTexture(c);
    for (const k2 of ['flipY', 'colorSpace', 'anisotropy', 'wrapS', 'wrapT', 'channel']) t[k2] = mat.map[k2];
    t.repeat.copy(mat.map.repeat); t.offset.copy(mat.map.offset); t.rotation = mat.map.rotation; t.center.copy(mat.map.center);
    cache.set(nazev, t); return t;
  }
  naBarvu = () => {
    const b = barvaInfo(K.barva);
    if (lak.length) { if (b?.hex) lak.forEach((m) => m.color.set(b.hex)); return; }
    const t = textura(K.barva); if (t && mat) { mat.map = t; mat.needsUpdate = true; }
  };
  naBarvu();

  // velikost: model se natáhne na rozměry vybrané velikosti
  const cil = new THREE.Vector3(1, 1, 1);
  naVelikost = () => {
    const d = rozmery(); if (!d) return;
    const sx = d.w / M.rozmery_mm.sirka, sy = d.h ? d.h / M.rozmery_mm.vyska : sx, sz = d.d ? d.d / M.rozmery_mm.hloubka : (zed ? 1 : sx);
    cil.set(sx, sy, sz);
  };
  naVelikost(); skup.scale.copy(cil);

  // kamera: záběry kapitol z rozměrů a umístění [azimut, výška, vzdálenost, cíl x/y/z jako podíl rozměrů]
  const cam = new THREE.PerspectiveCamera(mobil ? 30 : 26, 1, 0.01, 50);
  const Z = zed
    ? { uvod: [16, 4, 1, 0, 0.5, 0], material: [26, 8, 0.8, 0.08, 0.5, 0.5], rozmery: [12, 4, 1.12, 0, 0.5, 0], barvy: [-22, 6, 0.96, 0, 0.5, 0], vyroba: [8, 3, 1.02, 0, 0.5, 0], uvnitr: [14, 6, 0.9, 0, 0.5, 0] }
    : { uvod: [28, 13, 1, 0, 0.5, 0], material: [32, 22, 0.8, -0.16, 0.72, 0.3], rozmery: [24, 16, mobil ? 1.34 : 1.1, 0, 0.45, 0], uvnitr: [14, 12, 0.86, 0.1, 0.5, 0.2], barvy: [-30, 11, 0.95, 0, 0.5, 0], vyroba: [10, 7, 1.02, 0, 0.5, 0] };
  const poradi = ['uvod', ...kap.map((k) => k[0])];
  const kapEls = poradi.map((id) => kapEl.querySelector(`[data-kap="${id}"]`));
  const koty = $('koty');
  let vw = 1, vh = 1;
  function velikost() {
    vw = canvas.clientWidth; vh = canvas.clientHeight; r.setSize(vw, vh, false); cam.aspect = vw / vh;
    cam.setViewOffset(vw, vh, mobil ? 0 : -vw * 0.14, mobil ? vh * 0.16 : 0, vw, vh); cam.updateProjectionMatrix();
    koty.setAttribute('viewBox', `0 0 ${vw} ${vh}`);
  }
  addEventListener('resize', velikost); velikost();
  const vzdalenost = () => { // koule kolem produktu se vejde do volné části obrazovky
    const s = mobil ? Math.min(vw * 0.82, vh * 0.5) : Math.min(vw * 0.58, vh * 0.86);
    return (R * Math.max(cil.x, cil.y, cil.z) * vh) / (s * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)));
  };

  // 360°: tažením dokola i nahoru a dolů, se setrvačností; otočení zůstane, dokud se neposune na další kapitolu
  let yaw = 0, yawCil = 0, pitch = 0, pitchCil = 0, rychlost = 0, tazeni = null, otocka = null, kapPosledni = 0;
  canvas.addEventListener('pointerdown', (e) => { tazeni = { x: e.clientX, y: e.clientY, yaw: yawCil, pitch: pitchCil, t: performance.now(), px: e.clientX }; rychlost = 0; otocka = null; canvas.setPointerCapture(e.pointerId); K.otaceno = true; });
  canvas.addEventListener('pointermove', (e) => {
    if (!tazeni) return; const now = performance.now();
    yawCil = tazeni.yaw - (e.clientX - tazeni.x) * 0.45; pitchCil = Math.max(-8, Math.min(42, tazeni.pitch + (e.clientY - tazeni.y) * 0.25));
    rychlost = -(e.clientX - tazeni.px) * 0.45 / Math.max(8, now - tazeni.t) * 16; tazeni.px = e.clientX; tazeni.t = now;
  });
  const pust = () => { tazeni = null; };
  canvas.addEventListener('pointerup', pust); canvas.addEventListener('pointercancel', pust);
  const tl360 = $('otocit');
  if (tl360) { tl360.hidden = false; tl360.addEventListener('click', () => { otocka = { od: yawCil, t: performance.now() }; K.otaceno = true; }); }

  const pozice = () => { // plovoucí index kapitoly podle posunu stránky
    const y = innerHeight * 0.5;
    for (let i = poradi.length - 1; i >= 0; i--) {
      const b = kapEls[i].getBoundingClientRect();
      if (b.top <= y) return Math.min(poradi.length - 1, i + Math.min(1, Math.max(0, (y - b.top) / b.height - 0.5) * 2) * (i < poradi.length - 1 ? 1 : 0));
    }
    return 0;
  };
  const hladce = (t) => t * t * (3 - 2 * t);
  const lerp = (a, b, t) => a + (b - a) * t;
  const tmp = new THREE.Vector3(), cilV = new THREE.Vector3();
  K.bod = (x, y, z) => { const v = new THREE.Vector3(x, y, z).applyMatrix4(skup.matrixWorld).project(cam); return [(v.x + 1) / 2 * vw, (1 - v.y) / 2 * vh]; }; // kontrola materiálu: kde na plátně leží bod modelu
  let viditelne = true;
  new IntersectionObserver(([e]) => { viditelne = e.isIntersecting; }).observe(canvas);

  function kreslikoty(vaha) {
    koty.style.opacity = vaha;
    if (vaha < 0.02) return;
    const d = rozmery() || {}; const w = W / 2, h = H, dz = D / 2;
    const P3 = (x, y, z) => { tmp.set(x, y, z).applyMatrix4(skup.matrixWorld).project(cam); return [(tmp.x + 1) / 2 * vw, (1 - tmp.y) / 2 * vh]; };
    const stred = P3(0, h / 2, 0);
    const cara = (a, b, txt) => {
      const [ax, ay] = a, [bx, by] = b; let nx = -(by - ay), ny = bx - ax; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      const mx = (ax + bx) / 2, my = (ay + by) / 2; if ((mx - stred[0]) * nx + (my - stred[1]) * ny < 0) { nx = -nx; ny = -ny; }
      const o = 26, t = 7, A = [ax + nx * o, ay + ny * o], B = [bx + nx * o, by + ny * o];
      return `<line x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}"/><line class="zarazka" x1="${A[0] - nx * t}" y1="${A[1] - ny * t}" x2="${A[0] + nx * t}" y2="${A[1] + ny * t}"/><line class="zarazka" x1="${B[0] - nx * t}" y1="${B[1] - ny * t}" x2="${B[0] + nx * t}" y2="${B[1] + ny * t}"/><text x="${mx + nx * (o + 18)}" y="${my + ny * (o + 18) + 4}" text-anchor="middle">${txt} mm</text>`;
    };
    let s = '';
    if (d.w) s += cara(P3(-w, 0, dz), P3(w, 0, dz), d.w);
    if (d.h) s += cara(P3(-w, 0, dz), P3(-w, h, dz), d.h);
    if (d.d && !zed) s += cara(P3(w, 0, dz), P3(w, 0, -dz), d.d);
    koty.innerHTML = s;
  }

  let aktivni = -1; document.body.classList.add('ma-3d');
  const t0 = performance.now();
  const iRoz = poradi.indexOf('rozmery'), iUvn = poradi.indexOf('uvnitr');
  function snimek(now) {
    requestAnimationFrame(snimek);
    if (!viditelne && K.frames > 2) return;
    const f = pozice(), i = Math.floor(f), t = hladce(f - i);
    const a = Z[poradi[i]] || Z.uvod, b = Z[poradi[Math.min(i + 1, poradi.length - 1)]] || Z.uvod;
    const k = a.map((x, j) => lerp(x, b[j], t));
    const kNyni = Math.round(f); K.kapitola = poradi[kNyni];
    if (kNyni !== aktivni) { kapEls.forEach((e, j) => e.classList.toggle('aktivni', j === kNyni)); aktivni = kNyni; }
    if (kNyni !== kapPosledni && !tazeni) { yawCil = Math.round(yawCil / 360) * 360; pitchCil = 0; rychlost = 0; otocka = null; kapPosledni = kNyni; } // nová kapitola: zpět do záběru nejkratší cestou
    if (otocka) { const q = Math.min(1, (now - otocka.t) / 2600); yawCil = otocka.od + 360 * (q < 0.5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2); if (q >= 1) otocka = null; }
    else if (!tazeni && Math.abs(rychlost) > 0.01) { yawCil += rychlost; rychlost *= 0.94; }
    yaw = lerp(yaw, yawCil, 0.14); pitch = lerp(pitch, pitchCil, 0.14);
    skup.scale.lerp(cil, 0.12);
    const vlneni = pomalu || K.otaceno ? 0 : Math.sin((now - t0) / 1000 * 0.4) * 5 * Math.max(0, 1 - f);
    const az = THREE.MathUtils.degToRad(k[0] + yaw + vlneni), el = THREE.MathUtils.degToRad(Math.max(-8, Math.min(60, k[1] + pitch)));
    const dist = vzdalenost() * k[2];
    cilV.set(k[3] * W * skup.scale.x, k[4] * H * skup.scale.y, k[5] * D * skup.scale.z);
    cam.position.set(cilV.x + Math.sin(az) * Math.cos(el) * dist, cilV.y + Math.sin(el) * dist, cilV.z + Math.cos(az) * Math.cos(el) * dist);
    cam.lookAt(cilV);
    K.az = Math.round(k[0] + yaw + vlneni);
    if (zed) plocha.visible = Math.cos(az) > 0.25; // stěna jen zepředu, při otočení dozadu zmizí
    if (mixer) { const w = iUvn < 0 ? 0 : Math.max(0, Math.min(1, 1 - Math.abs(f - iUvn) * 1.4)); akce.forEach((x) => { x.time = hladce(w) * x.getClip().duration; }); mixer.update(0); K.otevreno = +w.toFixed(2); }
    r.render(scene, cam);
    kreslikoty(iRoz < 0 || Math.abs((((yaw % 360) + 540) % 360) - 180) > 20 ? 0 : Math.max(0, 1 - Math.abs(f - iRoz) * 2.2));
    $('napoveda').style.opacity = f < 0.3 && !K.otaceno ? '' : 0;
    if (++K.frames === 2) { canvas.classList.add('ready'); plakat.classList.add('pryc'); K.ready = true; }
  }
  requestAnimationFrame(snimek);
}
