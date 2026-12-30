# Berechnung der Momenten-Krümmungs-Beziehung (M-χ)

Stahlbetonquerschnitte nach SIA 262 / Zilch & Zehetmaier.

> **Ergänzung:** N_Ed ist immer **0** (reine Biegung ohne Normalkraft). Verweise auf N_Ed können ignoriert werden – die Bisektion sucht dann den Zustand mit N_int = 0, und M_cr reduziert sich auf f_ct · W_iu / 10⁶.

## Aufgabe

Entwickle ein Berechnungsmodul für die nichtlineare Momenten-Krümmungs-Beziehung (M-χ) eines einfach oder doppelt bewehrten Stahlbeton-Rechteckquerschnitts unter konstanter Normalkraft N_Ed (= 0).

## 1. Vorzeichenkonvention & Einheiten
- Geometrie: [mm], Kräfte: [N] (Eingabe N_Ed in [kN], Druck positiv, Zug negativ), Momente: [kNm], Spannungen/E-Moduln: [N/mm²], Krümmung χ: [1/m] (intern in [1/mm], Ausgabe × 1000).
- Dehnungen ε: Druck negativ (< 0), Zug positiv (> 0).
- Koordinate z gemessen vom oberen Querschnittsrand (z = 0 oben, z = h unten).

## 2. Eingabeparameter
1. Querschnitt:
   - Breite b [mm], Höhe h [mm], trocknender Umfang u [mm] (Standard: u = 2*(b + h)), wirksame Dicke h_0 = 2 * (b * h) / u.
2. Bewehrung (diskrete Lagen i = 1..n):
   - Zugbänder oben und unten (je 1–2 Lagen): Stabanzahl n_i, Durchmesser d_s,i [mm], Randabstand a_i [mm] (d_i = a_i oben bzw. d_i = h - a_i unten).
   - Horizontale Stegbewehrung: Anzahl Lagen n_steg, Durchmesser d_ss [mm], Teilung s_s [mm], automatisch gleichmässig zwischen den inneren Zugbandlagen verteilt.
   - Bügelbewehrung (informativ): Schnittigkeit n_w, Durchmesser d_sw [mm], Abstand s_w [mm].
3. Baustoffkennwerte:
   - Beton: f_cd [N/mm²] (daraus f_ck = 1.5 * f_cd, f_cm = f_ck + 8, E_cm = 10000 * f_cm^(1/3)), Betonzugfestigkeit f_ct [N/mm²].
   - Grenzstauchungen Beton (Kurzzeit): ε_c1d = -0.002, ε_c2d = -0.003.
   - Betonstahl: E_s = 205000 N/mm², Fliessgrenze f_sd [N/mm²] (ε_sd = f_sd / E_s).
   - Betonstahl ohne Verfestigung: f_td = f_sd für alle Klassen (Plateau nach der Fliessgrenze, auch in der M-χ-Beziehung).
   - Duktilitätsklasse (nur für ε_ud): A: ε_ud = 0.025, B/ohne: ε_ud = 0.045, C: ε_ud = 0.065
4. Langzeitverhalten (SIA 262) & Tension Stiffening:
   - Modus: Kurzzeit/GZT (φ = 0, ε_cs = 0) vs. Langzeit/GZG (φ > 0, ε_cs < 0).
   - Relative Luftfeuchte RH [%], Betonalter bei Belastungsbeginn t_0 [d].
   - Mitwirkungsbeiwert β [-] für Tension Stiffening: β = 1.0 (Kurzzeit) oder β = 0.5 (Dauer-/Wechsellast).
5. Einwirkung:
   - Normalkraft N_Ed [kN] (= 0, konstant je Lastfall).

## 3. Materialgesetze & Langzeitmodell (SIA 262)
1. Kriechen & Schwinden (nur im Modus Langzeit/GZG aktiv, sonst φ = 0 und ε_cs = 0):
   - Endkriechzahl φ(∞, t_0) = β_fc * φ_RH * β(t_0) nach SIA 262 Ziff. 3.1.2.5.3 (Tabelle 4 & Figur 2 aus f_ck, h_0, RH, t_0).
   - Endschwindmass ε_cs,∞ = ε_cd,∞ + ε_ca,∞ nach SIA 262 Ziff. 3.1.2.5.7 (Trockenschwinden + autogenes Schwinden, negativ).
   - Effektiver Betonmodul: E_c,eff = E_cm / (1 + φ).
   - Gestreckte Betonstauchung: ε_c1,eff = ε_c1d * (1 + φ).
2. Spannungs-Dehnungs-Linie Beton (Zustand II):
   - Für ε_c >= 0 (Zug): σ_c = 0 (zugschlaff).
   - Für ε_c1,eff < ε_c < 0: σ_c = -f_cd * [1 - (1 - ε_c / ε_c1,eff)^2] (Parabel).
   - Für ε_c <= ε_c1,eff: σ_c = -f_cd (Rechteck).
3. Spannungs-Dehnungs-Linie Betonstahl (keine Verfestigung):
   - Für |ε_s| <= ε_sd: σ_s = E_s * ε_s.
   - Für ε_s > ε_sd: σ_s = f_sd (Plateau).
   - Für ε_s < -ε_sd: σ_s = -f_sd.

