# Rechte-Dokumentation (zur Vorlage bei einer Fachanwältin / einem Fachanwalt für IT-Recht)

Stand: 09.12.2026. Dieses Dokument ist **keine Rechtsberatung**. Es sammelt Fakten, Quellen und offene
Fragen, damit eine rechtliche Prüfung vor der Veröffentlichung schnell möglich ist. Es wird bei jeder
Übernahme oder Neuerstellung von Inhalten fortgeschrieben.

## 1. Ausgangslage

- **Original:** „Knack den Tresor“ V1.9 (1990) von Andreas Langmaack, Hannover. Verbreitet als
  Public-Domain-Software, u. a. auf ST-Computer PD-Diskette 302 (MAXON Computer).
- **Bedingungen des Originals**, wörtlich:
  - aus `INFO_TRE.PRG` `[MAN]`: „Dieses Spiel ist eine Public Domain Software. Jede kommerzielle
    Nutzung des Spieles, sowie Teile des Source-Listings sind verboten.“
  - aus `PD_INFO.302` (Diskettenbeilage des Verlags): „Die Programme dürfen nicht kommerziell
    genutzt werden. Das Löschen oder Verändern dieses Files oder der Urheberschaft der auf der
    Diskette enthaltenen Programme ist untersagt.“
- „Public Domain“ bedeutete in der deutschen Heimcomputerszene um 1990 meist „frei kopierbar, nicht
  kommerziell“, nicht Gemeinfreiheit im Rechtssinn. Das Urheberrecht des Autors besteht fort.
- **Vorhaben:** Nicht-kommerzielles Browser-Remake, veröffentlicht mit Quellcode, wieder als freie Software.

## 2. Bestandsaufnahme der Inhalte

| Inhalt | Herkunft | Verwendung im Remake (geplant) | Offene Frage |
|---|---|---|---|
| Spielidee, Regeln, Zahlenwerte | Langmaack | Nachbau | F1, F2 |
| Bildschirmvorlagen (`*.PIC`), Icons, Karten | Langmaack (Karten nach Diercke-Weltatlas 1987 gezeichnet `[UI]`) | Nur als Referenz und optionaler „Original-Modus“ | F1, F3 |
| Dialog- und Anleitungstexte | Langmaack | Übernahme, sprachlich unverändert | F1 |
| Geschichtsmeldungen 1960–1979 (ca. 250 Zeilen) | Ausgewählt nach Lehmann, „Die unruhigen 60er“, Hueber `[UI]` | Übernahme | F4 |
| Malerbiografien (40) | Nach R. Darmstaedter, „Künstler-Lexikon“, Francke 1961 `[UI]` | **Nicht** übernommen. Das Remake hat 40 eigene Kurzporträts (`src/ui/malertexte.ts`), nur mit allgemein bekannten Fakten (Lebensdaten, Orte, Werktitel), ohne Anlehnung an Wortlaut oder Aufbau der Lexikontexte | F5 |
| Wirtschaftsdaten | Nach Diercke Weltwirtschaftsatlas 1983, Fischer Weltalmanach '85, UN Statistical Yearbook 85/86 `[UI]` | Zahlen als Spielwerte übernommen | – |
| Gemäldeabbildungen | Neu, siehe Abschnitt 3 | Austauschbare Bildpakete | F6, F7 |
| Zahlentabellen `data/*.json` | Per Skript (`tools/extract/make_data_json.py`) aus dem Datensegment des Originals übernommen (Städte, Fahrzeiten, Waren, Preise, Parameter, Malernamen) | Spielwerte des Remakes | F1, F2 |
| Emulator-Werkzeuge | Hatari (GPL), EmuTOS (GPL) | Nur zur Analyse, nicht Teil des Remakes | – |
| Weltkarte im Remake | Eigene Darstellung auf Grundlage von Natural Earth `ne_110m_land` (gemeinfrei, naturalearthdata.com), umgerechnet per `tools/map/make_worldmap.py` nach `src/ui/weltkarte_pfad.ts`. Stadtlagen nach geografischen Koordinaten. Die Karten des Originals werden **nicht** verwendet | Kartengrundlage im Spiel | – |
| Bildpaket `neutral` | Abstrakte Motive je Epoche, vollständig im Code erzeugt (`src/ui/bilder.ts`), kein Bezug auf reale Werke; Fälschungen als Sepia-Variante mit Signatur „A. L.“ | Standard-Bildpaket | – |
| Plantagen-Lageplan, Tresor- und Rebellionsgrafik | Neu gezeichnet (SVG/Canvas im Code), an die Aufteilung der Originalbilder angelehnt, aber ohne Übernahme von Pixeln | Darstellung | F3 |
| Badge „Developed by AI, not by humans“ | notbyhumans.fyi; laut Website frei für private und kommerzielle Nutzung, einzige Bedingung: die Aussage muss zutreffen; Verlinkung auf die Website erbeten | Unveränderte lokale Kopie in `public/badges/` (developed-ink.svg für helle, developed-paper.svg für dunkle Flächen; laut Website erlaubt), in README und Fußzeile mit Link auf https://notbyhumans.fyi. Keine Anfrage an fremde Server beim Spielen | – |
| Disassembly von `TRESOR19.PRG` | Abgeleitet aus dem Original (Rückübersetzung, Programm ohne Quelltext) | Nur zur Analyse. Nicht im Repository (wird per Skript erzeugt); im Repository stehen nur die eigenen Werkzeuge und daraus gewonnene Regelbeschreibungen (`docs/spec/`) | F9 |

