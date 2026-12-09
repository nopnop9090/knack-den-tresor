// Spec: docs/original/SAVEGAME.md, docs/spec/bank.md (Währungsreform im Emulator geprüft)
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { atariText, leseTre } from '../../src/engine/tre';
import { monatsabschluss } from '../../src/engine/monat';
import { FesteFolge } from '../../src/engine/rng';
import type { Protokoll } from '../../src/engine/meldung';

export function ladeTre(name: string) {
  return leseTre(atariText(readFileSync(new URL(`../../docs/original/savegames/${name}`, import.meta.url))));
}

describe('Original-Spielstände einlesen', () => {
  it('SPIEL1_1960-02-09.TRE', () => {
    const s = ladeTre('SPIEL1_1960-02-09.TRE');
    expect(s.spieler.map((p) => p.name)).toEqual(['ANNA', 'CLAUDE']);
    expect(s.datum).toEqual({ tag: 9, monat: 1, jahr: 1960 });
    expect(s.preisniveau).toBeCloseTo(0.95, 9);
    expect(s.spieler[1]!.bargeld).toBeCloseTo(25235.836722, 6);
    expect(s.spieler[0]!.aktien).toEqual([84250, 865, 188, 325, 290]);
    expect(s.plantagen[1]!.besitzer).toBe(1);
    expect(s.plantagen[1]!.schiffe[1]!.kapazitaet).toBe(5000);
    expect(s.plantagen[10]!.besitzer).toBe(0);
    expect(s.grundpreis[29]).toBe(85668);
    expect(s.auktionen[3]!.datum).toEqual({ tag: 12, monat: 2, jahr: 1960 });
    expect(s.termingeschaefte[0]).toMatchObject({ ware: 3, stadt: 1 });
  });

  it('Währungsreform: EXP_REFORM_VORHER → Monatsabschluss → EXP_REFORM_NACHHER', () => {
    const vor = ladeTre('EXP_REFORM_VORHER.TRE');
    const nach = ladeTre('EXP_REFORM_NACHHER.TRE');
    vor.datum = { ...nach.datum, tag: 1 };
    // f neu = 1,2 (Index 12), Inflation 0,6 (Index 60), Faktoren der Aktien 1–4 aus den Kursen von NACHHER rückgerechnet
    const faktoren = [1, 2, 3, 4].map((i) => {
      const k0 = vor.kurse[i]! * 0.25 * 1.2;
      return ((nach.kurse[i]! / k0 - 1) * 2) / 0.6;
    });
    const idx = faktoren.map((f) => [0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 0.9, 0.95, 1, 1.05, 1.1, 1.15, 1.2, 1.25, 1.3, 1.35, 1.4, 1.5].findIndex((t) => Math.abs(t - f) < 1e-6));
    expect(idx.every((i) => i >= 0)).toBe(true);
    // Aussetzungsprüfung: alle 4 Aktien fallen unter 100 DM → je RANDOM(26), RANDOM(11) = 0
    const rng = new FesteFolge([12, 60, ...idx, 0, 0, 0, 0, 0, 0, 0, 0]);
    const out: Protokoll = [];
    monatsabschluss(vor, rng, out);
    expect(out[0]!.text).toBe('+++ ACHTUNG +++ Währungsreform');
    vor.spieler.forEach((p, i) => {
      expect(p.bargeld).toBeCloseTo(nach.spieler[i]!.bargeld, 4);
      expect(p.kredit).toBe(nach.spieler[i]!.kredit);
    });
    vor.kurse.forEach((k, i) => expect(k).toBeCloseTo(nach.kurse[i]!, 6));
    vor.weltpreis.forEach((p, i) => expect(p).toBeCloseTo(nach.weltpreis[i]!, 6));
    vor.kursVeraenderung.flat().forEach((x, i) => expect(x).toBeCloseTo(nach.kursVeraenderung.flat()[i]!, 9));
    expect(vor.aussetzung).toEqual(nach.aussetzung);
    expect(vor.inflationSumme).toBeCloseTo(nach.inflationSumme, 10);
    expect(vor.transportfaktor).toBeCloseTo(nach.transportfaktor, 6);
    expect(vor.reisekostenTag).toBe(nach.reisekostenTag);
    expect(vor.preisniveau).toBeCloseTo(nach.preisniveau, 9);
  });
});
