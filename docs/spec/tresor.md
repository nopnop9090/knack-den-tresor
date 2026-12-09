# Spezifikation: Der Tresor (Zahlenschloss)

Stand: 2026-12-09. Quelle: `TRESOR19.PRG`, Start `0x0dfa`, Auktion `0x5e32`, Galerie-Verkauf `0x6bb8`,
Epochen-Buchhaltung `0xfa82`, Jahresübersicht `0x16fe8–0x175fe`, Ereignis „Bild gestohlen“ `0x1934c`.

Erinnerung des Projektinhabers („mit mehreren Versuchen, die man sich erspielt hat, eine Nummer wählen“) stimmt. Genau:

## Daten

- Jeder Spieler hat einen eigenen Tresor mit **8 Ziffern** `V_77dc(spieler, 0..7)`, je `RANDOM(10)` beim Spielstart.
- **Ziffer e gehört zur Epoche e** (8 Epochen × 5 Maler = 40 Bilder, Bild `i` gehört zur Epoche `i DIV 5`).
- Anzeige „Ihre bekannten Zahlen des Tresors lauten: “ mit `_` für unbekannte Ziffern (`V_7956`).
- Grundregel: **Eine Ziffer ist bekannt, solange die Epoche vollständig ist**, d. h. der Spieler alle 5 Originale
  dieser Epoche besitzt (Fälschungen zählen nicht). `0xfa82` zählt dazu je Spieler Originale (`V_7adc`),
  vollständige Epochen (`V_7b8c`) und setzt das Bitfeld `V_776a(e)`.

## Ziffer aufdecken

- **Kauf auf einer Auktion:** wird die Epoche des gekauften Originals dadurch vollständig, ist ihre Ziffer sofort bekannt (`0x5e32`).
- **Jahresübersicht** (am Jahresende, je Spieler, `0x16fe8`):
  1. Alle Ziffern vollständiger Epochen werden aufgedeckt (auch nach Geschenken der Jahreslotterie usw.).
  2. Ist noch eine Ziffer unbekannt, wird **die erste unbekannte Position** gesucht (Reihenfolge 1, 2, …, 7, zuletzt 0).
  3. Der Spieler hat **(Anzahl vollständiger Epochen + 1) Versuche**: „Sie haben *n* Möglichkeiten eine weitere Nummer zu ermitteln.“
     Er wählt eine Ziffer 0–9 (Zahlenrad, `0x21af0`).
  4. **Richtig:** „DIE NUMMER STIMMT“. Die Ziffer wird aufgedeckt, und **alle fehlenden Originale dieser Epoche gehen in den
     Besitz des Spielers über**, sie stehen sofort in der aktuellen Ausstellungsstadt (`V_7cb4`), Wert je Bild
     `TRUNC(80000 · |RND + RND + 0,1|)`. Damit ist die Epoche vollständig. Weitere Versuche entfallen.
  5. **Falsch:** „DIE NUMMER STIMMT NICHT“, ein Versuch weniger.

## Ziffer verlieren

Verliert der Spieler ein Original einer vollständigen Epoche (Verkauf in der Galerie `0x6bb8`, Diebstahl `0x1934c`),
wird die Ziffer wieder `_` **und neu ausgewürfelt** (`RANDOM(10)`). Gemerkte Ziffern nützen danach nichts mehr.

## Bedeutung fürs Spiel

Die Versuche sind ein Aufholmechanismus: Wer schon Epochen vollständig hat, bekommt mehr Versuche, eine weitere Epoche
geschenkt zu bekommen. Mit 1 Versuch ist die Chance 10 %, mit 8 Versuchen 80 % (ohne Wiederholung geraten).
Das Spielziel (40 Originale in der Ausstellungsstadt) entspricht damit „alle 8 Ziffern bekannt“ – daher der Titel.

## Für das Remake

- Regeln 1:1. Die Ziffernwahl als Zahlenschloss-Dialog (Bildvorlage: Drehknöpfe aus `[PIC:STRING1]`, neu gezeichnet).
- Remake-Hinweis im Tresor-Dialog, welche Epoche zur Ziffer gehört (das Original zeigt das nicht; Komfort, DEV-Eintrag nötig falls umgesetzt).
- Offen: Bedeutung von „Ich schenke Ihnen ein Bild von …“ / „Ich übernehme den Transport …“ (Belohnung für den besten Spieler, `0x176a0`).
