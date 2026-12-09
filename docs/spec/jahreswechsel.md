# Spezifikation: Jahreswechsel und Spielende

Stand: 2026-12-09. Quelle: `TRESOR19.PRG`, Tagesablauf `0x11d80–0x11eac` (Monats-/Jahreswechsel), Jahresübersicht
`0x16492–0x17986`, Spielende `0x17de6`. Reihenfolge wie im Original.

## Monatswechsel (im Tagesablauf)

Am letzten Tag eines Monats: Monat +1. Im Dezember zusätzlich Jahr +1; ist 1980 erreicht → **Spielende**.
Sonst Jahresübersicht (unten). Danach (jeden Monat): mögliche Währungsreform (`0x16174`) und Bankenzusammenbruch
(`0x1623c`) bei aufsummierter Inflation > 4,5 bzw. < −1 (`bank.md`), Kreditzinsen 10 % (`bank.md`), Kurse und Inflation (`boerse.md`), Fernschreiber-Monatsbericht.

## Jahresübersicht (jedes Jahresende)

1. **Übersicht** je Spieler: „*Name* besitzt *n* Orginal-Bilder und *m* vollständige Epochen“.
2. **Siegprüfung:** Steht bei einem Spieler jedes der 40 Originale in der aktuellen Ausstellungsstadt → **Spielende** (`0x1662e`).
3. **Angebot** (je Spieler mit mindestens einer vollständigen Epoche und weniger als 39 Originalen):
   „*Name*, *Epoche* vollständig ersteigert. Ich mache Ihnen folgendes Angebot: Möchten Sie ein *Maler* zum Preis von *Grundpreis* DM kaufen?“
   - *Epoche* = erste vollständige Epoche (nur für den Text). *Maler* = erstes noch fehlendes Original ab Bild 5
     (die Klasse Langmaack wird nie angeboten). Preis = aktueller Grundpreis `V_78f0`.
   - Bei JA: Bargeld − Preis, Bild ist garantiert ein **Original** und steht sofort in der Ausstellungsstadt. Tresorziffern werden aktualisiert.
4. **Jahreslotterie:** zufälliger Spieler `RANDOM(p)` und zufälliges Bild `RANDOM(40)`, neu gezogen, bis der Spieler dieses Bild
   nicht besitzt. Stadt = `RANDOM(6)`. „Ich verlose einen *Maler* für die Galerie in *Stadt*“. Animation mit 8–12 Runden über die
   Spielernamen, sie hält immer beim vorher gezogenen Gewinner. Bild (Original) geht an ihn, Wert = Grundpreis.
5. **Tresor:** Ziffern aufdecken und Rateversuche (`tresor.md`).
6. Plantagen-Information (`0x1bd2c`).
7. **Belohnung für den Punktbesten** (nur bei mehreren Spielern; Punkte nach `punkte.md`):
   - hat er weniger als 40 Originale: „*Name*, Sie sind der Beste. Ich möchte Sie dafür belohnen. Ich schenke Ihnen ein Bild von *Maler*“
     (erstes fehlendes Original ab Bild 5, in der Ausstellungsstadt, Wert = Grundpreis);
   - hat er alle 40: „Ich übernehme den Transport Ihrer Bilder nach *Ausstellungsstadt*“. Alle Bilder stehen dann dort → Sieg.
8. Frage „Möchten Sie die Geschichtsmeldungen telegraphiert bekommen?“
9. **Jahreszahlungen:** Restschuld des Bankkredits `V_78a2` wird vom Bargeld abgezogen, Überweisungen unter Spielern werden mit 110 % zurückgezahlt (`V_787e(Sender, Empfänger)`), siehe `bank.md`.

## Spielende (`0x17de6`)

„+++ Wichtige Meldung +++ Das Spiel ist zu Ende. Es wird gleich bekannt gegeben, wer der Gewinner des Spieles ist und ob eine Aufnahme
in die Bestenliste erfolgen kann.“ Danach Punktewertung und Bestenliste (`BILDER/ALL_STAR.DAT`), Frage „Möchten Sie die Bestenliste löschen?“

**Gewinnerermittlung (`0x17de6–0x180ac`):**
- Vorzeitiges Ende (Jahr < 1980): Kandidaten sind alle Spieler, deren 40 Originale in der Ausstellungsstadt stehen. Nur der
  Sieger wird gewertet (`0x1798a`), die anderen haben 0 Punkte.
- 1980: alle Spieler werden gewertet; Sieger ist die höchste Summe. Das Maximum läuft über alle 4 Plätze, leere Plätze
  zählen 0 (Eigenheit: sind alle Summen negativ, gibt es keinen Kandidaten und Spieler 1 gilt als Sieger).
- Gleichstand: `TRUNC(RND · Spielerzahl)` wird so lange gezogen, bis ein Kandidat getroffen ist.
- Umsetzung `src/engine/spielende.ts`.

## Für das Remake

- Reihenfolge und Texte übernehmen. Die Lotterie-Animation darf neu gestaltet werden, das Ergebnis steht wie im Original vorher fest.
- Die Bestenliste wird im Browser gespeichert (lokaler Speicher) statt als Datei (DEV-002).
