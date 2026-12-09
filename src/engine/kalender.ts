/**
 * Kalender. Spec: docs/spec/spielstart.md (Start Freitag, 1. Jan. 1960), docs/spec/auktion.md (Schaltjahre),
 * Daten: Wochentage und Monatslängen `[DATA:183–213]` (data/kalender.json).
 */
import { MONATE, WOCHENTAGE } from './data';

export interface Datum {
  /** 1 … 31 */
  tag: number;
  /** 0 = Januar … 11 = Dezember (wie `V_7bac` im Original) */
  monat: number;
  jahr: number;
}

export const STARTDATUM: Readonly<Datum> = { tag: 1, monat: 0, jahr: 1960 };
/** Das Spiel endet beim Jahreswechsel auf dieses Jahr (jahreswechsel.md). */
export const ENDJAHR = 1980;

/** Schaltjahre im Spielzeitraum: 1960, 1964, 1968, 1972, 1976 (Februar 29 Tage). */
export function istSchaltjahr(jahr: number): boolean {
  return jahr % 4 === 0;
}

export function tageImMonat(monat: number, jahr: number): number {
  const t = MONATE[monat]!.tage;
  return monat === 1 && istSchaltjahr(jahr) ? t + 1 : t;
}

export function istMonatsletzter(d: Datum): boolean {
  return d.tag === tageImMonat(d.monat, d.jahr);
}

/** Ein Tag weiter (neues Objekt). */
export function naechsterTag(d: Datum): Datum {
  if (d.tag < tageImMonat(d.monat, d.jahr)) return { ...d, tag: d.tag + 1 };
  if (d.monat < 11) return { tag: 1, monat: d.monat + 1, jahr: d.jahr };
  return { tag: 1, monat: 0, jahr: d.jahr + 1 };
}

/** Laufende Tagesnummer, 0 = 1. Jan. 1960. */
/** Datum nach n Tagen (n ≥ 0). */
export function plusTage(d: Datum, n: number): Datum {
  let x = { ...d };
  for (let i = 0; i < n; i++) x = naechsterTag(x);
  return x;
}

export function tagesnummer(d: Datum): number {
  let n = 0;
  for (let j = 1960; j < d.jahr; j++) n += istSchaltjahr(j) ? 366 : 365;
  for (let m = 0; m < d.monat; m++) n += tageImMonat(m, d.jahr);
  return n + d.tag - 1;
}

export function vergleiche(a: Datum, b: Datum): number {
  return tagesnummer(a) - tagesnummer(b);
}

/** Wochentag 0 = Montag … 6 = Sonntag. Der 1. Jan. 1960 ist ein Freitag. */
export function wochentag(d: Datum): number {
  return (tagesnummer(d) + 4) % 7;
}

/** „5. Jan. 1960“ – Format des Auktionskalenders im Original. */
export function formatKurz(d: Datum): string {
  return `${d.tag}. ${MONATE[d.monat]!.name}. ${d.jahr}`;
}

/** „Freitag, 1. Jan. 1960“ */
export function formatLang(d: Datum): string {
  return `${WOCHENTAGE[wochentag(d)]}, ${formatKurz(d)}`;
}

/** Liest „5. Jan. 1960“ (auch „Mär“). */
export function parseKurz(s: string): Datum {
  const m = /^(\d+)\.\s*(\S+?)\.?\s+(\d{4})$/.exec(s.trim());
  if (!m) throw new Error(`Datum nicht lesbar: ${s}`);
  const monat = MONATE.findIndex((x) => x.name === m[2]);
  if (monat < 0) throw new Error(`Monat nicht lesbar: ${s}`);
  return { tag: Number(m[1]), monat, jahr: Number(m[3]) };
}
