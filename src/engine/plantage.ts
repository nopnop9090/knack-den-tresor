/**
 * Plantage: Lohn und Ertrag beim Besuch, Ernte ins Lager, Kaufpreis freier Plantagen.
 * Spec: docs/spec/wirtschaft.md (Ertrag, Lohn), docs/spec/transport.md (Lager), docs/spec/zeitlauf.md (Kaufpreis).
 */
import { ANZAHL_WAREN, BASIS_WELTPREIS, ERSTE_ABBAUWARE, ERTRAGSINDEX, EXPORTANTEIL, FELDER } from './data';
import { div, trunc } from './gfa';
import type { Rng } from './rng';
import type { Spiel } from './zustand';

export const PLANTAGENSTADT_OFFSET = 6;

/** Arbeiter je ha: 10 bei Pflanzen, 100 bei Bodenschätzen (`0x13092`: (Ware DIV 10) · 90 + 10). */
export function arbeiterJeHa(ware: number): number {
  return div(ware, 10) * 90 + 10;
}

/** Lohn für die Tage seit dem letzten Besuch (`0x12fd8`), wird vom Bargeld abgezogen. */
export function lohn(spiel: Spiel, spieler: number, k: number): number {
  const sp = spiel.spieler[spieler]!;
  let summe = 0;
  spiel.plantagen[k]!.felder.forEach((f, i) => {
    if (f.ware > -1) summe += FELDER[i]!.ha * arbeiterJeHa(f.ware);
  });
  const betrag = spiel.teuerung * summe * sp.letzterBesuch[k + PLANTAGENSTADT_OFFSET]!;
  sp.bargeld -= betrag;
  return betrag;
}

/** Ertragssatz je Feld (`0x13144`). */
export function ertragssatz(spiel: Spiel, k: number, feld: number): number {
  const f = spiel.plantagen[k]!.felder[feld]!;
  if (f.ware < 0) return 0;
  const index = ERTRAGSINDEX[f.ware]![k]!;
  let satz = (index * (250 / spiel.preisniveau)) / (BASIS_WELTPREIS[f.ware]! * 10);
  if (f.zaehler < 0) satz = 0;
  if (f.zaehler > spiel.parameter.anbauzeit) satz *= div(spiel.parameter.anbauzeit, f.zaehler) ** 3;
  if (index > 80 && k < 10) satz *= 0.8;
  return satz;
}

/** Ertrag eines Feldes für `tage` Tage. */
export function feldertrag(spiel: Spiel, k: number, feld: number, tage: number): number {
  const f = spiel.plantagen[k]!.felder[feld]!;
  if (f.ware < 0) return 0;
  const satz = ertragssatz(spiel, k, feld);
  const ha = FELDER[feld]!.ha;
  const m = spiel.parameter.mengenindex;
  return f.ware < ERSTE_ABBAUWARE ? trunc(tage * 0.045 * satz * ha * m) : trunc(tage * 0.042 * satz * ha * 8 * m);
}

/** Ernte ins Lager buchen, mit Export-/Inlandsteil und Lagergrenze (`0x1352c–0x13882`). */
export function ernteBuchen(spiel: Spiel, spieler: number, k: number, feld: number, menge: number): void {
  const pl = spiel.plantagen[k]!;
  const w = pl.felder[feld]!.ware;
  const lager = spiel.spieler[spieler]!.lager[k + PLANTAGENSTADT_OFFSET]!;
  const anteil = EXPORTANTEIL[w]![k]!;
  const exp = div(menge * anteil, 100);
  pl.exportTeil[w]! += exp;
  pl.inlandTeil[w]! += menge - exp;
  lager[w]! += menge;
  const grenze = feld < 4 ? spiel.parameter.lagerAnbau : spiel.parameter.lagerAbbau;
  if (lager[w]! > grenze) {
    lager[w] = grenze;
    pl.exportTeil[w] = div(grenze * anteil, 100);
    pl.inlandTeil[w] = grenze - pl.exportTeil[w]!;
  }
}

export interface Ernte {
  feld: number;
  ware: number;
  menge: number;
}

/** Ankunft in der eigenen Plantagenstadt: Lohn, dann Ertrag (nur wenn mehr als 4 Tage vergangen sind). */
export function besuchAbrechnen(spiel: Spiel, spieler: number, k: number): { lohn: number; ernte: Ernte[] } {
  const betrag = lohn(spiel, spieler, k);
  const tage = spiel.spieler[spieler]!.letzterBesuch[k + PLANTAGENSTADT_OFFSET]!;
  const ernte: Ernte[] = [];
  if (tage > 4) {
    spiel.plantagen[k]!.felder.forEach((f, i) => {
      if (f.ware < 0) return;
      const menge = feldertrag(spiel, k, i, tage);
      ernteBuchen(spiel, spieler, k, i, menge);
      ernte.push({ feld: i, ware: f.ware, menge });
    });
  }
  return { lohn: betrag, ernte };
}

/** Kaufpreis einer freien Plantage bei Ankunft (`0x12502–0x125b4`). */
export function plantagenpreis(spiel: Spiel, k: number, rng: Rng): number {
  let summe = 0;
  for (let w = 0; w < ANZAHL_WAREN; w++) summe += ERTRAGSINDEX[w]![k]!;
  return summe * 1000 * (spiel.datum.jahr - 1959) + 10000 * rng.random(10) + 1000 * rng.random(20) - 10000 * rng.random(5);
}

