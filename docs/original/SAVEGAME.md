# Spielstand-Format (`*.TRE`), erste Zuordnung

Der Spielstand ist eine Textdatei, geschrieben mit GFA-BASIC `WRITE#`: Werte durch Komma getrennt,
Strings in Anführungszeichen, Zeilenende CR LF, Zeichensatz Atari/CP437. Referenzdatei:
[`savegames/SPIEL1_1960-02-09.TRE`](savegames/SPIEL1_1960-02-09.TRE) (2 Spieler, 9. Feb. 1960, CLAUDE am Zug in Tokio).

Status je Zeile: **sicher** (durch Bildschirmwerte bestätigt), **vermutet** (plausibel, `[TODO-RE]`), **offen**.
Die Zuordnung wird durch Vergleich weiterer Spielstände vor und nach einzelnen Aktionen vervollständigt.

## Kopf

| Zeile | Beispiel | Bedeutung | Status |
|---|---|---|---|
| 1 | `1` | Index des Spielers am Zug (0 = ANNA, 1 = CLAUDE) | vermutet |
| 2 | `1,1,1960,1,9,1,50,1,"London"` | u. a. Datum (9. Feb. 1960 → Felder 3–5?), Ausstellungsstadt London | teilweise |
| 3 | `0,1.010203,0.1785,0.1785,263.15…` | Inflations-/Indexfaktoren; 0,1785 kommt in der Kurs-Tabelle `[DATA:~500]` vor | offen |

## Je Spieler (Block ab Zeile 4 für ANNA, ab Zeile 188 für CLAUDE)

| Zeile (ANNA) | Beispiel | Bedeutung | Status |
|---|---|---|---|
| 4 | `"ANNA",-1,0,-1` | Name, Flags (Schiffswartung? Ruf?) | Name sicher |
| 5 | `0,0,40,10075.39…` | aktuelle Stadt / Zielstadt, Restreisetage (40 = Aufenthalt), Bargeld | Bargeld sicher |
| 6 | `0,0,0,0,0` | offen (Kredit, Wechsel, Überweisung?) | offen |
| 7 | `84250,865,188,325,290` | Aktienbestand Dollar, Hanse, Vermeer, Kaiser, Krone | sicher (CLAUDE: Hanse 0 nach Verkauf) |
| 8–11 | `0,0` / `0` | offen | offen |
| 12–64 | 12 × (`7 Werte` / `6 Werte` / `Zahl`) | je Plantagenstadt: Lager je Ware?, Felder?, „Tage seit letztem Besuch“ (39 = nie; ANNA Atlanta 21, CLAUDE Colombo 1) | vermutet |
| 65–184 | 40 × (`"",0` / `75999`) | je Gemälde: Fälschungs-/Besitzinfo und zuletzt gesehener Preis (Moreau = 85.668) | vermutet |
| 185–187 | | offen | offen |

## Gemeinsamer Zustand

| Zeile | Beispiel | Bedeutung | Status |
|---|---|---|---|
| 329–368 | 40 × `"Stadt",Preis` | Standort und Kaufpreis jedes Gemäldes (Nr. 30 Moreau: `"Tokio",85668`) | sicher |
| 372 | `4.4238…,135.805…,164.566…,155.667…,126.633…` | Aktienkurse in voller Genauigkeit | sicher |
| 373 | 8 Werte 0,062…0,089 | Kursschwankungs-Parameter | vermutet |
| 379–382 | `"Sisley","London","17. Feb. 1960",86199` | Auktionskalender: Maler, Stadt, Datum, Startpreis | sicher |
| 383–387 | `0,5,2,1960,3,1` | Termingeschäfte: Status, Tag, Monat, Jahr, Stadt-Index, Waren-Index (London=1, Tabak=3) | sicher bis auf Feld 1 |
| 388–400 | 13 Werte (167,80 … 335,63) | Weltmarktpreise je Ware (Basis `[DATA:460–472]` × Faktor ≈ 1,0094) | vermutet |
| 401–484 | 12 × 7 Zeilen | je Plantagenstadt: Besitzer (−1 frei, 0 ANNA = Atlanta, 1 CLAUDE = Colombo), Felder, Schiffe (Zustand 100/100, Frachter 5000 t) | teilweise |
| 485–536 | 52 × 6 Werte | offen (Wochen-/Kursverlauf für Diagramme?) | offen |

Indizes: Auktionsstädte 0 New York, 1 London, 2 Paris, 3 Mexiko, 4 Sydney, 5 Tokio (Reihenfolge wie `[DATA:258–263]`);
Waren 0 Baumwolle … 12 Stahlveredler (wie `[DATA:447–459]`).
