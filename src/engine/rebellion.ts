/**
 * Rebellion: Regeln ohne Ballistik. Spec: docs/spec/rebellion.md (0x1a392–0x1bd2c).
 * Die Flugbahn und die Trefferprüfung liegen im Actionspiel (UI); die Engine bekommt nur die Treffer.
 */
import { ERDOEL } from './data';
import { div } from './gfa';
import { dm, hinweis, type Protokoll } from './meldung';
import type { Rng } from './rng';
import { plantageZuruecksetzen } from './ereignisse';
import type { Spiel } from './zustand';

export const KANONEN = 20;
export const GEBAEUDE = 6;
export const REBELLEN = 0;
export const VERTEIDIGER = 1;

export interface Rebellionsstand {
  k: number;
  /** auslösender Mitspieler, −1 bei Zufallsereignis */
  anstifter: number;
  /** bebaute Felder zu Beginn (`V_7e3c`) */
  bebaut: number;
  /** beschädigte Felder (`V_7e40`) */
  beschaedigt: number;
  gebaeude: boolean;
  explodiert: boolean;
  /** [Seite][Kanone] zerstört (`V_7722`) */
  zerstoert: boolean[][];
  zug: number;
}

export function rebellionStarten(spiel: Spiel, k: number, anstifter: number): Rebellionsstand {
  const bebaut = spiel.plantagen[k]!.felder.filter((f) => f.ware !== -1).length;
  return {
    k, anstifter, bebaut, beschaedigt: 0, gebaeude: false, explodiert: false, zug: 0,
    zerstoert: [new Array<boolean>(KANONEN).fill(false), new Array<boolean>(KANONEN).fill(false)],
  };
}

/** Wer ist am Zug: Rebellen in geraden Zügen (zufällige, unbenutzte Kanone), Verteidiger in ungeraden (der Reihe nach). */
export function amZug(stand: Rebellionsstand): { seite: number; aktiv: boolean } {
  const seite = stand.zug % 2 === 0 ? REBELLEN : VERTEIDIGER;
  return { seite, aktiv: stand.zug < 2 * KANONEN && !stand.explodiert };
}

/** Treffer auf Feld 0–5 oder die Gebäude (6). */
export function zielTreffer(spiel: Spiel, stand: Rebellionsstand, ziel: number): void {
  if (ziel === GEBAEUDE) {
    stand.gebaeude = true;
    return;
  }
  const f = spiel.plantagen[stand.k]!.felder[ziel]!;
  if (f.ware === -1) return;
  stand.beschaedigt++;
  const A = spiel.parameter.anbauzeit;
  // [TODO-RE: 0x1b6f4/0x1b6f8] Formel wie Landreform angenommen
  if (f.zaehler >= A) f.zaehler = -1;
  else if (f.zaehler > 0) f.zaehler = -div((A - f.zaehler) * spiel.parameter.brachzeit, A);
  if (f.ware > 9) f.zaehler = 0;
  if (f.ware === ERDOEL) stand.explodiert = true;
  f.ware = -1;
}

export function kanoneTreffer(stand: Rebellionsstand, seite: number, i: number): void {
  stand.zerstoert[seite]![i] = true;
}

export function zugBeenden(stand: Rebellionsstand): void {
  stand.zug++;
}

export interface Rebellionsergebnis {
  reparatur: number;
  gewinn: number;
  verlust: number;
  plantageVerloren: boolean;
}

/** Abrechnung (0x1b840–0x1bd20). Zufallsfolge: Reparatur (4×), Gewinnpreis (2×), Verlustpreis (2×). */
export function rebellionAbrechnen(spiel: Spiel, stand: Rebellionsstand, rng: Rng, out: Protokoll): Rebellionsergebnis {
  const pl = spiel.plantagen[stand.k]!;
  const besitzer = pl.besitzer;
  const sp = spiel.spieler[besitzer]!;
  const J = spiel.datum.jahr;
  let reparatur = 0;
  if (stand.gebaeude) {
    reparatur = 1_000_000 + 20000 * (J - 1960) + 100000 * (rng.random(5) - rng.random(3)) + 10000 * rng.random(10) - 1000 * rng.random(10);
    sp.bargeld -= reparatur;
    hinweis(out, `Ihre Gebäude wurden\nstark beschädigt.\nReperaturkosten: ${dm(reparatur)} DM`, besitzer);
  }
  const rebellenWeg = stand.zerstoert[REBELLEN]!.filter(Boolean).length;
  const eigeneWeg = stand.zerstoert[VERTEIDIGER]!.filter(Boolean).length;
  const preisGewinn = 10000 + 1000 * rng.random(5) - 100 * rng.random(15) * (J - 1959);
  const gewinn = rebellenWeg * preisGewinn;
  const preisVerlust = 10000 + 1000 * rng.random(5) - 100 * rng.random(15) * (J - 1959);
  const verlust = eigeneWeg * preisVerlust;
  hinweis(out, `Gewinn durch erbeutete Kanonen: ${dm(gewinn)} DM\nVerlust durch zerstörte Kanonen: ${dm(verlust)} DM`, besitzer);
  sp.bargeld += gewinn;
  if (stand.anstifter >= 0) spiel.spieler[stand.anstifter]!.bargeld -= gewinn;
  sp.bargeld -= verlust;
  // Eigenheit: bebaut = 0 und Gebäude getroffen genügt ebenfalls
  const verloren = stand.explodiert || (stand.beschaedigt === stand.bebaut && stand.gebaeude);
  if (verloren) {
    hinweis(
      out,
      stand.explodiert
        ? 'Es wurde eine Erdölstation getroffen.\nEine gewaltige Explosion zerstörte die\ngesamte Plantage. Nach dem Wiederaufbau\nsteht die Plantage wieder zum Verkauf.'
        : 'Es wurde die gesamte Plantage\nsowie die Gebäude völlig zerstört.\nNach dem Wiederaufbau und den Reparaturen\nsteht die Plantage wieder zum Verkauf.',
      besitzer,
    );
    plantageZuruecksetzen(spiel, stand.k, true);
    pl.besitzer = -1;
  }
  return { reparatur, gewinn, verlust, plantageVerloren: verloren };
}

/** Darf der Spieler am Zug hier eine Rebellion auslösen? Fremde Plantage, einmal im Jahr (`V_7710`). */
export function rebellionMoeglich(spiel: Spiel, spieler: number, k: number): boolean {
  const pl = spiel.plantagen[k]!;
  return pl.besitzer >= 0 && pl.besitzer !== spieler && !spiel.spieler[spieler]!.rebellionAusgeloest;
}

/** Rebellion gegen den Besitzer auslösen (0x8960): Merker setzen, Sabotagezähler + 1. */
export function rebellionAusloesen(spiel: Spiel, spieler: number, k: number): Rebellionsstand {
  if (!rebellionMoeglich(spiel, spieler, k)) throw new Error('Rebellion nicht möglich');
  const sp = spiel.spieler[spieler]!;
  sp.rebellionAusgeloest = true;
  sp.sabotage++;
  return rebellionStarten(spiel, k, spieler);
}
