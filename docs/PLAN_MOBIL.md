# Plan: Oberfläche für Tablet und Smartphone

Stand: 2026-12-09. Bestandsaufnahme mit Playwright (iPhone 13 390×844, iPad Mini 768×1024 hoch und 1024×768 quer),
alle Bildschirme ohne Laufzeitfehler.

## Befund

| Bildschirm | Handy (390 px) | Tablet |
|---|---|---|
| Reisen | Karte nur ca. 230 px breit, Städte ca. 3 mm groß, Beschriftungen überlappen; praktisch nicht treffbar | brauchbar, Städte knapp |
| Übersicht | Seite 711 px breit (Plantagentabelle mit 6 Feldspalten, Spielstand), waagerecht scrollen | passt |
| Bank | 527 px breit (5 Aktienkarten nebeneinander) | passt |
| Sammlung | 515 px breit (Tabelle mit 7 Spalten) | passt, sehr lang |
| Deckblatt | 14 px zu breit (Notizblock), sonst gut | passt |
| Kopfzeile | Name, Datum, Bargeld brechen unruhig um, „Ausgang“ rutscht in eine eigene Zeile | passt |
| Statistik 2 | Karte klein, USA-Balken überlappen | brauchbar |
| Dialoge | passen, Datumsfeld und Zahlenfeld bedienbar | passen |
| Auktion, Plantage, Transport, Rebellion | noch genauer zu prüfen (Auktion mit Tastenbedienung 1–4, Rebellion mit Canvas) | |

## Ziele

- Ab 360 px Breite ohne waagerechtes Scrollen spielbar, alle Ziele mindestens 44×44 px (Apple/Google-Richtwert).
- Tablet hoch und quer gleichwertig zum Desktop.
- Keine Regeländerung. Was nur die Darstellung betrifft, ist keine DEV-Abweichung; neue Bedienwege (z. B. Städteliste)
  werden als DEV-Eintrag dokumentiert.

## Schritte

1. **Grundlage:** Kopfzeile kompakt (Titel + Ausgang oben, Name/Datum/Bargeld als eine Zeile darunter, kleinere Schrift),
   Breakpoints 600 px und 900 px, `touch-action`, keine Hover-Abhängigkeit (Route und Fahrzeit erscheinen bei Antippen).
2. **Reisen (Kern):**
   - Karte auf dem Handy formatfüllend mit Zoom und Verschieben (Pinch/Ziehen, Knöpfe +/−), Start-Ausschnitt um den
     aktuellen Ort.
   - Größere unsichtbare Trefferflächen um jeden Punkt (Radius ca. 22 px), Beschriftungen bei kleiner Breite kürzer bzw.
     erst ab Zoomstufe.
   - Zusätzlich eine Städteliste unter der Karte (Stadt, Fahrzeit, Kosten, gesperrt/eigene Plantage) als zweiter
     Bedienweg, auf dem Handy der schnellere. Antippen = Ziel wählen, zweites Antippen bzw. Knopf „Abreisen“ bestätigt.
3. **Tabellen:** Übersicht-Plantagen als Karten je Stadt (6 Felder als kleine Kacheln), Spielstand mit Spieler als
   Zeilen, Sammlung als Liste mit aufklappbaren Details, Bank-Aktien als 2er-Raster bzw. waagerecht wischbare Leiste.
4. **Spielbildschirme:** Plantage (Feldplan skaliert, Infotabelle darunter), Transport/Zentrale, Markt, Galerie,
   Auktion (große Bietknöpfe je Spieler statt Tasten 1–4, Countdown gut sichtbar), Rebellion (Canvas auf Bildschirmbreite,
   Zielen per Antippen/Ziehen).
5. **Statistik 2:** Karte mit demselben Zoom wie Reisen, sortierte Liste auf dem Handy über der Karte.
6. **Feinschliff:** sichere Ränder (Notch, `viewport-fit=cover`), Bildschirmtastatur verdeckt keine Eingabefelder,
   Hoch/Quer-Wechsel ohne Neuladen, optional Installation als PWA (Startbildschirm-Symbol, Vollbild).
7. **Prüfung:** Playwright-Läufe in den drei Gerätegrößen mit Messung „keine waagerechte Überbreite“ und Mindestgröße der
   Trefferflächen; Bot-Durchlauf auf Handygröße; Screenshots für die Abnahme.

## Reihenfolge und Aufwand

Schritte 1–2 zuerst (größter Nutzen: Reisen ist der häufigste Bildschirm), dann 3, dann 4–5, zuletzt 6–7.
Grob: 1–2 eine Sitzung, 3–5 eine bis zwei Sitzungen, 6–7 eine halbe.

## Stand 2026-12-09 (umgesetzt)

Schritte 1–6 umgesetzt: Kopfzeile, Grundlayout ohne Überbreite ab 360 px (geprüft für alle Bildschirme in 390 px, 768 px, 1024 px), Karte mit Zoom/Verschieben und Trefferflächen (`src/ui/zoom.ts`, auch in Statistik 2), Städteliste (DEV-015), Plantagenkarten in der Übersicht, Aktien im 3er-Raster, Sammlung ohne Bild-/Originalspalte, Auktion und Plantage einspaltig, Rebellion mit Zielen per Antippen/Ziehen, PWA mit Service Worker (offline geprüft). Abweichungen: DEV-015, DEV-016.

## Fragen an den Projektinhaber (beantwortet: beides ja)

- Städteliste auf dem Handy als zusätzlicher Bedienweg in Ordnung (DEV-Eintrag), oder nur Karte mit Zoom?
- PWA (Installation auf dem Startbildschirm, offline spielbar) gewünscht?
