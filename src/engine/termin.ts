/**
 * Warentermingeschäfte. Spec: docs/spec/termingeschaefte.md, Platzen: docs/spec/zeitlauf.md.
 */
import { ANZAHL_HAUPTSTAEDTE, ANZAHL_WAREN, BASIS_WELTPREIS, ERSTE_ABBAUWARE, ERTRAGSINDEX, EXPORTANTEIL, EXPORTINDEX, FELDER, STAEDTE, WAREN } from './data';
import { trunc } from './gfa';
import { dm, fernschreiber, type Protokoll } from './meldung';
import type { Rng } from './rng';
import type { Spiel, Termingeschaeft } from './zustand';

function gleichesDatum(a: Termingeschaeft['datum'], b: Termingeschaeft['datum']): boolean {
  return a.tag === b.tag && a.monat === b.monat && a.jahr === b.jahr;
}

/** Neues Geschäft am Ende der Liste (`0x147ec`). Die erste Position wurde vorher entfernt. */
export function neuesTermingeschaeft(spiel: Spiel, rng: Rng): Termingeschaeft {
  const M = spiel.parameter.terminMonate;
  const { monat: m0, jahr: j0 } = spiel.datum;
  for (;;) {
    const ware = rng.random(ANZAHL_WAREN);
    const tag = 1 + rng.random(27);
    const r = rng.random(M);
    const abstand = 1 + r;
    const stadt = rng.random(ANZAHL_HAUPTSTAEDTE);
    const idx = EXPORTINDEX[ware]![stadt]!;
    const mAbs = m0 + abstand;
    const datum = { tag, monat: mAbs % 12, jahr: j0 + Math.floor(mAbs / 12) };
    if (idx === 0) continue;
    if (idx < 5 && rng.random(3) !== 0) continue;
    if (idx < 10 && rng.random(4) === 0) continue;
    if (spiel.termingeschaefte.some((t) => gleichesDatum(t.datum, datum))) continue;
    // höchstens 4 Monate entfernt → doppelter Aufschlag
    const preis = trunc(spiel.weltpreis[ware]! * (r < 4 ? 2.4 : 1.2));
    const J = spiel.datum.jahr;
    let bedarf =
      30000 + 8000 * (J - 1960) + 1000 * rng.random(5) + 100 * rng.random(10) + 10 * rng.random(50) - 100 * rng.random(10) - 10 * rng.random(50);
    if (ware >= ERSTE_ABBAUWARE) bedarf *= 4;
    // Tage bis zur Lieferung (0x14ace–0x14b10); im zweiten Zweig zieht das Original 2 Tage zu viel ab
    const heute = spiel.datum.tag;
    const tage = 30 * (1 + r) + (tag > heute ? tag - heute : tag - heute - 2);
    return { preis, datum, ware, stadt, bedarf, tage };
  }
}

/** Erstes Geschäft entfernen (mit Zusagen) und ein neues anhängen. */
export function terminlisteAufruecken(spiel: Spiel, rng: Rng): Termingeschaeft {
  spiel.termingeschaefte.shift();
  for (const sp of spiel.spieler) {
    sp.terminZusage.shift();
    sp.terminZusage.push(0);
  }
  const neu = neuesTermingeschaeft(spiel, rng);
  spiel.termingeschaefte.push(neu);
  return neu;
}

/**
 * Das zuletzt angehängte Geschäft nach dem Angebotsdialog nach Datum einsortieren (`0x158c6–0x15e62`).
 * Das Original legt das neue Geschäft zunächst in Platz 0 ab und schiebt es dann vor das erste Geschäft,
 * das im selben Jahr in einem späteren Monat bzw. im selben Monat an einem späteren Tag liegt oder in
 * einem späteren Jahr; die Zusagen wandern mit. Die Liste ist dadurch immer aufsteigend sortiert.
 */
