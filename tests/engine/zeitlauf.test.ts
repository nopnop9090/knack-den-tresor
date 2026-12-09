// Spec: docs/spec/zeitlauf.md, docs/spec/wirtschaft.md (Ernte), docs/spec/transport.md (Schiffe)
import { describe, expect, it } from 'vitest';
import { Rng } from '../../src/engine/rng';
import { neuesSpiel } from '../../src/engine/spielstart';
import { abreisen, bleiben, ebenenwechsel } from '../../src/engine/reisen';
import { naechsterSpieler, zeitlaufDurchlaufen, type Schritt } from '../../src/engine/zeitlauf';
import { plantagenUndSchiffe } from '../../src/engine/schiffe';
import { FAHRZEIT } from '../../src/engine/data';
import { ladeTre } from './helfer';

const PARIS = 2;
const NEW_YORK = 0;

describe('Zugreihenfolge (zeitlauf.md)', () => {
  it('kleinste Restzeit ist am Zug, bei Gleichstand der kleinste Index', () => {
    const s = neuesSpiel({ namen: ['A', 'B', 'C'] }, new Rng(1));
    s.spieler[0]!.restTage = 5;
    s.spieler[1]!.restTage = 3;
    s.spieler[2]!.restTage = 3;
    expect(naechsterSpieler(s)).toBe(1);
  });

  it('A reist 2 Tage nach Paris, B ist sofort dran, nach B’s Abreise kommt A nach 2 Tagen an', () => {
    const rng = new Rng(7);
    const s = neuesSpiel({ namen: ['A', 'B'] }, rng);
    s.spieler.forEach((p) => (p.bargeld = 100000));
    abreisen(s, PARIS, rng, []);
    expect(s.spieler[0]!.bargeld).toBe(100000 - 2 * s.reisekostenTag);
    let schritte = zeitlaufDurchlaufen(s, rng);
    expect(s.amZug).toBe(1);
    expect(s.datum).toEqual({ tag: 1, monat: 0, jahr: 1960 });
    expect(schritte.at(-1)).toMatchObject({ typ: 'ankunft', spieler: 1 });
    abreisen(s, NEW_YORK, rng, []);
    schritte = zeitlaufDurchlaufen(s, rng);
    expect(s.amZug).toBe(0);
    expect(s.spieler[0]!.stadt).toBe(PARIS);
    expect(s.datum).toEqual({ tag: 3, monat: 0, jahr: 1960 });
    expect(s.spieler[1]!.restTage).toBe(12);
  });

  it('Auktionen verfallen, während der Spieler am Zug unterwegs ist', () => {
    const rng = new Rng(3);
    const s = neuesSpiel({ namen: ['A'] }, rng);
    s.spieler[0]!.bargeld = 100000;
    abreisen(s, NEW_YORK, rng, []); // 14 Tage, Ankunft 15. Jan.
    zeitlaufDurchlaufen(s, rng);
    // 5., 7., 11. Jan. verfallen; die Auktion am 15. Jan. (Ankunftstag) bleibt
    expect(s.auktionen[0]!.datum).toEqual({ tag: 15, monat: 0, jahr: 1960 });
    for (let i = 1; i < 4; i++) {
      const a = s.auktionen[i - 1]!.datum, b = s.auktionen[i]!.datum;
      expect(b.jahr * 400 + b.monat * 32 + b.tag).toBeGreaterThan(a.jahr * 400 + a.monat * 32 + a.tag);
    }
  });

  it('Monatswechsel: Kurse ändern sich, Reisekosten je Tag werden 50', () => {
    const rng = new Rng(11);
    const s = neuesSpiel({ namen: ['A'] }, rng);
    const kurs = s.kurse[1];
    bleiben(s, 40, rng, []);
    const schritte = zeitlaufDurchlaufen(s, rng);
    expect(s.datum).toEqual({ tag: 10, monat: 1, jahr: 1960 });
    expect(s.kurse[1]).not.toBe(kurs);
    expect(s.reisekostenTag).toBeGreaterThanOrEqual(50);
    expect(schritte.some((x: Schritt) => x.typ === 'meldung' && x.meldung.text.startsWith('+++ Monatsbericht +++'))).toBe(true);
  });
});

describe('Ebenenwechsel-Grenze (zeitlauf.md, bildschirme.md)', () => {
  it('trifft nur das Bleiben unter 11 Tagen', () => {
    const rng = new Rng(5);
    const s = neuesSpiel({ namen: ['A'] }, rng);
    s.spieler[0]!.bargeld = 100000;
    for (let i = 0; i < 8; i++) ebenenwechsel(s);
    const out: never[] = [];
    const r = bleiben(s, 3, rng, out);
    expect(r).toMatchObject({ art: 'bleiben', strafzeit: true });
    expect(r.tage).toBeGreaterThanOrEqual(11);
    expect(r.tage).toBeLessThanOrEqual(20);
    const s2 = neuesSpiel({ namen: ['A'] }, rng);
    s2.spieler[0]!.bargeld = 100000;
    for (let i = 0; i < 8; i++) ebenenwechsel(s2);
    expect(abreisen(s2, PARIS, rng, [])).toMatchObject({ art: 'reise', tage: 2 });
  });

  it('ohne Geld für die Reise: zurück, 0 Tage', () => {
    const rng = new Rng(5);
    const s = neuesSpiel({ namen: ['A'] }, rng);
    s.spieler[0]!.bargeld = 10;
    expect(abreisen(s, NEW_YORK, rng, [])).toMatchObject({ art: 'bleiben', tage: 0 });
    expect(s.spieler[0]!.bargeld).toBe(10);
  });
});

