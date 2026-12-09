# Spezifikation: Preisniveau, Startwerte, Markt, Ernte (Teil 1)

Stand: 2026-12-09. Quelle: `TRESOR19.PRG` Spielstart `0x0b9a–0x0dea`, Markt `0xa158–0xa2b4` und `0xaa80–0xab16`,
Ertragsberechnung `0x13144`, Feldtabelle `0xfeb0`, Zeitlauf `0x11c44–0x11d12`, Plantagen/Schiffe je Tag `0x128a6`.
Verifiziert mit Referenzspiel 1 (Startkurse, Reisekosten, Grundpreis der Bilder, Marktpreise Atlanta) und einem Ernte-Experiment.

## Preisniveau `f` (Startfaktor)

Beim Spielstart wird **ein** Faktor `f` = `RANDOM(18)`-ter Wert aus `0,60; 0,65; … 1,40; 1,50` `[DATA:623–640]`
gezogen (`V_7dbc`). Er skaliert das ganze Spiel:

| Größe | Formel | Referenzspiel 1 (f = 0,95) |
|---|---|---|
| Weltmarktpreis je Ware (13) | Basiswert `[DATA:545–557]` · f | Baumwolle 166,25 · 0,95 = 157,9375 (Anzeige abgeschnitten 157,93) |
| Aktienkurse (5) | Basiswert `[DATA:558–562]` (4,42 / 131,24 / 162,36 / 153,58 / 125,46) · f | 4,19 / 124,67 / 154,24 / 145,90 / 119,18 ✓ |
| Grundpreis jedes Gemäldes | `TRUNC(80000 · f)` | 75.999 ✓ (Fließkomma-Rundung) |
| Reisekosten je Tag `V_7bd0` | `TRUNC(50 · f)`, ab dem ersten Monatsabschluss 50 (siehe boerse.md) | 47 DM ✓, im Februar 50 DM ✓ (Spielstand) |
| `V_7db4` | `f · 1,010203` | Transportkosten je t und Fahrtag (transport.md); ab dem ersten Monatsabschluss neu gesetzt, siehe boerse.md |
| `V_7dac` | `250 / f` | Ertragsberechnung |

Die Basis-Weltmarktpreise werden zusätzlich unskaliert aufbewahrt (`V_7a4c`), als Bezug für die Ernte.

Hinweis Anzeige: Das Original schneidet bei der DM-Anzeige ab, statt zu runden (4,199 → „4,19“).

## Markt (Verkauf im Inland)

- **Inlandspreis je t = Weltmarktpreis · 0,3** (Atlanta 19.1.1960: Baumwolle 157,9375 · 0,3 = 47,38 ✓, Kaffee 76,08 ✓, Reis 24,37 ✓).
- In einer Hauptstadt (Merkmal `V_773a`, Städte 0–5) gilt **· 0,6**; dorthin kommt Ware nur per Transport (siehe transport.md).
- Erlös beim Verkauf: `Menge · Weltmarktpreis · 0,3` (bzw. 0,6) aufs Bargeld.
- An-/Abbaupreis je ha = 10 · Inlandspreis = 3 · Weltmarktpreis (beobachtet, Formel im Code noch zu bestätigen).

## Zeitlauf beim Reisen

- **Zugreihenfolge:** Am Zug ist immer der Spieler mit der kürzesten Restreisezeit; die Zeit läuft um genau diese Tage weiter,
  Tag für Tag (Auktionen, Monatsende, Jahresende, Ereignisse). Beispiel: CLAUDE reist 12 Tage, ANNA hat noch 40 → nach 12 Tagen ist wieder CLAUDE dran.
- Vorher wird der Tagessatz für Lohn/Wartung neu gewürfelt:
  `V_7bbc = 5000 + 5000·(J−1960) + 1000·RANDOM(3) + 100·RANDOM(5) − 100·RANDOM(10)`.
- Alle Plantagen zählen „Letzter Besuch vor … Tagen“ hoch (`V_784e(spieler, stadt)`).
- Schiffe verlieren alle 21 Tage `3 + RANDOM(2) − RANDOM(2)` % Zustand; mit Wartungsvertrag (`V_7716`) werden sie auf 100 %
  gesetzt gegen `(100 − Zustand) · (2 DIV (Schiff+1)) · V_7bbc · 1,1` DM (Details in transport.md).

## Ertrag und Lohn beim Besuch einer Plantage (im Emulator verifiziert)

Kommt ein Spieler in seiner Plantagenstadt an, werden Lohn (`0x12fd8`) und Ertrag (`0x13144`) für die Tage seit dem
letzten Besuch abgerechnet (Ertrag nur, wenn mehr als 4 Tage vergangen sind):

