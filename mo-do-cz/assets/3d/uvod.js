// Úvodní scéna: dům 2L se postaví při posouvání. Jeřáb usadí první modul na zemní vruty, přiveze druhý z tahače,
// pak přibude sokl, terasa a pergola, setmí se a rozsvítí okna. Postup podle jejich blogu „Jak k vám putuje
// modulární dům MO-DO“ a stránky Popis domu (vruty, transport, usazení jeřábem během dne).
import * as THREE from './three.module.min.js';
import { postavDum, vytvorScenu, zamer, postavJerab, postavTahac, stinPod, materialy, PATKA, VYSKA } from './dum3d.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const usek = (p, a, b) => clamp((p - a) / (b - a));
const hladce = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;
// hranice kroků textu (0 úvod, 1 vruty a první modul, 2 tahač, 3 druhý modul, 4 terasa, 5 hotovo)
export const KROKY = [0, 0.07, 0.33, 0.5, 0.8, 0.9];

export function spustUvod(sekce, { snimek = null } = {}) {
  const canvas = sekce.querySelector('canvas');
  const mobil = matchMedia('(max-width: 767px)').matches;
  let s;
  try { s = vytvorScenu(canvas, { mobil, cesta: true, plot: false, polomer: 16 }); } catch (e) { return null; }
  const { scena, kamera } = s;
  const mat = s.mat;

  // dům: terasa ke kameře
  const d = postavDum('2L', 'modern', mat);
  d.skupina.rotation.y = Math.PI;
  scena.add(d.skupina); scena.add(stinPod(d.rozmer));
  d.skupina.updateMatrixWorld(true);
  for (const m of d.moduly) { m.cil = m.skupina.position.clone(); d.skupina.attach(m.vruty); }
  const [M0, M1] = d.moduly;
  const svetla = [[-1.2, 1.6, 0.6], [2.6, 1.6, 0.6], [-4.6, 1.6, 1.2]].map(([x, y, z]) => {
    const l = new THREE.PointLight(0xffa860, 0, 9, 1.6); l.position.set(x, PATKA + y, z); scena.add(l); return l; });

  // jeřáb vlevo za domem, tahač s druhým modulem na cestě za domem
  const J = postavJerab(mat);
  J.skupina.position.set(14, 0, -4); J.skupina.rotation.y = 0.35;
  scena.add(J.skupina);
  const tahac = postavTahac(mat);
  tahac.position.set(3, 0, -17.5); tahac.rotation.y = 0;
  scena.add(tahac);
  const naNavesu = new THREE.Vector3(1, 1.12, -17.5);   // spodek modulu na návěsu (svět)

  // hák, kladnice, lano a vázací lana
  const hak = new THREE.Group();
  const blok = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.8, 0.35), mat.jerab); blok.castShadow = true; hak.add(blok);
  const hacek = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.05, 8, 16, Math.PI * 1.4), mat.jerabTmavy); hacek.position.y = -0.55; hak.add(hacek);
  scena.add(hak);
  const lanoGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(6 * 5), 3));
  const lana = new THREE.LineSegments(lanoGeo, mat.lano); lana.frustumCulled = false; scena.add(lana);

  const tmp = new THREE.Vector3(), tip = new THREE.Vector3(), piv = new THREE.Vector3(), vezPos = new THREE.Vector3();
  function mirJerab(H) {
    J.vez.getWorldPosition(vezPos);
    const yaw = Math.atan2(-(H.z - vezPos.z), H.x - vezPos.x);
    J.vez.rotation.y = yaw - J.skupina.rotation.y;
    J.skupina.updateMatrixWorld(true);
    J.vyloznik.getWorldPosition(piv);
    const h = Math.hypot(H.x - piv.x, H.z - piv.z);
    J.vyloznik.rotation.z = Math.acos(clamp(h / J.delka, 0.05, 0.995));
    J.skupina.updateMatrixWorld(true);
    J.spicka.getWorldPosition(tip);
  }
  // světová poloha středu modulu z polohy v domě
  const svet = (m, lokal) => d.skupina.localToWorld(tmp.copy(lokal)).clone();
  const vrchModulu = PATKA + VYSKA + 0.16;
  const zaves = 2.6;   // hák nad vrchem modulu

  let pS = -1, pCil = 0, cas = 0;

  function snimekScény(p, t) {
    // --- moduly a hák
    const f = (a, b) => hladce(usek(p, a, b));
    J.skupina.position.x = 14 + 40 * f(0.88, 1);
    const vys0 = lerp(6.2, 0, f(0.07, 0.3));
    const pozice0 = M0.cil.clone(); pozice0.y = vys0;
    M0.skupina.position.copy(pozice0);
    // druhý modul: na návěsu, zvednout, přenést, spustit
    const start1 = d.skupina.worldToLocal(naNavesu.clone()).sub(new THREE.Vector3(0, PATKA, 0));
    const p1 = M1.cil.clone();
    const zdvih = f(0.5, 0.56), presun = f(0.56, 0.66), spust = f(0.66, 0.78);
    const v1 = new THREE.Vector3().lerpVectors(start1, p1, presun);
    v1.y = lerp(start1.y, 0, presun) + lerp(0, 3.6, zdvih) * (1 - spust);
    if (spust >= 1) v1.y = 0;
    M1.skupina.position.copy(v1);
    // kývání zavěšeného modulu
    const kyv = (k) => Math.sin(t * 0.9 + k) * 0.035;
    M0.skupina.rotation.y = p < 0.3 ? kyv(0) * (1 - f(0.2, 0.3)) : 0;
    M1.skupina.rotation.y = p > 0.5 && p < 0.78 ? kyv(1.3) * (1 - f(0.7, 0.78)) : 0;

    // hák: nad zavěšeným modulem, jinak přejezdy
    let H, nesu = null;
    const nad = (m) => { const w = svet(m, m.skupina.position); w.y = m.skupina.position.y + vrchModulu + zaves; return w; };
    if (p < 0.3) { H = nad(M0); nesu = M0; }
    else if (p < 0.36) { H = nad(M0); H.y += 4 * f(0.3, 0.36); }
    else if (p < 0.46) {
      const a = nad(M0); a.y += 4; const b = nad(M1); b.y += 4;
      H = a.lerp(b, f(0.36, 0.46));
    } else if (p < 0.5) { H = nad(M1); H.y += 4 * (1 - f(0.46, 0.5)); }
    else if (p < 0.78) { H = nad(M1); nesu = M1; }
    else { H = nad(M1); H.y += 6 * f(0.78, 0.86); }
    // parkování výložníku po usazení
    if (p > 0.8) { const park = new THREE.Vector3(J.skupina.position.x - 4, H.y, -12); H.lerp(park, f(0.8, 0.88)); }
    mirJerab(H);
    hak.position.copy(H);
    // lano a vázací lana
    const a = lanoGeo.attributes.position;
    a.setXYZ(0, tip.x, tip.y - 0.3, tip.z); a.setXYZ(1, H.x, H.y + 0.4, H.z);
    if (nesu) {
      const w = nesu.rect[2], dd = nesu.rect[3];
      const rohy = [[-w / 2, -dd / 2], [w / 2, -dd / 2], [w / 2, dd / 2], [-w / 2, dd / 2]];
      rohy.forEach(([x, z], i) => {
        const r = nesu.skupina.localToWorld(tmp.set(x * 0.92, vrchModulu, z * 0.92));
        a.setXYZ(2 + i * 2, H.x, H.y - 0.6, H.z); a.setXYZ(3 + i * 2, r.x, r.y, r.z);
      });
    } else for (let i = 2; i < 10; i++) a.setXYZ(i, H.x, H.y, H.z);
    a.needsUpdate = true;

    // tahač odjede
    tahac.position.x = 3 + 46 * hladce(usek(p, 0.8, 0.95));
    J.skupina.visible = p < 0.995; hak.visible = lana.visible = p < 0.995;
    // dokončení: sokl, terasa, pergola
    const dok = (a0, b0) => Math.max(0.001, hladce(usek(p, a0, b0)));
    for (const m of d.moduly) m.sukne.scale.y = dok(0.8, 0.84);
    d.terasa.scale.y = dok(0.82, 0.87); d.terasa.visible = p > 0.82;
    if (d.pergola) { d.pergola.scale.y = dok(0.85, 0.9); d.pergola.visible = p > 0.85; }
    for (const m of d.moduly) m.sukne.visible = p > 0.8;
    // soumrak
    const noc = hladce(usek(p, 0.86, 1)); s.nastavSoumrak(noc);
    for (const l of svetla) l.intensity = Math.max(0, noc - 0.4) * 9;
    // kamera: začne široce i s jeřábem, skončí u domu
    const k = hladce(p);
    const az = lerp(-24, -18, k) + Math.sin(t * 0.05) * 0.4, el = lerp(9, 6, k);
    const okraj = lerp(mobil ? 1.62 : 1.42, mobil ? 1.32 : 0.98, hladce(usek(p, 0.55, 1)));
    const cil = new THREE.Vector3(lerp(4.5, 0.4, k), 0, lerp(-2.5, 0, k));
    zamer(kamera, d.rozmer, { azimut: az, vyska: el, okraj, cil, posun: lerp(0.9, -0.2, k), aspektMin: mobil ? 0.85 : 0 });
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
    if (mobil) kamera.setViewOffset(w, h, 0, -h * 0.3, w, h); else kamera.setViewOffset(w, h, -w * 0.13, 0, w, h);
  }

  // --- stav kroků v textu
  let krok = -1;
  function nastavKrok(p) {
    let k = 0; for (let i = 0; i < KROKY.length; i++) if (p >= KROKY[i]) k = i;
    if (k !== krok) { krok = k; sekce.dataset.krok = k; }
    sekce.style.setProperty('--noc', hladce(usek(p, 0.86, 0.98)).toFixed(3));
    sekce.style.setProperty('--p', p.toFixed(4));
  }

  function prubeh() {
    const r = sekce.getBoundingClientRect();
    return clamp(-r.top / Math.max(1, r.height - innerHeight));
  }
  if (snimek != null) { snimekScény(snimek, 0); nastavKrok(snimek); s.render(); return s; }

  let viditelna = true, beh = false, minule = 0;
  const io = new IntersectionObserver(([e]) => { viditelna = e.isIntersecting; if (viditelna && !beh) { beh = true; requestAnimationFrame(smycka); } });
  io.observe(sekce);
  const klid = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function smycka(ms) {
    if (!viditelna) { beh = false; return; }
    const dtRaw = Math.max(0, (ms - minule) / 1000 || 0), dt = Math.min(0.05, dtRaw); minule = ms;
    cas += klid ? 0 : dt;
    pCil = prubeh();
    pS = pS < 0 ? pCil : pS + (pCil - pS) * (klid ? 1 : 1 - Math.exp(-Math.min(dtRaw, 0.5) * 9));
    if (Math.abs(pCil - pS) < 0.0004) pS = pCil;
    snimekScény(pS, cas); nastavKrok(pS); s.render();
    requestAnimationFrame(smycka);
  }
  addEventListener('resize', () => { s.velikost(); });
  sekce.classList.add('h3d--zive');
  beh = true; requestAnimationFrame(smycka);
  return s;
}
