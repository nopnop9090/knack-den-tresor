# Spezifikation: Warentermingeschäfte

Stand: 2026-12-09. Quelle: `TRESOR19.PRG`, neues Geschäft `0x147ec–0x14c30`, Angebotsdialog `0x14c30–0x15e66`,
Abrechnung `0x15e66`. Auslöser im Tagesablauf `0x12310–0x12370`.

## Liste

Es gibt immer 5 angekündigte Geschäfte (Deckblatt „Termingeschäfte“). Je Eintrag: Preis je t (`V_78e4`), Tag, Monat, Jahr
(`V_78b4`), Ware (`V_78c0`), Auktionsstadt (`V_78c6`); je Spieler die zugesagte Menge (`V_7860(spieler, 0..4)`).
Startliste `[DATA:670–694]` (`data/termingeschaefte.json`): 5./10./15./20./25. März 1960, Preis 0.

## Abrechnung am Liefertag (erster Eintrag)

Für jeden Spieler mit zugesagter Menge `m > 0`:
- liegt im Lager der Lieferstadt genug von der Ware: **Erlös = m · Preis** aufs Bargeld, Lager − m („Erlös für *Name*: …“);
- sonst **Gebühr = m · Preis · 0,2** („*Name*, Sie konnten nicht liefern, Gebühr: …“).

Danach wird ein neues Geschäft erzeugt (zunächst in Platz 0) und nach dem Angebotsdialog einsortiert.

## Einsortieren (`0x158c6–0x15e62`)

Das neue Geschäft wird vor das erste der übrigen vier geschoben, das in einem späteren Jahr, im selben Jahr in einem
späteren Monat oder im selben Monat an einem späteren Tag liegt (drei geschachtelte Suchläufe über Jahr, Monat, Tag);
die Zusagen `V_7860` wandern über `V_7776` mit. Die Liste ist dadurch immer aufsteigend nach Datum sortiert, Platz 0 ist
stets das nächste Geschäft. Engine: `terminEinsortieren()` in `src/engine/termin.ts`.

## Neues Geschäft

```
Ware   g = RANDOM(13)
Tag    = 1 + RANDOM(27)
Monat  = aktueller Monat + 1 + RANDOM(M)          (M = Spielparameter „Zeitraum der Termingeschäfte“, Standard 11 [DATA:17], 6–11 [RSC])
Stadt  c = RANDOM(6)
neu ziehen, wenn  Exportindex(c, g) = 0
             oder Exportindex < 5  und RANDOM(3) ≠ 0
             oder Exportindex < 10 und RANDOM(4) = 0
             oder (Bedingung „Stadt > 10“ und RANDOM(2) = 0 – kann nie zutreffen, im Original wirkungslos)
             oder ein Eintrag mit gleichem Datum existiert schon
Preis je t = TRUNC(Weltmarktpreis(g) · 2,4), wenn die Lieferung höchstens 4 Monate entfernt ist (RANDOM(M) < 4), sonst · 1,2
Bedarf     = 30000 + 8000·(J−1960) + 1000·RANDOM(5) + 100·RANDOM(10) + 10·RANDOM(50) − 100·RANDOM(10) − 10·RANDOM(50)
             bei Bodenschätzen (g ≥ 10) · 4
```

Exportindex `V_78d8(Stadt, Ware)` `[DATA:2316–2393]`.

## Angebot (Dialog)

„Warentermingeschäft: Datum … *Preis* DM pro t nach *Stadt*. Es werden dringend *Bedarf* t benötigt.“ Schaltflächen
„Anbieten“, „Info 1: Auf Lager“ (Telegramm mit Lagerbeständen, Telegrammgebühr), „Info 2: Schätzungen“
(„Durch An/Abbau mögliche Gesamtmenge: ca. …“, Telegrammgebühr, nutzt die Ertragsformel aus `wirtschaft.md`).
Mehrere Spieler können anbieten, bis der Bedarf gedeckt ist („Es werden noch … t benötigt.“ / „Die gewünschte Menge kann
geliefert werden. Danke!“). Telegrammgebühren und Schätzungsfehler `[TODO-RE: 0x1530e, 0x15748]`.
