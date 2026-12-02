// 3D model domů MO-DO z jejich modulů (8,5 × 4,5 m a 13 × 4,5 m) a scéna kolem nich.
// Rozložení modulů je podle jejich půdorysů (stejné jako TVARY ve stavej.py). Okna, terasa a pergola jsou
// ilustrační podle jejich vizualizací: Modern = rovná střecha a modřínový nebo bílý obklad, Klasik = bílá omítka
// a sedlová plechová střecha.
import * as THREE from './three.module.min.js';

export const TVARY = {
  '1': [[0, 0, 8.5, 4.5]],
  '1+': [[0, 0, 13, 4.5]],
  '2L': [[0, 0, 4.5, 8.5], [4.5, 4, 8.5, 4.5]],
  '2B': [[0, 0, 4.5, 8.5], [4.5, 0, 4.5, 8.5]],
  '2Z': [[0, 0, 8.5, 4.5], [4, 4.5, 8.5, 4.5]],
  '2+': [[0, 0, 4.5, 8.5], [4.5, 0, 13, 4.5]],
  '3': [[0, 0, 4.5, 8.5], [4.5, 4, 8.5, 4.5], [13, 0, 4.5, 8.5]],
  '117': [[0, 0, 13, 4.5], [0, 4.5, 13, 4.5]],
};
// terasa [x, z, šířka, hloubka] v půdorysu; u tvarů L, Z a U v rohu mezi moduly
const TERASY = {
  '1': [1, 4.5, 6.5, 2.6, 'z+'], '1+': [2, 4.5, 9, 2.6, 'z+'], '2L': [4.5, 0.4, 7.6, 3.6, 'z-'], '2B': [0.5, 8.5, 8, 2.6, 'z+'],
  '2Z': [8.5, 1.0, 3.6, 3.5, 'z-'], '2+': [4.5, 4.5, 8.5, 3.6, 'z+'], '3': [4.5, 0.4, 8.5, 3.6, 'z-'], '117': [2, 9, 9, 2.6, 'z+'],
};
// natočení domu, aby terasa mířila ke kameře
export const natoceni = (kod) => (TERASY[kod][4] === 'z-' ? Math.PI : 0);
const OBKLAD_MODERN = { '1': 'drevo', '1+': 'drevo', '2L': 'drevo', '2B': 'tmave', '2Z': 'bila', '2+': 'bila', '117': 'bila', '3': 'drevo' };
export const VYSKA = 2.95;      // stěna modulu
export const PATKA = 0.55;      // podlaha nad terénem (moduly stojí na zemních vrutech)

