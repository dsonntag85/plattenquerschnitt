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
global.Querschnitt = require(path.join(root, 'assets/querschnitt.js'));

const appCode = fs.readFileSync(path.join(root, 'assets/app.js'), 'utf8');
vm.runInThisContext(appCode + '\n;globalThis.__app = { appUpdate, appDeleteRow, appRender, goEditor, toggleMchi, appMchiRichtung, appHerleitung, appHideHerleitung, state };', { filename: 'app.js' });

ok(typeof loadCb === 'function', 'load-Handler registriert');
loadCb();

const app = globalThis.__app;

// --- Initial-Rendering ---
includes(el('positionRows').innerHTML, 'Decke EG', 'Editor gerendert');
includes(el('positionRows').innerHTML, 'appUpdate(0,', 'Editor Events');
includes(el('gztRows').innerHTML, '36.0', 'GZT gerendert');
includes(el('gzgRows').innerHTML, '39.3', 'GZG gerendert');
includes(el('qkRows').innerHTML, '111.1', 'Querkraft gerendert');
includes(el('mengeRows').innerHTML, '10,00', 'Mengen gerendert');
includes(el('totalVol').textContent, '16,00', 'Total Kubatur');
includes(el('reportPages').innerHTML, '<article', 'Bericht gerendert');
ok((el('reportPages').innerHTML.match(/<article/g) || []).length === 7, 'Bericht 7 Seiten');
includes(el('mchiPanels').innerHTML, 'id="mchiBody-0"', 'M-χ-Panel P1 vorhanden');
includes(el('mchiPanels').innerHTML, 'id="mchiBody-1"', 'M-χ-Panel P2 vorhanden');
includes(el('mchiDiagram-0').innerHTML, '<svg', 'M-χ-Diagramm P1 gerendert');
includes(el('mchiDiagram-1').innerHTML, '<svg', 'M-χ-Diagramm P2 gerendert');
includes(el('mchiGraphik-0').innerHTML, '<svg', 'Querschnitts-Grafiken P1 gerendert');
ok((el('mchiGraphik-0').innerHTML.match(/<svg/g) || []).length === 2, 'Isometrie und Lagenbild P1');
includes(el('mchiGraphik-1').innerHTML, '<svg', 'Querschnitts-Grafiken P2 gerendert');
includes(el('reportPages').innerHTML, 'data-mchi="0"', 'Bericht mit M-χ-Diagramm P1');
includes(el('reportPages').innerHTML, 'data-mchi="1"', 'Bericht mit M-χ-Diagramm P2');
ok(el('herleitungRows').innerHTML === '', 'Herleitung initial leer');

// --- Einheitlicher Katalog: "Neue Berechnung" behält alle Positionen ---
app.goEditor('neu');
ok(app.state.positionen.length === 2, 'goEditor behält alle Positionen');
ok(el('btnAddRow').style.display === '', 'Position hinzufügen weiterhin verfügbar');

function includes(haystack, needle, label) { ok(haystack.includes(needle), label); }

// --- Live-Update einer Eingabe ---
app.appUpdate(0, 'ds', 12);
ok(app.state.positionen[0].ds === 12, 'Live-Update ds = 12');
includes(el('gztRows').innerHTML, 'Decke EG', 'Ergebnisse nach Update');

// --- Herleitung nur für das geklickte Bauteil ---
app.appHerleitung(1);
includes(el('herleitungRows').innerHTML, 'id="herleitung-1"', 'Herleitung nur geklicktes Bauteil');
ok(!el('herleitungRows').innerHTML.includes('id="herleitung-0"'), 'Herleitung ohne andere Bauteile');
ok(el('herleitungPanel').style.display === '', 'Herleitungs-Panel sichtbar');
app.appHideHerleitung();
ok(el('herleitungPanel').style.display === 'none', 'Herleitungs-Panel schliessbar');

// --- Positionslöschung und Bericht-Neugenerierung ---
app.appDeleteRow(1);
ok(app.state.positionen.length === 1, 'Position gelöscht');
ok((el('reportPages').innerHTML.match(/<article/g) || []).length === 4, 'Bericht nach Löschung 4 Seiten');
ok(!el('mchiPanels').innerHTML.includes('mchiBody-1'), 'M-χ-Panel P2 nach Löschung entfernt');
includes(el('mchiDiagram-0').innerHTML, '<svg', 'M-χ-Diagramm nach Löschung');
includes(el('reportPages').innerHTML, 'data-mchi="0"', 'Einzelbericht mit M-χ-Diagramm');

// --- M-χ Auf-/Zuklappen per Klick und Richtungswahl ---
app.toggleMchi(0);
ok(el('mchiBody-0').style.display === 'none', 'M-χ-Panel einklappbar');
ok(el('mchiChevron-0').textContent === '▶', 'Chevron nach Einklappen');
app.toggleMchi(0);
ok(el('mchiBody-0').style.display === '', 'M-χ-Panel wieder ausklappbar');
app.appMchiRichtung(0, 'y');
includes(el('mchiDiagram-0').innerHTML, 'Richtung y', 'M-χ Richtung y gerendert');

// --- HTML-Struktur ---
const html = fs.readFileSync(path.join(root, 'ux-prototyp.html'), 'utf8');
['assets/m-chi.js', 'assets/m-chi-diagram.js', 'assets/calc.js', 'assets/render.js', 'assets/querschnitt.js', 'assets/app.js'].forEach(function (src) {
  includes(html, src, 'HTML bindet ' + src);
});
['positionRows', 'herleitungRows', 'gztRows', 'gzgRows', 'qkRows', 'mengeRows', 'reportPages', 'fileInput', 'mchiPanels'].forEach(function (id) {
  includes(html, 'id="' + id + '"', 'HTML Container #' + id);
});
includes(html, "goEditor('neu')", 'HTML Neue Berechnung (einheitlicher Katalog)');
ok(!html.includes("goEditor('einzel')") && !html.includes("goEditor('projekt')"), 'HTML ohne alte Modus-Cards');
ok(!html.includes('proto-banner'), 'HTML ohne gelbe Infoblätter');
includes(html, '<th>h [mm]</th><th>Beton</th>', 'HTML Editor: h vor Betongüte');
ok(!html.includes('globStahl'), 'HTML ohne Stahl-Dropdown');
includes(html, '<label>Betonstahl</label><span>B500B</span>', 'HTML Betonstahl B500B statisch');
ok(!html.includes('Modifikation Zugfestigkeit') && !html.includes('zug-faktor'), 'HTML ohne Modifikation Zugfestigkeit');
includes(html, 'placeholder="4XXX - Projektname - Bauteil"', 'HTML Projektnummer-Beispiel');
includes(html, '<option value="0.7" selected>Normale Anforderungen', 'HTML Rissbreite Default normale Anforderung');
includes(html, 'erforderliche Mindestbewehrung zur Rissbreitenbegrenzung (zentrischer Zwang)', 'HTML Meta a_s,erf Beschreibung');
ok(!html.includes('Φ und Teilung interaktiv anpassen'), 'HTML alter Meta-Text entfernt');

console.log(`${count - failed}/${count} Prüfungen bestanden`);
process.exit(failed ? 1 : 0);
