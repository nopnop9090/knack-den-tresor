/**
 * Rebellion. Spec: docs/spec/rebellion.md (0x1a392–0x1bd2c).
 * Aufstellung der eigenen Kanonen, Schüsse und Treffer wie im Original: jede Kugel fliegt waagrecht in der Höhe
 * ihrer Kanone und schlägt in einer zufälligen Spalte ein. Die UI zeichnet nur, was `zugAusfuehren` liefert.
 */
import rebellionJson from '../../data/rebellion.json';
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

/** Stellungen der Rebellenkanonen (Mittelpunkt) `[DATA:2655–2694]`. */
export const REBELLEN_POS = rebellionJson.rebellen as [number, number][];
/** Trefferflächen x1, x2, y1, y2 der Felder 1–6 und der Gebäude `[DATA:2695–2722]`. */
export const ZIELFLAECHEN = rebellionJson.ziele as [number, number, number, number][];
/** Aufstellungsbereich der eigenen Kanonen (Mausposition, `0x1abce`): 255 < x < 324, 80 < y < 340. */
export const AUFSTELLUNG = { x1: 255, x2: 324, y1: 80, y2: 340 };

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
  /** Mittelpunkte der eigenen Kanonen (`V_7800(i, 2..3)`), in der Reihenfolge der Aufstellung */
  eigene: [number, number][];
  /** in dieser Rebellion schon benutzte Rebellenkanonen (`V_7728`) */
  benutzt: boolean[];
  /** nächste eigene Kanone (`V_7e48` in ungeraden Zügen) */
  naechsteEigene: number;
}

export function rebellionStarten(spiel: Spiel, k: number, anstifter: number): Rebellionsstand {
  const bebaut = spiel.plantagen[k]!.felder.filter((f) => f.ware !== -1).length;
  return {
    k, anstifter, bebaut, beschaedigt: 0, gebaeude: false, explodiert: false, zug: 0,
    zerstoert: [new Array<boolean>(KANONEN).fill(false), new Array<boolean>(KANONEN).fill(false)],
    eigene: [], benutzt: new Array<boolean>(KANONEN).fill(false), naechsteEigene: 0,
  };
}

/**
 * Darf an der Mausposition (x, y) eine Kanone stehen (`0x1ace0–0x1adba`)? Im Bereich und ohne Überlappung:
 * gesperrt, wenn für eine stehende Kanone (kx, ky) gilt kx − 15 < x + 8 < kx + 7 und ky − 13 < y + 7 < ky + 6.
 */
export function kanonePlatzFrei(stand: Rebellionsstand, x: number, y: number): boolean {
  if (!(x > AUFSTELLUNG.x1 && x < AUFSTELLUNG.x2 && y > AUFSTELLUNG.y1 && y < AUFSTELLUNG.y2)) return false;
  return !stand.eigene.some(([kx, ky]) => kx - 15 < x + 8 && kx + 7 > x + 8 && ky - 13 < y + 7 && ky + 6 > y + 7);
}

/** Kanone an der Mausposition aufstellen; gespeichert wird der Mittelpunkt (x + 8, y + 7) (`0x1adfe`). */
export function kanoneAufstellen(stand: Rebellionsstand, x: number, y: number): boolean {
  if (stand.eigene.length >= KANONEN || !kanonePlatzFrei(stand, x, y)) return false;
  stand.eigene.push([x + 8, y + 7]);
  return true;
}

/** Alle noch fehlenden Kanonen zufällig aufstellen (Enhanced Mode, DEV-009). */
export function kanonenAutomatisch(stand: Rebellionsstand, rng: Rng): void {
  let versuche = 0;
  while (stand.eigene.length < KANONEN && versuche++ < 10000) {
    kanoneAufstellen(stand, AUFSTELLUNG.x1 + 1 + rng.random(AUFSTELLUNG.x2 - AUFSTELLUNG.x1 - 1), AUFSTELLUNG.y1 + 1 + rng.random(AUFSTELLUNG.y2 - AUFSTELLUNG.y1 - 1));
  }
}

export interface Schuss {
  /** Startpunkt der Kugel und Endpunkt der waagrechten Flugbahn */
  vonX: number;
  nachX: number;
  y: number;
  /** getroffene Kanonen der Gegenseite */
  kanonen: number[];
  /** getroffenes Feld 0–5 oder Gebäude 6 (nur Rebellen), sonst −1 */
  ziel: number;
}

export interface Zug {
  seite: number;
  kanone: number;
  /** leer, wenn die Kanone schon zerstört ist (Zug fällt aus) */
  schuesse: Schuss[];
}

