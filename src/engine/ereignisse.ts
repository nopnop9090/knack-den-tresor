/**
 * Zufallsereignisse. Spec: docs/spec/ereignisse.md. (Wird im nächsten Schritt ausgebaut.)
 */
import type { Protokoll } from './meldung';
import type { Rng } from './rng';
import type { Spiel } from './zustand';

/** Auslösung je Spieltag: RANDOM(H − (p−1)) = 0 (0x12376). */
export function ereignisFaellig(spiel: Spiel, rng: Rng): boolean {
  return rng.random(spiel.parameter.ereignishaeufigkeit - (spiel.spieler.length - 1)) === 0;
}

export interface EreignisFolge {
  /** Rebellion in Plantage k ist auszutragen */
  rebellion?: { k: number; anstifter: number };
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function zufallsereignis(spiel: Spiel, rng: Rng, out: Protokoll): EreignisFolge {
  return {};
}
