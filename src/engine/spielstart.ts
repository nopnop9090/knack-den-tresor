/**
 * Neues Spiel. Spec: docs/spec/spielstart.md, Startwerte docs/spec/wirtschaft.md, Tresor docs/spec/tresor.md,
 * Parameter data/parameter.json.
 */
import {
  ANZAHL_HAUPTSTAEDTE,
  ANZAHL_PLANTAGEN,
  ANZAHL_STAEDTE,
  ANZAHL_WAREN,
  BASIS_WELTPREIS,
  BASISKURS,
  MALER,
  PARAMETER_DATEN,
  PREISNIVEAU,
  START_AUKTIONEN,
  START_TERMINGESCHAEFTE,
  STAEDTE,
} from './data';
import { gfaKonstante, trunc } from './gfa';
import { STARTDATUM, parseKurz } from './kalender';
import type { Rng } from './rng';
import { FRACHTER, KEIN_ORT, type Parameter, type Plantage, type Spiel, type Spieler } from './zustand';

export const LONDON = 1;
export const ANZAHL_BILDER = 40;
/** Startplantagen nie in Kalkutta, Jakarta, Rio, Bogota (k = 0, 2, 5, 7). */
const KEINE_STARTPLANTAGE = [0, 2, 5, 7];
export const MAX_SPIELER = 4;
export const MAX_NAMENSLAENGE = 9;

export interface SpielOptionen {
  namen: string[];
  /** Abweichende Spielparameter (Standard aus [DATA:11–19]) */
  parameter?: Partial<Parameter>;
  /** Schiffe ständig warten, je Spieler (Frage beim Start, transport.md). Standard nein. */
  wartungsvertrag?: boolean[];
  /** Enhanced Mode (Standard an), siehe DEV-012/DEV-013 */
  enhanced?: boolean;
}

export function standardParameter(): Parameter {
  const p = PARAMETER_DATEN;
  return {
    ebenenwechsel: p.ebenenwechsel_deckblatt.standard,
    anbauzeit: p.anbauzeit_tage.standard,
    brachzeit: p.brachzeit_tage.standard,
    lagerAnbau: p.lager_anbau_t.standard,
    lagerAbbau: p.lager_abbau_t.standard,
    ereignishaeufigkeit: p.ereignishaeufigkeit.standard,
    terminMonate: p.termingeschaefte_monate.standard,
    sabotageVorAusschluss: p.sabotage_vor_ausschluss.standard,
    mengenindex: p.mengenindex.standard,
  };
}

/** Prüft die Parameter gegen die Grenzen aus TRESOR.RSC. */
export function pruefeParameter(par: Parameter): void {
  const p = PARAMETER_DATEN;
  const grenzen: [keyof Parameter, { min: number; max: number }][] = [
    ['ebenenwechsel', p.ebenenwechsel_deckblatt],
    ['anbauzeit', p.anbauzeit_tage],
    ['brachzeit', p.brachzeit_tage],
    ['lagerAnbau', p.lager_anbau_t],
    ['lagerAbbau', p.lager_abbau_t],
    ['ereignishaeufigkeit', p.ereignishaeufigkeit],
    ['terminMonate', p.termingeschaefte_monate],
    ['sabotageVorAusschluss', p.sabotage_vor_ausschluss],
    ['mengenindex', p.mengenindex],
  ];
  for (const [k, g] of grenzen) {
    if (!(par[k] >= g.min && par[k] <= g.max)) throw new Error(`Parameter ${k} = ${par[k]} außerhalb ${g.min}–${g.max}`);
  }
}

function leererSpieler(name: string, anzahl: number): Spieler {
  return {
    name,
    stadt: LONDON,
    ziel: LONDON,
    restTage: 0,
    inHauptstadt: true,
    bargeld: 0,
    kredit: 0,
    aktien: [0, 0, 0, 0, 0],
    terminZusage: [0, 0, 0, 0, 0],
    wechsel: new Array<number>(anzahl).fill(0),
    letzterBesuch: new Array<number>(ANZAHL_STAEDTE).fill(0),
    lager: Array.from({ length: ANZAHL_STAEDTE }, () => new Array<number>(ANZAHL_WAREN).fill(0)),
    bilder: Array.from({ length: 2 * ANZAHL_BILDER }, () => ({ stadt: KEIN_ORT, wert: 0 })),
    tresor: new Array<number>(8).fill(0),
    tresorBekannt: new Array<boolean>(8).fill(false),
    rebellionAusgeloest: false,
    sabotage: 0,
    ausgeschlossen: new Array<boolean>(ANZAHL_HAUPTSTAEDTE).fill(false),
    gestohlenesBild: -1,
    detektiv: false,
    verzoegert: 0,
    letztesAngebot: -1,
    ebenenwechsel: 0,
  };
}

function leerePlantage(): Plantage {
  const schiff = () => ({ kapazitaet: 0, zustand: 100, ware: 0, ladung: 0, ziel: -1, restTage: 0, fahrtage: 0 });
  return {
    besitzer: -1,
    wartungsvertrag: false,
    felder: Array.from({ length: 6 }, () => ({ ware: -1, zaehler: 0 })),
    schiffe: [schiff(), schiff()],
    exportTeil: new Array<number>(ANZAHL_WAREN).fill(0),
    inlandTeil: new Array<number>(ANZAHL_WAREN).fill(0),
  };
}

