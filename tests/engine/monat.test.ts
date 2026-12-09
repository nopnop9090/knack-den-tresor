// Spec: docs/spec/boerse.md (Monatsabschluss), docs/spec/bank.md (Zinsen, Währungsreform)
import { describe, expect, it } from 'vitest';
import { FesteFolge, Rng } from '../../src/engine/rng';
import { neuesSpiel } from '../../src/engine/spielstart';
import { kreditzinsen, kurseUndInflation, monatsabschluss, preisNeustart } from '../../src/engine/monat';
import type { Protokoll } from '../../src/engine/meldung';
import type { Spiel } from '../../src/engine/zustand';

/** Spiel mit Preisniveau 0,95 wie Referenzspiel 1. */
function referenzStart(): Spiel {
  const w: number[] = [7, 0, 0, 0, 0, 0, 0, 0, 0, 10, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 5, 1];
  for (let s = 1; s < 5; s++) w.push(0.3, 0.3, 0.1);
  w.push(1, 1, 1, 1);
  return neuesSpiel({ namen: ['ANNA'] }, new FesteFolge(w));
}

describe('Monatsabschluss Januar 1960 (Referenzspiel 1, SPIEL1_1960-02-09.TRE)', () => {
  it('Inflation 0,1785 und Faktoren 1,00/0,75/0,75/0,70 ergeben die gespeicherten Kurse', () => {
    const s = referenzStart();
    s.datum = { tag: 1, monat: 1, jahr: 1960 };
    // RANDOM(61) = 6, je Aktie RANDOM(18) = 8, 3, 3, 2, Aussetzungsprüfung je Aktie RANDOM(26), RANDOM(11), RANDOM(51), RANDOM(21)
    const rng = new FesteFolge([6, 8, 3, 3, 2, ...new Array<number>(16).fill(0)]);
    const out: Protokoll = [];
    kurseUndInflation(s, rng, out);
    const gespeichert = [4.42385645, 135.8055115, 164.566573875, 155.6672481875, 126.633207825];
    s.kurse.forEach((k, i) => expect(k).toBeCloseTo(gespeichert[i]!, 6));
    expect(s.weltpreis[0]).toBeCloseTo(167.8046453125, 6);
    expect(s.weltpreis[12]).toBeCloseTo(335.62947765, 6);
    expect(s.inflationSumme).toBeCloseTo(0.1785, 10);
    expect(s.kursVeraenderung.flat()).toEqual(
      [0.08925, 0.08925, 0.0669375, 0.0669375, 0.0669375, 0.0669375, 0.062475, 0.062475].map((x) => expect.closeTo(x, 10)),
    );
    expect(s.kursverlauf[1]).toEqual([135, 164, 155, 126]);
    expect(s.kursverlauf[0]).toEqual([124, 154, 145, 119]);
    expect(s.reisekostenTag).toBe(50);
    expect(s.transportfaktor).toBe(1.010203);
    expect(s.teuerung).toBe(1);
    expect(out.at(-1)!.text).toContain('+++ Monatsbericht +++');
  });

  it('Quartalsbeginn setzt die Quartalsveränderung zurück', () => {
    const s = referenzStart();
    s.kursVeraenderung = [[0.5, 0.5], [0.5, 0.5], [0.5, 0.5], [0.5, 0.5]];
    s.datum = { tag: 1, monat: 3, jahr: 1960 };
    kurseUndInflation(s, new FesteFolge([36, 8, 8, 8, 8, ...new Array<number>(16).fill(0)]), []);
    // Index 36 = −0,0086
    for (const v of s.kursVeraenderung) {
      expect(v[1]).toBeCloseTo(-0.0043, 6);
      expect(v[0]).toBeCloseTo(0.4957, 6);
    }
  });
});

