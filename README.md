# plattenquerschnitt

Web-Tool zur Bemessung von Betonplatten nach **SIA 262:2025** (Mindestbewehrung GZG, Biege- und Querkraftwiderstand GZT) mit prüfbarem Statikbericht als PDF.

## Zielbild

- **Landing Page:** Neue Berechnung („Berechnung mehrerer Querschnitte für plattenartige Bauteile (Decken, Wände, Bodenplatte)“) · Datei öffnen
- **Rechen-Engine:** C# mit kommentierten Formeln (Normreferenz, Herleitung, Zahlenbeispiel) und Unit-Test pro Formel, als WebAssembly im Browser (offline-fähig)
- **Frontend:** JavaScript, Single-Page-Flow: Landing → Editor → Ergebnisse → Mengentabelle → Statikbericht
- **Speicherung:** JSON-Dateien lokal beim Benutzer (nur vollständige Eingaben speicherbar)
- **Hosting:** statisches Webspace

## Status

- **UX-Prototyp:** `ux-prototyp.html` — live unter https://dsonntag85.github.io/plattenquerschnitt/ux-prototyp.html
- **M-χ-Modul (JavaScript):** `assets/m-chi.js` — Port der C#-Engine (SIA 262 / Zilch & Zehetmaier, N_Ed = 0): Zustand I, Schnittgrössenintegration, Bruchzustand und M-χ-Kurve mit Tension Stiffening; GZT-Designkurve mit `f_cd`/`f_sd`, GZG-Hauptwert nach elastischem Zustand II mit dreieckiger Druckzone
- **M-χ-Diagramm:** `assets/m-chi-diagram.js` — SVG mit den Kurven, der GZT-Referenzlinie ohne Text und ohne GZT-Kennwerte unter dem Diagramm sowie einem informativen GZG-Punkt, dessen `χ_GZG` nur an der x-Achse ohne numerischen M-Wert beschriftet ist; Legende „M-χ (mit Tension stiffening)“ und „M-χ (nur Zustand II)“; auf Seite 2 als **ein optionales Panel mit Positions- und Richtungs-Dropdown**, im Statikbericht/PDF für jeden Querschnitt eingebettet
- **Querschnittsskizze:** `assets/querschnitt-skizze.js` — massstäbliche y–z-SVG mit z positiv nach unten und Lagen 1–4 von unten nach oben; x = Lagen 1/4 als Schnittkreise (`m_x` um y, `σ_x`), y = Lagen 2/3 als Linien (`m_y` um x, `σ_y`); Bauteilstärke, Betondeckung, `dx`/`dy`, ausserhalb vermasste GZT-Nulllinie, direkter Φ-Marker und Teilung, ohne Lagnenlegende; ausschliesslich im Statikbericht als Abschnitt 5 pro Position
- **Tests (Node):**
  - `node tests/m-chi.test.js` — JS-Port gegen C#-Referenzwerte (`tests/m-chi-reference.json`)
  - `node tests/prototype.test.js` — Prototyp-Skripte mit DOM-Stub, Diagramm- und Bericht-Einbettung
- **Vorschau:** [M-χ P1, Richtung x](docs/m-chi-p1-x.svg) · [M-χ P2, Richtung x](docs/m-chi-p2-x.svg)
- **C#-Engine:** Branch `vibe/engine-grundgeruest-8dd1b1` (PR #2), Spec in `docs/m-k-beziehung.md`

## Live-Berechnung und JSON (Punkt 2)

- `assets/calc.js`: Berechnungskern für alle Nachweise (Mindestbewehrung, Biegung GZT/GZG, Querkraft, Mengen) plus JSON-Serialisierung. Betonkennwerte: f_cd = f_ck/1.5 (gerundet auf 0.5), f_ctm = 0.3·f_ck^(2/3) (gerundet auf 0.1) — reproduziert C25/30 → 16.5/2.6 und C30/37 → 20.0/2.9.
- `assets/render.js`: reine HTML-Builder für Editor, Ergebnisse und Statikbericht (4·N Seiten inklusive Querschnittsskizze).
- `assets/app.js`: State, Events und JSON-Import/Export lokal im Browser (Speichern/Laden als Datei).
- Mengentabelle: CSV-Export mit Semikolon, UTF-8-BOM und Totalzeile für Excel; Download über den Button „Mengentabelle exportieren“.
- Editor: neue Spalte h [mm] pro Position; a_s,erf und Ausnutzung werden live berechnet.
- Korrekturen gegenüber den Demo-Werten: P2-Querkraft rechnet jetzt mit C30/37 (v_Rd,c = 1589.6 statt 1311.5 kN/m) und der Bewehrungsgehalt wird aus 4 Lagen bestimmt (P2: 78.9 statt 98.7 kg/m³; Tonnagen und Totals passen sich an).
- Tests: `node tests/calc.test.js` (105 Prüfungen), `node tests/render.test.js` (110), `node tests/m-chi.test.js` (970), `node tests/prototype.test.js` (103 Integration mit DOM-Stub).

## Rechen-Engine: Entscheidung

