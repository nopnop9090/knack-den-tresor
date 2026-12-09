/**
 * Bank: Aktienhandel, Kredit, Überweisung. Spec: docs/spec/boerse.md (Handel), docs/spec/bank.md.
 */
import { MAX_KREDIT } from './monat';
import { trunc } from './gfa';
import type { Spiel } from './zustand';

export const MAX_AKTIEN = 600_000;

/** Status der Aktie s (0 normal, 1 kein Kauf, 2 kein Verkauf). Der Dollar hat immer 0. */
export function aktienStatus(spiel: Spiel, s: number): number {
  return s === 0 ? 0 : spiel.aussetzung[s - 1]!;
}

export function aktienKaufen(spiel: Spiel, spieler: number, s: number, n: number): boolean {
  const sp = spiel.spieler[spieler]!;
  if (!Number.isInteger(n) || n <= 0) return false;
  if (aktienStatus(spiel, s) === 1 || sp.aktien[s]! + n > MAX_AKTIEN) return false;
  sp.aktien[s]! += n;
  sp.bargeld -= n * spiel.kurse[s]!;
  return true;
}

export function aktienVerkaufen(spiel: Spiel, spieler: number, s: number, n: number): boolean {
  const sp = spiel.spieler[spieler]!;
  if (!Number.isInteger(n) || n <= 0) return false;
  if (aktienStatus(spiel, s) === 2 || n > sp.aktien[s]!) return false;
  sp.aktien[s]! -= n;
  sp.bargeld += n * spiel.kurse[s]!;
  return true;
}

/** Wert aller Aktien des Spielers. */
export function aktienwert(spiel: Spiel, spieler: number): number {
  return spiel.spieler[spieler]!.aktien.reduce((s, n, i) => s + n * spiel.kurse[i]!, 0);
}

/** Kredit aufnehmen: Bargeld + x, Schulden + TRUNC(1,1 · x), Schulden höchstens 2.000.000 DM. */
export function kreditAufnehmen(spiel: Spiel, spieler: number, x: number): boolean {
  const sp = spiel.spieler[spieler]!;
  if (!Number.isInteger(x) || x <= 0) return false;
  const neu = sp.kredit + trunc(1.1 * x);
  if (neu > MAX_KREDIT) return false;
  sp.kredit = neu;
  sp.bargeld += x;
  return true;
}

export function kreditTilgen(spiel: Spiel, spieler: number, x: number): boolean {
  const sp = spiel.spieler[spieler]!;
  if (!Number.isInteger(x) || x <= 0 || x > sp.kredit) return false;
  sp.kredit -= x;
  sp.bargeld -= x;
  return true;
}

/** Überweisung („Wechsel“): sofort x an den Empfänger, Forderung 110 % bis zum Jahresende. */
export function ueberweisen(spiel: Spiel, sender: number, empfaenger: number, x: number): boolean {
  if (sender === empfaenger || !Number.isInteger(x) || x <= 0) return false;
  const s = spiel.spieler[sender]!;
  const e = spiel.spieler[empfaenger];
  if (!e) return false;
  s.bargeld -= x;
  e.bargeld += x;
  s.wechsel[empfaenger]! += trunc(1.1 * x);
  return true;
}

/** Jahreszahlungen (bank.md, 0x1787c–0x17958): Restschuld, Wechsel zu 110 % zurück. */
export function jahreszahlungen(spiel: Spiel): void {
  spiel.spieler.forEach((sp) => {
    sp.bargeld -= sp.kredit;
    sp.kredit = 0;
  });
  spiel.spieler.forEach((s) => {
    s.wechsel.forEach((betrag, j) => {
      if (betrag === 0) return;
      s.bargeld += betrag;
      spiel.spieler[j]!.bargeld -= betrag;
      s.wechsel[j] = 0;
    });
  });
}
