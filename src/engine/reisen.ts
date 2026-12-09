/**
 * Reisen und Bleiben. Spec: docs/spec/zeitlauf.md (Abreise), docs/spec/transport.md (Fahrzeiten),
 * docs/spec/bildschirme.md (Ebenenwechsel).
 */
import { ANZAHL_HAUPTSTAEDTE, FAHRZEIT, STAEDTE } from './data';
import { hinweis, type Protokoll } from './meldung';
import type { Rng } from './rng';
import type { Spiel } from './zustand';

/** Fahrzeit in Tagen oder null, wenn es keine Verbindung gibt. */
export function fahrzeit(von: number, nach: number): number | null {
  if (von === nach) return 0;
  const t = FAHRZEIT[von]![nach]!;
  return t > 0 ? t : null;
}

export function reisekosten(spiel: Spiel, von: number, nach: number): number {
  return (fahrzeit(von, nach) ?? 0) * spiel.reisekostenTag;
}

/** Ein Wechsel vom Deckblatt in einen Bildschirm (`V_7aac`). Gibt true zurück, wenn der Hinweis „Bitte beeilen Sie sich“ fällig ist. */
export function ebenenwechsel(spiel: Spiel): boolean {
  const sp = spiel.spieler[spiel.amZug]!;
  sp.ebenenwechsel++;
  return sp.ebenenwechsel > spiel.parameter.ebenenwechsel;
}

export type Abreise = { art: 'reise'; tage: number; kosten: number } | { art: 'bleiben'; tage: number; strafzeit: boolean };

function strafzeit(spiel: Spiel, tage: number, rng: Rng, out: Protokoll): { tage: number; strafzeit: boolean } {
  const sp = spiel.spieler[spiel.amZug]!;
  if (sp.ebenenwechsel > spiel.parameter.ebenenwechsel && tage < 11) {
    const neu = 11 + rng.random(10);
    hinweis(out, `Ihre Verzögerung bringt\nden Fahrplan durcheinander.\nDie Fahrzeit erhöht sich.\nFahrzeit: ${neu} Tage`, spiel.amZug);
    return { tage: neu, strafzeit: true };
  }
  return { tage, strafzeit: false };
}

function abfahrt(spiel: Spiel, ziel: number, tage: number, kosten: number): void {
  const sp = spiel.spieler[spiel.amZug]!;
  sp.letzterBesuch[sp.stadt] = 0;
  sp.ziel = ziel;
  sp.inHauptstadt = ziel < ANZAHL_HAUPTSTAEDTE;
  sp.ebenenwechsel = 0;
  sp.bargeld -= kosten;
  sp.restTage = tage;
}

/**
 * Abreise des Spielers am Zug in eine andere Stadt. Reicht das Geld nicht, bleibt er 0 Tage
 * (bzw. die Strafzeit) in seiner Stadt („Zurück nach …“).
 */
export function abreisen(spiel: Spiel, ziel: number, rng: Rng, out: Protokoll): Abreise {
  const sp = spiel.spieler[spiel.amZug]!;
  if (ziel === sp.stadt) throw new Error('Für die eigene Stadt bleiben() verwenden');
  const tage = fahrzeit(sp.stadt, ziel);
  if (tage === null) throw new Error(`Keine Verbindung ${STAEDTE[sp.stadt]} → ${STAEDTE[ziel]}`);
  const kosten = tage * spiel.reisekostenTag;
  if (sp.bargeld < kosten) {
    hinweis(out, 'Ihr Bargeld reicht nicht\nfür die Reisekosten', spiel.amZug);
    hinweis(out, `Zurück nach ${STAEDTE[sp.stadt]}`, spiel.amZug);
    const s = strafzeit(spiel, 0, rng, out);
    abfahrt(spiel, sp.stadt, s.tage, 0);
    return { art: 'bleiben', ...s };
  }
  abfahrt(spiel, ziel, tage, kosten);
  return { art: 'reise', tage, kosten };
}

/** „Dauer des Aufenthaltes“: der Spieler am Zug bleibt `tage` Tage in seiner Stadt. */
export function bleiben(spiel: Spiel, tage: number, rng: Rng, out: Protokoll): Abreise {
  if (!Number.isInteger(tage) || tage < 0) throw new Error('Aufenthaltsdauer ungültig');
  const sp = spiel.spieler[spiel.amZug]!;
  const s = strafzeit(spiel, tage, rng, out);
  abfahrt(spiel, sp.stadt, s.tage, 0);
  return { art: 'bleiben', ...s };
}
