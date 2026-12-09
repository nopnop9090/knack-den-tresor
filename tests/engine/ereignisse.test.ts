// Spec: docs/spec/ereignisse.md, docs/spec/auktion.md, docs/spec/termingeschaefte.md, docs/spec/tresor.md (Jahreswechsel)
import { describe, expect, it } from 'vitest';
import { Rng } from '../../src/engine/rng';
import { neuesSpiel } from '../../src/engine/spielstart';
import { STAT, plantageZuruecksetzen, zufallsereignis } from '../../src/engine/ereignisse';
import { LANGMAACK, auktionStarten, bieten, zuschlag } from '../../src/engine/auktion';
import { telegrammgebuehr, terminEinsortieren, terminInfoLager, terminReihenfolge, terminRestbedarf, terminSchaetzung, terminZusagen } from '../../src/engine/termin';
import { jahresuebersicht } from '../../src/engine/jahreswechsel';
import { KEIN_ORT, TANKER, FRACHTER } from '../../src/engine/zustand';
import type { Meldung } from '../../src/engine/meldung';

/** Erst die vorgegebenen Werte, danach normaler Zufall (für Folgeziehungen wie Listen-Aufrücken). */
class Skript extends Rng {
  constructor(private werte: number[]) {
    super(99);
  }
  override rnd(): number {
    return this.werte.length ? this.werte.shift()! : super.rnd();
  }
  override random(n: number): number {
    if (!this.werte.length) return super.random(n);
    const w = this.werte.shift()!;
    if (w >= n) throw new Error(`${w} passt nicht zu RANDOM(${n})`);
    return w;
  }
}

function spiel(n = 2) {
  return neuesSpiel({ namen: ['A', 'B', 'C', 'D'].slice(0, n) }, new Rng(3));
}

describe('Zufallsereignisse (ereignisse.md)', () => {
  it('Geld entwendet: e=2, 10 % des Bargelds', () => {
    const s = spiel();
    s.spieler[1]!.bargeld = 50000;
    const out: Meldung[] = [];
    // e−1=1, p=1, RANDOM(10)=0
    zufallsereignis(s, new Skript([1, 1, 0]), out);
    expect(s.spieler[1]!.bargeld).toBe(45000);
    expect(s.ereignisStatistik[STAT.geldEntwendet]).toBe(1);
    expect(out[0]!.text).toContain('5.000');
  });

  it('Lotteriegewinn: 20000 + 1000·a − 1000·b + 10000·(J−1960)', () => {
    const s = spiel();
    const vorher = s.spieler[0]!.bargeld;
    zufallsereignis(s, new Skript([5, 0, 0, 3, 1]), []);
    expect(s.spieler[0]!.bargeld - vorher).toBe(22000);
  });

  it('Reise verzögert nur zwischen Plantagenstädten (Start und Ziel > 6)', () => {
    const s = spiel();
    const sp = s.spieler[0]!;
    Object.assign(sp, { stadt: 7, ziel: 9, restTage: 5, verzoegert: 0 });
    zufallsereignis(s, new Skript([8, 0, 0, 2, 4]), []);
    expect(sp.restTage).toBe(5 + 15 + 2 - 4);
    expect(sp.verzoegert).toBe(1);
    sp.ziel = 3;
    sp.verzoegert = 0;
    zufallsereignis(s, new Skript([8, 0, 0]), []);
    expect(sp.verzoegert).toBe(0);
  });

  it('Stürme ohne Wartungsvertrag halbieren den Schiffszustand, mit Vertrag kosten sie 55·T bzw. 110·T', () => {
    const s = spiel();
    const pl = s.plantagen[2]!;
    pl.besitzer = 0;
    pl.schiffe[TANKER]!.kapazitaet = 0;
    pl.schiffe[FRACHTER]!.zustand = 81;
    pl.wartungsvertrag = false;
    // e=18, p=0, RANDOM(6−2)=0, k=2, RANDOM(5)≠0, RANDOM(3)=0
    zufallsereignis(s, new Skript([17, 0, 0, 2, 1, 0]), []);
    expect(pl.schiffe[FRACHTER]!.zustand).toBe(40);
    pl.wartungsvertrag = true;
    s.tagessatz = 100;
    const vorher = s.spieler[0]!.bargeld;
    zufallsereignis(s, new Skript([17, 0, 0, 2, 1, 0]), []);
    expect(vorher - s.spieler[0]!.bargeld).toBeCloseTo(5500, 6);
  });

  it('Große Naturkatastrophe: Plantage herrenlos, Felder wie Landreform', () => {
    const s = spiel();
    const pl = s.plantagen[0]!;
    pl.besitzer = 1;
    const A = s.parameter.anbauzeit;
    pl.felder[0]!.ware = 2;
    pl.felder[0]!.zaehler = A; // reif → −1
    pl.felder[4]!.ware = 10;
    pl.felder[4]!.zaehler = 7;
    zufallsereignis(s, new Skript([2, 1, 0, 0, 0]), []);
    expect(pl.besitzer).toBe(-1);
    expect(pl.felder[0]).toEqual({ ware: -1, zaehler: -1 });
    expect(pl.felder[4]).toEqual({ ware: -1, zaehler: 0 });
    expect(s.ereignisStatistik[STAT.naturkatastrophe]).toBe(1);
  });

  it('Zurücksetzen: Feld mitten im Anbau bekommt −((A−z)·B DIV A)', () => {
    const s = spiel();
    const { anbauzeit: A, brachzeit: B } = s.parameter;
    const f = s.plantagen[3]!.felder[1]!;
    Object.assign(f, { ware: 1, zaehler: 1 });
    plantageZuruecksetzen(s, 3, false);
    expect(f.zaehler).toBe(-Math.floor(((A - 1) * B) / A));
  });

  it('Rebellion (e=19) wird nur gegen den eigenen Besitz gemeldet', () => {
    const s = spiel(2);
    s.plantagen[4]!.besitzer = 0;
    expect(zufallsereignis(s, new Skript([18, 0, 0, 4]), [])).toEqual({ rebellion: { k: 4, anstifter: -1 } });
    expect(zufallsereignis(s, new Skript([18, 1, 0, 4]), [])).toEqual({});
  });
});

