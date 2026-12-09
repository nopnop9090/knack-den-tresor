# Spezifikation: Rebellion (Actionspiel)

Stand: 2026-12-09. Quelle: `TRESOR19.PRG` `0x1a392–0x1bd2c`, Aufrufe `0x8960` (ausgelöst durch einen Spieler) und
`0x189fc` (Zufallsereignis). Alle Angaben `[RE:adr]`. Die Flugbahn der Kugeln und die Zielwahl der Rebellen sind noch
nicht vollständig entschlüsselt (siehe Offene Punkte).

## Auslösung

1. **Zufallsereignis** e = 19 (`ereignisse.md`): zusätzlich `RANDOM(5 − p) = 0` (p = Spielerzahl). Dann zufälliger Spieler
   `RANDOM(p)` und Plantage `RANDOM(12)` (über `0x17d66`); es geht nur weiter, wenn die Plantage diesem Spieler gehört.
   Meldung „+++ Meldung für *Name* +++ Rebellion in *Stadt*. Guerillatruppen greifen Ihre Plantage an!“
2. **Durch einen Mitspieler:** Wer eine fremde Plantage besucht, sieht „Diese Plantage ist im Besitz von *Name*. Sie können
   hier nichts ernten, transportieren oder lagern.“ und dann „Wollen Sie eine Rebellion auslösen?“ (JA / NEIN).
   Bei JA läuft die Rebellion gegen den Besitzer, ohne Zufallsprüfung. Unterschied in der Abrechnung siehe unten.

## Spielfeld

- Die Plantagenansicht mit ihren 6 Feldern und den Gebäuden. Je Seite 20 Kanonen mit festen Positionen (`V_7800(i, 0..3)`,
  zwei Koordinatenpaare je Kanonenpaar).
- Text vorab: „*Name*, die Rebellen greifen an. Sie haben 20 Kanonen zur Verteidigung. (Maus in die Mitte, Positionieren und
  Mausklick, oder Taste, Pfeiltasten und Return)“.
- Wahl der Geschwindigkeit der fliegenden Kugeln: NORMAL oder ZEITLUPE (nur Darstellung).

## Ablauf

40 Züge, abwechselnd (Zug 0, 2, 4 … Rebellen; 1, 3, 5 … Spieler):

- **Rebellen:** eine zufällige, in dieser Runde noch nicht benutzte Rebellenkanone `RANDOM(20)`.
- **Spieler:** seine Kanonen der Reihe nach 0, 1, 2 … 19.
- Eine zerstörte Kanone (`V_7722(Seite, i)`) setzt ihren Zug aus.
- Der Spieler zielt mit Maus oder Pfeiltasten und schießt. Die Rebellen zielen mit Zufallsstreuung (`RANDOM(4)+RANDOM(4)`,
  `RANDOM(20)−RANDOM(20)` u. a.) auf ein Ziel.
- **Treffer auf ein Feld** (0–5), auf dem etwas wächst (`V_7896 ≠ −1`):
  - Zähler beschädigter Felder + 1.
  - Wachstumszähler: hatte das Feld die Anbauzeit schon erreicht → −1 (brach); sonst ein negativer Wert, der von
    `Brachzeit · (Anbauzeit − Zähler) DIV Anbauzeit` abhängt `[TODO-RE: zwei Laufzeitaufrufe 0x1b6f4/0x1b6f8]`.
  - Bodenschätze (Ware > 9): Zähler = 0.
  - **Erdöl (Ware 10): Eine Erdölstation explodiert.** Die Plantage ist verloren, das Gefecht endet sofort.
  - Danach ist das Feld leer (`V_7896 = −1`).
- **Treffer auf die Gebäude** (Ziel 6): Merker „Gebäude beschädigt“.

## Abrechnung

```
Reparatur (nur wenn Gebäude getroffen):
  1.000.000 + 20.000·(J−1960) + 100.000·(RANDOM(5) − RANDOM(3)) + 10.000·RANDOM(10) − 1.000·RANDOM(10)
Preis je Kanone (zweimal getrennt gewürfelt, für Gewinn und Verlust):
  10.000 + 1.000·RANDOM(5) − 100·RANDOM(15)·(J−1959)
Gewinn  = zerstörte Rebellenkanonen · Preis   („Gewinn durch erbeutete Kanonen“)
Verlust = zerstörte eigene Kanonen   · Preis   („Verlust durch zerstörte Kanonen“)
```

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

Dann wird die Plantage zurückgesetzt (`0x1a140`) und hat keinen Besitzer mehr (`V_78f6 = −1`), steht also wieder zum Verkauf.

## Offene Punkte

- Flugbahn (Schwerkraft, Geschwindigkeit) und Trefferprüfung, genaue Zielwahl der Rebellen: im Emulator beobachten.
- Anfangsstellung der Kanonen `V_7800` (Datenquelle).

## Für das Remake

Das Actionspiel wird neu umgesetzt (Canvas). Ablauf, Treffer- und Abrechnungsregeln wie oben. Solange die Ballistik nicht
entschlüsselt ist, bekommt die eigene Flugbahn einen DEV-Eintrag. Eine Option „ohne Actionspiel“ (automatische Auflösung)
wäre ebenfalls eine Abweichung mit DEV-Eintrag.
