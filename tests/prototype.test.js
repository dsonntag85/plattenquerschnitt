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

const appCode = fs.readFileSync(path.join(root, 'assets/app.js'), 'utf8');
vm.runInThisContext(appCode + '\n;globalThis.__app = { appUpdate, appDeleteRow, appRender, goEditor, toggleMchiPanel, appMchiPosChange, appMchiRichtung, appHerleitung, appHideHerleitung, exportMengentabelle, state };', { filename: 'app.js' });

// Statischer HTML-Zustand des optionalen M-χ-Panels im DOM-Stub abbilden
el('mchiBody').style.display = 'none';
el('mchiChevron').textContent = '▶';

ok(typeof loadCb === 'function', 'load-Handler registriert');
loadCb();

const app = globalThis.__app;
ok(typeof app.exportMengentabelle === 'function', 'CSV Export Funktion registriert');

// --- Initial-Rendering ---
includes(el('positionRows').innerHTML, 'Decke EG', 'Editor gerendert');
includes(el('positionRows').innerHTML, 'appUpdate(0,', 'Editor Events');
includes(el('gztRows').innerHTML, '36.0', 'GZT gerendert');
includes(el('gzgRows').innerHTML, '40.6', 'GZG Zustand II gerendert');
ok(!el('gzgRows').innerHTML.includes('M-χ:'), 'GZG ohne M-χ-Wert');
includes(el('qkRows').innerHTML, '111.1', 'Querkraft gerendert');
includes(el('mengeRows').innerHTML, '10,00', 'Mengen gerendert');
includes(el('totalVol').textContent, '16,00', 'Total Kubatur');
includes(el('reportPages').innerHTML, '<article', 'Bericht gerendert');
ok((el('reportPages').innerHTML.match(/<article/g) || []).length === 8, 'Bericht 8 Seiten');
includes(el('reportPages').innerHTML, 'class="querschnitt-skizze"', 'Bericht mit Querschnittsskizze');
ok(!/Mengentabelle|Mengenberechnung|Projektübersicht/.test(el('reportPages').innerHTML), 'Bericht ohne Mengenzusammenfassung');
ok(el('mchiBody').style.display === 'none', 'M-χ-Panel initial ausgeblendet');
includes(el('mchiPos').innerHTML, 'value="0"', 'M-χ Dropdown Position P1');
includes(el('mchiPos').innerHTML, 'value="1"', 'M-χ Dropdown Position P2');
ok(el('mchiDiagram').innerHTML === '', 'M-χ Diagramm initial nicht gerendert');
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
ok(!el('mchiPos').innerHTML.includes('value="1"'), 'M-χ Dropdown nach Löschung mit einer Position');
includes(el('reportPages').innerHTML, 'data-mchi="0"', 'Einzelbericht mit M-χ-Diagramm');

// --- M-χ Auf-/Zuklappen per Klick und Richtungswahl ---
app.toggleMchiPanel();
ok(el('mchiBody').style.display === '', 'M-χ-Panel einblenden');
ok(el('mchiChevron').textContent === '▼', 'Chevron nach Einblenden');
includes(el('mchiDiagram').innerHTML, '<svg', 'M-χ Diagramm gerendert');
ok(!el('mchiDiagram').innerHTML.includes('Rd,GZT'), 'M-χ Diagramm ohne GZT-Text');
includes(el('mchiDiagram').innerHTML, 'stroke="#d97706"', 'M-χ Diagramm mit GZT-Referenzlinie');
ok(!el('mchiDiagram').innerHTML.includes('Rd,GZG'), 'M-χ Diagramm ohne GZG-Widerstandslinie');
includes(el('mchiDiagram').innerHTML, 'class="gzg-punkt"', 'Informativer GZG-Punkt');
includes(el('mchiDiagram').innerHTML, 'χ<tspan', 'GZG Krümmung mit chi-Symbol');
ok((el('mchiDiagram').innerHTML.match(/<circle/g) || []).length === 1, 'Diagramm nur informativer GZG-Punkt');
ok(!el('mchiDiagram').innerHTML.includes('M ='), 'M-χ Diagramm ohne numerischen GZG-Moment');
includes(el('mchiDiagram').innerHTML, 'M-χ (mit Tension stiffening)', 'M-χ Legende mit Tension stiffening');
includes(el('mchiDiagram').innerHTML, 'M-χ (nur Zustand II)', 'M-χ Legende nur Zustand II');
ok(!el('mchiKennwerte').innerHTML.includes('kNm'), 'M-χ Kennwerte ohne Momentwerte');
ok(!el('mchiKennwerte').innerHTML.includes('GZG'), 'M-χ Kennwerte ohne GZG-Widerstand');
ok(!el('mchiKennwerte').innerHTML.includes('m<sub>Rd,GZT</sub>'), 'M-χ Kennwerte ohne GZT-Text');
app.appMchiPosChange('0');
includes(el('mchiDiagram').innerHTML, 'Decke EG', 'M-χ Diagramm für gewählte Position');
app.appMchiRichtung('y');
includes(el('mchiDiagram').innerHTML, 'Richtung y', 'M-χ Richtung y gerendert');
app.toggleMchiPanel();
ok(el('mchiBody').style.display === 'none', 'M-χ-Panel wieder ausblenden');

