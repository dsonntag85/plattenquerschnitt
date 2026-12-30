# Normgrundlagen der Berechnungen

Tool: **plattenquerschnitt** nach **SIA 262:2025**. Diese Datei ordnet jeder Berechnung ihre Formel und Normbasis zu.

## Mindestbewehrung / Rissbreiten-Nachweis (GZG, zentrischer Zug)

- k_t = 1/(1+0.5·t), t in m (**SIA 262:2025 Ziff. 4.4.1.3, Gl. 100**)
- Getrennte k_t-Werte: **k_t,Riss** mit t = min(h ; 500 mm), **k_t,Fliess** mit t = h (Gesamtquerschnitt)
- f_ct,eff = k_t · f_ctm (**Ziff. 4.4.1.3, Gl. 99**)
- σ_s,adm = min(f_yk ; √(9·E_s·f_ctm·w_nom/Φ)) (**Gl. 102**)
- Wirksame Zugzone zentrischer Zug: h_eff = min(h ; 500 mm) (**Ziff. 4.4.2.3.7**, max. 500 mm, gilt auch für k_t)
- a_s,Riss = (f_ct,eff,Riss/σ_s,adm)·h_eff·10/2 [cm²/m]
- a_s,Fliess = (f_ct,eff,Fliess/f_yk)·h·10/2 [cm²/m]
- a_s,erf = max(a_s,Riss ; a_s,Fliess); Ausnutzung = a_s,erf/a_s,vorh

Grundlage: **SIA 262:2025**, Ziff. 4.4.1.3 (f_ct,eff und k_t), Gl. (102) (σ_s,adm) und Ziff. 4.4.2.3.7 (wirksame Zugzone zentrischer Zug, max. 500 mm).
Berechnung pro Richtung (gesamter Querschnitt, 2 Lagen: unten + oben) · **durch 2 für eine Lage** · Vergleich mit a_s,vorh pro Lage. Faktor 10 = Einheitumwandlung mm → cm²/m.

## Biegung GZT

- Achsenkonvention: m_x erzeugt Spannungen σ_x und dreht um die y-Achse; m_y erzeugt σ_y und dreht um die x-Achse. Im Querschnitt zeigt z positiv nach unten.
- d_x = h − c_v,u − 0.5·Φ; d_y = h − c_v,u − 1.5·Φ
- z = d − 0.5·(a_s,vorh·100·f_yd/(1000·f_cd))
- m_Rd = a_s,vorh·100·f_yd·z/10⁶ [kNm/m]

Grundlage: **SIA 262:2025** (Biegung, einfach bewehrter Querschnitt). Fundstelle wird ergänzt.

## Biegung GZG / Zustand II und M-χ-Diagramm

### Zustand II (Hauptwert)

- Annahme: gerissener Querschnitt, **elastischer Beton** und **dreieckige Druckzone**; Stahl mit σ_s,adm aus dem Rissbreitennachweis
- α_e = E_s/E_cm; ρ = A_s/(b·d); bei Ausgabe pro Meter b = 1000 mm und A_s in mm²/m
- Aus N = 0 folgt x² = 2·α_e·ρ·(d−x); die positive Lösung ist x = d·(√((α_e·ρ)² + 2·α_e·ρ) − α_e·ρ)
- z = d − x/3 (Schwerpunkt der dreieckigen Druckzone)
- m_Rd,GZG = σ_s,adm·A_s·z/10⁶ [kNm/m]
- χ = (σ_s,adm/E_s)/(d−x), Ausgabe ×1000 [1/m]

### M-χ-Diagramm

- Die M-χ-Kurve bleibt als optionales, ein-/ausblendbares Diagramm erhalten. Sie wird mit den GZT-Designwerten `f_cd` und `f_sd` gerechnet.
- Das Diagramm zeigt die GZT-Referenzlinie ohne Text und ohne GZT-Kennwerte unter dem Diagramm sowie einen informativen GZG-Punkt. Der Punkt wird mit dem durch Interpolation der dargestellten Kurve bestimmten Moment positioniert; `χ_GZG` wird nur an der x-Achse ohne numerischen M-Wert beschriftet. Keine GZG-Widerstandslinie. Legende: „M-χ (mit Tension stiffening)“ und „M-χ (nur Zustand II)“.
- Die massstäbliche Querschnittsskizze ist ausschliesslich im Statikbericht enthalten (Abschnitt 5 pro Position). Sie zeigt einen y–z-Schnitt mit z positiv nach unten und Lagen 1–4 von unten nach oben: x = Lagen 1/4 als Schnittkreise (`m_x` dreht um y und erzeugt `σ_x`), y = Lagen 2/3 als Linien (`m_y` dreht um x und erzeugt `σ_y`). Sie enthält Bauteilstärke, Betondeckung, `dx`/`dy`, Stabdurchmesser und Teilung; die Nulllinien-Vermassung liegt ausserhalb der Querschnittsgrafik. Die GZT-Nulllinie wird aus den vorhandenen `analyseGzt`-Ergebnissen übernommen.
- M-χ-Modul: Zustand I/Rissmoment, Schnittgrössenintegration (120 Lamellen), Bruchzustand (ULS), punktweise Kurve mit Fliesspunkt, Tension Stiffening nach **Zilch & Zehetmaier**
- Langzeit (Kriechen/Schwinden), falls später aktiv: **SIA 262 Ziff. 3.1.2.5.3** (Endkriechzahl, Tabelle 4 & Figur 2) und **Ziff. 3.1.2.5.7** (Endschwindmass) — wie in `docs/m-k-beziehung.md` spezifiziert

Grundlage des Zustand-II-Hauptwerts: die vom Benutzer gelieferte Herleitung; M-χ-Diagramm: **SIA 262:2025 / Zilch & Zehetmaier**.

## Querkraftwiderstand GZT

- k_g = max(1.2 ; 48/(16 + D_max·(60/f_ck)²))
- k_d = 1/(1+(f_yd/E_s)·d·k_g); v_Rd,Platte = k_d·τ_cd·d
- ε1 = ε_x + (ε_x+0.002)·cot²α mit ε_x = 0.5·f_yd/E_s
- k_c = 1/(1.2+55·ε1); v_Rd,c = k_c·f_cd·z·sinα·cosα
- a_sw = (π·φ_w²/4)·(1000/s_w)²; v_Rd,s = a_sw·100·z·f_yd·cotα/10⁶

Grundlage: **SIA 262:2025** (Querkraft mit Schubbewehrung, Druckfeldneigung α). Fundstelle wird ergänzt.

## Mengen

- V = A·h/1000 [m³]
- ρ_s = 4·a_s,vorh·785/h [kg/m³] (4 Lagen: x/y × 1./2. Lage; Stahlgewicht 7850 kg/m³)
- m_Stahl = ρ_s·V [kg]; 1.3-fach mit Faktor 1.3

Grundlage: geometrisch/physikalisch.

## Hinweis zu Fundstellen

Die Formeln sind im Code mit XML-Doku und Zahlenbeispielen hinterlegt (`src/Sia262.Engine`) und im Bericht dargestellt. Wo die exakte Normziffer noch offen ist, ist das hier vermerkt — es werden keine Fundstellen erfunden. Ergänzungen bitte mit der Norm SIA 262:2025 abgleichen.