describe('Auktion (auktion.md)', () => {
  function auktionsspiel() {
    const s = spiel();
    const a = s.auktionen[0]!;
    s.datum = { ...a.datum };
    s.spieler.forEach((p) => Object.assign(p, { stadt: a.stadt, restTage: 0, bargeld: 10_000_000 }));
    return s;
  }

  it('ohne Gebot bekommt Langmaack das Bild, die Liste rückt auf', () => {
    const s = auktionsspiel();
    const zweite = s.auktionen[1];
    const stand = auktionStarten(s);
    expect(stand.hoechstbieter).toBe(LANGMAACK);
    expect(zuschlag(s, stand, new Rng(1))).toEqual({ art: 'langmaack' });
    expect(s.auktionen[0]).toEqual(zweite);
  });

  it('Zuschlag: RANDOM(20)≠0, Platz bild+40·RANDOM(2); Platz belegt → Fälschung entlarvt', () => {
    const s = auktionsspiel();
    const stand = auktionStarten(s);
    bieten(s, stand, 1, new Rng(2));
    const preis = stand.preis;
    const sp = s.spieler[1]!;
    sp.bilder[stand.bild]!.stadt = KEIN_ORT;
    const z = zuschlag(s, stand, new Skript([5, 0]));
    expect(z).toMatchObject({ art: 'gekauft', spieler: 1, platz: stand.bild, preis });
    expect(sp.bargeld).toBe(10_000_000 - preis);
    expect(s.grundpreis[stand.bild]).toBe(preis);

    const s2 = auktionsspiel();
    const st2 = auktionStarten(s2);
    bieten(s2, st2, 0, new Rng(2));
    s2.spieler[0]!.bilder[st2.bild + 40]!.stadt = 1;
    expect(zuschlag(s2, st2, new Skript([5, 1]))).toEqual({ art: 'faelschung-entlarvt', spieler: 0 });
  });
});

describe('Termingeschäfte: Zusagen (termingeschaefte.md)', () => {
  it('Zusagen bis zum Bedarf, darüber abgelehnt', () => {
    const s = spiel();
    const i = s.termingeschaefte.length - 1;
    s.termingeschaefte[i]!.bedarf = 1000;
    expect(terminZusagen(s, 0, 600)).toEqual({ ok: true, rest: 400 });
    expect(terminZusagen(s, 1, 500)).toEqual({ ok: false, rest: 400 });
    expect(terminZusagen(s, 1, 400)).toEqual({ ok: true, rest: 0 });
    expect(terminRestbedarf(s, i)).toBe(0);
  });
});

