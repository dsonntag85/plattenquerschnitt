/*
 * Browser-Anbindung des Plattenbemessers: State, Rendering und JSON-Import/Export.
 * Abhängigkeiten: assets/m-chi.js, assets/m-chi-diagram.js, assets/calc.js, assets/render.js.
 */
'use strict';

var state = {
  name: '',
  global: Object.assign({}, Calc.GLOBAL_DEFAULT),
  positionen: Calc.defaultPositionen()
};

// --- Navigation ---
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(function (s) { s.classList.remove('active'); });
  document.getElementById('screen-' + id).classList.add('active');
  window.scrollTo(0, 0);
}

function goEditor(mode) {
  var badge = document.getElementById('editorMode');
  var meta = document.getElementById('editorMeta');
  var addBtn = document.getElementById('btnAddRow');
  if (mode === 'load') {
    badge.textContent = 'Datei öffnen';
    meta.textContent = 'JSON-Datei laden – Projektkatalog weiterbearbeiten';
    addBtn.style.display = '';
    document.getElementById('fileInput').click();
  } else {
    // Einheitlicher Katalog: "Neue Berechnung" und "Neues Projekt" sind dasselbe –
    // eine einzelne Berechnung ist ein Katalog mit genau einer Position.
    badge.textContent = 'Neue Berechnung';
    meta.textContent = 'Katalog mit beliebig vielen Positionen – eine einzelne Berechnung hat genau eine Position';
    addBtn.style.display = '';
  }
  appRender();
  showScreen('editor');
}

function toggleParams() {
  var p = document.getElementById('globalParams');
  p.classList.toggle('open');
  document.getElementById('paramChevron').textContent = p.classList.contains('open') ? '▼' : '▶';
}

