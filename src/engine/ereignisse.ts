/**
 * Zufallsereignisse. Spec: docs/spec/ereignisse.md (Verteiler 0x18978), Stürme 0x19d8c–0x1a13c,
 * Naturkatastrophe 0x196b2–0x19b10, Plantage zurücksetzen 0x1a140.
 * Statistik-Index wie die Namen in data/ereignisse.json.
 */
import { AKTIEN, ANZAHL_HAUPTSTAEDTE, ANZAHL_PLANTAGEN, ANZAHL_WAREN, INFLATION, MALER, STAEDTE, WAREN } from './data';
import { div, gfaKonstante, trunc } from './gfa';
import { dm, hinweis, fernschreiber, type Protokoll } from './meldung';
import { aussetzungenPruefen } from './monat';
import type { Rng } from './rng';
import { anzahlOriginale, bildErhalten, bildVerlieren } from './tresor';
import { KEIN_ORT, TANKER, FRACHTER, type Spiel } from './zustand';
import { MAX_AKTIEN } from './bank';

export const STAT = {
  aktienSteigen: 0, aktienFallen: 1, geldEntwendet: 2, bildGeschenkt: 3, aktienGeschenkt: 4, preiseSteigen: 5,
  preiseFallen: 6, lotto: 7, bildGestohlen: 8, reiseVerzoegert: 9, lagerhausbrand: 10, naturkatastrophe: 11,
  plantagenVernichtet: 12, lkw: 13, tankerGesunken: 14, schiffeBeschaedigt: 15, ladungVerloren: 16,
} as const;

/** Auslösung je Spieltag: RANDOM(H − (p−1)) = 0 (0x12376). */
export function ereignisFaellig(spiel: Spiel, rng: Rng): boolean {
  return rng.random(spiel.parameter.ereignishaeufigkeit - (spiel.spieler.length - 1)) === 0;
}

export interface EreignisFolge {
  /** Rebellion in Plantage k gegen ihren Besitzer ist auszutragen (anstifter −1 = Zufall) */
  rebellion?: { k: number; anstifter: number };
}

function prozent(w: number): string {
  return (w * 100).toLocaleString('de-DE', { maximumFractionDigits: 2 });
}

/** Felder (und bei mitLager das Lager) einer Plantage zurücksetzen (0x1a140): wie Landreform auf allen Feldern. */
export function plantageZuruecksetzen(spiel: Spiel, k: number, mitLager: boolean): void {
  const pl = spiel.plantagen[k]!;
  const A = spiel.parameter.anbauzeit;
  const B = spiel.parameter.brachzeit;
  pl.felder.forEach((f, i) => {
    f.ware = -1;
    if (i >= 4) f.zaehler = 0;
    else if (f.zaehler > 0) f.zaehler = f.zaehler >= A ? -1 : -div((A - f.zaehler) * B, A);
  });
  if (mitLager && pl.besitzer >= 0) {
    spiel.spieler[pl.besitzer]!.lager[k + 6]!.fill(0);
    pl.exportTeil.fill(0);
    pl.inlandTeil.fill(0);
  }
}

function meldungFuer(spiel: Spiel, p: number, text: string, out: Protokoll): void {
  hinweis(out, `+++ Meldung für ${spiel.spieler[p]!.name} +++\n${text}`, p);
}

