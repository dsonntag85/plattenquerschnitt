// Tests für den JS-Port des M-χ-Moduls (assets/m-chi.js) und die SVG-Darstellung (assets/m-chi-diagram.js).
// Referenzwerte: tests/m-chi-reference.json, erzeugt mit der C#-Engine (Sia262.Engine, Branch vibe/engine-grundgeruest).
// Aufruf: node tests/m-chi.test.js
'use strict';
const fs = require('fs');
const path = require('path');
const MChi = require('../assets/m-chi.js');
const MChiDiagram = require('../assets/m-chi-diagram.js');
const ref = JSON.parse(fs.readFileSync(path.join(__dirname, 'm-chi-reference.json'), 'utf8'));

let failed = 0, count = 0;
function near(expected, actual, label, relTol = 1e-7) {
  count++;
  const tol = relTol * Math.max(1, Math.abs(expected));
  if (Math.abs(expected - actual) > tol) { failed++; console.log(`FAIL ${label}: erwartet ${expected}, erhalten ${actual}`); }
}
function ok(cond, label) { count++; if (!cond) { failed++; console.log(`FAIL ${label}`); } }

for (const r of ref) {
  const a = MChi.analyseGzg(r.h, r.cv, r.ds, r.s, r.fcd, r.fctm, r.fyk, r.wNom, r.zweiteLage);
  const f = 1000 / r.s;
  const tag = r.pos;
  near(r.sigmaSAds, a.sigmaSAds, tag + ' sigmaSAds');
  near(r.d, a.d, tag + ' d');
  near(r.asVorh, a.asVorh, tag + ' asVorh');
  near(r.mcr, a.ergebnis.Mcr * f, tag + ' Mcr');
  near(r.chiCr, a.ergebnis.ChiCr, tag + ' chiCr');
  near(r.my, a.ergebnis.My * f, tag + ' My');
  near(r.chiY, a.ergebnis.ChiY, tag + ' chiY');
  near(r.mRd, a.ergebnis.MRd * f, tag + ' MRd');
  near(r.chiU, a.ergebnis.ChiU, tag + ' chiU');
  near(r.xu, a.ergebnis.Xu, tag + ' Xu');
  near(r.gzgM, a.gzg.M * f, tag + ' gzgM');
  near(r.gzgChi, a.gzg.ChiProMeter, tag + ' gzgChi');
  near(r.gzgX, a.gzg.X, tag + ' gzgX');
  near(r.gzgSigmaS, a.gzg.SigmaS, tag + ' gzgSigmaS');
  near(r.gzgEpsS, a.gzg.EpsS, tag + ' gzgEpsS');
  near(r.gzgZ, a.gzg.Z, tag + ' gzgZ');
  near(r.gzgMRd, a.gzg.MRd * f, tag + ' gzgMRd');
  ok(r.gzgZielErreicht === a.gzg.ZielErreicht, tag + ' ZielErreicht');
  const nackt = a.kurveNackt.Punkte;
  const gem = a.ergebnis.Punkte;
  ok(nackt.length === r.kurveNackt.length, tag + ' nackt Laenge');
  ok(gem.length === r.kurveGemaessigt.length, tag + ' gemaessigt Laenge');
  for (let i = 0; i < r.kurveNackt.length; i++) {
    near(r.kurveNackt[i][0], nackt[i].ChiProMeter, `${tag} nackt[${i}].chi`);
    near(r.kurveNackt[i][1], nackt[i].M * f, `${tag} nackt[${i}].M`);
    near(r.kurveGemaessigt[i][0], gem[i].ChiProMeter, `${tag} gemaessigt[${i}].chi`);
    near(r.kurveGemaessigt[i][1], gem[i].M * f, `${tag} gemaessigt[${i}].M`);
  }
  const g = MChi.mrdGzg(r.h, r.cv, r.ds, r.s, r.fcd, r.fctm, r.fyk, r.wNom, r.zweiteLage);
  near(r.gzgM, g.M, tag + ' mrdGzg.M');
  near(r.gzgZ, g.Z, tag + ' mrdGzg.Z');

  const svg = MChiDiagram.svg(a, { s: r.s, titel: r.pos, gzt: 40 });
  ok(svg.includes('<svg') && svg.includes('</svg>'), tag + ' SVG gueltig');
  ['Rd,GZG</tspan>', 'stroke-dasharray', 'M [kNm/m]', 'χ [1/m]'].forEach(function (l) {
    ok(svg.includes(l), tag + ' SVG enthaelt ' + l);
  });
  ok(!svg.includes('Rd,GZT</tspan>'), tag + ' SVG ohne GZT-Text');
  ok(svg.split('<circle').length - 1 === 0, tag + ' SVG ohne Markerpunkte');
  ok(!svg.includes('Rd,GZG,M-χ'), tag + ' SVG ohne alten M-χ-GZG-Wert');
  const kenn = MChiDiagram.kennwerte(a, r.s, { gzt: 40 });
  ok(kenn.includes('m<sub>Rd,GZG</sub>'), tag + ' Kennwerte GZG');
  ok(kenn.includes('m<sub>Rd,GZT</sub>'), tag + ' Kennwerte GZT');
  ok(!kenn.includes('(M-χ)'), tag + ' Kennwerte ohne M-χ-GZG-Wert');
}

