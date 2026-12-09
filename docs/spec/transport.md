# Spezifikation: Lager, Transport, Schiffe und Zentrale

Stand: 2026-12-09. Quelle: `TRESOR19.PRG`, Transportmenü `0x97ec–0x9f62`, Schiff beladen `0x10a82`, Lageranzeige
`0x10382`/`0x10ff2`, Zustandsanzeige `0x1062c`, Schiffe im Tagesablauf `0x128a6`, Ernte buchen `0x1352c–0x13882`,
Inlandsverkauf `0xa954–0xab16`, Zentrale `0xdcc6–0xebd2`. Alle Angaben `[RE:adr]`, soweit nicht anders vermerkt.

## Haupt- und Plantagenstädte (`V_773a`)

Das Spieler-Merkmal `V_773a` heißt: **Der Spieler ist in einer Hauptstadt** (Städte 0–5: New York, London, Paris, Mexiko,
Sydney, Tokio). Es wird bei der Abreise gesetzt, wenn das Ziel eine dieser Städte ist, sonst gelöscht (`0x537e`).
Es bestimmt die Menüleiste (`0x4386`, zwei Sätze Menübilder) und den Verkaufspreis:

| Ort | Verkaufspreis je t |
|---|---|
| Plantagenstadt (Inland) | Weltmarktpreis · 0,3 |
| Hauptstadt | Weltmarktpreis · 0,6 |

In der Hauptstadt verkauft man also, was man vorher per Schiff dorthin exportiert hat, zum doppelten Preis.

## Lager

`V_788a(Stadt, Ware, Spieler)` ist das Lager eines Spielers in einer Stadt (t).
Jede Ernte wird beim Plantagenbesuch geteilt (`0x1352c`):

```
export = Ertrag · Exportanteil(Plantagenstadt, Ware) DIV 100   → V_7848(Ware, k)  „für Export“
inland = Ertrag − export                                      → V_7842(Ware, k)  „Inland“
Lager(Plantagenstadt) += Ertrag
```

- `k` = Plantagenstadt − 6. `V_7848`/`V_7842` stehen am Ende des Spielstands (Zeilen 485–536, siehe `docs/original/SAVEGAME.md`).
- **Exportanteil** `V_78ba(k, Ware)` in % ist fest `[DATA:2199–2315]`, eingelesen je Ware 9 Werte. Es sind **Länder**:
  Indien, Sri Lanka, Indonesien, Nigeria, Ghana, Brasilien, Kolumbien, Guatemala, USA. Danach wird auf die 12
  Plantagenstädte verteilt (k9 = k10 = k11 = alte k8, k8 = alte k7, k7 = alte k6, k6 = alte k5): Rio und Salvador teilen
  sich Brasilien, Richmond, Atlanta und Houston die USA. Werte als Tabelle in `data/waren.json`.
- **Lagergrenze:** Felder 1–4 (Anbau) begrenzen das Lager der Ware auf `V_7abc` (Standard 85.000 t `[DATA:14]`,
  10.000–85.000 `[RSC]`), Felder 5–6 (Abbau) auf `V_7ab8` (250.000 t `[DATA:15]`, 50.000–250.000 `[RSC]`).
  Bei Überschreitung wird das Lager auf die Grenze gesetzt, der Exportteil auf `Grenze · Anteil DIV 100`, der Inlandsteil auf den Rest.
  Was darüber liegt, verfällt ohne Meldung.
- **Inlandsverkauf** in der Plantagenstadt: Lager − x, Inlandsteil − x. Wird der Inlandsteil negativ, wird der Fehlbetrag
  vom Exportteil abgezogen und der Inlandsteil auf 0 gesetzt. Erlös `x · Weltpreis · 0,3`.
- Der Bildschirm „Lager“ (`0x10ff2`) zeigt je Ware: Lager, Inland, Export (in Hauptstädten nur das Lager).

## Fahrzeiten

Symmetrische Tabelle `V_78fc(Stadt, Stadt)` in Tagen `[DATA:277–447]` (obere Dreiecksmatrix inkl. Diagonale, Zeile für Zeile).
Richmond, Atlanta und Houston sind nur mit New York und untereinander verbunden („Es können NUR New York, Richmond, Atlanta
und Houston angereist werden“).

