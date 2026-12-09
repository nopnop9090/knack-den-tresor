/**
 * Monatsabschluss: Währungsreform/Bankenzusammenbruch, Kreditzinsen, Inflation und Aktienkurse.
 * Spec: docs/spec/boerse.md, docs/spec/bank.md, Reihenfolge docs/spec/jahreswechsel.md.
 * Der Monatszähler ist beim Aufruf schon auf den neuen Monat gestellt.
 */
import { AKTIEN, BASIS_WELTPREIS, BASISKURS, INFLATION, PREISNIVEAU } from './data';
import { gfaKonstante, trunc } from './gfa';
import { fernschreiber, type Protokoll } from './meldung';
import type { Rng } from './rng';
import type { Spiel } from './zustand';

export const MAX_KREDIT = 2_000_000;

function zufallsFaktor(rng: Rng): number {
  return gfaKonstante(PREISNIVEAU[rng.random(PREISNIVEAU.length)]!);
}

/** Währungsreform (F = 0,25) bzw. Bankenzusammenbruch (F = 3), bank.md, 0x16174/0x1623c/0x16286. */
export function preisNeustart(spiel: Spiel, F: number, rng: Rng): void {
  spiel.aussetzung.fill(0);
  for (let i = 1; i < 5; i++) {
    spiel.kurse[i]! *= F;
    const v = spiel.kursVeraenderung[i - 1]!;
    v[0]! *= F;
    v[1]! *= F;
  }
  const f = zufallsFaktor(rng);
  spiel.preisniveau = f;
  spiel.weltpreis = BASIS_WELTPREIS.map((p) => p * f);
  spiel.kurse[0] = BASISKURS[0]! * f;
  for (let i = 1; i < 5; i++) spiel.kurse[i]! *= f;
  spiel.transportfaktor = f * 1.010203;
  spiel.reisekostenTag = trunc(50 * f);
  spiel.inflationSumme = 0;
}

export function waehrungsreformPruefen(spiel: Spiel, rng: Rng, out: Protokoll): void {
  if (spiel.inflationSumme > 4.5) {
    fernschreiber(out, '+++ ACHTUNG +++ Währungsreform');
    for (const sp of spiel.spieler) if (sp.bargeld > 0) sp.bargeld /= 4;
    preisNeustart(spiel, 0.25, rng);
  } else if (spiel.inflationSumme < -1) {
    fernschreiber(out, '+++ ACHTUNG +++ Bankenzusammenbruch');
    preisNeustart(spiel, 3, rng);
  }
}

/** 10 % Zinsen je Monat auf den Bankkredit (bank.md, 0x11ec2). */
export function kreditzinsen(spiel: Spiel): void {
  for (const sp of spiel.spieler) sp.kredit += trunc(sp.kredit * 0.1);
}

/** Inflation und Aktienkurse (boerse.md, 0x13898). */
export function kurseUndInflation(spiel: Spiel, rng: Rng, out: Protokoll): void {
  const monat = spiel.datum.monat;
  if (monat % 3 === 0) for (const v of spiel.kursVeraenderung) v[1] = 0;

  const infl = gfaKonstante(INFLATION[rng.random(INFLATION.length)]!);
  spiel.inflationMonat = infl;
  spiel.weltpreis = spiel.weltpreis.map((p) => p + p * infl * 0.35);
  spiel.kurse[0]! += spiel.kurse[0]! * infl * 0.3;

  const boerse: string[] = [];
  for (let i = 1; i < 5; i++) {
    const f = zufallsFaktor(rng);
    const kurs = spiel.kurse[i]!;
    const v = spiel.kursVeraenderung[i - 1]!;
    const status = spiel.aussetzung[i - 1]!;
    if (status === 0) {
      spiel.kurse[i] = kurs + (kurs * infl * f) / 2;
      v[0]! += (infl * f) / 2;
      v[1]! += (infl * f) / 2;
    } else if (status === 1) {
      if (rng.random(2) === 0 && infl > 0.1) {
        spiel.kurse[i] = kurs + 2 * kurs * f * infl;
        spiel.aussetzung[i - 1] = 0;
        boerse.push(`Die Aussetzung der Aktie ${AKTIEN[i]} wird aufgehoben.`);
      }
    } else if (infl < -0.1) {
      spiel.kurse[i] = kurs + kurs * f * infl;
      spiel.aussetzung[i - 1] = 0;
      boerse.push(`Die Aussetzung der Aktie ${AKTIEN[i]} wird aufgehoben.`);
    }
  }
  spiel.kursverlauf[monat] = spiel.kurse.slice(1).map((k) => trunc(k));

  boerse.push(...aussetzungenPruefenListe(spiel, rng));
  if (boerse.length > 0) fernschreiber(out, ['+++ Börsenmeldung +++', ...boerse].join('\n'));
  monatsende(spiel, infl, out);
}

/** Aussetzungen prüfen (0x13f46), liefert die Meldungszeilen. */
function aussetzungenPruefenListe(spiel: Spiel, rng: Rng): string[] {
  const boerse: string[] = [];
  for (let i = 1; i < 5; i++) {
    if (spiel.aussetzung[i - 1] !== 0) continue;
    const kurs = spiel.kurse[i]!;
    if (kurs < 100 - rng.random(26) - rng.random(11)) {
      spiel.aussetzung[i - 1] = 1;
      boerse.push(`Der Verkauf der Aktie ${AKTIEN[i]} wird ausgesetzt!`);
    } else if (kurs > 5000 - 10 * rng.random(51) - 10 * rng.random(21)) {
      spiel.aussetzung[i - 1] = 2;
      boerse.push(`Der Ankauf der Aktie ${AKTIEN[i]} wird ausgesetzt!`);
    }
  }
  return boerse;
}

/** Aussetzungsprüfung mit Börsenmeldung (auch nach Kursereignissen, ereignisse.md). */
export function aussetzungenPruefen(spiel: Spiel, rng: Rng, out: Protokoll): void {
  const boerse = aussetzungenPruefenListe(spiel, rng);
  if (boerse.length > 0) fernschreiber(out, ['+++ Börsenmeldung +++', ...boerse].join('\n'));
}

function monatsende(spiel: Spiel, infl: number, out: Protokoll): void {
  spiel.inflationSumme += infl;
  const s = spiel.inflationSumme;
  spiel.teuerung = s > 3.5 ? 3 : s > 2.5 ? 2 : 1;
  spiel.reisekostenTag = 50 + (s > 1 ? trunc(50 * (s - 1)) : 0);
  spiel.transportfaktor = s > 1 ? s : 1.010203;

  const zeilen = ['+++ Monatsbericht +++', `Inflation: ${(infl * 100).toLocaleString('de-DE', { maximumFractionDigits: 2 })}%`];
  fernschreiber(out, zeilen.join('\n'));
}

/** Alles, was jeden Monat nach dem Monatswechsel passiert (jahreswechsel.md). */
export function monatsabschluss(spiel: Spiel, rng: Rng, out: Protokoll): void {
  waehrungsreformPruefen(spiel, rng, out);
  kreditzinsen(spiel);
  kurseUndInflation(spiel, rng, out);
}
