/**
 * Auktionen. Spec: docs/spec/auktion.md.
 */
import { ANZAHL_HAUPTSTAEDTE } from './data';
import { naechsterTag } from './kalender';
import type { Rng } from './rng';
import type { Spiel } from './zustand';

/** Die erste Auktion ist vorbei oder verfallen: Liste rückt auf, neue 4. Auktion (`0xf698`). */
export function auktionslisteAufruecken(spiel: Spiel, rng: Rng): void {
  const letzte = spiel.auktionen[spiel.auktionen.length - 1]!;
  spiel.auktionen.shift();
  let datum = letzte.datum;
  const tage = rng.random(16) + 1;
  for (let i = 0; i < tage; i++) datum = naechsterTag(datum);
  const stadt = rng.random(ANZAHL_HAUPTSTAEDTE);
  const n = spiel.spieler.length;
  let bild: number;
  for (;;) {
    bild = rng.random(40);
    if (bild < 5 && rng.random(2) === 0) continue;
    const besitzer = spiel.spieler.filter((sp) => sp.bilder[bild]!.stadt >= 0).length;
    if (Math.trunc(besitzer / n) >= 1 && rng.random(50) !== 0) continue;
    break;
  }
  const startpreis = spiel.grundpreis[bild]! + 100 * rng.random(15) + 1000 * rng.random(18) - 1000 * rng.random(10);
  spiel.auktionen.push({ bild, stadt, datum, startpreis });
}