// ---------------------------------------------------------------- textury (kreslené v canvasu, 1 dlaždice = N metrů)
const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
function tex(px, metru, kresli, srgb = true) {
  const c = document.createElement('canvas'); c.width = c.height = px;
  kresli(c.getContext('2d'), px);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / metru, 1 / metru);
  t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function prkna(g, px, metru, vyska, barva, rozptyl, mezera, kresba) {
  const ppm = px / metru, h = vyska * ppm;
  for (let y = 0, i = 0; y < px; y += h, i++) {
    let x = 0;
    while (x < px) {
      const delka = (1.6 + rnd() * 2.6) * ppm;
      const v = (rnd() - 0.5) * rozptyl;
      g.fillStyle = `rgb(${barva[0] + v},${barva[1] + v * 0.8},${barva[2] + v * 0.6})`;
      g.fillRect(x, y, delka, h);
      g.globalAlpha = kresba;
      for (let k = 0; k < 7; k++) {
        g.strokeStyle = rnd() < 0.5 ? 'rgba(0,0,0,0.5)' : 'rgba(255,255,255,0.35)';
        g.lineWidth = 0.6 + rnd() * 1.2; g.beginPath();
        const yy = y + rnd() * h; g.moveTo(x, yy);
        for (let xx = x; xx < x + delka; xx += 24) g.lineTo(xx, yy + Math.sin(xx * 0.02 + k) * 2.2);
        g.stroke();
      }
      g.globalAlpha = 1;
      g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(x + delka - 1.5, y, 1.5, h);
      x += delka;
    }
    g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(0, y + h - mezera, px, mezera);
    g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(0, y, px, 1.5);
  }
}
function sum(g, px, barva, sila, pocet, vel = 2) {
  g.fillStyle = `rgb(${barva})`; g.fillRect(0, 0, px, px);
  for (let i = 0; i < pocet; i++) {
    const v = (rnd() - 0.5) * sila;
    g.fillStyle = v > 0 ? `rgba(255,255,255,${v / 255})` : `rgba(0,0,0,${-v / 255})`;
    g.fillRect(rnd() * px, rnd() * px, vel * (0.5 + rnd()), vel * (0.5 + rnd()));
  }
}
let T = null;
function textury() {
  if (T) return T;
  T = {
    drevo: tex(1024, 2, (g, px) => prkna(g, px, 2, 0.145, [176, 126, 80], 34, 4, 0.22)),
    tmave: tex(1024, 2, (g, px) => prkna(g, px, 2, 0.145, [50, 52, 54], 12, 4, 0.12)),
    bila: tex(512, 2, (g, px) => sum(g, px, '241,241,237', 14, 9000, 2)),
    paluba: tex(1024, 2, (g, px) => prkna(g, px, 2, 0.14, [138, 92, 62], 26, 5, 0.25)),
    plech: tex(512, 2, (g, px) => {
      g.fillStyle = 'rgb(78,83,88)'; g.fillRect(0, 0, px, px);
      for (let y = 0; y < px; y += px / 4) {
        g.fillStyle = 'rgb(108,113,117)'; g.fillRect(0, y, px, 3);
        g.fillStyle = 'rgb(40,43,46)'; g.fillRect(0, y + 3, px, 3);
      }
    }),
    trava: tex(512, 2.4, (g, px) => {
      g.fillStyle = 'rgb(200,200,200)'; g.fillRect(0, 0, px, px);
      g.fillStyle = 'rgba(255,255,255,0.09)'; g.fillRect(0, 0, px, px / 2);
      for (let i = 0; i < 30000; i++) {
        const v = rnd();
        g.fillStyle = v < 0.5 ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.07)';
        g.fillRect(rnd() * px, rnd() * px, 1, 2 + rnd() * 2);
      }
    }),
    les: (() => {
      const c = document.createElement('canvas'); c.width = 2048; c.height = 256; const g = c.getContext('2d');
      for (let vrstva = 0; vrstva < 3; vrstva++) {
        const odst = [[118, 140, 112], [92, 118, 88], [72, 98, 70]][vrstva];
        g.fillStyle = `rgb(${odst})`;
        for (let x = -40; x < 2100; x += 18 + rnd() * 30) {
          const r = 26 + rnd() * 46, y = 256 - (60 + rnd() * 80) + vrstva * 22;
          g.beginPath(); g.ellipse(x, y, r, r * (1.1 + rnd() * 0.5), 0, 0, Math.PI * 2); g.fill();
        }
        g.fillRect(0, 256 - 70 + vrstva * 22, 2048, 200);
      }
      const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.repeat.set(3, 1); t.colorSpace = THREE.SRGBColorSpace; return t;
    })(),
    plot: tex(512, 1.5, (g, px) => sum(g, px, '62,92,48', 55, 16000, 4)),
    asfalt: tex(512, 4, (g, px) => sum(g, px, '86,88,90', 40, 16000, 2)),
  };
  return T;
}

// ---------------------------------------------------------------- materiály
let M = null;
export function materialy() {
  if (M) return M;
  const t = textury();
  const std = (o) => new THREE.MeshStandardMaterial(o);
  M = {
    drevo: std({ map: t.drevo, roughness: 0.78 }),
    tmave: std({ map: t.tmave, roughness: 0.7 }),
    bila: std({ map: t.bila, roughness: 0.92 }),
    antracit: std({ color: 0x2d3135, roughness: 0.45, metalness: 0.35 }),
    sokl: std({ color: 0x484d51, roughness: 0.8 }),
    strechaRovna: std({ color: 0x3a3e42, roughness: 0.95 }),
    plech: std({ map: t.plech, roughness: 0.42, metalness: 0.55 }),
    paluba: std({ map: t.paluba, roughness: 0.8 }),
    trava: std({ map: t.trava, roughness: 1, vertexColors: true }),
    les: new THREE.MeshBasicMaterial({ map: t.les, transparent: true, fog: true, alphaTest: 0.02 }),
    stin: new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: 0.55, color: 0x101408 }),
    plot: std({ map: t.plot, roughness: 1 }),
    asfalt: std({ map: t.asfalt, roughness: 0.95 }),
    beton: std({ color: 0xb9bab6, roughness: 0.95 }),
    vrut: std({ color: 0xa4abb0, roughness: 0.3, metalness: 0.85 }),
    jerab: std({ color: 0xe8b21e, roughness: 0.5, metalness: 0.15 }),
    jerabTmavy: std({ color: 0x24282c, roughness: 0.6, metalness: 0.3 }),
    kabina: std({ color: 0xeceeef, roughness: 0.45, metalness: 0.2 }),
    sklo: new THREE.MeshPhysicalMaterial({ color: 0x1b2328, roughness: 0.04, metalness: 0.35, envMapIntensity: 1.5,
      emissive: new THREE.Color(0xffa654), emissiveIntensity: 0 }),
    lano: new THREE.LineBasicMaterial({ color: 0x1c1f22 }),
    kmen: std({ color: 0x4a3b2e, roughness: 1 }),
    koruna: std({ color: 0x3f6a36, roughness: 1 }),
    koruna2: std({ color: 0x55803f, roughness: 1 }),
  };
  return M;
}

