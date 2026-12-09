import { describe, expect, it } from 'vitest';
import { WELTPRODUKTION, EXPORTANTEIL_LAND, LAENDER } from '../../src/engine/data';

// kaestchen() ist reine Rechnung; Import ohne DOM möglich, da statistik2.ts DOM erst beim Aufruf nutzt
import { kaestchen } from '../../src/ui/ebenen/statistik2';

describe('Statistik 2 (0x1fba4)', () => {
  it('Kästchen: bis 30 je 1 %, sonst gekreuzt je 4 %', () => {
    expect(kaestchen(0)).toEqual({ anzahl: 0, vier: false });
    expect(kaestchen(30)).toEqual({ anzahl: 30, vier: false });
    expect(kaestchen(31)).toEqual({ anzahl: 7, vier: true });
    expect(kaestchen(97)).toEqual({ anzahl: 24, vier: true });
  });
  it('Daten: Tee in Sri Lanka 97 % Export, 9 Länder je Ware', () => {
    expect(LAENDER[1]).toBe('Sri Lanka');
    expect(EXPORTANTEIL_LAND[4]![1]).toBe(97);
    expect(WELTPRODUKTION.every((r) => r.length === 9)).toBe(true);
  });
});
