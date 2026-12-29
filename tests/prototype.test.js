// Integrationstest für ux-prototyp.html: führt die Inline-Skripte mit einem DOM-Stub aus und prüft
// M-χ-Diagramm (interaktiv) und Bericht-Einbettung (PDF).
// Aufruf: node tests/prototype.test.js
'use strict';
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'ux-prototyp.html'), 'utf8');

const elements = {};
function el(id) {
  if (!elements[id]) {
    elements[id] = {
      id: id, innerHTML: '', textContent: '',
      value: id === 'mchiPos' ? 'P1' : id === 'mchiRichtung' ? 'x' : '',
      style: {},
      addEventListener() {}, setAttribute() {}, getAttribute() { return null; },
      classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } }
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
  querySelectorAll() { return { forEach() {} }; },
  createElement() { return { style: {}, setAttribute() {} }; },
  body: { appendChild() {} },
  addEventListener() {}
};
global.MChi = require(path.join(root, 'assets/m-chi.js'));
global.MChiDiagram = require(path.join(root, 'assets/m-chi-diagram.js'));

const scripts = [...html.matchAll(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]);
console.log('Inline-Skripte gefunden: ' + scripts.length);
for (const code of scripts) vm.runInThisContext(code, { filename: 'ux-prototyp.inline.js' });
if (!loadCb) throw new Error('load-Handler nicht registriert');
loadCb();

function assert(cond, msg) { if (!cond) { console.log('FAIL ' + msg); process.exitCode = 1; } else console.log('PASS ' + msg); }
assert(elements['mchiDiagram'].innerHTML.includes('<svg'), 'Interaktives Diagramm gefüllt');
assert(elements['mchiDiagram'].innerHTML.includes('m_Rd,GZG'), 'GZG-Punkt im Diagramm');
assert(elements['mchiKennwerte'].innerHTML.includes('σ_s,adm'), 'Kennwerte gefüllt');
for (const p of ['p1', 'p2']) {
  const htmlBer = elements['bericht-mchi-' + p].innerHTML;
  assert((htmlBer.match(/<svg/g) || []).length === 2, 'Bericht ' + p + ': 2 Diagramme');
  assert(htmlBer.includes('Richtung y'), 'Bericht ' + p + ': Richtung y enthalten');
}
console.log('Prototype-Integration OK');