/** Verkaufspreis je t: Plantagenstadt Weltpreis · 0,3, Hauptstadt · 0,6 (wirtschaft.md, transport.md). */
export function verkaufspreis(spiel: Spiel, ware: number, inHauptstadt: boolean): number {
  return spiel.weltpreis[ware]! * (inHauptstadt ? 0.6 : 0.3);
}

/** Verkauf im Markt der aktuellen Stadt (`0xa954–0xab16`). */
export function verkaufen(spiel: Spiel, spieler: number, ware: number, menge: number): number {
  const sp = spiel.spieler[spieler]!;
  const lager = sp.lager[sp.stadt]!;
  if (menge <= 0 || menge > lager[ware]!) throw new Error('Verkaufsmenge ungültig');
  lager[ware]! -= menge;
  if (!sp.inHauptstadt) {
    const pl = spiel.plantagen[sp.stadt - PLANTAGENSTADT_OFFSET]!;
    pl.inlandTeil[ware]! -= menge;
    if (pl.inlandTeil[ware]! < 0) {
      pl.exportTeil[ware]! += pl.inlandTeil[ware]!;
      pl.inlandTeil[ware] = 0;
    }
  }
  const erloes = menge * verkaufspreis(spiel, ware, sp.inHauptstadt);
  sp.bargeld += erloes;
  return erloes;
}

/** Kauf der freien Plantage in der aktuellen Stadt zum bei der Ankunft gewürfelten Preis (plantage.md). */
export function plantageKaufen(spiel: Spiel, spieler: number, wartungsvertrag = false): void {
  const sp = spiel.spieler[spieler]!;
  const k = sp.stadt - PLANTAGENSTADT_OFFSET;
  const pl = spiel.plantagen[k];
  if (!pl || pl.besitzer !== -1) throw new Error('Keine freie Plantage hier');
  pl.besitzer = spieler;
  pl.wartungsvertrag = wartungsvertrag;
  pl.schiffe[0]!.kapazitaet = 0;
  Object.assign(pl.schiffe[1]!, { kapazitaet: 5000, ziel: -1, restTage: 0, ladung: 0 });
  pl.schiffe[0]!.zustand = 100;
  pl.schiffe[1]!.zustand = 100;
  sp.bargeld -= spiel.plantagenpreis;
}

/** Preis je ha für An-/Abbau (plantage.md, 0x82cc–0x833a). */
export function anbaupreisJeHa(spiel: Spiel, ware: number): number {
  return ware >= ERSTE_ABBAUWARE ? trunc(spiel.weltpreis[11]! * 670) : trunc(spiel.weltpreis[ware]! * 3);
}

export function anbaupreis(spiel: Spiel, feld: number, ware: number): number {
  return FELDER[feld]!.ha * anbaupreisJeHa(spiel, ware);
}

export type AnbauErgebnis = 'ok' | 'reform-noetig' | 'falsches-feld';

/** Anbau/Abbau einer Ware auf einem Feld der eigenen Plantage (0x823e–0x8648). */
export function anbauen(spiel: Spiel, spieler: number, feld: number, ware: number): AnbauErgebnis {
  const sp = spiel.spieler[spieler]!;
  const pl = spiel.plantagen[sp.stadt - PLANTAGENSTADT_OFFSET];
  if (!pl || pl.besitzer !== spieler) throw new Error('Nicht die eigene Plantage');
  const f = pl.felder[feld]!;
  if (f.ware !== -1) return 'reform-noetig';
  const abbau = ware >= ERSTE_ABBAUWARE;
  if (abbau !== feld >= 4) return 'falsches-feld';
  const preis = anbaupreis(spiel, feld, ware);
  // Kein Abbruch bei zu wenig Bargeld: Das Original warnt nur („Differenzbetrag“, AN/ABBAU / ABBRUCH, 0x8372–0x84f2),
  // AN/ABBAU bucht trotzdem ab. Die Warnung zeigt die Oberfläche.
  sp.bargeld -= preis;
  f.ware = ware;
  if (f.zaehler < -(spiel.parameter.brachzeit - 1) || f.zaehler === 0) f.zaehler = 1;
  return 'ok';
}

/** Brache läuft noch (Anbau wäre wirkungslos, DEV-007). */
export function bracheLaeuft(spiel: Spiel, k: number, feld: number): boolean {
  const z = spiel.plantagen[k]!.felder[feld]!.zaehler;
  return z < 0 && z > -spiel.parameter.brachzeit;
}

/** Landreform (0x80c6–0x823e), kostenlos. */
export function landreform(spiel: Spiel, spieler: number, feld: number): boolean {
  const sp = spiel.spieler[spieler]!;
  const pl = spiel.plantagen[sp.stadt - PLANTAGENSTADT_OFFSET];
  if (!pl || pl.besitzer !== spieler) throw new Error('Nicht die eigene Plantage');
  const f = pl.felder[feld]!;
  if (f.ware === -1) return false;
  f.ware = -1;
  const A = spiel.parameter.anbauzeit;
  const B = spiel.parameter.brachzeit;
  if (feld >= 4) f.zaehler = 0;
  else if (f.zaehler > 0) f.zaehler = f.zaehler < A ? -div((A - f.zaehler) * B, A) : -1;
  return true;
}
