// Tests für das Rendering-Modul assets/render.js (reine HTML-Builder).
// Aufruf: node tests/render.test.js
'use strict';
const Calc = require('../assets/calc.js');
const Render = require('../assets/render.js');
const QuerschnittSkizze = require('../assets/querschnitt-skizze.js');

let failed = 0, count = 0;
function ok(cond, label) { count++; if (!cond) { failed++; console.log('FAIL ' + label); } }
function includes(haystack, needle, label) { ok(haystack.includes(needle), label + ' (erwartet: ' + needle + ')'); }
function svgGroup(svg, start) {
  const from = svg.indexOf(start);
  if (from < 0) return '';
  return svg.slice(from, svg.indexOf('</g>', from));
}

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
includes(gzg, '40.6', 'GZG x P1 Zustand II');
includes(gzg, '38.0', 'GZG y P1 Zustand II');
includes(gzg, '93.9', 'GZG x P2 Zustand II');
includes(gzg, '89.5', 'GZG y P2 Zustand II');
ok(!gzg.includes('M-χ:'), 'GZG ohne M-χ-Wert');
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


const skizzeTest = QuerschnittSkizze.svg({ h: 200, ds: 10, s: 150, cvO: 30, cvU: 30, dx: 165, dy: 155, xu: 18.6067 });
const lage1 = svgGroup(skizzeTest, '<g class="querschnitt-lage" data-lage="1-unten" data-richtung="x" data-drehachse="y">');
const lage2 = svgGroup(skizzeTest, '<g class="querschnitt-lage" data-lage="2-unten" data-richtung="y" data-drehachse="x">');
const lage3 = svgGroup(skizzeTest, '<g class="querschnitt-lage" data-lage="3-oben" data-richtung="y" data-drehachse="x">');
const lage4 = svgGroup(skizzeTest, '<g class="querschnitt-lage" data-lage="4-oben" data-richtung="x" data-drehachse="y">');
ok((skizzeTest.match(/class="querschnitt-lage"/g) || []).length === 4, 'Skizze vier Lagen');
includes(skizzeTest, 'width="520.000" height="104.000"', 'Skizze massstäblich');
includes(skizzeTest, 's = 150 mm', 'Skizze Teilung mass');
ok(lage1.includes('<circle') && !lage1.includes('<line'), 'Skizze Lage 1 unten nur als Schnitt');
ok(!lage2.includes('<circle') && lage2.includes('<line') && !lage2.includes('stroke-dasharray'), 'Skizze Lage 2 unten durchgezogen');
ok(!lage3.includes('<circle') && lage3.includes('<line') && lage3.includes('stroke-dasharray'), 'Skizze Lage 3 oben gestrichelt');
ok(lage4.includes('<circle') && !lage4.includes('<line'), 'Skizze Lage 4 oben nur als Schnitt');
includes(lage1, 'r="2.600"', 'Skizze Stabradius massstäblich');
includes(lage2, 'stroke-width="5.200"', 'Skizze Linienstärke massstäblich');
const skizzeDs8 = QuerschnittSkizze.svg({ h: 200, ds: 8, s: 150, cvO: 30, cvU: 30, dx: 166, dy: 158, xu: 18.6067 });
includes(skizzeDs8, 'r="2.080"', 'Skizze ohne künstlichen Mindestradius');
const nullLinie = svgGroup(skizzeTest, '<g class="querschnitt-nulllinie">');
ok(!nullLinie.includes('<text'), 'Nulllinienwert nicht in der Querschnittsgrafik');
includes(skizzeTest, 'querschnitt-nulllinie-mass', 'Nulllinien-Vermassung ausserhalb');
const diameterMarker = svgGroup(skizzeTest, '<g class="querschnitt-durchmesser" data-lage="1-unten" data-richtung="x" data-drehachse="y">');
includes(diameterMarker, 'Φ = 10 mm', 'Durchmesser direkt am Stab');
includes(skizzeTest, 'y = 1000 mm (Streifenbreite)', 'Skizze y-Achse');
includes(skizzeTest, 'querschnitt-achse-z', 'Skizze z-Achse nach unten');
includes(skizzeTest, 'data-z="down"', 'Skizze z-Richtung');
ok(!['1. Lage', '2. Lage', '3. Lage', '4. Lage'].some(label => skizzeTest.includes(label)), 'Skizze ohne Lagnenlegende');

