# Das Original: „Knack den Tresor“ (Atari ST)

Dieses Dokument fasst zusammen, was über das Original bekannt ist. Jede Aussage trägt eine
Quellenmarke, damit spätere Schritte und Abweichungen nachvollziehbar bleiben.

## Quellenmarken

| Marke | Bedeutung |
|---|---|
| `[MAN]` | Spielanleitung aus `INFO_TRE.PRG` (V1.8), extrahiert nach [`extracted/manual_info_tre.txt`](extracted/manual_info_tre.txt) |
| `[RSC]` | Parameter-Editor `RSC_TRE.PRG`, extrahiert nach [`extracted/rsc_tre_params.txt`](extracted/rsc_tre_params.txt) |
| `[DATA:n]` | Eintrag `n` im Datensegment von `TRESOR19.PRG`, siehe [`extracted/tresor19_data.tsv`](extracted/tresor19_data.tsv) |
| `[UI]` | String-Pool (Dialog- und Meldungstexte) von `TRESOR19.PRG`, siehe [`extracted/tresor19_ui.txt`](extracted/tresor19_ui.txt) |
| `[PIC:NAME]` | Bildschirmvorlage `original/TRESOR/BILDER/NAME.PIC` (640×400 monochrom, roh, 32000 Byte; PNG daneben) |
| `[RE:adr]` | Aus der Disassembly von `TRESOR19.PRG` rekonstruiert, Adresse im Textsegment, siehe [`re/README.md`](re/README.md) und `docs/spec/` |
| `[WEB:x]` | Webquelle, siehe Abschnitt „Webquellen“ |
| `[TODO-RE]` | Noch nicht verifiziert, muss per Emulator/Disassembly bestätigt werden |

Screenshots aus dem laufenden Original liegen unter [`screens/`](screens/) (Marke `[SCR:pfad]`).

Die Extraktion ist reproduzierbar: `python3 -I tools/extract/extract_strings.py original/TRESOR docs/original/extracted`.

## Steckbrief

- **Titel:** Knack den Tresor, „Ein Public Domain Strategiespiel“ `[MAN]`, „Kunst-Handelsspiel (s/w)“ (`PD_INFO.302`)
- **Autor:** Andreas Langmaack, Hannover. Dank an Michael Stiller für Testspiele `[UI]`
- **Version im Archiv:** `TRESOR19.PRG` = V1.9, „in GFA-Basic (3.0)“ `[UI]`; Anleitung beschreibt V1.5–1.8 `[MAN]`
- **Vertrieb:** ST-Computer PD-Diskette 302 (MAXON), außerdem Atari Journal 033 (V1.5), AM 097, XEST 347, CCE 0115 `[WEB:aut]`
- **Lizenz:** Public Domain, keine kommerzielle Nutzung, Source-Listing war gegen 30 DM erhältlich `[MAN]`
- **Technik:** Kompiliertes GFA-BASIC 3.0, nur ST-Hoch (640×400 monochrom), 400 KB RAM `[UI]`
- **Spieler:** 1–4 an einem Rechner (Hot-Seat) `[UI]` („Anzahl der Spieler (max. 4)“)
- **Zeitraum:** 2. Jan. 1960 bis 1980 `[MAN]` `[UI]`

## Dateien

| Datei | Inhalt |
|---|---|
| `TRESOR19.PRG` | Das Spiel (245 KB). Datensegment enthält alle Tabellen, Lexikontexte, Geschichtsmeldungen und Dialogtexte |
| `INFO_TRE.PRG` | Anleitung zum Durchblättern, optional Druck |
| `RSC_TRE.PRG` | Editor für 8 Spielparameter, schreibt `TRESOR.RSC` |
| `BILDER/*.PIC` | 12 Vollbilder (Bildschirm-„Ebenen“ und Sprite-Sammlungen) |
| `BILDER/ALL_STAR.DAT` | Bestenliste als CSV: Name, Punkte, Mitspieler, Jahr |
| `PD_INFO.302`, `DESKTOP.INF` | Beigaben der PD-Diskette |