// kvádr s UV v metrech (textura se neroztáhne podle velikosti)
export function kvadr(w, h, d) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) {
    const i = f * 4 + v; uv.setXY(i, uv.getX(i) * dims[f][0], uv.getY(i) * dims[f][1]);
  }
  return g;
}
function mesh(geo, mat, stin = true) {
  const m = new THREE.Mesh(geo, mat); m.castShadow = stin; m.receiveShadow = true; return m;
}

// ---------------------------------------------------------------- okna
function okno(sirka, vyska, mat, velke) {
  const g = new THREE.Group(), t = 0.075, hl = 0.1;
  const s = mesh(new THREE.PlaneGeometry(sirka - t, vyska - t), mat.sklo, false);
  s.position.z = 0.012; g.add(s);
  const r = (w, h, x, y) => { const b = mesh(kvadr(w, h, hl), mat.antracit); b.position.set(x, y, 0.04); g.add(b); };
  r(sirka, t, 0, vyska / 2 - t / 2); r(sirka, t, 0, -vyska / 2 + t / 2);
  r(t, vyska, -sirka / 2 + t / 2, 0); r(t, vyska, sirka / 2 - t / 2, 0);
  if (velke) r(t * 0.8, vyska, 0, 0);
  else if (sirka > 1.4) r(t * 0.7, vyska, 0, 0);
  return g;
}
function dvere(mat) {
  const g = new THREE.Group();
  const p = mesh(kvadr(1.0, 2.15, 0.06), mat.antracit); p.position.z = 0.03; g.add(p);
  const k = mesh(kvadr(0.04, 0.5, 0.05), mat.vrut); k.position.set(0.36, 0, 0.08); g.add(k);
  const s = mesh(new THREE.PlaneGeometry(0.16, 1.7), mat.sklo, false); s.position.set(-0.3, 0.05, 0.065); g.add(s);
  return g;
}

// intervaly stěny, které nejsou přilepené k jinému modulu
function odecti(intervaly, a, b) {
  const out = [];
  for (const [x, y] of intervaly) {
    if (b <= x || a >= y) { out.push([x, y]); continue; }
    if (a > x) out.push([x, a]);
    if (b < y) out.push([b, y]);
  }
  return out;
}

