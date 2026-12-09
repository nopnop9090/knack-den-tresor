# Reverse Engineering von TRESOR19.PRG

## Aufbau des Programms

- TOS-Programm, Text 0x29ad0, Daten 0x11d30, BSS 0x4896 Byte, 1680 Relocations.
- Kompiliertes GFA-BASIC 3.0. Benutzercode 0x00000–0x2482e, danach die GFA-Laufzeitbibliothek bis 0x29ad0.
- Register: `a4` = 0x2c82e (Sprungtabelle/Bibliothek, Aufrufe `jsr a4@(off)`), `a5` = 0x43800 (Variablen, `V_xxxx` = a5−xxxx),
  `a3` = Stapel für FOR-Grenzen, `fp` = Laufzeitdaten.
- Datensegment: GFA-`DATA`-Zeilen als nullterminierte Texte (siehe `extracted/tresor19_data.tsv`), danach der
  String-Pool ab 0x393a8 (Texte ohne Trenner, Länge steht im Code: `lea STR,a2; moveq #len,d0; jsr a4@(-20380)`).
- Fließkomma: GFA-48-Bit-Format, Mantisse in d0 (32 Bit) + d1 (16 Bit) mit gesetztem Oberbit, Exponent in d2
  (Bias 1023, negatives Vorzeichen = negierter Exponent). Wert = (Mantisse/2^31) · 2^(Exp−1023),
  z. B. 0x80000000/1023 = 1,0; 0x9C400000/1036 = 10000; 0xCCCCCCCC/1019 = 0,1.
  Korrektur 2026-12-09: eine erste Fassung rechnete mit Mantisse/2^32 und lag um Faktor 2 daneben; aufgefallen am
  Abgleich der Aktienkurse mit dem Monatsbericht (siehe `docs/spec/boerse.md`).
- Zufall: `RANDOM(n)` = `(rnd16 · n) >> 16` (Bibliothek 0x26118).

## Werkzeuge

```
python3 -I tools/extract/tos_reloc.py original/TRESOR/TRESOR19.PRG build/t19
m68k-linux-gnu-objdump -D -b binary -m m68k:68000 build/t19/text.bin > build/t19.dis
python3 -I tools/re/annotate.py build/t19 build/t19.dis > build/t19.ann
```

`annotate.py` enthält die Tabelle der erkannten Laufzeitroutinen. Die erzeugte Disassembly wird nicht ins Repository
eingecheckt (abgeleitet aus dem Original, siehe `docs/LEGAL.md`), sie lässt sich jederzeit neu erzeugen.

## Prozedurkarte (Auszug)

| Adresse | Inhalt (nach referenzierten Texten) |
|---|---|
| 0x00000 | Start, Monitor-/Speicherprüfung, Laufwerksart, Spielstand laden? |
| 0x0150c | Grafiken laden, Titelbild |
| 0x01ece | Spielernamen |
| 0x02242 | Startkapital, Schiffswartung |
| 0x02d94 | Spielstand laden („Ich lese die Daten…“) |
| 0x0432e | Hauptschleife mit allen Ebenen (39 KB), darin Auktion 0x5506–0x6012, Spielstand schreiben ab 0xd3xx |
| 0x0dcc6 | Zentrale (Kapazität, Tanker) |
| 0x0f698 | Neue Auktion erzeugen |
| 0x0fa82 | Buchhaltung nach Kauf eines Originals |
| 0x11622 | Meldungen: Diebstahl beim Transport, Ruf/Ausschluss |
| 0x13898, 0x13f46 | Börsenmeldungen |
| 0x1415a | Monatsbericht, Inflation |
| 0x147ec | Warentermingeschäfte |
| 0x15e66 | Abrechnung Termingeschäft |
| 0x16174, 0x1623c | Währungsreform, Bankenzusammenbruch |
| 0x16492 | Jahresübersicht, Angebot, Jahreslotterie, Tresor-Zahlen |
| 0x17de6 | Spielende, Bestenliste |
| 0x18978 | Zufallsereignisse |
| 0x1a392 | Rebellion (Actionspiel) |
| 0x1bd2c | Plantagen-Information, Frachtrouten |
| 0x1cfa4 | Diebstahl, Kursdiagramme, Statistiken |
| 0x1f2ae | Punktewertung |
| 0x1fba4 | Statistik-Karten, Funktionstasten (Datei löschen usw.) |
| 0x211e0 | Rechner |
