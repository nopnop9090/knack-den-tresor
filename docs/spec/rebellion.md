# Spezifikation: Rebellion (Actionspiel)

Stand: 2026-12-09. Quelle: `TRESOR19.PRG` `0x1a392–0x1bd2c`, Aufrufe `0x8960` (ausgelöst durch einen Spieler) und
`0x189fc` (Zufallsereignis). Alle Angaben `[RE:adr]`, Ablauf im Emulator bestätigt `[SCR:rebellion/01–07]`.

## Auslösung

1. **Zufallsereignis** e = 19 (`ereignisse.md`): zusätzlich `RANDOM(5 − p) = 0` (p = Spielerzahl). Dann zufälliger Spieler
   `RANDOM(p)` und Plantage `RANDOM(12)` (über `0x17d66`); es geht nur weiter, wenn die Plantage diesem Spieler gehört.
   Meldung „+++ Meldung für *Name* +++ Rebellion in *Stadt*. Guerillatruppen greifen Ihre Plantage an!“
2. **Durch einen Mitspieler:** Wer eine fremde Plantage besucht, sieht „Diese Plantage ist im Besitz von *Name*. Sie können
   hier nichts ernten, transportieren oder lagern.“ und dann „Wollen Sie eine Rebellion auslösen?“ (JA / NEIN).
   Bei JA läuft die Rebellion gegen den Besitzer, ohne Zufallsprüfung. Unterschied in der Abrechnung siehe unten.
   Das geht **einmal pro Jahr** (Merker `V_7710(Spieler)`, am Jahresende gelöscht `0x1797e`) und zählt den
   Sabotagezähler `V_779a(Spieler)` hoch (siehe „Ruf und Ausschluss“).

## Spielfeld `[SCR:rebellion/02_aufstellung.png]`

Bildschirmpunkte 640×400. Links das Ufer der Rebellen, dann ein Fluss, in der Mitte ein gestrichelter Kasten für die
eigenen Kanonen, rechts die Plantage mit 6 Feldern und den Gebäuden.

- **Rebellenkanonen:** 20 feste Stellungen (Mittelpunkt) `[DATA:2655–2694]`, beim Programmstart in `V_7800(i, 0..1)`
  gelesen (`0xb40`): x zwischen 78 und 122, y zwischen 98 und 344. Daten: `data/rebellion.json`.
- **Trefferflächen** x1, x2, y1, y2 `[DATA:2695–2722]` (`0x1a62a`, `0x1b4f6`): Feld 1 (400, 448, 300, 348), Feld 2
  (390, 438, 220, 268), Feld 3 (500, 548, 280, 328), Feld 4 (490, 538, 190, 238), Feld 5 (400, 432, 90, 122), Feld 6
  (500, 532, 100, 132), Gebäude (440, 470, 150, 180). Bebaute Felder werden mit 16-Punkt-Kacheln der Ware gefüllt
  (3×3 bei Feld 1–4, 2×2 bei Feld 5–6).
- Text vorab: „*Name*, die Rebellen greifen an. Sie haben 20 Kanonen zur Verteidigung. (Maus in die Mitte, Positionieren und
  Mausklick, oder Taste, Pfeiltasten und Return)“.

## Aufstellung der eigenen Kanonen (`0x1a806–0x1af5c`)

Der Spieler stellt seine 20 Kanonen selbst auf, eine nach der anderen:

- Mit der Maus: Klick, wenn 255 < x < 324 und 80 < y < 340. Mit der Tastatur: Pfeiltasten verschieben einen Zeiger um
  4 Punkte, Return setzt (Bereich 254 < x < 324, 60 < y < 350).
- Gespeichert wird der Mittelpunkt (x + 8, y + 7) in `V_7800(i, 2..3)`.
- Überlappung ist verboten: gesperrt, wenn für eine stehende Kanone (kx, ky) gilt kx − 15 < x + 8 < kx + 7 und
  ky − 13 < y + 7 < ky + 6.