// ---------------------------------------------------------------- dům
// vrací { skupina, moduly: [{ skupina, telo, sukne, rect }], terasa, pergola, strechy, vruty, stred, rozmer }
export function postavDum(kod, styl = 'modern', mat = materialy()) {
  const rs = TVARY[kod];
  const minX = Math.min(...rs.map(r => r[0])), maxX = Math.max(...rs.map(r => r[0] + r[2]));
  const minZ = Math.min(...rs.map(r => r[1])), maxZ = Math.max(...rs.map(r => r[1] + r[3]));
  const ter = TERASY[kod];
  const allX = [minX, maxX, ter[0], ter[0] + ter[2]], allZ = [minZ, maxZ, ter[1], ter[1] + ter[3]];
  const cx = (Math.min(...allX) + Math.max(...allX)) / 2, cz = (Math.min(...allZ) + Math.max(...allZ)) / 2;
  const obklad = styl === 'klasik' ? mat.bila : mat[OBKLAD_MODERN[kod]];
  const dum = new THREE.Group();
  const moduly = [];
  let dvereHotove = false;

  rs.forEach((r, idx) => {
    const [x, z, w, d] = r;
    const m = new THREE.Group();
    m.position.set(x + w / 2 - cx, 0, z + d / 2 - cz);
    const telo = new THREE.Group();
    const krabice = mesh(kvadr(w, VYSKA, d), [obklad, obklad, styl === 'klasik' ? mat.bila : mat.strechaRovna, mat.antracit, obklad, obklad]);
    krabice.position.y = PATKA + VYSKA / 2; telo.add(krabice);
    if (styl !== 'klasik') { // atika a lemování rovné střechy
      const a = 0.16, s = 0.05;
      for (const [ww, dd, px, pz] of [[w + s, s, 0, d / 2], [w + s, s, 0, -d / 2], [s, d + s, w / 2, 0], [s, d + s, -w / 2, 0]]) {
        const b = mesh(kvadr(ww, a, dd), mat.antracit); b.position.set(px, PATKA + VYSKA + a / 2 - 0.02, pz); telo.add(b);
      }
    } else {
      const b = mesh(kvadr(w + 0.04, 0.12, d + 0.04), mat.bila); b.position.y = PATKA + VYSKA + 0.06; telo.add(b);
    }
    // okna na stěnách, které nejsou přilepené k jinému modulu
    const steny = [ // [osa, znaménko, délka, poloha stěny v půdorysu, rozsah]
      ['z', 1, w, z + d, [x, x + w]], ['z', -1, w, z, [x, x + w]],
      ['x', 1, d, x + w, [z, z + d]], ['x', -1, d, x, [z, z + d]],
    ];
    for (const [osa, zn, delka, poloha, [a0, a1]] of steny) {
      let vol = [[a0, a1]];
      rs.forEach((o, j) => {
        if (j === idx) return;
        const [ox, oz, ow, od] = o;
        if (osa === 'z' && Math.abs((zn > 0 ? oz : oz + od) - poloha) < 0.01) vol = odecti(vol, ox, ox + ow);
        if (osa === 'x' && Math.abs((zn > 0 ? ox : ox + ow) - poloha) < 0.01) vol = odecti(vol, oz, oz + od);
      });
      // část stěny u terasy
      let kTerase = [];
      const [tx, tz, tw, td] = ter;
      if (osa === 'z' && Math.abs((zn > 0 ? tz : tz + td) - poloha) < 0.6) kTerase = [[Math.max(tx, a0), Math.min(tx + tw, a1)]];
      if (osa === 'x' && Math.abs((zn > 0 ? tx : tx + tw) - poloha) < 0.6) kTerase = [[Math.max(tz, a0), Math.min(tz + td, a1)]];
      kTerase = kTerase.filter(([p, q]) => q - p > 2.2);
      for (const [p, q] of vol) {
        const L = q - p; if (L < 1.4) continue;
        const uTer = kTerase.find(([tp, tq]) => tp < q && tq > p);
        const pozice = [];
        if (uTer) {
          const tp = Math.max(uTer[0], p), tq = Math.min(uTer[1], q), n = Math.max(1, Math.min(3, Math.floor((tq - tp) / 3.2)));
          for (let i = 0; i < n; i++) pozice.push({ s: tp + (tq - tp) * (i + 0.5) / n, typ: 'velke' });
        } else if (L > 6) {
          const n = Math.min(3, Math.floor(L / 3.4));
          for (let i = 0; i < n; i++) pozice.push({ s: p + L * (i + 0.5) / n, typ: 'okno' });
        } else if (L > 3.5) {
          pozice.push({ s: p + L / 2, typ: delka < 5 ? 'uzke' : 'okno' });
        }
        if (!dvereHotove && !uTer && osa === 'z' && zn < 0 && pozice.length) { pozice[0].typ = 'dvere'; dvereHotove = true; }
        for (const { s, typ } of pozice) {
          let o;
          if (typ === 'velke') o = okno(2.4, 2.3, mat, true);
          else if (typ === 'uzke') o = okno(0.7, 1.9, mat, false);
          else if (typ === 'dvere') o = dvere(mat);
          else o = okno(1.5, 1.35, mat, false);
          const y = typ === 'velke' || typ === 'dvere' ? PATKA + 0.18 + (typ === 'dvere' ? 1.075 : 1.15) : typ === 'uzke' ? PATKA + 1.25 : PATKA + 1.55;
          if (osa === 'z') { o.position.set(s - (x + w / 2), y, zn * d / 2); if (zn < 0) o.rotation.y = Math.PI; }
          else { o.position.set(zn * w / 2, y, s - (z + d / 2)); o.rotation.y = zn * Math.PI / 2; }
          telo.add(o);
        }
      }
    }
    m.add(telo);
    // zemní vruty: dvě řady podél delší strany (u modulu 8,5 × 4,5 m jich je 14)
    const vruty = new THREE.Group();
    const dl = Math.max(w, d), kr = Math.min(w, d), n = Math.round(dl / 1.4) + 1;
    for (let i = 0; i < n; i++) for (const strana of [-1, 1]) {
      const v = new THREE.Group();
      const tyc = mesh(new THREE.CylinderGeometry(0.045, 0.045, PATKA, 10), mat.vrut); tyc.position.y = PATKA / 2; v.add(tyc);
      const deska = mesh(kvadr(0.22, 0.02, 0.22), mat.vrut); deska.position.y = PATKA - 0.01; v.add(deska);
      const a = -dl / 2 + 0.3 + (dl - 0.6) * i / (n - 1), b = strana * (kr / 2 - 0.3);
      if (w >= d) v.position.set(a, 0, b); else v.position.set(b, 0, a);
      vruty.add(v);
    }
    m.add(vruty);
    // sokl (zakryje vruty, až dům stojí)
    const sukne = mesh(kvadr(w - 0.12, PATKA, d - 0.12), mat.sokl, false); sukne.position.y = PATKA / 2; sukne.scale.y = 0.001;
    m.add(sukne);
    dum.add(m);
    moduly.push({ skupina: m, telo, sukne, vruty, rect: r });
  });

  // sedlová střecha (Klasik): přes obdélník u 1, 1+, 2B a 117, jinak nad každým modulem
  const strechy = new THREE.Group();
  if (styl === 'klasik') {
    const obdelnik = ['1', '1+', '2B', '117'].includes(kod);
    const plochy = obdelnik ? [[minX, minZ, maxX - minX, maxZ - minZ]] : rs;
    for (const [x, z, w, d] of plochy) strechy.add(sedlo(x + w / 2 - cx, z + d / 2 - cz, w, d, mat));
    dum.add(strechy);
  }
  // terasa a u Modernu pergola
  const [tx, tz, tw, td] = ter;
  const terasa = new THREE.Group();
  terasa.position.set(tx + tw / 2 - cx, 0, tz + td / 2 - cz);
  const deska = mesh(kvadr(tw, 0.1, td), mat.paluba); deska.position.y = PATKA - 0.05; terasa.add(deska);
  const pod = mesh(kvadr(tw - 0.1, PATKA - 0.1, td - 0.1), mat.antracit, false); pod.position.y = (PATKA - 0.1) / 2; terasa.add(pod);
  // schody na volnou stranu
  const venku = ter[4];
  for (let i = 0; i < 2; i++) {
    const sd = 0.32, sh = PATKA / 3;
    const sch = mesh(kvadr(Math.min(2.4, tw * 0.5), 0.1, sd), mat.paluba);
    const yy = PATKA - sh * (i + 1);
    if (venku === 'z+') sch.position.set(0, yy, td / 2 + sd * (i + 0.5));
    else if (venku === 'z-') sch.position.set(0, yy, -td / 2 - sd * (i + 0.5));
    else { sch.geometry = kvadr(sd, 0.1, Math.min(2.4, td * 0.6)); sch.position.set(tw / 2 + sd * (i + 0.5), yy, 0); }
    terasa.add(sch);
  }
  terasa.scale.y = 0.001;
  dum.add(terasa);
  let pergola = null;
  if (styl !== 'klasik') {
    pergola = new THREE.Group(); pergola.position.copy(terasa.position);
    const vy = PATKA + 2.75, s = 0.12;
    for (const [px, pz] of [[-tw / 2 + 0.2, -td / 2 + 0.2], [tw / 2 - 0.2, -td / 2 + 0.2], [-tw / 2 + 0.2, td / 2 - 0.2], [tw / 2 - 0.2, td / 2 - 0.2]]) {
      const sl = mesh(kvadr(s, vy, s), mat.antracit); sl.position.set(px, vy / 2, pz); pergola.add(sl);
    }
    for (const [ww, dd, px, pz] of [[tw, s, 0, td / 2 - 0.2], [tw, s, 0, -td / 2 + 0.2], [s, td, tw / 2 - 0.2, 0], [s, td, -tw / 2 + 0.2, 0]]) {
      const b = mesh(kvadr(ww, 0.2, dd), mat.antracit); b.position.set(px, vy, pz); pergola.add(b);
    }
    const lamel = Math.floor(tw / 0.32);
    for (let i = 1; i < lamel; i++) {
      const l = mesh(kvadr(0.05, 0.16, td - 0.4), mat.antracit); l.position.set(-tw / 2 + 0.2 + (tw - 0.4) * i / lamel, vy, 0); pergola.add(l);
    }
    pergola.scale.y = 0.001;
    dum.add(pergola);
  }
  const rozmer = new THREE.Vector3(Math.max(...allX) - Math.min(...allX), PATKA + VYSKA + (styl === 'klasik' ? 2.6 : 0.2), Math.max(...allZ) - Math.min(...allZ));
  return { skupina: dum, moduly, terasa, pergola, strechy, rozmer, stred: new THREE.Vector3(cx, 0, cz) };
}