function exportMengentabelle() {
  var check = Calc.validiereProjekt(state.name, state.positionen, state.global);
  if (!check.ok) {
    alert('Mengentabelle kann nicht exportiert werden:\n' + check.errors.join('\n'));
    return;
  }
  var projekt = Calc.berechneProjekt(state.positionen, state.global);
  var blob = new Blob([Calc.mengentabelleCsv(projekt)], { type: 'text/csv;charset=utf-8;' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url;
  a.download = Calc.dateinameFuerProjekt(state.name).replace(/\.json$/i, '') + '_mengentabelle.csv';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(function () { URL.revokeObjectURL(url); }, 0);
}

// --- Rendering ---
function typesetReport() {
  var el = document.getElementById('reportPages');
  if (el && window.MathJax && MathJax.typesetPromise) {
    MathJax.typesetPromise([el]).catch(function () {});
  }
}

function fillReportDiagrams(ergebnisse) {
  document.querySelectorAll('#reportPages .a4-mchi').forEach(function (el) {
    var i = parseInt(el.getAttribute('data-mchi'), 10);
    var r = ergebnisse[i];
    if (!r) return;
    var p = r.position;
    var ax = r.gzg.analyseX;
    var ay = r.gzg.analyseY;
    el.innerHTML =
      '<div>' + MChiDiagram.svg(ax, { s: p.s, titel: p.name + ' · Richtung x', breite: 960, hoehe: 420, gzt: r.gzt.mRdX, gztText: false, gzgPunkt: r.gzg.x }) + '</div>' +
      '<div>' + MChiDiagram.svg(ay, { s: p.s, titel: p.name + ' · Richtung y', breite: 960, hoehe: 420, gzt: r.gzt.mRdY, gztText: false, gzgPunkt: r.gzg.y }) + '</div>';
  });
}

// M-χ-Beziehung: ein optionales Panel mit Positions- und Richtungs-Dropdown
var mchiPosIndex = 0;
var mchiRichtung = 'x';
var mchiPanelOpen = false;

function appRenderMchi(projekt) {
  var sel = document.getElementById('mchiPos');
  if (!sel) return;
  if (mchiPosIndex >= projekt.ergebnisse.length) mchiPosIndex = Math.max(0, projekt.ergebnisse.length - 1);
  sel.innerHTML = projekt.ergebnisse.map(function (r, i) {
    return '<option value="' + i + '"' + (i === mchiPosIndex ? ' selected' : '') + '>' + Render.esc(r.position.name) + '</option>';
  }).join('');
  if (mchiPanelOpen) appMchiUpdate(projekt);
}

function appMchiUpdate(projekt) {
  var r = projekt.ergebnisse[mchiPosIndex];
  if (!r) return;
  var p = r.position;
  var a = mchiRichtung === 'y' ? r.gzg.analyseY : r.gzg.analyseX;
  var gzt = mchiRichtung === 'y' ? r.gzt.mRdY : r.gzt.mRdX;
  var gzgPunkt = mchiRichtung === 'y' ? r.gzg.y : r.gzg.x;
  document.getElementById('mchiDiagram').innerHTML = MChiDiagram.svg(a, {
    s: p.s, titel: p.name + ' · Richtung ' + mchiRichtung + ' (h = ' + p.h + ' mm, Φ' + p.ds + ', s = ' + p.s + ')', gzt: gzt, gztText: false, gzgPunkt: gzgPunkt
  });
  document.getElementById('mchiKennwerte').innerHTML = MChiDiagram.kennwerte(a, p.s, { gzt: gzt });
}

function appMchiPosChange(wert) {
  mchiPosIndex = parseInt(wert, 10) || 0;
  if (state.projekt) appMchiUpdate(state.projekt);
}

function appMchiRichtung(wert) {
  mchiRichtung = wert;
  if (state.projekt) appMchiUpdate(state.projekt);
}

function toggleMchiPanel() {
  mchiPanelOpen = !mchiPanelOpen;
  document.getElementById('mchiBody').style.display = mchiPanelOpen ? '' : 'none';
  document.getElementById('mchiChevron').textContent = mchiPanelOpen ? '▼' : '▶';
  if (mchiPanelOpen && state.projekt) appMchiUpdate(state.projekt);
}

function appRenderResults(projekt) {
  // Herleitung nur für das zuletzt geklickte Bauteil ( falls Panel offen )
  if (herleitungIndex !== null && projekt.ergebnisse[herleitungIndex]) {
    document.getElementById('herleitungRows').innerHTML = Render.herleitung([projekt.ergebnisse[herleitungIndex]], herleitungIndex);
  }
  document.getElementById('gztRows').innerHTML = Render.gztRows(projekt.ergebnisse);
  document.getElementById('gzgRows').innerHTML = Render.gzgRows(projekt.ergebnisse);
  document.getElementById('qkRows').innerHTML = Render.qkRows(projekt.ergebnisse);
  document.getElementById('mengeRows').innerHTML = Render.mengenRows(projekt.ergebnisse);
  document.getElementById('totalVol').textContent = Render.fmt(projekt.total.kubatur, 2);
  document.getElementById('totalSt1').textContent = Render.fmt(Math.round(projekt.total.tonnage1), 0);
  document.getElementById('totalSt13').textContent = Render.fmt(Math.round(projekt.total.tonnage13), 0);
  document.getElementById('reportPages').innerHTML = Render.bericht(state.name, projekt.ergebnisse, projekt.total, projekt.global);
  fillReportDiagrams(projekt.ergebnisse);
  typesetReport();
  appRenderMchi(projekt);
}

function appUpdateEditorRow(i, r) {
  var rows = document.querySelectorAll('#positionRows tr');
  var tr = rows[i];
  if (!tr) return;
  var mb = r.mindest;
  var ratio = Math.round(mb.ausnutzung * 100);
  var level = ratio < 100 ? 'badge-ok' : (ratio <= 110 ? 'badge-warn' : 'badge-err');
  tr.querySelector('.cell-vorh').textContent = Render.fmt(mb.asVorh, 2);
  tr.querySelector('.cell-erf .erf-value').textContent = Render.fmt(mb.asErf, 2);
  var badge = tr.querySelector('.cell-badge');
  badge.innerHTML = '<span class="badge ' + level + '">' + ratio + ' %</span>';
}

function appRender() {
  var projekt = Calc.berechneProjekt(state.positionen, state.global);
  state.projekt = projekt;
  document.getElementById('positionRows').innerHTML = Render.editorRows(projekt.ergebnisse);
  appRenderResults(projekt);
}

// Leichtes Update bei Eingabe (ohne Neuaufbau der Editor-Inputs, damit der Fokus bleibt)
function appRenderLight() {
  var projekt = Calc.berechneProjekt(state.positionen, state.global);
  state.projekt = projekt;
  projekt.ergebnisse.forEach(function (r, i) { appUpdateEditorRow(i, r); });
  appRenderResults(projekt);
}

// --- Events ---
var FELDREGELN = {
  h: function (v) { return v > 0; },
  ds: function (v) { return Calc.STABDUESCHMESSER.includes(v); },
  s: function (v) { return v > 0; },
  phiW: function (v) { return Calc.STABDUESCHMESSER.includes(v); },
  sw: function (v) { return v > 0; },
  flaeche: function (v) { return v >= 0; }
};

function appUpdate(i, field, value) {
  var p = state.positionen[i];
  if (!p) return;
  if (field === 'name' || field === 'beton') {
    p[field] = value;
  } else {
    var v = parseFloat(value);
    if (!isFinite(v)) return;
    if (FELDREGELN[field] && !FELDREGELN[field](v)) return;
    p[field] = v;
  }
  appRenderLight();
}

function appDeleteRow(i) {
  state.positionen.splice(i, 1);
  appRender();
}

function appAddRow() {
  state.positionen.push({ name: 'Neue Position', h: 200, beton: 'C25/30', ds: 10, s: 150, flaeche: 0, phiW: 10, sw: 200 });
  appRender();
}

// Herleitung immer nur für das geklickte Bauteil (nicht für alle Positionen)
var herleitungIndex = null;

function appHerleitung(i) {
  var r = state.projekt && state.projekt.ergebnisse[i];
  if (!r) return;
  herleitungIndex = i;
  document.getElementById('herleitungRows').innerHTML = Render.herleitung([r], i);
  document.getElementById('herleitungPanel').style.display = '';
  var el = document.getElementById('herleitung-' + i);
  if (el && typeof el.scrollIntoView === 'function') el.scrollIntoView({ behavior: 'smooth' });
}

function appHideHerleitung() {
  herleitungIndex = null;
  document.getElementById('herleitungPanel').style.display = 'none';
}

var GLOBALREGELN = {
  cvO: function (v) { return v >= 0; },
  cvU: function (v) { return v >= 0; },
  wNom: function (v) { return v > 0; },
  alpha: function (v) { return v > 0 && v <= 90; },
  dMax: function (v) { return v > 0; }
};

function appUpdateGlobal(field, value) {
  var v = parseFloat(value);
  if (!isFinite(v)) return;
  if (GLOBALREGELN[field] && !GLOBALREGELN[field](v)) return;
  state.global[field] = v;
  appRenderLight();
}

function syncGlobalInputs() {
  document.getElementById('globCvO').value = state.global.cvO;
  document.getElementById('globCvU').value = state.global.cvU;
  document.getElementById('globWNom').value = String(state.global.wNom);
  document.getElementById('globAlpha').value = state.global.alpha;
  document.getElementById('globDMax').value = state.global.dMax;
  document.getElementById('projectName').value = state.name;
}

// --- JSON-Speicherung und -Laden (lokal beim Benutzer) ---
function saveJson() {
  var check = Calc.validiereProjekt(state.name, state.positionen, state.global);
  if (!check.ok) {
    alert('Projekt kann nicht gespeichert werden:\n' + check.errors.join('\n'));
    return;
  }
  var json = Calc.projektToJson(state.name, state.positionen, state.global);
  var blob = new Blob([json], { type: 'application/json' });
  var a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = Calc.dateinameFuerProjekt(state.name);
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function loadJson(input) {
  var file = input.files && input.files[0];
  if (!file) return;
  var reader = new FileReader();
  reader.onload = function () {
    try {
      var data = Calc.projektAusJson(reader.result);
      state.name = data.name;
      state.global = data.global;
      state.global.stahl = 'B500B'; // Betonstahl ist fest auf B500B (keine Auswahl)
      state.positionen = data.positionen;
      syncGlobalInputs();
      appRender();
    } catch (e) {
      alert('JSON konnte nicht geladen werden: ' + e.message);
    }
  };
  reader.readAsText(file);
  input.value = '';
}

// --- Hover-Tooltip (unverändert aus dem Prototyp) ---
var hoverTip = document.createElement('div');
hoverTip.id = 'hoverTooltip';
document.body.appendChild(hoverTip);
document.addEventListener('mouseover', function (e) {
  var t = e.target.closest('[data-hover]');
  if (!t) return;
  hoverTip.innerHTML = t.getAttribute('data-hover');
  hoverTip.style.display = 'block';
  var r = t.getBoundingClientRect();
  hoverTip.style.left = Math.max(8, Math.min(r.left, window.innerWidth - 440)) + 'px';
  hoverTip.style.top = (r.bottom + 6) + 'px';
});
document.addEventListener('mouseout', function (e) {
  if (e.target.closest('[data-hover]')) hoverTip.style.display = 'none';
});

// --- Eingabevalidierung mit Browser-Meldungen ---
function validiereZahlFeld(el) {
  var msg = '';
  var v = parseFloat(el.value);
  if (el.value.trim() === '' || !isFinite(v)) {
    msg = 'Bitte eine gültige Zahl eingeben.';
  } else if (el.id === 'globAlpha') {
    if (v <= 0 || v > 90) msg = 'Druckfeldneigung α muss zwischen 0 und 90° liegen.';
  } else if (el.classList.contains('inp-flaeche')) {
    if (v < 0) msg = 'Fläche darf nicht negativ sein.';
  } else if (el.id === 'globCvO' || el.id === 'globCvU') {
    if (v < 0) msg = 'Betondeckung darf nicht negativ sein.';
  } else if (v <= 0) {
    msg = 'Wert muss grösser als 0 sein.';
  }
  el.setCustomValidity(msg);
  return msg;
}

document.addEventListener('change', function (e) {
  var el = e.target;
  if (el && el.matches && el.matches('input[type=number]')) {
    var msg = validiereZahlFeld(el);
    if (msg) el.reportValidity();
  }
});
document.addEventListener('input', function (e) {
  var el = e.target;
  if (el && el.matches && el.matches('input[type=number]')) el.setCustomValidity('');
});

window.addEventListener('load', function () {
  document.getElementById('btnHome').addEventListener('click', function () { showScreen('landing'); });
  document.getElementById('btnAddRow').addEventListener('click', appAddRow);
  document.getElementById('projectName').addEventListener('input', function (e) {
    state.name = e.target.value;
    appRenderLight();
  });
  [['globCvO', 'cvO'], ['globCvU', 'cvU'], ['globWNom', 'wNom'], ['globAlpha', 'alpha'], ['globDMax', 'dMax']].forEach(function (pair) {
    document.getElementById(pair[0]).addEventListener('input', function (e) { appUpdateGlobal(pair[1], e.target.value); });
  });
  syncGlobalInputs();
  appRender();
  // MathJax wird asynchron geladen: nach dem Laden erneut typesetten
  var timer = setInterval(function () {
    if (window.MathJax && MathJax.typesetPromise) {
      clearInterval(timer);
      typesetReport();
    }
  }, 500);
});
