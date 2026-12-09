# Spezifikation: Punktewertung

Stand: 2026-12-09. Quelle: `TRESOR19.PRG`, Berechnung `0x1798a` (Ergebnis in `V_790e(0..8)`), Anzeige `0x1f2ae`
(„… Punkte von 460“) und `0x1f45c` (Aufteilung je Kategorie mit „Optimum“ aus `[DATA:169–182]`).

| Nr. | Kategorie (Text `[DATA]`) | Regel | Optimum |
|---|---|---|---|
| 0 | Vollständige Klassen | 20 je vollständiger Epoche (alle 5 Originale) | 160 |
| 1 | Klasse Langmaack vollständig | 40, wenn Epoche 0 (Barlach, Dürer, Ingres, Kollwitz, Munch) vollständig | 40 |
| 2 | Bilder in Ausstellungsstadt | 2 je Original, das in der aktuellen Ausstellungsstadt steht | 80 |
| 3 | Sonstige Original-Bilder | 1 je Original an einem anderen Ort | 40 (schließt Nr. 2 aus) |
| 4 | Fälschungen | −1 je Fälschung im Besitz | 0 |
| 5 | Aktienbesitz | Summe aller Aktien (5 Sorten) `DIV 50000` | 60 (5 × 600.000 Stück) |
| 6 | Plantagenbesitz | 4 je eigener Plantagenstadt + 1 je Feld, das bepflanzt ist und wächst (0 < Zähler < Anbauzeit) | 120 (12 × (4 + 6)) |
| 7 | – | Spielerzahl − 1 (für Bestenliste, nicht in der Summe) | – |
| 8 | Summe | Nr. 0–6 | **460** |

Damit ist die frühere Unstimmigkeit geklärt: Die Optimum-Werte der Kategorien ergeben 500, aber Nr. 2 und Nr. 3 schließen
sich aus (ein Bild steht entweder in der Ausstellungsstadt oder nicht). Höchstwert 160 + 40 + 80 + 60 + 120 = 460.

Der Spieler mit der höchsten Summe ist der Punktbeste (`V_7ad4`), er wird u. a. bei der Jahresübersicht belohnt
(„Sie sind der Beste. Ich möchte Sie dafür belohnen.“, `0x176a0`, `[TODO-RE]`).
