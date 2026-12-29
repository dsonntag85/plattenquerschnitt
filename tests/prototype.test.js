// Integrationstest für assets/app.js und ux-prototyp.html mit einem DOM-Stub (ohne jsdom).
// Prüft: Initial-Rendering, Live-Update einer Eingabe, Positionslöschung und Bericht-Neugenerierung.
// Aufruf: node tests/prototype.test.js
'use strict';
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const root = path.join(__dirname, '..');

let failed = 0, count = 0;
function ok(cond, label) { count++; if (!cond) { failed++; console.log('FAIL ' + label); } else console.log('PASS ' + label); }

// --- DOM-Stub ---
const elements = {};
function el(id) {
  if (!elements[id]) {
    elements[id] = {
      id, innerHTML: '', textContent: '', value: '',
      style: {}, disabled: false,
      addEventListener() {}, setAttribute() {}, getAttribute() { return null; },
      classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
      querySelector() { return null; }, querySelectorAll() { return []; },
      closest() { return null; }, click() {}, remove() {}
    };
  }
  return elements[id];
}
el('mchiPos').value = '0';
el('mchiRichtung').value = 'x';

let loadCb = null;
global.window = {
  addEventListener(ev, cb) { if (ev === 'load') loadCb = cb; },
  scrollTo() {}, innerWidth: 1200
};
global.document = {
  getElementById: el,
  querySelectorAll() { return { forEach() {} , length: 0 }; },
  createElement() { return { style: {}, setAttribute() {}, click() {}, remove() {} }; },
  body: { appendChild() {} },
  addEventListener() {}
};
global.setInterval = function () { return 0; };
global.clearInterval = function () {};

global.Calc = require(path.join(root, 'assets/calc.js'));
global.Render = require(path.join(root, 'assets/render.js'));
global.MChi = require(path.join(root, 'assets/m-chi.js'));
global.MChiDiagram = require(path.join(root, 'assets/m-chi-diagram.js'));

const appCode = fs.readFileSync(path.join(root, 'assets/app.js'), 'utf8');
vm.runInThisContext(appCode + '\n;globalThis.__app = { appUpdate, appDeleteRow, appRender, goEditor, state };', { filename: 'app.js' });

ok(typeof loadCb === 'function', 'load-Handler registriert');
loadCb();

const app = globalThis.__app;

// --- Initial-Rendering ---
includes(el('positionRows').innerHTML, 'Decke EG', 'Editor gerendert');
includes(el('positionRows').innerHTML, 'appUpdate(0,', 'Editor Events');
includes(el('gztRows').innerHTML, '36.0', 'GZT gerendert');
includes(el('gzgRows').innerHTML, '38.5', 'GZG gerendert');
includes(el('qkRows').innerHTML, '111.1', 'Querkraft gerendert');
includes(el('mengeRows').innerHTML, '10,00', 'Mengen gerendert');
includes(el('totalVol').textContent, '16,00', 'Total Kubatur');
includes(el('reportPages').innerHTML, '<article', 'Bericht gerendert');
ok((el('reportPages').innerHTML.match(/<article/g) || []).length === 7, 'Bericht 7 Seiten');
ok(el('mchiPanel').style.display === 'none', 'M-χ-Panel bei mehreren Positionen versteckt');
ok(el('mchiDiagram').innerHTML === '', 'M-χ-Diagramm bei mehreren Positionen nicht gerendert');
ok(!el('reportPages').innerHTML.includes('data-mchi'), 'Bericht ohne M-χ-Diagramme bei mehreren Positionen');

// --- Einheitlicher Katalog: "Neue Berechnung" behält alle Positionen ---
app.goEditor('neu');
ok(app.state.positionen.length === 2, 'goEditor behält alle Positionen');
ok(el('btnAddRow').style.display === '', 'Position hinzufügen weiterhin verfügbar');

function includes(haystack, needle, label) { ok(haystack.includes(needle), label); }

// --- Live-Update einer Eingabe ---
app.appUpdate(0, 'ds', 12);
ok(app.state.positionen[0].ds === 12, 'Live-Update ds = 12');
includes(el('gztRows').innerHTML, 'Decke EG', 'Ergebnisse nach Update');

// --- Positionslöschung und Bericht-Neugenerierung ---
app.appDeleteRow(1);
ok(app.state.positionen.length === 1, 'Position gelöscht');
ok((el('reportPages').innerHTML.match(/<article/g) || []).length === 4, 'Bericht nach Löschung 4 Seiten');
ok(el('mchiPanel').style.display === '', 'M-χ-Panel bei einer Position sichtbar');
includes(el('mchiDiagram').innerHTML, '<svg', 'M-χ-Diagramm bei Einzelquerschnitt');
includes(el('reportPages').innerHTML, 'data-mchi="0"', 'Einzelbericht mit M-χ-Diagramm');

// --- HTML-Struktur ---
const html = fs.readFileSync(path.join(root, 'ux-prototyp.html'), 'utf8');
['assets/m-chi.js', 'assets/m-chi-diagram.js', 'assets/calc.js', 'assets/render.js', 'assets/app.js'].forEach(function (src) {
  includes(html, src, 'HTML bindet ' + src);
});
['positionRows', 'herleitungRows', 'gztRows', 'gzgRows', 'qkRows', 'mengeRows', 'reportPages', 'fileInput', 'mchiPanel'].forEach(function (id) {
  includes(html, 'id="' + id + '"', 'HTML Container #' + id);
});
includes(html, "goEditor('neu')", 'HTML Neue Berechnung (einheitlicher Katalog)');
ok(!html.includes("goEditor('einzel')") && !html.includes("goEditor('projekt')"), 'HTML ohne alte Modus-Cards');
ok(!html.includes('proto-banner'), 'HTML ohne gelbe Infoblätter');
includes(html, '<th>h [mm]</th><th>Beton</th>', 'HTML Editor: h vor Betongüte');
ok(!html.includes('globStahl'), 'HTML ohne Stahl-Dropdown');
includes(html, '<label>Betonstahl</label><span>B500B</span>', 'HTML Betonstahl B500B statisch');

console.log(`${count - failed}/${count} Prüfungen bestanden`);
process.exit(failed ? 1 : 0);
