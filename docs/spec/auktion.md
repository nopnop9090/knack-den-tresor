# Spezifikation: Auktion

Stand: 2026-12-09, rekonstruiert aus `TRESOR19.PRG` (Disassembly, Adressen = Offset im Textsegment)
und Referenzspiel 1 (`docs/original/screens/BEOBACHTUNGEN.md`). Bezeichner wie `V_7914` sind
Variablen des Originals (a5-Offset), siehe [`docs/original/re/README.md`](../original/re/README.md).

## Auktionskalender

- Es gibt immer 4 angekündigte Auktionen (Maler, Stadt, Datum, Startpreis), angezeigt auf dem Deckblatt
  und im Spielstand gespeichert (`SAVEGAME.md`, Zeilen 379–382). Variablen: Maler `V_7986(0..3)`,
  Stadt `V_798c(0..3)`, Datum `V_7992(0..3)`, Startpreis `V_7914(0..3)`.
- Startbelegung aus dem Datenblock `[DATA:653–667]`: 5./7./11./15. Jan. 1960, New York/Tokio/Mexiko/Sydney, jeweils Vermeer, 80.000 DM.
- **Nach jeder Auktion** rückt die Liste auf und eine neue 4. Auktion entsteht (Prozedur `0xf698`):
  1. **Datum** = Datum der bisher letzten Auktion + `RANDOM(16)+1` Tage (1–16 Tage). Monatswechsel mit
     Monatslängen `[DATA:190–213]`, Februar in Schaltjahren 1960/64/68/72/76 mit 29 Tagen. `0xf750–0xf8dc`
  2. **Stadt** = zufällig eine der 6 Auktionsstädte, `RANDOM(6)`. `0xf932`
  3. **Gemälde** = `RANDOM(40)`. Ist es eines der 5 Bilder der Klasse Langmaack (Index < 5), wird mit
     Wahrscheinlichkeit 1/2 neu gezogen (`RANDOM(2)=0`). Befindet sich das Bild bereits bei allen
     Mitspielern (Zähler über `V_7974(spieler, bild)`, geteilt durch Spielerzahl+1, ≥ 1), wird mit
     Wahrscheinlichkeit 49/50 neu gezogen. `0xf94c–0xfa06` (Bedeutung des Zählers noch zu prüfen)
  4. **Startpreis** = Grundpreis des Bildes `V_78f0(bild)` + `100·RANDOM(15)` + `1000·RANDOM(18)` − `1000·RANDOM(10)`. `0xfa22–0xfa7a`
     Der Grundpreis ist anfangs 75.999 DM für jedes Bild (Spielstand) und wird nach jedem Verkauf auf den
     erzielten Preis gesetzt (`0x5d1a`). Bilder werden also mit jedem Verkauf teurer.
     Beobachtet: Hals 74.399, Redon 72.399, Moreau 83.699 DM (alle im Bereich 75.999 − 9.000 … + 18.400).

## Ablauf einer Auktion (Hauptschleife `0x5506–0x6012`)

1. Anzeige „Es wird angeboten: *Maler* / zum Preise von: *Startpreis* DM“.
2. **Bieterliste:** alle Spieler, die sich in der Auktionsstadt befinden, dort nicht abgereist sind und
   nicht von diesem Auktionshaus ausgeschlossen sind (Bit-Array `V_7f.. `, Ausschluss wegen Sabotage/Ruf).
   Anzahl in `V_7f70`. `0x55dc–0x5722`
3. Der aktuelle Höchstbieter ist zunächst **Langmaack** mit dem Startpreis.
4. **Countdown:** 60 Takte (`V_7b10`), je Takt eine kurze Pause (ca. 4–5 s gesamt). Der Halbkreis zeigt den Fortschritt.
5. **Bieterwahl:** Klick auf das Pfeilfeld (x 470–508, y 115–135) oder Taste ↑ wählt reihum den nächsten
   Spieler aus der Bieterliste (`V_7f6c`). `0x58c4–0x59a2`
6. **Gebot:** Klick auf den Namen (x 470–590, y 140–160) oder Return, wenn ein Spieler gewählt ist. `0x59ec–0x5a86`
   - **Erhöhung bei genau einem möglichen Bieter:** `TRUNC(10000·(Jahr−1959)·(RND+0,1))`
     + `Preis·TRUNC(ABS(V_7d9c))`. `V_7d9c` ist die aufsummierte Inflation (siehe `boerse.md`); sobald sie
     betragsmäßig 1 erreicht, verdoppelt ein Gebot eines einzelnen Bieters den Preis mindestens. `0x5a9c–0x5b38`
   - **Erhöhung bei mehreren Bietern:** `TRUNC(10000·(Jahr−1959)·(RND+0,2))` + `1000·RANDOM(11)` − `1000·RANDOM(10)`. `0x5b3a–0x5bb6`
   - Höchstpreis 100.000.000 DM. Danach startet der Countdown neu (`V_7b10 = 0`).
   - Beobachtet 1960 mit einem Bieter: +1.969 DM (erwarteter Bereich 1.000–11.000).
7. **Langmaack bietet nie aktiv mit.** Er gewinnt nur, wenn kein Spieler bietet („Langmaack ersteigert einen …“). `0x5f3a`
8. **Zuschlag an einen Spieler** (`0x5cc4–0x5f06`):
   - Mit Wahrscheinlichkeit 1/20 (`RANDOM(20)=0`): **„Das Bild wird als Fälschung entlarvt!“**, kein Kauf.
   - Sonst wird das Bild dem Spieler zugeordnet. Mit Wahrscheinlichkeit 1/2 (`RANDOM(2)`) landet es im
     **Original-Platz** (Index 0–39) oder im **Fälschungs-Platz** (Index 40–79) der Sammlung `V_7974(spieler, …)`.
     Ist der Platz schon belegt, ebenfalls „Fälschung entlarvt“. Der Spieler erfährt nicht, ob er ein Original
     oder eine Fälschung gekauft hat; die Sammlung zählt nur die Originale („Anzahl der Original-Bilder“).
     Beobachtet: CLAUDE kaufte Moreau, Epochenzähler Symbolismus = 1, Original-Bilder = 0 → Fälschung.
   - Preis wird vom Bargeld abgezogen (`SUB`), Standort = Auktionsstadt, Kaufpreis gespeichert.
   - Nur bei Originalen: Epochen-Buchhaltung (Prozedur `0xfa82`), Eintrag für die Galerie-Anzeige.
9. Auktionsliste aufrücken (`0xf698`), weiter auf dem Deckblatt.

## Für das Remake

- Regeln 1:1 übernehmen, RANDOM(n) = gleichverteilte Ganzzahl 0…n−1, RND = gleichverteilt [0,1).
- Countdown in Echtzeit wie im Original (ca. 4,8 s), aber mit gut sichtbarer Bieterauswahl; Tastatur ↑/Return beibehalten.
- Offene Punkte: genaue Bedingung „Bild bei allen Spielern“; Auswirkungen des Rufs.
