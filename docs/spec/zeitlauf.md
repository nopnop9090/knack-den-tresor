# Spezifikation: Abreise, Zeitlauf und Ankunft

Stand: 2026-12-09. Quelle: `TRESOR19.PRG`, Reisebildschirm `0x4be2–0x53e0`, Abreise und Zeitlauf `0x11622–0x125d6`,
Plantagen und Schiffe `0x128a6`, Geschichtsmeldungen laden `0x2cf8`. Alle Angaben `[RE:adr]`. Ergänzt und präzisiert
`bildschirme.md` (Spielzug) und `wirtschaft.md` (Zeitlauf).

## Abreise (`0x503c–0x53da`)

1. Ein Ziel ist gewählt. „Letzter Besuch“ der **Stadt, die verlassen wird,** wird auf 0 gesetzt (`V_784e(p, Stadt)`).
2. **Ziel = eigene Stadt** („Dauer des Aufenthaltes:“, Zahlenbox bis 365 Tage, `0x50a6`): Bleiben für die eingegebene Zahl Tage.
   Hat der Spieler die Ebenenwechsel-Grenze überschritten (`V_7aac > V_7b30`) und ist die Dauer unter 11 Tagen, wird sie auf
   `11 + RANDOM(10)` gesetzt: „Ihre Verzögerung bringt den Fahrplan durcheinander. Die Fahrzeit erhöht sich. Fahrzeit: … Tage“.
3. **Anderes Ziel:** Reicht das Bargeld nicht für die Reisekosten (Fahrzeit · `V_7bd0`): „Ihr Bargeld reicht nicht für die
   Reisekosten“, „Zurück nach *Stadt*“. Der Spieler bleibt dann 0 Tage (bzw. `11 + RANDOM(10)` bei überschrittener Grenze).
   Sonst Reise mit Fahrzeit `V_78fc(Stadt, Ziel)`.
   **Korrektur zu `bildschirme.md`:** Die Strafzeit trifft nur das Bleiben, nicht die Reise in eine andere Stadt.
4. Ziel `V_7878`, Merkmal Hauptstadt `V_773a` = Ziel 0–5, Ebenenwechsel `V_7aac = 0`, Bargeld − Reisekosten.
5. Restzeit `V_785a` = Fahrzeit bzw. Aufenthaltsdauer (`0x11656`).
6. Für jeden Spieler: Detektiv (`galerie.md`), dann Ruf und Ausschluss (`rebellion.md`).

## Zeitlauf (`0x11c3a–0x123c8`)

1. Am Zug ist der Spieler mit der kleinsten Restzeit `d` (bei Gleichstand der mit dem kleinsten Index). `V_7bb0`.
2. Ist `d > 0`: Tagessatz `V_7bbc = 5000 + 5000·(J−1960) + 1000·RANDOM(3) + 100·RANDOM(5) − 100·RANDOM(10)`.
3. **Plantagen und Schiffe** für alle `d` Tage auf einmal (`0x128a6`, unten).
4. Schleife `i = 0 … d`:
   1. Ist die erste angekündigte Auktion heute und der Spieler am Zug noch unterwegs (Restzeit > 0), verfällt sie: die Liste
      rückt auf, eine neue Auktion wird angehängt (`0xf698`, `auktion.md`). Bei `i = 0` heißt das: Wer abreist, verpasst
      die Auktion seines Abreisetags; am Ankunftstag (Restzeit 0) bleibt sie stehen.
   2. Bei `i = 0` weiter mit dem nächsten Durchlauf. Sonst ein Tag: Wochentag + 1, Tag + 1.
   3. **Monatswechsel**, wenn der Tag die Monatslänge überschreitet: Monat + 1; nach Dezember Jahr + 1, im Jahr 1980
      Spielende (`0x17de6`), sonst Jahresübersicht (`0x16492`, `jahreswechsel.md`). Dann Währungsreform (aufsummierte
      Inflation > 4,5) bzw. Bankenzusammenbruch (< −1), Kurse und Inflation (`0x13898`), Fernschreiber-Monatsbericht,
      **danach** 10 % Kreditzinsen.
   4. Restzeit aller Spieler − 1.
   5. **Geschichtsmeldung**, wenn eingeschaltet (`V_7a84`) und der Schlüssel des nächsten Eintrags gleich
      `STR$(Tag) + STR$(Monat)` ist: „+++ Wichtige Meldung +++“ und Text; Zeiger `V_7ba8` + 1 (höchstens 12).
   6. Am 2. Jan. 1960: Credits und Literaturverzeichnis (Remake: Abspann/Info-Seite).
   7. **Ausstellungsstadt wechselt**, wenn `RANDOM(150) = 0`, Monat < 7 (Januar–Juli), Jahr > 1960 und kein Merker
      „Transport übernommen“ (`V_7a6e`): neue Stadt `RANDOM(6)`; ist sie anders als bisher: „+++ ACHTUNG +++ Die Ausstellung
      findet in *Stadt* statt!“. Diese Regel fehlte bisher in den Spezifikationen.
   8. **Termingeschäft platzt**, wenn das erste Geschäft in diesem Monat (Jahr wird nicht geprüft) liegt, sein Tag − heute
      < 2 ist und `RANDOM(80) = 0`: „+++ ACHTUNG +++ Termingeschäft *Ware* in *Stadt* geplatzt“, alle Zusagen dafür auf 0,
      Liste rückt auf (`0x147ec`, `termingeschaefte.md`).
   9. Ist das erste Termingeschäft heute (Tag, Monat, Jahr): Abrechnung (`0x15e66`), Liste rückt auf (`0x147ec`).
   10. **Zufallsereignis**, wenn `RANDOM(H − (p−1)) = 0` (`ereignisse.md`).
   11. Abbruch bei Spielende.