function sedlo(x, z, w, d, mat) {
  const g = new THREE.Group();
  const delsi = w >= d, L = delsi ? w : d, S = delsi ? d : w;
  const sklon = 33 * Math.PI / 180, prek = 0.38, preks = 0.3;
  const vyska = (S / 2) * Math.tan(sklon), sikma = (S / 2 + prek) / Math.cos(sklon);
  const y0 = PATKA + VYSKA + 0.12;
  // štíty
  const tvar = new THREE.Shape(); tvar.moveTo(-S / 2, 0); tvar.lineTo(S / 2, 0); tvar.lineTo(0, vyska); tvar.closePath();
  const stit = new THREE.ShapeGeometry(tvar);
  for (const zn of [-1, 1]) {
    const m = mesh(stit, mat.bila);
    m.position.set(0, y0, zn * L / 2); if (zn < 0) m.rotation.y = Math.PI;
    g.add(m);
  }
  for (const zn of [-1, 1]) {
    const p = mesh(kvadr(sikma, 0.07, L + 2 * preks), mat.plech);
    p.position.set(zn * (S / 4 + prek / 2), y0 + vyska / 2 - prek * Math.tan(sklon) / 2 + 0.05, 0);
    p.rotation.z = -zn * sklon;
    g.add(p);
    const okap = mesh(kvadr(0.12, 0.12, L + 2 * preks), mat.antracit);
    okap.position.set(zn * (S / 2 + prek), y0 - prek * Math.tan(sklon) - 0.02, 0); g.add(okap);
  }
  const hreben = mesh(kvadr(0.16, 0.06, L + 2 * preks), mat.antracit); hreben.position.set(0, y0 + vyska + 0.05, 0); g.add(hreben);
  g.position.set(x, 0, z);
  if (delsi) g.rotation.y = Math.PI / 2;
  return g;
}

