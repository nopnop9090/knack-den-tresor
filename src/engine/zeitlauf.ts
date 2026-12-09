/**
 * Zeitlauf nach einer Abreise bis zum nächsten Spieler am Zug. Spec: docs/spec/zeitlauf.md.
 *
 * Als Generator: Er liefert Schritte (Meldungen, Ankunft, Termin-Angebot, Jahresübersicht), die die Oberfläche
 * nacheinander zeigt. Zwischen zwei Schritten darf die Oberfläche Aktionen ausführen (z. B. Zusagen für ein neues
 * Termingeschäft). Spielstände werden nur zu Beginn eines Zuges gespeichert, nie mitten im Zeitlauf.
 */
import geschichteJson from '../../data/geschichte.json';
import { ANZAHL_HAUPTSTAEDTE, STAEDTE } from './data';
import { auktionslisteAufruecken } from './auktion';
import { ereignisFaellig, zufallsereignis } from './ereignisse';
import { detektive } from './galerie';
import { jahresuebersicht } from './jahreswechsel';
import { ENDJAHR, tageImMonat } from './kalender';
import type { Meldung, Protokoll } from './meldung';
import { fernschreiber, hinweis } from './meldung';
import { kreditzinsen, kurseUndInflation, waehrungsreformPruefen } from './monat';
import { besuchAbrechnen, plantagenpreis, PLANTAGENSTADT_OFFSET, type Ernte } from './plantage';
import type { Rng } from './rng';
import { rufPruefen } from './ruf';
import { plantagenUndSchiffe } from './schiffe';
import { terminAbrechnen, terminEinsortieren, terminlisteAufruecken, terminPlatzt } from './termin';
import type { Spiel } from './zustand';

const GESCHICHTE = geschichteJson.jahre as Record<string, { schluessel: string; text: string }[]>;

export type Schritt =
  | { typ: 'meldung'; meldung: Meldung }
  /** Neues Termingeschäft (Index 4) wurde angekündigt; Zusagen mit terminZusagen(), danach wird es einsortiert */
  | { typ: 'terminangebot' }
  | { typ: 'frage'; frage: 'angebot'; spieler: number; bild: number; preis: number; text: string }
  | { typ: 'frage'; frage: 'tresor'; spieler: number; epoche: number; versuche: number; text: string }
  | { typ: 'frage'; frage: 'geschichte'; text: string }
  | { typ: 'lotterie'; gewinner: number; bild: number; stadt: number; text: string }
  | { typ: 'rebellion'; k: number; anstifter: number }
  | { typ: 'spielende' }
  | { typ: 'ankunft'; spieler: number; lohn?: number; ernte?: Ernte[]; plantagenpreis?: number };

function* leeren(out: Protokoll): Generator<Schritt> {
  while (out.length > 0) yield { typ: 'meldung', meldung: out.shift()! };
}

/** Nächster Spieler am Zug: kleinste Restzeit, bei Gleichstand kleinster Index. */
export function naechsterSpieler(spiel: Spiel): number {
  let best = 0;
  spiel.spieler.forEach((sp, i) => {
    if (sp.restTage < spiel.spieler[best]!.restTage) best = i;
  });
  return best;
}

function tagessatzWuerfeln(spiel: Spiel, rng: Rng): void {
  const J = spiel.datum.jahr;
  spiel.tagessatz = 5000 + 5000 * (J - 1960) + 1000 * rng.random(3) + 100 * rng.random(5) - 100 * rng.random(10);
}

/** Geschichtsmeldung des Tages (zeitlauf.md; Datumsvergleich korrigiert, DEV-006). */
function geschichte(spiel: Spiel, out: Protokoll): void {
  if (!spiel.geschichteAn) return;
  const e = GESCHICHTE[String(spiel.datum.jahr)]?.[spiel.geschichteIndex];
  if (!e || e.schluessel !== `${spiel.datum.tag}${spiel.datum.monat + 1}`) return;
  fernschreiber(out, `+++ Wichtige Meldung +++\n${e.text}`);
  if (spiel.geschichteIndex < 12) spiel.geschichteIndex++;
}

function ausstellungWechsel(spiel: Spiel, rng: Rng, out: Protokoll): void {
  // GFA wertet alle Teilbedingungen aus: RANDOM(150) wird immer gezogen.
  const zufall = rng.random(150) === 0;
  if (!(zufall && spiel.datum.monat < 7 && spiel.datum.jahr > 1960 && !spiel.transportUebernommen)) return;
  const c = rng.random(ANZAHL_HAUPTSTAEDTE);
  if (c === spiel.ausstellungsstadt) return;
  spiel.ausstellungsstadt = c;
  fernschreiber(out, `+++ ACHTUNG +++\nDie Ausstellung findet in ${STAEDTE[c]} statt!`);
}

