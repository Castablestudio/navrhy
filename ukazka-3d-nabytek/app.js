// Ukázka 3D konfigurátoru stolu pro e-shopy s nábytkem (Castable, 14. 12. 2026).
// Stůl se skládá přímo z rozměrů (žádný model se nestahuje): deska se zaoblenými rohy, kónické nohy s luby,
// nebo ocelová podnož. Dřevo se mapuje v metrech, takže se při změně délky nenatahuje.
import * as THREE from 'three'
import { OrbitControls } from './vendor/controls/OrbitControls.js'
import { RoomEnvironment } from './vendor/environments/RoomEnvironment.js'

const DREVA = { dub: 'Dub', beleny: 'Bělený dub', moreny: 'Mořený dub', jasan: 'Jasan', orech: 'Ořech' }
const KOEF = { dub: 1, beleny: 1.06, moreny: 1.06, jasan: 0.94, orech: 1.38 }
const stav = { delka: 180, sirka: 90, drevo: 'dub', podnoz: 'drevo' }
const VYSKA = 0.76, TL = 0.03, R = 0.06

const platno = document.getElementById('platno')
const renderer = new THREE.WebGLRenderer({ canvas: platno, antialias: true, alpha: true })
renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = 1.05
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap
const scene = new THREE.Scene()
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture
scene.environmentIntensity = 0.55
const kamera = new THREE.PerspectiveCamera(32, 1, 0.1, 50)
kamera.position.set(-2.6, 1.9, 3.6)
const ovl = new OrbitControls(kamera, platno)
ovl.target.set(0, 0.42, 0); ovl.enableDamping = true; ovl.enablePan = false
ovl.minDistance = 2.2; ovl.maxDistance = 8.5; ovl.maxPolarAngle = Math.PI * 0.48
ovl.autoRotate = true; ovl.autoRotateSpeed = 0.8
ovl.addEventListener('start', () => { ovl.autoRotate = false })

const slunce = new THREE.DirectionalLight(0xfff4e8, 2.4)
slunce.position.set(-2.5, 4, 2); slunce.castShadow = true
slunce.shadow.mapSize.set(2048, 2048); slunce.shadow.radius = 6; slunce.shadow.bias = -0.0005
Object.assign(slunce.shadow.camera, { left: -2.5, right: 2.5, top: 2.5, bottom: -2.5, near: 0.5, far: 10 })
scene.add(slunce)
const podlaha = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.ShadowMaterial({ opacity: 0.22 }))
podlaha.rotation.x = -Math.PI / 2; podlaha.receiveShadow = true; scene.add(podlaha)

// dřevo: jedna textura na druh, deska kresbou po délce, nohy svisle
const nacti = new THREE.TextureLoader()
const textury = {}
function textura(druh, svisle) {
  const k = druh + (svisle ? '-s' : '')
  if (textury[k]) return textury[k]
  const t = nacti.load(`drevo/${druh}.jpg`)
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.anisotropy = renderer.capabilities.getMaxAnisotropy()
  if (svisle) { t.rotation = Math.PI / 2 }
  return (textury[k] = t)
}
const matDeska = new THREE.MeshStandardMaterial({ roughness: 0.62, metalness: 0 })
const matNohy = new THREE.MeshStandardMaterial({ roughness: 0.62, metalness: 0 })
const matOcel = new THREE.MeshStandardMaterial({ color: 0x1c1c1e, roughness: 0.55, metalness: 0.35 })
function nastavDrevo() {
  matDeska.map = textura(stav.drevo, false); matDeska.map.repeat.set(1 / 2.8, 1); matDeska.needsUpdate = true
  matNohy.map = textura(stav.drevo, true); matNohy.map.repeat.set(1 / 2.8, 1 / 1.0); matNohy.needsUpdate = true
}

