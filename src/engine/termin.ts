/**
 * Warentermingeschäfte. Spec: docs/spec/termingeschaefte.md, Platzen: docs/spec/zeitlauf.md.
 */
import { ANZAHL_HAUPTSTAEDTE, ANZAHL_WAREN, ERSTE_ABBAUWARE, EXPORTINDEX, STAEDTE, WAREN } from './data';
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
    return { preis, datum, ware, stadt, bedarf };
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