/** Ein Spieltag (Schleifendurchlauf i ≥ 1). */
function* einTag(spiel: Spiel, rng: Rng, out: Protokoll): Generator<Schritt> {
  const d = spiel.datum;
  d.tag++;
  if (d.tag > tageImMonat(d.monat, d.jahr)) {
    d.tag -= tageImMonat(d.monat, d.jahr);
    d.monat++;
    if (d.monat > 11) {
      d.jahr++;
      d.monat = 0;
      if (d.jahr === ENDJAHR) {
        spiel.beendet = true;
        yield { typ: 'spielende' };
        return;
      }
      yield* jahresuebersicht(spiel, rng);
      if (spiel.beendet) return;
    }
    waehrungsreformPruefen(spiel, rng, out);
    kurseUndInflation(spiel, rng, out);
    kreditzinsen(spiel);
    yield* leeren(out);
  }
  for (const sp of spiel.spieler) sp.restTage--;
  geschichte(spiel, out);
  ausstellungWechsel(spiel, rng, out);
  yield* leeren(out);
  if (terminPlatzt(spiel, rng, out)) {
    yield* leeren(out);
    terminlisteAufruecken(spiel, rng);
    yield { typ: 'terminangebot' };
    terminEinsortieren(spiel);
  }
  const t = spiel.termingeschaefte[0]!;
  if (t.datum.tag === d.tag && t.datum.monat === d.monat && t.datum.jahr === d.jahr) {
    terminAbrechnen(spiel, out);
    yield* leeren(out);
    terminlisteAufruecken(spiel, rng);
    yield { typ: 'terminangebot' };
    terminEinsortieren(spiel);
  }
  if (ereignisFaellig(spiel, rng)) {
    const folge = zufallsereignis(spiel, rng, out);
    yield* leeren(out);
    if (folge.rebellion) yield { typ: 'rebellion', ...folge.rebellion };
  }
}

/**
 * Zeitlauf ab der Abreise des Spielers am Zug bis zur Ankunft des nächsten. Danach ist `spiel.amZug` gesetzt und der
 * Spieler steht auf dem Deckblatt.
 */
export function* zeitlauf(spiel: Spiel, rng: Rng): Generator<Schritt, void, unknown> {
  const out: Protokoll = [];
  detektive(spiel, rng, out);
  rufPruefen(spiel, rng, out);
  yield* leeren(out);

  for (;;) {
    const p = naechsterSpieler(spiel);
    spiel.amZug = p;
    const d = spiel.spieler[p]!.restTage;
    if (d > 0) tagessatzWuerfeln(spiel, rng);
    plantagenUndSchiffe(spiel, d, rng);
    for (let i = 0; i <= d; i++) {
      const a = spiel.auktionen[0]!;
      if (a.datum.tag === spiel.datum.tag && a.datum.monat === spiel.datum.monat && a.datum.jahr === spiel.datum.jahr && spiel.spieler[p]!.restTage > 0) {
        auktionslisteAufruecken(spiel, rng);
      }
      if (i === 0) continue;
      yield* einTag(spiel, rng, out);
      if (spiel.beendet) return;
    }
    const sp = spiel.spieler[p]!;
    if (sp.verzoegert === 1) {
      sp.verzoegert = 2;
      continue;
    }
    break;
  }

  // Ankunft (0x123fe)
  const p = spiel.amZug;
  const sp = spiel.spieler[p]!;
  sp.verzoegert = 0;
  sp.stadt = sp.ziel;
  const ankunft: Schritt & { typ: 'ankunft' } = { typ: 'ankunft', spieler: p };
  if (!sp.inHauptstadt) {
    const k = sp.stadt - PLANTAGENSTADT_OFFSET;
    const pl = spiel.plantagen[k]!;
    if (pl.besitzer === p) Object.assign(ankunft, besuchAbrechnen(spiel, p, k));
    if (pl.besitzer === -1) {
      spiel.plantagenpreis = plantagenpreis(spiel, k, rng);
      ankunft.plantagenpreis = spiel.plantagenpreis;
    }
  }
  hinweis(out, `${sp.name} [Klick oder Return]`, p);
  yield* leeren(out);
  yield ankunft;
}

/** Antwortgeber für Fragen im Zeitlauf (Standard: alles ablehnen, Tresorziffer 0). */
export type Antworten = (s: Schritt) => unknown;

/** Zeitlauf ohne Oberfläche bis zum Ende (für Tests und Simulation). */
export function zeitlaufDurchlaufen(spiel: Spiel, rng: Rng, antworten: Antworten = (s) => (s.typ === 'frage' && s.frage === 'tresor' ? 0 : false)): Schritt[] {
  const g = zeitlauf(spiel, rng);
  const schritte: Schritt[] = [];
  let r = g.next();
  while (!r.done) {
    schritte.push(r.value);
    r = g.next(antworten(r.value));
  }
  return schritte;
}
