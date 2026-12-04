// Poptávka v ukázce: zkontroluje pole a řekne, že se nic neodeslalo.
(() => {
  const f = document.querySelector('.formular');
  if (!f) return;
  const stav = f.querySelector('.formular__stav');
  const chyby = { jmeno: 'Doplňte jméno.', kontakt: 'Doplňte telefon nebo e-mail.' };
  const oznac = (pole, text) => {
    const obal = pole.closest('.pole');
    let p = obal.querySelector('.pole__chyba');
    if (!text) { if (p) p.remove(); obal.removeAttribute('data-chyba'); pole.removeAttribute('aria-invalid'); return; }
    if (!p) { p = document.createElement('p'); p.className = 'pole__chyba'; p.id = pole.id + '-chyba'; obal.append(p); }
    p.textContent = text; obal.setAttribute('data-chyba', ''); pole.setAttribute('aria-invalid', 'true'); pole.setAttribute('aria-describedby', p.id);
  };
  f.addEventListener('input', (e) => { if (e.target.value.trim()) oznac(e.target, ''); });
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    let prvni = null;
    for (const [jmeno, text] of Object.entries(chyby)) {
      const pole = f.elements[jmeno];
      const spatne = !pole.value.trim();
      oznac(pole, spatne ? text : '');
      if (spatne && !prvni) prvni = pole;
    }
    if (prvni) { stav.textContent = ''; prvni.focus(); return; }
    stav.textContent = 'Tento web je ukázka. Poptávka se nikam neodeslala.';
    f.querySelector('.formular__pozn').hidden = true;
  });
})();
