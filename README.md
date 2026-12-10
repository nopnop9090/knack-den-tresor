# Knack den Tresor – Browser-Remake

[![Developed by AI, not by humans](public/badges/developed-ink.svg)](https://notbyhumans.fyi)

Remake des Atari-ST-Kunst-Handelsspiels „Knack den Tresor“ von Andreas Langmaack (Public Domain, V1.9)
für den Browser.

[![Play now](docs/play-now.svg)](https://nopnop9090.github.io/knack-den-tresor/)

Direkt im Browser spielen: **https://nopnop9090.github.io/knack-den-tresor/** (auch auf Tablet und Smartphone,
installierbar als Web-App).

[![Screenshot: Deckblatt mit Auktionen, Termingeschäften und Kacheln](docs/screenshot.jpg)](https://nopnop9090.github.io/knack-den-tresor/)

- [Plan](docs/PLAN.md)
- [Was über das Original bekannt ist](docs/original/README.md)
- [Abweichungen vom Original](docs/DEVIATIONS.md)
- Archivversion: [`original/TRESOR`](original/TRESOR)
- [Rechtliche Bestandsaufnahme](docs/LEGAL.md)

## Starten

```
npm install
npm run dev      # Entwicklungsserver, http://localhost:5173
npm test         # Regeltests der Engine (Vitest)
npm run build    # statische Seite in dist/
```

## Aufbau

- `src/engine/`: Spielregeln ohne Oberfläche (TypeScript), je Regel ein Verweis auf `docs/spec/`.
- `src/ui/`: Oberfläche ohne Framework. `ebenen/` enthält je Bildschirm des Originals eine Datei
  (Deckblatt, Reisen, Auktion, Galerie, Sammlung, Bank, Markt und Lager, Plantage, Transport/Zentrale,
  Übersicht, Tresor abspeichern, Rebellion, Spielende).
- `public/packs/<name>/manifest.json`: austauschbare Bildpakete (siehe `docs/LEGAL.md`). Das Paket `neutral`
  wird im Code erzeugt (`src/ui/bilder.ts`). Das Paket `gemeinfrei` enthält Abbildungen gemeinfreier Gemälde von
  Wikimedia Commons (Nachweis in `docs/BILDNACHWEIS.md`); auswählbar auf dem Titelbildschirm.
- Spielstände liegen im Browser (localStorage) und lassen sich als Datei exportieren. Original-Spielstände
  (`*.TRE`) können geladen werden.

## Auf Tablet und Smartphone

Das Spiel passt sich an schmale Bildschirme an (Karte mit Zoom per Finger, Städteliste beim Reisen). Im Browser über „Zum Startbildschirm hinzufügen“ lässt es sich als Web-App installieren und danach auch offline spielen.
