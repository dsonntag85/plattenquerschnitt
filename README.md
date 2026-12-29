# plattenquerschnitt

Web-Tool zur Bemessung von Betonplatten nach **SIA 262:2025** (Mindestbewehrung GZG, Biege- und Querkraftwiderstand GZT) mit prüfbarem Statikbericht als PDF.

## Zielbild

- **Landing Page:** Neue Berechnung (Einzelquerschnitt) · Neues Projekt (mehrere Querschnitte) · Datei öffnen
- **Rechen-Engine:** C# mit kommentierten Formeln (Normreferenz, Herleitung, Zahlenbeispiel) und Unit-Test pro Formel, als WebAssembly im Browser (offline-fähig)
- **Frontend:** JavaScript, Single-Page-Flow: Landing → Editor → Ergebnisse → Mengentabelle → Statikbericht
- **Speicherung:** JSON-Dateien lokal beim Benutzer (nur vollständige Eingaben speicherbar)
- **Hosting:** statisches Webspace

## Status

- **UX-Prototyp:** `ux-prototyp.html` — live unter https://dsonntag85.github.io/plattenquerschnitt/ux-prototyp.html
- **M-χ-Modul (JavaScript):** `assets/m-chi.js` — Port der C#-Engine (SIA 262 / Zilch & Zehetmaier, N_Ed = 0): Zustand I, Schnittgrössenintegration, Bruchzustand, M-χ-Kurve mit Tension Stiffening und m_Rd,GZG bei σ_s,adm (Stahl bis f_sk, γ_s = 1.0)
- **M-χ-Diagramm:** `assets/m-chi-diagram.js` — SVG mit M_cr, M_y, M_Rd und GZG-Arbeitspunkt; interaktiv im Prototyp (Position/Richtung wählbar) und im Statikbericht/PDF eingebettet
- **Tests (Node):**
  - `node tests/m-chi.test.js` — JS-Port gegen C#-Referenzwerte (`tests/m-chi-reference.json`)
  - `node tests/prototype.test.js` — Prototyp-Skripte mit DOM-Stub, Diagramm- und Bericht-Einbettung
- **Vorschau:** [M-χ P1, Richtung x](docs/m-chi-p1-x.svg) · [M-χ P2, Richtung x](docs/m-chi-p2-x.svg)
- **C#-Engine:** Branch `vibe/engine-grundgeruest-8dd1b1` (PR #2), Spec in `docs/m-k-beziehung.md`

## Live-Berechnung und JSON (Punkt 2)

- `assets/calc.js`: Berechnungskern für alle Nachweise (Mindestbewehrung, Biegung GZT/GZG, Querkraft, Mengen) plus JSON-Serialisierung. Betonkennwerte: f_cd = f_ck/1.5 (gerundet auf 0.5), f_ctm = 0.3·f_ck^(2/3) (gerundet auf 0.1) — reproduziert C25/30 → 16.5/2.6 und C30/37 → 20.0/2.9.
- `assets/render.js`: reine HTML-Builder für Editor, Ergebnisse und Statikbericht (1 + 2·N Seiten).
- `assets/app.js`: State, Events und JSON-Import/Export lokal im Browser (Speichern/Laden als Datei).
- Editor: neue Spalte h [mm] pro Position; a_s,erf und Ausnutzung werden live berechnet.
- Korrekturen gegenüber den Demo-Werten: P2-Querkraft rechnet jetzt mit C30/37 (v_Rd,c = 1589.6 statt 1311.5 kN/m) und der Bewehrungsgehalt wird aus 4 Lagen bestimmt (P2: 78.9 statt 98.7 kg/m³; Tonnagen und Totals passen sich an).
- Tests: `node tests/calc.test.js` (75 Prüfungen), `node tests/render.test.js` (31), `node tests/prototype.test.js` (28 Integration mit DOM-Stub).
