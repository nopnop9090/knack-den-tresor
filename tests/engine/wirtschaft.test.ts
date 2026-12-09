// Spec: docs/spec/plantage.md, docs/spec/transport.md, docs/spec/boerse.md (Handel), docs/spec/bank.md
import { describe, expect, it } from 'vitest';
import { FesteFolge, Rng } from '../../src/engine/rng';
import { neuesSpiel } from '../../src/engine/spielstart';
import { anbauen, anbaupreis, bracheLaeuft, landreform, plantageKaufen, verkaufen, verkaufspreis } from '../../src/engine/plantage';
import { kapazitaetAendern, reparieren, tankerKaufen, tankerpreis, transportieren, transportpreisJeT } from '../../src/engine/transport';
import { aktienKaufbar, aktienKaufen, aktienVerkaufen, jahreszahlungen, kreditAufnehmen, ueberweisen } from '../../src/engine/bank';
import { plantagenUndSchiffe } from '../../src/engine/schiffe';
import type { Spiel } from '../../src/engine/zustand';

const ATLANTA = 16;
const NEW_YORK = 0;

/** Ein Spieler, f = 0,95, Plantage Atlanta (k = 10), wie Referenzspiel 1. */
function referenz(): Spiel {
  const w: number[] = [7, 0, 0, 0, 0, 0, 0, 0, 0, 10, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 5, 1];
  for (let s = 1; s < 5; s++) w.push(0.3, 0.3, 0.1);
  w.push(1, 1, 1, 1);
  const s = neuesSpiel({ namen: ['ANNA'] }, new FesteFolge(w));
  const sp = s.spieler[0]!;
  sp.stadt = ATLANTA;
  sp.ziel = ATLANTA;
  sp.inHauptstadt = false;
  sp.bargeld = 1e7;
  return s;
}

describe('Markt (wirtschaft.md, BEOBACHTUNGEN 19.1.1960)', () => {
  it('Inlandspreise Atlanta = Weltpreis · 0,3, Anzeige abgeschnitten', () => {
    const s = referenz();
    const beobachtet = [47.38, 76.08, 46.38, 59.63, 76.97, 28.25, 24.37, 25.63, 35.58, 28.46, 18.03, 25.61, 94.76];
    beobachtet.forEach((p, w) => expect(Math.trunc(verkaufspreis(s, w, false) * 100) / 100).toBe(p));
  });

  it('Verkauf nimmt zuerst den Inlandsteil, dann den Exportteil', () => {
    const s = referenz();
    const pl = s.plantagen[10]!;
    s.spieler[0]!.lager[ATLANTA]![0] = 1000;
    pl.inlandTeil[0] = 300;
    pl.exportTeil[0] = 700;
    verkaufen(s, 0, 0, 500);
    expect(pl.inlandTeil[0]).toBe(0);
    expect(pl.exportTeil[0]).toBe(500);
  });
});