## 3. Gemälde: Schutzfristen und Bildpakete

Grundlage der Einschätzung: Schutzdauer 70 Jahre nach Tod des Urhebers, Ablauf zum Jahresende (§ 64, § 69 UrhG).
Fotografische Reproduktionen gemeinfreier Werke der bildenden Kunst sind nach § 68 UrhG (seit 2021)
nicht gesondert geschützt. Ein allgemeines „Fair Use“ wie in den USA gibt es im deutschen Recht nicht;
das Zitatrecht (§ 51 UrhG) ist eng begrenzt.

| Maler | Todesjahr | Werke frei seit | Status |
|---|---|---|---|
| Dürer, Rembrandt, Hals, Rubens, van Dyck, Vermeer, David, Goya, Cornelius, Chardin, Tischbein, Turner, Schwind, Friedrich, Runge, Delacroix, Ingres, Monet, Pissarro, Sisley, Renoir, Manet, Redon, Hodler, Böcklin, Moreau, Van Gogh, Gauguin, Macke (1914), Marc (1916) | vor 1930 | lange | gemeinfrei |
| Barlach | 1938 | 2009 | gemeinfrei |
| Kirchner | 1938 | 2009 | gemeinfrei |
| Kandinsky | 1944 | 2015 | gemeinfrei |
| Munch | 1944 | 2015 | gemeinfrei |
| Kollwitz | 1945 | 2016 | gemeinfrei |
| Ensor | 1949 | 2020 | gemeinfrei |
| Derain | 1954 | 2025 | gemeinfrei |
| **Braque** | 1963 | 2034 | **geschützt** |
| **Heckel** | 1970 | 2041 | **geschützt** |
| **Picasso** | 1973 | 2044 | **geschützt** |

Die Todesjahre sind noch einmal gegen eine Primärquelle zu prüfen (Aufgabe in Phase 3).

**Technische Vorsorge (austauschbare Bildpakete):** Jedes Bild im Spiel ist ein „Slot“ mit fester ID
(z. B. `art.vermeer`). Ein Bildpaket ist ein Ordner `public/packs/<name>/` (umgesetzt in Phase 3) mit `manifest.json`, das je
Slot Datei, Werk, Maler, Quelle (URL), Lizenz und Rechtsgrundlage nennt. Geplante Pakete:

- `neutral`: eigene Illustrationen oder typografische Karten, vollständig selbst erstellt. Immer
  vorhanden, Standard für die Veröffentlichung, falls die Prüfung es verlangt.
- `gemeinfrei` (umgesetzt 2026-12-10): 37 Abbildungen gemeinfreier Werke von Wikimedia Commons, verkleinert,
  ohne Bearbeitung des Bildinhalts. Jede Datei ist auf Commons als „Public domain“ (36) oder CC0 (1) gekennzeichnet;
  Werk, Quelle und Lizenz je Slot stehen im Manifest und in `docs/BILDNACHWEIS.md` und werden in der Galerie unter
  dem Bild angezeigt. Für Braque, Heckel und Picasso fällt es auf `neutral` zurück. Barlach und Kollwitz sind mit
  Druckgrafik vertreten (zweidimensional, also § 68 UrhG). Auswahl auf dem Titelbildschirm, Standard bleibt `neutral`.
