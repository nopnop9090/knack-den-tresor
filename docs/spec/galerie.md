# Spezifikation: Galerie (Verkauf, Gemäldetransport, Diebstahl, Detektiv)

Stand: 2026-12-09. Quelle: `TRESOR19.PRG`, Galerie im Hauptprogramm `0x68b4–0x6de4`, Diebstahlmeldung `0x1d0ca`,
Detektiv bei der nächsten Abreise `0x116c0–0x119b6`. Alle Angaben `[RE:adr]`. Bildschirm: `bildschirme.md`.

Jedes Gemälde k (0–39, Epoche = k DIV 5) hat je Spieler einen Ort `V_7974(Spieler, k)` und einen Wert `V_789c(Spieler, k)`;
die Plätze 40–79 sind die zugehörigen Fälschungen (`auktion.md`). Grundpreis `V_78f0(k)` (`wirtschaft.md`).

## Verkaufen

- „Nummer der Gemäldes:“ (1–5 innerhalb der angezeigten Epoche).
- Liegen Original **und** Fälschung desselben Bildes in dieser Stadt: Warnung „ACHTUNG!!! Sie verkaufen Ihr *Maler* …“
  (OK / NICHT OK); bei OK werden beide verkauft. Das deckt die Regel der Anleitung „nur zusammen verkäuflich“ `[MAN]`.
- **Erlös je Bild = Wert · 0,9**. Ort und Wert werden gelöscht.
- War die Epoche vollständig, wird ihre Tresorziffer wieder unbekannt und neu gewürfelt (`tresor.md`).

## Transport zur Ausstellung

Nur wenn die aktuelle Stadt nicht die Ausstellungsstadt `V_7cb4` ist. Alle Bilder der angezeigten Epoche, die in dieser
Stadt liegen, werden sofort in die Ausstellungsstadt gebracht. Je Bild:

- mit 9/10 (`RANDOM(10) ≠ 0`): Ort = Ausstellungsstadt;
- mit 1/10: **gestohlen** (höchstens ein Diebstahl je Transportauftrag): Ort und Wert gelöscht, Tresorziffer wie beim Verkauf.
  Meldung „Leider ist der *Maler* während des Transportes nach *Stadt* gestohlen worden.“ mit zwei Schaltflächen:
  - „Das ist schade“: Verlust hinnehmen.
  - „Detektivkosten: …“: Detektiv beauftragen (Merker `V_7734`, Bild `V_7890`).

## Detektiv

Bei der nächsten Abreise irgendeines Spielers (`0x11622`) für jeden Spieler mit Auftrag:

- Kosten = Grundpreis des Bildes `V_78f0(k)`, werden in jedem Fall abgebucht.
- Mit 3/4 (`RANDOM(4) ≠ 0`): „Das beim Transport gestohlene Gemälde *Maler* konnte wiederbeschafft werden. gez. Sherlock“.
  Das Bild kommt in die Ausstellungsstadt, Wert = Grundpreis. Ist die Epoche dadurch vollständig, wird die Ziffer bekannt.
- Mit 1/4: „… konnte NICHT wiederbeschafft werden. gez. Watson“.
- Danach ist der Auftrag erledigt.

## Für das Remake

- Schreibfehler im Original („gestohlende“, „Nummer der Gemäldes“, „Orginal“) werden im Remake korrigiert (DEV-Eintrag
  „Rechtschreibung“ geplant), die Namen Sherlock/Watson bleiben als Anspielung.
