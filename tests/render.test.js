// Tests für das Rendering-Modul assets/render.js (reine HTML-Builder).
// Aufruf: node tests/render.test.js
'use strict';
const Calc = require('../assets/calc.js');
const Render = require('../assets/render.js');

let failed = 0, count = 0;
function ok(cond, label) { count++; if (!cond) { failed++; console.log('FAIL ' + label); } }
function includes(haystack, needle, label) { ok(haystack.includes(needle), label + ' (erwartet: ' + needle + ')'); }

const proj = Calc.berechneProjekt(Calc.defaultPositionen(), {});
const erg = proj.ergebnisse;

const editor = Render.editorRows(erg);
includes(editor, 'Decke EG', 'Editor Name');
includes(editor, 'appUpdate(0,', 'Editor Event');
includes(editor, '5,24', 'Editor asVorh');
includes(editor, 'appDeleteRow(1)', 'Editor Löschen');
includes(editor, "appUpdate(0,'ds'", 'Editor Φ als Select');
includes(editor, '>14</option>', 'Editor Standardmasse 14');
ok(editor.indexOf("appUpdate(0,'h'") < editor.indexOf("appUpdate(0,'beton'"), 'Editor: h vor Betongüte');

const her = Render.herleitung(erg);
includes(her, 'id="herleitung-0"', 'Herleitung P1');
includes(her, 'id="herleitung-1"', 'Herleitung P2');
includes(her, '500.0 MPa', 'Herleitung sigmaSAds');
const herP2 = Render.herleitung([erg[1]], 1);
includes(herP2, 'id="herleitung-1"', 'Herleitung mit Startindex');
ok(!herP2.includes('id="herleitung-0"'), 'Herleitung nur eine Position');

const gzt = Render.gztRows(erg);
includes(gzt, '36.0', 'GZT mRdX P1');
includes(gzt, '33.7', 'GZT mRdY P1');
includes(gzt, '83.9', 'GZT mRdX P2');

const gzg = Render.gzgRows(erg);
includes(gzg, '39.3', 'GZG x P1');
includes(gzg, '36.8', 'GZG y P1');
includes(gzg, '91.7', 'GZG x P2');
includes(gzg, '87.4', 'GZG y P2');
includes(gzg, 'm<sub>Rd,GZG,x</sub>', 'GZG Hover x');

const qk = Render.qkRows(erg);
includes(qk, '111.1', 'QK P1 vRdPlatte');
includes(qk, '153.5', 'QK P2 vRdPlatte');
includes(qk, "appUpdate(0,'phiW'", 'QK Input phiW');
includes(qk, '<select oninput="appUpdate(0,\'phiW\',this.value)">', 'QK φ_w als Select');

const mengen = Render.mengenRows(erg);
includes(mengen, '10,00', 'Mengen Kubatur P1');
includes(mengen, '82,3', 'Mengen Gehalt P1');
includes(mengen, "appUpdate(0,'flaeche'", 'Mengen Input Fläche');

const panels = Render.mchiPanels(erg, {});
includes(panels, 'id="mchiBody-0"', 'M-χ-Panel P1');
includes(panels, 'id="mchiBody-1"', 'M-χ-Panel P2');
includes(panels, 'toggleMchi(1)', 'M-χ Toggle P2');

const Querschnitt = require('../assets/querschnitt.js');
const lb = Querschnitt.lagenBild({ h: 200, cvU: 30, ds: 10, s: 150, phiW: 10, sw: 200, dx: 165, dy: 155, sigmaS: 489.7 });
includes(lb, '<svg', 'Lagenbild SVG');
includes(lb, 'h = 200 mm', 'Lagenbild Mass h');
includes(lb, '489,7', 'Lagenbild sigma_s');
includes(lb, 'Φ10/s150', 'Lagenbild Bewehrung');
includes(lb, 'Bügel Φ10/s200', 'Lagenbild Bügel');
const ax = Querschnitt.achsenIsometrie({ name: 'Decke EG', mX: 36.0, mY: 33.7 });
includes(ax, '<svg', 'Isometrie SVG');
includes(ax, '36,0', 'Isometrie m_x');
includes(ax, '33,7', 'Isometrie m_y');
includes(ax, '>x</text>', 'Isometrie x-Richtung');
includes(ax, '>y</text>', 'Isometrie y-Richtung');

const bericht = Render.bericht('Test', erg, proj.total, proj.global);
ok((bericht.match(/<article/g) || []).length === 7, 'Bericht 7 Seiten');
includes(bericht, 'Seite 1 von 7', 'Bericht Footer 1');
includes(bericht, 'Seite 7 von 7', 'Bericht Footer 5');
includes(bericht, 'data-mchi="0"', 'Bericht Diagramm P1');
includes(bericht, 'data-mchi="1"', 'Bericht Diagramm P2');
includes(bericht, '\\(', 'Bericht MathJax');
includes(bericht, 'M-χ-Beziehung', 'Bericht GZG Titel');
includes(bericht, 'a_{s,Riss}', 'Bericht detaillierte Herleitung');
includes(bericht, 'M_{cr}', 'Bericht Kontrollwerte M_cr');
includes(bericht, 'Test', 'Bericht Projektname');

const einzel = Calc.berechneProjekt([Calc.defaultPositionen()[0]], {});
const berichtEinzel = Render.bericht('', einzel.ergebnisse, einzel.total, einzel.global);
ok((berichtEinzel.match(/<article/g) || []).length === 4, 'Einzelbericht 4 Seiten');
includes(berichtEinzel, 'Seite 1 von 4', 'Einzelbericht Footer');
includes(berichtEinzel, 'data-mchi="0"', 'Einzelbericht mit M-χ-Diagramm');
includes(berichtEinzel, 'M-χ-Beziehung', 'Einzelbericht GZG Titel');

console.log(`${count - failed}/${count} Prüfungen bestanden`);
process.exit(failed ? 1 : 0);
