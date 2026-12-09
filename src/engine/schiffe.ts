/**
 * Plantagen und Schiffe für t vergangene Tage (`0x128a6`). Spec: docs/spec/zeitlauf.md, docs/spec/transport.md.
 */
import { FAHRZEIT } from './data';
import { div, trunc } from './gfa';
import type { Rng } from './rng';
import type { Spiel } from './zustand';

export function plantagenUndSchiffe(spiel: Spiel, t: number, rng: Rng): void {
  for (const sp of spiel.spieler) for (let c = 0; c < sp.letzterBesuch.length; c++) sp.letzterBesuch[c]! += t;

  spiel.plantagen.forEach((pl, k) => {
    if (pl.besitzer < 0) return;
    pl.schiffe.forEach((s, nr) => {
      if (s.ziel === -1) return;
      s.restTage -= t;
      s.fahrtage += t;
      if (s.fahrtage > 20) {
        s.zustand -= 3 + rng.random(2) - rng.random(2);
        s.fahrtage -= 21;
        if (pl.wartungsvertrag) {
          spiel.spieler[pl.besitzer]!.bargeld -= div(2, nr + 1) * (100 - s.zustand) * spiel.tagessatz * 1.1;
          s.zustand = 100;
        }
      }
      // Rückfahrt beendet
      if (s.restTage < 1 && s.ziel < 12 && s.ziel > -1) {
        s.ziel = -1;
        s.restTage = 0;
      }
      // Ankunft im Zielhafen
      if (s.restTage < 1 && s.ziel > 11) {
        const zielstadt = s.ziel - 12;
        s.ladung = div(s.ladung * s.zustand, 100);
        spiel.spieler[pl.besitzer]!.lager[zielstadt]![s.ware]! += s.ladung;
        s.ladung = 0;
        const ueberzahl = 0 - s.restTage;
        s.restTage = ueberzahl;
        const fz = FAHRZEIT[zielstadt]![k + 6]!;
        if (div(fz + 2, 3) + 2 - ueberzahl <= 0) {
          s.restTage = 0;
          s.ziel = -1;
        } else if (ueberzahl > 0) {
          // Eigenheit: bei Überzahl 0 bleibt das Schiff bis zum nächsten Zeitlauf im Zielhafen
          s.restTage = trunc((fz + 2) / 3 + 2 - ueberzahl);
          s.ziel = k;
        }
      }
    });
  });

  for (const pl of spiel.plantagen) {
    for (const f of pl.felder) {
      if (f.zaehler < 0 && f.ware === -1) f.zaehler -= t;
      if (f.ware > -1 && f.zaehler > 0) f.zaehler += t;
    }
  }
}
