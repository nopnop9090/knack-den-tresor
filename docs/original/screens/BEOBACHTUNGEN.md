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

### Markt (Atlanta)
- Inlandsverkaufspreise je Ware in DM/t `[SCR:markt/01_markt.png]`, am 19. Jan. 1960: Baumwolle 47,38, Kaffee 76,08, Kakao 46,38, Tabak 59,63, Tee 76,97, Zuckerrohr 28,25, Reis 24,37, Bananen 25,63, Erdnüsse 35,58, Kautschuk 28,46, Erdöl 18,03, Eisenerz 25,61, Stahlveredler 94,76.
- **Auffällig: An/Abbaupreis je ha = 10 × Inlandspreis je t** (Baumwolle 473,8 ↔ 47,38; Kaffee 760,9 ↔ 76,08; Reis 243,7 ↔ 24,37). Hypothese, `[TODO-RE]`.
- Felder-Tabelle: Feld, An/Abbau, Ertrag [t], Arbeiter, Lohn [DM]; „Letzter Besuch vor 18 Tagen“.

### Transport (Atlanta)
- Transportpreis je t in die 6 Auktionsstädte, Öl halber Preis; von Atlanta nur New York (2,87 DM/t) `[SCR:transport/01_transport.png]`.
- Export-Lager der Stadt je Ware, Zustand und Kapazität der Schiffe (Frachter 100 %, 5000 t; Tanker nicht im Besitz), Termingeschäfte mit Lieferung und Lagerbestand.
- Fahrzeiten: LKW Plantage→Lager 5 Tage, Lager→Hafen 1 Tag, Schiff Atlanta→New York 3 Tage `[SCR:transport/02_fahrzeiten.png]`.

### Zentrale
- Zustand Tanker/Frachter/LKW in %, Kapazität erhöhen/verringern, Zustand, Frachtroute; Karte mit Heimathafen `[SCR:zentrale/01_zentrale.png]`.
- **Tanker kaufen: 344.000 DM für 20.000 t** (17,20 DM/t) `[SCR:zentrale/03_tanker_kaufen.png]`. **Frachter-Ausbau: 1000 t kosten 8.600 DM** (8,60 DM/t, also halb so viel wie Tanker) `[SCR:zentrale/04_frachter_kapazitaet.png]`.
- Frachtroute-Tabelle: Stadt, Schiff, Zustand, Kapazität, Route („auf Reede im Heimathafen“), Ankunft `[SCR:zentrale/05_frachtroute.png]`.

### Übersicht
- Tabelle aller 12 Plantagenstädte mit Besitzer („zu kaufen“ / Spielername), An/Abbau-Muster je Feld, Ertragszeit- und Reformzeit-Balken `[SCR:uebersicht/01_uebersicht.png]`. Rechts unten die Termingeschäfte.
- Statistik 1: aktueller Spielstand „5 Punkte von 460“ bzw. „4 Punkte von 460“ `[SCR:uebersicht/03_statistik1_spielstand.png]`; Maximum ist also 460 Punkte. Ereignishäufigkeit (noch leer) `[SCR:uebersicht/04_statistik1_ereignisse_leer.png]`. Aufteilung der Spielstandpunkte blieb zu Spielbeginn leer.
- Statistik 2: Weltkarten-Balken je Ware für Exportanteil, Importanteil der Weltproduktion, Ernteindex, Anteil an der Weltproduktion; ein Kästchen = 1 % bzw. 4 % `[SCR:uebersicht/07_statistik2_export_baumwolle.png]`.
- Lager der 6 Geschäftsstädte `[SCR:uebersicht/08_lager_geschaeftsstaedte.png]`.
- **Ertrags- und Reforminformation** `[SCR:uebersicht/09_ertrags_reforminfo.png]`: Ertragsindex 100 % bei An/Abbaudauer 546 Tage, danach fallend (Kurve, Teilstrich 40 Tage); Brachzeit 181–182 Tage, Ertragsindex steigt linear auf 100 %.
  Die Werte 546 und 182 stehen auch am Anfang des Datensegments `[DATA:10–11]`, gefolgt von 85000 und 250000 (Lagerkapazität Anbau/Abbau). Das sind also die Standardwerte der RSC-Parameter. **Die Anleitung (1 Jahr Anbau, 6 Jahre Brache) beschreibt eine ältere Version.**