const stul = new THREE.Group(); scene.add(stul)
function stin(m) { m.castShadow = true; m.receiveShadow = true; return m }
function deska(L, W) {
  const s = new THREE.Shape(), x = L / 2, y = W / 2
  s.moveTo(-x + R, -y); s.lineTo(x - R, -y); s.quadraticCurveTo(x, -y, x, -y + R); s.lineTo(x, y - R)
  s.quadraticCurveTo(x, y, x - R, y); s.lineTo(-x + R, y); s.quadraticCurveTo(-x, y, -x, y - R); s.lineTo(-x, -y + R)
  s.quadraticCurveTo(-x, -y, -x + R, -y)
  const g = new THREE.ExtrudeGeometry(s, { depth: TL - 0.006, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 3, curveSegments: 14 })
  g.rotateX(-Math.PI / 2); g.translate(0, VYSKA - TL + 0.003, 0)
  // UV v metrech podle polohy (x po délce, z po šířce), aby se kresba nenatahovala
  const p = g.attributes.position, uv = g.attributes.uv
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) + 1.4, p.getZ(i) + 0.5)
  return stin(new THREE.Mesh(g, matDeska))
}
function kvadr(sx, sy, sz, x, y, z, mat) {
  const g = new THREE.BoxGeometry(sx, sy, sz); const m = stin(new THREE.Mesh(g, mat)); m.position.set(x, y, z); return m
}
function noha(x, z, sx, sz) {   // kónická noha, pata mírně vysunutá ven
  const h = VYSKA - TL, g = new THREE.CylinderGeometry(0.026, 0.017, h, 4, 1)
  g.rotateY(Math.PI / 4); g.translate(0, h / 2, 0)
  const m = stin(new THREE.Mesh(g, matNohy))
  m.position.set(x, 0, z); m.rotation.z = -sx * 0.07; m.rotation.x = sz * 0.03
  return m
}
function postav(L, W) {
  stul.traverse(o => o.geometry && o.geometry.dispose()); stul.clear()
  stul.add(deska(L, W))
  const zl = VYSKA - TL, lx = L / 2 - 0.12, lz = W / 2 - 0.08
  if (stav.podnoz === 'drevo') {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const n = noha(sx * lx, sz * lz, sx, sz); n.position.x += sx * 0.02; n.position.z += sz * 0.005; stul.add(n)
    }
    stul.add(kvadr(2 * lx, 0.07, 0.022, 0, zl - 0.035, lz, matDeska), kvadr(2 * lx, 0.07, 0.022, 0, zl - 0.035, -lz, matDeska))
    stul.add(kvadr(0.022, 0.07, 2 * lz, lx, zl - 0.035, 0, matNohy), kvadr(0.022, 0.07, 2 * lz, -lx, zl - 0.035, 0, matNohy))
  } else {   // ocelová podnož: na každém konci obdélníkový rám z ploché oceli 60 × 20 mm, mezi nimi příčka
    const ox = L / 2 - 0.16, oz = W / 2 - 0.06
    for (const s of [-1, 1]) {
      stul.add(kvadr(0.06, zl, 0.02, s * ox, zl / 2, oz, matOcel), kvadr(0.06, zl, 0.02, s * ox, zl / 2, -oz, matOcel))
      stul.add(kvadr(0.06, 0.02, 2 * oz + 0.02, s * ox, zl - 0.01, 0, matOcel), kvadr(0.06, 0.02, 2 * oz + 0.02, s * ox, 0.01, 0, matOcel))
    }
    stul.add(kvadr(2 * ox, 0.04, 0.02, 0, zl - 0.03, 0, matOcel))
  }
}

// plynulý přechod rozměrů
let L = stav.delka / 100, W = stav.sirka / 100
function cena() {
  const c = (17900 + (stav.delka - 140) * 170 + (stav.sirka - 80) * 140) * KOEF[stav.drevo] * (stav.podnoz === 'ocel' ? 1.08 : 1)
  return Math.round(c / 100) * 100 - 100
}
function popisky() {
  document.getElementById('rozmer').textContent = `${stav.delka} × ${stav.sirka} × 76 cm`
  document.getElementById('cena').textContent = cena().toLocaleString('cs-CZ').replace(/\s/g, ' ') + ' Kč'
  document.getElementById('drevo-nazev').textContent = DREVA[stav.drevo]
}
document.querySelectorAll('.volby').forEach(sk => sk.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return
  sk.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'))
  const k = sk.dataset.volba; stav[k] = isNaN(+b.dataset.v) ? b.dataset.v : +b.dataset.v
  if (k === 'drevo') nastavDrevo()
  if (k === 'podnoz') postav(L, W)
  popisky()
}))
document.getElementById('kosik').addEventListener('click', () => {
  document.getElementById('hlaska').textContent = `Toto je ukázka. Na vašem e-shopu by do košíku šel stůl ${stav.delka} × ${stav.sirka} cm, ${DREVA[stav.drevo].toLowerCase()}.`
})

function velikost() {
  const r = platno.getBoundingClientRect()
  renderer.setSize(r.width, r.height, false); kamera.aspect = r.width / r.height
  kamera.position.setLength(kamera.aspect < 0.9 ? 6.2 : 5.5); kamera.updateProjectionMatrix()
}
new ResizeObserver(velikost).observe(platno)
nastavDrevo(); postav(L, W); popisky(); velikost()
function snimek(dt) {
  const cL = stav.delka / 100, cW = stav.sirka / 100
  if (Math.abs(cL - L) > 0.0005 || Math.abs(cW - W) > 0.0005) {
    L += (cL - L) * 0.14; W += (cW - W) * 0.14
    if (Math.abs(cL - L) < 0.0005) L = cL
    if (Math.abs(cW - W) < 0.0005) W = cW
    postav(L, W)
  }
  ovl.update(typeof dt === "number" && dt < 1 ? dt : null); renderer.render(scene, kamera)
}
// ?video: snímky po jednom (natáčení videa do mailu), jinak běží sama
if (location.search.includes('video')) { ovl.autoRotateSpeed = 0.4; window.__snimek = () => snimek(1 / 24) }
else renderer.setAnimationLoop(snimek)
window.__stav = stav
