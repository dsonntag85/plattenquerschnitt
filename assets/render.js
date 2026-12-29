/*
 * HTML-Generierung für Editor, Ergebnisse und Statikbericht — reine String-Funktionen ohne DOM.
 * Wird von assets/app.js verwendet; Tests: tests/render.test.js.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Render = factory();
})(typeof self !== 'undefined' ? self : this, function () {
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

  // --- Editor: Positionszeilen ---
  function editorRows(ergebnisse) {
    return ergebnisse.map((r, i) => {
      const p = r.position, mb = r.mindest;
      const ratio = Math.round(mb.ausnutzung * 100);
      const level = ratio < 100 ? 'badge-ok' : (ratio <= 110 ? 'badge-warn' : 'badge-err');
      return `<tr>
        <td class="left"><input type="text" value="${esc(p.name)}" style="width:140px;" oninput="appUpdate(${i},'name',this.value)" /></td>
        <td><select oninput="appUpdate(${i},'beton',this.value)">${betonOptions(p.beton)}</select></td>
        <td><input type="number" value="${p.ds}" oninput="appUpdate(${i},'ds',this.value)" /></td>
        <td><input type="number" value="${p.s}" oninput="appUpdate(${i},'s',this.value)" /></td>
        <td><input type="number" value="${p.h}" oninput="appUpdate(${i},'h',this.value)" /></td>
        <td class="cell-vorh" data-hover="a_s,vorh = (π·Φ²/4)·(1000/s) = ${num(mb.asVorh, 2)} cm²/m">${fmt(mb.asVorh, 2)}</td>
        <td class="cell-erf"><span class="erf-value erf-open" onclick="appHerleitung(${i})" data-hover="a_s,erf = max(a_s,Riss ; a_s,Fliess) = ${num(mb.asErf, 2)} cm²/m">${fmt(mb.asErf, 2)}</span></td>
        <td class="center cell-badge" data-hover="Ausnutzung = a_s,erf / a_s,vorh = ${num(mb.asErf, 2)} / ${num(mb.asVorh, 2)} = ${ratio} %"><span class="badge ${level}">${ratio} %</span></td>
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
        <div class="formel-line">h = ${p.h} mm · Beton ${p.beton} (f<sub>ctm</sub> = ${num(bw.fctm, 1)} MPa, f<sub>cd</sub> = ${num(bw.fcd, 1)} MPa) · Stahl ${r.global.stahl} (f<sub>yk</sub> = ${st.fyk} MPa, E<sub>s</sub> = 205'000 MPa) · w<sub>nom</sub> = ${num(r.global.wNom, 2)} mm · Φ = ${p.ds} mm · Reduktionsfaktor k_s = ${num(mb.ks, 2)}</div>
      </div>
      <div class="herleitung-block"><h4>Werkstoff- und Geometriewerte</h4>
        <div class="formel-line">f<sub>ct,eff</sub> = f<sub>ctm</sub> · k_s = ${num(bw.fctm, 1)} · ${num(mb.ks, 2)} = <span class="result">${num(mb.fctEff, 2)} MPa</span></div>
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
        <td class="highlight"><span data-hover="Herleitung m_Rd,x: d_x = ${num(g.dx, 0)} mm, z_x = ${num(g.zx, 1)} mm, m_Rd,x = a_s,vorh·100·f_yd·z_x/10⁶ = ${num(g.mRdX, 1)} kNm/m">${num(g.mRdX, 1)}</span></td>
        <td class="highlight"><span data-hover="Herleitung m_Rd,y: d_y = ${num(g.dy, 0)} mm, z_y = ${num(g.zy, 1)} mm, m_Rd,y = ${num(g.mRdY, 1)} kNm/m">${num(g.mRdY, 1)}</span></td></tr>`;
    }).join('');
  }

  // --- Ergebnisse: Biegung GZG (M-χ) ---
  function gzgRows(ergebnisse) {
    return ergebnisse.map(r => {
      const p = r.position, g = r.gzg;
      const zelle = (richtung, res) => `<td class="highlight"><span data-hover="m_Rd,GZG,${richtung} aus der M-χ-Kurve: ε_s = χ·(d−x) = ${num(res.EpsS, 6)}; χ = ${num(res.ChiProMeter, 4)} 1/m, Nulllinie x = ${num(res.X, 1)} mm, z = M/T = ${num(res.Z, 1)} mm; m_Rd,GZG,${richtung} = ${num(res.M, 1)} kNm/m">${num(res.M, 1)}</span></td>`;
      return `<tr><td class="left">${esc(p.name)}</td><td>${p.h}</td><td class="center">${p.beton}</td><td class="center">${p.ds} / ${p.s}</td>
        <td>${num(r.global.wNom, 2)}</td>
        <td><span data-hover="σ_s,adm = min(f_yk ; √(9·E_s·f_ctm·w_nom/Φ)) = ${num(g.sigmaSAds, 1)} MPa">${num(g.sigmaSAds, 1)}</span></td>
        ${zelle('x', g.x)}${zelle('y', g.y)}</tr>`;
    }).join('');
  }

  // --- Ergebnisse: Querkraft GZT ---
  function qkRows(ergebnisse) {
    return ergebnisse.map((r, i) => {
      const p = r.position, q = r.querkraft;
      return `<tr><td class="left">${esc(p.name)} - ${p.h}</td><td class="center">${p.beton}</td>
        <td><input type="number" value="${p.phiW}" oninput="appUpdate(${i},'phiW',this.value)" /></td>
        <td><input type="number" value="${p.sw}" oninput="appUpdate(${i},'sw',this.value)" /></td>
        <td><span data-hover="v_Rd,Platte = k_d·τ_cd·d = ${num(q.kd, 3)}·1.0·${num(q.d, 0)} = ${num(q.vRdPlatte, 1)} kN/m">${num(q.vRdPlatte, 1)}</span></td>
        <td><span data-hover="1/3·v_Rd,c = ${num(q.vRdc, 1)}/3 = ${num(q.thirdVRdc, 1)} kN/m">${num(q.thirdVRdc, 1)}</span></td>
        <td><span data-hover="v_Rd,s = a_sw·100·z·f_yd·cotα/10⁶ = ${num(q.vRds, 1)} kN/m">${num(q.vRds, 1)}</span></td>
        <td><span data-hover="v_Rd,c = k_c·f_cd·z·sinα·cosα = ${num(q.vRdc, 1)} kN/m">${num(q.vRdc, 1)}</span></td></tr>`;
    }).join('');
  }

  // --- Mengen ---
  function mengenRows(ergebnisse) {
    return ergebnisse.map((r, i) => {
      const p = r.position, m = r.mengen;
      return `<tr><td class="left">${esc(p.name)}</td><td>${p.h}</td><td class="center">${p.beton}</td><td class="center">Φ${p.ds}/${p.s}</td>
        <td>${fmt(m.gehalt, 1)}</td><td>${fmt(m.gehalt13, 1)}</td>
        <td><input type="number" class="inp-flaeche" value="${p.flaeche}" step="0.1" style="width:80px;" oninput="appUpdate(${i},'flaeche',this.value)" /></td>
        <td class="cell-vol">${fmt(m.kubatur, 2)}</td><td class="cell-st1">${fmt(Math.round(m.tonnage1), 0)}</td><td class="cell-st13">${fmt(Math.round(m.tonnage13), 0)}</td></tr>`;
    }).join('');
  }

  // --- Statikbericht (MathJax mit String.raw, damit Backslashes unverändert bleiben) ---
  function formelZeilen(r) {
    const p = r.position, mb = r.mindest, bw = r.beton, st = r.stahl;
    return [
      String.raw`\(f_{ct,eff} = f_{ctm}\cdot k_s = ${num(bw.fctm, 1)}\cdot${num(mb.ks, 2)} = ${num(mb.fctEff, 2)}\ \text{MPa}\)`,
      String.raw`\(\sigma_{s,adm} = \min\left(${st.fyk}\,;\,\sqrt{9\cdot205'000\cdot${num(bw.fctm, 1)}\cdot${num(r.global.wNom, 2)}/${p.ds}}\right) = ${num(mb.sigmaSAds, 1)}\ \text{MPa}\)`,
      String.raw`\(k_{t,Rand} = ${num(mb.ktRand, 3)}\,;\ h_{eff,Seite} = ${num(mb.heff, 0)}\ \text{mm}\)`,
      String.raw`\(a_{s,Riss} = ${num(mb.asRiss, 2)}\ \text{cm}^2/\text{m}\,;\ k_{t,voll} = ${num(mb.ktVoll, 3)}\,;\ a_{s,Fliess} = ${num(mb.asFliess, 2)}\ \text{cm}^2/\text{m}\)`,
      String.raw`\(a_{s,erf} = ${num(mb.asErf, 2)}\ \text{cm}^2/\text{m}\,;\ a_{s,vorh} = ${num(mb.asVorh, 2)}\ \text{cm}^2/\text{m}\)`
    ].join('<br>');
  }

  function biegungGztFormeln(r) {
    const g = r.gzt;
    return String.raw`\(d_x = ${num(g.dx, 0)}\ \text{mm}\,;\ z_x = ${num(g.zx, 1)}\ \text{mm}\,;\ m_{Rd,x} = ${num(g.mRdX, 1)}\ \text{kNm/m}\)` + '<br>' +
      String.raw`\(d_y = ${num(g.dy, 0)}\ \text{mm}\,;\ z_y = ${num(g.zy, 1)}\ \text{mm}\,;\ m_{Rd,y} = ${num(g.mRdY, 1)}\ \text{kNm/m}\)`;
  }

  function biegungGzgFormeln(r) {
    const g = r.gzg;
    return String.raw`\(\sigma_{s,adm} = ${num(g.sigmaSAds, 1)}\ \text{MPa}\)` + '<br>' +
      String.raw`\(\chi\cdot(d-x) = \varepsilon_s\,;\ x\) aus \(N_{int} = 0\)` + '<br>' +
      'Richtung x: ' + String.raw`\(m_{Rd,GZG,x} = ${num(g.x.M, 1)}\ \text{kNm/m}\,;\ z = ${num(g.x.Z, 1)}\ \text{mm}\)` + '<br>' +
      'Richtung y: ' + String.raw`\(m_{Rd,GZG,y} = ${num(g.y.M, 1)}\ \text{kNm/m}\,;\ z = ${num(g.y.Z, 1)}\ \text{mm}\)`;
  }

  function querkraftFormeln(r) {
    const q = r.querkraft;
    return String.raw`\(d = ${num(q.d, 0)}\ \text{mm}\,;\ z = 0.9\cdot d = ${num(q.z, 1)}\ \text{mm}\)` + '<br>' +
      String.raw`\(k_g = ${num(q.kg, 1)}\,;\ k_d = ${num(q.kd, 3)}\,;\ v_{Rd,Platte} = ${num(q.vRdPlatte, 1)}\ \text{kN/m}\)` + '<br>' +
      String.raw`\(\varepsilon_1 = ${num(q.eps1, 6)}\,;\ k_c = ${num(q.kc, 3)}\,;\ v_{Rd,c} = ${num(q.vRdc, 1)}\ \text{kN/m}\,;\ \tfrac{1}{3}v_{Rd,c} = ${num(q.thirdVRdc, 1)}\)` + '<br>' +
      String.raw`\(a_{sw} = ${num(q.asw, 2)}\ \text{cm}^2/\text{m}^2\,;\ v_{Rd,s} = ${num(q.vRds, 1)}\ \text{kN/m}\)`;
  }

  function bericht(projektName, ergebnisse, total, global) {
    const seiten = [];
    const seitenZahl = 1 + 2 * ergebnisse.length;
    let seite = 1;
    const footer = () => `<div class="a4-footer"><span>ZPF Ingenieure Basel · SIA 262:2025</span><span>Seite ${seite} von ${seitenZahl}</span></div>`;
    const header = (titel, sub) => `<div class="a4-header"><div><img src="assets/zpf_logo.svg" alt="ZPF Ingenieure Basel" style="height:16px; margin-bottom:4px;" /><h3>${esc(titel)}</h3><div class="sub">${esc(sub)}</div></div></div>`;

    // Seite 1: Projektübersicht & Mengen
    const mengenZeilen = ergebnisse.map(r => {
      const p = r.position, m = r.mengen;
      return `<tr><td class="left">${esc(p.name)}</td><td>${p.h}</td><td>${p.beton}</td><td>Φ${p.ds}/${p.s}</td><td>${fmt(p.flaeche, 1)}</td><td>${fmt(m.kubatur, 2)}</td><td>${fmt(Math.round(m.tonnage1), 0)}</td><td>${fmt(Math.round(m.tonnage13), 0)}</td></tr>`;
    }).join('');
    seiten.push(`<article class="a4-page"><div>${header('Statikbericht – Projektübersicht & Mengen', (projektName || 'Projekt') + ' · Nachweise nach SIA 262:2025')}
      <div class="a4-grid"><div class="a4-block"><div class="a4-block-title">1. Globale Parameter</div>
        <div class="kv-row"><span class="kv-key">Bewehrungsstahl</span><span class="kv-val">${esc(global.stahl)} (500/435 MPa)</span></div>
        <div class="kv-row"><span class="kv-key">Betondeckung c_v,o / c_v,u</span><span class="kv-val">${global.cvO} / ${global.cvU} mm</span></div>
        <div class="kv-row"><span class="kv-key">Rissbreite w_nom</span><span class="kv-val">${num(global.wNom, 2)} mm</span></div></div>
      <div class="a4-block"><div class="a4-block-title">2. GZT-Parameter</div>
        <div class="kv-row"><span class="kv-key">Druckfeldneigung α</span><span class="kv-val">${global.alpha}°</span></div>
        <div class="kv-row"><span class="kv-key">Grösstkorn D_max</span><span class="kv-val">${global.dMax} mm</span></div>
        <div class="kv-row"><span class="kv-key">Norm</span><span class="kv-val">SIA 262:2025</span></div></div></div>
      <div class="a4-block"><div class="a4-block-title">3. Mengentabelle</div><table class="calc" style="font-size:8.5pt;"><thead><tr><th class="left">Position</th><th>h</th><th>Beton</th><th>Bewehrung</th><th>Fläche [m²]</th><th>Beton [m³]</th><th>Stahl 1.0 [kg]</th><th>Stahl ×1.3 [kg]</th></tr></thead><tbody>${mengenZeilen}</tbody>
      <tfoot><tr><td class="left" colspan="5">Total</td><td>${fmt(total.kubatur, 2)}</td><td>${fmt(Math.round(total.tonnage1), 0)}</td><td>${fmt(Math.round(total.tonnage13), 0)}</td></tr></tfoot></table></div>
      </div>${footer()}</article>`);
    seite++;

    ergebnisse.forEach((r, i) => {
      const p = r.position;
      seiten.push(`<article class="a4-page"><div>${header('Statikbericht – ' + p.name, 'Nachweise & Biegung · h = ' + p.h + ' mm · SIA 262:2025')}
        <div class="a4-block"><div class="a4-block-title">1. Mindestbewehrung (GZG) – Schritt für Schritt</div><div class="a4-formula">${formelZeilen(r)}</div></div>
        <div class="a4-block"><div class="a4-block-title">2. Biegung GZT – Schritt für Schritt</div><div class="a4-formula">${biegungGztFormeln(r)}</div></div>
        <div class="a4-block"><div class="a4-block-title">3. Biegung GZG – M-χ-Beziehung</div><div class="a4-formula">${biegungGzgFormeln(r)}</div><div class="a4-mchi" data-mchi="${i}"></div></div>
        </div>${footer()}</article>`);
      seite++;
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
    gztRows, gzgRows, qkRows, mengenRows,
    bericht
  };
});