- **Führende Browser-Implementierung: JavaScript** (`assets/m-chi.js`). Begründung: statisches Hosting (GitHub Pages), offline-fähig und gegen die C#-Engine validiert (965/965 Referenzprüfungen).
- **C#-Engine** (`src/Sia262.Engine`) bleibt als referenzierte, getestete Implementation (154 Tests, CI) und kann später als WebAssembly (Blazor) angebunden werden, falls ein optimierter Backend-Lauf gewünscht ist. Der NuGet-Restore für Blazor/WASM war in der Entwicklungs-Sandbox nicht möglich.
- **Offline:** MathJax ist lokal gebündelt (`assets/mathjax/tex-mml-svg.js`, SVG-Output ohne externe Font-Dateien).
- **CI:** `.github/workflows/js.yml` führt die JS-Tests bei Push und Pull Request aus.

## Statikbericht und Normgrundlagen

- Der Bericht enthält vollständige Herleitungen (Zeichen = Zahlenwerte = Resultat) für Mindestbewehrung, Biegung GZT, Biegung GZG (Zustand II) und Querkraft; nur zu lange Formeln werden in zwei Zeilen aufgeteilt, wobei die zweite Zeile den linken Ausdruck wiederholt und mit dem Zahlenwert endet. Kurze Formeln bleiben einzeilig, ohne horizontales Scrollen oder erzwungene Zeichenumbrüche. Die Mengenzusammenfassung ist nicht Bestandteil des Statikberichts.
- Seitenstruktur: pro Position 4 berechnungsbezogene Seiten (Mindestbewehrung/GZT, GZG mit M-χ-Diagramm, Querkraft, massstäbliche Querschnittsskizze) → insgesamt 4·N Seiten.
- Normbasis je Berechnung: `docs/normgrundlagen.md`; bekannte SIA-262-Referenzen (u. a. Ziff. 3.1.2.5.3 und 3.1.2.5.7 für Langzeit) sind dort vermerkt, offene Fundstellen sind markiert.

## Validierung und UX

- `Calc.validiereProjekt(...)` prüft alle Eingaben (Wertebereiche und Pflichtfelder); nur gültige Projekte können als JSON gespeichert werden.
- `Calc.projektAusJson(...)` validiert beim Laden und wirft verständliche Fehlermeldungen.
- Numerische Eingabefelder zeigen Browser-Meldungen bei ungültigen Werten (z. B. Teilung s > 0, k_s zwischen 0 und 1, α zwischen 0 und 90°); das Datenmodell bleibt bei ungültigen Werten unverändert.

## UX-Feinschliff (Schweizer Standardmasse & Katalog)

- Stabdurchmesser Φ und φ_w als Dropdown mit Schweizer Standardmassen (8, 10, 12, 14, 16, 18, 20, 22, 26, 30 mm).
- Einheitlicher Katalog: „Neue Berechnung“ und „Neues Projekt“ sind ein Flow – beliebig viele Positionen, eine Einzelberechnung = eine Position.
- Druckfeldneigung α und Grösstkorn D_max stehen beim Querkraftwiderstand GZT; Spaltenreihenfolge in der Positionstabelle: h vor Betongüte.
- Seite 2: nur **ein optionales M-χ-Panel** (Klick auf den Header zum Ein-/Ausblenden) mit Positions- und Richtungs-Dropdown; Querschnitts-/Koordinatengrafiken (Lagenbild, Isometrie) wurden entfernt.
- Mindestbewehrung für **zentrischen Zug**: k_t,Riss mit t = min(h;500) und k_t,Fliess mit t = h (getrennt), f_ct,eff = k_t·f_ctm, h_eff = min(h;500); a_s,Riss/a_s,Fliess für eine Richtung (2 Lagen: unten + oben) **durch 2 für eine Lage**. Herleitung zeigt nur a_s,erf pro geklicktem Bauteil.
- Gelbe Prototyp-Infoblätter und hardcodierte Demo-Zeilen entfernt.
- Betonstahl fest B500B (kein Dropdown, auch beim JSON-Laden erzwungen); Verfestigung im Stahl auch in der M-χ-Beziehung nicht berücksichtigt (Plateau bei f_sd, f_td = f_sd).
- Formel-Notation in der UI durchgehend mit Tiefstellung statt Underscore (HTML `<sub>`, SVG-`tspan`; in Plain-Text-Meldungen Unicode-Tiefstellung wie kₛ, wₙₒₘ). LaTeX-Formeln im Bericht bleiben unverändert.
- Rissbreite wₙₒₘ Default „Normale Anforderungen“ (0.70 mm). Projektnamen-Beispiel: `4XXX - Projektname - Bauteil`. Die Modifikation der Zugfestigkeit (kₛ) ist nicht normkonform und wurde vollständig entfernt.
- JSON-Export verwendet einen bereinigten Dateinamen aus dem Projektnamen (`Calc.dateinameFuerProjekt`).

## Stabdurchmesser und Header

- Φ und φ_w werden als Dropdown nur mit den schweizer Standardmassen angeboten: **8, 10, 12, 14, 16, 18, 20, 22, 26, 30 mm** (`Calc.STABDUESCHMESSER`); Validierung und `appUpdate` prüfen dieselbe Liste.
- Header-Untertitel: „Bemessung nach SIA 262:2025" (ersetzt „UX/UI-Prototyp · nicht funktional · Beispielwerte").
