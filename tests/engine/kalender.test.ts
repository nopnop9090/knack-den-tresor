// Spec: docs/spec/spielstart.md, docs/spec/auktion.md (Schaltjahre), data/kalender.json
import { describe, expect, it } from 'vitest';
import { STARTDATUM, formatLang, naechsterTag, parseKurz, tageImMonat, tagesnummer, wochentag } from '../../src/engine/kalender';

describe('Kalender', () => {
  it('Spielstart ist Freitag, 1. Jan. 1960', () => {
    expect(formatLang(STARTDATUM)).toBe('Freitag, 1. Jan. 1960');
  });
  it('Februar hat in Schaltjahren 29 Tage', () => {
    for (const j of [1960, 1964, 1968, 1972, 1976]) expect(tageImMonat(1, j)).toBe(29);
    expect(tageImMonat(1, 1961)).toBe(28);
  });
  it('Jahreswechsel und Monatswechsel', () => {
    expect(naechsterTag({ tag: 31, monat: 11, jahr: 1960 })).toEqual({ tag: 1, monat: 0, jahr: 1961 });
    expect(naechsterTag({ tag: 28, monat: 1, jahr: 1960 })).toEqual({ tag: 29, monat: 1, jahr: 1960 });
    expect(naechsterTag({ tag: 28, monat: 1, jahr: 1961 })).toEqual({ tag: 1, monat: 2, jahr: 1961 });
  });
  it('Wochentage stimmen mit dem echten Kalender überein (1960–1979)', () => {
    for (let n = 0, d = { ...STARTDATUM }; d.jahr < 1980; n++, d = naechsterTag(d)) {
      expect(tagesnummer(d)).toBe(n);
      const js = new Date(Date.UTC(d.jahr, d.monat, d.tag)).getUTCDay(); // 0 = Sonntag
      expect(wochentag(d)).toBe((js + 6) % 7);
    }
  });
  it('liest das Datumsformat des Auktionskalenders', () => {
    expect(parseKurz('12. Mär. 1960')).toEqual({ tag: 12, monat: 2, jahr: 1960 });
    expect(parseKurz('5. Jan. 1960')).toEqual({ tag: 5, monat: 0, jahr: 1960 });
  });
});
