# Plan: „Knack den Tresor“ im Browser

**Ziel:** Das Atari-ST-Spiel von Andreas Langmaack (V1.9, 1990) im Browser spielbar machen, mit neuer,
sauberer Oberfläche, aber so nah wie möglich am Original: gleiche Regeln, Abläufe, Zahlen, Texte und
Bildschirme („Ebenen“). Bilder, Karten und Plantagen werden zeitgemäß dargestellt. Der Quellcode ist
verloren, Grundlage ist die Archivversion in [`original/TRESOR`](../original/TRESOR).

Was über das Original schon bekannt ist, steht in [`docs/original/README.md`](original/README.md).

## Grundsätze

1. **Original zuerst.** Jede Regel im Remake verweist auf eine Quelle im Original (Quellenmarken wie
   `[UI]`, `[DATA:n]`, `[PIC:…]`, Adresse im Programm, Emulator-Screenshot).
2. **Abweichungen sind Entscheidungen.** Jede bewusste Abweichung bekommt einen Eintrag in
   [`docs/DEVIATIONS.md`](DEVIATIONS.md) mit ID, Originalverhalten, neuem Verhalten und Grund.
3. **Regeln getrennt von Oberfläche.** Die Spiellogik ist ein eigenständiges, testbares Modul ohne UI.
   So lässt sie sich gegen das Original prüfen und die Oberfläche kann frei modernisiert werden.
4. **Reproduzierbar.** Zufall über einen festen Seed, damit Testspiele wiederholbar sind.

## Phase 1: Original rekonstruieren und spezifizieren

Ziel ist eine vollständige Spielbeschreibung, aus der man das Spiel nachbauen kann.

1. **Emulator-Umgebung.** Hatari (ST, TOS 1.04/2.06, Monochrom-Monitor) mit dem Ordner `original/TRESOR`
   als GEMDOS-Laufwerk. Auf deinem PC oder in der Cloud mit Bildschirmaufnahmen.
2. **Referenzspiele aufzeichnen.** Alle Ebenen, Dialoge, Meldungen, Ereignisse und Minispiele
   (Auktion, Rebellion, Tresor, Rechner) per Screenshot und kurzen Notizen erfassen, Ablage unter
   `docs/original/screens/`. Spielstände (`*.TRE`) aus verschiedenen Phasen sichern.
3. **Datentabellen entschlüsseln.** Das Datensegment ist schon extrahiert
   ([`tresor19_data.tsv`](original/extracted/tresor19_data.tsv)). Offen sind die Bedeutung der
   Zahlenblöcke: Button-Koordinaten, Ertragstabellen je Stadt und Ware, Preise, Kursindizes,
   Fahrzeiten, Auktionskalender, Startwerte. Ergebnis: JSON-Dateien mit Kommentar je Tabelle.
4. **Spiellogik per Reverse Engineering.** `TRESOR19.PRG` ist kompiliertes GFA-BASIC 3.0. Vorgehen:
   Disassembly (z. B. Ghidra mit 68000), Erkennen der GFA-Laufzeitroutinen, Zuordnung von Code zu
   Texten über die Stringadressen, Beobachtung von Variablen im Hatari-Debugger. Schwerpunkte:
   Preise und Inflation, Aktienkurse, Ernte und Brache, Auktionsablauf und Gebote von „Langmaack“,
   Fälschungen und Ruf, Ereigniswahrscheinlichkeiten, Termingeschäfte, Transport und Schiffe,
   Rebellion, Tresor-Zahlenrätsel, Punktewertung, Ausstellungswechsel.
5. **Spezifikation schreiben.** Je Ebene und je System ein Dokument unter `docs/spec/`, mit Formeln,
   Abläufen, Texten und Quellenmarken. Unsichere Stellen markiert und begründet geschätzt.

**Ergebnis:** `docs/spec/*`, `data/*.json`, Screenshot-Archiv. Damit ist das Original dokumentiert,
auch unabhängig vom Remake.

## Phase 2: Spiellogik (Engine) bauen

1. **Projektgerüst:** TypeScript, Vite, Vitest für Tests. Reines Logikmodul `src/engine/`.
2. **Spielzustand und Zeit:** Spieler, Kalender ab 2. Jan. 1960, Reisen und Aufenthaltsdauer,
   Monats- und Jahresabschluss.
3. **Systeme in der Reihenfolge ihrer Abhängigkeit:** Städte und Reisen, Bank und Aktien, Plantagen
   und Ernte, Lager, Markt, Transport und Flotte, Termingeschäfte, Auktion und Kunst, Ereignisse,
   Rebellion, Tresor, Punktewertung und Spielende, Bestenliste, Spielstand speichern.
4. **Tests gegen das Original:** Je Regel ein Test mit Verweis auf die Spezifikation. Wo möglich
   Vergleich mit aufgezeichneten Referenzspielen (gleiche Eingaben führen zu plausiblen, gleichen
   Größenordnungen).
5. **Parameter wie RSC_TRE:** Die 8 einstellbaren Parameter als Optionen beim Spielstart.

**Ergebnis:** Komplett spielbare Logik, per Tests abgesichert, noch ohne grafische Oberfläche.

## Phase 3: Neue Oberfläche und Inhalte

1. **Gestaltung:** Klare, ruhige Oberfläche, die die Ebenen des Originals beibehält (Deckblatt mit
   Notizblock und Kacheln, Weltkarte, Bank mit fünf Tresoren, Markt, Plantage usw.). Optional ein
   „Original-Modus“ mit Schwarz-Weiß-Pixellook der ST-Vorlagen.