## 4. Berechnungsalgorithmus

### Schritt 1: Zustand I (ungerissen) & Rissmoment M_cr
- Berechne ideelle Querschnittswerte mit α_e = E_s / E_c,eff:
  * A_i = b*h + Σ (α_e - 1)*A_s,k
  * z_s,i = [b*h*(h/2) + Σ (α_e - 1)*A_s,k*d_k] / A_i
  * I_i = b*h³/12 + b*h*(h/2 - z_s,i)² + Σ (α_e - 1)*A_s,k*(d_k - z_s,i)²
  * W_iu = I_i / (h - z_s,i)
- Berücksichtige ggf. Schwindzwang σ_c,cs aus behinderter Schwinddehnung ε_cs.
- Rissmoment: M_cr = (f_ct + N_Ed*1000 / A_i - σ_c,cs) * W_iu / 10^6 [kNm] (mit N_Ed = 0: M_cr = (f_ct - σ_c,cs) * W_iu / 10^6).
- Zugehörige ungerissene Risskrümmung: χ_I,cr = (M_cr * 10^6) / (E_c,eff * I_i) * 1000 + χ_cs,I [1/m].

### Schritt 2: Schnittgrössenintegration bei gegebener Dehnungsebene (ε_oben, ε_unten)
- Krümmung: χ = (ε_unten - ε_oben) / h [1/mm].
- Druckzonenhöhe x: x = h * (-ε_oben) / (ε_unten - ε_oben) (begrenzt auf [0, h]).
- Diskretisiere den Betonquerschnitt in m = 120 horizontale Lamellen der Dicke dz = h / m:
  * In Lamellenmitte z_k: Dehnung ε(z_k) = ε_oben + χ * z_k (abzüglich ε_cs für die spannungsabhängige Betondehnung).
  * Summiere Betonkräfte F_c,k = σ_c(ε) * b * dz und Momente um die Schwerachse (z_k - h/2).
- Addiere für jede diskrete Bewehrungslage j (in Tiefe d_j):
  * Stahlkraft abzüglich verdrängter Betonfläche: F_s,j = [σ_s(ε(d_j)) - σ_c(ε(d_j))] * A_s,j.
- Ergebnis: Normalkraft N_int [kN] und Biegemoment M_int [kNm].

### Schritt 3: Bruchzustand (M_Rd, χ_II,u, x_u)
- Parametrisiere den vollständigen Grenzdehnungsbereich t ∈ [0, 1] vom reinen Zugversagen (ε_unten = ε_ud, ε_oben = ε_ud) über Biegezug/Biegedruck (ε_oben = ε_c2d, ε_unten = ε_ud → 0) bis zum reinen Druckversagen (ε_oben = ε_c1d, ε_unten = ε_c1d).
- Suche per Bisektion (60 Iterationen) den Parameter t, für den N_int(t) = N_Ed (= 0) gilt.
- Daraus ergeben sich Bruchmoment M_Rd, Bruchnulllinie x_u und nackte Bruchkrümmung χ_II,u.

### Schritt 4: Punktweise M-χ-Kurve & Fliesspunkt (M_y, χ_y)
- Unterteile den Krümmungsbereich χ_II in N = 50 äquidistante Schritte von 0 bis χ_II,u.
- Suche für jedes χ_II per Bisektion über die obere Randdehnung ε_oben (mit ε_unten = ε_oben + χ_II * h) den Zustand mit N_int = N_Ed (= 0) und berechne M_i.
- Fliesspunkt (M_y, χ_y): Erster Schritt, bei dem die unterste Zugbewehrungslage ε_s >= ε_sd erreicht.

### Schritt 5: Mitwirkung des Betons zwischen den Rissen (Tension Stiffening nach Zilch/Zehetmaier)
- Für alle Punkte mit M_i > M_cr wird ein Sprung beim Rissmoment vermieden, indem die mittlere Krümmung χ_m stetig zwischen Zustand I und Zustand II interpoliert wird:
  * Schädigungsbeiwert: ζ = 1 - β * (M_cr / M_i)²
  * Ungerissene Krümmung bei M_i: χ_I(M_i) = (M_i * 10^6) / (E_c,eff * I_i) * 1000 + χ_cs,I
  * Mittlere Krümmung: χ_m = (1 - ζ) * χ_I(M_i) + ζ * χ_II(M_i)
- Kurvenpunkte sind damit: (0, 0) → (χ_I,cr, M_cr) → (χ_m,i, M_i) für alle M_i > M_cr bis (χ_u,m, M_Rd).

## 5. Erwartete Ausgaben
- Kennwerte je Lastfall N_Ed (= 0): M_cr, χ_cr, M_y, χ_y, M_Rd, χ_u, Krümmungsduktilität μ_χ = χ_u / χ_y, Nulllinie x_u, bezogene Druckzonenhöhe x_u / d_max.
- Vollständige Wertetabelle (χ_m [1/m], M [kNm]) und grafische Darstellung der M-χ-Kurve(n) inklusive markierter Fliesspunkte.

