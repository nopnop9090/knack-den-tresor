# Spezifikation: Monatsabschluss, Inflation, Aktienkurse

Stand: 2026-12-09. Quelle: Prozeduren `0x13898` (Kurse), `0x13f46` (Aussetzungen), `0x1415a` (Fernschreiber)
in `TRESOR19.PRG`; Tabellen `[DATA:563–640]`. Geprüft am Monatsbericht vom 31. Jan. 1960 aus Referenzspiel 1
(`docs/original/screens/zeit/05_monatsbericht_aktien.png`).

## Ablauf am Monatsende (`0x13898`)

`Monat` = `V_7bac` (0 = Januar … 11 = Dezember).

1. **Quartalsbeginn** (Monat 0, 3, 6, 9): Quartalsveränderung je Aktie auf 0 (`V_7a58(i,1)`).
2. **Inflation des Monats** `infl` (`V_7da4`) = Eintrag `RANDOM(61)` aus der Tabelle `[DATA:563–623]`:
   - 20 positive Werte 0,0086 … 0,4308, dieselben 20 Werte negativ, 20 weitere positive Werte 0,0869 … 0,6658,
     dazu 0,6 (Index 60, eigentlich schon der erste Wert der nächsten Tabelle; im Remake übernommen).
   - Die Werte sind Anteile, der Fernschreiber zeigt `infl · 100` als Prozent („Inflation: …%“).
   - Erwartungswert ≈ +0,14 je Monat. Das Spiel ist also stark inflationär.
3. **Weltmarktpreise** der 13 Waren (`V_7a64(0..12)`): `Preis += Preis · infl · 0,35`.
4. **Aktie 0 (Dollar)**: `Kurs += Kurs · infl · 0,3`.
5. **Aktien 1–4 (Hanse, Vermeer, Kaiser, Krone)**, je Aktie eigener Faktor `f` = `RANDOM(18)`-ter Wert aus
   `0,60; 0,65; … 1,40; 1,50` `[DATA:623–640]`:
   - **normal** (Status 0): `Veränderung = Kurs · infl · f / 2`, `Kurs += Veränderung`.
     Quartals- und Gesamtveränderung (`V_7a58`) wachsen um `infl · f / 2` (relativ, für die Kursgrafik).
   - **Verkauf ausgesetzt** (Status 1): Veränderung 0. Mit Wahrscheinlichkeit 1/2 und nur wenn `infl > 0,1`:
     `Kurs += 2 · Kurs · f · infl`, Meldung „Die Aussetzung der Aktie … wird aufgehoben.“, Status 0.
   - **Ankauf ausgesetzt** (Status 2): Veränderung 0. Nur wenn `infl < −0,1`: `Kurs += Kurs · f · infl`, Meldung, Status 0.
6. Kurs wird für die 12-Monats-Grafik gespeichert (`V_7902(Monat, i)`).
7. **Aussetzungen prüfen** (`0x13f46`, nur Aktien 1–4 mit Status 0):
   - Kurs < `100 − RANDOM(26) − RANDOM(11)` (also 65–100 DM): „Der Verkauf der Aktie … wird ausgesetzt!“, Status 1.
   - Kurs > `5000 − 10·RANDOM(51) − 10·RANDOM(21)` (also 4.300–5.000 DM): „Der Ankauf der Aktie … wird ausgesetzt!“, Status 2.
8. **Aufsummierte Inflation** `V_7d9c += infl`. Daraus:
   - Teuerungsstufe `V_7bc0`: 1 ab `V_7d9c < 2,5`, 2 ab `> 2,5`, 3 ab `> 3,5`. Sie multipliziert Löhne/Kosten
     (Verwendung bei `0xa6b0`, `0x130e4`, Einzelheiten `[TODO-RE]`).
   - Reisekosten je Tag `V_7bd0` = 50, wenn `V_7d9c > 1` zusätzlich `+ TRUNC(50 · (V_7d9c − 1))` (`0x13e82`).
   - Transportfaktor `V_7db4` = 1,010203 (GFA-Konstante im Code `0x13e8c`, ebenso `0x0dac` und `0x16452`), wenn `V_7d9c > 1` stattdessen `V_7d9c` (`0x13e88`). Spielstand Februar 1960:
     `V_7bd0 = 50`, `V_7db4 = 1.010203` ✓. Die Startwerte mit Preisniveau f (47 DM, f · 1,010203) gelten also nur im Januar.
   - In der Auktion erhöht `Preis · TRUNC(ABS(V_7d9c))` jedes Gebot eines einzelnen Bieters (`auktion.md`).
9. Fernschreiber druckt Monatsbericht, Inflation und die 5 Kurse mit Veränderung (`0x1415a`).

## Abgleich mit dem Original (31. Jan. 1960)

| Aktie | Kurs 1.1. | angezeigt 31.1. | Veränderung | Modell (`infl` = 0,1785) |
|---|---|---|---|---|
| Dollar | 4,19 | 4,42 | +0,22 | 4,19 · 0,1785 · 0,3 = 0,224 |
| Hanse | 124,67 | 135,80 | +11,12 | f = 1,00 → 11,127 |
| Vermeer | 154,24 | 164,56 | +10,32 | f = 0,75 → 10,325 |
| Kaiser | 145,90 | 155,66 | +9,76 | f = 0,75 → 9,767 |
| Krone | 119,18 | 126,63 | +7,44 | f = 0,70 → 7,446 |

Unter allen 61 möglichen Inflationswerten passt nur 0,1785 (Index 6) zu allen vier Aktien 1–4, jeweils mit einem
Faktor aus der Tabelle (Suche per Skript). Die Startkurse haben vermutlich mehr Nachkommastellen als angezeigt
(Dollar 4,19 + 0,22 = 4,42 statt 4,41).

## Für das Remake

- Formeln 1:1. Zufallsgenerator mit Startwert (Phase 2), damit Monatsabschlüsse reproduzierbar testbar sind.
- Fernschreiber-Optik als „Ticker“ neu gestaltet (DEV-003), Texte unverändert.

## Aktienhandel in der Bank (`0xb236–0xb3a8`)

- **Kaufen** (n Stück): nur wenn Status ≠ 1 und Bestand + n ≤ 600.000. Bestand + n, Bargeld − n · Kurs. Keine Gebühr.
  Die Kaufbox öffnet nur bei Bargeld > 0 (`0x1e5c0–0x1e6cc`), ihre Höchstmenge ist `TRUNC(Bargeld / Kurs)` (`0x1e370`).
  **Aktien lassen sich also nicht auf Schulden kaufen** (anders als An/Abbau und Transport).
- **Verkaufen**: nur wenn Status ≠ 2 und n ≤ Bestand. Bestand − n, Bargeld + n · Kurs.
- Die Meldungen sind aus Sicht der Bank formuliert: „Der **Verkauf** der Aktie … wird ausgesetzt“ (Status 1, Kurs zu niedrig)
  heißt, die Bank verkauft nicht mehr, der Spieler kann also **nicht kaufen**. „Der **Ankauf** … wird ausgesetzt“ (Status 2,
  Kurs zu hoch): Der Spieler kann **nicht verkaufen**. Der Dollar (Aktie 0) wird nie ausgesetzt.
