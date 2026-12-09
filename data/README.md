# Spieldaten

Aus dem Datensegment des Originals abgeleitet, erzeugt mit
`python3 -I tools/extract/make_data_json.py .` aus `docs/original/extracted/tresor19_data.tsv`.
Nicht von Hand bearbeiten, sondern das Skript ändern und neu erzeugen.

Jede Datei nennt im Feld `_quelle` die Zeilen der TSV (`[DATA:a–b]`) und, wo bekannt, die Codestelle (`[RE:adr]`), die
die Tabelle einliest. Bedeutung und Verwendung stehen in `docs/spec/`.

| Datei | Inhalt |
|---|---|
| `staedte.json` | 18 Städte, Fahrzeiten in Tagen |
| `waren.json` | 13 Waren, Basis-Weltpreise, Ertragsindex, Exportanteil, Exportindex |
| `boerse.json` | Aktien, Basiskurse, Inflations- und Preisniveau-Tabelle |
| `parameter.json` | Spielparameter mit Standard und Bereich |
| `felder.json` | 6 Plantagenfelder |
| `kunst.json` | 8 Epochen, 40 Maler, Startauktionen |
| `punkte.json` | Kategorien der Punktewertung mit Optimum |
| `ereignisse.json` | Namen der Zufallsereignisse für die Statistik |
| `kalender.json` | Wochentage, Monatsnamen und -längen |
| `termingeschaefte.json` | Startliste der Warentermingeschäfte |
| `geschichte.json` | Geschichtsmeldungen 1960–1979 |
| `rebellion.json` | Stellungen der Rebellenkanonen, Trefferflächen von Feldern und Gebäuden |

Rechtliche Einordnung: `docs/LEGAL.md` (Inventar, Fragen F1/F2).
