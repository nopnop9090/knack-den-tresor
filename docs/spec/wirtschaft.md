# Spezifikation: Preisniveau, Startwerte, Markt, Ernte (Teil 1)

Stand: 2026-12-09. Quelle: `TRESOR19.PRG` Spielstart `0x0b9a–0x0dea`, Markt `0xa158–0xa2b4` und `0xaa80–0xab16`,
Ertragsberechnung `0x13144`, Feldtabelle `0xfeb0`, Zeitlauf `0x11c44–0x11d12`, Plantagen/Schiffe je Tag `0x128a6`.
Verifiziert mit Referenzspiel 1 (Startkurse, Reisekosten, Grundpreis der Bilder, Marktpreise Atlanta).

## Preisniveau `f` (Startfaktor)

Beim Spielstart wird **ein** Faktor `f` = `RANDOM(18)`-ter Wert aus `0,60; 0,65; … 1,40; 1,50` `[DATA:623–640]`
gezogen (`V_7dbc`). Er skaliert das ganze Spiel:

| Größe | Formel | Referenzspiel 1 (f = 0,95) |
|---|---|---|
| Weltmarktpreis je Ware (13) | Basiswert `[DATA:545–557]` · f | Baumwolle 166,25 · 0,95 = 157,94 |
| Aktienkurse (5) | Basiswert `[DATA:558–562]` (4,42 / 131,24 / 162,36 / 153,58 / 125,46) · f | 4,19 / 124,67 / 154,24 / 145,90 / 119,18 ✓ |
| Grundpreis jedes Gemäldes | `TRUNC(80000 · f)` | 75.999 ✓ (Fließkomma-Rundung) |
| Reisekosten je Tag `V_7bd0` | `TRUNC(50 · f)` | 47 DM ✓ |
| `V_7db4` | `f · 1,0132` | Verwendung `[TODO-RE]` |
| `V_7dac` | `250 / f` | Ertragsberechnung |

Die Basis-Weltmarktpreise werden zusätzlich unskaliert aufbewahrt (`V_7a4c`), als Bezug für die Ernte.

Hinweis Anzeige: Das Original schneidet bei der DM-Anzeige ab, statt zu runden (4,199 → „4,19“).

## Markt (Verkauf im Inland)

- **Inlandspreis je t = Weltmarktpreis · 0,3** (Atlanta 19.1.1960: Baumwolle 157,94 · 0,3 = 47,38 ✓, Kaffee 76,08 ✓, Reis 24,37 ✓).
- Ist beim Spieler das Merkmal `V_773a` gesetzt, gilt **· 0,6** `[TODO-RE: Bedeutung des Merkmals]`.
- Erlös beim Verkauf: `Menge · Weltmarktpreis · 0,3` (bzw. 0,6) aufs Bargeld.
- An-/Abbaupreis je ha = 10 · Inlandspreis = 3 · Weltmarktpreis (beobachtet, Formel im Code noch zu bestätigen).

## Zeitlauf beim Reisen

- Eine Reise dauert so viele Tage, wie der Spieler mit der längsten Restfahrzeit braucht; der Tagesablauf läuft Tag für Tag
  (Auktionen, Monatsende, Jahresende, Ereignisse).
- Vorher wird der Tagessatz für Lohn/Wartung neu gewürfelt:
  `V_7bbc = 5000 + 5000·(J−1960) + 1000·RANDOM(3) + 100·RANDOM(5) − 100·RANDOM(10)`.
- Alle Plantagen zählen „Letzter Besuch vor … Tagen“ hoch (`V_784e(spieler, stadt)`).
- Schiffe verlieren alle 21 Tage `3 + RANDOM(2) − RANDOM(2)` % Zustand; mit Wartungsvertrag (`V_7716`) werden sie auf 100 %
  gesetzt gegen `(100 − Zustand) · (Feld-Anteil) · V_7bbc · 1,1` DM `[TODO-RE: genaue Faktoren 0x12a40]`.

## Ertrag beim Besuch einer Plantage

Besucht ein Spieler seine Plantage nach mehr als 4 Tagen, wird je Feld der Ertrag seit dem letzten Besuch berechnet (`0x13144`):

```
satz   = Ertragsindex(Ware, Stadt) · (250 / f) / (Basis-Weltpreis(Ware) · 10)
satz   = 0, wenn das Feld brach liegt (Zähler < 0)
satz  *= (Anbauzeit DIV Zähler)², wenn der Zähler die Anbauzeit überschreitet (ganzzahlig, also 0: überreife Ernte verdirbt) [prüfen]
satz  *= 0,4, wenn Ertragsindex > 80 und Plantagenstadt-Nr. < 10
Pflanzen (Ware 0–9):      Ertrag = TRUNC(Tage · 0,045 · satz · ha     · Mengenindex)
Bodenschätze (Ware 10–12): Ertrag = TRUNC(Tage · 0,042 · satz · ha · 8 · Mengenindex)
```

- `Tage` = „Letzter Besuch vor … Tagen“ (`V_784e`), `f` = Preisniveau, Mengenindex = Spielparameter (Standard 1 `[DATA:19]`, 0,8–1,3 `[RSC]`).
- **Felder** `[DATA:128–151]`: je Feld Breite × Höhe in 16-px-Kacheln und Bildschirmposition. Fläche = Breite · Höhe:
  Feld 1 8×5 = 40 ha, Feld 2 5×12 = 60 ha, Feld 3 5×10 = 50 ha, Feld 4 7×7 = 49 ha, Feld 5 5×5 = 25, Feld 6 6×5 = 30
  (passt zur Plantagen-Information „Größe 40 ha 60 ha 50 ha 49 ha“, Arbeiter = 10 je ha bzw. 100 je Einheit bei Feld 5/6).
- **Ertragsindex** `V_78de(Ware, Plantagenstadt)` `[DATA:2418–2573]`, Werte 0–101 (0 = Ware dort nicht anbaubar).
- **Exportindex** `V_78d8(Ware, Auktionsstadt)` `[DATA:2316–2393]`, Verwendung (Exportpreise/Nachfrage) `[TODO-RE]`.
- Noch offen: Lagergrenze (Parameter Lagerkapazität), Lohnabzug, genaue Brach-/Anbauzähler. Plan: Messung im Emulator.

## Für das Remake

- Preisniveau `f` wie im Original würfeln; zusätzlich als Spieloption einstellbar machen (Komfort, DEV-Eintrag bei Umsetzung).
- Anzeige im Remake korrekt gerundet (DEV-Eintrag bei Umsetzung), Rechenwerte unverändert.