describe('Ernte bei Ankunft (Experiment EXP_ERNTE_COLOMBO, wirtschaft.md)', () => {
  it('CLAUDE reist Tokio → Colombo (12 Tage), 112 Tage seit letztem Besuch', () => {
    const s = ladeTre('EXP_ERNTE_COLOMBO.TRE');
    const rng = new Rng(1);
    expect(s.amZug).toBe(1);
    const bargeld = s.spieler[1]!.bargeld;
    abreisen(s, 7, rng, []);
    const schritte = zeitlaufDurchlaufen(s, rng);
    const ankunft = schritte.at(-1)!;
    expect(ankunft).toMatchObject({ typ: 'ankunft', spieler: 1, lohn: 44800 + 67200 + 56000 });
    if (ankunft.typ !== 'ankunft') throw new Error();
    expect(ankunft.ernte!.map((e) => e.menge)).toEqual([1473, 5862, 5365]);
    const lager = s.spieler[1]!.lager[7]!;
    expect([lager[4], lager[6], lager[9]]).toEqual([1473, 5862, 5365]);
    // Exportanteil Colombo (Sri Lanka): Tee 97 %, Reis 3 %, Kautschuk 97 %
    expect(s.plantagen[1]!.exportTeil[4]).toBe(Math.trunc((1473 * 97) / 100));
    expect(s.spieler[1]!.bargeld).toBeCloseTo(bargeld - 12 * 50 - 168000, 6);
  });
});

describe('Schiffe (transport.md)', () => {
  it('Ankunft mit 80 % Zustand liefert 80 % der Ladung, Rückfahrt mit Überzahl', () => {
    const rng = new Rng(2);
    const s = neuesSpiel({ namen: ['A'] }, rng);
    const k = s.plantagen.findIndex((p) => p.besitzer === 0);
    const sch = s.plantagen[k]!.schiffe[1]!;
    Object.assign(sch, { ziel: 12 + NEW_YORK, restTage: 3, ladung: 1000, ware: 2, zustand: 80, fahrtage: 0 });
    plantagenUndSchiffe(s, 5, rng);
    expect(s.spieler[0]!.lager[NEW_YORK]![2]).toBe(800);
    const r = (FAHRZEIT[NEW_YORK]![k + 6]! + 2) / 3 + 2 - 2;
    if (r <= 0) expect(sch.ziel).toBe(-1);
    else {
      expect(sch.ziel).toBe(k);
      expect(sch.restTage).toBe(Math.trunc(r));
    }
  });

  it('Eigenheit: Überzahl 0 → Schiff bleibt einen Zeitlauf im Zielhafen', () => {
    const rng = new Rng(2);
    const s = neuesSpiel({ namen: ['A'] }, rng);
    const k = s.plantagen.findIndex((p) => p.besitzer === 0);
    const sch = s.plantagen[k]!.schiffe[1]!;
    Object.assign(sch, { ziel: 12 + NEW_YORK, restTage: 3, ladung: 500, ware: 2, zustand: 100 });
    plantagenUndSchiffe(s, 3, rng);
    expect(sch).toMatchObject({ ziel: 12 + NEW_YORK, restTage: 0, ladung: 0 });
    plantagenUndSchiffe(s, 1, rng);
    expect(sch.ziel === k || sch.ziel === -1).toBe(true);
  });

  it('alle 21 Fahrtage verliert ein Schiff 2–4 %, mit Wartungsvertrag wird es bezahlt repariert', () => {
    const rng = new Rng(4);
    const s = neuesSpiel({ namen: ['A'], wartungsvertrag: [true] }, rng);
    s.tagessatz = 5000;
    const k = s.plantagen.findIndex((p) => p.besitzer === 0);
    const sch = s.plantagen[k]!.schiffe[1]!;
    Object.assign(sch, { ziel: 12 + NEW_YORK, restTage: 100, fahrtage: 20 });
    const geld = s.spieler[0]!.bargeld;
    plantagenUndSchiffe(s, 1, rng);
    expect(sch.zustand).toBe(100);
    expect(sch.fahrtage).toBe(0);
    const kosten = geld - s.spieler[0]!.bargeld;
    expect([2, 3, 4].map((v) => v * 5000 * 1.1)).toContainEqual(expect.closeTo(kosten, 6));
  });
});

describe('Langzeitlauf', () => {
  it('20 Jahre zufällige Reisen bis zum Spielende ohne Fehler', () => {
    const rng = new Rng(2026);
    const s = neuesSpiel({ namen: ['A', 'B', 'C'] }, rng);
    let zuege = 0;
    while (!s.beendet && zuege < 5000) {
      const sp = s.spieler[s.amZug]!;
      sp.bargeld = Math.max(sp.bargeld, 1e6);
      const ziele = [...Array(18).keys()].filter((c) => c !== sp.stadt && FAHRZEIT[sp.stadt]![c]! > 0);
      abreisen(s, ziele[rng.random(ziele.length)]!, rng, []);
      zeitlaufDurchlaufen(s, rng);
      zuege++;
    }
    expect(s.beendet).toBe(true);
    expect(s.datum.jahr).toBe(1980);
  });
});