describe('Plantage (plantage.md)', () => {
  it('An-/Abbaupreise wie auf der Informationsseite (Kauf je ha abgeschnitten)', () => {
    const s = referenz();
    expect(anbaupreis(s, 0, 0)).toBe(40 * 473); // Info zeigt 18.952 (ohne Abschneiden je ha)
    expect(anbaupreis(s, 4, 10)).toBe(25 * 57202); // Info 1.430.056
    expect(anbaupreis(s, 5, 12)).toBe(30 * 57202); // Info 1.716.067, alle Bodenschätze gleich teuer
  });

  it('Anbau nur auf passendem, leerem Feld; Wachstum beginnt bei 1', () => {
    const s = referenz();
    expect(anbauen(s, 0, 4, 0)).toBe('falsches-feld');
    expect(anbauen(s, 0, 0, 10)).toBe('falsches-feld');
    expect(anbauen(s, 0, 0, 0)).toBe('ok');
    expect(s.plantagen[10]!.felder[0]).toEqual({ ware: 0, zaehler: 1 });
    expect(anbauen(s, 0, 0, 1)).toBe('reform-noetig');
    // Zu wenig Bargeld: wie im Original trotzdem möglich, Bargeld wird negativ (plantage.md)
    s.spieler[0]!.bargeld = 0;
    expect(anbauen(s, 0, 1, 1)).toBe('ok');
    expect(s.spieler[0]!.bargeld).toBeLessThan(0);
  });

  it('Landreform: Brache anteilig zur Wachstumszeit, danach wieder Anbau', () => {
    const s = referenz();
    anbauen(s, 0, 0, 0);
    const f = s.plantagen[10]!.felder[0]!;
    f.zaehler = 273; // halbe Anbauzeit
    landreform(s, 0, 0);
    expect(f).toEqual({ ware: -1, zaehler: -Math.trunc(((546 - 273) * 182) / 546) });
    expect(bracheLaeuft(s, 10, 0)).toBe(true);
    plantagenUndSchiffe(s, 91, new Rng(1));
    expect(f.zaehler).toBe(-91 - 91);
    expect(bracheLaeuft(s, 10, 0)).toBe(false);
    anbauen(s, 0, 0, 2);
    expect(f.zaehler).toBe(1);
  });

  it('volle Anbauzeit: Brache −1, Abbaufeld: sofort frei', () => {
    const s = referenz();
    anbauen(s, 0, 0, 0);
    s.plantagen[10]!.felder[0]!.zaehler = 600;
    landreform(s, 0, 0);
    expect(s.plantagen[10]!.felder[0]!.zaehler).toBe(-1);
    anbauen(s, 0, 4, 10);
    s.plantagen[10]!.felder[4]!.zaehler = 100;
    landreform(s, 0, 4);
    expect(s.plantagen[10]!.felder[4]!.zaehler).toBe(0);
  });

  it('Eigenheit: Anbau während der Brache bleibt stecken (DEV-007)', () => {
    const s = referenz();
    s.plantagen[10]!.felder[1]!.zaehler = -50;
    anbauen(s, 0, 1, 0);
    plantagenUndSchiffe(s, 500, new Rng(1));
    expect(s.plantagen[10]!.felder[1]!.zaehler).toBe(-50);
  });

  it('Kauf einer freien Plantage ohne Geldprüfung', () => {
    const s = referenz();
    s.plantagen[10]!.besitzer = -1;
    s.plantagenpreis = 2_000_000;
    s.spieler[0]!.bargeld = 1000;
    plantageKaufen(s, 0, true);
    expect(s.plantagen[10]!.besitzer).toBe(0);
    expect(s.plantagen[10]!.wartungsvertrag).toBe(true);
    expect(s.spieler[0]!.bargeld).toBe(1000 - 2_000_000);
  });
});