// ---------------------------------------------------------------- jeřáb a tahač s modulem (jen úvodní scéna)
export function postavJerab(mat = materialy()) {
  const j = new THREE.Group();
  const podvozek = mesh(kvadr(9, 1.1, 2.6), mat.jerabTmavy); podvozek.position.y = 1.15; j.add(podvozek);
  const nastavba = mesh(kvadr(8.4, 0.5, 2.5), mat.jerab); nastavba.position.y = 1.95; j.add(nastavba);
  const kabina = mesh(kvadr(1.9, 1.6, 2.5), mat.kabina); kabina.position.set(4.6, 1.9, 0); j.add(kabina);
  const okno = mesh(new THREE.PlaneGeometry(1.4, 0.8), mat.sklo, false); okno.position.set(5.56, 2.2, 0); okno.rotation.y = Math.PI / 2; j.add(okno);
  for (const x of [-3.2, -1.6, 1.4, 3.1]) for (const s of [-1, 1]) {
    const k = mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.45, 20), mat.jerabTmavy); k.rotation.x = Math.PI / 2; k.position.set(x, 0.55, s * 1.2); j.add(k);
  }
  for (const x of [-3.8, 3.4]) for (const s of [-1, 1]) {
    const o = mesh(kvadr(0.3, 0.25, 2.2), mat.jerab); o.position.set(x, 0.9, s * 2.3); j.add(o);
    const p = mesh(kvadr(0.6, 0.06, 0.6), mat.jerabTmavy); p.position.set(x, 0.03, s * 3.3); j.add(p);
    const n = mesh(kvadr(0.18, 0.9, 0.18), mat.jerabTmavy); n.position.set(x, 0.45, s * 3.3); j.add(n);
  }
  // otočná věž a teleskopický výložník
  const vez = new THREE.Group(); vez.position.set(-2.2, 2.2, 0); j.add(vez);
  const tocna = mesh(kvadr(3, 1.2, 2.4), mat.jerab); tocna.position.y = 0.6; vez.add(tocna);
  const kab2 = mesh(kvadr(1.3, 1.3, 0.9), mat.kabina); kab2.position.set(0.6, 1.0, 1.45); vez.add(kab2);
  const vyloznik = new THREE.Group(); vyloznik.position.set(-0.6, 1.3, 0); vez.add(vyloznik);
  const delky = [9, 8.5, 8], prurezy = [0.9, 0.72, 0.56];
  let x0 = 0;
  delky.forEach((dl, i) => {
    const c = mesh(kvadr(dl, prurezy[i], prurezy[i] * 0.85), mat.jerab); c.position.x = x0 + dl / 2; vyloznik.add(c);
    x0 += dl * 0.82;
  });
  const spicka = new THREE.Object3D(); spicka.position.x = x0 + delky[2] * 0.18; vyloznik.add(spicka);
  const kladka = mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.3, 16), mat.jerabTmavy); kladka.rotation.x = Math.PI / 2; kladka.position.copy(spicka.position); vyloznik.add(kladka);
  const valec = mesh(new THREE.CylinderGeometry(0.22, 0.22, 4.5, 14), mat.vrut); valec.position.set(2.5, -0.3, 0); valec.rotation.z = -1.0; vyloznik.add(valec);
  return { skupina: j, vez, vyloznik, spicka, delka: spicka.position.x };
}
export function postavTahac(mat = materialy()) {
  const t = new THREE.Group();
  const navs = mesh(kvadr(14, 0.35, 2.6), mat.jerabTmavy); navs.position.y = 0.95; t.add(navs);
  for (const x of [-5.6, -4.4, -3.2]) for (const s of [-1, 1]) {
    const k = mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.4, 18), mat.jerabTmavy); k.rotation.x = Math.PI / 2; k.position.set(x, 0.45, s * 1.15); t.add(k);
  }
  const tah = new THREE.Group(); tah.position.x = 8.6; t.add(tah);
  const kab = mesh(kvadr(2.3, 2.6, 2.5), mat.kabina); kab.position.set(0.4, 2.3, 0); tah.add(kab);
  const sk = mesh(new THREE.PlaneGeometry(1.9, 1.0), mat.sklo, false); sk.position.set(1.56, 2.9, 0); sk.rotation.y = Math.PI / 2; tah.add(sk);
  const ram = mesh(kvadr(4.2, 0.6, 2.4), mat.jerabTmavy); ram.position.set(-0.6, 0.85, 0); tah.add(ram);
  for (const x of [0.8, -1.6]) for (const s of [-1, 1]) {
    const k = mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.4, 18), mat.jerabTmavy); k.rotation.x = Math.PI / 2; k.position.set(x, 0.5, s * 1.15); tah.add(k);
  }
  return t;
}

