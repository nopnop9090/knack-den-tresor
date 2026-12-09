/**
 * Warentransport und Zentrale (Werft). Spec: docs/spec/transport.md.
 */
import { ANZAHL_HAUPTSTAEDTE, ERDOEL } from './data';
import { div } from './gfa';
import { PLANTAGENSTADT_OFFSET } from './plantage';
import { fahrzeit } from './reisen';
import { FRACHTER, TANKER, type Schiff, type Spiel } from './zustand';

export function transportpreisJeT(spiel: Spiel, von: number, nach: number, ware: number): number {
  return (ware === ERDOEL ? 0.5 : 1) * spiel.transportfaktor * (fahrzeit(von, nach) ?? 0);
}

/** Schiffsfahrzeit in Tagen: (Fahrzeit + 2) DIV 3 + 2. */
export function schiffsfahrzeit(von: number, nach: number): number {
  return div((fahrzeit(von, nach) ?? 0) + 2, 3) + 2;
}

export function imHafen(s: Schiff): boolean {
  return s.ziel === -1 || (s.ziel < 12 && s.restTage === 0);
}

export type TransportErgebnis =
  | { ok: true; menge: number; kosten: number }
  | { ok: false; grund: 'kein-tanker' | 'kein-schiff' | 'zu-wenig-geld' | 'menge' | 'nicht-erlaubt'; differenz?: number };

/**
 * Transport einer Ware aus der aktuellen Stadt in eine Hauptstadt (`0x97ec–0x9f62`, `0x10a82`).
 * Hauptstadt: sofort ins Lager der Zielstadt. Plantagenstadt: per Schiff, nur aus dem Exportteil.
 */
export function transportieren(spiel: Spiel, spieler: number, ware: number, ziel: number, menge: number): TransportErgebnis {
  const sp = spiel.spieler[spieler]!;
  if (ziel >= ANZAHL_HAUPTSTAEDTE || ziel === sp.stadt) return { ok: false, grund: 'nicht-erlaubt' };
  if (!Number.isInteger(menge) || menge <= 0) return { ok: false, grund: 'menge' };
  const lager = sp.lager[sp.stadt]!;
  if (sp.inHauptstadt) {
    if (menge > lager[ware]!) return { ok: false, grund: 'menge' };
    const kosten = menge * transportpreisJeT(spiel, sp.stadt, ziel, ware);
    if (sp.bargeld < kosten) return { ok: false, grund: 'zu-wenig-geld', differenz: kosten - sp.bargeld };
    sp.bargeld -= kosten;
    lager[ware]! -= menge;
    sp.lager[ziel]![ware]! += menge;
    return { ok: true, menge, kosten };
  }
  const k = sp.stadt - PLANTAGENSTADT_OFFSET;
  const pl = spiel.plantagen[k]!;
  if (pl.besitzer !== spieler) return { ok: false, grund: 'nicht-erlaubt' };
  if (menge > pl.exportTeil[ware]!) return { ok: false, grund: 'menge' };
  const s = pl.schiffe[ware === ERDOEL ? TANKER : FRACHTER]!;
  if (ware === ERDOEL && s.kapazitaet === 0) return { ok: false, grund: 'kein-tanker' };
  if (!imHafen(s)) return { ok: false, grund: 'kein-schiff' };
  const m = Math.min(menge, s.kapazitaet);
  const kosten = m * transportpreisJeT(spiel, sp.stadt, ziel, ware);
  if (sp.bargeld < kosten) return { ok: false, grund: 'zu-wenig-geld', differenz: kosten - sp.bargeld };
  sp.bargeld -= kosten;
  lager[ware]! -= m;
  pl.exportTeil[ware]! -= m;
  Object.assign(s, { restTage: schiffsfahrzeit(sp.stadt, ziel), ziel: ziel + 12, ware, ladung: m });
  return { ok: true, menge: m, kosten };
}

// ---- Zentrale (0xdcc6–0xebd2) ----

export const KAPAZITAET = {
  [TANKER]: { min: 20000, max: 80000 },
  [FRACHTER]: { min: 5000, max: 45000 },
} as const;

function eigenesSchiffImHafen(spiel: Spiel, spieler: number, nr: number): Schiff {
  const sp = spiel.spieler[spieler]!;
  const pl = spiel.plantagen[sp.stadt - PLANTAGENSTADT_OFFSET];
  if (!pl || pl.besitzer !== spieler) throw new Error('Nicht die eigene Plantage');
  const s = pl.schiffe[nr]!;
  if (!imHafen(s)) throw new Error('befindet sich nicht im Hafen');
  return s;
}

export function reparaturpreisJeProzent(spiel: Spiel, nr: number): number {
  return div(2 * spiel.tagessatz, nr + 1);
}

export function reparieren(spiel: Spiel, spieler: number, nr: number, prozent: number): void {
  const s = eigenesSchiffImHafen(spiel, spieler, nr);
  const p = Math.min(prozent, 100 - s.zustand);
  spiel.spieler[spieler]!.bargeld -= p * reparaturpreisJeProzent(spiel, nr);
  s.zustand += p;
}

/** Kapazität um `tausend` · 1000 t ändern (negativ = verringern, mit Erstattung). */
export function kapazitaetAendern(spiel: Spiel, spieler: number, nr: number, tausend: number): boolean {
  const s = eigenesSchiffImHafen(spiel, spieler, nr);
  if (s.kapazitaet === 0) return false;
  const neu = s.kapazitaet + 1000 * tausend;
  const g = KAPAZITAET[nr as 0 | 1];
  if (neu < g.min || neu > g.max) return false;
  const sp = spiel.spieler[spieler]!;
  if (tausend > 0) sp.bargeld -= tausend * div(4 * spiel.tagessatz, nr + 1);
  else sp.bargeld += div(2 * spiel.tagessatz * -tausend * 1000, 1000 * (nr + 1));
  s.kapazitaet = neu;
  return true;
}

export function tankerpreis(spiel: Spiel): number {
  return 80 * spiel.tagessatz;
}

export function tankerKaufen(spiel: Spiel, spieler: number): boolean {
  const sp = spiel.spieler[spieler]!;
  const pl = spiel.plantagen[sp.stadt - PLANTAGENSTADT_OFFSET];
  if (!pl || pl.besitzer !== spieler) throw new Error('Nicht die eigene Plantage');
  const t = pl.schiffe[TANKER]!;
  if (t.kapazitaet > 0) return false;
  sp.bargeld -= tankerpreis(spiel);
  Object.assign(t, { kapazitaet: 20000, zustand: 100, ziel: -1, restTage: 0, ladung: 0, fahrtage: 0 });
  return true;
}
