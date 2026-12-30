/*
 * Berechnungskern für den Plattenbemesser (SIA 262:2025) — reine Funktionen ohne DOM.
 * Abhängigkeit: assets/m-chi.js (M-χ-Analyse und Zustand-II-GZG).
 * Referenzwerte: Demo-Positionen P1/P2 aus dem UX-Prototyp; Tests: tests/calc.test.js.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./m-chi.js'));
  else root.Calc = factory(root.MChi);
})(typeof self !== 'undefined' ? self : this, function (MChi) {
  'use strict';

  var ES = 205000;

  // Schweizer Standard-Stabdurchmesser [mm]
  var STABDUESCHMESSER = [8, 10, 12, 14, 16, 18, 20, 22, 26, 30];

  var BETON = {
    'C20/25': 20, 'C25/30': 25, 'C30/37': 30, 'C35/45': 35,
    'C40/50': 40, 'C45/55': 45, 'C50/60': 50
  };

  var STAHL = {
    B500A: { fyk: 500, fsd: 435 },
    B500B: { fyk: 500, fsd: 435 },
    B500C: { fyk: 500, fsd: 435 }
  };

  var GLOBAL_DEFAULT = {
    cvO: 30, cvU: 30, wNom: 0.7, stahl: 'B500B', alpha: 45, dMax: 32
  };

  function round(v, digits) {
    var f = Math.pow(10, digits);
    return Math.round(v * f) / f;
  }

  // Betonkennwerte: f_cd = f_ck/1.5 (gerundet auf 0.5), f_ctm = 0.3·f_ck^(2/3) (gerundet auf 0.1)
  // Reproduziert die Prototyp-Werte C25/30 → 16.5/2.6 und C30/37 → 20.0/2.9.
  function betonWerte(beton) {
    var fck = BETON[beton];
    if (!fck) throw new Error('Unbekannter Beton: ' + beton);
    return {
      fck: fck,
      fcd: Math.round(fck / 1.5 * 2) / 2,
      fctm: Math.round(0.3 * Math.pow(fck, 2 / 3) * 10) / 10
    };
  }

  function stahlWerte(name) {
    return STAHL[name] || STAHL.B500B;
  }

  // --- Mindestbewehrung für zentrischen Zug (GZG, Rissbreitenbegrenzung) ---
  // SIA 262:2025 4.4.1.3: f_ct,eff = k_t·f_ctm; k_t = 1/(1+0.5·t), t in m.
  // 4.4.2.3.7: zentrischer Zug max. 500 mm wirksame Zugzone, gilt auch für k_t.
  // Gl. (102): σ_s,adm = √(9·E_s·f_ctm·w_nom/Ø_s) ≤ f_yk.
  // Berechnung pro Richtung (gesamter Querschnitt, 2 Lagen: unten + oben);
  // durch 2 für eine Lage – Vergleich mit a_s,vorh pro Lage.
  function mindestbewehrung(p, g, bw, st) {
    var asVorh = MChi.asVorh(p.ds, p.s);
    var sigmaSAds = MChi.sigmaSAdm(st.fyk, ES, bw.fctm, g.wNom, p.ds);
    var ktRiss = 1 / (1 + 0.5 * Math.min(p.h, 500) / 1000); // t = min(h;500 mm)
    var ktFliess = 1 / (1 + 0.5 * p.h / 1000);              // t = h (Gesamtquerschnitt)
    var fctEffRiss = ktRiss * bw.fctm;
    var fctEffFliess = ktFliess * bw.fctm;
    var heff = Math.min(p.h, 500);                          // wirksame Zugzone zentrischer Zug
    var asRiss = (fctEffRiss / sigmaSAds) * heff * 10 / 2;
    var asFliess = (fctEffFliess / st.fyk) * p.h * 10 / 2;
    var asErf = Math.max(asRiss, asFliess);
    return {
      asVorh: asVorh, sigmaSAds: sigmaSAds,
      ktRiss: ktRiss, ktFliess: ktFliess,
      fctEffRiss: fctEffRiss, fctEffFliess: fctEffFliess,
      heff: heff, asRiss: asRiss, asFliess: asFliess, asErf: asErf,
      ausnutzung: asVorh > 0 ? asErf / asVorh : NaN
    };
  }

  // --- Biegung GZT ---
  function biegungGzt(p, g, bw, st, mb) {
    var dx = p.h - g.cvU - 0.5 * p.ds;
    var dy = p.h - g.cvU - 1.5 * p.ds;
    var as100 = mb.asVorh * 100;
    var zx = dx - 0.5 * (as100 * st.fsd / (1000 * bw.fcd));
    var zy = dy - 0.5 * (as100 * st.fsd / (1000 * bw.fcd));
    return {
      dx: dx, dy: dy, zx: zx, zy: zy,
      mRdX: as100 * st.fsd * zx / 1e6,
      mRdY: as100 * st.fsd * zy / 1e6
    };
  }

  // --- Biegung GZG: Zustand II als Hauptwert; GZT-M-χ für Diagramm ---
  function biegungGzg(p, g, bw, st) {
    var ax = MChi.analyseGzg(p.h, g.cvU, p.ds, p.s, bw.fcd, bw.fctm, st.fyk, g.wNom, false, ES);
    var ay = MChi.analyseGzg(p.h, g.cvU, p.ds, p.s, bw.fcd, bw.fctm, st.fyk, g.wNom, true, ES);
    var gx = MChi.analyseGzt(p.h, g.cvU, p.ds, p.s, bw.fcd, bw.fctm, st.fsd, false, ES);
    var gy = MChi.analyseGzt(p.h, g.cvU, p.ds, p.s, bw.fcd, bw.fctm, st.fsd, true, ES);
    var f = 1000 / p.s;
    function skaliert(res) {
      return Object.assign({}, res, { M: res.M * f, MRd: res.MRd * f, As: res.As === undefined ? undefined : res.As * f });
    }
    return {
      sigmaSAds: ax.sigmaSAds,
      x: skaliert(ax.gzgZustandIi), y: skaliert(ay.gzgZustandIi),
      xMChi: skaliert(ax.gzg), yMChi: skaliert(ay.gzg),
      analyseX: gx, analyseY: gy
    };
  }

  // --- Querkraftwiderstand GZT ---
  function querkraft(p, g, bw, st) {
    var d = p.h - g.cvU - 1.5 * p.ds;
    var z = 0.9 * d;
    var kg = Math.max(1.2, 48 / (16 + g.dMax * Math.pow(60 / bw.fck, 2)));
    var kd = 1 / (1 + (st.fsd / ES) * d * kg);
    var vRdPlatte = kd * 1.0 * d;
    var epsX = 0.5 * st.fsd / ES;
    var cot = 1 / Math.tan(g.alpha * Math.PI / 180);
    var eps1 = epsX + (epsX + 0.002) * cot * cot;
    var kc = 1 / (1.2 + 55 * eps1);
    var alphaRad = g.alpha * Math.PI / 180;
    var vRdc = kc * bw.fcd * z * Math.sin(alphaRad) * Math.cos(alphaRad);
    var asw = Math.PI * Math.pow(p.phiW / 2, 2) / 100 * (1000 / p.sw) * (1000 / p.sw);
    var vRds = asw * 100 * z * st.fsd * cot / 1e6;
    return {
      d: d, z: z, kg: kg, kd: kd, vRdPlatte: vRdPlatte,
      eps1: eps1, kc: kc, vRdc: vRdc, thirdVRdc: vRdc / 3,
      asw: asw, vRds: vRds
    };
  }

  // --- Mengen: Kubatur und Stahltonnage ---
  // Bewehrungsgehalt aus 4 Lagen (x/y × 1./2. Lage): gehalt = 4·a_s,vorh·785/h [kg/m³].
  // a_s,vorh wird auf 2 Dezimalen gerundet (wie im Prototype dargestellt).
  function mengen(p, mb) {
    var kubatur = p.flaeche * p.h / 1000;
    var gehalt = round(4 * round(mb.asVorh, 2) * 785 / p.h, 1);
    var gehalt13 = round(gehalt * 1.3, 1);
    return {
      kubatur: kubatur, gehalt: gehalt, gehalt13: gehalt13,
      tonnage1: gehalt * kubatur, tonnage13: gehalt13 * kubatur
    };
  }

  // --- Gesamtberechnung einer Position ---
  function berechnePosition(p, g) {
    var bw = betonWerte(p.beton);
    var st = stahlWerte(g.stahl);
    var mb = mindestbewehrung(p, g, bw, st);
    return {
      position: p, global: g, beton: bw, stahl: st,
      mindest: mb, gzt: biegungGzt(p, g, bw, st, mb),
      gzg: biegungGzg(p, g, bw, st), querkraft: querkraft(p, g, bw, st),
      mengen: mengen(p, mb)
    };
  }

  function berechneProjekt(positionen, g) {
    var globale = Object.assign({}, GLOBAL_DEFAULT, g || {});
    var ergebnisse = positionen.map(function (p) { return berechnePosition(p, globale); });
    var total = { kubatur: 0, tonnage1: 0, tonnage13: 0 };
    ergebnisse.forEach(function (r) {
      total.kubatur += r.mengen.kubatur;
      total.tonnage1 += r.mengen.tonnage1;
      total.tonnage13 += r.mengen.tonnage13;
    });
    return { ergebnisse: ergebnisse, total: total, global: globale };
  }

  function csvWert(wert) {
    return '"' + String(wert).replace(/"/g, '""') + '"';
  }

  function csvZahl(wert, digits) {
    return csvWert(Number(wert).toFixed(digits).replace('.', ','));
  }

  function mengentabelleCsv(projekt) {
    var kopf = [
      'Pos. / Bauteil', 'h [mm]', 'Betongüte', 'Bewehrung',
      'Bewehrungsgehalt 1.0-fach [kg/m³]', 'Bewehrungsgehalt 1.3-fach [kg/m³]',
      'Fläche [m²]', 'Betonkubatur [m³]', 'Tonnage 1.0-fach [kg]', 'Tonnage 1.3-fach [kg]'
    ];
    var zeilen = [kopf.map(csvWert).join(';')];
    projekt.ergebnisse.forEach(function (r) {
      var p = r.position, m = r.mengen;
      zeilen.push([
        csvWert(p.name), csvWert(p.h), csvWert(p.beton), csvWert('Φ' + p.ds + '/' + p.s),
        csvZahl(m.gehalt, 1), csvZahl(m.gehalt13, 1), csvZahl(p.flaeche, 1),
        csvZahl(m.kubatur, 2), csvZahl(Math.round(m.tonnage1), 0), csvZahl(Math.round(m.tonnage13), 0)
      ].join(';'));
    });
    zeilen.push([
      csvWert('Total'), csvWert(''), csvWert(''), csvWert(''), csvWert(''), csvWert(''), csvWert(''),
      csvZahl(projekt.total.kubatur, 2), csvZahl(Math.round(projekt.total.tonnage1), 0), csvZahl(Math.round(projekt.total.tonnage13), 0)
    ].join(';'));
    return '\ufeff' + zeilen.join('\r\n');
  }

  // --- Projekt-Datenmodell für JSON-Speicherung (nur Eingaben) ---
  function defaultPositionen() {
    return [
      { name: 'Decke EG', h: 200, beton: 'C25/30', ds: 10, s: 150, flaeche: 50, phiW: 10, sw: 200 },
      { name: 'Fundamente', h: 300, beton: 'C30/37', ds: 12, s: 150, flaeche: 20, phiW: 10, sw: 200 }
    ];
  }

  // --- Validierung: nur vollständige und gültige Eingaben ---
  function validierePosition(p, index) {
    var fehler = [];
    var praefix = 'Position ' + (index + 1) + (p && p.name ? ' (' + p.name + ')' : '') + ': ';
    if (!p || typeof p !== 'object') return [praefix + 'Ungültige Position.'];
    if (!BETON[p.beton]) fehler.push(praefix + 'Beton ist ungültig.');
    if (typeof p.h !== 'number' || !isFinite(p.h) || p.h <= 0) fehler.push(praefix + 'Dicke h muss grösser als 0 sein.');
    if (typeof p.ds !== 'number' || !STABDUESCHMESSER.includes(p.ds)) fehler.push(praefix + 'Stabdurchmesser Φ muss eines der schweizer Standardmasse sein (' + STABDUESCHMESSER.join(', ') + ' mm).');
    if (typeof p.s !== 'number' || !isFinite(p.s) || p.s <= 0) fehler.push(praefix + 'Teilung s muss grösser als 0 sein.');
    if (typeof p.phiW !== 'number' || !STABDUESCHMESSER.includes(p.phiW)) fehler.push(praefix + 'Bügeldurchmesser muss eines der schweizer Standardmasse sein (' + STABDUESCHMESSER.join(', ') + ' mm).');
    if (typeof p.sw !== 'number' || !isFinite(p.sw) || p.sw <= 0) fehler.push(praefix + 'Bügelteilung muss grösser als 0 sein.');
    if (typeof p.flaeche !== 'number' || !isFinite(p.flaeche) || p.flaeche < 0) fehler.push(praefix + 'Fläche muss 0 oder grösser sein.');
    return fehler;
  }

  function validiereGlobal(g) {
    var fehler = [];
    if (typeof g.cvO !== 'number' || !isFinite(g.cvO) || g.cvO < 0) fehler.push('Betondeckung cᵥ,ₒ muss 0 oder grösser sein.');
    if (typeof g.cvU !== 'number' || !isFinite(g.cvU) || g.cvU < 0) fehler.push('Betondeckung cᵥ,ᵤ muss 0 oder grösser sein.');
    if (typeof g.wNom !== 'number' || !isFinite(g.wNom) || g.wNom <= 0) fehler.push('Rissbreite wₙₒₘ muss grösser als 0 sein.');
    if (!STAHL[g.stahl]) fehler.push('Bewehrungsstahl ist ungültig.');
    if (typeof g.alpha !== 'number' || !isFinite(g.alpha) || g.alpha <= 0 || g.alpha > 90) fehler.push('Druckfeldneigung α muss zwischen 0 und 90° liegen.');
    if (typeof g.dMax !== 'number' || !isFinite(g.dMax) || g.dMax <= 0) fehler.push('Grösstkorn Dₘₐₓ muss grösser als 0 sein.');
    return fehler;
  }

  function validiereProjekt(name, positionen, global) {
    var g = Object.assign({}, GLOBAL_DEFAULT, global || {});
    var fehler = validiereGlobal(g);
    if (!Array.isArray(positionen) || positionen.length === 0) {
      fehler.push('Mindestens eine Position ist erforderlich.');
    } else {
      positionen.forEach(function (p, i) {
        fehler = fehler.concat(validierePosition(p, i));
      });
    }
    return { ok: fehler.length === 0, errors: fehler };
  }

  function dateinameFuerProjekt(name) {
    var basis = String(name || '').trim().replace(/[\\/:*?"<>|]/g, '_');
    if (!basis) basis = 'projekt';
    return basis + '.json';
  }

  function projektToJson(projektName, positionen, global) {
    return JSON.stringify({
      schema: 'plattenquerschnitt/projekt@1',
      name: projektName || '',
      global: Object.assign({}, GLOBAL_DEFAULT, global || {}),
      positionen: positionen
    }, null, 2);
  }

  function projektAusJson(json) {
    var data = JSON.parse(json);
    if (!data || data.schema !== 'plattenquerschnitt/projekt@1' || !Array.isArray(data.positionen)) {
      throw new Error('Ungültige Projektdatei (Schema erwartet: plattenquerschnitt/projekt@1)');
    }
    var positionen = data.positionen.map(function (p) {
      if (!p || typeof p !== 'object') throw new Error('Ungültige Position in Projektdatei.');
      return {
        name: String(p.name || ''), h: p.h, beton: p.beton, ds: p.ds, s: p.s,
        flaeche: typeof p.flaeche === 'number' ? p.flaeche : 0,
        phiW: typeof p.phiW === 'number' ? p.phiW : 10,
        sw: typeof p.sw === 'number' ? p.sw : 200
      };
    });
    var global = Object.assign({}, GLOBAL_DEFAULT, data.global || {});
    var check = validiereProjekt(data.name, positionen, global);
    if (!check.ok) throw new Error('Ungültige Projektdatei:\n' + check.errors.join('\n'));
    return { name: String(data.name || ''), global: global, positionen: positionen };
  }

  return {
    ES: ES, BETON: BETON, STAHL: STAHL, GLOBAL_DEFAULT: GLOBAL_DEFAULT,
    STABDUESCHMESSER: STABDUESCHMESSER,
    betonWerte: betonWerte, stahlWerte: stahlWerte,
    mindestbewehrung: mindestbewehrung, biegungGzt: biegungGzt,
    biegungGzg: biegungGzg, querkraft: querkraft, mengen: mengen, mengentabelleCsv: mengentabelleCsv,
    berechnePosition: berechnePosition, berechneProjekt: berechneProjekt,
    defaultPositionen: defaultPositionen,
    projektToJson: projektToJson, projektAusJson: projektAusJson,
    validierePosition: validierePosition, validiereGlobal: validiereGlobal,
    validiereProjekt: validiereProjekt, dateinameFuerProjekt: dateinameFuerProjekt,
    round: round
  };
});