- Weitere Pakete können ohne Codeänderung ergänzt oder entfernt werden.

Alternativ möglich: Statt Bilddateien nur Verweise (Link zur Wikipedia-/Commons-Seite des Werks)
anzeigen. Ob das Einbetten fremd gehosteter Bilder zulässig ist, ist Teil von F7.

## 4. Fragen an die rechtliche Prüfung

- **F1** Darf ein nicht-kommerzielles Remake Regeln, Texte und Grafiken des Originals übernehmen, und
  unter welcher Lizenz darf das Ergebnis veröffentlicht werden, wenn das Original kommerzielle Nutzung
  ausschließt? Reicht Namensnennung des Autors, oder ist seine Zustimmung einzuholen? (Empfehlung im
  Projekt: Kontaktversuch zum Autor, Ergebnis hier dokumentieren.)
- **F2** Ist eine Lizenz wie CC0/Unlicense für den eigenen Code vereinbar mit übernommenen Original-Inhalten,
  oder müssen Code (frei) und Original-Inhalte (nicht-kommerziell) getrennt lizenziert werden?
- **F3** Sind die Weltkarten des Originals, die nach dem Diercke-Weltatlas gezeichnet wurden, unbedenklich, oder sollen neue Karten aus freien Geodaten (z. B. Natural Earth, gemeinfrei) entstehen?
- **F4** Sind die kurzen, sachlichen Geschichtsmeldungen schutzfähig (Auswahl/Datenbank nach Lehmann)?
- **F5** Bestätigung, dass die Lexikontexte von 1961 nicht übernommen werden dürfen bzw. sollen.
- **F6** Bestätigung der Einschätzung zu gemeinfreien Gemälden und § 68 UrhG für Reproduktionen; Umgang
  mit Commons-Dateien, die zusätzlich eine CC-Lizenz tragen.
- **F7** Zulässigkeit von Verweisen oder Einbettung (Framing) fremd gehosteter Abbildungen geschützter
  Werke (Braque, Heckel, Picasso) statt eigener Kopien.
- **F8** Umgang mit der Namensprüfung im Original (siehe DEV-001) und den Namen realer Personen in
  Geschichtsmeldungen (unproblematisch als historische Fakten?).

- **F9** Ist die Analyse des Programms per Disassembly zur Rekonstruktion der Spielregeln zulässig
  (§ 69d/§ 69e UrhG greifen nur eingeschränkt; der Autor hat das Programm als PD mit Weitergabe freigegeben)?
  Das Remake enthält keinen übersetzten oder kopierten Programmcode, nur neu geschriebene Regeln.
- **F10** Braucht eine öffentliche, nicht-kommerzielle Spielseite (GitHub Pages oder eigener Webspace) ein Impressum
  bzw. eine Datenschutzerklärung? Das Spiel speichert nur im Browser (localStorage) und lädt nichts von fremden Servern.
  Dürfen Originaldateien (`original/TRESOR/`) und Emulator-Screenshots in einem öffentlichen Repository liegen?

## 5. Protokoll

| Datum | Eintrag |
|---|---|
| 2026-12-09 | Dokument angelegt. Originaldateien aus dem Archiv des Projektinhabers in `original/TRESOR` übernommen (unverändert, privates Repository). |
| 2026-12-09 | Regeln von Auktion, Börse und Tresor per Disassembly rekonstruiert (`docs/spec/`). Disassembly selbst nicht eingecheckt (F9). |
| 2026-12-09 | Zahlentabellen per Skript nach `data/*.json` übernommen (Inventar ergänzt). Weitere Regeln (Transport, Bank, Galerie, Rebellion) rekonstruiert und teils im Emulator geprüft. |
| 2026-12-09 | Phase 2 begonnen: eigene Engine in TypeScript (`src/engine/`), neu geschrieben nach den Spezifikationen, kein Code des Originals übernommen. Zahlentabellen kommen aus `data/*.json`. Der Zufallsgenerator mulberry32 ist gemeinfrei (DEV-005). |
| 2026-12-09 | Phase 3 begonnen: neue Oberfläche (`src/ui/`), ohne Framework, ohne Grafiken des Originals. Weltkarte aus Natural Earth (gemeinfrei), Bildpaket `neutral` im Code erzeugt. Texte der Dialoge aus dem Original übernommen (F1). |
