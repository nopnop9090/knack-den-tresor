/**
 * Ruf und Ausschluss bei der Abreise. Spec: docs/spec/rebellion.md („Ruf und Ausschluss“, 0x119b6–0x11c24).
 */
import { ANZAHL_HAUPTSTAEDTE, STAEDTE } from './data';
import { hinweis, type Protokoll } from './meldung';
import type { Rng } from './rng';
import { bildVerlieren } from './tresor';
import type { Spiel } from './zustand';

export function rufPruefen(spiel: Spiel, rng: Rng, out: Protokoll): void {
  spiel.spieler.forEach((sp, i) => {
    if (sp.sabotage < spiel.parameter.sabotageVorAusschluss) return;
    const c = rng.random(ANZAHL_HAUPTSTAEDTE);
    if (!sp.ausgeschlossen[c]) {
      sp.ausgeschlossen[c] = true;
      hinweis(out, `Aufgrund Ihres schlechten Rufes entschließt sich\ndas Auktionshaus in ${STAEDTE[c]}\nSie von den noch ausstehenden Auktionen auszuschließen!`, i);
    } else {
      sp.bilder.forEach((b, platz) => {
        if (b.stadt === c) bildVerlieren(sp, platz, rng);
      });
      hinweis(out, `Aufgrund Ihres sehr schlechten Rufes entschließt sich\ndas Auktionshaus in ${STAEDTE[c]}\nalle hier ersteigerten Orginal-Bilder zurückzufordern!`, i);
    }
    sp.sabotage = 0;
  });
}