describe('Transport und Zentrale (transport.md)', () => {
  it('Transportpreis Atlanta → New York im Januar 1960: 2,87 DM/t', () => {
    const s = referenz();
    expect(Math.trunc(transportpreisJeT(s, ATLANTA, NEW_YORK, 0) * 100) / 100).toBe(2.87);
    expect(transportpreisJeT(s, ATLANTA, NEW_YORK, 10)).toBeCloseTo(transportpreisJeT(s, ATLANTA, NEW_YORK, 0) / 2, 9);
  });

  it('Schiff: Menge auf Kapazität gekürzt, Fahrzeit (3+2) DIV 3 + 2 = 3', () => {
    const s = referenz();
    const pl = s.plantagen[10]!;
    s.spieler[0]!.lager[ATLANTA]![0] = 8000;
    pl.exportTeil[0] = 8000;
    const r = transportieren(s, 0, 0, NEW_YORK, 8000);
    expect(r).toMatchObject({ ok: true, menge: 5000 });
    expect(pl.schiffe[1]).toMatchObject({ ziel: 12, restTage: 3, ladung: 5000, ware: 0 });
    expect(pl.exportTeil[0]).toBe(3000);
    expect(transportieren(s, 0, 0, NEW_YORK, 1000)).toMatchObject({ ok: false, grund: 'kein-schiff' });
    pl.exportTeil[10] = 100;
    expect(transportieren(s, 0, 10, NEW_YORK, 1)).toMatchObject({ ok: false, grund: 'kein-tanker' });
  });

  it('Werftpreise bei Tagessatz 4.300: Tanker 344.000, Frachter +1000 t 8.600', () => {
    const s = referenz();
    s.tagessatz = 4300;
    expect(tankerpreis(s)).toBe(344000);
    const geld = s.spieler[0]!.bargeld;
    expect(kapazitaetAendern(s, 0, 1, 1)).toBe(true);
    expect(geld - s.spieler[0]!.bargeld).toBe(8600);
    expect(kapazitaetAendern(s, 0, 1, -1)).toBe(true);
    expect(geld - s.spieler[0]!.bargeld).toBe(8600 - 4300);
    expect(kapazitaetAendern(s, 0, 1, -1)).toBe(false); // min 5.000 t
    expect(tankerKaufen(s, 0)).toBe(true);
    expect(tankerKaufen(s, 0)).toBe(false);
    s.plantagen[10]!.schiffe[0]!.zustand = 90;
    const g2 = s.spieler[0]!.bargeld;
    reparieren(s, 0, 0, 50);
    expect(s.plantagen[10]!.schiffe[0]!.zustand).toBe(100);
    expect(g2 - s.spieler[0]!.bargeld).toBe(10 * 2 * 4300);
  });
});

describe('Bank (boerse.md, bank.md)', () => {
  it('Aktienkauf höchstens TRUNC(Bargeld / Kurs), bei Bargeld ≤ 0 gar nicht (0x1e370)', () => {
    const s = neuesSpiel({ namen: ['A'] }, new Rng(4));
    s.kurse[1] = 100;
    s.spieler[0]!.bargeld = 1050;
    expect(aktienKaufbar(s, 0, 1)).toBe(10);
    s.spieler[0]!.bargeld = -5;
    expect(aktienKaufbar(s, 0, 1)).toBe(0);
  });

  it('Status 1 sperrt den Kauf, Status 2 den Verkauf; Höchstbestand 600.000', () => {
    const s = referenz();
    s.aussetzung = [1, 2, 0, 0];
    expect(aktienKaufen(s, 0, 1, 10)).toBe(false);
    expect(aktienVerkaufen(s, 0, 1, 10)).toBe(true);
    expect(aktienKaufen(s, 0, 2, 10)).toBe(true);
    expect(aktienVerkaufen(s, 0, 2, 10)).toBe(false);
    expect(aktienKaufen(s, 0, 3, 600_000)).toBe(false);
  });

  it('Kredit + 10 %, Grenze 2 Mio.; Wechsel 110 % am Jahresende', () => {
    const s = neuesSpiel({ namen: ['A', 'B'] }, new Rng(9));
    const [a, b] = s.spieler as [typeof s.spieler[0], typeof s.spieler[0]];
    a.bargeld = 0;
    b.bargeld = 0;
    expect(kreditAufnehmen(s, 0, 100000)).toBe(true);
    expect(a.kredit).toBe(110000);
    expect(kreditAufnehmen(s, 0, 1_800_000)).toBe(false); // 110.000 + 1.980.000 > 2 Mio.
    expect(ueberweisen(s, 0, 1, 50000)).toBe(true);
    expect([a.bargeld, b.bargeld]).toEqual([50000, 50000]);
    jahreszahlungen(s);
    expect(a.bargeld).toBe(50000 - 110000 + 55000);
    expect(b.bargeld).toBe(50000 - 55000);
    expect(a.kredit).toBe(0);
  });
});
