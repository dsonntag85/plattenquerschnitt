/*
 * Schematicmatische Grafiken pro Querschnitt (dependency-frei, SVG):
 * - lagenBild: Querschnitt mit Bewehrungslagen (1. Lage x unten, 2. Lage y),
 *   Bügel, Mass h und Spannungsverteilung (Druck oben / Zug unten).
 * - achsenIsometrie: isometrische Platte mit x-/y-Richtung und Momenten m_x, m_y.
 * Aufruf aus assets/app.js; Werte werden als Plain-Object übergeben.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Querschnitt = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function fmt(v, d) {
    var teile = Number(v).toFixed(d).split('.');
    teile[0] = teile[0].replace(/\B(?=(\d{3})+(?!\d))/g, "'");
    return teile.join(',');
  }
  function sub(basis, tief) {
    return basis + '<tspan dy="3" font-size="9">' + tief + '</tspan>';
  }
  function text(x, y, str, opts) {
    opts = opts || {};
    return '<text x="' + x + '" y="' + y + '" font-size="' + (opts.size || 11) + '"' +
      (opts.anchor ? ' text-anchor="' + opts.anchor + '"' : '') +
      (opts.weight ? ' font-weight="' + opts.weight + '"' : '') +
      (opts.fill ? ' fill="' + opts.fill + '"' : '') +
      (opts.rotate ? ' transform="rotate(' + opts.rotate + ' ' + x + ' ' + y + ')"' : '') +
      '>' + str + '</text>';
  }
  function arrowHead(x, y, angle, color) {
    var len = 7;
    var p1 = (x - len * Math.cos(angle - Math.PI / 6)).toFixed(1) + ',' + (y - len * Math.sin(angle - Math.PI / 6)).toFixed(1);
    var p2 = (x - len * Math.cos(angle + Math.PI / 6)).toFixed(1) + ',' + (y - len * Math.sin(angle + Math.PI / 6)).toFixed(1);
    return '<polygon points="' + x + ',' + y + ' ' + p1 + ' ' + p2 + '" fill="' + color + '"/>';
  }
  function arrow(x1, y1, x2, y2, color) {
    return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + color + '" stroke-width="1.4"/>' +
      arrowHead(x2, y2, Math.atan2(y2 - y1, x2 - x1), color);
  }
  function curvedArrow(x1, y1, cx, cy, x2, y2, color) {
    return '<path d="M ' + x1 + ' ' + y1 + ' Q ' + cx + ' ' + cy + ' ' + x2 + ' ' + y2 + '" fill="none" stroke="' + color + '" stroke-width="1.6"/>' +
      arrowHead(x2, y2, Math.atan2(y2 - cy, x2 - cx), color);
  }
  function dimVertical(x, y1, y2, label) {
    var out = '<line x1="' + x + '" y1="' + y1 + '" x2="' + x + '" y2="' + y2 + '" stroke="#555" stroke-width="1"/>';
    out += '<line x1="' + (x - 4) + '" y1="' + y1 + '" x2="' + (x + 4) + '" y2="' + y1 + '" stroke="#555" stroke-width="1"/>';
    out += '<line x1="' + (x - 4) + '" y1="' + y2 + '" x2="' + (x + 4) + '" y2="' + y2 + '" stroke="#555" stroke-width="1"/>';
    out += text(x - 6, (y1 + y2) / 2, label, { anchor: 'middle', size: 11, rotate: -90 });
    return out;
  }
  function svgOpen(w, h) {
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" font-family="Arial, sans-serif">' +
      '<rect width="100%" height="100%" fill="white"/>';
  }

  // Querschnitt mit Lagen und Spannungsverteilung
  // o: { h, cvU, ds, s, phiW, sw, dx, dy, sigmaS }
  function lagenBild(o) {
    var W = 360, secX = 60, secY = 26, secW = 90, secH = 170;
    var H = secY + secH + 66;
    var scale = secH / o.h;
    var out = [svgOpen(W, H)];
    out.push(text(secX + secW / 2, 16, 'Querschnitt / Lagenbild', { anchor: 'middle', size: 13, weight: 'bold' }));
    out.push('<rect x="' + secX + '" y="' + secY + '" width="' + secW + '" height="' + secH + '" fill="#f4f1ea" stroke="#333" stroke-width="1.2"/>');
    out.push(text(secX + secW / 2, secY + 13, 'Druckzone', { anchor: 'middle', size: 9, fill: '#777' }));
    out.push(text(secX + secW / 2, secY + secH - 5, 'Zugseite', { anchor: 'middle', size: 9, fill: '#777' }));

    var yX = secY + o.dx * scale; // 1. Lage x (nahe Sohle, unten)
    var yY = secY + o.dy * scale; // 2. Lage y (darueber)
    var r = Math.max(3, o.ds / 2 * scale);

    // 2. Lage y: Stab parallel zur Schnittebene -> Linie
    out.push('<line x1="' + (secX + 8) + '" y1="' + yY + '" x2="' + (secX + secW - 8) + '" y2="' + yY + '" stroke="#7c3aed" stroke-width="' + Math.max(2, o.ds * scale * 0.6).toFixed(1) + '"/>');
    // 1. Lage x: Staebe senkrecht zur Schnittebene -> Kreise
    [secX + 22, secX + secW / 2, secX + secW - 22].forEach(function (cx) {
      out.push('<circle cx="' + cx + '" cy="' + yX + '" r="' + r.toFixed(1) + '" fill="#1f77b4" stroke="#0b3d91" stroke-width="1"/>');
    });
    // Buegel als Rechteck um beide Lagen
    var bx1 = secX + 10, bx2 = secX + secW - 10;
    var by1 = yY - r - 6, by2 = yX + r + 6;
    out.push('<rect x="' + bx1 + '" y="' + by1 + '" width="' + (bx2 - bx1) + '" height="' + (by2 - by1) + '" fill="none" stroke="#d62728" stroke-width="1.6"/>');

    out.push(dimVertical(secX - 14, secY, secY + secH, 'h = ' + fmt(o.h, 0) + ' mm'));

    // Spannungsverteilung rechts neben dem Querschnitt
    var sx = 210;
    out.push(text(sx, secY - 8, 'Spannungen', { size: 10, fill: '#555' }));
    out.push('<line x1="' + sx + '" y1="' + secY + '" x2="' + sx + '" y2="' + (secY + secH) + '" stroke="#999" stroke-width="1" stroke-dasharray="3 3"/>');
    out.push(arrow(sx, secY + 18, secX + secW + 6, secY + 18, '#d62728')); // Druck auf die Zone
    out.push(text(sx + 6, secY + 22, sub('σ', 'c') + ' (Druck)', { size: 10, fill: '#d62728' }));
    out.push(arrow(sx, yX, sx + 36, yX, '#1f77b4')); // Zug im Stahl
    out.push(text(sx + 42, yX + 4, sub('σ', 's') + ' = ' + fmt(o.sigmaS, 1) + ' MPa', { size: 10, fill: '#1f77b4' }));

    // Legende unter dem Querschnitt
    var ly = secY + secH + 20;
    out.push(text(secX - 14, ly, '1. Lage x (unten): Φ' + o.ds + '/s' + o.s + ' · ' + sub('d', 'x') + ' = ' + fmt(o.dx, 0) + ' mm', { size: 10, fill: '#1f77b4' }));
    out.push(text(secX - 14, ly + 18, '2. Lage y: Φ' + o.ds + '/s' + o.s + ' · ' + sub('d', 'y') + ' = ' + fmt(o.dy, 0) + ' mm · Bügel Φ' + o.phiW + '/s' + o.sw, { size: 10, fill: '#7c3aed' }));
    out.push(text(secX - 14, ly + 36, sub('c', 'v,u') + ' = ' + fmt(o.cvU, 0) + ' mm (Betondeckung unten)', { size: 10, fill: '#555' }));
    out.push('</svg>');
    return out.join('\n');
  }

  // Isometrische Platte mit x-/y-Richtung und Momenten
  // o: { name, mX, mY }
  function achsenIsometrie(o) {
    var W = 340, H = 230;
    var out = [svgOpen(W, H)];
    out.push(text(W / 2, 16, esc(o.name) + ' · Achsen & Momente', { anchor: 'middle', size: 13, weight: 'bold' }));
    out.push(text(W / 2, 34, sub('m', 'x') + ' = ' + fmt(o.mX, 1) + ' kNm/m', { anchor: 'middle', size: 12, fill: '#d62728' }));
    out.push(text(W / 2, 52, sub('m', 'y') + ' = ' + fmt(o.mY, 1) + ' kNm/m', { anchor: 'middle', size: 12, fill: '#7c3aed' }));

    // Isometrischer Quader (Platte)
    var P1 = [110, 140], P2 = [190, 95], P3 = [290, 135], P4 = [210, 180], t = 20;
    out.push('<polygon points="' + P1 + ' ' + P2 + ' ' + P3 + ' ' + P4 + '" fill="#e8eef7" stroke="#33475b" stroke-width="1.2"/>');
    out.push('<polygon points="' + P1 + ' ' + P4 + ' ' + [P4[0], P4[1] + t] + ' ' + [P1[0], P1[1] + t] + '" fill="#c9d6e8" stroke="#33475b" stroke-width="1.2"/>');
    out.push('<polygon points="' + P4 + ' ' + P3 + ' ' + [P3[0], P3[1] + t] + ' ' + [P4[0], P4[1] + t] + '" fill="#b3c4da" stroke="#33475b" stroke-width="1.2"/>');

    // x-/y-Richtung auf der Platte
    out.push(arrow(125, 148, 195, 176, '#1f77b4'));
    out.push(text(202, 182, 'x', { size: 12, weight: 'bold', fill: '#1f77b4' }));
    out.push(arrow(125, 136, 181, 105, '#1f77b4'));
    out.push(text(186, 101, 'y', { size: 12, weight: 'bold', fill: '#1f77b4' }));

    // Momente als geschwungene Pfeile
    out.push(curvedArrow(120, 85, 180, 62, 240, 85, '#d62728'));
    out.push(curvedArrow(100, 105, 70, 140, 100, 175, '#7c3aed'));

    out.push(text(W / 2, 222, 'Pfeile auf der Platte: x-/y-Richtung · geschwungene Pfeile: Momente', { anchor: 'middle', size: 10, fill: '#555' }));
    out.push('</svg>');
    return out.join('\n');
  }

  return { lagenBild: lagenBild, achsenIsometrie: achsenIsometrie };
});