## 6. Ergänzung: m_Rd,GZG

### 6.1 Zustand II (neuer Hauptwert)

- Elastischer Beton, dreieckige Druckzone und Stahl mit σ_s,adm.
- α_e = E_s/E_cm; ρ = A_s/(b·d).
- Aus N = 0 folgt x² = 2·α_e·ρ·(d−x); positive Lösung: x = d·(√((α_e·ρ)² + 2·α_e·ρ) − α_e·ρ); z = d − x/3.
- m_Rd,GZG = σ_s,adm·A_s·z/10⁶ [kNm/m].
- Implementiert als `MChi.GzgZustandIi(...)` / `Biegung.MrdGzgZustandIi(...)` bzw. `MChi.gzgZustandIi(...)` / `MChi.mrdGzgZustandIi(...)`.

### 6.2 M-χ-Kurve (bisherige Implementierung)

Implementiert als `MChi.MomentBeiStahlspannung(...)` (GZG, z. B. σ_s,ziel = σ_s,adm aus dem Rissbreitennachweis).

- Lineare Dehnungsverteilung um die Nulllinie x: **ε(z) = χ·(z − x)**.
- Stahldehnung in der massgebenden Zuglage (grösste Lagedistanz d): **ε_s = χ·(d − x)**.
- Stahlspannung: **σ_s = SigmaStahl(ε_s)** (elastisch: σ_s = E_s·ε_s).
- Für jeden Krümmungswert χ ∈ [0, χ_II,u] wird x über N_int = 0 bestimmt (Bisektion über ε_oben = −χ·x).
- σ_s,ziel ist erreicht, wenn **χ·(d − x) = ε_s,ziel**; die Bisektion über χ liefert M, χ, x, ε_s, σ_s und den inneren Hebelarm **z = M/T** mit T = σ_s·A_s.
- Wird σ_s,ziel vor dem Bruchzustand nicht erreicht (σ_s,ziel > σ_s,max am Bruchpunkt), wird M auf **M_Rd** begrenzt und `ZielErreicht = false` gesetzt.
- Anwendung auf die zwei Richtungen: getrennte Querschnitte mit d_x bzw. d_y; als Einzelstab-Streifen mit b = s und einer Lage, danach Umrechnung M·1000/s [kNm/m].
- **fSk (optional):** Für den GZG-Nachweis ist der Stahl mit der charakteristischen Streckgrenze f_sk anzusetzen (γ_s = 1.0; SIA 262 erlaubt für die Rissbreitenbegrenzung σ_s-Werte über f_sd bis f_sk). Der Parameter `fSk` setzt den Stahl elastisch bis f_sk und kappt ihn danach bei f_sk. Beispiel P1: σ_s,adm = 489.7 MPa < f_sk = 500 MPa → erreichbar, m_Rd,GZG,x = 38.48 kNm/m (χ = 0.0196 1/m, x = 42.97 mm, z = 150.08 mm). Ohne `fSk` würde der Wert auf M_Rd begrenzt (`ZielErreicht = false`).
- **GZT-M-χ mit Designwerten:** `analyseGzt(...)` verwendet für die im Diagramm gezeigte Kurve `f_cd` und `f_sd` als Designwerte. Für B500B wird derselbe `f_sd`-Wert wie im GZT-Nachweis übergeben (500/1.15, im Tool auf 435 MPa gerundet).
- **GZG und Diagramm:** Die charakteristische GZG-Analyse (`analyseGzg`, `fSk = f_yk`, `γ_s = 1.0`) bleibt für `σ_s,adm` und die GZG-Ergebnisansicht erhalten. Der informative GZG-Punkt im Prototyp und Statikbericht wird mit `χ_GZG = (σ_s,adm/E_s)/(d−x)` und dem durch Interpolation der dargestellten Kurve bestimmten Moment positioniert. Beschriftet wird nur `χ_GZG` an der x-Achse, ohne numerischen M-Wert; es gibt keine GZG-Widerstandslinie, keinen GZT-Text und keine GZT-Kennwerte unter dem Diagramm. Die Legende lautet „M-χ (mit Tension stiffening)“ und „M-χ (nur Zustand II)“.

## 7. Visualisierung der M-χ-Kurve

`MChiSvg.KurveAlsSvg(...)` erzeugt ein dependency-freies SVG-Diagramm (χ [1/m] über M) mit:
- gemittelter Kurve mit Tension Stiffening (durchgezogen) und optional nackter Zustand-II-Kurve χ_II (gestrichelt),
- markierten Kennpunkten M_cr, M_y (Fliesspunkt, falls vorhanden) und M_Rd,
- optionaler Skalierung der Momente (`mFaktor`, z. B. 1000/s für [kNm/m] beim Einzelstab-Streifen b = s; Achsentitel über `mAchse`).

Das SVG kann im Statikbericht/PDF und im Frontend eingebettet werden.
Beispiel: [docs/m-chi-p1.svg](m-chi-p1.svg) — P1, Richtung x (h = 200 mm, Φ10, s = 150 mm, f_sk = 500 MPa), M in [kNm/m].
