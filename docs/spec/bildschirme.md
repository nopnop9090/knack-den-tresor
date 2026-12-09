# Spezifikation: Bildschirme („Ebenen“) und Spielzug

Stand: 2026-12-09. Diese Datei beschreibt je Bildschirm, was er zeigt, welche Aktionen es gibt und wo die Regeln stehen.
Formeln stehen in den System-Spezifikationen (`docs/spec/*.md`), hier nur Verweise. Screenshots: `[SCR:…]` relativ zu
`docs/original/screens/`. Grafikvorlagen: `[PIC:…]`, siehe `docs/original/README.md`.

## Spielzug und Zeit

- Am Zug ist immer der Spieler mit der kürzesten Restreisezeit (`wirtschaft.md`, Zeitlauf). Er landet auf dem **Deckblatt**
  seiner aktuellen Stadt und kann dort Bildschirme aufrufen, bis er abreist oder wartet.
- **Ebenenwechsel-Grenze** (`0x462c`, `0x48cc`, `0x50c6`): Jeder Wechsel vom Deckblatt in einen Bildschirm zählt `V_7aac`
  hoch (bei der Abreise auf 0). Übersteigt der Zähler den Spielparameter „Zahl der möglichen Ebenenwechsel in der Ebene
  DECKBLATT“ `V_7b30` (Standard 7 `[DATA:11]`, 4–9 `[RSC]`):
  - Hinweis „Bitte beeilen Sie sich. Der letzte Zug des heutigen Tages wartet auf Sie.“
  - Reist er danach mit einer Fahrzeit unter 11 Tagen ab, wird sie auf `11 + RANDOM(10)` Tage gesetzt: „Ihre Verzögerung
    bringt den Fahrplan durcheinander. Die Fahrzeit erhöht sich. Fahrzeit: … Tage“.
- Eine Abreise beendet den Zug. Danach läuft der Kalender tageweise mit Meldungen auf dem Fernschreiber (siehe unten).

## Start

Ablauf `[SCR:start/00…08]`, Logik `0x150c–0x2cf8`:

1. Laufwerksart (entfällt im Remake, DEV-002).
2. Titelbild mit Tresor und Credits `[SCR:start/01_titel.png]` (Vorlage `[TODO-RE]`, keine eigene PIC-Datei).
3. „Möchten Sie ein abgespeichertes Spiel fortsetzen?“
4. Spielerzahl 1–4 über die Zahlenbox.
5. Namen, je 9 Zeichen (Sonderfall eines verbotenen Namens: DEV-001).
6. Startkapital je Spieler, zufällig (Bargeld, Aktien, Bilder, eine Plantage) `[SCR:start/05_startkapital.png]`.
7. Je Spieler: „sollen die Schiffe Ihrer Plantage ständig gewartet werden? (Kosten werden abgebucht)“ → `V_7716`
   (`transport.md`).
8. Geschichtsmeldungen telegraphieren? Uhrzeit einblenden?

Alle Spieler beginnen in London am Freitag, 1. Jan. 1960.

## Deckblatt `[PIC:DECKBLAT]`

`[SCR:deckblatt/01_deckblatt_auktionsstadt.png]` `[SCR:deckblatt/02_deckblatt_plantagenstadt.png]`

- Notizblock: Name, Ort, Datum, die nächsten 4 Auktionen (Datum, Stadt, Maler), Bargeld, die 5 Termingeschäfte, Statuszeile
  („Letzter Besuch vor … Tagen“).
- Kacheln: Reisen; unten immer Tresor abspeichern, Übersicht, Bank.
- Rechts abhängig vom Ort (`V_773a`, `transport.md`):
  - Hauptstadt (New York, London, Paris, Mexiko, Sydney, Tokio): Auktion, Galerie, Sammlung.
  - Plantagenstadt: Plantage, Transport, Markt und Lager.
- Return auf einem frischen Deckblatt löst „Reisen“ aus (Beobachtung, im Remake Fehlbedienung vermeiden).

## Reisen `[PIC:REISEN]`

`[SCR:reisen/01_reisen.png]`

- Weltkarte mit 18 Städten. Hover zeigt Fahrzeit (Tabelle in `transport.md`) und Kosten = Tage · `V_7bd0`
  (`boerse.md`, `wirtschaft.md`).
