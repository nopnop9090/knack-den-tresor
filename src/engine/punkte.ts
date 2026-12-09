/**
 * Punktewertung. Spec: docs/spec/punkte.md (0x1798a).
 */
import { anzahlVollstaendigeEpochen, epocheVollstaendig, FAELSCHUNG } from './tresor';
import { KEIN_ORT, type Spiel } from './zustand';

export interface Punkte {
  kategorien: number[];
  summe: number;
}

export function punkte(spiel: Spiel, spieler: number): Punkte {
  const sp = spiel.spieler[spieler]!;
  const k = new Array<number>(7).fill(0);
  k[0] = 20 * anzahlVollstaendigeEpochen(sp);
  k[1] = epocheVollstaendig(sp, 0) ? 40 : 0;
  for (let b = 0; b < FAELSCHUNG; b++) {
    const ort = sp.bilder[b]!.stadt;
    if (ort === KEIN_ORT) continue;
    if (ort === spiel.ausstellungsstadt) k[2]! += 2;
    else k[3]! += 1;
  }
  for (let b = FAELSCHUNG; b < 2 * FAELSCHUNG; b++) if (sp.bilder[b]!.stadt !== KEIN_ORT) k[4]! -= 1;
  k[5] = Math.trunc(sp.aktien.reduce((a, n) => a + n, 0) / 50000);
  spiel.plantagen.forEach((pl) => {
    if (pl.besitzer !== spieler) return;
    k[6]! += 4;
    for (const f of pl.felder) if (f.ware > -1 && f.zaehler > 0 && f.zaehler < spiel.parameter.anbauzeit) k[6]! += 1;
  });
  return { kategorien: k, summe: k.reduce((a, b) => a + b, 0) };
}

/** Punktbester (bei Gleichstand der erste). */
export function punktbester(spiel: Spiel): number {
  let best = 0;
  let max = -Infinity;
  spiel.spieler.forEach((_, i) => {
    const s = punkte(spiel, i).summe;
    if (s > max) {
      max = s;
      best = i;
    }
  });
  return best;
}
