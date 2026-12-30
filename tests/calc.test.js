// Tests für den Berechnungskern assets/calc.js gegen die Demo-Referenzwerte P1/P2.
// Aufruf: node tests/calc.test.js
'use strict';
const Calc = require('../assets/calc.js');

let failed = 0, count = 0;
function near(expected, actual, label, tol = 0.01) {
  count++;
  if (Math.abs(expected - actual) > tol) { failed++; console.log(`FAIL ${label}: erwartet ${expected}, erhalten ${actual} (Tol ${tol})`); }
}
function ok(cond, label) { count++; if (!cond) { failed++; console.log(`FAIL ${label}`); } }

// Beton-/Stahlkennwerte
let bw = Calc.betonWerte('C25/30');
near(25, bw.fck, 'C25 fck'); near(16.5, bw.fcd, 'C25 fcd'); near(2.6, bw.fctm, 'C25 fctm');
bw = Calc.betonWerte('C30/37');
near(30, bw.fck, 'C30 fck'); near(20.0, bw.fcd, 'C30 fcd'); near(2.9, bw.fctm, 'C30 fctm');

const g = Calc.GLOBAL_DEFAULT;
const pos = Calc.defaultPositionen();
near(0.7, g.wNom, 'Default Rissbreite: normale Anforderung (0.70 mm)');
ok(pos.every(p => !('ks' in p) && !('ksAktiv' in p)), 'Default ohne kₛ-Felder');

// --- P1 ---
const r1 = Calc.berechnePosition(pos[0], g);
near(5.24, r1.mindest.asVorh, 'P1 asVorh', 0.005);
near(500, r1.mindest.sigmaSAds, 'P1 sigmaSAds (gedeckelt auf fyk)', 0.1);
near(0.909, r1.mindest.ktRiss, 'P1 kt,Riss', 0.001);
near(0.909, r1.mindest.ktFliess, 'P1 kt,Fliess', 0.001);
near(2.36, r1.mindest.fctEffRiss, 'P1 fct,eff,Riss', 0.01);
near(2.36, r1.mindest.fctEffFliess, 'P1 fct,eff,Fliess', 0.01);
near(200, r1.mindest.heff, 'P1 h_eff (zentrischer Zug)');
near(4.73, r1.mindest.asRiss, 'P1 asRiss');
near(4.73, r1.mindest.asFliess, 'P1 asFliess');
near(4.73, r1.mindest.asErf, 'P1 asErf');
near(0.90, r1.mindest.ausnutzung, 'P1 Ausnutzung', 0.01);
near(165, r1.gzt.dx, 'P1 dx'); near(155, r1.gzt.dy, 'P1 dy');
near(158.1, r1.gzt.zx, 'P1 zx', 0.1); near(148.1, r1.gzt.zy, 'P1 zy', 0.1);
near(36.0, r1.gzt.mRdX, 'P1 mRdX', 0.1); near(33.7, r1.gzt.mRdY, 'P1 mRdY', 0.1);
near(35.91, r1.gzg.analyseX.ergebnis.MRd * 1000 / pos[0].s, 'P1 GZT M-χ Designwerte', 0.1);
near(40.571, r1.gzg.x.M, 'P1 mRdGZGx Zustand II', 0.05);
near(39.281, r1.gzg.xMChi.M, 'P1 mRdGZGx M-χ Vergleich', 0.05);
near(30.087, r1.gzg.x.X, 'P1 x Druckzone', 0.01);
near(154.971, r1.gzg.x.Z, 'P1 x Hebelarm', 0.01);
near(38.042, r1.gzg.y.M, 'P1 mRdGZGy Zustand II', 0.05);
near(36.783, r1.gzg.yMChi.M, 'P1 mRdGZGy M-χ Vergleich', 0.05);
near(155, r1.querkraft.d, 'P1 qk d'); near(139.5, r1.querkraft.z, 'P1 qk z');
near(1.2, r1.querkraft.kg, 'P1 kg');
near(0.717, r1.querkraft.kd, 'P1 kd', 0.001);
near(111.1, r1.querkraft.vRdPlatte, 'P1 vRdPlatte', 0.1);
near(0.004122, r1.querkraft.eps1, 'P1 eps1', 0.000001);
near(0.701, r1.querkraft.kc, 'P1 kc', 0.001);
near(806.7, r1.querkraft.vRdc, 'P1 vRdc', 0.5);
near(268.9, r1.querkraft.thirdVRdc, 'P1 1/3 vRdc', 0.2);
near(19.63, r1.querkraft.asw, 'P1 asw', 0.01);
near(119.1, r1.querkraft.vRds, 'P1 vRds', 0.1);
near(10.0, r1.mengen.kubatur, 'P1 Kubatur');
near(82.3, r1.mengen.gehalt, 'P1 Gehalt', 0.05);
near(107.0, r1.mengen.gehalt13, 'P1 Gehalt 1.3', 0.05);
near(823, r1.mengen.tonnage1, 'P1 Tonnage 1.0', 0.5);
near(1070, r1.mengen.tonnage13, 'P1 Tonnage 1.3', 0.5);