- Richmond, Atlanta, Houston nur ab New York und untereinander `[SCR:reisen/03_sperre_richmond_atlanta_houston.png]`.
- Klick auf die eigene Stadt: „Dauer des Aufenthaltes“ (warten) `[SCR:reisen/04_aufenthaltsdauer.png]`.
- Bei Abreise: Ziel `V_7878`, Restfahrzeit `V_785a`, Merker Hauptstadt `V_773a`; Prüfung von Ruf/Ausschluss
  (`rebellion.md`); Ereignis „Reise verzögert“ möglich (`ereignisse.md`).

## Zeitlauf, Fernschreiber, Spielerwechsel

`[SCR:zeit/01…06]`

- Reiseübersicht: je Spieler Start, Ziel, Restfahrzeit.
- Tageweise: Auktionen (`auktion.md`), Schiffe und Felder (`transport.md`), Zufallsereignisse (`ereignisse.md`),
  Termingeschäfte (`termingeschaefte.md`), Geschichtsmeldungen, Monatsabschluss (`boerse.md`), Jahreswechsel
  (`jahreswechsel.md`, mit Tresor `tresor.md`).
- Meldungen druckt der Fernschreiber „Mega-Print 24 Faden“ `[PIC:STRING2]`.
- Ankunft: „*Name* [Klick oder Return]“, dann Deckblatt.

## Auktion (Hauptstadt)

`[SCR:auktion/*]`, Regeln `auktion.md`.

- Oben Maler und Startpreis; links „Es können bieten“ (Spieler in der Stadt, nicht ausgeschlossen); Mitte Höchstbieter
  und Halbkreis-Countdown (Echtzeit, etwa 4 s); rechts „Es bietet“ mit Pfeilfeld zur Spielerwahl.
- Bieten: Spieler wählen (↑), Return. Langmaack bietet nach seinen Regeln mit.

## Galerie (Hauptstadt)

`[SCR:galerie/*]`

- Je Epoche 5 Maler mit Rahmen 1–5; zeigt nur Bilder, die in dieser Stadt liegen.
- Aktionen: verkaufen, Transport (zur Ausstellungsstadt), Information (Lexikontext, Nummer eingeben), Epoche ↑↓, AUSGANG.
- Verkauf (90 % des Werts), Transport, Diebstahl und Detektiv: `galerie.md`.

## Sammlung (Hauptstadt)

`[SCR:sammlung/*]`

- Liste je Epoche: Nr., Maler, Original, Stadt, Preis; „Anzahl der Original-Bilder“. Fälschungen sind erst nach Entdeckung
  als solche markiert (`auktion.md`).

## Bank (überall)

`[SCR:bank/*]`, Kurse `boerse.md`.

- 5 Tresore = Aktiengesellschaften (Dollar, Hanse, Vermeer, Kaiser, Krone) mit Stückzahl. Klick: Tresor mit Füllstand,
  kaufen/verkaufen über die Zahlenbox (ohne Gebühr beobachtet). Gesperrte Käufe/Verkäufe laut Börsenmeldung.
- Guthaben: Bargeld, Aktienwert, Bilder; ausstehende Einnahmen und Ausgaben.
- Kurse: Balkendiagramm über 12 Monate, seit Beginn oder im Quartal.
- Kredit, Überweisung (Wechsel): `bank.md`.

## Plantage (Plantagenstadt) `[PIC:PLANTAGE]`

`[SCR:plantage/*]`, Regeln `wirtschaft.md`.

- 6 Felder: 1–4 Anbau (40/60/50/49 ha), 5–6 Abbau (25/30 ha). Je Feld Ware wählen und An/Abbau bezahlen, oder Landreform.
- Information: Größe, Arbeiter, An/Abbaupreise.
- Fremde Plantage: „Diese Plantage ist im Besitz von … Sie können hier nichts ernten, transportieren oder lagern.“ und
  einmal im Jahr das Angebot, eine Rebellion auszulösen (`rebellion.md`). Freie Plantage: Kauf.

## Markt und Lager

`[SCR:markt/01_markt.png]`, Regeln `wirtschaft.md`, `transport.md`.

- Verkaufspreise der 13 Waren: Plantagenstadt Weltpreis · 0,3, Hauptstadt · 0,6.
- Lager je Ware: Bestand, Inlandsteil, Exportteil (in Hauptstädten nur der Bestand).
- Felder-Tabelle: Feld, An/Abbau, Ertrag, Arbeiter, Lohn; „Letzter Besuch vor … Tagen“.

## Transport (Plantagenstadt)

`[SCR:transport/*]`, Regeln `transport.md`.

