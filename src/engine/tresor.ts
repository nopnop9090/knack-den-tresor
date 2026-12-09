/**
 * Bilderbesitz und Tresorziffern. Spec: docs/spec/tresor.md.
 * Bild i (0–39) gehört zur Epoche i DIV 5; Plätze 40–79 sind Fälschungen.
 */
import type { Rng } from './rng';
import { KEIN_ORT, type Spiel, type Spieler } from './zustand';

export const FAELSCHUNG = 40;

export function epocheVon(bild: number): number {
  return Math.trunc((bild % FAELSCHUNG) / 5);
}

/** Alle 5 Originale der Epoche im Besitz (Fälschungen zählen nicht). */
export function epocheVollstaendig(sp: Spieler, e: number): boolean {
  for (let b = 5 * e; b < 5 * e + 5; b++) if (sp.bilder[b]!.stadt === KEIN_ORT) return false;
  return true;
}

export function anzahlOriginale(sp: Spieler): number {
  return sp.bilder.slice(0, FAELSCHUNG).filter((b) => b.stadt !== KEIN_ORT).length;
}

export function anzahlVollstaendigeEpochen(sp: Spieler): number {
  let n = 0;
  for (let e = 0; e < 8; e++) if (epocheVollstaendig(sp, e)) n++;
  return n;
}

/** Bild (Platz 0–79) erhalten. Wird eine Epoche dadurch vollständig, ist ihre Ziffer bekannt. */
export function bildErhalten(sp: Spieler, platz: number, stadt: number, wert: number): void {
  sp.bilder[platz] = { stadt, wert };
  if (platz < FAELSCHUNG && epocheVollstaendig(sp, epocheVon(platz))) sp.tresorBekannt[epocheVon(platz)] = true;
}

/** Bild verlieren (Verkauf, Diebstahl, Einzug). War die Epoche vollständig, wird die Ziffer verdeckt und neu gewürfelt. */
export function bildVerlieren(sp: Spieler, platz: number, rng: Rng): void {
  const e = epocheVon(platz);
  const warVoll = platz < FAELSCHUNG && epocheVollstaendig(sp, e);
  sp.bilder[platz] = { stadt: KEIN_ORT, wert: 0 };
  if (warVoll) {
    sp.tresorBekannt[e] = false;
    sp.tresor[e] = rng.random(10);
  }
}

/** Ziffern aller vollständigen Epochen aufdecken (Jahresübersicht, 0x16fe8). */
export function vollstaendigeAufdecken(sp: Spieler): void {
  for (let e = 0; e < 8; e++) if (epocheVollstaendig(sp, e)) sp.tresorBekannt[e] = true;
}

/** Anzeige „Ihre bekannten Zahlen des Tresors lauten:“ */
export function tresorAnzeige(sp: Spieler): string {
  return sp.tresor.map((z, e) => (sp.tresorBekannt[e] ? String(z) : '_')).join(' ');
}

export function spielerImBesitz(spiel: Spiel, bild: number): number[] {
  return spiel.spieler.flatMap((sp, i) => (sp.bilder[bild]!.stadt !== KEIN_ORT ? [i] : []));
}
