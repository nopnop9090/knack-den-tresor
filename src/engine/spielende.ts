/**
 * Spielende und Gewinner (0x17de6). Spec: docs/spec/jahreswechsel.md.
 */
import { ENDJAHR } from './kalender';
import { alleInAusstellung } from './jahreswechsel';
import { punkte } from './punkte';
import type { Rng } from './rng';
import type { Spiel } from './zustand';

export interface Spielergebnis {
  sieger: number;
  /** Punktsumme je Spieler; bei vorzeitigem Sieg nur für den Sieger gewertet (sonst 0, wie im Original) */
  wertung: number[];
  vorzeitig: boolean;
}

/** Zufallswahl unter Gleichstand: TRUNC(RND·p) bis ein Kandidat getroffen ist. */
function auslosen(kandidaten: number[], n: number, rng: Rng): number {
  if (kandidaten.length === 1) return kandidaten[0]!;
  for (;;) {
    const i = Math.trunc(rng.rnd() * n);
    if (kandidaten.includes(i)) return i;
  }
}

export function spielergebnis(spiel: Spiel, rng: Rng): Spielergebnis {
  const n = spiel.spieler.length;
  const wertung = new Array<number>(n).fill(0);
  if (spiel.datum.jahr < ENDJAHR) {
    const kandidaten = [...Array(n).keys()].filter((i) => alleInAusstellung(spiel, i));
    const sieger = auslosen(kandidaten, n, rng);
    wertung[sieger] = punkte(spiel, sieger).summe;
    return { sieger, wertung, vorzeitig: true };
  }
  for (let i = 0; i < n; i++) wertung[i] = punkte(spiel, i).summe;
  // Original: Maximum über alle 4 Plätze, leere Plätze zählen 0
  const max = Math.max(0, ...wertung);
  const kandidaten = [...Array(n).keys()].filter((i) => wertung[i] === max);
  // [Eigenheit] alle Summen negativ: kein Kandidat; Original nimmt dann Spieler 0 (lokale Variable 0)
  const sieger = kandidaten.length ? auslosen(kandidaten, n, rng) : 0;
  return { sieger, wertung, vorzeitig: false };
}