describe('Termingeschäfte: Auskünfte (0x15228, 0x154b4)', () => {
  it('Telegrammgebühr 1000 + 1000·(J−1960) + 100·R(10) + 10·R(50)', () => {
    const s = spiel();
    s.datum = { ...s.datum, jahr: 1963 };
    expect(telegrammgebuehr(s, new Skript([7, 23]))).toBe(1000 + 3000 + 700 + 230);
  });
  it('Info 1: Lieferstadt, Gesamtmenge mit Exportteil eigener Plantagen, Gebühr vom Bargeld', () => {
    const s = spiel();
    const i = 4;
    const t = s.termingeschaefte[i]!;
    const sp = s.spieler[0]!;
    sp.lager.forEach((l) => (l[t.ware] = 0));
    sp.lager[t.stadt]![t.ware] = 500;
    sp.lager[(t.stadt + 1) % 6]![t.ware] = 200;
    const k = s.plantagen.findIndex((pl) => pl.besitzer === 0);
    s.plantagen[k]!.exportTeil[t.ware] = 300;
    const vorher = sp.bargeld;
    const r = terminInfoLager(s, 0, i, new Skript([0, 0]));
    expect(r).toEqual({ inStadt: 500, gesamt: 1000, gebuehr: 1000 });
    expect(sp.bargeld).toBe(vorher - 1000);
  });
  it('Info 2: Schätzung mit Exportanteil und Tagen bis zur Lieferung', () => {
    const s = spiel();
    const t = s.termingeschaefte[4]!;
    t.ware = 4; t.tage = 100; // Tee
    const k = 1; // Colombo
    s.plantagen.forEach((pl) => (pl.besitzer = -1));
    s.plantagen[k]!.besitzer = 0;
    s.plantagen[k]!.felder.forEach((f) => (f.ware = -1));
    s.plantagen[k]!.felder[0]!.ware = 4;
    s.preisniveau = 1;
    // 75 · 250 · 97 / (270,09 · 1000) = 6,7339… ; · 0,045 · 40 ha · 100 Tage = 1212,1
    expect(terminSchaetzung(s, 0, 4)).toBe(Math.trunc(((75 * 250 * 97) / (270.09 * 1000)) * 0.045 * 40 * 100 * s.parameter.mengenindex));
  });
  it('Reihenfolge: jede Spielernummer genau einmal', () => {
    const s = spiel();
    expect([...terminReihenfolge(s, new Rng(5))].sort()).toEqual(s.spieler.map((_, p) => p));
  });
});

describe('Termingeschäfte: Einsortieren (0x158c6)', () => {
  it('neues Geschäft wandert mit seinen Zusagen an die Datumsstelle, Liste bleibt aufsteigend', () => {
    const s = spiel();
    const d = (tag: number, monat: number, jahr: number) => ({ tag, monat, jahr });
    const daten = [d(20, 3, 1960), d(3, 10, 1960), d(27, 10, 1960), d(1, 0, 1961), d(15, 10, 1960)];
    daten.forEach((x, k) => (s.termingeschaefte[k]!.datum = x));
    s.spieler[0]!.terminZusage = [0, 0, 0, 0, 777];
    terminEinsortieren(s);
    expect(s.termingeschaefte.map((t) => t.datum)).toEqual([daten[0], daten[1], daten[4], daten[2], daten[3]]);
    expect(s.spieler[0]!.terminZusage).toEqual([0, 0, 777, 0, 0]);
    s.termingeschaefte[4]!.datum = d(1, 0, 1962);
    terminEinsortieren(s);
    expect(s.termingeschaefte[4]!.datum).toEqual(d(1, 0, 1962));
    s.termingeschaefte[4]!.datum = d(1, 1, 1960);
    terminEinsortieren(s);
    expect(s.termingeschaefte[0]!.datum).toEqual(d(1, 1, 1960));
  });
});