## Spielziel `[MAN]`

40 Original-Bilder ersteigern und in der Ausstellungsstadt zeigen. Die Ausstellungsstadt bestimmt der
Computer, sie kann wechseln. Bilder werden in der Ebene GALERIE per „Transport“ dorthin geschickt.
Gewonnen hat, wer das zuerst schafft, sonst endet das Spiel 1980 und es zählen Punkte.

**Punktewertung** `[DATA:169–182]`: Vollständige Klassen 160, Klasse Langmaack vollständig 40,
Bilder in Ausstellungsstadt 80, Sonstige Original-Bilder 40, Fälschungen 0, Aktienbesitz 60,
Plantagenbesitz 120. Die UI nennt „Punkte von 460“ und „Optimum“ `[UI]`. Die Gewichte ergeben 500, aber „Bilder in Ausstellungsstadt“ und „Sonstige Original-Bilder“ schließen sich aus, daher 460. Regeln: [`docs/spec/punkte.md`](../spec/punkte.md) `[RE:0x1798a]`.

## Spielwelt

**Auktions- und Ausstellungsstädte (6):** New York, London, Paris, Mexiko, Sydney, Tokio `[MAN]` `[DATA:259–264]`

**Plantagenstädte (12):** Kalkutta, Colombo, Jakarta, Lagos, Akkra, Rio, Salvador, Bogota, Guatemala,
Richmond, Atlanta, Houston `[DATA:265–276]` `[PIC:UEBERBLI]`. Von Richmond, Atlanta, Houston geht Transport nur nach New York `[MAN]`.

**Waren (13):** Baumwolle, Kaffee, Kakao, Tabak, Tee, Zuckerrohr, Reis, Bananen, Erdnüsse, Kautschuk
(Felder 1–4, Anbau) sowie Erdöl, Eisenerz, Stahlveredler (Felder 5+6, Abbau) `[DATA:448–460]` `[PIC:PLANTAGE]`.
Fahrzeiten zwischen allen Städten `[DATA:277–447]` (früher hier irrtümlich als Ertragstabelle bezeichnet, siehe `docs/spec/transport.md`) und Preis-/Index-Tabellen `[DATA:461–640]` `[TODO-RE]`.
Quellen des Autors: Diercke Weltwirtschaftsatlas 1983, Fischer Weltalmanach '85, UN Statistical Yearbook 85/86 `[UI]`.

**Aktien (5):** Dollar, Hanse, Vermeer, Kaiser, Krone `[DATA:214–218]` `[PIC:BANK]`. Max. 600.000 Aktien, max. Kredit 2.000.000 DM `[MAN]`.

**Kunst (40 Bilder, 8 Klassen à 5)** `[DATA:219–258]` `[DATA:641–648]`:

| Klasse | Maler |
|---|---|
| Langmaack *(Sonderklasse, Zuordnung `[TODO-RE]`)* | Barlach, Dürer, Ingres, Kollwitz, Munch |
| Barock | Rembrandt, Hals, Rubens, van Dyck, Vermeer |
| Klassizismus | David, Goya, Cornelius, Chardin, Tischbein |
| Romantik | Turner, Schwind, Friedrich, Runge, Delacroix |
| Impressionismus | Monet, Pissarro, Sisley, Renoir, Manet |
| Symbolismus | Redon, Hodler, Böcklin, Ensor, Moreau |
| Expressionismus | Heckel, Derain, Marc, Macke, Kirchner |
| Moderne | Van Gogh, Gauguin, Kandinsky, Picasso, Braque |

Zu jedem Maler gibt es einen Lexikontext `[DATA:1215–2050]`, laut Literaturliste aus R. Darmstaedter,
*Künstler-Lexikon*, Francke 1961 `[UI]`. „Andreas Langmaack, angeblich Zeichner, 1957 Hamburg“ tritt im Spiel als
Fälscher und Mitbieter auf („Langmaack ersteigert einen …“, „Das Bild wird als Fälschung entlarvt!“) `[UI]` `[PIC:STRING2]`.

