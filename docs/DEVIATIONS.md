# Abweichungen vom Original

Jede bewusste Abweichung des Remakes vom Original wird hier festgehalten.

| ID | Bereich | Original (mit Quelle) | Remake | Grund | Status |
|---|---|---|---|---|---|
| DEV-001 | Spielstart | Bestimmter Spielername löst Drohung aus, das Programm zu löschen `[UI]` | Name wird abgelehnt, nichts wird gelöscht | Keine destruktiven Aktionen im Browser | geplant |
| DEV-002 | System | Diskettenwechsel, Laufwerksart, F3–F5 Dateiverwaltung `[UI]` `[MAN]` | Entfällt, Speichern im Browser (localStorage), Export/Import als JSON-Datei, Import von Original-Spielständen `*.TRE`; Bestenliste im Browser statt `ALL_STAR.DAT` (`src/ui/speicher.ts`) | Keine Disketten im Browser | umgesetzt |
| DEV-003 | Darstellung | Monochrome 640×400-Rasterbilder `[PIC:*]` | Neue Oberfläche, Gemälde als echte Abbildungen | Wunsch nach zeitgemäßer Darstellung | geplant |
| DEV-004 | Texte | Malerbiografien aus Darmstaedter, Künstler-Lexikon 1961 `[UI]` | Neu geschriebene Porträts | Urheberrecht | Entscheidung offen |
| DEV-005 | Zufall | GFA-BASIC `RND`/`RANDOM(n)`, Generator des Interpreters | Eigener Generator mit Startwert (mulberry32, `src/engine/rng.ts`), gleiche Verteilungen | Algorithmus des GFA-Generators unbekannt und unerheblich; Startwert macht Spiele und Tests reproduzierbar | umgesetzt |
| DEV-006 | Geschichtsmeldungen | Datumsschlüssel mit Monat 1–12 wird mit Monat 0–11 verglichen; Meldungen einen Monat zu spät, Dezember nie; „Nein“ am Jahresende schaltet nicht aus (`zeitlauf.md`) | Meldungen am echten Datum; „Nein“ schaltet aus | Offensichtlicher Fehler, Texte sind historische Daten | umgesetzt |
| DEV-007 | Plantage | Anbau während der Brache ist erlaubt, das Feld wächst dann nie (`plantage.md`) | Regel unverändert, die Oberfläche warnt vor dem Kauf (`src/ui/ebenen/plantage.ts`). Beim Plantagenkauf ohne ausreichendes Bargeld zusätzlich ein Warnhinweis; der Kauf bleibt wie im Original möglich (Bargeld wird negativ, `plantage.md`) | Falle ohne Hinweis im Original | umgesetzt |
| DEV-008 | Termingeschäfte | Angebotsdialog mit „Info 1: Auf Lager“ und „Info 2: Schätzungen“ gegen Telegrammgebühr (`termingeschaefte.md`, `[TODO-RE: 0x1530e, 0x15748]`) | Lagerauskunft vorerst kostenlos, „Info 2“ fehlt noch | Gebühren und Schätzformel noch nicht entschlüsselt | vorläufig |
| DEV-009 | Rebellion | Actionspiel mit eigener Ballistik und Zielwahl der Rebellen (`rebellion.md`, Offene Punkte) | Neu gestaltetes Minispiel (Canvas): Flugbahn, Streuung, Kanonenaufstellung und Zielwahl der Rebellen eigene Gestaltung; Zugfolge, Treffer und Abrechnung nach dem Original. Zusätzlich „Automatisch austragen“ | Ballistik nicht entschlüsselt; automatische Auflösung für schnelles Spiel und Tests | vorläufig |
| DEV-010 | Deckblatt | In Hauptstädten zeigt das Deckblatt Auktion, Galerie, Sammlung `[SCR:deckblatt/01]`; der Weg zu Hauptstadt-Markt und -Lager (Verkauf · 0,6, Weitertransport) ist nicht dokumentiert | Zusätzliche Kachel „Markt und Lager“ in Hauptstädten | Zugang im Original noch nicht gefunden `[TODO-RE]` | vorläufig |
| DEV-011 | Oberfläche | Uhrzeit-Einblendung (Frage beim Start), Taschenrechner über Help (`bildschirme.md`) | Entfallen vorerst | Browser und Betriebssystem bieten beides | vorläufig |