2. **Ebenen umsetzen:** Deckblatt, Reisen, Auktion, Galerie, Sammlung, Plantage, Transport, Zentrale,
   Markt, Bank, Übersicht mit Statistiken, Dialoge, Rechner und Zahlenbox. Bedienung per Maus und
   Tastatur wie im Original (Pfeiltasten, Return, Funktionstasten F1, F9, F10, Help).
3. **Kunst in die neue Zeit, mit austauschbaren Bildpaketen:** Jedes Bild ist ein Slot mit fester ID,
   Bildpakete liegen unter `assets/packs/<name>/` mit `manifest.json` (Datei, Werk, Quelle, Lizenz,
   Rechtsgrundlage je Slot). Paket `neutral` (komplett selbst erstellt, immer vorhanden) und Paket
   `gemeinfrei` (Abbildungen gemeinfreier Gemälde, z. B. Wikimedia Commons). Für noch geschützte Maler
   (Braque, Heckel, Picasso) Rückfall auf `neutral` oder nur ein Verweis. Pakete lassen sich ohne
   Codeänderung tauschen. Langmaacks „Fälschungen“ bekommen einen erkennbaren eigenen Stil.
   Details und Schutzfristen: [`docs/LEGAL.md`](LEGAL.md).
4. **Lexikontexte:** Neue, kurze Malerporträts im Stil des Originals schreiben, da die Texte von 1961
   wahrscheinlich noch geschützt sind. Das Original bleibt in der Doku als Referenz.
5. **Plantagen, Karten, Flotte:** Plantage als illustrierter Lageplan mit 6 Feldern, Wachstum, Brache
   und Ernte sichtbar; Weltkarte mit Reiserouten und Schiffsbewegungen; Rebellion als modernes
   Browser-Minispiel nach den Regeln des Originals.
6. **Geschichtsmeldungen und Telegramme** als Nachrichtenticker bzw. Telegramm-Karten, Texte
   unverändert aus dem Original (sprachlich nur offensichtliche Tippfehler korrigiert, dokumentiert).
7. **Ton (optional):** Dezente Effekte, das Original hatte keinen nennenswerten Sound `[TODO-RE]`.

**Ergebnis:** Vollständig spielbares Spiel im Browser.

## Phase 4: Abgleich, Feinschliff, Veröffentlichung

1. Testspiele parallel im Emulator und im Remake, Balancing-Abweichungen dokumentieren und beheben.
2. Browser-Tests (Playwright) für die wichtigsten Abläufe, Speichern im Browser (localStorage) und
   Export/Import von Spielständen.
3. Veröffentlichung als statische Seite, z. B. GitHub Pages; Hinweis auf Original und Autor.
4. Abschluss der Doku: Spezifikation, Abweichungsliste, Credits.

## Dokumentation im Repository

```
original/TRESOR/          Archivversion unverändert (inkl. PNG-Konvertierungen der PIC-Dateien)
tools/extract/            Skripte zur Extraktion aus den Originaldateien
docs/original/            Steckbrief, extrahierte Texte und Tabellen, Screenshots
docs/spec/                Spielbeschreibung je Ebene und System (Phase 1)
docs/DEVIATIONS.md        Liste aller bewussten Abweichungen
docs/PLAN.md              Dieser Plan, wird bei Änderungen fortgeschrieben
data/                     Spieldaten als JSON (aus dem Original abgeleitet)
src/                      Remake (Engine und UI)
```

## Rechtliches und Lizenz

Das Remake wird wie das Original frei veröffentlicht, mit Quellcode. Alle übernommenen und neuen
Inhalte werden mit Herkunft und Rechtslage in [`docs/LEGAL.md`](LEGAL.md) erfasst, damit vor der
Veröffentlichung eine IT-Rechts-Prüfung möglich ist. Die dort gesammelten Fragen F1–F8 sind vorher zu klären.

## Entscheidungen

| Datum | Entscheidung | Von |
|---|---|---|
| 2026-12-09 | Remake wird frei mit Quellcode veröffentlicht | Projektinhaber |
| 2026-12-09 | Gemälde über austauschbare Bildpakete, Rechte-Doku für Anwalt | Projektinhaber |
| 2026-12-09 | Emulator: Hatari + EmuTOS (frei, kein Original-TOS nötig), Original läuft in der Cloud | Claude |

## Offene Fragen

1. **Malertexte:** Neu schreiben (Vorschlag, siehe LEGAL F5).
2. **Sprache:** Nur Deutsch wie das Original, oder später zusätzlich Englisch?
3. **Spielerzahl:** Hot-Seat für 1–4 Spieler wie im Original, Online-Mehrspieler nicht geplant.

## Fortschritt

| Phase | Stand |
|---|---|
| 1 Rekonstruktion | Weitgehend fertig: 13 Spezifikationen in `docs/spec/` (alle Systeme und Bildschirme), Spielstandformat vollständig, Zahlentabellen in `data/*.json`, Kernformeln im Emulator geprüft (Börse, Ernte, Transportpreise, Werft, Währungsreform, Kreditzins). Offen: Ballistik des Rebellenspiels, einzelne `[TODO-RE]`-Stellen |
| 2 Engine | Fertig: alle Regeln in `src/engine/` mit Vitest-Tests, Spielstand speichern und laden, Termingeschäfte samt Auskünften und Gebühren |
| 3 Oberfläche | Spielbar: alle Bildschirme, Enhanced Mode, Tablet/Smartphone und PWA (`PLAN_MOBIL.md`). Rebellion wie im Original (Aufstellung, Kugelbahnen, Treffer). Malertexte neu (DEV-004). Bildpaket „gemeinfrei“ (37 Werke, `docs/BILDNACHWEIS.md`) |
| 4 Abgleich | Laufend: der Projektinhaber spielt gegen das Original, Abweichungen werden gegen die Disassembly geprüft |