**Geschichtsmeldungen:** ca. 250 datierte Ereignisse 1960–1979, optional „telegraphiert“ `[DATA:695–1201]` `[UI]`,
Quelle: Lehmann, *Die unruhigen 60er*, Hueber `[UI]`.

## Bildschirme („Ebenen“)

| Ebene | Vorlage | Funktion |
|---|---|---|
| Deckblatt | `[PIC:DECKBLAT]` + Kacheln aus `[PIC:STRING2]` | Hauptbildschirm: Notizblock (Name, Ort, Datum, Auktionen, Termingeschäfte), Kacheln Reisen, Tresor abspeichern, Übersicht, Bank, Auktion, Galerie, Sammlung, Plantage, Transport, Markt und Lager |
| Reisen | `[PIC:REISEN]` | Weltkarte mit 18 Städten, Reisedauer und -kosten, Buttons Termine und Plantagenbesitzer |
| Auktion | Sprites `[PIC:STRING1]` | Bieten im Hot-Seat, Halbkreis-Countdown, Langmaack als Bieter |
| Galerie | – | Bilder verkaufen, Transport zur Ausstellung, Info je Epoche |
| Sammlung | – | Liste: Nr., Epoche, Maler, Original, Stadt, Preis; letzter Kauf mit Pfeil |
| Plantage | `[PIC:PLANTAGE]` | 6 Felder (40/60/50/49 ha, Arbeiter 400–3000), An/Abbau, Landreform, Information, Sabotage |
| Rebellen | `[PIC:REBELLEN]` | Actionspiel: Plantage mit 20 Kanonen verteidigen, Tempo NORMAL/ZEITLUPE |
| Transport | `[PIC:TRANSPOR]` | Frachtpreise, Lagerbestände, Termingeschäfte, Ziele, Schiffszustand |
| Zentrale | `[PIC:ZENTRALE]` | Flotte: Kapazität erhöhen/verringern, Zustand, Frachtroute (Tanker 20–80 kt, Frachter 5–45 kt) |
| Markt | `[PIC:MARKT]` | Inlandspreise der 13 Waren, Ware auswählen/verkaufen, Feldübersicht |
| Bank | `[PIC:BANK]` | 5 Tresore = Aktien, Kurse, Kredit aufnehmen/tilgen, Überweisung, Wechsel |
| Übersicht | `[PIC:UEBERBLI]` | Plantagen aller Städte, Ertrags-/Reformzeit, Lager, Statistiken 1+2 |
| Tresor | `[PIC:STRING1]` | Namensgeber. Jeder Spieler hat 8 Ziffern, eine je Epoche; bekannt, solange die Epoche vollständig ist. Am Jahresende (Anzahl vollständiger Epochen + 1) Versuche, die nächste Ziffer zu raten; richtig geraten schenkt die fehlenden Bilder der Epoche. Details: [`docs/spec/tresor.md`](../spec/tresor.md) `[RE:0x16fe8]` |
| Rechner/Zahlenbox | `[PIC:STRING1]` | Taschenrechner (Help-Taste) und Zifferneingabe mit K, Cl, MAX |
| Drucker | `[PIC:STRING2]` | „Mega-Print 24 Faden“ Hardcopy-Animation |

## Abläufe und Regeln (Stand der Recherche)

