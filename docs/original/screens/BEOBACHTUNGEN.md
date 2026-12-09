# Beobachtungen aus dem laufenden Original

Protokoll der Referenzspiele im Emulator (Hatari 2.4.1, EmuTOS 1.3 de, ST 1 MB, Monochrom).
Jede Beobachtung verweist auf einen Screenshot (`[SCR:…]`, Pfad relativ zu diesem Ordner).

## Referenzspiel 1 (2026-12-09), 2 Spieler: ANNA, CLAUDE

### Start
1. Laufwerksart ZWEISEITIG/EINSEITIG `[SCR:start/00_laufwerksart.png]`
2. Titelbild mit Tresor (9 Ziffern auf 3×3 Drehknöpfen, hier 8 0 2 / 4 9 · / 0 4 5) und Credits `[SCR:start/01_titel.png]`
3. „Möchten Sie ein abgespeichertes Spiel fortsetzen?“ `[SCR:start/02_spielstand_fortsetzen.png]`
4. Spieleranzahl über die Zahlenbox (Tasten 0–9, K, Cl, MAX, ←) `[SCR:start/03_spieleranzahl.png]`
5. Namen je Spieler, 9 Zeichen `[SCR:start/04_spielername.png]`
6. Startkapital zufällig `[SCR:start/05_startkapital.png]`: Vermögen (Bargeld), Aktien je Gesellschaft, Bilder, eine Plantage.
   Beispiel: ANNA 11.015,39 DM, Dollar 84.250 / Hanse 865 / Vermeer 188 / Kaiser 325 / Krone 290 St., Plantage Atlanta.
   CLAUDE 27.383,19 DM, 17.300 / 624 / 1.002 / 1.148 / 800 St., Plantage Colombo.
7. Je Spieler: „sollen die Schiffe Ihrer Plantage ständig gewartet werden?“ `[SCR:start/06_schiffswartung.png]`
8. Geschichtsmeldungen telegraphiert? `[SCR:start/07_geschichtsmeldungen.png]`, aktuelle Uhrzeit einblenden? `[SCR:start/08_uhrzeit.png]`

### Deckblatt
- Startort aller Spieler: London. Startdatum Freitag, 1. Jan. 1960 `[SCR:deckblatt/01_deckblatt_auktionsstadt.png]`
  (Anleitungstext und Datenblock nennen 2. Jan. als Datum der ersten Meldung).
- Notizblock: Name, Ort, Datum, die nächsten 4 Auktionen (Datum, Stadt, Maler), Bargeld, 5 Termingeschäfte (Datum, Stadt, Ware, Haken), Statuszeile.
- Rechte Spalte hängt vom Stadttyp ab: Auktionsstadt = Auktion, Galerie, Sammlung; Plantagenstadt = Plantage, Transport, Markt und Lager `[SCR:deckblatt/02_deckblatt_plantagenstadt.png]`.
- Untere Reihe immer: Tresor abspeichern, Übersicht, Bank.
- Nach einem Aufenthalt: „Letzter Besuch vor einem Tag“ / „vor 18 Tagen“.

### Galerie
- Zeigt je Epoche 5 Maler mit Rahmen Nr. 1–5; Epoche „Langmaack“ = Barlach, Dürer, Ingres, Kollwitz, Munch `[SCR:galerie/01_galerie_epoche_langmaack.png]`. Damit ist die Zuordnung der Klasse Langmaack bestätigt.
- Buttons: verkaufen, Transport, Information (fragt „Nummer der Gemäldes“) `[SCR:galerie/02_information_nummer.png]`, Epoche ↑↓, AUSGANG. Ausstellung anfangs in London.

### Reisen
- Weltkarte, Hover zeigt Reisedauer und Kosten `[SCR:reisen/01_reisen.png]`.
- **Reisekosten = 47 DM pro Reisetag** (gemessen ab London: Paris 2 T/94, Lagos 10/470, New York 14/658, Kalkutta 16/752, Mexiko 22/1034, Tokio 26/1222, Sydney 34/1598; New York→Atlanta 3 T/141).
- Richmond, Atlanta, Houston nur von New York aus erreichbar `[SCR:reisen/03_sperre_richmond_atlanta_houston.png]`.
- Klick auf die eigene Stadt fragt „Dauer des Aufenthaltes“ (Warten) `[SCR:reisen/04_aufenthaltsdauer.png]`.
- Tatsächliche Fahrzeit kann abweichen (London→Tokio angezeigt 26, Übersicht zeigte 25) `[TODO-RE]`.

### Zeit und Spielerwechsel
- Eine Reise beendet den Zug. Reiseübersicht zeigt je Spieler Start, Ziel, Restfahrzeit `[SCR:zeit/01_reiseuebersicht_spielerwechsel.png]`.
- Danach läuft der Kalender tageweise, unten druckt der „Mega-Print 24 Faden“-Fernschreiber Meldungen `[SCR:zeit/02_fernschreiber.png]` (am 2. Jan.: Programminfo und Literaturverzeichnis 1+2 `[SCR:zeit/03_literaturverzeichnis1.png]` `[SCR:zeit/04_literaturverzeichnis2.png]`).
- Wer ankommt, ist am Zug („ANNA [Klick oder Return]“).

### Bank
- 5 Tresore = Aktiengesellschaften mit Stückzahl `[SCR:bank/01_bank.png]`. Startkurse 1. Jan. 1960: Dollar 4,19 / Hanse 124,67 / Vermeer 154,24 / Kaiser 145,90 / Krone 119,18 DM.
- Guthaben: Bargeld, Aktien (Wert), Bilder. Ausstehende Einnahmen (Geschäft, Wechsel) und Ausgaben (Kredit, Wechsel).
- Kurse: Balkendiagramm über 12 Monate, Schalter seit Beginn / im Quartal `[SCR:bank/02_kurse.png]`.

### Plantage (Atlanta)
- 6 Felder, Felder 1–4 Anbau, 5–6 Abbau `[SCR:plantage/01_plantage.png]`.
- Information `[SCR:plantage/02_information_preise.png]`: Größe 40/60/50/49 ha, Arbeiter 400/600/500/490/2500/3000.
  **An/Abbaupreis = Fläche × Satz je Ware** (z. B. Baumwolle 473,8 DM/ha, Kaffee 760,9 DM/ha, Reis 243,7 DM/ha;
  Abbau 572,02 DM je Arbeiter für Erdöl, Eisenerz und Stahlveredler gleich). Ob der Satz von Stadt oder Inflation abhängt: `[TODO-RE]`.