- Transportpreis je t in die 6 Hauptstädte (Erdöl halber Preis), Exportlager, Zustand und Kapazität der Schiffe,
  Termingeschäfte mit Lieferstadt und Lagerbestand.
- Ziel wählen, Menge eingeben, Schiff fährt los. Fahrzeiten-Anzeige (LKW 5 Tage, Lager → Hafen 1 Tag, Schiff) ist laut
  Code nur Anzeige; die Schiffsfahrt rechnet `(Fahrzeit + 2) DIV 3 + 2`.

## Zentrale (Plantagenstadt) `[PIC:ZENTRALE]`

`[SCR:zentrale/*]`, Regeln und Preise `transport.md`.

- Zustand von Tanker, Frachter, LKW; Kapazität erhöhen/verringern, reparieren, Tanker kaufen; Frachtroute je Schiff
  (Route, Ankunft).

## Übersicht (überall) `[PIC:UEBERBLI]`

`[SCR:uebersicht/*]`

- Alle 12 Plantagenstädte mit Besitzer, Feldbelegung, Ertrags- und Reformzeit-Balken; Termingeschäfte.
- Statistik 1: Spielstand „… Punkte von 460“ (`punkte.md`), Ereignishäufigkeit.
- Statistik 2 (`0x1e950`, Zeichnen `0x1fba4`): Ware wählen, dann Weltkarten-Balken für eine von vier Ansichten:
  Ernteindex (`ERTRAGSINDEX`, 12 Plantagenstädte, Routine `0x1f7a8`), Anteil an der Weltproduktion (`[DATA:2082–2198]`,
  9 Länder, `0x1f8e0`), Exportanteil an der jährl. Ernte (`[DATA:2199–2315]` ungeschoben, 9 Länder, `0x1f9e8`),
  Importanteil der Weltproduktion (Exportindex `[DATA:2316–2393]`, 6 Hauptstädte, `0x1fae0`). Bildschirmpunkte der
  Balken `[DATA:2052–2069]` (Länder) und `[DATA:2070–2081]` (Hauptstädte). Wert ≤ 30: je Prozent ein leeres Kästchen,
  sonst TRUNC((Wert−1)/4) gekreuzte Kästchen („entspricht 4 Prozent“); 10 Kästchen je Säule, dann 8 Punkte nach rechts.
  Beschriftet werden nur Städte (Hauptstädte bzw. Plantagenstädte). Remake: DEV-014.
- Lager der 6 Hauptstädte; Ertrags- und Reforminformation (Anbau 546, Brache 182 Tage); „Ausgeschlossen in:“.
- Nur in Hauptstädten (`0xbbc2`, Schalter gezeichnet wenn V_773a gesetzt): Kasten links unten „Transport / Lager, Markt /
  AUSGANG“ `[SCR:emulator 2026-12-09]`. „Lager, Markt“ öffnet den Markt (Inlandsverkaufspreise, Ware auswählen / Ware
  verkaufen, AUSGANG zurück zum Deckblatt). „Transport“ (`0x1bd2c`) zeigt Transportpreis je t von hier in die 6
  Hauptstädte, „Auf Lager in *Stadt*“, Zustand und Kapazität der Schiffe, Datum, Bargeld, Termingeschäfte mit Lieferung
  und auf Lager; Schalter Lager der 6 Städte, Transport nach (6 Städte), Fahrzeiten, Frachtrouten, AUSGANG.
  Remake: `src/ui/ebenen/hauptstadttransport.ts`, DEV-010.

## Tresor abspeichern (überall)

`[SCR:speichern/*]`, Format `docs/original/SAVEGAME.md`.

- ABSPEICHERN oder ENDE, eigene Dateiauswahl `*.TRE`. Im Remake Speichern im Browser (DEV-002).

## Rebellion `[PIC:REBELLEN]`

Actionspiel, siehe `rebellion.md`.

## Rechner und Zahlenbox `[PIC:STRING1]`

- Zahlenbox für jede Mengeneingabe: Ziffern, K, Cl, MAX, ←.
- Taschenrechner über die Help-Taste („AL calculator“, `0x22978`); „Rechner aktiv durch Klick, Route Anzeige Klick links,
  Bilderanzeige Klick rechts“ (`0x211e0`).

## Offene Punkte



- Jahresübersicht und Spielende (Bestenliste `ALL_STAR.DAT`) als eigene Bildschirmbeschreibung.