// --- P2 ---
const r2 = Calc.berechnePosition(pos[1], g);
near(7.54, r2.mindest.asVorh, 'P2 asVorh', 0.005);
near(500, r2.mindest.sigmaSAds, 'P2 sigmaSAds (gedeckelt auf fyk)', 0.1);
near(0.870, r2.mindest.ktRiss, 'P2 kt,Riss', 0.001);
near(0.870, r2.mindest.ktFliess, 'P2 kt,Fliess', 0.001);
near(2.52, r2.mindest.fctEffRiss, 'P2 fct,eff,Riss', 0.01);
near(2.52, r2.mindest.fctEffFliess, 'P2 fct,eff,Fliess', 0.01);
near(300, r2.mindest.heff, 'P2 h_eff (zentrischer Zug)');
near(7.57, r2.mindest.asRiss, 'P2 asRiss');
near(7.57, r2.mindest.asFliess, 'P2 asFliess');
near(7.57, r2.mindest.asErf, 'P2 asErf');
near(1.00, r2.mindest.ausnutzung, 'P2 Ausnutzung', 0.01);
near(264, r2.gzt.dx, 'P2 dx'); near(252, r2.gzt.dy, 'P2 dy');
near(255.8, r2.gzt.zx, 'P2 zx', 0.1); near(243.8, r2.gzt.zy, 'P2 zy', 0.1);
near(83.9, r2.gzt.mRdX, 'P2 mRdX', 0.1); near(80.0, r2.gzt.mRdY, 'P2 mRdY', 0.1);
near(93.885, r2.gzg.x.M, 'P2 mRdGZGx Zustand II', 0.05);
near(91.744, r2.gzg.xMChi.M, 'P2 mRdGZGx M-χ Vergleich', 0.05);
near(89.503, r2.gzg.y.M, 'P2 mRdGZGy Zustand II', 0.05);
near(87.403, r2.gzg.yMChi.M, 'P2 mRdGZGy M-χ Vergleich', 0.05);
near(252, r2.querkraft.d, 'P2 qk d'); near(226.8, r2.querkraft.z, 'P2 qk z');
near(0.609, r2.querkraft.kd, 'P2 kd', 0.001);
near(153.5, r2.querkraft.vRdPlatte, 'P2 vRdPlatte', 0.1);
// Dynamisch mit C30/37 (f_cd = 20): v_Rd,c = 1589.6 (Demo nutzte irrtümlich C25/30 → 1311.5)
near(1589.6, r2.querkraft.vRdc, 'P2 vRdc (C30/37)', 2.0);
near(193.7, r2.querkraft.vRds, 'P2 vRds', 0.1);
near(6.0, r2.mengen.kubatur, 'P2 Kubatur');
// Geometrisch korrekter Gehalt (4 Lagen): 78.9 kg/m³ (Demo-Wert 98.7 war nicht formelkonform)
near(78.9, r2.mengen.gehalt, 'P2 Gehalt (korrigiert)', 0.05);
near(102.6, r2.mengen.gehalt13, 'P2 Gehalt 1.3', 0.05);
near(473.4, r2.mengen.tonnage1, 'P2 Tonnage 1.0', 0.5);
near(615.6, r2.mengen.tonnage13, 'P2 Tonnage 1.3', 0.5);

