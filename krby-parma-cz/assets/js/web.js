// Krby Parma: výběr termínu návštěvy showroomu. Bez JavaScriptu funguje výběr dne a času (rádia a :has),
// skript jen doplní datum nejbližšího dne a souhrn „Vybráno: …“.
(() => {
  const dny = ['ne', 'po', 'ut', 'st', 'ct', 'pa', 'so'];
  const nazvy = { po: 'pondělí', ut: 'úterý', st: 'středa', ct: 'čtvrtek', pa: 'pátek' };
  const dnes = new Date();
  document.querySelectorAll('.termin').forEach((form) => {
    // nejbližší datum ke každému všednímu dni (od zítřka, ať je čas na potvrzení) a dny seřazené podle data
    const volby = form.querySelector('.volby');
    const poradi = [];
    for (let i = 1; i <= 7; i++) {
      const d = new Date(dnes.getFullYear(), dnes.getMonth(), dnes.getDate() + i);
      const k = dny[d.getDay()];
      const lab = form.querySelector(`label[for="den-${k}"] small`);
      if (lab) { lab.textContent = `${d.getDate()}. ${d.getMonth() + 1}.`; poradi.push(lab.closest('.volba')); }
    }
    const vikend = form.querySelector('#den-vikend')?.closest('.volba');
    poradi.forEach((v) => volby.insertBefore(v, vikend));
    const souhrn = form.querySelector('.souhrn');
    const obnov = () => {
      const den = form.querySelector('input[name="den"]:checked');
      const cas = form.querySelector('input[name="cas"]:checked');
      if (!den) { souhrn.textContent = ''; return; }
      if (den.value === 'vikend') { souhrn.textContent = 'Vybráno: víkend, čas domluvíme telefonem.'; return; }
      const datum = form.querySelector(`label[for="${den.id}"] small`)?.textContent || '';
      souhrn.textContent = `Vybráno: ${nazvy[den.value]} ${datum}${cas ? ', ' + cas.value : ', vyberte čas'}`;
      if (den.value === 'pa' && cas && cas.value === '17:00') { cas.checked = false; obnov(); }
    };
    form.addEventListener('change', obnov);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const zprava = form.querySelector('.drobne');
      if (zprava) zprava.textContent = 'Toto je návrh webu, žádost se zatím nikam neodešle.';
    });
    obnov();
  });
  document.querySelectorAll('form.poptavka').forEach((f) => f.addEventListener('submit', (e) => {
    e.preventDefault();
    const z = f.querySelector('.drobne'); if (z) z.textContent = 'Toto je návrh webu, poptávka se zatím nikam neodešle.';
  }));
})();