```
satz   = Ertragsindex(Ware, Stadt) · (250 / f) / (Basis-Weltpreis(Ware) · 10)
satz   = 0, wenn das Feld brach liegt (Zähler < 0)
satz  *= (Anbauzeit DIV Zähler)³, wenn der Zähler die Anbauzeit überschreitet: ganzzahlig, also 0 (0x132ec–0x133a2, drei IDIV)
satz  *= 0,8, wenn Ertragsindex > 80 und Plantagenstadt-Nr. < 10
Pflanzen (Ware 0–9):       Ertrag = TRUNC(Tage · 0,045 · satz · ha     · Mengenindex)
Bodenschätze (Ware 10–12): Ertrag = TRUNC(Tage · 0,042 · satz · ha · 8 · Mengenindex)
Lohn je Feld = Arbeiter · Tage · Teuerungsstufe      (Arbeiter = 10 je ha bei Pflanzen, 100 je ha bei Bodenschätzen)
```

- `Tage` = „Letzter Besuch vor … Tagen“ (`V_784e`), `f` = Preisniveau, Mengenindex = Spielparameter (Standard 1 `[DATA:19]`, 0,8–1,3 `[RSC]`).
- **Felder** `[DATA:128–151]`: je Feld Breite × Höhe in 16-px-Kacheln und Bildschirmposition. Fläche = Breite · Höhe:
  Feld 1 8×5 = 40 ha, Feld 2 5×12 = 60 ha, Feld 3 5×10 = 50 ha, Feld 4 7×7 = 49 ha, Feld 5 5×5 = 25, Feld 6 6×5 = 30.
- **Ertragsindex** `V_78de(Ware, Plantagenstadt)` `[DATA:2418–2573]`, Werte 0–101 (0 = Ware dort nicht anbaubar).
- **Exportindex** `V_78d8(Ware, Auktionsstadt)` `[DATA:2316–2393]`, Verwendung: Auswahl der Termingeschäfte (`termingeschaefte.md`); Daten in `data/waren.json`.

**Messung** (präparierter Spielstand [`EXP_ERNTE_COLOMBO.TRE`](../original/savegames/EXP_ERNTE_COLOMBO.TRE): CLAUDE besitzt Colombo,
Felder 1–3 mit Tee, Reis, Kautschuk, Zähler 100, letzter Besuch vor 100 Tagen; Reise Tokio → Colombo 12 Tage; f = 0,95):

| Feld | Ware | Index | Formel | Original |
|---|---|---|---|---|
| 1 (40 ha) | Tee | 75 | 112 · 0,045 · 7,3076 · 40 = 1473,2 | 1473 t ✓ |
| 2 (60 ha) | Reis | 63 | 112 · 0,045 · 19,386 · 60 = 5862,3 | 5862 t ✓ |
| 3 (50 ha) | Kautschuk | 101 (> 80 → · 0,8) | 112 · 0,045 · 21,291 · 50 = 5365,4 | 5365 t ✓ |
| Lohn | | | 400 · 112, 600 · 112, 500 · 112 | 44.800 / 67.200 / 56.000 DM ✓ |

Bildschirm: [`experimente/ernte_colombo_112tage.png`](../original/screens/experimente/ernte_colombo_112tage.png).
Überschreiten der Anbauzeit (kein Ertrag mehr), Lagergrenze und Buchung: siehe oben und `transport.md`. Lohn nur für bepflanzte Felder (Ware ≠ −1), auch während der Brache (`0x12fd8`).

## Für das Remake

- Preisniveau `f` wie im Original würfeln; zusätzlich als Spieloption einstellbar machen (Komfort, DEV-Eintrag bei Umsetzung).
- Anzeige im Remake korrekt gerundet (DEV-Eintrag bei Umsetzung), Rechenwerte unverändert.

## Offene Prüfung: Rundung der Konstanten

Der Remake liest die Tabellenwerte wie GFA-BASIC mit auf 48 Bit **abgeschnittener** Mantisse (`src/engine/gfa.ts`).
Das erklärt den Grundpreis 75.999 statt 76.000 bei f = 0,95, ist aber nur an diesem einen Wert belegt. Folge der Annahme:
bei f = 0,6 wären die Reisekosten im Januar `TRUNC(50 · 0,6) = 29` statt 30 DM. Im Emulator prüfen, sobald ein Spiel mit
f = 0,6 auftaucht (Spielstand bearbeiten: `250/f` in Zeile 3 auf 416,666… setzen reicht nicht, f wird beim Start gewürfelt).