Danach Wahl der Geschwindigkeit der fliegenden Kugeln: NORMAL oder ZEITLUPE (nur die Pause je Bildpunkt,
`V_77be`). Ab hier läuft das Gefecht **ohne Eingriff** ab.

## Ablauf (`0x1aff8–0x1b834`)

40 Züge (`V_7f98` = 0 … 39), abwechselnd:

- **Gerade Züge, Rebellen:** `REPEAT e = RANDOM(20) UNTIL e noch nicht benutzt` (`V_7728`), danach als benutzt markiert.
  Jede Rebellenkanone kommt also genau einmal dran.
- **Ungerade Züge, Verteidiger:** die eigenen Kanonen der Reihe nach 0 … 19.
- Eine zerstörte Kanone (`V_7722(Seite, i)`) setzt ihren Zug aus.
- Sonst feuert die Kanone **zwei Kugeln** (`FOR V_7f90 = 0 TO 1`). Jede fliegt **waagrecht** in der Höhe y der Kanone:
  - Rebellen: Ziel X = 287 + 16·RANDOM(17), Flug von x + 8 nach rechts; nach der Schleife steht die Kugel bei X + 1.
  - Verteidiger: Ziel X = 146 − 16·RANDOM(6), Flug von x − 24 nach links; Ende bei X − 1.
  - Der Spieler zielt nicht. Seine einzige Entscheidung ist die Aufstellung (Höhe und Spalte der Kanonen).
- Einschlag am Ende E: Krater, 26 zufällige Explosionslinien (je 4 × RANDOM(4), nur Grafik, verbraucht aber Zufallszahlen).
- **Treffer auf Kanonen:** jede Kanone (kx, ky) der Gegenseite mit kx − 8 < E + 8 < kx + 8 und ky − 8 < y < ky + 8 ist
  zerstört (Grafik `V_7bfa`).
- **Treffer auf die Plantage** (nur Rebellenkugeln): Fläche mit x1 < E + 8 < x2 und y1 < y < y2, dazu 26 Trümmerlinien
  (je 4 × RANDOM(20)). Bei einem Feld 0–5, auf dem etwas wächst (`V_7896 ≠ −1`):
  - Zähler beschädigter Felder + 1.
  - Wachstumszähler: hatte das Feld die Anbauzeit schon erreicht (Zähler > Anbauzeit − 1) → −1; sonst
    −((Anbauzeit − Zähler)·Brachzeit DIV Anbauzeit). Gleiche Befehlsfolge wie bei der Landreform (`0x81c4`).
  - Bodenschätze (Ware > 9): Zähler = 0.
  - **Erdöl (Ware 10): Eine Erdölstation explodiert.** Zugzähler = 38, der zweite Schuss entfällt. Eigenheit: Danach folgt
    noch Zug 39, also feuert die nächste eigene Kanone noch zweimal.
  - Danach ist das Feld leer (`V_7896 = −1`). Die Grafik des Feldes bleibt im Original stehen.
- **Treffer auf die Gebäude** (Fläche 6): Merker „Gebäude beschädigt“.

Folgen für die Aufstellung: Eine eigene Kanone kann nur Rebellen in derselben Höhe (±8) treffen und wird nur von ihnen
getroffen. Die Rebellenkugeln enden bei E + 8 = 296, 312, 328, … (Abstand 16). Eigene Kanonen mit kx ≤ 288 (Mausklick
bei x ≤ 280) und solche mit kx = 304 oder 320 liegen nie im offenen Trefferintervall und können daher nicht getroffen
werden. Im Emulatorlauf (Spalten kx = 274 und 310) wurden nur Kanonen der rechten Spalte zerstört `[SCR:rebellion/06]` (Eigenschaft des Originals, im Remake übernommen).

## Abrechnung

```
Reparatur (nur wenn Gebäude getroffen):
  1.000.000 + 20.000·(J−1960) + 100.000·(RANDOM(5) − RANDOM(3)) + 10.000·RANDOM(10) − 1.000·RANDOM(10)
Preis je Kanone (zweimal getrennt gewürfelt, für Gewinn und Verlust):
  10.000 + 1.000·RANDOM(5) − 100·RANDOM(15)·(J−1959)
Gewinn  = zerstörte Rebellenkanonen · Preis   („Gewinn durch erbeutete Kanonen“)
Verlust = zerstörte eigene Kanonen   · Preis   („Verlust durch zerstörte Kanonen“)
```