export function kanonePos(stand: Rebellionsstand, seite: number, i: number): [number, number] {
  return seite === REBELLEN ? REBELLEN_POS[i]! : stand.eigene[i] ?? [0, 0];
}

/**
 * Einen Zug ausführen (`0x1aff8–0x1b834`). Gerade Züge: zufällige, noch nicht benutzte Rebellenkanone; ungerade: die
 * eigenen Kanonen der Reihe nach. Eine zerstörte Kanone setzt aus. Sonst zwei Schüsse (FOR 0 TO 1):
 * - Rebellen: Ziel X = 287 + 16·RANDOM(17), Flug von x + 8 nach rechts, Ende X + 1.
 * - Verteidiger: Ziel X = 146 − 16·RANDOM(6), Flug von x − 24 nach links, Ende X − 1.
 * Getroffen ist jede Gegnerkanone (kx, ky) mit kx − 8 < Ende + 8 < kx + 8 und ky − 8 < y < ky + 8 (y = Höhe des Schützen),
 * bei Rebellen zusätzlich die Fläche (x1, x2, y1, y2) mit x1 < Ende + 8 < x2 und y1 < y < y2.
 * Die Zufallszahlen für Explosion und Trümmer (je 26 Linien) werden wie im Original gezogen.
 */
export function zugAusfuehren(spiel: Spiel, stand: Rebellionsstand, rng: Rng): Zug {
  const seite = stand.zug % 2 === 0 ? REBELLEN : VERTEIDIGER;
  let i: number;
  if (seite === REBELLEN) {
    do i = rng.random(KANONEN);
    while (stand.benutzt[i]);
  } else i = stand.naechsteEigene;
  const zug: Zug = { seite, kanone: i, schuesse: [] };
  if (!stand.zerstoert[seite]![i]) {
    const [sx, sy] = kanonePos(stand, seite, i);
    const gegner = 1 - seite;
    for (let n = 0; n <= 1; n++) {
      const vonX = seite === REBELLEN ? sx + 8 : sx - 24;
      const nachX = seite === REBELLEN ? 287 + 16 * rng.random(17) + 1 : 146 - 16 * rng.random(6) - 1;
      for (let l = 0; l <= 25; l++) { rng.random(4); rng.random(4); rng.random(4); rng.random(4); }
      const px = nachX + 8;
      const schuss: Schuss = { vonX, nachX, y: sy, kanonen: [], ziel: -1 };
      for (let e = 0; e < KANONEN; e++) {
        const [kx, ky] = kanonePos(stand, gegner, e);
        if (gegner === VERTEIDIGER && e >= stand.eigene.length) continue;
        if (kx - 8 < px && kx + 8 > px && ky - 8 < sy && ky + 8 > sy) {
          stand.zerstoert[gegner]![e] = true;
          schuss.kanonen.push(e);
        }
      }
      if (seite === REBELLEN) {
        for (let e = 0; e <= GEBAEUDE; e++) {
          const [x1, x2, y1, y2] = ZIELFLAECHEN[e]!;
          if (!(x1 < px && x2 > px && y1 < sy && y2 > sy)) continue;
          schuss.ziel = e;
          for (let l = 0; l <= 25; l++) { rng.random(20); rng.random(20); rng.random(20); rng.random(20); }
          const war = stand.explodiert;
          zielTreffer(spiel, stand, e);
          // Erdöl: Zugzähler auf 38, zweiter Schuss entfällt; danach folgt noch Zug 39 (Eigenheit des Originals)
          if (!war && stand.explodiert) stand.zug = 38;
        }
      }
      zug.schuesse.push(schuss);
      if (stand.explodiert && seite === REBELLEN) break;
    }
  }
  if (seite === REBELLEN) stand.benutzt[i] = true;
  else stand.naechsteEigene++;
  stand.zug++;
  return zug;
}

/** Läuft das Gefecht noch? 40 Züge (0–39). */
export function gefechtLaeuft(stand: Rebellionsstand): boolean {
  return stand.zug < 2 * KANONEN;
}

/** Wer ist am Zug: Rebellen in geraden Zügen (zufällige, unbenutzte Kanone), Verteidiger in ungeraden (der Reihe nach). */
export function amZug(stand: Rebellionsstand): { seite: number; aktiv: boolean } {
  const seite = stand.zug % 2 === 0 ? REBELLEN : VERTEIDIGER;
  return { seite, aktiv: stand.zug < 2 * KANONEN };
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
  // 0x1b680–0x1b718, gleiche Befehlsfolge wie die Landreform (0x81c4)
  if (f.zaehler > A - 1) f.zaehler = -1;
  else f.zaehler = -div((A - f.zaehler) * spiel.parameter.brachzeit, A);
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