| |NY|Lon|Par|Mex|Syd|Tok|Kal|Col|Jak|Lag|Akk|Rio|Sal|Bog|Gua|Ric|Atl|Hou|
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
|**NY**|0|14|15|8|45|40|29|31|39|17|15|17|14|10|8|2|3|5|
|**Lon**|14|0|2|22|34|26|16|20|27|10|11|20|17|20|20|–|–|–|
|**Par**|15|2|0|22|32|25|15|18|25|9|9|20|17|20|21|–|–|–|
|**Mex**|8|22|22|0|50|46|35|37|44|22|20|16|15|8|5|–|–|–|
|**Syd**|45|34|32|50|0|18|17|14|7|28|29|37|36|43|47|–|–|–|
|**Tok**|40|26|25|46|18|0|11|12|11|26|27|38|37|42|45|–|–|–|
|**Kal**|29|16|15|35|17|11|0|3|10|14|16|26|24|30|33|–|–|–|
|**Col**|31|20|18|37|14|12|3|0|7|16|17|27|25|32|34|–|–|–|
|**Jak**|39|27|25|44|7|11|10|7|0|23|24|33|32|38|42|–|–|–|
|**Lag**|17|10|9|22|28|26|14|16|23|0|2|12|10|16|19|–|–|–|
|**Akk**|15|11|9|20|29|27|16|17|24|2|0|11|9|15|18|–|–|–|
|**Rio**|17|20|20|16|37|38|26|27|33|12|11|0|3|8|12|–|–|–|
|**Sal**|14|17|17|15|36|37|24|25|32|10|9|3|0|7|12|–|–|–|
|**Bog**|10|20|20|8|43|42|30|32|38|16|15|8|7|0|4|–|–|–|
|**Gua**|8|20|21|5|47|45|33|34|42|19|18|12|12|4|0|–|–|–|
|**Ric**|2|–|–|–|–|–|–|–|–|–|–|–|–|–|–|0|2|4|
|**Atl**|3|–|–|–|–|–|–|–|–|–|–|–|–|–|–|2|0|2|
|**Hou**|5|–|–|–|–|–|–|–|–|–|–|–|–|–|–|4|2|0|

Die Reisezeit des Spielers ist der Tabellenwert (zuzüglich Verzögerungen aus Ereignissen).

## Transport (Menü „Transport“)

Ziel ist eine der 6 Hauptstädte. Eingabe „Transportmenge“ (höchstens: in der Plantagenstadt der Exportteil, in der Hauptstadt das ganze Lager).

```
Kosten = Menge · w · V_7db4 · Fahrzeit(aktuelle Stadt, Ziel)
w      = 0,5 für Erdöl (Ware 10), sonst 1
V_7db4 = f · 1,010203 im ersten Monat, danach 1,010203 bzw. die aufsummierte Inflation, wenn > 1 (boerse.md)
```

- Geprüft: Atlanta → New York (3 Tage) am 19.1.1960 angezeigt 2,87 DM/t `[SCR:transport/01_transport.png]`;
  Formel 3 · 0,95 · 1,010203 = 2,879, abgeschnitten 2,87 ✓.
- Reicht das Bargeld nicht: Warnung „Ihr Barvermögen reicht für den Transport von *Ware* nicht aus. Differenzbetrag: …
  Guthaben: …“ mit TRANSPORT / ABBRUCH. **TRANSPORT führt ihn trotzdem aus**, das Bargeld wird negativ (`0x9c08–0x9c90`).
- **In einer Hauptstadt** wird die Ware sofort ins Lager der Zielstadt gebucht (kein Schiff nötig).
- **In der Plantagenstadt** braucht es ein Schiff im Hafen (`0x10a82`):
  - Erdöl nur mit dem Tanker („Sie müssen sich erst einen Tanker kaufen. (Tankerkauf in der Zentrale)“), alles andere mit dem Frachter.
  - Ein Schiff ist im Hafen, wenn sein Ziel `V_77b8 = −1` ist, oder wenn es auf der Rückfahrt (Ziel < 12) und die Restzeit 0 ist.
    Sonst: „Es liegt kein Schiff im Hafen. Kein Transport möglich“.
  - Die Menge wird auf die Schiffskapazität `V_77a0` gekürzt. Kosten, Lager und Exportteil richten sich nach der gekürzten Menge.
  - Geprüft: Schiff Atlanta → New York `(3+2) DIV 3 + 2 = 3` Tage, angezeigt 3 `[SCR:transport/02_fahrzeiten.png]` ✓.
  - Das Schiff erhält: Fahrzeit `V_77b2 = (Fahrzeit + 2) DIV 3 + 2` Tage, Ziel `V_77b8 = Zielstadt + 12`, Ware `V_77a6`, Ladung `V_77ac`.