const design = MChi.analyseGzt(200, 30, 10, 150, 16.5, 2.6, 435, false);
near(35.91, design.ergebnis.MRd * 1000 / 150, 'GZT M-χ Designwerte MRd', 0.001);
near(design.kurveNackt.Bruch.MRd, design.ergebnis.MRd, 'GZT M-χ Endwert mit Tension Stiffening');
const designSvg = MChiDiagram.svg(design, { s: 150, titel: 'GZT Design', gzt: 36 });
ok(!designSvg.includes('Rd,GZG'), 'GZT Diagramm ohne GZG-Wert');
ok(!designSvg.includes('Rd,GZT'), 'GZT Diagramm ohne GZT-Text');
ok(designSvg.includes('stroke="#d97706"'), 'GZT Diagramm mit Referenzlinie');
ok(designSvg.includes('M-χ (mit Tension stiffening)'), 'Diagramm Legende mit Tension stiffening');
ok(designSvg.includes('M-χ (nur Zustand II)'), 'Diagramm Legende nur Zustand II');
const designKenn = MChiDiagram.kennwerte(design, 150, { gzt: 36 });
ok(!designKenn.includes('GZG') && !designKenn.includes('σ'), 'GZT Kennwerte ohne GZG-Werte');
ok(designKenn.includes('m<sub>Rd,GZT</sub>'), 'GZT Kennwerte mit GZT');

const punkte = design.ergebnis.Punkte;
const p0 = punkte[10], p1 = punkte[11];
const chiMitte = (p0.ChiProMeter + p1.ChiProMeter) / 2;
near((p0.M + p1.M) / 2, MChiDiagram.momentBeiChi(punkte, chiMitte), 'GZG Punkt: Moment durch Interpolation');
ok(MChiDiagram.momentBeiChi(punkte, -1) === null, 'GZG Punkt ausserhalb der Kurve wird ignoriert');
const punktSvg = MChiDiagram.svg(design, { s: 150, titel: 'GZG Punkt', gzt: 36, gzgPunkt: { ChiProMeter: chiMitte } });
ok(punktSvg.includes('class="gzg-punkt"'), 'Diagramm mit informativem GZG-Punkt');
ok(punktSvg.includes('χ<tspan'), 'GZG Krümmung mit chi-Symbol');
ok(!punktSvg.includes('M ='), 'GZG Diagramm ohne numerischen Moment');
const gzgGruppe = (punktSvg.match(/<g class="gzg-punkt">[\s\S]*?<\/g>/) || [''])[0];
ok((gzgGruppe.match(/<line/g) || []).length === 1, 'GZG Annotation nur mit vertikaler Fuehrung');
ok(gzgGruppe.includes('text-anchor="middle"') && gzgGruppe.includes('1/m'), 'GZG Krümmung an der x-Achse');
ok(!punktSvg.includes('Rd,GZG'), 'GZG-Punkt ohne GZG-Widerstandslinie');

// Referenz aus der hochgeladenen Skizze: As = 804 mm², b = 1000 mm, d = 197 mm, Ecm = 31000 MPa.
const iiDs = Math.sqrt(804 * 4 / Math.PI);
const iiFcm = Math.pow(31000 / 10000, 3);
const ii = MChi.gzgZustandIi(1000, 250, [
  { Anzahl: 1, Ds: iiDs, Abstand: 53, Oben: false }
], { Fcd: (iiFcm - 8) / 1.5, Fct: 2.6, Fsd: 435, Es: 205000, Phi: 0, EpsCs: 0, Duktilitaet: 'A' }, 435);
near(6.61, ii.AlphaE, 'Zustand II Skizze alpha_e', 0.001);
near(0.00408, ii.Rho, 'Zustand II Skizze rho', 0.0001);
near(40.8, ii.X, 'Zustand II Skizze x', 0.001);
near(183.4, ii.Z, 'Zustand II Skizze z', 0.001);
near(64.147, ii.M, 'Zustand II Skizze Moment', 0.0001);

console.log(`${count - failed}/${count} Pruefungen bestanden`);
process.exit(failed ? 1 : 0);
