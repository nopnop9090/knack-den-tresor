# Spezifikation: Bank (Kredit, Überweisung/Wechsel), Währungsreform, Bankenzusammenbruch

Stand: 2026-12-09. Quelle: `TRESOR19.PRG`, Bankmenü `0xb400–0xbb5a`, Monatswechsel `0x11dfe–0x11f0c`,
Jahresabrechnung `0x1787c–0x17958`, Währungsreform `0x16174`, Bankenzusammenbruch `0x1623c`, gemeinsamer Neustart
der Preise `0x16286`. Aktienhandel und Kurse: `boerse.md`. Alle Angaben `[RE:adr]`.

## Kredit

- Aufnehmen: Betrag x. **Bargeld + x, Schulden `V_78a2` + TRUNC(1,1 · x)**, also 10 % Bearbeitungsgebühr sofort.
  Grenze: Schulden nach der Aufnahme höchstens 2.000.000 DM („max. Kredit 2.000.000 DM“).
- **Zinsen: Bei jedem Monatswechsel Schulden + TRUNC(Schulden · 0,1)**, also 10 % pro Monat mit Zinseszins (`0x11ec2`).
- Tilgen („Kredit tilgen:“): Bargeld − x, Schulden − x.
- **Am Jahresende** wird die ganze Restschuld vom Bargeld abgezogen (Bargeld kann negativ werden), dann Schulden = 0.

Beispiel: 100.000 DM im Januar aufgenommen → Schuld 110.000; bis Dezember 11 Monatswechsel → 110.000 · 1,1¹¹ ≈ 313.800 DM.

## Überweisung („Wechsel“)

- Nur mit Mitspielern („Sie spielen alleine.“ sonst). „An Wen wollen Sie Geld überweisen?“, dann Betrag x.
- Sofort: Bargeld Sender − x, Bargeld Empfänger + x. Dazu Forderung `V_787e(Sender, Empfänger)` + TRUNC(1,1 · x).
- **Am Jahresende** zahlt der Empfänger die Forderung an den Sender zurück, also 110 % (Bargeld Sender +, Empfänger −).
  Danach werden alle Forderungen gelöscht.
- Damit ist die Überweisung ein Kredit unter Spielern zu 10 % bis zum Jahresende. Die Bank zeigt sie als ausstehende
  Einnahmen bzw. Ausgaben („Wechsel“) `[SCR:bank/01_bank.png]`.

## Währungsreform und Bankenzusammenbruch

Geprüft bei jedem Monatswechsel, vor dem Monatsbericht, anhand der aufsummierten Inflation `V_7d9c` (`boerse.md`):

| Bedingung | Ereignis | Faktor F |
|---|---|---|
| `V_7d9c > 4,5` | „+++ ACHTUNG +++ Währungsreform“ | 0,25 |
| `V_7d9c < −1` | „+++ ACHTUNG +++ Bankenzusammenbruch“ | 3 |

Gemeinsamer Ablauf (`0x16286`):

1. Alle Aussetzungen von Aktienkauf/-verkauf werden aufgehoben.
2. Kurse der Aktien 1–4 (Hanse, Vermeer, Kaiser, Krone) und ihre Kursverläufe (`V_7a58`) · F.
3. Weltmarktpreise `[DATA:545–557]` und Dollarkurs `[DATA:558]` werden auf die Basiswerte zurückgesetzt, ein neues Preisniveau
   f = T[RANDOM(18)] wird gewürfelt (wie beim Spielstart, `wirtschaft.md`) und auf alle Aktien und Weltpreise angewandt.
4. `V_7dac = 250 / f`, `V_7db4 = f · 1,010203`, Reisekosten je Tag `V_7bd0 = TRUNC(50 · f)`.

Nur bei der Währungsreform zusätzlich: Jedes positive Bargeld wird durch 4 geteilt (`0x161c8`). Schulden und Forderungen
bleiben unverändert. In beiden Fällen wird die aufsummierte Inflation `V_7d9c` auf 0 gesetzt (`clrw V_7d96` bei `0x1629a`,
das ist das Exponentenwort von `V_7d9c`).

### Im Emulator geprüft (2026-12-09)

Spielstand `docs/original/savegames/EXP_REFORM_VORHER.TRE` (aus SPIEL2: Datum 27. Feb. 1960, `V_7d9c = 5`, ANNA Schulden
100.000 DM), CLAUDE wartet 3 Tage in Tokio. Ergebnis `EXP_REFORM_NACHHER.TRE`,
`[SCR:experimente/waehrungsreform_meldung.png]` `[SCR:experimente/waehrungsreform_deckblatt.png]`:

| Wert | vorher | nachher | erwartet |
|---|---|---|---|
| Meldung | – | „+++ ACHTUNG +++ Währungsreform“, danach Verkaufsaussetzungen für Hanse … Krone | ✓ |
| Bargeld CLAUDE | 25.235,84 | 6.308,96 | ÷ 4 ✓ |
| Bargeld ANNA | 10.075,39 | 2.518,85 | ÷ 4 ✓ |
| Schulden ANNA | 100.000 | 110.000 | Monatszins 10 % ✓ |
| Preisniveau f (aus `250/f`) | 0,95 | 1,2 | neu gewürfelt ✓ |
| Baumwolle Weltpreis | 167,80 | 241,40 | 166,25 · 1,2 · (1 + 0,6 · 0,35) = 241,395 ✓ |
| Dollar | 4,42 | 6,26 | 4,42 · 1,2 · (1 + 0,6 · 0,3) = 6,2587 ✓ |
| Hanse | 135,81 | 57,24 | 135,81 · 0,25 · 1,2 · (1 + 0,6 · 1,35 / 2) ✓ |
| `V_7d9c` | 5 | 0,6 | 0 + Monatsinflation 0,6 ✓ |

Die Monatsinflation war hier zufällig der Sonderwert 0,6 (Index 60, siehe `boerse.md`).

## Offene Punkte

- Anzeige „ausstehende Einnahmen (Geschäft)“: vermutlich zugesagte Termingeschäfte.