export function terminEinsortieren(spiel: Spiel): void {
  const liste = spiel.termingeschaefte;
  const n = liste.length - 1;
  const neu = liste[n]!.datum;
  let p = 0;
  while (p < n && liste[p]!.datum.jahr <= neu.jahr) p++;
  let q = 0;
  while (q < p && !(liste[q]!.datum.jahr === neu.jahr && liste[q]!.datum.monat > neu.monat)) q++;
  let r = 0;
  while (r < q && !(liste[r]!.datum.jahr === neu.jahr && liste[r]!.datum.monat === neu.monat && liste[r]!.datum.tag > neu.tag)) r++;
  if (r === n) return;
  liste.splice(r, 0, liste.pop()!);
  for (const sp of spiel.spieler) sp.terminZusage.splice(r, 0, sp.terminZusage.pop()!);
}

/** Abrechnung des ersten Geschäfts am Liefertag (`0x15e66`). */
export function terminAbrechnen(spiel: Spiel, out: Protokoll): void {
  const t = spiel.termingeschaefte[0]!;
  spiel.spieler.forEach((sp, i) => {
    const m = sp.terminZusage[0]!;
    if (m <= 0) return;
    const lager = sp.lager[t.stadt]!;
    if (lager[t.ware]! >= m) {
      const erloes = m * t.preis;
      sp.bargeld += erloes;
      lager[t.ware]! -= m;
      fernschreiber(out, `Erlös für ${sp.name}: ${dm(erloes)} DM`, i);
    } else {
      const gebuehr = m * t.preis * 0.2;
      sp.bargeld -= gebuehr;
      fernschreiber(out, `${sp.name}, Sie konnten nicht liefern, Gebühr: ${dm(gebuehr)} DM`, i);
    }
  });
}

/** „Termingeschäft … geplatzt“ (zeitlauf.md, 0x121be). Gibt true zurück, wenn es geplatzt ist. */
export function terminPlatzt(spiel: Spiel, rng: Rng, out: Protokoll): boolean {
  const t = spiel.termingeschaefte[0]!;
  // GFA wertet alle Teilbedingungen aus; RANDOM(80) wird daher immer gezogen.
  const bedingung = t.datum.monat === spiel.datum.monat && t.datum.tag - spiel.datum.tag - 2 < 0;
  const zufall = rng.random(80) === 0;
  if (!(bedingung && zufall)) return false;
  fernschreiber(out, `+++ ACHTUNG +++\nTermingeschäft ${WAREN[t.ware]} in ${STAEDTE[t.stadt]} geplatzt`);
  for (const sp of spiel.spieler) sp.terminZusage[0] = 0;
  return true;
}

/** Noch offener Bedarf des Geschäfts an Position i (Bedarf minus alle Zusagen). */
export function terminRestbedarf(spiel: Spiel, i: number): number {
  const t = spiel.termingeschaefte[i]!;
  return t.bedarf - spiel.spieler.reduce((s, sp) => s + (sp.terminZusage[i] ?? 0), 0);
}

/**
 * Lieferzusage im Angebotsdialog (termingeschaefte.md, Dialog 0x14c30). Gibt die neue Restmenge zurück;
 * eine Menge über dem Restbedarf wird abgelehnt („Es werden noch … t benötigt.“).
 * Standard: das zuletzt angehängte Geschäft. [TODO-RE: Telegrammgebühren 0x1530e]
 */
export function terminZusagen(spiel: Spiel, p: number, menge: number, i = spiel.termingeschaefte.length - 1): { ok: boolean; rest: number } {
  const rest = terminRestbedarf(spiel, i);
  if (!Number.isInteger(menge) || menge <= 0 || menge > rest) return { ok: false, rest };
  spiel.spieler[p]!.terminZusage[i]! += menge;
  return { ok: true, rest: rest - menge };
}