// ---------------------------------------------------------------- okolí: tráva, živý plot, stromy, obloha
export function postavOkoli(scena, { plot = true, cesta = false, polomer = 15 } = {}, mat = materialy()) {
  // louka: barva z vrcholů (posekaný trávník kolem domu, dál louka), detail z textury
  const zg = new THREE.PlaneGeometry(700, 700, 140, 140); zg.rotateX(-Math.PI / 2);
  const pos = zg.attributes.position, uv = zg.attributes.uv, barvy = [];
  const tr = new THREE.Color(0x7d9d55), lo = new THREE.Color(0x9aa76a), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), r = Math.hypot(x, z);
    const t = THREE.MathUtils.smoothstep(r, polomer * 0.9, polomer * 1.6);
    const n = Math.sin(x * 0.13) * Math.cos(z * 0.11) * 0.5 + Math.sin(x * 0.041 + z * 0.037) * 0.5;
    c.copy(tr).lerp(lo, t); c.offsetHSL(0, 0, n * 0.035);
    barvy.push(c.r, c.g, c.b);
    uv.setXY(i, x, z);
  }
  zg.setAttribute('color', new THREE.Float32BufferAttribute(barvy, 3));
  const zem = new THREE.Mesh(zg, mat.trava); zem.receiveShadow = true; scena.add(zem);
  if (plot) {
    const r = polomer;
    for (const [w, d, x, z] of [[2 * r, 1.1, 0, -r], [1.1, r * 1.2, r, -r * 0.4]]) {
      const h = mesh(kvadr(w, 1.7, d), mat.plot); h.position.set(x, 0.85, z); scena.add(h);
    }
  }
  if (cesta) {
    const c2 = mesh(kvadr(300, 0.03, 7), mat.asfalt, false); c2.position.set(0, 0.0, -17.5); c2.receiveShadow = true; scena.add(c2);
  }
  // les v dálce jako pás kolem dokola
  const les = new THREE.Mesh(new THREE.CylinderGeometry(105, 105, 22, 64, 1, true), mat.les);
  les.position.y = 8; les.material.side = THREE.BackSide; scena.add(les);
}

// měkký stín pod domem (ať dům nepluje)
export function stinPod(rozmer) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 10, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const m = materialy().stin.clone(); m.alphaMap = new THREE.CanvasTexture(c); m.opacity = 0.28;
  const p = new THREE.Mesh(new THREE.PlaneGeometry(rozmer.x + 2.5, rozmer.z + 2.5), m);
  p.rotation.x = -Math.PI / 2; p.position.y = 0.02; p.renderOrder = 1;
  return p;
}

