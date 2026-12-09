# Spielstand-Format (`*.TRE`)

Der Spielstand ist eine Textdatei, geschrieben mit GFA-BASIC `WRITE#`: Werte durch Komma getrennt,
Strings in Anführungszeichen, Wahrheitswerte als −1/0, Zeilenende CR LF, Zeichensatz Atari/CP437.

**Stand 2026-12-09: vollständig zugeordnet.** Das Layout wurde aus dem Schreibcode von `TRESOR19.PRG`
(`0xca04–0xdcc0`) mit [`tools/re/savegame_layout.py`](../../tools/re/savegame_layout.py) abgeleitet. Für die
Referenzdatei [`savegames/SPIEL1_1960-02-09.TRE`](savegames/SPIEL1_1960-02-09.TRE) (2 Spieler) ergibt das genau
536 Zeilen, Zeile für Zeile passend. Vollständige Zeilentabelle: [`savegame_zeilen.md`](savegame_zeilen.md).

```
python3 -I tools/re/savegame_layout.py build/t19.ann ca04 dcc0 <Spielerzahl> <datei.TRE> [--md]
```

## Aufbau

| Zeilen (2 Spieler) | Inhalt |
|---|---|
| 1 | Spielerzahl − 1 (`V_7bd4`) |
| 2 | Spieler am Zug, Monat (0–11), Jahr, Wochentag (0 = Montag, `V_7bc8`), Tag, Teuerungsstufe, Reisekosten je Tag, ? (`V_7ba8`), Ausstellungsstadt |
| 3 | Siegmerker (Transport übernommen), Faktor `V_7db4`, Monatsinflation, **aufsummierte Inflation**, `250/f` |
| 4–187 | Block Spieler 1 (184 Zeilen, siehe unten) |
| 188–371 | Block Spieler 2 (je weiterer Spieler +184) |
| 372 | Aktienkurse (5, volle Genauigkeit) |
| 373 | Kursveränderung Hanse…Krone gesamt und im Quartal (`V_7a58`, 2 × 4) |
| 374 | Aussetzungsstatus Aktien 1–4 (0 normal, 1 Verkauf, 2 Ankauf ausgesetzt) |
| 375–378 | Ereignisstatistik (`V_78cc`, 17 Zähler) |
| 379–382 | Auktionskalender: Maler, Stadt, Datum (Text), Startpreis |
| 383–387 | Warentermingeschäfte: Preis je t, Tag, Monat (0–11), Jahr, Ware, Stadt (Beispiel `0,5,2,1960,3,1` = 5. März 1960, Tabak, London; Preis 0 bei den Startgeschäften) |
| 388–400 | Weltmarktpreise der 13 Waren |
| 401–484 | 12 × 7 Zeilen je Plantagenstadt (siehe unten) |
| 485–536 | `V_7848` / `V_7842` (je 13 × 2 Zeilen à 6 Werte), Lageranteile je Ware und Plantagenstadt: `V_7848` für Export, `V_7842` Inland (transport.md) |

### Block je Spieler (184 Zeilen)

| Relativ | Inhalt |
|---|---|
| +0 | Name, Merkmal `V_773a` (in Hauptstadt), Kreditschuld `V_78a2`, zuletzt angebotenes Bild |
| +1 | aktuelle Stadt, Zielstadt, Restreisetage, **Bargeld** |
| +2 | zugesagte Mengen für die 5 Termingeschäfte (`V_7860`) |
| +3 | **Aktienbestand** Dollar, Hanse, Vermeer, Kaiser, Krone |
| +4 | `V_7890` (beim Transport gestohlenes Bild), Merker `V_7734` |
| +5 … +6 | Daueraufträge an Spieler 1…n (`V_787e`, eine Zeile je Spieler) |
| +7 … +60 | 18 Städte × (Tage seit letztem Besuch; Lager Waren 0–6; Lager Waren 7–12) |
| +61 … +180 | 80 Bildplätze: Standort (Stadtname, leer = nicht im Besitz) und Wert; bei Plätzen 0–39 zusätzlich eine Zeile Grundpreis des Bildes (40–79 = Fälschungsplätze) |
| +181 … +183 | `V_7710`, `V_779a`, `V_770a` (Merker) `[TODO-RE]` |

Die Zeilenzahl des Spielerblocks hängt von der Spielerzahl ab (Daueraufträge). Formel: 182 + Spielerzahl.

### Block je Plantagenstadt (7 Zeilen)

| Relativ | Inhalt |
|---|---|
| +0 | Besitzer (−1 frei, sonst Spielerindex), Wartungsvertrag (Merker) |
| +1 | Pflanze je Feld 1–6 (−1 leer, sonst Warenindex) |
| +2 | Wachstums-/Brachzähler je Feld |
| +3 | Aktienkursverlauf für einen Monat (`V_7902`, die Schleife über 12 Städte schreibt zugleich die 12 Monate) |
| +4 | Schiffszustand (%), Restfahrtage, Ziele, je Tanker und Frachter |
| +5 | Ware, Ladung, Kapazität, je Tanker und Frachter |
| +6 | `V_780c` je Schiff: Fahrtage seit der letzten Zustandsminderung (transport.md) |

## Bestätigungen aus der Referenzdatei

- `250/f = 263,157…` → Preisniveau f = 0,95 (siehe `docs/spec/wirtschaft.md`).
- Aufsummierte Inflation nach Januar 1960 = 0,1785, genau der aus den Kursen errechnete Monatswert (`docs/spec/boerse.md`).
- Reisekosten je Tag = 50 nach dem ersten Monatsabschluss (vorher 47 = TRUNC(50·0,95); am Monatsende auf 50 + Anteil gesetzt).
- Kursveränderungen Zeile 373: 0,08925 = 0,1785 · 1,00 / 2 (Hanse), 0,0669375 = 0,1785 · 0,75 / 2 (Vermeer, Kaiser), 0,062475 (Krone).

Indizes: Auktionsstädte 0 New York, 1 London, 2 Paris, 3 Mexiko, 4 Sydney, 5 Tokio (`[DATA:258–263]`), danach die
12 Plantagenstädte; Waren 0 Baumwolle … 12 Stahlveredler (`[DATA:447–459]`).

## Einlesen im Remake

`src/engine/tre.ts` liest einen Spielstand in den Spielzustand der Engine (Tests in `tests/engine/tre.test.ts`).
Nicht im Spielstand stehen die Tresorziffern, der Tagessatz `V_7bbc` und der Bedarf der Termingeschäfte. Der Test
„Währungsreform“ lädt `EXP_REFORM_VORHER.TRE`, rechnet den Monatsabschluss und vergleicht mit `EXP_REFORM_NACHHER.TRE`.
