# Spezifikation: Plantage bewirtschaften (Kauf, Anbau/Abbau, Landreform)

Stand: 2026-12-09. Quelle: `TRESOR19.PRG`, Plantagenbildschirm `0x78d0–0x8778`, Feldgrafik `0xfeb0`, Zähler im Zeitlauf
`0x128a6` (`zeitlauf.md`). Ertrag und Lohn: `wirtschaft.md`. Alle Angaben `[RE:adr]`, Preise geprüft an
`[SCR:plantage/02_information_preise.png]`.

## Kauf einer freien Plantage (`0x7924–0x7c42`)

- Der Kaufpreis wird bei der Ankunft gewürfelt (`zeitlauf.md`, `V_7b34`). Anzeige „Diese Plantage steht zum Verkauf. Der
  Preis beträgt: …“, „Eigenes Vermögen: … (Bargeld+Aktien)“, KAUFEN / NICHT KAUFEN.
- **Keine Prüfung des Bargelds**: Der Preis wird abgezogen, auch wenn das Bargeld dafür nicht reicht.
- Preis (`0x12502–0x125b4`, bei der Ankunft): `Summe der Ertragsindizes der Stadt über alle 13 Waren · 1000 · (Jahr − 1959)
  + 10000·RANDOM(10) + 1000·RANDOM(20) − 10000·RANDOM(5)`. Grundsummen: Kalkutta 599, Jakarta 498, Rio 476, Bogota 447,
  Salvador 409, Lagos 373, Houston 310, Atlanta 298, Guatemala 284, Richmond 282, Colombo 239, Akkra 208. 1960 kostet
  eine Plantage also etwa 160.000 bis 700.000 DM, später ein Vielfaches (Faktor wächst jährlich). Nachgeprüft 2026-12-09.
- Besitzer = Spieler, Wartungsvertrag aus, Tanker-Kapazität 0, Frachter 5.000 t im Hafen (Ziel −1, Restzeit 0, Ladung 0),
  Zustand beider Schiffe 100 %. Die Felder bleiben, wie sie sind.
- Danach die Frage „*Name*, sollen Ihre Schiffe in *Stadt* ständig gewartet werden? (Kosten werden abgebucht)“ → Wartungsvertrag.

## Anbau/Abbau und Landreform (eigene Plantage)

Erst Modus wählen (Schaltfläche Landreform oder An/Abbau mit „Auswahlnummer eingeben:“ 1–13 für die Ware), dann ein Feld
anklicken. Ohne Modus: „Sie müssen erst entscheiden ob Sie an/abbauen oder eine Landreform durchführen möchten.“

`A` = Anbauzeit (`V_7aa4`, Standard 546 Tage), `B` = Brachzeit (`V_7aa8`, Standard 182 Tage), `z` = Feldzähler (`V_78ae`).

### Landreform (`0x80c6–0x823e`), kostenlos

Nur bei bepflanztem Feld. Ware = leer, dann:
- Abbaufeld (5, 6): `z = 0`.
- Anbaufeld (1–4): ist `z ≤ 0`, bleibt er; ist `0 < z < A`: `z = −((A − z) · B DIV A)`; ist `z ≥ A`: `z = −1`.

Im Zeitlauf zählt ein leeres Feld mit negativem Zähler weiter herunter. Die Brache ist vorbei, wenn `z ≤ −B` ist. Wer früh
reformiert, hat also kaum Brache, wer die volle Anbauzeit erntet, die volle Brache.

### Anbau/Abbau (`0x823e–0x8648`)

- Nur auf leerem Feld („Sie müssen erst eine Landreform auf diesem Feld durchführen.“), Pflanzen (Ware 1–10) nur auf Feld 1–4,
  Bodenschätze (11–13) nur auf Feld 5–6, sonst passiert nichts.
- **Preis je ha:** Pflanze `TRUNC(Weltpreis(Ware) · 3)`; Bodenschatz `TRUNC(Weltpreis(Eisenerz) · 670)`, für alle drei
  Bodenschätze derselbe Preis. Gesamt = ha · Preis je ha.
  Die Informationsseite rechnet ohne das Abschneiden je ha (Baumwolle 40 ha: 18.952 statt 18.920 DM beim Kauf); geprüft:
  Feld 5 Abbau 25 · 85,3768 · 670 = 1.430.056 ✓, Feld 6 1.716.067 ✓.
- Reicht das Bargeld nicht: Warnung „*Name*, Ihr Barvermögen reicht nicht aus. Differenzbetrag: … Guthaben: …“ mit
  AN/ABBAU / ABBRUCH. **AN/ABBAU bucht trotzdem ab**, das Bargeld wird negativ (`0x84f2`: Kauf, wenn Bargeld reicht oder
  Knopf 1 gewählt; im Original gegengespielt vom Projektinhaber, 2026-12-09).
- Bei AN/ABBAU: Bargeld − Preis, Ware gesetzt. Ist `z ≤ −B` (Brache vorbei) oder `z = 0`, wird `z = 1` (Wachstum beginnt).
  **Eigenheit:** Wird während der Brache gepflanzt (`−B < z < 0`), bleibt der Zähler negativ und ändert sich nie mehr; das Feld
  bringt keinen Ertrag, kostet aber Lohn, bis es reformiert wird. Remake: übernommen, die Oberfläche warnt (DEV-007).
