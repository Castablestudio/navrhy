/* Kalamurva: menu na telefonu a lišta s hlavní akcí. Bez knihoven. */

// menu na telefonu a tabletu: tlačítko otevře celou obrazovku s odkazy, klik na odkaz nebo Esc ji zavře
const lista = document.querySelector('.lista');
const tl = document.querySelector('.menu__tl');
if (lista && tl) {
  const zavri = () => { lista.classList.remove('je-otevrena'); document.body.classList.remove('menu-otevrene'); tl.setAttribute('aria-expanded', 'false'); };
  tl.addEventListener('click', () => {
    const otevreno = lista.classList.toggle('je-otevrena');
    document.body.classList.toggle('menu-otevrene', otevreno);
    tl.setAttribute('aria-expanded', String(otevreno));
    if (otevreno) lista.querySelector('.menu__list a')?.focus();
  });
  lista.querySelectorAll('.menu__list a').forEach(a => a.addEventListener('click', zavri));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && lista.classList.contains('je-otevrena')) { zavri(); tl.focus(); } });
  matchMedia('(min-width: 1024px)').addEventListener('change', e => { if (e.matches) zavri(); });
}

// lišta je nad fotkou úvodu průhledná (CSS .js .lista:not(.je-pod)); jakmile fotka odjede pod lištu, dostane podklad
// (podklad dostane, už když pod ni zajede nadpis úvodu, ať se písmo lišty nepřekrývá s textem a tlačítkem na fotce)
const scena = document.querySelector('.uvod__scena');
const nadpis = document.querySelector('.uvod__nad h1');
if (lista) {
  let ceka = false;
  const nastav = () => { ceka = false; const h = lista.offsetHeight; lista.classList.toggle('je-pod', !scena || scena.getBoundingClientRect().bottom <= h + 1 || (nadpis && nadpis.getBoundingClientRect().top < h + 8)); };
  nastav();
  addEventListener('scroll', () => { if (!ceka) { ceka = true; requestAnimationFrame(nastav); } }, { passive: true });
  addEventListener('resize', nastav);
}

// spodní lišta (telefon): ukáže se, až tlačítko úvodu zajede pod horní lištu (pak už není vidět), a schová se, když je
// na obrazovce rezervace nebo závěr (tam je stejná akce), ať se jedna akce neukazuje dvakrát
const spodni = document.querySelector('.spodni-lista');
const uvodTl = document.querySelector('.uvod .tlac');
if (spodni && uvodTl && 'IntersectionObserver' in window) {
  const viditelne = new Map();
  const cile = [document.getElementById('rezervacija'), document.querySelector('.zaver')].filter(Boolean);
  const vyska = () => (lista ? lista.offsetHeight : 0);
  const prepocti = () => {
    const uvodNahore = uvodTl.getBoundingClientRect().bottom <= vyska();
    const jinde = cile.some(c => viditelne.get(c));
    const ukaz = uvodNahore && !jinde;
    spodni.classList.toggle('je-videt', ukaz);
    spodni.inert = !ukaz;
  };
  const io = new IntersectionObserver(zaznamy => { zaznamy.forEach(z => viditelne.set(z.target, z.isIntersecting)); prepocti(); });
  cile.forEach(c => io.observe(c));
  let ceka2 = false;
  addEventListener('scroll', () => { if (!ceka2) { ceka2 = true; requestAnimationFrame(() => { ceka2 = false; prepocti(); }); } }, { passive: true });
  spodni.inert = true;
}
