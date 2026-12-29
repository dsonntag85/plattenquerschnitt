/*
 * HTML-Generierung für Editor, Ergebnisse und Statikbericht — reine String-Funktionen ohne DOM.
 * Wird von assets/app.js verwendet; Tests: tests/render.test.js.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./calc.js'));
  else root.Render = factory(root.Calc);
})(typeof self !== 'undefined' ? self : this, function (Calc) {
  'use strict';

  function fmt(v, d) {
    const teile = v.toFixed(d).split('.');
    teile[0] = teile[0].replace(/\B(?=(\d{3})+(?!\d))/g, "'");
    return teile.join(',');
  }
  function num(v, d) { return v.toFixed(d); } // Punkt als Dezimaltrennzeichen in Formeln
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  const BETON_OPTIONEN = ['C20/25', 'C25/30', 'C30/37', 'C35/45', 'C40/50', 'C45/55', 'C50/60'];

  function betonOptions(auswahl) {
    return BETON_OPTIONEN.map(b => `<option${b === auswahl ? ' selected' : ''}>${b}</option>`).join('');
  }

  function durchmesserOptions(auswahl) {
    const liste = Calc.STABDUESCHMESSER.slice();
    if (!liste.includes(auswahl)) liste.unshift(auswahl);
    return liste.map(d => `<option value="${d}"${d === auswahl ? ' selected' : ''}>${d}</option>`).join('');
  }

  // --- Editor: Positionszeilen ---
  function editorRows(ergebnisse) {
    return ergebnisse.map((r, i) => {
      const p = r.position, mb = r.mindest;
      const ratio = Math.round(mb.ausnutzung * 100);
      const level = ratio < 100 ? 'badge-ok' : (ratio <= 110 ? 'badge-warn' : 'badge-err');
      return `<tr>
        <td class="left"><input type="text" value="${esc(p.name)}" style="width:140px;" oninput="appUpdate(${i},'name',this.value)" /></td>
        <td><input type="number" value="${p.h}" oninput="appUpdate(${i},'h',this.value)" /></td>
        <td><select oninput="appUpdate(${i},'beton',this.value)">${betonOptions(p.beton)}</select></td>
        <td><select oninput="appUpdate(${i},'ds',this.value)">${durchmesserOptions(p.ds)}</select></td>
        <td><input type="number" value="${p.s}" oninput="appUpdate(${i},'s',this.value)" /></td>
        <td class="cell-vorh" data-hover="a<sub>s,vorh</sub> = (π·Φ²/4)·(1000/s) = ${num(mb.asVorh, 2)} cm²/m">${fmt(mb.asVorh, 2)}</td>
        <td class="cell-erf"><span class="erf-value erf-open" onclick="appHerleitung(${i})" data-hover="a<sub>s,erf</sub> = max(a<sub>s,Riss</sub> ; a<sub>s,Fliess</sub>) = ${num(mb.asErf, 2)} cm²/m">${fmt(mb.asErf, 2)}</span></td>
        <td class="center cell-badge" data-hover="Ausnutzung = a<sub>s,erf</sub> / a<sub>s,vorh</sub> = ${num(mb.asErf, 2)} / ${num(mb.asVorh, 2)} = ${ratio} %"><span class="badge ${level}">${ratio} %</span></td>
        <td class="center"><input type="checkbox" ${p.ksAktiv ? 'checked' : ''} onchange="appToggleKs(${i},this)" /> <input type="number" class="zug-faktor" value="${p.ks}" step="0.05" ${p.ksAktiv ? '' : 'disabled'} oninput="appUpdate(${i},'ks',this.value)" style="width:70px;" /></td>
        <td class="center"><button class="btn btn-danger btn-sm" type="button" onclick="appDeleteRow(${i})">✕</button></td>
      </tr>`;
    }).join('');
  }

  // --- Editor: Herleitungen pro Position ---
  function herleitung(ergebnisse) {
    return ergebnisse.map((r, i) => {
      const p = r.position, mb = r.mindest, bw = r.beton, st = r.stahl;
      return `<div class="herleitung-block" id="herleitung-${i}">
        <h4>${esc(p.name)} – Eingabewerte</h4>
        <div class="formel-line">h = ${p.h} mm · Beton ${p.beton} (f<sub>ctm</sub> = ${num(bw.fctm, 1)} MPa, f<sub>cd</sub> = ${num(bw.fcd, 1)} MPa) · Stahl ${r.global.stahl} (f<sub>yk</sub> = ${st.fyk} MPa, E<sub>s</sub> = 205'000 MPa) · w<sub>nom</sub> = ${num(r.global.wNom, 2)} mm · Φ = ${p.ds} mm · Reduktionsfaktor k<sub>s</sub> = ${num(mb.ks, 2)}</div>
      </div>
      <div class="herleitung-block"><h4>Werkstoff- und Geometriewerte</h4>
        <div class="formel-line">f<sub>ct,eff</sub> = f<sub>ctm</sub> · k<sub>s</sub> = ${num(bw.fctm, 1)} · ${num(mb.ks, 2)} = <span class="result">${num(mb.fctEff, 2)} MPa</span></div>
        <div class="formel-line">σ<sub>s,adm</sub> = min(f<sub>yk</sub> ; √(9 · E<sub>s</sub> · f<sub>ctm</sub> · w<sub>nom</sub> / Φ)) = min(${st.fyk} ; √(9 · 205'000 · ${num(bw.fctm, 1)} · ${num(r.global.wNom, 2)} / ${p.ds})) = <span class="result">${num(mb.sigmaSAds, 1)} MPa</span></div>
        <div class="formel-line">k<sub>t,Rand</sub> = ${num(mb.ktRand, 3)} · h<sub>eff,Seite</sub> = ${num(mb.heff, 0)} mm</div>
      </div>
      <div class="herleitung-block"><h4>Teilnachweise Riss und Fliess</h4>
        <div class="formel-line">a<sub>s,Riss</sub> = <span class="result">${num(mb.asRiss, 2)} cm²/m</span></div>
        <div class="formel-line">a<sub>s,Fliess</sub> = <span class="result">${num(mb.asFliess, 2)} cm²/m</span> · k<sub>t,voll</sub> = ${num(mb.ktVoll, 3)}</div>
        <div class="formel-line">a<sub>s,erf</sub> = <span class="result">${num(mb.asErf, 2)} cm²/m</span> · a<sub>s,vorh</sub> = <span class="result">${num(mb.asVorh, 2)} cm²/m</span></div>
        <div class="formel-line">Ausnutzung = <span class="result">${Math.round(mb.ausnutzung * 100)} %</span></div>
      </div>
    </div>`;
    }).join('');
  }

  // --- Ergebnisse: Biegung GZT ---
  function gztRows(ergebnisse) {
    return ergebnisse.map(r => {
      const p = r.position, g = r.gzt;
      return `<tr><td class="left">${esc(p.name)}</td><td>${p.h}</td><td class="center">${p.beton}</td><td class="center">${p.ds} / ${p.s}</td>
        <td class="highlight"><span data-hover="Herleitung m<sub>Rd,x</sub>: d<sub>x</sub> = ${num(g.dx, 0)} mm, z<sub>x</sub> = ${num(g.zx, 1)} mm, m<sub>Rd,x</sub> = a<sub>s,vorh</sub>·100·f<sub>yd</sub>·z<sub>x</sub>/10⁶ = ${num(g.mRdX, 1)} kNm/m">${num(g.mRdX, 1)}</span></td>
        <td class="highlight"><span data-hover="Herleitung m<sub>Rd,y</sub>: d<sub>y</sub> = ${num(g.dy, 0)} mm, z<sub>y</sub> = ${num(g.zy, 1)} mm, m<sub>Rd,y</sub> = ${num(g.mRdY, 1)} kNm/m">${num(g.mRdY, 1)}</span></td></tr>`;
    }).join('');
  }

  // --- Ergebnisse: Biegung GZG (M-χ) ---
  function gzgRows(ergebnisse) {
    return ergebnisse.map(r => {
      const p = r.position, g = r.gzg;
      const zelle = (richtung, res) => `<td class="highlight"><span data-hover="m<sub>Rd,GZG,${richtung}</sub> aus der M-χ-Kurve: ε<sub>s</sub> = χ·(d−x) = ${num(res.EpsS, 6)}; χ = ${num(res.ChiProMeter, 4)} 1/m, Nulllinie x = ${num(res.X, 1)} mm, z = M/T = ${num(res.Z, 1)} mm; m<sub>Rd,GZG,${richtung}</sub> = ${num(res.M, 1)} kNm/m">${num(res.M, 1)}</span></td>`;
      return `<tr><td class="left">${esc(p.name)}</td><td>${p.h}</td><td class="center">${p.beton}</td><td class="center">${p.ds} / ${p.s}</td>
        <td>${num(r.global.wNom, 2)}</td>
        <td><span data-hover="σ<sub>s,adm</sub> = min(f<sub>yk</sub> ; √(9·E<sub>s</sub>·f<sub>ctm</sub>·w<sub>nom</sub>/Φ)) = ${num(g.sigmaSAds, 1)} MPa">${num(g.sigmaSAds, 1)}</span></td>
        ${zelle('x', g.x)}${zelle('y', g.y)}</tr>`;
    }).join('');
  }

  // --- Ergebnisse: Querkraft GZT ---
  function qkRows(ergebnisse) {
    return ergebnisse.map((r, i) => {
      const p = r.position, q = r.querkraft;
      return `<tr><td class="left">${esc(p.name)} - ${p.h}</td><td class="center">${p.beton}</td>
        <td><select oninput="appUpdate(${i},'phiW',this.value)">${durchmesserOptions(p.phiW)}</select></td>
        <td><input type="number" value="${p.sw}" oninput="appUpdate(${i},'sw',this.value)" /></td>
        <td><span data-hover="v<sub>Rd,Platte</sub> = k<sub>d</sub>·τ<sub>cd</sub>·d = ${num(q.kd, 3)}·1.0·${num(q.d, 0)} = ${num(q.vRdPlatte, 1)} kN/m">${num(q.vRdPlatte, 1)}</span></td>
        <td><span data-hover="1/3·v<sub>Rd,c</sub> = ${num(q.vRdc, 1)}/3 = ${num(q.thirdVRdc, 1)} kN/m">${num(q.thirdVRdc, 1)}</span></td>
        <td><span data-hover="v<sub>Rd,s</sub> = a<sub>sw</sub>·100·z·f<sub>yd</sub>·cotα/10⁶ = ${num(q.vRds, 1)} kN/m">${num(q.vRds, 1)}</span></td>
        <td><span data-hover="v<sub>Rd,c</sub> = k<sub>c</sub>·f<sub>cd</sub>·z·sinα·cosα = ${num(q.vRdc, 1)} kN/m">${num(q.vRdc, 1)}</span></td></tr>`;
    }).join('');
  }

  // --- Mengen ---
  // Auf-/zuklappbare M-χ-Panels pro Querschnitt für die Ergebnisübersicht
  function mchiPanels(ergebnisse, richtungen) {
    return ergebnisse.map((r, i) => {
      const p = r.position;
      const richtung = (richtungen && richtungen[i]) || 'x';
      return `<div class="panel mchi-panel">
        <div class="panel-header" onclick="toggleMchi(${i})" style="cursor:pointer;">
          <div><h2>M-χ-Beziehung – ${esc(p.name)}</h2><div class="meta">Momenten-Krümmungs-Kurve · violetter Punkt = GZG-Arbeitspunkt bei σ<sub>s,adm</sub> · Klick zum Ein-/Ausklappen</div></div>
          <span class="collapse-toggle" id="mchiChevron-${i}">▼</span>
        </div>
        <div class="panel-body" id="mchiBody-${i}">
          <div class="mchi-graphik" id="mchiGraphik-${i}"></div>
          <div class="mchi-controls">
            <label for="mchiRichtung-${i}">Richtung</label>
            <select id="mchiRichtung-${i}" onchange="appMchiRichtung(${i},this.value)">
              <option value="x"${richtung === 'x' ? ' selected' : ''}>x (1. Lage)</option>
              <option value="y"${richtung === 'y' ? ' selected' : ''}>y (2. Lage)</option>
            </select>
          </div>
          <div class="mchi-diagram" id="mchiDiagram-${i}"></div>
          <div class="mchi-kennwerte" id="mchiKennwerte-${i}"></div>
        </div>
      </div>`;
    }).join('\n');
  }
  function mengenRows(ergebnisse) {
    return ergebnisse.map((r, i) => {
      const p = r.position, m = r.mengen;
      return `<tr><td class="left">${esc(p.name)}</td><td>${p.h}</td><td class="center">${p.beton}</td><td class="center">Φ${p.ds}/${p.s}</td>
        <td>${fmt(m.gehalt, 1)}</td><td>${fmt(m.gehalt13, 1)}</td>
        <td><input type="number" class="inp-flaeche" value="${p.flaeche}" step="0.1" style="width:80px;" oninput="appUpdate(${i},'flaeche',this.value)" /></td>
        <td class="cell-vol">${fmt(m.kubatur, 2)}</td><td class="cell-st1">${fmt(Math.round(m.tonnage1), 0)}</td><td class="cell-st13">${fmt(Math.round(m.tonnage13), 0)}</td></tr>`;
    }).join('');
  }

  // --- Statikbericht (MathJax mit String.raw) ---
  function numOrDash(v, d) { return isNaN(v) ? '–' : num(v, d); }

  function mindestFormeln(r) {
    const p = r.position, mb = r.mindest, bw = r.beton, st = r.stahl, g = r.global;
    return [
      String.raw`\(f_{ct,eff} = f_{ctm}\cdot k_s = ${num(bw.fctm, 1)}\cdot${num(mb.ks, 2)} = ${num(mb.fctEff, 2)}\ \text{MPa}\)`,
      String.raw`\(\sigma_{s,adm} = \min\left(f_{yk}\,;\,\sqrt{9\cdot E_s\cdot f_{ctm}\cdot w_{nom}/\Phi}\right) = \min\left(${st.fyk}\,;\,\sqrt{9\cdot205'000\cdot${num(bw.fctm, 1)}\cdot${num(g.wNom, 2)}/${p.ds}}\right) = ${num(mb.sigmaSAds, 1)}\ \text{MPa}\)`,
      String.raw`\(k_{t,Rand} = \dfrac{1}{1+0.5\cdot\min(h,500)/1000} = \dfrac{1}{1+0.5\cdot${p.h}/1000} = ${num(mb.ktRand, 3)}\)`,
      String.raw`\(h_{eff,Seite} = \min(h/2\,;\,250) = ${num(mb.heff, 0)}\ \text{mm}\)`,
      String.raw`\(a_{s,Riss} = \left(\dfrac{k_{t,Rand}\cdot f_{ct,eff}}{\sigma_{s,adm}}\right)\cdot h_{eff,Seite}\cdot10 = \left(\dfrac{${num(mb.ktRand, 3)}\cdot${num(mb.fctEff, 2)}}{${num(mb.sigmaSAds, 1)}}\right)\cdot${num(mb.heff, 0)}\cdot10 = ${num(mb.asRiss, 2)}\ \text{cm}^2/\text{m}\)`,
      String.raw`\(k_{t,voll} = \dfrac{1}{1+0.5\cdot h/1000} = ${num(mb.ktVoll, 3)}\)`,
      String.raw`\(a_{s,Fliess} = \left(\dfrac{k_{t,voll}\cdot f_{ct,eff}}{f_{yk}}\right)\cdot\dfrac{h}{2}\cdot10 = \left(\dfrac{${num(mb.ktVoll, 3)}\cdot${num(mb.fctEff, 2)}}{${st.fyk}}\right)\cdot${num(p.h / 2, 0)}\cdot10 = ${num(mb.asFliess, 2)}\ \text{cm}^2/\text{m}\)`,
      String.raw`\(a_{s,erf} = \max(a_{s,Riss}\,;\,a_{s,Fliess}) = \max\left(${num(mb.asRiss, 2)}\,;\,${num(mb.asFliess, 2)}\right) = ${num(mb.asErf, 2)}\ \text{cm}^2/\text{m}\)`,
      String.raw`\(a_{s,vorh} = \left(\pi\cdot\dfrac{\Phi^2}{4}\right)\cdot\dfrac{1000}{s} = \left(\pi\cdot\dfrac{${p.ds}^2}{4}\right)\cdot\dfrac{1000}{${p.s}} = ${num(mb.asVorh, 2)}\ \text{cm}^2/\text{m}\)`,
      String.raw`\(\text{Ausnutzung} = \dfrac{a_{s,erf}}{a_{s,vorh}} = \dfrac{${num(mb.asErf, 2)}}{${num(mb.asVorh, 2)}} = ${Math.round(mb.ausnutzung * 100)}\ \%\)`
    ].join('<br>');
  }

  function biegungGztFormeln(r) {
    const p = r.position, mb = r.mindest, bw = r.beton, st = r.stahl, g = r.gzt, glob = r.global;
    const as100 = num(mb.asVorh * 100, 1);
    return [
      String.raw`\(d_x = h - c_{v,u} - 0.5\cdot\Phi = ${p.h}-${glob.cvU}-${0.5 * p.ds} = ${num(g.dx, 0)}\ \text{mm}\)`,
      String.raw`\(d_y = h - c_{v,u} - 1.5\cdot\Phi = ${p.h}-${glob.cvU}-${1.5 * p.ds} = ${num(g.dy, 0)}\ \text{mm}\)`,
      String.raw`\(z_x = d_x - 0.5\cdot\dfrac{a_{s,vorh}\cdot100\cdot f_{yd}}{1000\cdot f_{cd}} = ${num(g.dx, 0)} - 0.5\cdot\dfrac{${as100}\cdot${st.fsd}}{1000\cdot${num(bw.fcd, 1)}} = ${num(g.zx, 1)}\ \text{mm}\)`,
      String.raw`\(z_y = d_y - 0.5\cdot\dfrac{a_{s,vorh}\cdot100\cdot f_{yd}}{1000\cdot f_{cd}} = ${num(g.zy, 1)}\ \text{mm}\)`,
      String.raw`\(m_{Rd,x} = \dfrac{a_{s,vorh}\cdot100\cdot f_{yd}\cdot z_x}{10^6} = \dfrac{${as100}\cdot${st.fsd}\cdot${num(g.zx, 1)}}{10^6} = ${num(g.mRdX, 1)}\ \text{kNm/m}\)`,
      String.raw`\(m_{Rd,y} = \dfrac{a_{s,vorh}\cdot100\cdot f_{yd}\cdot z_y}{10^6} = \dfrac{${as100}\cdot${st.fsd}\cdot${num(g.zy, 1)}}{10^6} = ${num(g.mRdY, 1)}\ \text{kNm/m}\)`
    ].join('<br>');
  }

  function biegungGzgFormeln(r) {
    const p = r.position, mb = r.mindest, st = r.stahl;
    const ax = r.gzg.analyseX, ay = r.gzg.analyseY;
    const ex = r.gzg.x, ey = r.gzg.y;
    const f = 1000 / p.s;
    const as100 = num(mb.asVorh * 100, 1);
    const sigma = num(r.gzg.sigmaSAds, 1);
    function kontroll(a) {
      const e = a.ergebnis;
      return String.raw`\(M_{cr} = ${num(e.Mcr * f, 1)}\ \text{kNm/m}\,;\ M_y = ${numOrDash(e.My * f, 1)}\ \text{kNm/m}\,;\ M_{Rd} = ${num(e.MRd * f, 1)}\ \text{kNm/m}\)`;
    }
    return [
      String.raw`\(\sigma_{s,adm} = ${sigma}\ \text{MPa}\,;\ \text{Stahl im GZG mit } f_{sk} = f_{yk} = ${st.fyk}\ \text{MPa}\ (\gamma_s = 1{,}0)\)`,
      String.raw`\(\varepsilon_s = \dfrac{\sigma_{s,adm}}{E_s} = \dfrac{${sigma}}{205'000} = ${num(ex.EpsS, 6)}\) (elastisch bis f<sub>sk</sub>)`,
      String.raw`\(\varepsilon(z) = \chi\cdot(z-x)\,;\ \varepsilon_s = \chi\cdot(d-x)\,;\ x\) aus \(N_{int} = 0\)`,
      'Richtung x: ' + String.raw`\(d_x = ${num(r.gzt.dx, 0)}\ \text{mm}\,;\ \chi = ${num(ex.ChiProMeter, 4)}\ \text{1/m}\,;\ x = ${num(ex.X, 1)}\ \text{mm}\,;\ z = M/T = ${num(ex.Z, 1)}\ \text{mm}\)` + '<br>' +
        String.raw`\(m_{Rd,GZG,x} = \dfrac{\sigma_{s,adm}\cdot a_{s,vorh}\cdot z}{10^6} = \dfrac{${sigma}\cdot${as100}\cdot${num(ex.Z, 1)}}{10^6} = ${num(ex.M, 1)}\ \text{kNm/m}\)` + '<br>' + kontroll(ax),
      'Richtung y: ' + String.raw`\(d_y = ${num(r.gzt.dy, 0)}\ \text{mm}\,;\ \chi = ${num(ey.ChiProMeter, 4)}\ \text{1/m}\,;\ x = ${num(ey.X, 1)}\ \text{mm}\,;\ z = M/T = ${num(ey.Z, 1)}\ \text{mm}\)` + '<br>' +
        String.raw`\(m_{Rd,GZG,y} = \dfrac{\sigma_{s,adm}\cdot a_{s,vorh}\cdot z}{10^6} = \dfrac{${sigma}\cdot${as100}\cdot${num(ey.Z, 1)}}{10^6} = ${num(ey.M, 1)}\ \text{kNm/m}\)` + '<br>' + kontroll(ay)
    ].join('<br>');
  }

  function querkraftFormeln(r) {
    const bw = r.beton, st = r.stahl, q = r.querkraft, glob = r.global;
    return [
      String.raw`\(d = d_y = ${num(q.d, 0)}\ \text{mm}\,;\ z = 0.9\cdot d = ${num(q.z, 1)}\ \text{mm}\)`,
      String.raw`\(k_g = \max\left(1.2\,;\,\dfrac{48}{16+D_{max}\cdot(60/f_{ck})^2}\right) = \max\left(1.2\,;\,\dfrac{48}{16+${glob.dMax}\cdot(60/${bw.fck})^2}\right) = ${num(q.kg, 1)}\)`,
      String.raw`\(k_d = \dfrac{1}{1+(f_{yd}/E_s)\cdot d\cdot k_g} = \dfrac{1}{1+(${st.fsd}/205'000)\cdot${num(q.d, 0)}\cdot${num(q.kg, 1)}} = ${num(q.kd, 3)}\)`,
      String.raw`\(v_{Rd,Platte} = k_d\cdot\tau_{cd}\cdot d = ${num(q.kd, 3)}\cdot1.0\cdot${num(q.d, 0)} = ${num(q.vRdPlatte, 1)}\ \text{kN/m}\)`,
      String.raw`\(\varepsilon_1 = \varepsilon_x + (\varepsilon_x + 0.002)\cdot\cot^2\alpha = ${num(q.eps1, 6)}\,;\ \alpha = ${glob.alpha}°\)`,
      String.raw`\(k_c = \dfrac{1}{1.2+55\cdot\varepsilon_1} = ${num(q.kc, 3)}\)`,
      String.raw`\(v_{Rd,c} = k_c\cdot f_{cd}\cdot z\cdot\sin\alpha\cdot\cos\alpha = ${num(q.kc, 3)}\cdot${num(bw.fcd, 1)}\cdot${num(q.z, 1)}\cdot\sin${glob.alpha}°\cdot\cos${glob.alpha}° = ${num(q.vRdc, 1)}\ \text{kN/m}\)`,
      String.raw`\(\tfrac{1}{3}v_{Rd,c} = ${num(q.thirdVRdc, 1)}\ \text{kN/m}\)`,
      String.raw`\(a_{sw} = \left(\pi\cdot\dfrac{\phi_w^2}{4}\right)\cdot\left(\dfrac{1000}{s_w}\right)^2 = ${num(q.asw, 2)}\ \text{cm}^2/\text{m}^2\)`,
      String.raw`\(v_{Rd,s} = \dfrac{a_{sw}\cdot100\cdot z\cdot f_{yd}\cdot\cot\alpha}{10^6} = ${num(q.vRds, 1)}\ \text{kN/m}\)`
    ].join('<br>');
  }

  function mengenFormeln() {
    return [
      String.raw`\(V = A\cdot\dfrac{h}{1000}\ \text{[m}^3\text{]}\)`,
      String.raw`\(\rho_s = \dfrac{4\cdot a_{s,vorh}\cdot785}{h}\ \text{[kg/m}^3\text{]} \quad (4\ \text{Lagen: x/y}\times\text{1./2. Lage})\)`,
      String.raw`\(m_{Stahl} = \rho_s\cdot V\ \text{[kg]}\)`
    ].join('<br>');
  }

  function bericht(projektName, ergebnisse, total, global) {
    const seiten = [];
    const seitenZahl = 1 + 3 * ergebnisse.length;
    let seite = 1;
    const footer = () => `<div class="a4-footer"><span>ZPF Ingenieure Basel · SIA 262:2025</span><span>Seite ${seite} von ${seitenZahl}</span></div>`;
    const header = (titel, sub) => `<div class="a4-header"><div><img src="assets/zpf_logo.svg" alt="ZPF Ingenieure Basel" style="height:16px; margin-bottom:4px;" /><h3>${esc(titel)}</h3><div class="sub">${esc(sub)}</div></div></div>`;

    // Seite 1: Projektübersicht & Mengen
    const mengenZeilen = ergebnisse.map(r => {
      const p = r.position, m = r.mengen;
      return `<tr><td class="left">${esc(p.name)}</td><td>${p.h}</td><td>${p.beton}</td><td>Φ${p.ds}/${p.s}</td><td>${fmt(p.flaeche, 1)}</td><td>${fmt(m.kubatur, 2)}</td><td>${fmt(m.gehalt, 1)}</td><td>${fmt(Math.round(m.tonnage1), 0)}</td><td>${fmt(Math.round(m.tonnage13), 0)}</td></tr>`;
    }).join('');
    seiten.push(`<article class="a4-page"><div>${header('Statikbericht – Projektübersicht & Mengen', (projektName || 'Projekt') + ' · Nachweise nach SIA 262:2025')}
      <div class="a4-grid"><div class="a4-block"><div class="a4-block-title">1. Globale Parameter</div>
        <div class="kv-row"><span class="kv-key">Betonstahl</span><span class="kv-val">${esc(global.stahl)} (500/435 MPa)</span></div>
        <div class="kv-row"><span class="kv-key">Betondeckung c<sub>v,o</sub> / c<sub>v,u</sub></span><span class="kv-val">${global.cvO} / ${global.cvU} mm</span></div>
        <div class="kv-row"><span class="kv-key">Rissbreite w<sub>nom</sub></span><span class="kv-val">${num(global.wNom, 2)} mm</span></div></div>
      <div class="a4-block"><div class="a4-block-title">2. Querkraft-Parameter (GZT)</div>
        <div class="kv-row"><span class="kv-key">Druckfeldneigung α</span><span class="kv-val">${global.alpha}°</span></div>
        <div class="kv-row"><span class="kv-key">Grösstkorn D<sub>max</sub></span><span class="kv-val">${global.dMax} mm</span></div>
        <div class="kv-row"><span class="kv-key">Norm</span><span class="kv-val">SIA 262:2025</span></div></div></div>
      <div class="a4-block"><div class="a4-block-title">3. Mengentabelle</div><table class="calc" style="font-size:8.5pt;"><thead><tr><th class="left">Position</th><th>h</th><th>Beton</th><th>Bewehrung</th><th>Fläche [m²]</th><th>Beton [m³]</th><th>Gehalt [kg/m³]</th><th>Stahl 1.0 [kg]</th><th>Stahl ×1.3 [kg]</th></tr></thead><tbody>${mengenZeilen}</tbody>
      <tfoot><tr><td class="left" colspan="6">Total</td><td>${fmt(total.kubatur, 2)}</td><td></td><td>${fmt(Math.round(total.tonnage1), 0)}</td><td>${fmt(Math.round(total.tonnage13), 0)}</td></tr></tfoot></table></div>
      <div class="a4-block"><div class="a4-block-title">4. Mengenberechnung</div><div class="a4-formula">${mengenFormeln()}</div></div>
      </div>${footer()}</article>`);
    seite++;

    ergebnisse.forEach((r, i) => {
      const p = r.position;
      // Seite A: Mindestbewehrung & Biegung GZT
      seiten.push(`<article class="a4-page"><div>${header('Statikbericht – ' + p.name, 'Mindestbewehrung (GZG) & Biegung GZT · h = ' + p.h + ' mm · SIA 262:2025')}
        <div class="a4-block"><div class="a4-block-title">1. Mindestbewehrung (GZG) – Schritt für Schritt</div><div class="a4-formula">${mindestFormeln(r)}</div></div>
        <div class="a4-block"><div class="a4-block-title">2. Biegung GZT – Schritt für Schritt</div><div class="a4-formula">${biegungGztFormeln(r)}</div></div>
        </div>${footer()}</article>`);
      seite++;
      // Seite B: Biegung GZG mit M-χ-Diagrammen (für jeden Querschnitt)
      seiten.push(`<article class="a4-page"><div>${header('Statikbericht – ' + p.name, 'Biegung GZG – M-χ-Beziehung · SIA 262:2025')}
        <div class="a4-block"><div class="a4-block-title">3. Biegung GZG – M-χ-Beziehung</div><div class="a4-formula">${biegungGzgFormeln(r)}</div><div class="a4-mchi" data-mchi="${i}"></div></div>
        </div>${footer()}</article>`);
      seite++;
      // Seite C: Querkraft
      seiten.push(`<article class="a4-page"><div>${header('Statikbericht – ' + p.name, 'Querkraftwiderstand · Schritt für Schritt · SIA 262:2025')}
        <div class="a4-block"><div class="a4-block-title">4. Querkraftwiderstand GZT – Schritt für Schritt</div><div class="a4-formula">${querkraftFormeln(r)}</div></div>
        </div>${footer()}</article>`);
      seite++;
    });
    return seiten.join('\n');
  }

  return {
    fmt, num, esc,
    editorRows, herleitung,
    gztRows, gzgRows, qkRows, mengenRows, mchiPanels,
    bericht
  };
});
