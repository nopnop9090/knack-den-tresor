# Veröffentlichung: Stand und offene Entscheidungen

Stand: 2026-12-10. Diese Liste sammelt, was vor einer öffentlichen Freigabe erledigt oder entschieden sein muss.
Rechtliche Einzelfragen stehen in [`LEGAL.md`](LEGAL.md) (F1–F10), die Abweichungen vom Original in
[`DEVIATIONS.md`](DEVIATIONS.md).

## Technisch fertig

- Spiel vollständig spielbar, alle Ebenen des Originals, Regeln nach der Disassembly, 74 automatische Tests.
- Statische Seite ohne Server: `npm run build` erzeugt `dist/` (relativ verlinkt mit `--base ./`), läuft auf jedem
  Webspace, offline als Web-App (PWA).
- Keine Anfragen an fremde Server beim Spielen (Badge und Bilder liegen lokal).
- Bildpakete: `neutral` (Standard, eigene Motive) und `gemeinfrei` (37 Werke, Nachweis in
  [`BILDNACHWEIS.md`](BILDNACHWEIS.md)).
- Keine personenbezogenen Daten des Projektinhabers im Repository (Prüfung und Historienbereinigung 2026-12-09).

## Vor der Freigabe zu entscheiden (Projektinhaber)

1. **Rechtliche Prüfung abwarten:** Antworten zu F1–F9 in `LEGAL.md`. Davon hängen die nächsten Punkte ab.
2. **Originaldateien im Repository:** `original/TRESOR/` (Programm, Bilder, Spielstände) und
   `docs/original/` (Screenshots aus dem Emulator, extrahierte Texte und Daten) sind für Analyse und Nachvollziehbarkeit
   da. Optionen für ein öffentliches Repository:
   - a) alles behalten (nur wenn F1/F9 das zulassen),
   - b) `original/TRESOR/` entfernen und nur auf die Bezugsquelle des PD-Originals verweisen, Screenshots behalten,
   - c) Analysematerial in ein privates Repository auslagern, öffentlich nur Remake und Spezifikation.
   Ein Entfernen aus der Historie wäre wie bei der Datenbereinigung ein Neuschreiben der Git-Historie.
3. **Lizenz des eigenen Codes:** bisher geplant „frei/gemeinfrei mit Quelltext“. Vorschlag nach F2: CC0 oder
   Unlicense für Code und eigene Texte; übernommene Originalinhalte (Dialogtexte, Zahlenwerte) ausdrücklich ausgenommen
   und mit Herkunft gekennzeichnet. Danach `LICENSE`-Datei anlegen und `package.json` (`"private": true`) anpassen.
4. **Hosting:** z. B. GitHub Pages (Repository öffentlich oder kostenpflichtiger Plan), eigener Webspace oder das
   vorhandene private Artifact. Für GitHub Pages liegt ein Arbeitsablauf bereit (siehe unten), der nur von Hand startet.
5. **Standard-Bildpaket:** `neutral` bleibt Standard, solange F6 offen ist. Nach positiver Prüfung kann `gemeinfrei`
   Standard werden.
6. **Kontakt/Impressum:** Ob eine öffentliche Seite in Deutschland ein Impressum braucht, ist Teil der rechtlichen
   Prüfung (F10, neu). Personenbezogene Angaben kommen erst nach dieser Entscheidung ins Projekt.

## Bereitgestellt

- `.github/workflows/pages.yml`: baut, testet und veröffentlicht `dist/` auf GitHub Pages. Startet **nur von Hand**
  (`workflow_dispatch`), damit nichts ungewollt öffentlich wird.

## Freigabe

2026-12-10: Repository öffentlich, Standardbranch `main`, Seite auf GitHub Pages:
https://nopnop9090.github.io/knack-den-tresor/ (Ablauf „GitHub Pages“ von Hand gestartet). Originaldateien bleiben
vorerst im Repository (Entscheidung Projektinhaber); Anwaltsprüfung, Lizenz und Impressum laufen nebenher.

## Nach der Freigabe

- Credits im Spiel und im README prüfen (Original: Andreas Langmaack, Version 1.9, Public Domain; Remake-Hinweis).
- Link auf die Seite in README eintragen (erledigt).