// --- Projekt-Totals ---
const proj = Calc.berechneProjekt(pos, g);
near(16.0, proj.total.kubatur, 'Total Kubatur');
near(r1.mengen.tonnage1 + r2.mengen.tonnage1, proj.total.tonnage1, 'Total Tonnage 1.0');
near(r1.mengen.tonnage13 + r2.mengen.tonnage13, proj.total.tonnage13, 'Total Tonnage 1.3');
const mengenCsv = Calc.mengentabelleCsv(proj);
ok(mengenCsv.charCodeAt(0) === 0xFEFF, 'CSV UTF-8 BOM');
ok(mengenCsv.includes('Pos. / Bauteil'), 'CSV Kopfzeile');
ok(mengenCsv.includes('Decke EG') && mengenCsv.includes('Fundamente'), 'CSV Positionen');
ok(mengenCsv.includes('Total') && mengenCsv.includes('16,00'), 'CSV Total');
ok(mengenCsv.includes('\r\n'), 'CSV Zeilenumbrüche');

// --- JSON-Speicherung (Roundtrip und Validierung) ---
const json = Calc.projektToJson('Testprojekt', pos, g);
const loaded = Calc.projektAusJson(json);
ok(loaded.name === 'Testprojekt', 'JSON Name');
near(pos[0].h, loaded.positionen[0].h, 'JSON P1 h');
let threw = false;
try { Calc.projektAusJson('{"schema":"falsch"}'); } catch (e) { threw = true; }
ok(threw, 'JSON ungültiges Schema wird abgelehnt');

// --- Validierung ---
let check = Calc.validiereProjekt('Test', pos, g);
ok(check.ok === true && check.errors.length === 0, 'Validierung: Defaults gültig');

const posUngueltig = JSON.parse(JSON.stringify(pos));
posUngueltig[0].s = 0;
check = Calc.validiereProjekt('Test', posUngueltig, g);
ok(check.ok === false, 'Validierung: s = 0 ungültig');
ok(check.errors.some(e => e.includes('Teilung')), 'Validierung: Fehlermeldung Teilung');

const posAlt = JSON.parse(JSON.stringify(pos));
posAlt[0].ksAktiv = true;
posAlt[0].ks = 0.5;
check = Calc.validiereProjekt('Test', posAlt, g);
ok(check.ok === true, 'Validierung: alte kₛ-Felder ohne Wirkung');

check = Calc.validiereProjekt('Test', pos, Object.assign({}, g, { wNom: 0 }));
ok(check.ok === false && check.errors.some(e => e.includes('wₙₒₘ')), 'Validierung: wₙₒₘ = 0 ungültig');

check = Calc.validiereProjekt('Test', pos, Object.assign({}, g, { alpha: 120 }));
ok(check.ok === false && check.errors.some(e => e.includes('α')), 'Validierung: alpha > 90 ungültig');

check = Calc.validiereProjekt('Test', [], g);
ok(check.ok === false, 'Validierung: keine Positionen ungültig');

ok(Calc.dateinameFuerProjekt('Decke EG') === 'Decke EG.json', 'Dateiname mit Name');
ok(Calc.dateinameFuerProjekt('') === 'projekt.json', 'Dateiname Fallback');
ok(!/[\\/:*?"<>|]/.test(Calc.dateinameFuerProjekt('a/b:c')), 'Dateiname bereinigt');

let threw2 = false, msg2 = '';
try { Calc.projektAusJson(Calc.projektToJson('X', posUngueltig, g)); } catch (e) { threw2 = true; msg2 = e.message; }
ok(threw2 && msg2.includes('Teilung'), 'JSON-Laden: ungültige Werte mit Meldung abgelehnt');

// --- Schweizer Standard-Stabdurchmesser ---
const posDs = JSON.parse(JSON.stringify(pos));
posDs[0].ds = 15;
check = Calc.validiereProjekt('Test', posDs, g);
ok(check.ok === false && check.errors.some(e => e.includes('Standardmasse')), 'Validierung: Nicht-Standard-Φ ungültig');
posDs[0].ds = 14;
check = Calc.validiereProjekt('Test', posDs, g);
ok(check.ok === true, 'Validierung: Φ = 14 (Standard) gültig');
ok(Calc.STABDUESCHMESSER.join(',') === '8,10,12,14,16,18,20,22,26,30', 'Standardmasse Liste');

console.log(`${count - failed}/${count} Prüfungen bestanden`);
process.exit(failed ? 1 : 0);
