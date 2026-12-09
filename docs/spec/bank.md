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
4. `V_7dac = 250 / f`, `V_7db4 = f · 1,0102`, Reisekosten je Tag `V_7bd0 = TRUNC(50 · f)`.

Nur bei der Währungsreform zusätzlich: Jedes positive Bargeld wird umgerechnet (Laufzeitroutine `0x284fa` mit Argument 2,
vermutlich Division durch 4 passend zu F = 0,25) `[TODO-RE: im Emulator prüfen]`. Schulden und Forderungen bleiben unverändert.

Eigenheit: `V_7d9c` wird dabei **nicht** zurückgesetzt. Die Reform wiederholt sich also jeden Monat, bis die Inflation den
Wert wieder unter 4,5 bringt. Der Remake übernimmt das (Original-Verhalten).

## Offene Punkte

- Umrechnung des Bargelds bei der Währungsreform bestätigen.
- Anzeige „ausstehende Einnahmen (Geschäft)“: vermutlich zugesagte Termingeschäfte.