Je Plantage gibt es 2 Schiffe: Index 0 = Tanker, 1 = Frachter. Zum Spielstart hat die Plantage eines Spielers einen Frachter mit 5.000 t
und keinen Tanker (Spielstand, Zeile 413 in `docs/original/savegame_zeilen.md`).

## Schiffe im Tagesablauf (`0x128a6`)

Für jede besetzte Plantage und jedes fahrende Schiff (Ziel ≠ −1), je vergangene `t` Tage:

1. Restzeit − t, Tageszähler `V_780c` + t.
2. Ist der Zähler > 20: Zustand `V_7836` − (3 + RANDOM(2) − RANDOM(2)) %, Zähler − 21.
   Mit Wartungsvertrag `V_7716` (Frage beim Spielstart „sollen die Schiffe Ihrer Plantage ständig gewartet werden?“)
   wird sofort auf 100 % repariert für `(100 − Zustand) · (2 DIV (Schiff+1)) · V_7bbc · 1,1` DM, also 10 % über dem Werftpreis.
   Schiffe im Hafen altern nicht.
3. Rückfahrt beendet (Restzeit < 1, Ziel 0–11): Ziel = −1, Restzeit = 0.
4. **Ankunft im Zielhafen** (Restzeit < 1, Ziel ≥ 12):
   - Ladung = Ladung · Zustand DIV 100 (ein Schiff mit 80 % Zustand liefert 80 %).
   - Lager(Zielstadt, Ware, Besitzer) + Ladung, Ladung = 0.
   - Rückfahrt: `r = (Fahrzeit(Zielstadt, Plantagenstadt) + 2) / 3 + 2` abzüglich der überzähligen Tage. Ist das ≤ 0, ist das Schiff
     sofort zu Hause; sonst `Restzeit = TRUNC(r − Überzahl)`, Ziel = Plantage `k`.
   - Eigenheit: Ist die Überzahl genau 0, bleibt das Schiff einen Durchlauf im Zielhafen und tritt die Rückfahrt erst beim
     nächsten Zeitschritt an. Der Remake übernimmt das.

Außerdem zählen hier die Felder (`V_78ae`) hoch bzw. die Brachzeit herunter (siehe wirtschaft.md).

## Zentrale (Werft, `0xdcc6`)

Nur in der eigenen Plantagenstadt und nur für Schiffe im Hafen („… befindet sich nicht im Hafen. Es sind keine
Bauausführungen an diesem Schiff möglich.“). `V_7bbc` = Tagessatz (siehe wirtschaft.md), `s` = Schiff (0 Tanker, 1 Frachter).

| Aktion | Preis | Grenzen |
|---|---|---|
| Reparatur | 1 % kostet `2 · V_7bbc DIV (s+1)` | bis 100 % |
| Kapazität erhöhen | 1000 t kosten `4 · V_7bbc DIV (s+1)` | Tanker max. 80.000 t, Frachter max. 45.000 t |
| Kapazität verringern | Erstattung `2 · V_7bbc · Menge DIV (1000 · (s+1))` | Tanker min. 20.000 t, Frachter min. 5.000 t |
| Tanker kaufen | `80 · V_7bbc` (20.000 t, Zustand 100 %) | nur wenn noch keiner vorhanden |

Geprüft: Tanker 344.000 DM und Frachter-Ausbau 1000 t = 8.600 DM `[SCR:zentrale/03_tanker_kaufen.png]`
`[SCR:zentrale/04_frachter_kapazitaet.png]` passen beide zu `V_7bbc = 4.300` (80 · 4.300 bzw. 4 · 4.300 DIV 2) ✓.

Ein Frachter kostet also je Einheit halb so viel wie ein Tanker. Ein Rückbau bringt die Hälfte des Ausbaupreises zurück.

## Offene Punkte

- Anzeige „Zustand und Kapazität“ (`0x1062c`) nur grob gesichtet.
- Diebstahl von Gemälden beim Transport (`0x11622`, „Sherlock“) gehört zu den Gemälde-Transporten, eigene Spezifikation folgt.