/** Zufällige Reihenfolge der Spieler im Angebotsdialog (`0x17c7e`): TRUNC(RND·n), bis die Zahl neu ist. */
export function terminReihenfolge(spiel: Spiel, rng: Rng): number[] {
  const n = spiel.spieler.length;
  const r: number[] = [];
  for (let i = 0; i < n; i++) {
    let v: number;
    do v = Math.trunc(rng.rnd() * n); while (r.includes(v));
    r.push(v);
  }
  return r;
}

/** Telegrammgebühr der beiden Auskünfte (`0x152ee`, `0x15728`): 1000 + 1000·(J−1960) + 100·RANDOM(10) + 10·RANDOM(50). */
export function telegrammgebuehr(spiel: Spiel, rng: Rng): number {
  const g = 1000 + 1000 * (spiel.datum.jahr - 1960);
  return g + 100 * rng.random(10) + 10 * rng.random(50);
}

/**
 * „Info 1: Auf Lager“ (`0x15228–0x1542c`): Bestand der Ware in der Lieferstadt und Gesamtmenge (alle Hauptstadtlager
 * plus Exportteil der eigenen Plantagen). Die Gebühr wird vom Bargeld abgezogen, auch ins Minus.
 */
export function terminInfoLager(spiel: Spiel, p: number, i: number, rng: Rng): { inStadt: number; gesamt: number; gebuehr: number } {
  const t = spiel.termingeschaefte[i]!;
  const sp = spiel.spieler[p]!;
  const inStadt = sp.lager[t.stadt]![t.ware]!;
  let gesamt = 0;
  for (let c = 0; c < ANZAHL_HAUPTSTAEDTE; c++) gesamt += sp.lager[c]![t.ware]!;
  spiel.plantagen.forEach((pl) => { if (pl.besitzer === p) gesamt += pl.exportTeil[t.ware]!; });
  const gebuehr = telegrammgebuehr(spiel, rng);
  sp.bargeld -= gebuehr;
  return { inStadt, gesamt, gebuehr };
}

/**
 * „Info 2: Schätzungen“ (`0x154b4–0x15814`): durch An/Abbau bis zum Liefertag mögliche Exportmenge der eigenen Felder
 * mit dieser Ware. Je Feld wie der Ertrag (wirtschaft.md), aber mit Exportanteil, ohne Brache- und Anbauzeitprüfung,
 * mit den Tagen bis zur Lieferung und je Feld auf die Lagergrenze gekappt. Angezeigt wird der ganzzahlige Teil.
 */
export function terminSchaetzung(spiel: Spiel, p: number, i: number): number {
  const t = spiel.termingeschaefte[i]!;
  const g = t.ware;
  const tage = t.tage ?? 0;
  const m = spiel.parameter.mengenindex;
  let summe = 0;
  spiel.plantagen.forEach((pl, k) => {
    if (pl.besitzer !== p) return;
    pl.felder.forEach((f, feld) => {
      if (f.ware !== g) return;
      const index = ERTRAGSINDEX[g]![k]!;
      let satz = (index * (250 / spiel.preisniveau) * EXPORTANTEIL[g]![k]!) / (BASIS_WELTPREIS[g]! * 1000);
      if (index > 80 && k < 10) satz *= 0.8;
      const ha = FELDER[feld]!.ha;
      let menge = g < ERSTE_ABBAUWARE ? satz * 0.045 * (ha * tage) * m : satz * 0.042 * (ha * tage * 8) * m;
      const grenze = g < ERSTE_ABBAUWARE ? spiel.parameter.lagerAnbau : spiel.parameter.lagerAbbau;
      if (menge > grenze) menge = grenze;
      summe += menge;
    });
  });
  return Math.trunc(summe);
}

export function terminInfoSchaetzung(spiel: Spiel, p: number, i: number, rng: Rng): { menge: number; gebuehr: number } {
  const menge = terminSchaetzung(spiel, p, i);
  const gebuehr = telegrammgebuehr(spiel, rng);
  spiel.spieler[p]!.bargeld -= gebuehr;
  return { menge, gebuehr };
}
