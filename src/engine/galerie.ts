/**
 * Galerie: Verkauf, Transport zur Ausstellung, Diebstahl, Detektiv. Spec: docs/spec/galerie.md.
 */
import { MALER, STAEDTE } from './data';
import { dm, hinweis, type Protokoll } from './meldung';
import type { Rng } from './rng';
import { bildErhalten, bildVerlieren } from './tresor';
import { KEIN_ORT, type Spiel } from './zustand';

/** Detektivaufträge bei der Abreise irgendeines Spielers abwickeln (`0x116c4–0x119b6`). */
export function detektive(spiel: Spiel, rng: Rng, out: Protokoll): void {
  spiel.spieler.forEach((sp, i) => {
    if (!sp.detektiv) return;
    const platz = sp.gestohlenesBild;
    const kosten = spiel.grundpreis[platz % 40]!;
    sp.bargeld -= kosten;
    const maler = MALER[platz % 40];
    if (rng.random(4) !== 0) {
      bildErhalten(sp, platz, spiel.ausstellungsstadt, kosten);
      hinweis(out, `+++ Meldung für ${sp.name} +++\nDas beim Transport gestohlene Gemälde ${maler} konnte wiederbeschafft werden.\nDetektivkosten: ${dm(kosten)} DM\ngez. Sherlock`, i);
    } else {
      hinweis(out, `+++ Meldung für ${sp.name} +++\nDas beim Transport gestohlene Gemälde ${maler} konnte NICHT wiederbeschafft werden.\nDetektivkosten: ${dm(kosten)} DM\ngez. Watson`, i);
    }
    sp.detektiv = false;
  });
}

/** Bilder in der aktuellen Stadt (Plätze 0–79). */
export function bilderInStadt(spiel: Spiel, spieler: number, stadt: number): number[] {
  return spiel.spieler[spieler]!.bilder.flatMap((b, i) => (b.stadt === stadt ? [i] : []));
}

/** Verkauf eines Bildes (Nr. 0–39) in der aktuellen Stadt; Original und Fälschung dort werden zusammen verkauft. */
export function bildVerkaufen(spiel: Spiel, spieler: number, bild: number, rng: Rng): number {
  const sp = spiel.spieler[spieler]!;
  let erloes = 0;
  for (const platz of [bild, bild + 40]) {
    const b = sp.bilder[platz]!;
    if (b.stadt === sp.stadt) {
      erloes += b.wert * 0.9;
      bildVerlieren(sp, platz, rng);
    }
  }
  if (erloes === 0) throw new Error('Kein solches Bild in dieser Stadt');
  sp.bargeld += erloes;
  return erloes;
}

/** Liegen Original und Fälschung zusammen hier? (Warnung „ACHTUNG!!! Sie verkaufen Ihr …“) */
export function verkaufWarnung(spiel: Spiel, spieler: number, bild: number): boolean {
  const sp = spiel.spieler[spieler]!;
  return sp.bilder[bild]!.stadt === sp.stadt && sp.bilder[bild + 40]!.stadt === sp.stadt;
}

/**
 * Transport aller Bilder der Epoche aus der aktuellen Stadt zur Ausstellung. Gibt das gestohlene Bild (Platz) zurück
 * oder −1. Danach kann der Spieler mit `detektivBeauftragen` reagieren.
 */
export function zurAusstellung(spiel: Spiel, spieler: number, epoche: number, rng: Rng, out: Protokoll): number {
  const sp = spiel.spieler[spieler]!;
  if (sp.stadt === spiel.ausstellungsstadt) throw new Error('Schon in der Ausstellungsstadt');
  let gestohlen = -1;
  for (const basis of [0, 40]) {
    for (let b = basis + 5 * epoche; b < basis + 5 * epoche + 5; b++) {
      if (sp.bilder[b]!.stadt !== sp.stadt) continue;
      if (rng.random(10) !== 0 || gestohlen >= 0) {
        sp.bilder[b]!.stadt = spiel.ausstellungsstadt;
      } else {
        gestohlen = b;
        bildVerlieren(sp, b, rng);
      }
    }
  }
  if (gestohlen >= 0) {
    hinweis(out, `Leider ist der ${MALER[gestohlen % 40]} während des Transportes nach ${STAEDTE[spiel.ausstellungsstadt]} gestohlen worden.`, spieler);
  }
  return gestohlen;
}

export function detektivBeauftragen(spiel: Spiel, spieler: number, platz: number): void {
  const sp = spiel.spieler[spieler]!;
  if (sp.bilder[platz]!.stadt !== KEIN_ORT) throw new Error('Bild ist nicht gestohlen');
  sp.detektiv = true;
  sp.gestohlenesBild = platz;
}