const OBLOHA_VS = `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
const OBLOHA_FS = `uniform vec3 nahore; uniform vec3 obzor; uniform vec3 slunce; uniform vec3 barvaSlunce; uniform float zare;
varying vec3 vP; void main(){ float y = max(vP.y, 0.0); vec3 c = mix(obzor, nahore, smoothstep(0.0, 0.22, y));
float s = max(dot(normalize(vP), normalize(slunce)), 0.0); c += barvaSlunce * (pow(s, 12.0) * 0.35 + pow(s, 600.0) * zare);
gl_FragColor = vec4(c, 1.0); }`;
export const DEN = { nahore: 0x6f9fd2, obzor: 0xe4ecf1, slunce: [0.62, 0.5, 0.6], barvaSlunce: 0xfff0d8, sila: 3.1, hemi: 0.7, nebeHemi: 0xbcd4ea, zemHemi: 0x5a6b45, zare: 0.6 };
export const SOUMRAK = { nahore: 0x2a4470, obzor: 0xe0ad8a, slunce: [0.95, 0.06, 0.3], barvaSlunce: 0xffa66a, sila: 0.9, hemi: 1.05, nebeHemi: 0x8098c8, zemHemi: 0x3c4a34, zare: 0.7 };

export function vytvorScenu(canvas, { mobil = false, cesta = false, plot = true, polomer = 15 } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!window.__snimek });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobil ? 1.5 : 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scena = new THREE.Scene();
  const nebe = new THREE.ShaderMaterial({ vertexShader: OBLOHA_VS, fragmentShader: OBLOHA_FS, side: THREE.BackSide, depthWrite: false,
    uniforms: { nahore: { value: new THREE.Color() }, obzor: { value: new THREE.Color() }, slunce: { value: new THREE.Vector3() }, barvaSlunce: { value: new THREE.Color() }, zare: { value: 0.6 } } });
  const koule = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), nebe); scena.add(koule);
  scena.fog = new THREE.Fog(0xe4ecf1, 55, 230);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 0.7); scena.add(hemi);
  const slunce = new THREE.DirectionalLight(0xffffff, 2.5);
  slunce.castShadow = true; slunce.shadow.mapSize.set(mobil ? 1024 : 2048, mobil ? 1024 : 2048);
  Object.assign(slunce.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 120 });
  slunce.shadow.bias = -0.0004; slunce.shadow.normalBias = 0.03; slunce.shadow.radius = 4;
  scena.add(slunce); scena.add(slunce.target);
  // každá scéna má vlastní sklo a les, aby soumrak v úvodu nerozsvítil okna ve výběru domu
  const zaklad = materialy();
  const mat = { ...zaklad, sklo: zaklad.sklo.clone(), les: zaklad.les.clone() };
  postavOkoli(scena, { cesta, plot, polomer }, mat);
  const kamera = new THREE.PerspectiveCamera(30, 1, 0.5, 900);
  // odrazy v oknech: obloha a zem jako prostředí
  const pmrem = new THREE.PMREMGenerator(renderer);
  const prostredi = {};
  function okoliPro(stav) {
    const s = new THREE.Scene();
    const m = nebe.clone(); nastavNebe(m, stav);
    s.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), m));
    const z = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ color: stav === DEN ? 0x4d6a36 : 0x1d2318 }));
    z.rotation.x = -Math.PI / 2; z.position.y = -0.5; s.add(z);
    return pmrem.fromScene(s, 0.02).texture;
  }
  function nastavNebe(m, st) {
    m.uniforms.nahore.value.set(st.nahore); m.uniforms.obzor.value.set(st.obzor);
    m.uniforms.slunce.value.set(...st.slunce).normalize(); m.uniforms.barvaSlunce.value.set(st.barvaSlunce); m.uniforms.zare.value = st.zare;
  }
  prostredi.den = okoliPro(DEN); prostredi.soumrak = okoliPro(SOUMRAK);
  const c1 = new THREE.Color(), c2 = new THREE.Color();
  const mix = (a, b, t) => c1.set(a).lerp(c2.set(b), t).clone();
  let posledniT = -1;
  // t = 0 den, 1 soumrak
  function nastavSoumrak(t) {
    if (t === posledniT) return; posledniT = t;
    const u = nebe.uniforms;
    u.nahore.value.copy(mix(DEN.nahore, SOUMRAK.nahore, t)); u.obzor.value.copy(mix(DEN.obzor, SOUMRAK.obzor, t));
    const sd = new THREE.Vector3(...DEN.slunce).normalize().lerp(new THREE.Vector3(...SOUMRAK.slunce).normalize(), t).normalize();
    u.slunce.value.copy(sd); u.barvaSlunce.value.copy(mix(DEN.barvaSlunce, SOUMRAK.barvaSlunce, t)); u.zare.value = DEN.zare + (SOUMRAK.zare - DEN.zare) * t;
    scena.fog.color.copy(mix(DEN.obzor, 0x7d7f8c, t));
    renderer.toneMappingExposure = 1 + 0.25 * t;
    slunce.position.copy(sd).multiplyScalar(60); slunce.color.copy(mix(DEN.barvaSlunce, SOUMRAK.barvaSlunce, t));
    slunce.intensity = DEN.sila + (SOUMRAK.sila - DEN.sila) * t;
    hemi.color.copy(mix(DEN.nebeHemi, SOUMRAK.nebeHemi, t)); hemi.groundColor.copy(mix(DEN.zemHemi, SOUMRAK.zemHemi, t));
    hemi.intensity = DEN.hemi + (SOUMRAK.hemi - DEN.hemi) * t;
    scena.environment = t > 0.55 ? prostredi.soumrak : prostredi.den;
    scena.environmentIntensity = 0.55 - 0.3 * t;
    const m = mat;
    if (m.sklo.envMap !== scena.environment) { m.sklo.envMap = scena.environment; m.sklo.needsUpdate = true; }
    m.sklo.envMapIntensity = 1.5 - 0.9 * t;
    m.sklo.emissiveIntensity = Math.max(0, (t - 0.45) / 0.55) * 1.25;
    m.les.color.copy(mix(0xffffff, 0x55607a, t));
  }
  nastavSoumrak(0);
  function velikost() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false); kamera.aspect = w / h; kamera.updateProjectionMatrix();
  }
  velikost();
  return { renderer, scena, kamera, slunce, mat, nastavSoumrak, velikost, render: () => renderer.render(scena, kamera) };
}

// kamera tak, aby se dům vešel (azimut a výška ve stupních)
export function zamer(kamera, rozmer, { azimut = -38, vyska = 17, okraj = 1.15, cil = new THREE.Vector3(), posun = 0, aspektMin = 0 } = {}) {
  const r = Math.hypot(rozmer.x, rozmer.z) / 2 + 0.5;
  const fov = kamera.fov * Math.PI / 180, fovH = 2 * Math.atan(Math.tan(fov / 2) * Math.max(kamera.aspect, aspektMin));
  const d = Math.max(r / Math.tan(Math.min(fov, fovH) / 2), (rozmer.y + 1) / Math.tan(fov / 2)) * okraj;
  const a = azimut * Math.PI / 180, e = vyska * Math.PI / 180;
  const c = cil.clone(); c.y += rozmer.y * 0.38 + posun;
  kamera.position.set(c.x + Math.sin(a) * Math.cos(e) * d, c.y + Math.sin(e) * d, c.z + Math.cos(a) * Math.cos(e) * d);
  kamera.lookAt(c);
  return { d, c };
}
