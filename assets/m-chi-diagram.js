/*
 * SVG-Diagramm der M-χ-Kurve für den UX-Prototyp und den Statikbericht (PDF).
 * Dependency-frei; erwartet ein Analyse-Objekt aus assets/m-chi.js (analyseGzg oder analyseGzt).
 * Zeigt: gemittelte Kurve mit Tension Stiffening, nackte χ_II-Kurve (gestrichelt),
 * Zusätzlich GZT-Referenzlinie und optional einen informativen GZG-Punkt mit χ_GZG und interpoliertem Moment.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MChiDiagram = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var RAND_LINKS = 70, RAND_RECHTS = 20, RAND_OBEN = 46, RAND_UNTEN = 56;

  function f(v) { return v.toFixed(3); } // SVG immer mit Punkt als Dezimaltrennzeichen
  function f1(v) { return v.toFixed(1); }
  function escapeXml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  // SVG-Tiefstellung: Basis + tspan mit relativer Basislinienverschiebung
  function svgSub(basis, tief) { return basis + '<tspan dy="3" font-size="9">' + tief + '</tspan>'; }

  function momentBeiChi(punkte, chi) {
    if (!punkte || !punkte.length || !isFinite(chi)) return null;
    if (chi < punkte[0].ChiProMeter || chi > punkte[punkte.length - 1].ChiProMeter) return null;
    for (var i = 1; i < punkte.length; i++) {
      var p1 = punkte[i];
      if (chi <= p1.ChiProMeter) {
        var p0 = punkte[i - 1];
        var dz = p1.ChiProMeter - p0.ChiProMeter;
        if (Math.abs(dz) < 1e-12) return p1.M;
        var t = (chi - p0.ChiProMeter) / dz;
        return p0.M + t * (p1.M - p0.M);
      }
    }
    return punkte[punkte.length - 1].M;
  }

  // analyse: Resultat von MChi.analyseGzg; opt: {breite, hoehe, titel, s, gzt [kNm/m], gzgPunkt}
  function svg(a, opt) {
    opt = opt || {};
    var breite = opt.breite || 640;
    var hoehe = opt.hoehe || 420;
    var titel = opt.titel || 'M-χ-Beziehung';
    var s = opt.s || 150;
    var mFaktor = 1000 / s; // Momente von b = s auf 1 m umrechnen [kNm/m]

    var erg = a.ergebnis;
    var nackt = a.kurveNackt.Punkte;
    var gemaessigt = erg.Punkte;
    var gzg = a.gzgZustandIi || a.gzg || null;
    var gzt = typeof opt.gzt === 'number' && isFinite(opt.gzt) ? opt.gzt / mFaktor : null;
    var gzgPunkt = opt.gzgPunkt || null;
    var mGzgPunkt = gzgPunkt ? momentBeiChi(gemaessigt, gzgPunkt.ChiProMeter) : null;

    var plotW = breite - RAND_LINKS - RAND_RECHTS;
    var plotH = hoehe - RAND_OBEN - RAND_UNTEN;

    var maxChi = Math.max.apply(null,
      nackt.map(function (p) { return p.ChiProMeter; })
        .concat(gemaessigt.map(function (p) { return p.ChiProMeter; }))
        .concat([erg.ChiU]).concat(gzg ? [gzg.ChiProMeter] : [])
        .concat(gzgPunkt && mGzgPunkt !== null ? [gzgPunkt.ChiProMeter] : []));
    if (!(maxChi > 0)) maxChi = 1;
    maxChi *= 1.05;

    var maxMRoh = Math.max.apply(null,
      nackt.map(function (p) { return p.M; })
        .concat(gemaessigt.map(function (p) { return p.M; }))
        .concat([erg.MRd, erg.Mcr]).concat(gzg ? [gzg.M] : [])
        .concat(gzgPunkt && mGzgPunkt !== null ? [mGzgPunkt] : [])
        .concat(gzt === null ? [] : [gzt]));
    var maxM = maxMRoh * mFaktor * 1.05;
    if (!(maxM > 0)) maxM = 1;

    function X(chi) { return RAND_LINKS + chi / maxChi * plotW; }
    function YSkaliert(mSkaliert) { return RAND_OBEN + plotH - mSkaliert / maxM * plotH; }
    function Y(m) { return YSkaliert(m * mFaktor); }

    var out = [];
    out.push('<svg xmlns="http://www.w3.org/2000/svg" width="' + f(breite) + '" height="' + f(hoehe) +
      '" viewBox="0 0 ' + f(breite) + ' ' + f(hoehe) + '" font-family="Arial, sans-serif">');
    out.push('<rect width="100%" height="100%" fill="white"/>');
    out.push('<text x="' + f(RAND_LINKS) + '" y="24" font-size="16" font-weight="bold">' + escapeXml(titel) + '</text>');

    for (var i = 0; i <= 5; i++) {
      var chiTick = maxChi * i / 5;
      var mTick = maxM * i / 5;
      var gx = X(chiTick);
      var gy = YSkaliert(mTick);
      out.push('<line x1="' + f(gx) + '" y1="' + f(RAND_OBEN) + '" x2="' + f(gx) + '" y2="' + f(RAND_OBEN + plotH) + '" stroke="#e6e6e6"/>');
      out.push('<line x1="' + f(RAND_LINKS) + '" y1="' + f(gy) + '" x2="' + f(RAND_LINKS + plotW) + '" y2="' + f(gy) + '" stroke="#e6e6e6"/>');
      out.push('<text x="' + f(gx) + '" y="' + f(RAND_OBEN + plotH + 18) + '" font-size="11" text-anchor="middle">' + f(chiTick) + '</text>');
      out.push('<text x="' + f(RAND_LINKS - 8) + '" y="' + f(gy + 4) + '" font-size="11" text-anchor="end">' + f(mTick) + '</text>');
    }

    out.push('<line x1="' + f(RAND_LINKS) + '" y1="' + f(RAND_OBEN + plotH) + '" x2="' + f(RAND_LINKS + plotW) + '" y2="' + f(RAND_OBEN + plotH) + '" stroke="#333"/>');
    out.push('<line x1="' + f(RAND_LINKS) + '" y1="' + f(RAND_OBEN) + '" x2="' + f(RAND_LINKS) + '" y2="' + f(RAND_OBEN + plotH) + '" stroke="#333"/>');
    out.push('<text x="' + f(RAND_LINKS + plotW / 2) + '" y="' + f(hoehe - 12) + '" font-size="13" text-anchor="middle">χ [1/m]</text>');
    out.push('<text x="16" y="' + f(RAND_OBEN + plotH / 2) + '" font-size="13" text-anchor="middle" transform="rotate(-90 16 ' + f(RAND_OBEN + plotH / 2) + ')">M [kNm/m]</text>');

    out.push('<polyline points="' + nackt.map(function (p) { return f(X(p.ChiProMeter)) + ',' + f(Y(p.M)); }).join(' ') +
      '" fill="none" stroke="#999" stroke-width="1.5" stroke-dasharray="5 4"/>');
    out.push('<polyline points="' + gemaessigt.map(function (p) { return f(X(p.ChiProMeter)) + ',' + f(Y(p.M)); }).join(' ') +
      '" fill="none" stroke="#1f77b4" stroke-width="2.5"/>');

    var legendX = RAND_LINKS + plotW - 210;
    var legendY = RAND_OBEN + plotH - 54;
    out.push('<line x1="' + f(legendX) + '" y1="' + f(legendY) + '" x2="' + f(legendX + 24) + '" y2="' + f(legendY) + '" stroke="#1f77b4" stroke-width="2.5"/>');
    out.push('<text x="' + f(legendX + 30) + '" y="' + f(legendY + 4) + '" font-size="12">M-χ (mit Tension Stiffening)</text>');
    out.push('<line x1="' + f(legendX) + '" y1="' + f(legendY + 18) + '" x2="' + f(legendX + 24) + '" y2="' + f(legendY + 18) + '" stroke="#999" stroke-width="1.5" stroke-dasharray="5 4"/>');
    out.push('<text x="' + f(legendX + 30) + '" y="' + f(legendY + 22) + '" font-size="12">χ<tspan dy="3" font-size="9">II</tspan><tspan dy="-3"> (nackt)</tspan></text>');

    function widerstandLinie(m, label, farbe, rechts) {
      var y = Y(m);
      var x = rechts ? RAND_LINKS + plotW - 8 : RAND_LINKS + 8;
      var anchor = rechts ? 'end' : 'start';
      out.push('<line x1="' + f(RAND_LINKS) + '" y1="' + f(y) + '" x2="' + f(RAND_LINKS + plotW) + '" y2="' + f(y) + '" stroke="' + farbe + '" stroke-width="2" stroke-dasharray="7 4"/>');
      out.push('<text x="' + f(x) + '" y="' + f(y - 7) + '" font-size="12" fill="' + farbe + '" text-anchor="' + anchor + '">' + label + '</text>');
    }
    if (gzg) widerstandLinie(gzg.M, svgSub('m', 'Rd,GZG') + ' = ' + f1(gzg.M * mFaktor) + ' kNm/m', '#7c3aed', false);
    if (gzt !== null) widerstandLinie(gzt, svgSub('m', 'Rd,GZT') + ' = ' + f1(opt.gzt) + ' kNm/m', '#d97706', true);

    if (gzgPunkt && mGzgPunkt !== null) {
      var px = X(gzgPunkt.ChiProMeter);
      var py = Y(mGzgPunkt);
      var labelLinks = px > RAND_LINKS + plotW - 240;
      var labelX = labelLinks ? px - 8 : px + 8;
      var labelY = py < RAND_OBEN + 24 ? py + 18 : py - 10;
      var anchor = labelLinks ? 'end' : 'start';
      out.push('<g class="gzg-punkt">');
      out.push('<line x1="' + f(px) + '" y1="' + f(RAND_OBEN + plotH) + '" x2="' + f(px) + '" y2="' + f(py) + '" stroke="#7c3aed" stroke-width="1.2" stroke-dasharray="3 3"/>');
      out.push('<line x1="' + f(RAND_LINKS) + '" y1="' + f(py) + '" x2="' + f(px) + '" y2="' + f(py) + '" stroke="#7c3aed" stroke-width="1.2" stroke-dasharray="3 3"/>');
      out.push('<circle cx="' + f(px) + '" cy="' + f(py) + '" r="5" fill="#7c3aed"/>');
      out.push('<text x="' + f(labelX) + '" y="' + f(labelY) + '" font-size="11" fill="#7c3aed" text-anchor="' + anchor + '">' +
        svgSub('χ', 'GZG') + ' = ' + f(gzgPunkt.ChiProMeter) + ' 1/m; M = ' + f1(mGzgPunkt * mFaktor) + ' kNm/m</text>');
      out.push('</g>');
    }

    out.push('</svg>');
    return out.join('\n');
  }

  // Kennwerte als HTML für die interaktive Darstellung; s = Teilung [mm] für die Umrechnung auf 1 m
  function kennwerte(a, s, opt) {
    if (!s) s = 150;
    opt = opt || {};
    var g = a.gzgZustandIi || a.gzg || null;
    function n(v, digits) { return v.toLocaleString('de-CH', { minimumFractionDigits: digits, maximumFractionDigits: digits }); }
    var items = [];
    if (g) items.push(
      ['σ<sub>s,adm</sub>', n(a.sigmaSAds, 1) + ' MPa'],
      ['d', n(a.d, 0) + ' mm'],
      ['m<sub>Rd,GZG</sub> (Zustand II)', n(g.M * 1000 / s, 1) + ' kNm/m'],
      ['Nulllinie x (GZG)', n(g.X, 1) + ' mm'],
      ['Hebelarm z (GZG)', n(g.Z, 1) + ' mm']
    );
    if (typeof opt.gzt === 'number' && isFinite(opt.gzt)) items.push(['m<sub>Rd,GZT</sub>', n(opt.gzt, 1) + ' kNm/m']);
    return items.map(function (it) {
      return '<span style="display:inline-block;margin-right:16px;"><span style="color:var(--muted)">' + it[0] +
        '</span> <b>' + it[1] + '</b></span>';
    }).join('');
  }

  return { svg: svg, kennwerte: kennwerte, momentBeiChi: momentBeiChi };
});