describe('Jahreswechsel (tresor.md)', () => {
  it('Ablauf ohne Epoche: Übersicht, Lotterie, Tresorfrage, Geschichtsfrage; Nein schaltet aus', () => {
    const s = spiel(1);
    const g = jahresuebersicht(s, new Rng(5));
    const typen: string[] = [];
    let r = g.next();
    while (!r.done) {
      const st = r.value;
      typen.push(st.typ === 'frage' ? `frage:${st.frage}` : st.typ);
      r = g.next(st.typ === 'frage' && st.frage === 'tresor' ? -1 : st.typ === 'frage' ? false : undefined);
    }
    expect(typen[0]).toBe('meldung');
    expect(typen).toContain('lotterie');
    expect(typen.filter((t) => t === 'frage:tresor')).toHaveLength(1);
    expect(typen.at(-1)).toBe('frage:geschichte');
    expect(s.geschichteAn).toBe(false);
  });
});

import { rebellionStarten, zielTreffer, kanoneTreffer, rebellionAbrechnen, REBELLEN, VERTEIDIGER, GEBAEUDE, kanoneAufstellen, kanonePlatzFrei, zugAusfuehren, gefechtLaeuft, kanonenAutomatisch } from '../../src/engine/rebellion';
import { spielergebnis } from '../../src/engine/spielende';

describe('Rebellion: Treffer und Abrechnung (rebellion.md)', () => {
  it('Kanonen: Gewinn zahlt der Anstifter, Verlust der Besitzer; Reparatur bei Gebäudetreffer', () => {
    const s = spiel(2);
    s.datum.jahr = 1960;
    const pl = s.plantagen[1]!;
    pl.besitzer = 0;
    pl.felder[0]!.ware = 1;
    pl.felder[0]!.zaehler = 3;
    const st = rebellionStarten(s, 1, 1);
    kanoneTreffer(st, REBELLEN, 0);
    kanoneTreffer(st, REBELLEN, 5);
    kanoneTreffer(st, VERTEIDIGER, 2);
    zielTreffer(s, st, GEBAEUDE);
    s.spieler[0]!.bargeld = 0;
    s.spieler[1]!.bargeld = 0;
    // Reparatur: RANDOM 2,1,3,4 → 1.000.000 + 100.000 + 30.000 − 4.000; Preise: 1,0 → 11.000; 0,10 → 9.000
    const e = rebellionAbrechnen(s, st, new Skript([2, 1, 3, 4, 1, 0, 0, 10]), []);
    expect(e).toEqual({ reparatur: 1_126_000, gewinn: 22000, verlust: 9000, plantageVerloren: false });
    expect(s.spieler[0]!.bargeld).toBe(-1_126_000 + 22000 - 9000);
    expect(s.spieler[1]!.bargeld).toBe(-22000);
  });

  it('Erdöltreffer: Plantage verloren und herrenlos', () => {
    const s = spiel(1);
    const pl = s.plantagen[5]!;
    pl.besitzer = 0;
    pl.felder[4]!.ware = 10;
    pl.felder[4]!.zaehler = 0;
    const st = rebellionStarten(s, 5, -1);
    zielTreffer(s, st, 4);
    expect(st.explodiert).toBe(true);
    const e = rebellionAbrechnen(s, st, new Skript([0, 0, 0, 0]), []);
    expect(e.plantageVerloren).toBe(true);
    expect(pl.besitzer).toBe(-1);
  });

  it('Eigenheit: leere Plantage geht schon bei einem Gebäudetreffer verloren', () => {
    const s = spiel(1);
    s.plantagen[2]!.besitzer = 0;
    const st = rebellionStarten(s, 2, -1);
    zielTreffer(s, st, GEBAEUDE);
    expect(rebellionAbrechnen(s, st, new Rng(1), []).plantageVerloren).toBe(true);
  });
});