describe('Aussetzungen (boerse.md, 0x13f46)', () => {
  it('Kurs unter 65–100 DM setzt den Verkauf aus, danach keine Kursänderung', () => {
    const s = referenzStart();
    s.kurse[1] = 90;
    s.datum.monat = 1;
    const out: Protokoll = [];
    kurseUndInflation(s, new FesteFolge([6, 8, 8, 8, 8, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]), out);
    expect(s.aussetzung).toEqual([1, 0, 0, 0]);
    expect(out[0]!.text).toBe('+++ Börsenmeldung +++\nDer Verkauf der Aktie Hanse wird ausgesetzt!');
    const kurs = s.kurse[1];
    // Nächster Monat: Inflation 0,0086 (≤ 0,1) → bleibt ausgesetzt, Kurs unverändert. RANDOM(2) wird gezogen.
    s.datum.monat = 2;
    kurseUndInflation(s, new FesteFolge([16, 8, 0, 8, 8, 8, ...new Array<number>(12).fill(0)]), []);
    expect(s.kurse[1]).toBe(kurs);
    expect(s.aussetzung[0]).toBe(1);
  });

  it('Kurs über 4.300–5.000 DM setzt den Ankauf aus; starke Deflation hebt auf', () => {
    const s = referenzStart();
    s.kurse[2] = 5001;
    s.datum.monat = 1;
    kurseUndInflation(s, new FesteFolge([16, 8, 8, 8, 8, ...new Array<number>(16).fill(0)]), []);
    expect(s.aussetzung).toEqual([0, 2, 0, 0]);
    // Index 39 = −0,4308 < −0,1 → Kurs += Kurs · f · infl, Status 0
    const vorher = s.kurse[2]!;
    const out: Protokoll = [];
    kurseUndInflation(s, new FesteFolge([39, 8, 8, 8, 8, ...new Array<number>(16).fill(0)]), out);
    expect(s.aussetzung[1]).toBe(0);
    expect(s.kurse[2]).toBeCloseTo(vorher * (1 - 0.4308), 6);
    expect(out[0]!.text).toContain('Die Aussetzung der Aktie Vermeer wird aufgehoben.');
  });
});

describe('Bank im Monatsabschluss (bank.md)', () => {
  it('10 % Zinsen auf die Kreditschuld, abgeschnitten', () => {
    const s = referenzStart();
    s.spieler[0]!.kredit = 100005;
    kreditzinsen(s);
    expect(s.spieler[0]!.kredit).toBe(110005);
  });

  it('Währungsreform: Experiment EXP_REFORM (Bargeld ÷ 4, f neu, Kurse · 0,25 · f, Summe 0)', () => {
    const s = referenzStart();
    s.inflationSumme = 5;
    s.spieler[0]!.bargeld = 25235.84;
    s.spieler[0]!.kredit = 100000;
    s.kurse = [4.42, 135.81, 164.57, 155.67, 126.63];
    s.aussetzung = [1, 1, 0, 2];
    s.datum = { tag: 1, monat: 2, jahr: 1960 };
    // f neu = 1,2 (Index 12), Inflation Index 60 = 0,6, Hanse-Faktor 1,35 (Index 15)
    const rng = new FesteFolge([12, 60, 15, 8, 8, 8, ...new Array<number>(16).fill(0)]);
    const out: Protokoll = [];
    monatsabschluss(s, rng, out);
    expect(out[0]!.text).toBe('+++ ACHTUNG +++ Währungsreform');
    expect(s.spieler[0]!.bargeld).toBeCloseTo(6308.96, 2);
    expect(s.spieler[0]!.kredit).toBe(110000);
    expect(Math.trunc(s.weltpreis[0]! * 100) / 100).toBe(241.39); // Original zeigt 241,40 (241,395 gerundet im Spielstand)
    expect(s.kurse[0]).toBeCloseTo(4.42 * 1.2 * (1 + 0.6 * 0.3), 4); // Dollar vom Basiswert 4,42 neu: 6,2587 (Original 6,26)
    expect(s.kurse[1]).toBeCloseTo(135.81 * 0.25 * 1.2 * (1 + (0.6 * 1.35) / 2), 4);
    expect(s.inflationSumme).toBeCloseTo(0.6, 10);
  });

  it('Bankenzusammenbruch bei Summe < −1: Kurse · 3, Bargeld bleibt', () => {
    const s = referenzStart();
    s.inflationSumme = -1.5;
    s.spieler[0]!.bargeld = 1000;
    s.kurse[3] = 100;
    preisNeustart(s, 3, new FesteFolge([8]));
    expect(s.kurse[3]).toBe(300);
    expect(s.spieler[0]!.bargeld).toBe(1000);
    expect(s.inflationSumme).toBe(0);
  });
});

describe('Langzeitlauf', () => {
  it('20 Jahre Monatsabschlüsse ohne ungültige Werte', () => {
    const rng = new Rng(42);
    const s = neuesSpiel({ namen: ['A', 'B'] }, rng);
    for (let m = 0; m < 240; m++) {
      s.datum.monat = (m + 1) % 12;
      monatsabschluss(s, rng, []);
      for (const k of s.kurse) expect(Number.isFinite(k)).toBe(true);
      expect(s.inflationSumme).toBeLessThanOrEqual(4.5 + 0.6658);
    }
  });
});