// --- HTML-Struktur ---
const html = fs.readFileSync(path.join(root, 'ux-prototyp.html'), 'utf8');
['assets/m-chi.js', 'assets/m-chi-diagram.js', 'assets/calc.js', 'assets/querschnitt-skizze.js', 'assets/render.js', 'assets/app.js'].forEach(function (src) {
  includes(html, src, 'HTML bindet ' + src);
});
['positionRows', 'herleitungRows', 'gztRows', 'gzgRows', 'qkRows', 'mengeRows', 'reportPages', 'fileInput', 'mchiPanel', 'mchiBody', 'mchiPos', 'mchiRichtung', 'mchiDiagram', 'mchiKennwerte'].forEach(function (id) {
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
ok(!html.includes('assets/querschnitt.js') && !html.includes('mchiGraphik'), 'HTML ohne alte Querschnitts-Grafiken');
ok(!appCode.includes('QuerschnittSkizze'), 'Keine Querschnittsskizze im interaktiven Panel');
includes(html, '.a4-querschnitt svg', 'Bericht Querschnittsskizze CSS');
ok(!html.includes('Hover über die Resultate zeigt die Herleitung') && !html.includes('Hover zeigt die Herleitung'), 'HTML ohne Hover-Hinweise');
includes(html, '<h1>Plattenberechnung nach SIA 262:2025</h1>', 'HTML Titel Plattenberechnung');
includes(html, 'Zustand II: elastischer Beton, dreieckige Druckzone', 'HTML GZG Zustand II Meta');
includes(html, 'Berechnung mehrerer Querschnitte für plattenartige Bauteile (Decken, Wände, Bodenplatte)', 'HTML Card-Text Neue Berechnung');
ok(!html.includes('Katalog mit beliebig vielen Positionen'), 'HTML ohne Katalog-Text auf Landing');
ok(!html.includes('Plattenbemessung'), 'HTML ohne alten Titel Plattenbemessung');
ok(html.includes('onclick="exportMengentabelle()"') && !html.includes('protoAlert()'), 'HTML Mengentabelle Export verdrahtet');
const formulaCss = html.match(/\.a4-formula \{[^}]+\}/);
ok(formulaCss && !formulaCss[0].includes('overflow-x') && !formulaCss[0].includes('nowrap'), 'Bericht ohne horizontales Scrolling und No-wrap');
includes(html, 'overflow-wrap: normal;', 'Bericht ohne erzwungene Zeichenumbrüche');
ok(!html.includes('overflow-wrap: anywhere;'), 'Bericht ohne globales anywhere-Umbrechen');
includes(html, '.a4-formel-zweizeilig', 'Bericht zweizeilige lange Formeln');
includes(html, '.a4-mchi { display: flex; flex-direction: column;', 'Bericht Diagramme volle Breite');
includes(appCode, 'breite: 960, hoehe: 420', 'Bericht Diagramme vergrössert');
includes(appCode, 'gztText: false', 'Diagramm Aufrufe ohne GZT-Text');
ok(!html.includes('Schritt für Schritt') && !html.includes('Schritt-für-Schritt'), 'HTML ohne Schritt-für-Schritt-Text');
includes(html, '.a4-formula mjx-container { display: inline-block; margin: 0.2em 0; max-width: 100%;', 'Bericht Formeln auf Containerbreite begrenzt');
includes(html, 'font-size: 10pt; color: var(--text);', 'Bericht grössere Formelschrift');
includes(html, '<script id="MathJax-script" src="assets/mathjax/tex-mml-svg.js"></script>', 'MathJax synchron geladen');

console.log(`${count - failed}/${count} Prüfungen bestanden`);
process.exit(failed ? 1 : 0);
