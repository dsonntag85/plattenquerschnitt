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

function protoAlert() {
  alert('PROTOTYP: Diese Funktion ist nicht implementiert.');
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
      '<div>' + MChiDiagram.svg(ax, { s: p.s, titel: p.name + ' · Richtung x', breite: 560, hoehe: 300 }) + '</div>' +
      '<div>' + MChiDiagram.svg(ay, { s: p.s, titel: p.name + ' · Richtung y', breite: 560, hoehe: 300 }) + '</div>';
  });
}

function appMchiDiagram() {
  // M-χ-Kurve nur informativ für Einzelquerschnitte (Plausibilisierung)
  if (state.positionen.length !== 1) return;
  var sel = document.getElementById('mchiPos');
  var i = parseInt(sel.value, 10);
  var richtung = document.getElementById('mchiRichtung').value;
  var p = state.positionen[i];
  if (!p || !state.projekt) return;
  var r = state.projekt.ergebnisse[i];
  if (!r) return;
  var a = richtung === 'y' ? r.gzg.analyseY : r.gzg.analyseX;
  document.getElementById('mchiDiagram').innerHTML = MChiDiagram.svg(a, {
    s: p.s, titel: p.name + ' · Richtung ' + richtung + ' (h = ' + p.h + ' mm, Φ' + p.ds + ', s = ' + p.s + ')'
  });
  document.getElementById('mchiKennwerte').innerHTML = MChiDiagram.kennwerte(a, p.s);
}

function appRenderResults(projekt) {
  // M-χ-Panel nur bei genau einer Position anzeigen
  var mchiPanel = document.getElementById('mchiPanel');
  if (mchiPanel) mchiPanel.style.display = projekt.ergebnisse.length === 1 ? '' : 'none';
  document.getElementById('herleitungRows').innerHTML = Render.herleitung(projekt.ergebnisse);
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
  appMchiDiagram();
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
  document.getElementById('herleitungRows').innerHTML = Render.herleitung(projekt.ergebnisse);
  // Positionsauswahl für das M-χ-Diagramm
  var sel = document.getElementById('mchiPos');
  var bisher = sel.value;
  sel.innerHTML = state.positionen.map(function (p, i) {
    return '<option value="' + i + '"' + (String(i) === bisher ? ' selected' : '') + '>' + Render.esc(p.name) + '</option>';
  }).join('');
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
  flaeche: function (v) { return v >= 0; },
  ks: function (v) { return v > 0 && v <= 1; }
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

function appToggleKs(i, cb) {
  var p = state.positionen[i];
  p.ksAktiv = cb.checked;
  var faktor = cb.closest('td').querySelector('.zug-faktor');
  faktor.disabled = !cb.checked;
  if (cb.checked && !faktor.value) faktor.value = '1.0';
  p.ks = parseFloat(faktor.value) || 1.0;
  appRenderLight();
}

function appDeleteRow(i) {
  state.positionen.splice(i, 1);
  appRender();
}

function appAddRow() {
  state.positionen.push({ name: 'Neue Position', h: 200, beton: 'C25/30', ds: 10, s: 150, ksAktiv: false, ks: 1.0, flaeche: 0, phiW: 10, sw: 200 });
  appRender();
}

function appHerleitung(i) {
  document.getElementById('herleitungPanel').style.display = '';
  var el = document.getElementById('herleitung-' + i);
  if (el) el.scrollIntoView({ behavior: 'smooth' });
}

function appHideHerleitung() {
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
  if (field === 'stahl') {
    state.global.stahl = value;
    appRenderLight();
    return;
  }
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
  document.getElementById('globStahl').value = state.global.stahl;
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
  } else if (el.classList.contains('zug-faktor')) {
    if (v <= 0 || v > 1) msg = 'Reduktionsfaktor k_s muss zwischen 0 und 1 liegen.';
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
  document.getElementById('mchiPos').addEventListener('change', appMchiDiagram);
  document.getElementById('mchiRichtung').addEventListener('change', appMchiDiagram);
  document.getElementById('projectName').addEventListener('input', function (e) {
    state.name = e.target.value;
    appRenderLight();
  });
  [['globCvO', 'cvO'], ['globCvU', 'cvU'], ['globWNom', 'wNom'], ['globAlpha', 'alpha'], ['globDMax', 'dMax']].forEach(function (pair) {
    document.getElementById(pair[0]).addEventListener('input', function (e) { appUpdateGlobal(pair[1], e.target.value); });
  });
  document.getElementById('globStahl').addEventListener('change', function (e) { appUpdateGlobal('stahl', e.target.value); });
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
