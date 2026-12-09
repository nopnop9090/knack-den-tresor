// Spec: docs/spec/spielstart.md, docs/spec/wirtschaft.md (Startwerte), docs/spec/tresor.md
import { describe, expect, it } from 'vitest';
import { FesteFolge, Rng } from '../../src/engine/rng';
import { LONDON, neuesSpiel, plantageVon } from '../../src/engine/spielstart';
import { formatKurz } from '../../src/engine/kalender';
import { gfaKonstante } from '../../src/engine/gfa';

describe('Spielstart: globale Startwerte (wirtschaft.md)', () => {
  // Referenzspiel 1 hatte f = 0,95 (Index 7 der Preisniveau-Tabelle).
  const folge = (): FesteFolge => {
    const w: number[] = [7];
    for (let e = 0; e < 8; e++) w.push(3); // Tresor
    w.push(10, 0.5, 0.5, 0.5); // Plantage Atlanta, Bargeld
    w.push(0.5, 0.5, 0.5, 5, 1); // Dollar 500 · 10 · 5 = 25000
    for (let s = 1; s < 5; s++) w.push(0.3, 0.3, 0.1);
    w.push(1, 1, 1, 1); // RANDOM(14) ≠ 0, dreimal kein Bild
    return new FesteFolge(w);
  };

  it('Preisniveau 0,95 ergibt die Startwerte von Referenzspiel 1', () => {
    const s = neuesSpiel({ namen: ['ANNA'] }, folge());
    expect(s.grundpreis[0]).toBe(75999); // Spielstand: 75999 (GFA-Fließkomma)
    expect(s.reisekostenTag).toBe(47);
    expect(s.kurse.map((k) => Math.trunc(k * 100) / 100)).toEqual([4.19, 124.67, 154.24, 145.9, 119.18]);
    expect(Math.trunc(s.weltpreis[0]! * 100) / 100).toBe(157.93); // 166,25 · 0,95 = 157,9375
    expect(250 / s.preisniveau).toBeCloseTo(263.1578947368, 6);
  });

  it('Startort, Datum, Auktions- und Terminkalender', () => {
    const s = neuesSpiel({ namen: ['ANNA'] }, folge());
    expect(s.spieler[0]!.stadt).toBe(LONDON);
    expect(formatKurz(s.datum)).toBe('1. Jan. 1960');
    expect(s.auktionen.map((a) => [a.bild, a.stadt, formatKurz(a.datum), a.startpreis])).toEqual([
      [9, 0, '5. Jan. 1960', 80000],
      [9, 5, '7. Jan. 1960', 80000],
      [9, 3, '11. Jan. 1960', 80000],
      [9, 4, '15. Jan. 1960', 80000],
    ]);
    // SPIEL1_1960-02-09.TRE Zeilen 383–387
    expect(s.termingeschaefte.map((t) => [t.preis, t.datum.tag, t.datum.monat, t.datum.jahr, t.ware, t.stadt])).toEqual([
      [0, 5, 2, 1960, 3, 1],
      [0, 10, 2, 1960, 4, 2],
      [0, 15, 2, 1960, 1, 4],
      [0, 20, 2, 1960, 12, 0],
      [0, 25, 2, 1960, 5, 3],
    ]);
  });

  it('Startkapital nach den Formeln', () => {
    const s = neuesSpiel({ namen: ['ANNA'] }, folge());
    const sp = s.spieler[0]!;
    expect(plantageVon(s, 0)).toEqual([10]);
    expect(s.plantagen[10]!.schiffe[1]!.kapazitaet).toBe(5000);
    expect(s.plantagen[10]!.schiffe[0]!.kapazitaet).toBe(0);
    expect(sp.bargeld).toBeCloseTo(0.7 * 50000 + 10000, 6);
    expect(sp.aktien).toEqual([25000, 500, 500, 500, 500]);
    expect(sp.tresor).toEqual([3, 3, 3, 3, 3, 3, 3, 3]);
    expect(sp.bilder.every((b) => b.stadt === -1)).toBe(true);
  });
});

describe('Spielstart: Zufallsläufe (spielstart.md)', () => {
  it('hält die Regeln über viele Startwerte ein', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const s = neuesSpiel({ namen: ['A', 'B', 'C', 'D'] }, new Rng(seed));
      const ks = s.spieler.map((_, i) => plantageVon(s, i));
      for (const k of ks) {
        expect(k).toHaveLength(1);
        expect([0, 2, 5, 7]).not.toContain(k[0]);
      }
      for (const sp of s.spieler) {
        expect(sp.bargeld).toBeGreaterThanOrEqual(10000);
        expect(sp.bargeld).toBeLessThan(10000 + 2.2 * 50000);
        for (let a = 1; a < 5; a++) expect(sp.aktien[a]).toBeLessThan(2000);
        const bilder = sp.bilder.flatMap((b, i) => (b.stadt >= 0 ? [i] : []));
        for (const b of bilder) {
          expect(b).toBeGreaterThanOrEqual(5); // nie Klasse Langmaack
          expect(b).toBeLessThan(40); // nur Originale
          expect(sp.bilder[b]!.wert).toBeGreaterThanOrEqual(8000);
          expect(sp.bilder[b]!.wert).toBeLessThan(168000);
        }
        expect(sp.tresorBekannt.filter(Boolean).length).toBeLessThanOrEqual(1);
      }
    }
  });

  it('lehnt ungültige Namen und Parameter ab', () => {
    expect(() => neuesSpiel({ namen: [] }, new Rng(1))).toThrow();
    expect(() => neuesSpiel({ namen: ['ZEHNZEICHEN'] }, new Rng(1))).toThrow();
    expect(() => neuesSpiel({ namen: ['A'], parameter: { ebenenwechsel: 3 } }, new Rng(1))).toThrow();
  });
});

describe('GFA-Konstanten', () => {
  it('schneidet die Mantisse ab statt zu runden', () => {
    expect(Math.trunc(80000 * gfaKonstante(0.95))).toBe(75999);
    expect(Math.trunc(80000 * gfaKonstante(1))).toBe(80000);
    expect(gfaKonstante(0.5)).toBe(0.5);
  });
});
