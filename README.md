# plattenquerschnitt

Web-Tool zur Bemessung von Betonplatten nach **SIA 262:2025** (Mindestbewehrung GZG, Biege- und Querkraftwiderstand GZT) mit prüfbarem Statikbericht als PDF.

## Zielbild

- **Landing Page:** Neue Berechnung (Einzelquerschnitt) · Neues Projekt (mehrere Querschnitte) · Datei öffnen
- **Rechen-Engine:** C# mit kommentierten Formeln (Normreferenz, Herleitung, Zahlenbeispiel) und Unit-Test pro Formel, als WebAssembly im Browser (offline-fähig)
- **Frontend:** JavaScript, Single-Page-Flow: Landing → Editor → Ergebnisse → Mengentabelle → Statikbericht
- **Speicherung:** JSON-Dateien lokal beim Benutzer (nur vollständige Eingaben speicherbar)
- **Hosting:** statisches Webspace

## Status

Architektur und UX/UI in Definition – Prototyp folgt.
