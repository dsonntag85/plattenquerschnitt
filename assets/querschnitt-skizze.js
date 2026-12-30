(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.QuerschnittSkizze = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function f(v) { return Number(v).toFixed(3); }
  function fmt(v, digits) { return Number(v).toFixed(digits).replace('.', ','); }
  function dimFmt(v) { return fmt(v, Math.abs(v - Math.round(v)) < 1e-9 ? 0 : 1); }
  function sub(base, tief) { return base + '<tspan dy="3" font-size="8">' + tief + '</tspan>'; }

  function text(x, y, value, opts) {
    opts = opts || {};
    return '<text x="' + f(x) + '" y="' + f(y) + '" font-size="' + (opts.size || 11) + '"' +
      (opts.anchor ? ' text-anchor="' + opts.anchor + '"' : '') +
      (opts.weight ? ' font-weight="' + opts.weight + '"' : '') +
      (opts.fill ? ' fill="' + opts.fill + '"' : '') +
      (opts.rotate ? ' transform="rotate(' + opts.rotate + ' ' + f(x) + ' ' + f(y) + ')"' : '') +
      (opts.halo ? ' paint-order="stroke" stroke="#fff" stroke-width="3"' : '') + '>' + value + '</text>';
  }

  function line(x1, y1, x2, y2, color, width, dash) {
    return '<line x1="' + f(x1) + '" y1="' + f(y1) + '" x2="' + f(x2) + '" y2="' + f(y2) +
      '" stroke="' + color + '" stroke-width="' + (width || 1) + '"' +
      (dash ? ' stroke-dasharray="' + dash + '"' : '') + '/>';
  }

  function dimVertical(x, y1, y2, label, color) {
    var out = line(x, y1, x, y2, color, 1);
    out += line(x - 4, y1, x + 4, y1, color, 1);
    out += line(x - 4, y2, x + 4, y2, color, 1);
    out += text(x - 6, (y1 + y2) / 2, label, { anchor: 'middle', size: 11, fill: color, rotate: -90 });
    return out;
  }

  function dimHorizontal(x1, x2, y, label, color) {
    var out = line(x1, y, x2, y, color, 1);
    out += line(x1, y - 4, x1, y + 4, color, 1);
    out += line(x2, y - 4, x2, y + 4, color, 1);
    out += text((x1 + x2) / 2, y - 6, label, { anchor: 'middle', size: 11, fill: color, halo: true });
    return out;
  }

  function svg(o) {
    o = o || {};
    var h = Number(o.h), ds = Number(o.ds), s = Number(o.s);
    var cvO = Number(o.cvO) || 0, cvU = Number(o.cvU) || 0;
    var dx = Number(o.dx), dy = Number(o.dy), xu = Number(o.xu);
    if (!(h > 0 && ds > 0 && s > 0 && isFinite(dx) && isFinite(dy) && isFinite(xu))) return '';

    var W = 900, maxW = 520, maxH = 190;
    var scale = Math.min(maxW / 1000, maxH / h);
    var secW = 1000 * scale, secH = h * scale;
    var secX = 170 + (maxW - secW) / 2, secY = 90 + (maxH - secH) / 2;
    var secR = secX + secW, secB = secY + secH;
    var H = secB + 100;
    var blue = '#1f77b4', purple = '#7c3aed', red = '#c2410c', grey = '#475569';
    var out = ['<svg class="querschnitt-skizze" xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H +
      '" viewBox="0 0 ' + W + ' ' + H + '" data-z="down" font-family="Arial, sans-serif">',
      '<desc>y-z-Schnitt; z positiv nach unten; m_x dreht um y und erzeugt sigma_x; m_y dreht um x und erzeugt sigma_y.</desc>',
      '<rect width="100%" height="100%" fill="white"/>'];

    out.push(text(30, 26, 'Massstäbliche Querschnittsskizze', { size: 16, weight: 'bold', fill: grey }));
    out.push(dimHorizontal(secX, secR, 58, 'y = 1000 mm (Streifenbreite)', grey));
    out.push('<rect x="' + f(secX) + '" y="' + f(secY) + '" width="' + f(secW) + '" height="' + f(secH) +
      '" fill="#e8f0f8" stroke="#33475b" stroke-width="1.4"/>');
    if (cvO > 0) out.push('<rect x="' + f(secX) + '" y="' + f(secY) + '" width="' + f(secW) + '" height="' + f(cvO * scale) + '" fill="#f8fafc"/>');
    if (cvU > 0) out.push('<rect x="' + f(secX) + '" y="' + f(secB - cvU * scale) + '" width="' + f(secW) + '" height="' + f(cvU * scale) + '" fill="#f8fafc"/>');

    out.push(dimVertical(secX - 32, secY, secB, 'h = ' + dimFmt(h) + ' mm', grey));
    out.push(dimVertical(secX - 68, secY, secY + cvO * scale, sub('c', 'v,o') + ' = ' + dimFmt(cvO) + ' mm', grey));
    out.push(dimVertical(secX - 68, secB - cvU * scale, secB, sub('c', 'v,u') + ' = ' + dimFmt(cvU) + ' mm', grey));
    out.push(dimVertical(secR + 34, secY, secY + dx * scale, sub('d', 'x') + ' = ' + dimFmt(dx) + ' mm', blue));
    out.push(dimVertical(secR + 70, secY, secY + dy * scale, sub('d', 'y') + ' = ' + dimFmt(dy) + ' mm', purple));
    out.push(line(secR, secY + dx * scale, secR + 34, secY + dx * scale, blue, 1, '3 3'));
    out.push(line(secR, secY + dy * scale, secR + 70, secY + dy * scale, purple, 1, '3 3'));

    var zAxisX = secR + 110;
    out.push('<g class="querschnitt-achse-z">');
    out.push(line(zAxisX, secY, zAxisX, secY + 38, grey, 1));
    out.push(line(zAxisX, secY + 38, zAxisX - 4, secY + 31, grey, 1));
    out.push(line(zAxisX, secY + 38, zAxisX + 4, secY + 31, grey, 1));
    out.push(text(zAxisX + 8, secY + 5, 'z', { size: 11, fill: grey }));
    out.push('</g>');

    var barPositions = [];
    for (var pos = s / 2; pos < 1000; pos += s) {
      if (barPositions.length >= 40) {
        barPositions = [];
        for (var j = 0; j < 40; j++) barPositions.push((j + 0.5) * 1000 / 40);
        break;
      }
      barPositions.push(pos);
    }
    if (!barPositions.length) barPositions.push(500);
    var radius = ds * scale / 2;
    var layers = [
      { key: '4-oben', richtung: 'x', drehachse: 'y', z: cvO + 0.5 * ds, color: blue, cut: true, dash: '' },
      { key: '3-oben', richtung: 'y', drehachse: 'x', z: cvO + 1.5 * ds, color: purple, cut: false, dash: '5 3' },
      { key: '2-unten', richtung: 'y', drehachse: 'x', z: h - cvU - 1.5 * ds, color: purple, cut: false, dash: '' },
      { key: '1-unten', richtung: 'x', drehachse: 'y', z: h - cvU - 0.5 * ds, color: blue, cut: true, dash: '' }
    ];

    layers.forEach(function (layer) {
      if (layer.z < 0 || layer.z > h) return;
      var y = secY + layer.z * scale;
      out.push('<g class="querschnitt-lage" data-lage="' + layer.key + '" data-richtung="' + layer.richtung + '" data-drehachse="' + layer.drehachse + '">');
      if (layer.cut) {
        barPositions.forEach(function (barPos) {
          out.push('<circle cx="' + f(secX + barPos * scale) + '" cy="' + f(y) + '" r="' + f(radius) +
            '" fill="#fff" stroke="' + layer.color + '" stroke-width="1.2"/>');
        });
      } else {
        out.push(line(secX + 3, y, secR - 3, y, layer.color, f(ds * scale), layer.dash));
      }
      out.push('</g>');
    });

    var neutralY = secY + Math.max(0, Math.min(h, xu)) * scale;
    out.push('<g class="querschnitt-nulllinie">');
    out.push(line(secX, neutralY, secR, neutralY, red, 1.5, '7 4'));
    out.push('</g>');

    var neutralDimX = secX - 104;
    out.push('<g class="querschnitt-nulllinie-mass">');
    out.push(line(secX - 4, secY, neutralDimX - 6, secY, red, 0.8));
    out.push(line(secX - 4, neutralY, neutralDimX - 6, neutralY, red, 0.8));
    out.push(dimVertical(neutralDimX, secY, neutralY, sub('x', 'u,GZT') + ' = ' + fmt(xu, 1) + ' mm', red));
    out.push('</g>');

    var spacingY = secB + 44;
    if (barPositions.length > 1) {
      var firstX = secX + barPositions[0] * scale, secondX = secX + barPositions[1] * scale;
      out.push('<g class="querschnitt-teilung">');
      out.push(dimHorizontal(firstX, secondX, spacingY, 's = ' + dimFmt(s) + ' mm', blue));
      out.push('</g>');
    }

    var diameterX = secX + barPositions[0] * scale;
    var diameterY = secY + (h - cvU - 0.5 * ds) * scale;
    out.push('<g class="querschnitt-durchmesser" data-lage="1-unten" data-richtung="x" data-drehachse="y">');
    out.push(line(diameterX - radius, diameterY, diameterX + radius, diameterY, blue, 1));
    out.push(line(diameterX - radius, diameterY - 3, diameterX - radius, diameterY + 3, blue, 1));
    out.push(line(diameterX + radius, diameterY - 3, diameterX + radius, diameterY + 3, blue, 1));
    out.push(line(diameterX, diameterY + radius, diameterX + 10, diameterY + 13, blue, 0.8));
    out.push(text(diameterX + 12, diameterY + 18, 'Φ = ' + dimFmt(ds) + ' mm', { size: 11, fill: blue, halo: true }));
    out.push('</g>');
    out.push('</svg>');
    return out.join('\n');
  }

  return { svg: svg };
});
