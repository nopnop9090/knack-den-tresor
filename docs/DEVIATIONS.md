# Abweichungen vom Original

Jede bewusste Abweichung des Remakes vom Original wird hier festgehalten.

| ID | Bereich | Original (mit Quelle) | Remake | Grund | Status |
|---|---|---|---|---|---|
| DEV-001 | Spielstart | Bestimmter Spielername löst Drohung aus, das Programm zu löschen `[UI]` | Name wird abgelehnt, nichts wird gelöscht | Keine destruktiven Aktionen im Browser | geplant |
| DEV-002 | System | Diskettenwechsel, Laufwerksart, F3–F5 Dateiverwaltung `[UI]` `[MAN]` | Entfällt, Speichern im Browser | Keine Disketten im Browser | geplant |
| DEV-003 | Darstellung | Monochrome 640×400-Rasterbilder `[PIC:*]` | Neue Oberfläche, Gemälde als echte Abbildungen | Wunsch nach zeitgemäßer Darstellung | geplant |
| DEV-004 | Texte | Malerbiografien aus Darmstaedter, Künstler-Lexikon 1961 `[UI]` | Neu geschriebene Porträts | Urheberrecht | Entscheidung offen |
| DEV-005 | Zufall | GFA-BASIC `RND`/`RANDOM(n)`, Generator des Interpreters | Eigener Generator mit Startwert (mulberry32, `src/engine/rng.ts`), gleiche Verteilungen | Algorithmus des GFA-Generators unbekannt und unerheblich; Startwert macht Spiele und Tests reproduzierbar | umgesetzt |
| DEV-006 | Geschichtsmeldungen | Datumsschlüssel mit Monat 1–12 wird mit Monat 0–11 verglichen; Meldungen einen Monat zu spät, Dezember nie; „Nein“ am Jahresende schaltet nicht aus (`zeitlauf.md`) | Meldungen am echten Datum; „Nein“ schaltet aus | Offensichtlicher Fehler, Texte sind historische Daten | umgesetzt |
| DEV-007 | Plantage | Anbau während der Brache ist erlaubt, das Feld wächst dann nie (`plantage.md`) | Regel unverändert, die Oberfläche warnt vor dem Kauf | Falle ohne Hinweis im Original | geplant |
