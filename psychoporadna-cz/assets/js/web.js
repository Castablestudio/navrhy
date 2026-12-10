// psychoporadna.cz: tlačítko pod situací předvyplní téma objednávky; formulář v náhledu nic neodesílá.
(function () {
  var vyber = document.getElementById('f-tema');
  var vybrano = document.querySelector('.vybrano');
  document.querySelectorAll('[data-tema]').forEach(function (a) {
    a.addEventListener('click', function () {
      var tema = a.getAttribute('data-tema');
      if (vyber) {
        var n = function (t) { return t.replace(/\u00a0/g, ' ').trim(); };
        for (var i = 0; i < vyber.options.length; i++) if (n(vyber.options[i].text) === n(tema)) vyber.selectedIndex = i;
      }
      if (vybrano) vybrano.textContent = 'Téma objednávky: ' + tema;
      setTimeout(function () { var p = document.getElementById('f-popis'); if (p) p.focus({ preventScroll: true }); }, 450);
    });
  });
  if (vyber) vyber.addEventListener('change', function () { if (vybrano) vybrano.textContent = vyber.value ? 'Téma objednávky: ' + vyber.value : ''; });
  var form = document.querySelector('.formular');
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault();
    var hlaska = form.querySelector('.hlaska');
    if (!form.checkValidity()) { form.reportValidity(); return; }
    if (hlaska) hlaska.textContent = 'Toto je náhled webu, objednávka se zatím nikam neodeslala. Na hotovém webu přijde panu doktorovi e-mailem.';
  });
})();