- Zufallsfolge (`0x1b840–0x1ba8c`): Reparatur (nur bei Gebäudetreffer, auch nach einer Explosion), dann Preis für den
  Gewinn, dann Preis für den Verlust.
- Der Besitzer bekommt den Gewinn und zahlt Verlust und Reparatur.
- Hat ein Mitspieler die Rebellion ausgelöst, **bezahlt dieser den Gewinn des Besitzers** (er finanziert die Rebellen).
- Eigenheit: Der Kanonenpreis kann ab 1967 negativ werden (1975 z. B. zwischen −12.400 und +14.000 DM). Dann kehren sich
  Gewinn und Verlust um. Der Remake übernimmt das (Original-Verhalten).

## Verlust der Plantage

Die Plantage geht verloren, wenn

- eine Erdölstation getroffen wurde („Es wurde eine Erdölstation getroffen. Eine gewaltige Explosion zerstörte die gesamte
  Plantage. Nach dem Wiederaufbau steht die Plantage wieder zum Verkauf.“), oder
- alle bebauten Felder beschädigt **und** die Gebäude getroffen wurden („Es wurde die gesamte Plantage sowie die Gebäude
  völlig zerstört. …“).

Geprüft wird `Explosion ODER (beschädigte Felder = bebaute Felder bei Beginn UND Gebäude getroffen)` (`0x1bb9a`).
Eigenheit: Eine Plantage ohne bebaute Felder geht daher schon durch einen Gebäudetreffer verloren (Remake übernimmt das).

Dann wird die Plantage mit Lager zurückgesetzt (`0x1a140`, Merker −1) und hat keinen Besitzer mehr (`V_78f6 = −1`), steht also wieder zum Verkauf.

## Ruf und Ausschluss (`0x119b6–0x11c24`)

Geprüft wird bei jeder Abreise für alle Spieler (`0x11622`, aufgerufen bei `0x53da`). Erreicht der Sabotagezähler den
Spielparameter „Sabotagehäufigkeit vor Ausschluß einer Auktionsstadt“ `V_7a98` (Standard 3 `[DATA:18]`, 2–7 `[RSC]`):

1. Eine Auktionsstadt `c = RANDOM(6)` wird gewürfelt.
2. Ist der Spieler dort noch nicht ausgeschlossen: Ausschluss (`V_770a(Spieler, c)`), Meldung „Aufgrund Ihres schlechten
   Rufes entschließt sich das Auktionshaus in *Stadt*, Sie von den noch ausstehenden Auktionen auszuschließen!“
3. Ist er dort schon ausgeschlossen: Alle seine Bilder, die in dieser Stadt liegen, werden eingezogen (`0xfa82`). War die
   Epoche vollständig, wird ihre Tresorziffer wieder unbekannt und neu gewürfelt (wie bei `tresor.md`). Meldung „Aufgrund
   Ihres sehr schlechten Rufes entschließt sich das Auktionshaus in *Stadt*, alle hier ersteigerten Orginal-Bilder
   zurückzufordern!“
4. Der Sabotagezähler wird auf 0 gesetzt.

Die Liste der Ausschlüsse zeigt die Übersicht („Ausgeschlossen in:“, `0x20656`).

## Offene Punkte

- Genaue Pausenlänge je Bildpunkt für NORMAL und ZEITLUPE (`V_77be`), für das Remake ohne Bedeutung.

## Für das Remake

Regeln, Aufstellung, Schüsse und Treffer in `src/engine/rebellion.ts` (`kanoneAufstellen`, `zugAusfuehren`, Tests in
`tests/engine/ereignisse.test.ts`). Das Minispiel (`src/ui/ebenen/rebellion.ts`) zeichnet die Szene neu, in denselben
Bildschirmkoordinaten. Abweichungen: DEV-009.
