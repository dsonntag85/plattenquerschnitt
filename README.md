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
