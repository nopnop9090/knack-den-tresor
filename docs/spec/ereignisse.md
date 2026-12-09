# Spezifikation: Zufallsereignisse

Stand: 2026-12-09. Quelle: `TRESOR19.PRG`, Auslöser im Tagesablauf `0x12376`, Verteiler `0x18978`,
Hilfsprozedur `0x17d66` (zieht Zufallswerte). `p` = Zahl der Spieler (1–4), `J` = Jahr.
Spielparameter „Ereignishäufigkeit“ `H` = `V_7aa0` (Standard 8 `[DATA:16]`, einstellbar 6–16 `[RSC]`).

## Auslösung

- Jeden Spieltag: Ereignis, wenn `RANDOM(H − (p−1)) = 0`. Bei Standardwert und 2 Spielern also 1/7 je Tag.
- Dann `e = RANDOM(19) + 1` und Verzweigung (GFA `ON e GOSUB`). Viele Ereignisse haben eine zweite Würfelprobe
  und verpuffen oft ohne Meldung. Betroffener Spieler ist meist `RANDOM(p)`, unabhängig davon, wer gerade am Zug ist.

| e | Ereignis | weitere Bedingung | Wirkung |
|---|---|---|---|
| 1, 7 | Aktie steigt/fällt | `RANDOM(2)=0`, Aktie nicht ausgesetzt | Aktie `RANDOM(4)+1` (nicht Dollar): `Kurs += Kurs · w`, `w` = Eintrag `RANDOM(35)` der Inflationstabelle (`boerse.md`, also ±0,0086 … ±0,4308 oder einige positive Werte). Meldung „+++ ACHTUNG +++ … steigt um +/fällt um …“, danach Aussetzungsprüfung |
| 2, 14 | Geld entwendet | `RANDOM(10)=0`, Bargeld > 0 | „Auf Ihrer Reise wurden Ihnen *x* DM entwendet!“, `x` = 10 % des Bargelds |
| 4, 12 | Freund/Freundin schenkt | `RANDOM(6−p)=0`, Spieler auf Reise (`V_773a`) | je 1/2: **Bild** `RANDOM(40)` (falls noch nicht besessen) in die Ausstellungsstadt, Wert = aktueller Grundpreis; oder **Aktien** `100·(J−1960) + 100 + RANDOM(150)` Stück einer Aktie Hanse…Krone (falls Höchstbestand 600.000 nicht überschritten) |
| 5 | Warenpreis steigt/fällt | `RANDOM(2)=0` | Ware `RANDOM(13)`: Weltmarktpreis `+= Preis · w · 0,35`, `w` wie bei e=1; Meldung zeigt `w · 35` % |
| 6 | Lotteriegewinn | `RANDOM(10)=0` | `20000 + 1000·RANDOM(10) − 1000·RANDOM(10) + 10000·(J−1960)` DM |
| 8, 11 | Bild gestohlen | `RANDOM(4k)=0` mit k = 1 bis 1970, 2 ab 1971; Spieler hat < 36 Originale und besitzt das Original `RANDOM(40)` | „Es wurde ein *Maler* aus Ihrer Sammlung gestohlen.“ Bild weg; war die Epoche vollständig, wird die Tresorziffer verdeckt und neu ausgewürfelt (`tresor.md`) |
| 9, 10 | Reise verzögert | `RANDOM(6−p)=0`, Spieler unterwegs in eine Plantagenstadt, noch > 1 Tag | `15 + RANDOM(6) − RANDOM(6)` Tage länger |
| 15 | Lagerware vernichtet | Lagerbestand > 0 | Ware `RANDOM(13)` im Lager der Auktionsstadt `RANDOM(6)`: Hälfte vernichtet |
| 3, 16 | Naturkatastrophe | `RANDOM(6−p)=0`, Plantagenstadt `RANDOM(12)` gehört dem Spieler | gestaffelt: 1/5 „Große Naturkatastrophe“ (Plantage verloren, muss neu aufgebaut werden); sonst 1/3 alle Plantagen und Lagerhäuser vernichtet; sonst 1/2 alle Plantagen vernichtet; sonst ein Feld `RANDOM(6)` (falls bepflanzt) vernichtet, Feld geht in Brache (anteilig, Remake nimmt die Landreform-Formel an) `[TODO-RE: Feldzähler Einzelfeld]` |
| 17 | LKW-Reparatur | `RANDOM(10)=0` | Kosten `TRUNC((5000 + 5000·(J−1960) + 100·RANDOM(10) + 10·RANDOM(10)) · (RND + 0,3))` DM |
| 13, 18 | Stürme | `RANDOM(6−p)=0`, Plantagenstadt `RANDOM(12)` gehört dem Spieler | 1/5 und Tanker vorhanden: Tanker gesunken; sonst 1/3: Schiffe beschädigt (ohne Versicherung halbe Kapazität/Ladung, mit Versicherung Reparaturkosten); sonst Ladung über Bord. Einzelheiten siehe unten. |
| 19 | Rebellion | – | Actionspiel „Rebellion in …“ (`0x1a392`, eigene Spezifikation folgt) |

Jedes Ereignis zählt in einer Statistik mit (`V_78cc(1..14)`, Anzeige in der Statistik-Ebene).

## Für das Remake

- Regeln und Wahrscheinlichkeiten 1:1, Meldungstexte unverändert (Rechtschreibung des Originals wie „Reperaturkosten“
  wird im Remake korrigiert, DEV-Eintrag bei Umsetzung).
- Hinweis: Ereignis 1 überschreibt die Monatsinflation `V_7da4`, die am Monatsende ohnehin neu gezogen wird. Keine Wirkung, nicht nachbauen.

## Einzelheiten aus dem Code (Phase 2)

- **Plantage zurücksetzen `0x1a140(p, k, flag)`** (Naturkatastrophe, Rebellion): Felder 0–3 Ware −1, Zähler `z > 0` →
  `z ≥ A ? −1 : −((A−z)·B DIV A)` (wie Landreform); Felder 4–5 Ware −1, Zähler 0. Mit `flag` zusätzlich Lager der
  Plantage und Export-/Inlandsanteile geleert. „Große Naturkatastrophe“: zusätzlich Besitzer −1.
- **Stürme `0x19d8c–0x1a13c`:** Tanker gesunken → Kapazität, Ladung, Ziel, Resttage 0. Beschädigt ohne Wartungsvertrag:
  Zustand halbiert (Tanker nur wenn vorhanden). Mit Vertrag: Kosten Frachter `50·T·1,1`, Tanker `100·T·1,1`.
  Ladung über Bord: Schiff `RANDOM(2)`, nur wenn Kapazität und Ladung > 0.
- **Reise verzögert:** Start und Ziel > 6, `verzoegert = 0`, Resttage > 1 → `+15 + RANDOM(6) − RANDOM(6)`, `verzoegert = 1`.
- Umsetzung: `src/engine/ereignisse.ts`, Tests `tests/engine/ereignisse.test.ts`.
