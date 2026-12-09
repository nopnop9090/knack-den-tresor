/**
 * Jahresübersicht am Jahresende. Spec: docs/spec/jahreswechsel.md, Tresor docs/spec/tresor.md.
 * Generator: liefert Meldungen und Fragen; Antworten kommen über next(antwort).
 */
import { ANZAHL_HAUPTSTAEDTE, EPOCHEN, MALER, STAEDTE } from './data';
import { dm } from './meldung';
import { jahreszahlungen } from './bank';
import { punktbester } from './punkte';
import type { Rng } from './rng';
import { anzahlOriginale, anzahlVollstaendigeEpochen, bildErhalten, epocheVollstaendig, FAELSCHUNG, vollstaendigeAufdecken } from './tresor';
import { zufallsBildwert } from './spielstart';
import type { Schritt } from './zeitlauf';
import { KEIN_ORT, type Spiel } from './zustand';

function meldung(text: string, spieler?: number): Schritt {
  return { typ: 'meldung', meldung: spieler === undefined ? { art: 'hinweis', text } : { art: 'hinweis', text, spieler } };
}

/** Erstes fehlendes Original ab Bild 5 (die Klasse Langmaack wird nie angeboten), oder −1. */
export function erstesFehlendesOriginal(spiel: Spiel, spieler: number): number {
  const sp = spiel.spieler[spieler]!;
  for (let b = 5; b < FAELSCHUNG; b++) if (sp.bilder[b]!.stadt === KEIN_ORT) return b;
  return -1;
}

export function alleInAusstellung(spiel: Spiel, spieler: number): boolean {
  const sp = spiel.spieler[spieler]!;
  for (let b = 0; b < FAELSCHUNG; b++) if (sp.bilder[b]!.stadt !== spiel.ausstellungsstadt) return false;
  return true;
}

/** Erste unbekannte Tresorziffer in der Reihenfolge 1, 2, …, 7, 0 oder −1. */
export function ersteUnbekannteZiffer(spiel: Spiel, spieler: number): number {
  const sp = spiel.spieler[spieler]!;
  for (const e of [1, 2, 3, 4, 5, 6, 7, 0]) if (!sp.tresorBekannt[e]) return e;
  return -1;
}

export function* jahresuebersicht(spiel: Spiel, rng: Rng): Generator<Schritt, void, unknown> {
  const n = spiel.spieler.length;
  // 1. Übersicht
  for (const sp of spiel.spieler) {
    yield meldung(`Jahresübersicht\n${sp.name} besitzt ${anzahlOriginale(sp)} Orginal-Bilder und ${anzahlVollstaendigeEpochen(sp)} vollständige Epochen`);
  }
  // 2. Siegprüfung
  const sieger = spiel.spieler.findIndex((_, i) => alleInAusstellung(spiel, i));
  if (sieger >= 0) {
    spiel.beendet = true;
    spiel.sieger = sieger;
    yield { typ: 'spielende' };
    return;
  }
  // 3. Angebot
  for (let i = 0; i < n; i++) {
    const sp = spiel.spieler[i]!;
    if (anzahlVollstaendigeEpochen(sp) < 1 || anzahlOriginale(sp) >= 39) continue;
    const e = [...Array(8).keys()].find((x) => epocheVollstaendig(sp, x))!;
    const bild = erstesFehlendesOriginal(spiel, i);
    if (bild < 0) continue;
    const preis = spiel.grundpreis[bild]!;
    const ja = yield {
      typ: 'frage',
      frage: 'angebot',
      spieler: i,
      bild,
      preis,
      text: `${sp.name}, Sie haben die Epoche ${EPOCHEN[e]} vollständig ersteigert. Ich mache Ihnen folgendes Angebot:\nMöchten Sie ein ${MALER[bild]} zum Preis von ${dm(preis)} DM kaufen?`,
    };
    if (ja === true) {
      sp.bargeld -= preis;
      bildErhalten(sp, bild, spiel.ausstellungsstadt, preis);
    }
  }
  // 4. Jahreslotterie
  {
    let gewinner: number;
    let bild: number;
    do {
      gewinner = rng.random(n);
      bild = rng.random(40);
    } while (spiel.spieler[gewinner]!.bilder[bild]!.stadt !== KEIN_ORT);
    const stadt = rng.random(ANZAHL_HAUPTSTAEDTE);
    yield { typ: 'lotterie', gewinner, bild, stadt, text: `Jahreslotterie\nIch verlose einen ${MALER[bild]} für die Galerie in ${STAEDTE[stadt]}` };
    bildErhalten(spiel.spieler[gewinner]!, bild, stadt, spiel.grundpreis[bild]!);
  }
  // 5. Tresor
  for (let i = 0; i < n; i++) {
    const sp = spiel.spieler[i]!;
    vollstaendigeAufdecken(sp);
    const e = ersteUnbekannteZiffer(spiel, i);
    if (e < 0) continue;
    let versuche = anzahlVollstaendigeEpochen(sp) + 1;
    while (versuche > 0) {
      const tipp = yield { typ: 'frage', frage: 'tresor', spieler: i, epoche: e, versuche, text: `${sp.name}, Sie haben ${versuche} Möglichkeiten eine weitere Nummer zu ermitteln.` };
      if (tipp === sp.tresor[e]) {
        sp.tresorBekannt[e] = true;
        for (let b = 5 * e; b < 5 * e + 5; b++) {
          if (sp.bilder[b]!.stadt === KEIN_ORT) {
            // Wert TRUNC(80000 · |RND + RND + 0,1|), tresor.md
            bildErhalten(sp, b, spiel.ausstellungsstadt, zufallsBildwert(rng));
          }
        }
        yield meldung('DIE NUMMER STIMMT', i);
        break;
      }
      yield meldung('DIE NUMMER STIMMT NICHT', i);
      versuche--;
    }
  }
  // 7. Belohnung für den Punktbesten
  if (n > 1) {
    const b = punktbester(spiel);
    const sp = spiel.spieler[b]!;
    if (anzahlOriginale(sp) < 40) {
      const bild = erstesFehlendesOriginal(spiel, b);
      if (bild >= 0) {
        bildErhalten(sp, bild, spiel.ausstellungsstadt, spiel.grundpreis[bild]!);
        yield meldung(`${sp.name}, Sie sind der Beste.\nIch möchte Sie dafür belohnen.\nIch schenke Ihnen ein Bild von ${MALER[bild]}`, b);
      }
    } else {
      spiel.transportUebernommen = true;
      for (const bild of sp.bilder) if (bild.stadt !== KEIN_ORT) bild.stadt = spiel.ausstellungsstadt;
      yield meldung(`${sp.name}, Ich übernehme den Transport Ihrer Bilder nach ${STAEDTE[spiel.ausstellungsstadt]}`, b);
    }
  }
  // 8. Geschichtsmeldungen
  const an = yield { typ: 'frage', frage: 'geschichte', text: 'Möchten Sie die Geschichtsmeldungen telegraphiert bekommen?' };
  spiel.geschichteAn = an === true; // DEV-006: Nein schaltet aus
  spiel.geschichteIndex = 0;
  // 9. Jahreszahlungen, Rebellionsmerker
  jahreszahlungen(spiel);
  for (const s of spiel.spieler) s.rebellionAusgeloest = false;
}
