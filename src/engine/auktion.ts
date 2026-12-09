/**
 * Auktionen. Spec: docs/spec/auktion.md.
 */
import { ANZAHL_HAUPTSTAEDTE } from './data';
import { naechsterTag } from './kalender';
import type { Rng } from './rng';
import { bildErhalten, epocheVon } from './tresor';
import { KEIN_ORT, type Spiel } from './zustand';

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

// ---- Ablauf einer Auktion (auktion.md, 0x5506–0x6012) ----

export const LANGMAACK = -1;
export const HOECHSTPREIS = 100_000_000;
/** Countdown-Takte, nach jedem Gebot von vorn (`V_7b10`). Echtzeit ist Sache der Oberfläche. */
export const COUNTDOWN_TAKTE = 60;

export interface Auktionsstand {
  bild: number;
  stadt: number;
  preis: number;
  /** Spielerindex oder LANGMAACK */
  hoechstbieter: number;
  bieter: number[];
}

/** Heute findet in der Stadt des Spielers am Zug eine Auktion statt? */
export function auktionHeute(spiel: Spiel): boolean {
  const a = spiel.auktionen[0]!;
  const sp = spiel.spieler[spiel.amZug]!;
  const d = spiel.datum;
  return a.stadt === sp.stadt && a.datum.tag === d.tag && a.datum.monat === d.monat && a.datum.jahr === d.jahr;
}

/** Wer bieten kann: Spieler in der Auktionsstadt, nicht abgereist, nicht ausgeschlossen. */
export function bieterliste(spiel: Spiel): number[] {
  const a = spiel.auktionen[0]!;
  return spiel.spieler.flatMap((sp, i) => (sp.stadt === a.stadt && sp.restTage === 0 && !sp.ausgeschlossen[a.stadt] ? [i] : []));
}

export function auktionStarten(spiel: Spiel): Auktionsstand {
  if (!auktionHeute(spiel)) throw new Error('Zur Zeit findet keine Auktion statt.');
  const a = spiel.auktionen[0]!;
  return { bild: a.bild, stadt: a.stadt, preis: a.startpreis, hoechstbieter: LANGMAACK, bieter: bieterliste(spiel) };
}

/** Gebot eines Spielers (0x59ec–0x5bb6). Gibt den neuen Preis zurück. */
export function bieten(spiel: Spiel, stand: Auktionsstand, spieler: number, rng: Rng): number {
  if (!stand.bieter.includes(spieler)) throw new Error('Spieler kann nicht bieten');
  const J = spiel.datum.jahr;
  let plus: number;
  if (stand.bieter.length === 1) {
    plus = Math.trunc(10000 * (J - 1959) * (rng.rnd() + 0.1)) + stand.preis * Math.trunc(Math.abs(spiel.inflationSumme));
  } else {
    plus = Math.trunc(10000 * (J - 1959) * (rng.rnd() + 0.2)) + 1000 * rng.random(11) - 1000 * rng.random(10);
  }
  stand.preis = Math.min(stand.preis + plus, HOECHSTPREIS);
  stand.hoechstbieter = spieler;
  return stand.preis;
}

export type Zuschlag =
  | { art: 'langmaack' }
  | { art: 'faelschung-entlarvt'; spieler: number }
  | { art: 'gekauft'; spieler: number; platz: number; preis: number; zifferAufgedeckt: boolean };

/** Countdown abgelaufen: Zuschlag (0x5cc4–0x5f06), danach rückt die Liste auf. */
export function zuschlag(spiel: Spiel, stand: Auktionsstand, rng: Rng): Zuschlag {
  let ergebnis: Zuschlag;
  if (stand.hoechstbieter === LANGMAACK) {
    ergebnis = { art: 'langmaack' };
  } else if (rng.random(20) === 0) {
    ergebnis = { art: 'faelschung-entlarvt', spieler: stand.hoechstbieter };
  } else {
    spiel.grundpreis[stand.bild] = stand.preis;
    const platz = stand.bild + 40 * rng.random(2);
    const sp = spiel.spieler[stand.hoechstbieter]!;
    if (sp.bilder[platz]!.stadt !== KEIN_ORT) {
      ergebnis = { art: 'faelschung-entlarvt', spieler: stand.hoechstbieter };
    } else {
      sp.letztesAngebot = platz;
      sp.bargeld -= stand.preis;
      const vorher = sp.tresorBekannt[epocheVon(platz)];
      bildErhalten(sp, platz, stand.stadt, stand.preis);
      const zifferAufgedeckt = !vorher && sp.tresorBekannt[epocheVon(platz)] === true;
      ergebnis = { art: 'gekauft', spieler: stand.hoechstbieter, platz, preis: stand.preis, zifferAufgedeckt };
    }
  }
  auktionslisteAufruecken(spiel, rng);
  return ergebnis;
}
