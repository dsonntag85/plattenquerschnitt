/*
 * M-χ-Modul nach SIA 262 / Zilch & Zehetmaier — JavaScript-Port der C#-Engine (Sia262.Engine).
 * N_Ed = 0 (reine Biegung). Einheiten wie in der Engine: [mm], [N], [N/mm²], χ intern [1/mm], Ausgabe [1/m].
 * Referenz: docs/m-k-beziehung.md; Tests: tests/m-chi.test.js gegen tests/m-chi-reference.json (C#-Engine).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MChi = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // --- Baustoffkennwerte (BetonMaterialien) ---
  function fck(m) { return 1.5 * m.Fcd; }
  function fcm(m) { return fck(m) + 8; }
  function ecm(m) { return 10000 * Math.pow(fcm(m), 1 / 3); }
  function eceff(m) { return ecm(m) / (1 + m.Phi); }
  function epsSd(m) { return m.Fsd / m.Es; }
  function epsUd(m) {
    if (m.Duktilitaet === 'A') return 0.025;
    if (m.Duktilitaet === 'C') return 0.065;
    return 0.045;
  }
  function epsC1eff(m) { return -0.002 * (1 + m.Phi); }
  var EpsC2d = -0.003;

  // --- Bewehrungslage ---
  function lageD(l, h) { return l.Oben ? l.Abstand : h - l.Abstand; }
  function lageAs(l) { return l.Anzahl * Math.PI * l.Ds * l.Ds / 4; }

  // --- Schritt 1: Zustand I und Rissmoment ---
  function zustandI(b, h, lagen, m) {
    var alphaE = m.Es / eceff(m);
    var ai = b * h;
    var zzaehler = b * h * (h / 2);
    lagen.forEach(function (l) {
      ai += (alphaE - 1) * lageAs(l);
      zzaehler += (alphaE - 1) * lageAs(l) * lageD(l, h);
    });
    var zsi = zzaehler / ai;
    var ii = b * Math.pow(h, 3) / 12 + b * h * Math.pow(h / 2 - zsi, 2);
    lagen.forEach(function (l) {
      ii += (alphaE - 1) * lageAs(l) * Math.pow(lageD(l, h) - zsi, 2);
    });
    var wiu = ii / (h - zsi);
    var sigCs = 0; // Kurzzeit: kein Schwindzwang
    var mcr = (m.Fct - sigCs) * wiu / 1e6;
    var chiIcr = (mcr * 1e6) / (eceff(m) * ii) * 1000;
    return { Ai: ai, Zsi: zsi, Ii: ii, Wiu: wiu, Eceff: eceff(m), Mcr: mcr, ChiIcr: chiIcr };
  }

  // --- Schritt 2: Materialgesetze ---
  function sigmaBeton(epsC, m) {
    if (epsC >= 0) return 0;
    if (epsC <= epsC1eff(m)) return -m.Fcd;
    var ratio = epsC / epsC1eff(m);
    return -m.Fcd * (1 - Math.pow(1 - ratio, 2));
  }
  function sigmaStahl(epsS, m) {
    var esd = epsSd(m);
    if (Math.abs(epsS) <= esd) return m.Es * epsS;
    // Keine Verfestigung (auch in der M-χ-Beziehung): Plateau bei ±f_sd nach der Fliessgrenze.
    return epsS < 0 ? -m.Fsd : m.Fsd;
  }

  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }

  // Schnittgrössenintegration bei gegebener Dehnungsebene
  function schnittgroessenIntegration(b, h, lagen, m, epsOben, epsUnten, lamellen) {
    if (lamellen === undefined) lamellen = 120;
    var dEps = epsUnten - epsOben;
    var chi = dEps / h;
    var x = Math.abs(dEps) < 1e-12
      ? (epsOben < 0 ? h : 0)
      : clamp(h * (-epsOben) / dEps, 0, h);
    var dz = h / lamellen;
    var nInt = 0;
    var mInt = 0;
    for (var k = 0; k < lamellen; k++) {
      var zk = (k + 0.5) * dz;
      var eps = epsOben + chi * zk - m.EpsCs;
      var fc = sigmaBeton(eps, m) * b * dz;
      nInt += fc;
      mInt += fc * (zk - h / 2);
    }
    lagen.forEach(function (l) {
      var d = lageD(l, h);
      var epsS = epsOben + chi * d;
      var fs = (sigmaStahl(epsS, m) - sigmaBeton(epsS, m)) * lageAs(l);
      nInt += fs;
      mInt += fs * (d - h / 2);
    });
    return { Nint: nInt / 1000, Mint: mInt / 1e6, Chi: chi, X: x };
  }

  // --- Schritt 3: Bruchzustand (ULS) ---
  function dehnungen(t, m) {
    var tMitte = 0.5;
    var epsOben, epsUnten, s;
    if (t <= tMitte) {
      s = t / tMitte;
      epsUnten = epsUd(m);
      epsOben = epsUd(m) + (EpsC2d - epsUd(m)) * s;
    } else {
      s = (t - tMitte) / (1 - tMitte);
      epsOben = EpsC2d + (epsC1eff(m) - EpsC2d) * s;
      epsUnten = epsUd(m) + (epsC1eff(m) - epsUd(m)) * s;
    }
    return [epsOben, epsUnten];
  }

  function bruchzustand(b, h, lagen, m, iterationen) {
    if (iterationen === undefined) iterationen = 60;
    var e0 = dehnungen(0, m);
    var sg0 = schnittgroessenIntegration(b, h, lagen, m, e0[0], e0[1]);
    var e1 = dehnungen(1, m);
    var sg1 = schnittgroessenIntegration(b, h, lagen, m, e1[0], e1[1]);
    if (sg0.Nint < 0 || sg1.Nint > 0) throw new Error('N_Ed = 0 liegt ausserhalb des parametriierten Grenzdehnungsbereichs.');
    var tLow = 0, tHigh = 1;
    for (var i = 0; i < iterationen; i++) {
      var t = (tLow + tHigh) / 2;
      var e = dehnungen(t, m);
      var sg = schnittgroessenIntegration(b, h, lagen, m, e[0], e[1]);
      if (sg.Nint > 0) tLow = t; else tHigh = t;
    }
    var tLoesung = (tLow + tHigh) / 2;
    var el = dehnungen(tLoesung, m);
    var erg = schnittgroessenIntegration(b, h, lagen, m, el[0], el[1]);
    return { MRd: erg.Mint, Xu: erg.X, ChiIIu: erg.Chi, T: tLoesung, Nint: erg.Nint, Mint: erg.Mint };
  }

  // Zustand bei gegebener Krümmung: ε_oben per Bisektion so, dass N_int = 0; ε(z) = χ·(z − x)
  function zustandBeiChi(b, h, lagen, m, chi, bisektionsIterationen) {
    function integriere(epsOben) {
      return schnittgroessenIntegration(b, h, lagen, m, epsOben, epsOben + chi * h);
    }
    var low = epsC1eff(m);
    var high = epsUd(m);
    var sgLow = integriere(low);
    var sgHigh = integriere(high);
    var guard = 0;
    while (sgLow.Nint > 0 && guard++ < 200) {
      high = low; sgHigh = sgLow;
      low -= 0.01;
      sgLow = integriere(low);
    }
    guard = 0;
    while (sgHigh.Nint < 0 && guard++ < 200) {
      low = high; sgLow = sgHigh;
      high += 0.01;
      sgHigh = integriere(high);
    }
    for (var j = 0; j < bisektionsIterationen; j++) {
      var mid = (low + high) / 2;
      var sgMid = integriere(mid);
      if (sgMid.Nint > 0) high = mid; else low = mid;
    }
    var epsObenLoesung = (low + high) / 2;
    return { epsOben: epsObenLoesung, sg: integriere(epsObenLoesung) };
  }

  // --- Schritt 4: punktweise M-χ-Kurve und Fliesspunkt ---
  function kurve(b, h, lagen, m, schritte, bisektionsIterationen) {
    if (schritte === undefined) schritte = 50;
    if (bisektionsIterationen === undefined) bisektionsIterationen = 60;
    var bruch = bruchzustand(b, h, lagen, m);
    var chiU = bruch.ChiIIu;
    var dZuege = lagen.filter(function (l) { return !l.Oben; }).map(function (l) { return lageD(l, h); });
    var dZug = dZuege.length ? Math.max.apply(null, dZuege) : NaN;

    var punkte = [];
    var fliess = null;
    for (var i = 0; i <= schritte; i++) {
      var chi = chiU * i / schritte;
      var loesung = zustandBeiChi(b, h, lagen, m, chi, bisektionsIterationen);
      var sgLoesung = loesung.sg;
      punkte.push({ ChiProMeter: chi * 1000, M: sgLoesung.Mint });
      if (fliess === null && !isNaN(dZug)) {
        var epsS = loesung.epsOben + chi * dZug;
        if (epsS >= epsSd(m)) fliess = { ChiProMeter: chi * 1000, M: sgLoesung.Mint };
      }
    }
    return { Punkte: punkte, Fliesspunkt: fliess, Bruch: bruch };
  }

  // --- Schritt 5: Tension Stiffening nach Zilch & Zehetmaier ---
  function mitTensionStiffening(k, zI, m, lagen, h, beta, chiCsI) {
    if (beta === undefined) beta = 1;
    if (chiCsI === undefined) chiCsI = 0;
    function chiM(p) {
      var chiI = (p.M * 1e6) / (eceff(m) * zI.Ii) * 1000 + chiCsI;
      if (p.M <= zI.Mcr) return chiI;
      var zeta = 1 - beta * Math.pow(zI.Mcr / p.M, 2);
      return (1 - zeta) * chiI + zeta * p.ChiProMeter;
    }
    var punkte = k.Punkte.map(function (p) { return { ChiProMeter: chiM(p), M: p.M }; });
    var fliess = k.Fliesspunkt
      ? { ChiProMeter: chiM(k.Fliesspunkt), M: k.Fliesspunkt.M }
      : null;
    var bruchPunkt = punkte[punkte.length - 1];
    var ds = lagen.map(function (l) { return lageD(l, h); });
    var dMax = ds.length ? Math.max.apply(null, ds) : h;
    var chiY = fliess ? fliess.ChiProMeter : NaN;
    var chiU = bruchPunkt.ChiProMeter;
    var mu = chiY > 0 ? chiU / chiY : NaN;
    return {
      Punkte: punkte, Fliesspunkt: fliess, Bruchpunkt: bruchPunkt,
      Mcr: zI.Mcr, ChiCr: zI.ChiIcr,
      My: fliess ? fliess.M : NaN, ChiY: chiY,
      MRd: bruchPunkt.M, ChiU: chiU, Mukappa: mu,
      Xu: k.Bruch.Xu, XuProDmax: k.Bruch.Xu / dMax
    };
  }

  // --- m_Rd,GZG: Moment bei Erreichen von σ_s,ziel über χ und Nulllinie x ---
  function momentBeiStahlspannung(b, h, lagen, m, sigmaSZiel, fSk, bisektionsIterationen) {
    if (bisektionsIterationen === undefined) bisektionsIterationen = 60;
    if (sigmaSZiel <= 0) throw new Error('Ziel-Stahlspannung muss positiv sein.');
    if (fSk !== null && fSk !== undefined) {
      // GZG: Stahl elastisch bis f_sk (γ_s = 1.0), danach Plateau bei f_sk.
      m = { Fcd: m.Fcd, Fct: m.Fct, Fsd: fSk, Es: m.Es, Phi: m.Phi, EpsCs: m.EpsCs, Duktilitaet: 'A' };
    }
    var dZuege = lagen.filter(function (l) { return !l.Oben; }).map(function (l) { return lageD(l, h); });
    if (!dZuege.length) throw new Error('Keine Zugbewehrungslage (Oben = false) vorhanden.');
    var dZug = Math.max.apply(null, dZuege);
    var asZug = 0;
    lagen.forEach(function (l) {
      if (!l.Oben && Math.abs(lageD(l, h) - dZug) < 1e-9) asZug += lageAs(l);
    });

    var bruch = bruchzustand(b, h, lagen, m);
    var chiU = bruch.ChiIIu;

    function zustand(chi) {
      var loesung = zustandBeiChi(b, h, lagen, m, chi, bisektionsIterationen);
      var x = chi > 0 ? -loesung.epsOben / chi : 0; // Nulllinie [mm]: ε(z) = χ·(z − x)
      var epsS = chi * (dZug - x);
      return { SigmaS: sigmaStahl(epsS, m), EpsS: epsS, X: x, Sg: loesung.sg };
    }
    function hebelarm(mKNm, sigmaS) {
      return sigmaS * asZug > 0 ? mKNm * 1e6 / (sigmaS * asZug) : 0;
    }

    var amBruch = zustand(chiU);
    if (sigmaSZiel > amBruch.SigmaS) {
      // σ_s,ziel vor dem Bruch nicht erreicht: Auf M_Rd begrenzen.
      return {
        M: bruch.MRd, ChiProMeter: chiU * 1000, X: amBruch.X,
        SigmaS: amBruch.SigmaS, EpsS: amBruch.EpsS,
        Z: hebelarm(bruch.MRd, amBruch.SigmaS), MRd: bruch.MRd, ZielErreicht: false
      };
    }

    var low = 0, high = chiU;
    for (var i = 0; i < bisektionsIterationen; i++) {
      var mid = (low + high) / 2;
      if (zustand(mid).SigmaS < sigmaSZiel) low = mid; else high = mid;
    }
    var chiLoesung = (low + high) / 2;
    var loesung = zustand(chiLoesung);
    return {
      M: loesung.Sg.Mint, ChiProMeter: chiLoesung * 1000, X: loesung.X,
      SigmaS: loesung.SigmaS, EpsS: loesung.EpsS,
      Z: hebelarm(loesung.Sg.Mint, loesung.SigmaS), MRd: bruch.MRd, ZielErreicht: true
    };
  }

  // --- m_Rd,GZG: elastischer Zustand II mit dreieckiger Beton-Druckzone ---
  // alpha_e = E_s/E_cm, rho = A_s/(b·d);
  // x = d·(sqrt((alpha_e·rho)^2 + 2·alpha_e·rho) - alpha_e·rho), z = d - x/3.
  function gzgZustandIi(b, h, lagen, m, sigmaSZiel) {
    if (sigmaSZiel <= 0) throw new Error('Ziel-Stahlspannung muss positiv sein.');
    var dZuege = lagen.filter(function (l) { return !l.Oben; }).map(function (l) { return lageD(l, h); });
    if (!dZuege.length) throw new Error('Keine Zugbewehrungslage (Oben = false) vorhanden.');
    var dZug = Math.max.apply(null, dZuege);
    var asZug = 0;
    lagen.forEach(function (l) {
      if (!l.Oben && Math.abs(lageD(l, h) - dZug) < 1e-9) asZug += lageAs(l);
    });
    if (!(b > 0) || !(dZug > 0) || !(asZug > 0)) throw new Error('Zustand II benötigt positive Breiten-, Nutzlängen- und Bewehrungswerte.');

    var ecmWert = ecm(m);
    var alphaE = m.Es / ecmWert;
    var rho = asZug / (b * dZug);
    var alphaRho = alphaE * rho;
    var x = dZug * (Math.sqrt(alphaRho * alphaRho + 2 * alphaRho) - alphaRho);
    var z = dZug - x / 3;
    var epsS = sigmaSZiel / m.Es;
    var chi = epsS / (dZug - x);
    var moment = sigmaSZiel * asZug * z / 1e6;
    return {
      M: moment, ChiProMeter: chi * 1000, X: x, SigmaS: sigmaSZiel, EpsS: epsS,
      Z: z, MRd: moment, ZielErreicht: true,
      AlphaE: alphaE, Rho: rho, Ecm: ecmWert, D: dZug, As: asZug
    };
  }

  // --- Hilfsformeln aus Mindestbewehrung / Biegung ---
  function sigmaSAdm(fyk, es, fctm, wNom, ds) {
    return Math.min(fyk, Math.sqrt(9 * es * fctm * wNom / ds));
  }
  function asVorh(ds, s) { return Math.PI * Math.pow(ds / 2, 2) / 100 * (1000 / s); } // [cm²/m]
  function dx(h, cv, ds) { return h - cv - 0.5 * ds; }
  function dy(h, cv, ds) { return h - cv - 1.5 * ds; }

  // --- m_Rd,GZG pro Richtung (Einzelstab-Streifen b = s, Ausgabe auf 1 m umgerechnet) ---
  function mrdGzg(h, cv, ds, s, fcd, fctm, fyk, wNom, zweiteLage, es) {
    if (es === undefined) es = 205000;
    var sigmaSAds = sigmaSAdm(fyk, es, fctm, wNom, ds);
    var d = zweiteLage ? dy(h, cv, ds) : dx(h, cv, ds);
    var lagen = [{ Anzahl: 1, Ds: ds, Abstand: h - d, Oben: false }];
    var mat = { Fcd: fcd, Fct: fctm, Fsd: fyk / 1.15, Es: es, Phi: 0, EpsCs: 0, Duktilitaet: 'B' };
    var r = momentBeiStahlspannung(s, h, lagen, mat, sigmaSAds, fyk);
    r.M = r.M * 1000 / s;
    r.MRd = r.MRd * 1000 / s;
    return r;
  }

  // --- Zustand-II-GZG pro Richtung, Ausgabe auf 1 m Breite umgerechnet ---
  function mrdGzgZustandIi(h, cv, ds, s, fcd, fctm, fyk, wNom, zweiteLage, es) {
    if (es === undefined) es = 205000;
    var sigmaSAds = sigmaSAdm(fyk, es, fctm, wNom, ds);
    var d = zweiteLage ? dy(h, cv, ds) : dx(h, cv, ds);
    var lagen = [{ Anzahl: 1, Ds: ds, Abstand: h - d, Oben: false }];
    var mat = { Fcd: fcd, Fct: fctm, Fsd: fyk, Es: es, Phi: 0, EpsCs: 0, Duktilitaet: 'A' };
    var r = gzgZustandIi(s, h, lagen, mat, sigmaSAds);
    r.M = r.M * 1000 / s;
    r.MRd = r.MRd * 1000 / s;
    r.As = r.As * 1000 / s;
    return r;
  }

  function analyseKurve(b, h, lagen, m) {
    var k = kurve(b, h, lagen, m);
    var zI = zustandI(b, h, lagen, m);
    var erg = mitTensionStiffening(k, zI, m, lagen, h);
    return { kurveNackt: k, ergebnis: erg };
  }

  // --- Vollständige charakteristische GZG-Analyse (Rohwerte für b = s) ---
  function analyseGzg(h, cv, ds, s, fcd, fctm, fyk, wNom, zweiteLage, es) {
    if (es === undefined) es = 205000;
    var sigmaSAds = sigmaSAdm(fyk, es, fctm, wNom, ds);
    var d = zweiteLage ? dy(h, cv, ds) : dx(h, cv, ds);
    var lagen = [{ Anzahl: 1, Ds: ds, Abstand: h - d, Oben: false }];
    var matDesign = { Fcd: fcd, Fct: fctm, Fsd: fyk / 1.15, Es: es, Phi: 0, EpsCs: 0, Duktilitaet: 'B' };
    var matGzg = { Fcd: fcd, Fct: fctm, Fsd: fyk, Es: es, Phi: 0, EpsCs: 0, Duktilitaet: 'A' };
    var analyse = analyseKurve(s, h, lagen, matGzg);
    var gzg = momentBeiStahlspannung(s, h, lagen, matDesign, sigmaSAds, fyk);
    var gzgII = gzgZustandIi(s, h, lagen, matGzg, sigmaSAds);
    return Object.assign({ sigmaSAds: sigmaSAds, d: d, asVorh: asVorh(ds, s) }, analyse, { gzg: gzg, gzgZustandIi: gzgII });
  }

  function analyseGzt(h, cv, ds, s, fcd, fctm, fsd, zweiteLage, es) {
    if (es === undefined) es = 205000;
    if (!(fsd > 0)) throw new Error('Design-Stahlfestigkeit muss positiv sein.');
    var d = zweiteLage ? dy(h, cv, ds) : dx(h, cv, ds);
    var lagen = [{ Anzahl: 1, Ds: ds, Abstand: h - d, Oben: false }];
    var matDesign = { Fcd: fcd, Fct: fctm, Fsd: fsd, Es: es, Phi: 0, EpsCs: 0, Duktilitaet: 'B' };
    var analyse = analyseKurve(s, h, lagen, matDesign);
    return Object.assign({ d: d, asVorh: asVorh(ds, s) }, analyse);
  }

  return {
    zustandI: zustandI,
    sigmaBeton: sigmaBeton,
    sigmaStahl: sigmaStahl,
    schnittgroessenIntegration: schnittgroessenIntegration,
    bruchzustand: bruchzustand,
    kurve: kurve,
    mitTensionStiffening: mitTensionStiffening,
    momentBeiStahlspannung: momentBeiStahlspannung,
    sigmaSAdm: sigmaSAdm,
    asVorh: asVorh,
    dx: dx,
    dy: dy,
    mrdGzg: mrdGzg,
    gzgZustandIi: gzgZustandIi,
    mrdGzgZustandIi: mrdGzgZustandIi,
    analyseGzg: analyseGzg,
    analyseGzt: analyseGzt
  };
});