const bericht = Render.bericht('Test', erg, proj.total, proj.global);
ok((bericht.match(/<article/g) || []).length === 8, 'Bericht 8 Seiten');
includes(bericht, 'Seite 1 von 8', 'Bericht Footer 1');
includes(bericht, 'Seite 8 von 8', 'Bericht Footer 8');
includes(bericht, 'data-mchi="0"', 'Bericht Diagramm P1');
includes(bericht, 'data-mchi="1"', 'Bericht Diagramm P2');
includes(bericht, '\\(', 'Bericht MathJax');
includes(bericht, 'M-χ-Diagramm', 'Bericht GZG Titel');
includes(bericht, 'Zustand II', 'Bericht neue GZG-Herleitung');
includes(bericht, 'a_{s,Riss}', 'Bericht detaillierte Herleitung');
ok(!bericht.includes('\\\\dfrac'), 'Bericht ohne doppelt escaped Brüche');
ok(!bericht.includes('M_{cr}'), 'Bericht ohne M-χ-Kontrollwerte');
ok(!/Mengentabelle|Mengenberechnung|Projektübersicht/.test(bericht), 'Bericht ohne Mengenzusammenfassung');
ok(!bericht.includes('Schritt für Schritt') && !bericht.includes('Schritt-für-Schritt'), 'Bericht ohne Schritt-für-Schritt-Text');
includes(bericht, 'Decke EG', 'Bericht Positionsergebnisse');
ok((bericht.match(/class="querschnitt-skizze"/g) || []).length === 2, 'Bericht Querschnittsskizze pro Position');
includes(bericht, '5. Massstäbliche Querschnittsskizze (1000 mm × 200 mm)', 'Bericht Skizze Titel');
ok(!['1. Lage', '2. Lage', '3. Lage', '4. Lage'].some(label => bericht.includes(label)), 'Bericht ohne Lagnenlegende');
includes(bericht, 'data-richtung="x" data-drehachse="y"', 'Bericht m_x um y');
includes(bericht, 'data-richtung="y" data-drehachse="x"', 'Bericht m_y um x');
includes(bericht, 'querschnitt-nulllinie', 'Bericht Skizze GZT-Nulllinie');
includes(bericht, 'querschnitt-teilung', 'Bericht Skizze Teilung');
includes(bericht, 'querschnitt-durchmesser', 'Bericht Skizze Stabdurchmesser');
includes(bericht, '165 mm', 'Bericht Skizze dx');
includes(bericht, '155 mm', 'Bericht Skizze dy');
includes(bericht, '18,6 mm', 'Bericht Skizze GZT-Nulllinie Wert');
const formelBloecke = [...bericht.matchAll(/<div class="a4-formel-zweizeilig"><div class="a4-formel-symbolisch">\\\(([\s\S]*?)\\\)<\/div><div class="a4-formel-werte">\\\(([\s\S]*?)\\\)<\/div><\/div>/g)];
ok(formelBloecke.length > 0, 'Bericht lange Formeln zweizeilig');
includes(bericht, 'a4-formel-symbolisch">\\(\\sigma_{s,adm}', 'Lange Formel mit symbolischer Zeile');
includes(bericht, 'a4-formel-werte', 'Lange Formel mit Zahlenzeile');
formelBloecke.forEach((block, index) => {
  const links = block[1].split(' = ')[0];
  ok(block[2].startsWith(links + ' = '), 'Zweite Zeile wiederholt linken Ausdruck ' + (index + 1));
});
ok(formelBloecke.every(block => block[2].split(' = ').length >= 3), 'Zweite Zeilen enden mit dem Ergebnis');
ok(!bericht.includes('a4-formel-symbolisch">\\(h_{eff}'), 'Kurze Formel h_eff bleibt einzeilig');
ok(!bericht.includes('a4-formel-symbolisch">\\(d_x ='), 'Kurze Formel d_x bleibt einzeilig');
ok(!bericht.includes('a4-formel-symbolisch">\\(k_c ='), 'Kurze Formel k_c bleibt einzeilig');
ok(!bericht.includes('a4-formel-symbolisch">\\(a_{s,erf}'), 'Kurze Formel a_s,erf bleibt einzeilig');
ok(!bericht.includes('a4-formel-symbolisch">\\(k_d'), 'Kurze Formel k_d bleibt einzeilig');
ok(!bericht.includes('a4-formel-symbolisch">\\(\\varepsilon_1'), 'Kurze Formel epsilon_1 bleibt einzeilig');
ok(!bericht.includes('a4-formel-symbolisch">\\(a_{sw}'), 'Kurze Formel a_sw bleibt einzeilig');

const einzel = Calc.berechneProjekt([Calc.defaultPositionen()[0]], {});
const berichtEinzel = Render.bericht('', einzel.ergebnisse, einzel.total, einzel.global);
ok((berichtEinzel.match(/<article/g) || []).length === 4, 'Einzelbericht 4 Seiten');
includes(berichtEinzel, 'Seite 1 von 4', 'Einzelbericht Footer');
ok((berichtEinzel.match(/class="querschnitt-skizze"/g) || []).length === 1, 'Einzelbericht mit Querschnittsskizze');
includes(berichtEinzel, 'data-mchi="0"', 'Einzelbericht mit M-χ-Diagramm');
includes(berichtEinzel, 'M-χ-Diagramm', 'Einzelbericht GZG Titel');

console.log(`${count - failed}/${count} Prüfungen bestanden`);
process.exit(failed ? 1 : 0);
