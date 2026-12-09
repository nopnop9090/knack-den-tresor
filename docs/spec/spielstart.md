# Spezifikation: Spielstart und Startkapital

Stand: 2026-12-09. Quelle: `TRESOR19.PRG`, Startkapital `0x2242–0x2cf8` (Schleife je Spieler `0x2332–0x26de`),
globale Startwerte `0x0b9a–0x0dea` (siehe `wirtschaft.md`), Tresor `0x0dfa` (siehe `tresor.md`). Alle Angaben `[RE:adr]`.
Geprüft gegen Referenzspiel 1 (`docs/original/screens/BEOBACHTUNGEN.md`, Start).

## Global

- Datum Freitag, 1. Jan. 1960; alle Spieler in London (Stadt 1), Ausstellungsstadt London.
- Preisniveau f und abgeleitete Werte: `wirtschaft.md`. Startliste der Auktionen und Termingeschäfte: `data/kunst.json`,
  `termingeschaefte.md`.
- Je Spieler 8 Tresorziffern `RANDOM(10)` (`tresor.md`).

## Startkapital je Spieler (in Spielerreihenfolge)

1. **Plantage:** `k = RANDOM(12)`, neu würfeln, solange sie schon vergeben ist oder k ∈ {0, 2, 5, 7}
   (Kalkutta, Jakarta, Rio, Bogota sind als Startplantage ausgeschlossen). Besitzer = Spieler, Frachter 5.000 t.
2. **Bargeld** = `|RND + 0,2 + RND − RND| · 50.000 + 10.000` (also etwa 10.000 bis 70.000 DM).
3. **Aktien** je Gesellschaft s = 0…4: `TRUNC(1000 · |RND + RND − RND|)` Stück.
   Dollar zusätzlich: Stückzahl · 10 · `RANDOM(10)`, und mit 1/7 (`RANDOM(7) = 0`) noch + 15.000 Stück.
4. **Bilder:**
   - Mit 1/14 (`RANDOM(14) = 0`): eine **ganze Epoche** e = 1 + `RANDOM(7)` (nie Langmaack), alle 5 Bilder in London,
     Wert je Bild `TRUNC(80000 · (RND + 0,1 + RND))`; die Tresorziffer dieser Epoche ist bekannt.
   - Sonst dreimal (i = 0, 1, 2) mit je 1/3 (`RANDOM(3) = 0`) ein einzelnes Bild Nr. `12 · i + 5 + RANDOM(11)` in London,
     Wert wie oben. (Bild 4 = Munch und die Langmaack-Epoche kommen so nie vor; die Bereiche sind 5–15, 17–27, 29–39.)
5. Anzeige „Startkapital der einzelnen Spieler“: Vermögen, Aktien, Bilder mit Wert oder „keine“, „Plantage: Eine in *Stadt*“.

Referenzspiel 1: ANNA 11.015,39 DM, Plantage Atlanta (k = 10); CLAUDE 27.383,19 DM, Plantage Colombo (k = 1). Beide Werte
liegen im Bereich der Formel; Dollar 84.250 und 17.300 passen zu `Stück · 10 · RANDOM(10)` (+15.000).

## Danach

Je Spieler die Frage nach dem Wartungsvertrag (`V_7716`, `transport.md`), dann Geschichtsmeldungen und Uhrzeit
(`bildschirme.md`).

## Remake: Enhanced Mode

Zusätzliche Option beim Spielstart (nicht im Original): „Enhanced Mode“, Standard an. Schaltet Komfortfunktionen der
Oberfläche ein, die vom Original abweichen (DEV-012, DEV-013). Die Spielregeln bleiben unverändert. Gespeichert im
Spielstand als `enhanced`; ältere Stände und importierte `*.TRE`-Stände gelten als „an“.