/** Wert eines Startbildes bzw. eines geschenkten Bildes: TRUNC(80000 · (RND + 0,1 + RND)). */
export function zufallsBildwert(rng: Rng): number {
  return trunc(80000 * (rng.rnd() + 0.1 + rng.rnd()));
}

export function neuesSpiel(opt: SpielOptionen, rng: Rng): Spiel {
  const n = opt.namen.length;
  if (n < 1 || n > MAX_SPIELER) throw new Error('1 bis 4 Spieler');
  for (const name of opt.namen) {
    if (name.length < 1 || name.length > MAX_NAMENSLAENGE) throw new Error(`Name „${name}“: 1 bis 9 Zeichen`);
  }
  const parameter = { ...standardParameter(), ...opt.parameter };
  pruefeParameter(parameter);

  // Globale Startwerte (wirtschaft.md, 0x0b9a–0x0dea)
  const f = gfaKonstante(PREISNIVEAU[rng.random(PREISNIVEAU.length)]!);
  const spiel: Spiel = {
    spieler: opt.namen.map((name) => leererSpieler(name, n)),
    amZug: 0,
    datum: { ...STARTDATUM },
    preisniveau: f,
    teuerung: 1,
    reisekostenTag: trunc(50 * f),
    transportfaktor: f * 1.010203,
    tagessatz: 5000,
    inflationMonat: 0,
    inflationSumme: 0,
    ausstellungsstadt: LONDON,
    kurse: BASISKURS.map((k) => k * f),
    kursVeraenderung: [0, 1, 2, 3].map(() => [0, 0]),
    aussetzung: [0, 0, 0, 0],
    kursverlauf: Array.from({ length: 12 }, () => [0, 0, 0, 0]), // Monat 0 = Startkurse, siehe unten
    weltpreis: BASIS_WELTPREIS.map((p) => p * f),
    grundpreis: new Array<number>(ANZAHL_BILDER).fill(trunc(80000 * f)),
    auktionen: START_AUKTIONEN.map((a) => ({
      bild: MALER.indexOf(a.maler),
      stadt: STAEDTE.indexOf(a.stadt),
      datum: parseKurz(a.datum),
      startpreis: a.preis,
    })),
    termingeschaefte: START_TERMINGESCHAEFTE.map((t) => ({
      preis: 0,
      datum: { tag: t.tag, monat: t.monat, jahr: t.jahr },
      ware: t.ware,
      stadt: t.stadt,
      bedarf: 0,
    })),
    plantagen: Array.from({ length: ANZAHL_PLANTAGEN }, leerePlantage),
    ereignisStatistik: new Array<number>(17).fill(0),
    parameter,
    geschichteAn: false,
    geschichteIndex: 0,
    plantagenpreis: 0,
    transportUebernommen: false,
    beendet: false,
    enhanced: opt.enhanced ?? true,
  };

  spiel.kursverlauf[0] = spiel.kurse.slice(1).map((k) => trunc(k)); // Spielstand: Zeile „124,154,145,119“

  // Tresorziffern (tresor.md, 0x0dfa)
  for (const sp of spiel.spieler) for (let e = 0; e < 8; e++) sp.tresor[e] = rng.random(10);

  // Startkapital je Spieler (spielstart.md, 0x2332–0x26de)
  spiel.spieler.forEach((sp, i) => {
    let k: number;
    do k = rng.random(ANZAHL_PLANTAGEN);
    while (spiel.plantagen[k]!.besitzer !== -1 || KEINE_STARTPLANTAGE.includes(k));
    const pl = spiel.plantagen[k]!;
    pl.besitzer = i;
    pl.schiffe[FRACHTER]!.kapazitaet = 5000;
    pl.wartungsvertrag = opt.wartungsvertrag?.[i] ?? false;

    sp.bargeld = Math.abs(rng.rnd() + 0.2 + rng.rnd() - rng.rnd()) * 50000 + 10000;

    for (let s = 0; s < 5; s++) {
      let stueck = trunc(1000 * Math.abs(rng.rnd() + rng.rnd() - rng.rnd()));
      if (s === 0) {
        stueck *= 10 * rng.random(10);
        if (rng.random(7) === 0) stueck += 15000;
      }
      sp.aktien[s] = stueck;
    }

    if (rng.random(14) === 0) {
      const e = 1 + rng.random(7);
      for (let b = 5 * e; b < 5 * e + 5; b++) sp.bilder[b] = { stadt: LONDON, wert: zufallsBildwert(rng) };
      sp.tresorBekannt[e] = true;
    } else {
      for (let j = 0; j < 3; j++) {
        if (rng.random(3) === 0) {
          const b = 12 * j + 5 + rng.random(11);
          sp.bilder[b] = { stadt: LONDON, wert: zufallsBildwert(rng) };
        }
      }
    }
  });
  return spiel;
}

/** Plantage k des Spielers oder −1. */
export function plantageVon(spiel: Spiel, spieler: number): number[] {
  return spiel.plantagen.flatMap((p, k) => (p.besitzer === spieler ? [k] : []));
}