describe('Rebellion: Aufstellung und Schüsse wie im Original (0x1a806–0x1b834)', () => {
  const nullen = (n: number) => new Array<number>(n).fill(0);

  it('Aufstellung nur im Streifen und ohne Überlappung', () => {
    const s = spiel(1);
    s.plantagen[0]!.besitzer = 0;
    const st = rebellionStarten(s, 0, -1);
    expect(kanonePlatzFrei(st, 255, 100)).toBe(false);
    expect(kanoneAufstellen(st, 290, 100)).toBe(true);
    expect(st.eigene[0]).toEqual([298, 107]);
    expect(kanonePlatzFrei(st, 295, 105)).toBe(false);
    expect(kanonePlatzFrei(st, 290, 114)).toBe(true);
    kanonenAutomatisch(st, new Rng(3));
    expect(st.eigene).toHaveLength(20);
  });

  it('Rebellenkugel fliegt waagrecht: erst Feld 1, dann eigene Kanone in derselben Höhe', () => {
    const s = spiel(1);
    const pl = s.plantagen[0]!;
    pl.besitzer = 0;
    pl.felder[0]!.ware = 2;
    pl.felder[0]!.zaehler = 100;
    const st = rebellionStarten(s, 0, -1);
    kanoneAufstellen(st, 288, 311); // Mittelpunkt (296, 318)
    // Rebellenkanone 17 steht bei (103, 318). Schuss 1: RANDOM(17) = 7 → Ende 400, +8 = 408 liegt in Feld 1 (400–448)
    const r = new Skript([17, 7, ...nullen(104), ...nullen(104), 0, ...nullen(104)]);
    const zug = zugAusfuehren(s, st, r);
    expect(zug.seite).toBe(REBELLEN);
    expect(zug.schuesse.map((x) => [x.vonX, x.nachX, x.y, x.ziel])).toEqual([[111, 400, 318, 0], [111, 288, 318, -1]]);
    expect(pl.felder[0]!.ware).toBe(-1);
    expect(st.beschaedigt).toBe(1);
    expect(zug.schuesse[1]!.kanonen).toEqual([0]);
    expect(st.zerstoert[VERTEIDIGER]![0]).toBe(true);
    // Zug 1: eigene Kanone 0 ist zerstört und setzt aus
    const z2 = zugAusfuehren(s, st, r);
    expect(z2).toMatchObject({ seite: VERTEIDIGER, kanone: 0, schuesse: [] });
    expect(st.naechsteEigene).toBe(1);
  });

  it('Eigene Kugel fliegt nach links und trifft die Rebellenkanone in derselben Zeile', () => {
    const s = spiel(1);
    s.plantagen[0]!.besitzer = 0;
    const st = rebellionStarten(s, 0, -1);
    kanoneAufstellen(st, 300, 91); // Mittelpunkt (308, 98), Rebellen 0 und 1 stehen bei y = 98
    st.zug = 1;
    // RANDOM(6) = 4 → Ende 81, +8 = 89 trifft Rebellenkanone 0 bei x = 88
    const zug = zugAusfuehren(s, st, new Skript([4, ...nullen(104), 0, ...nullen(104)]));
    expect(zug.schuesse[0]).toMatchObject({ vonX: 284, nachX: 81, y: 98, kanonen: [0] });
    expect(zug.schuesse[1]!.kanonen).toEqual([]);
    expect(st.zerstoert[REBELLEN]!.filter(Boolean)).toHaveLength(1);
  });

  it('Erdöltreffer: zweiter Schuss entfällt, danach folgt nur noch Zug 39', () => {
    const s = spiel(1);
    const pl = s.plantagen[0]!;
    pl.besitzer = 0;
    pl.felder[0]!.ware = 10;
    const st = rebellionStarten(s, 0, -1);
    kanonenAutomatisch(st, new Rng(5));
    const zug = zugAusfuehren(s, st, new Skript([17, 7, ...nullen(104), ...nullen(104)]));
    expect(zug.schuesse).toHaveLength(1);
    expect(st.explodiert).toBe(true);
    expect(st.zug).toBe(39);
    expect(gefechtLaeuft(st)).toBe(true);
    zugAusfuehren(s, st, new Rng(1));
    expect(gefechtLaeuft(st)).toBe(false);
  });

  it('Ein ganzes Gefecht läuft 40 Züge, jede Rebellenkanone schießt einmal', () => {
    const s = spiel(1);
    s.plantagen[0]!.besitzer = 0;
    const st = rebellionStarten(s, 0, -1);
    const rng = new Rng(11);
    kanonenAutomatisch(st, rng);
    let n = 0;
    while (gefechtLaeuft(st)) { zugAusfuehren(s, st, rng); n++; }
    expect(n).toBe(40);
    expect(st.benutzt.every(Boolean)).toBe(true);
    expect(st.naechsteEigene).toBe(20);
  });
});

describe('Spielende (0x17de6)', () => {
  it('1980: höchste Punktzahl gewinnt, Gleichstand wird ausgelost', () => {
    const s = spiel(3);
    s.datum.jahr = 1980;
    s.plantagen[0]!.besitzer = 1;
    s.plantagen[1]!.besitzer = 2;
    const e = spielergebnis(s, new Skript([0.1, 0.9]));
    expect(e.vorzeitig).toBe(false);
    expect(e.sieger).toBe(2);
  });
});