export function zufallsereignis(spiel: Spiel, rng: Rng, out: Protokoll): EreignisFolge {
  const n = spiel.spieler.length;
  const J = spiel.datum.jahr;
  const stat = spiel.ereignisStatistik;
  const e = rng.random(19) + 1;
  const p = rng.random(n);
  const sp = spiel.spieler[p]!;
  switch (e) {
    case 1:
    case 7: {
      if (rng.random(2) !== 0) break;
      const a = rng.random(4) + 1;
      if (spiel.aussetzung[a - 1] !== 0) break;
      const w = gfaKonstante(INFLATION[rng.random(35)]!);
      spiel.kurse[a]! += spiel.kurse[a]! * w;
      stat[w >= 0 ? STAT.aktienSteigen : STAT.aktienFallen]!++;
      fernschreiber(out, `+++ ACHTUNG +++\nDie Aktie ${AKTIEN[a]} ${w >= 0 ? `steigt um +${prozent(w)}` : `fällt um ${prozent(w)}`}%`);
      aussetzungenPruefen(spiel, rng, out);
      break;
    }
    case 2:
    case 14: {
      if (rng.random(10) !== 0 || sp.bargeld <= 0) break;
      const x = sp.bargeld * 0.1;
      sp.bargeld -= x;
      stat[STAT.geldEntwendet]!++;
      meldungFuer(spiel, p, `Auf Ihrer Reise wurden Ihnen ${dm(x)} DM entwendet!`, out);
      break;
    }
    case 4:
    case 12: {
      if (rng.random(6 - n) !== 0 || sp.restTage <= 0) break;
      const anrede = rng.random(2) === 0 ? 'eine Freundin. Sie' : 'einen Freund. Er';
      if (rng.random(2) === 0) {
        const b = rng.random(40);
        if (sp.bilder[b]!.stadt !== KEIN_ORT) break;
        bildErhalten(sp, b, spiel.ausstellungsstadt, spiel.grundpreis[b]!);
        stat[STAT.bildGeschenkt]!++;
        meldungFuer(spiel, p, `Sie treffen auf Ihrer Reise ${anrede} schenkt Ihnen für die Ausstellung einen ${MALER[b]}`, out);
      } else {
        const a = rng.random(4) + 1;
        const stueck = 100 * (J - 1960) + 100 + rng.random(150);
        if (sp.aktien[a]! + stueck > MAX_AKTIEN) break;
        sp.aktien[a]! += stueck;
        stat[STAT.aktienGeschenkt]!++;
        meldungFuer(spiel, p, `Sie treffen auf Ihrer Reise ${anrede} schenkt Ihnen ${stueck} Aktien ${AKTIEN[a]}`, out);
      }
      break;
    }
    case 5: {
      if (rng.random(2) !== 0) break;
      const w = rng.random(ANZAHL_WAREN);
      const x = gfaKonstante(INFLATION[rng.random(35)]!);
      spiel.weltpreis[w]! += spiel.weltpreis[w]! * x * 0.35;
      stat[x >= 0 ? STAT.preiseSteigen : STAT.preiseFallen]!++;
      fernschreiber(out, `+++ ACHTUNG +++\nDer Preis von ${WAREN[w]} ${x >= 0 ? `steigt um +${prozent(x * 0.35)}` : `fällt um ${prozent(x * 0.35)}`}%`);
      break;
    }
    case 6: {
      if (rng.random(10) !== 0) break;
      const x = 20000 + 1000 * rng.random(10) - 1000 * rng.random(10) + 10000 * (J - 1960);
      sp.bargeld += x;
      stat[STAT.lotto]!++;
      meldungFuer(spiel, p, `Lotteriegewinn in Höhe von ${dm(x)} DM`, out);
      break;
    }
    case 8:
    case 11: {
      const k = J <= 1970 ? 1 : 2;
      if (rng.random(4 * k) !== 0) break;
      const b = rng.random(40);
      if (anzahlOriginale(sp) >= 36 || sp.bilder[b]!.stadt === KEIN_ORT) break;
      bildVerlieren(sp, b, rng);
      stat[STAT.bildGestohlen]!++;
      meldungFuer(spiel, p, `Es wurde ein ${MALER[b]} aus Ihrer Sammlung gestohlen.`, out);
      break;
    }
    case 9:
    case 10: {
      if (rng.random(6 - n) !== 0) break;
      if (!(sp.stadt > 6 && sp.ziel > 6 && sp.verzoegert === 0 && sp.restTage > 1)) break;
      const tage = 15 + rng.random(6) - rng.random(6);
      sp.restTage += tage;
      sp.verzoegert = 1;
      stat[STAT.reiseVerzoegert]!++;
      meldungFuer(spiel, p, `Ihre Reise verzögert sich um ${tage} Tage.`, out);
      break;
    }
    case 15: {
      const w = rng.random(ANZAHL_WAREN);
      const c = rng.random(ANZAHL_HAUPTSTAEDTE);
      const lager = sp.lager[c]!;
      if (lager[w]! <= 0) break;
      const weg = lager[w]! * 0.5;
      lager[w] = trunc(lager[w]! / 2);
      stat[STAT.lagerhausbrand]!++;
      meldungFuer(spiel, p, `Es wurden ${weg} t ${WAREN[w]} in ${STAEDTE[c]} vernichtet.`, out);
      break;
    }
    case 3:
    case 16: {
      if (rng.random(6 - n) !== 0) break;
      const k = rng.random(ANZAHL_PLANTAGEN);
      const pl = spiel.plantagen[k]!;
      if (pl.besitzer !== p) break;
      const stadt = STAEDTE[k + 6];
      if (rng.random(5) === 0) {
        plantageZuruecksetzen(spiel, k, true);
        pl.besitzer = -1;
        stat[STAT.naturkatastrophe]!++;
        meldungFuer(spiel, p, `Große Naturkatastrophe in ${stadt}\nAlle Plantagen und Lagerhäuser vernichtet. Arbeiter sind geflohen.\nPlantage muß neu aufgebaut werden!`, out);
      } else if (rng.random(3) === 0) {
        plantageZuruecksetzen(spiel, k, true);
        stat[STAT.plantagenVernichtet]!++;
        meldungFuer(spiel, p, `Alle Plantagen und Lagerhäuser in ${stadt} vernichtet!`, out);
      } else if (rng.random(2) === 0) {
        plantageZuruecksetzen(spiel, k, false);
        stat[STAT.plantagenVernichtet]!++;
        meldungFuer(spiel, p, `Alle Plantagen in ${stadt} vernichtet!`, out);
      } else {
        const f = rng.random(6);
        const feld = pl.felder[f]!;
        if (feld.ware < 0) break;
        const ware = feld.ware;
        // [TODO-RE] Feldzähler: wie Landreform angenommen
        const A = spiel.parameter.anbauzeit;
        feld.ware = -1;
        if (f >= 4) feld.zaehler = 0;
        else if (feld.zaehler > 0) feld.zaehler = feld.zaehler >= A ? -1 : -div((A - feld.zaehler) * spiel.parameter.brachzeit, A);
        stat[STAT.plantagenVernichtet]!++;
        meldungFuer(spiel, p, `${WAREN[ware]}-Plantage in ${stadt} vernichtet!`, out);
      }
      break;
    }
    case 17: {
      if (rng.random(10) !== 0) break;
      const x = trunc((5000 + 5000 * (J - 1960) + 100 * rng.random(10) + 10 * rng.random(10)) * (rng.rnd() + 0.3));
      sp.bargeld -= x;
      stat[STAT.lkw]!++;
      meldungFuer(spiel, p, `Reparaturkosten für LKWs: ${dm(x)} DM`, out);
      break;
    }
    case 13:
    case 18: {
      if (rng.random(6 - n) !== 0) break;
      const k = rng.random(ANZAHL_PLANTAGEN);
      const pl = spiel.plantagen[k]!;
      if (pl.besitzer !== p) break;
      const stadt = STAEDTE[k + 6];
      const tanker = pl.schiffe[TANKER]!;
      const frachter = pl.schiffe[FRACHTER]!;
      if (rng.random(5) === 0 && tanker.kapazitaet > 0) {
        Object.assign(tanker, { kapazitaet: 0, ladung: 0, ziel: -1, restTage: 0 });
        stat[STAT.tankerGesunken]!++;
        meldungFuer(spiel, p, `Sehr schwere Stürme an der Küste und auf See.\nTanker aus ${stadt} gesunken. Besatzung gerettet.`, out);
      } else if (rng.random(3) === 0) {
        if (!pl.wartungsvertrag) {
          if (tanker.kapazitaet > 0) tanker.zustand = trunc(tanker.zustand / 2);
          frachter.zustand = trunc(frachter.zustand / 2);
          meldungFuer(spiel, p, `Schwere Stürme auf See und an der Küste.\nSchiffe aus ${stadt} stark beschädigt.`, out);
        } else {
          let kosten = 50 * spiel.tagessatz * 1.1;
          if (tanker.kapazitaet > 0) kosten += 100 * spiel.tagessatz * 1.1;
          sp.bargeld -= kosten;
          meldungFuer(spiel, p, `Schwere Stürme auf See und an der Küste.\nSchiffe aus ${stadt} stark beschädigt.\nReparaturkosten: ${dm(kosten)} DM`, out);
        }
        stat[STAT.schiffeBeschaedigt]!++;
      } else {
        const nr = rng.random(2);
        const s = pl.schiffe[nr]!;
        if (!(s.kapazitaet > 0 && s.ladung > 0)) break;
        s.ladung = 0;
        stat[STAT.ladungVerloren]!++;
        meldungFuer(spiel, p, `Die Ladung des ${nr === TANKER ? 'Tankers' : 'Frachters'} aus ${stadt} ist über Bord gegangen.`, out);
      }
      break;
    }
    case 19: {
      if (rng.random(5 - n) !== 0) break;
      const k = rng.random(ANZAHL_PLANTAGEN);
      if (spiel.plantagen[k]!.besitzer !== p) break;
      meldungFuer(spiel, p, `Rebellion in ${STAEDTE[k + 6]}. Guerillatruppen greifen Ihre Plantage an!`, out);
      return { rebellion: { k, anstifter: -1 } };
    }
  }
  return {};
}