- **Start:** Spielerzahl, Namen, zufälliges Startkapital (Bargeld, Aktien, evtl. Bilder, eine Plantage) `[MAN]` `[UI]`. Frage nach Schiffswartung (+10 % Kosten, dafür immer 100 %) `[MAN]`.
- **Zeit:** Reisen kosten Tage und Geld; Wochentage, Monatslängen `[DATA:183–213]`. „Der letzte Zug des heutigen Tages wartet“ `[UI]`.
- **Auktionen:** Termine je Stadt, z. B. 5. Jan. 1960 New York, Vermeer, 80.000 `[DATA:653–667]`. Auktionshaus kann Spieler wegen schlechten Rufs ausschließen und Bilder zurückfordern `[UI]`.
- **Fälschungen:** Original und Fälschung in derselben Stadt nur zusammen verkäuflich; nur Originale werden transportiert `[MAN]`.
- **Plantagen:** Kaufen, Felder bestellen. In der Regel 1 Jahr Anbau, dann 6 Jahre Brache; Abbau ohne Brache `[MAN]`. Ernte = Inland + Export, nur Export wird verschifft `[MAN]`.
- **Transport:** LKW Plantage→Lager 5 Tage, Lager→Hafen 1 Tag, Schiff laut Fahrplan; Frachter kommt mit der Plantage, Tanker muss gekauft werden `[MAN]` `[UI]`. Regeln und Preise: [`docs/spec/transport.md`](../spec/transport.md) `[RE:0x97ec]`.
- **Termingeschäfte:** Telegramme „Es werden dringend … t benötigt“, Anbieten, Gebühr bei Nichtlieferung `[UI]`; Zeitraum 6–11 Monate `[RSC]`.
- **Bank:** Kurse, Kredit, Überweisung an Mitspieler; Abrechnung am Jahresende `[MAN]`. Börsenmeldungen (Aussetzung von Kauf/Verkauf) `[UI]`.
- **Ereignisse (17):** Aktien steigen/fallen, Geld entwendet, Bild/Aktien geschenkt, Preise steigen/fallen, Lottogewinn, Bild gestohlen, Reise verzögert, Lagerhausbrand, Naturkatastrophe, Plantagen vernichtet, LKW-Reparatur, Tanker gesunken, Schiffe beschädigt, Ladung verloren `[DATA:152–168]`. Dazu Währungsreform, Bankenzusammenbruch, Jahreslotterie, Monatsbericht mit Inflation `[UI]`.
- **Rebellion/Sabotage:** Zufällig oder selbst angezettelt (einmal pro Jahr, kostet Ruf). Trifft ein Geschoss ein Erdölfeld, explodiert die Plantage `[MAN]` `[UI]`. Bestätigt und ergänzt (Ausschluss aus Auktionsstädten, Rückforderung von Bildern): [`docs/spec/rebellion.md`](../spec/rebellion.md) `[RE:0x1a392]`.
- **Ende:** Gewinner, Bestenliste `ALL_STAR.DAT` `[MAN]` `[UI]`.

### Einstellbare Parameter `[RSC]`

| Parameter | Min | Max |
|---|---|---|
| Ebenenwechsel in der Ebene Deckblatt | 4 | 9 |
| An/Abbauzeit (Tage) | 364 | 1274 |
| Brachzeit (Tage) | 92 | 317 |
| Lagerkapazität Plantagenstädte, Anbau | 10.000 | 85.000 |
| Lagerkapazität Plantagenstädte, Abbau | 50.000 | 250.000 |
| Ereignishäufigkeit | 6 | 16 |
| Zeitraum Termingeschäfte (Monate) | 6 | 11 |
| Sabotagen bis Ausschluss einer Auktionsstadt | 2 | 7 |
| Mengenindex Erntemenge | 0,8 | 1,3 |

## Besonderheiten, die nicht 1:1 übernommen werden sollten

- Namensprüfung, die bei Eingabe eines bestimmten Namens droht, das Programm zu löschen `[UI]`. Im Remake: Name wird einfach abgelehnt.
- Diskettenwechsel, Laufwerksart, Datei löschen/umbenennen (F3–F5), Hardcopy auf Nadeldrucker (F8). Im Remake als Nostalgie-Animation oder entfallen.
- Lexikontexte von 1961: vermutlich noch urheberrechtlich geschützt, daher für eine veröffentlichte Version neu schreiben (siehe Plan).

## Webquellen

- `[WEB:aut]` AtariUpToDate, „Knack den Tresor“: https://atariuptodate.de/en/4569/knack-den-tresor (Autor, V1.9, GFA-Basic, ST-High, Fundstellen)

Online gibt es außer diesem Eintrag praktisch nichts zum Spiel. Die Archivdateien selbst sind die Hauptquelle.