### Zeit, Monatsbericht, Meldungen
- Am Monatsende druckt der Fernschreiber die Aktienkurse mit Veränderung (31. Jan. 1960: Dollar 4,42 +0,22; Hanse 135,80 +11,12; Vermeer 164,56 +10,32; Kaiser 155,66 +9,76; Krone 126,63 +7,44) `[SCR:zeit/05_monatsbericht_aktien.png]`.
- „+++ Wichtige Meldung +++ Europäische Freihandelszone gegründet“ am 4. Feb. 1960 `[SCR:zeit/06_geschichtsmeldung.png]`. Im Datensegment steht davor der Wert 41 `[DATA:694]`; Datumskodierung `[TODO-RE]`.
- Wer schon am Zug war und Return drückt, landet auf dem ersten Button (Reisen). Bei Tastaturbedienung leicht versehentlich ausgelöst; im Remake beachten.

### Auktion
- Ablauf `[SCR:auktion/02_halbkreis_laeuft.png]`: oben Maler und Startpreis, links „Es können bieten“ (nur Spieler in der Stadt), Mitte Höchstbieter, Halbkreis-Countdown (füllt sich in ca. 4 s Echtzeit) und aktuelles Gebot, rechts „Es bietet“ mit Pfeilfeld zur Spielerauswahl.
- Langmaack eröffnet mit dem Startpreis. Bietet niemand, ersteigert er das Bild `[SCR:auktion/01_langmaack_ersteigert_hals.png]` (Hals, 74.399 DM, 2. Feb. 1960). Das Bild kommt später erneut zur Auktion (Hals, 12. März 1960, Tokio).
- Gebot: Pfeil ↑ wählt den Spieler, Return bietet. Ein Gebot erhöht um ca. 2,35 % (Moreau: 83.699 → 85.668 DM) und startet den Halbkreis neu `[SCR:auktion/03_gebot_claude.png]`. Langmaack hat nicht nachgeboten `[SCR:auktion/04_claude_ersteigert_moreau.png]`.
- Startpreise: Hals 74.399, Redon 72.399, Moreau 83.699 DM; im Datenblock steht 80.000 als Wert der ersten Auktionen `[DATA:656]`. Formel `[TODO-RE]`.
- Mit eingeschaltetem Schnelllauf des Emulators läuft der Countdown zu schnell zum Bieten.

### Galerie und Sammlung mit eigenem Bild
- Galerie zeigt nur Bilder, die sich in der aktuellen Stadt befinden, als (wiederverwendete) Rasterminiatur `[SCR:galerie/03_galerie_symbolismus_mit_moreau.png]`. Information zeigt den Lexikontext `[SCR:galerie/04_information_moreau.png]`.
- Transport in der Galerie schickt die Bilder sofort weg, das Bild verschwindet aus Tokio `[SCR:galerie/05_nach_transport.png]`.
- Sammlung: Zähler je Epoche (Symbolismus: 1), aber „Anzahl der Original-Bilder: 0“; Stadt- und Preisspalte bleiben leer `[SCR:sammlung/02_sammlung_seite3.png]`. Bedeutung offen (Fälschung? Anzeige erst nach Ankunft?) `[TODO-RE]`.

### Bank: Aktien verkaufen
- Klick auf eine Gesellschaft öffnet den Tresor mit Füllstandsanzeige (×10, 0–60.000) und Menü kaufen/verkaufen/ZURÜCK `[SCR:bank/03_tresor_hanse_menue.png]`, Anzahl über die Zahlenbox mit MAX `[SCR:bank/04_aktien_verkaufen_anzahl.png]`.
- 624 Hanse zu 135,80 verkauft: Bargeld +84.742,64, also praktisch ohne Gebühr `[SCR:bank/05_nach_verkauf.png]`.

### Spielstand
- „Tresor abspeichern“ fragt ABSPEICHERN/ENDE, dann eigene Dateiauswahl (`*.TRE`) `[SCR:speichern/02_dateiauswahl.png]`.
- **Der Spielstand ist eine Textdatei** (GFA `WRITE#`, Werte durch Komma getrennt, 536 Zeilen, 5,3 KB), siehe [`../savegames/SPIEL1_1960-02-09.TRE`](../savegames/SPIEL1_1960-02-09.TRE). Damit lässt sich der komplette Spielzustand lesen und durch Vergleich von Spielständen vor und nach einer Aktion die Regeln ableiten. Das ist der wichtigste Hebel für die Rekonstruktion.

## Experiment: Währungsreform und Kreditzinsen (2026-12-09)
- Präparierter Spielstand mit aufsummierter Inflation 5 und 100.000 DM Schulden, Monatswechsel Februar → März 1960.
  Meldung „Währungsreform“ `[SCR:experimente/waehrungsreform_meldung.png]`, Bargeld geviertelt, Schulden +10 %,
  neue Preisbasis. Auswertung in [`../../spec/bank.md`](../../spec/bank.md).