5. Wurde die Reise des Spielers am Zug unterwegs verzögert (`V_7854 = 1`), wird der Merker auf 2 gesetzt und der Zeitlauf
   beginnt neu bei 1 (er ist vielleicht nicht mehr der Nächste).

## Ankunft (`0x123fe–0x125b8`)

- „*Name* [Klick oder Return]“. Verzögerungsmerker `V_7854 = 0`, Stadt `V_7884` = Ziel.
- In einer Plantagenstadt: gehört die Plantage dem Spieler, Lohn (`0x12fd8`) und Ertrag (`0x13144`, `wirtschaft.md`).
  Ist sie frei, wird ihr **Kaufpreis** berechnet:
  `Σ Ertragsindex(Ware, k) über alle 13 Waren · 1000 · (J − 1959) + 10000·RANDOM(10) + 1000·RANDOM(20) − 10000·RANDOM(5)`.
- Danach Deckblatt.

## Plantagen und Schiffe für t Tage (`0x128a6`)

1. Für jeden Spieler und jede der 18 Städte: „Letzter Besuch“ + t.
2. Für jede besetzte Plantage und jedes fahrende Schiff (Ziel ≠ −1): wie in `transport.md` beschrieben. Genauer:
   Fahrtage `V_780c` + t; ist der Zähler > 20, **einmal** Zustand − (3 + RANDOM(2) − RANDOM(2)) und Zähler − 21 (bei langen
   Zeitsprüngen also höchstens eine Minderung je Zeitlauf); mit Wartungsvertrag sofort Reparatur auf 100 % gegen
   `(2 DIV (s+1)) · (100 − Zustand) · V_7bbc · 1,1` DM vom Bargeld des Besitzers.
3. Für alle 12 Plantagen und alle 6 Felder: ist das Feld leer und der Zähler negativ (Brache), Zähler − t; ist es bepflanzt und
   der Zähler positiv, Zähler + t. (Wie Landreform und Aussaat den Zähler setzen: `plantage.md`.)

## Geschichtsmeldungen (`0x2cf8`, `data/geschichte.json`)

- Je Jahr bis zu 13 Einträge `[DATA:695–1214]`; geladen beim Spielstart und in der Jahresübersicht.
- **Eigenheit:** Der Schlüssel ist das echte Datum mit Monat 1–12 („41“ = 4. Januar 1960, Gründung der EFTA), das Spiel
  vergleicht aber mit dem Monat 0–11. Die Meldungen erscheinen deshalb einen Monat zu spät, Dezember-Meldungen nie, und
  mehrdeutige Schlüssel („112“) treffen den ersten passenden Tag. Ein nie erreichter Schlüssel hält die folgenden Meldungen des
  Jahres auf. Im Remake: korrigiert (DEV-006), Meldungen erscheinen an ihrem echten Datum.
- Frage zum Jahresende „Möchten Sie die Geschichtsmeldungen telegraphiert bekommen?“: Bei Ja wird eingeschaltet und der
  Zeiger auf 0 gesetzt. Bei Nein ändert sich im Original nichts (auch kein Ausschalten). Im Remake: Nein schaltet aus (DEV-006).
