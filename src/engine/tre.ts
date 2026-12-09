/**
 * Einlesen eines Original-Spielstands (`*.TRE`, docs/original/SAVEGAME.md und savegame_zeilen.md).
 * Zweck: Regeln der Engine an echten Spielständen prüfen (Tests) und alte Spielstände übernehmen.
 * Nicht im Spielstand: Tresorziffern, Tagessatz `V_7bbc`, Bedarf der Termingeschäfte, Schalter Geschichtsmeldungen
 * (`V_7a84`), Verzögerungsmerker. Sie werden mit 0 bzw. aus belegt.
 */
import { ANZAHL_BILDER, standardParameter } from './spielstart';
import { MALER, STAEDTE } from './data';
import { parseKurz } from './kalender';
import type { Parameter, Spiel, Spieler } from './zustand';

/** Atari-ST-Zeichensatz (nur die im Spiel vorkommenden Umlaute) nach Unicode. */
const ATARI: Record<number, string> = { 0x81: 'ü', 0x84: 'ä', 0x94: 'ö', 0x8e: 'Ä', 0x99: 'Ö', 0x9a: 'Ü', 0x9e: 'ß' };

export function atariText(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += ATARI[b] ?? String.fromCharCode(b);
  return s;
}

/** Zerlegt die Datei in Werte (Komma- und Zeilentrennung, Strings in Anführungszeichen). */
export function treWerte(text: string): (string | number)[] {
  const werte: (string | number)[] = [];
  const re = /"([^"]*)"|([^,\r\n]+)/g;
  for (const zeile of text.split(/\r?\n/)) {
    if (zeile.trim() === '') continue;
    for (const m of zeile.matchAll(re)) werte.push(m[1] !== undefined ? m[1] : Number(m[2]!.trim()));
  }
  return werte;
}

class Leser {
  private i = 0;
  constructor(private werte: (string | number)[]) {}
  zahl(): number {
    const w = this.werte[this.i++];
    if (typeof w !== 'number' || Number.isNaN(w)) throw new Error(`Spielstand: Zahl erwartet an Position ${this.i - 1}, gefunden ${String(w)}`);
    return w;
  }
  bool(): boolean {
    return this.zahl() !== 0;
  }
  text(): string {
    const w = this.werte[this.i++];
    if (typeof w !== 'string') throw new Error(`Spielstand: Text erwartet an Position ${this.i - 1}, gefunden ${String(w)}`);
    return w;
  }
  zahlen(n: number): number[] {
    return Array.from({ length: n }, () => this.zahl());
  }
  get rest(): number {
    return this.werte.length - this.i;
  }
}

function stadtIndex(name: string): number {
  if (name === '') return -1;
  const i = STAEDTE.indexOf(name);
  if (i < 0) throw new Error(`Spielstand: unbekannte Stadt „${name}“`);
  return i;
}

export function leseTre(text: string, parameter: Parameter = standardParameter()): Spiel {
  const r = new Leser(treWerte(text));
  const n = r.zahl() + 1;
  const amZug = r.zahl();
  const monat = r.zahl();
  const jahr = r.zahl();
  r.zahl(); // Wochentag V_7bc8 (abgeleitet)
  const tag = r.zahl();
  const teuerung = r.zahl();
  const reisekostenTag = r.zahl();
  const geschichteIndex = r.zahl(); // V_7ba8
  const ausstellungsstadt = stadtIndex(r.text());
  const transportUebernommen = r.bool();
  const transportfaktor = r.zahl();
  const inflationMonat = r.zahl();
  const inflationSumme = r.zahl();
  const preisniveau = 250 / r.zahl();

  let grundpreis: number[] = [];
  const spieler: Spieler[] = [];
  for (let p = 0; p < n; p++) {
    const name = r.text();
    const inHauptstadt = r.bool();
    const kredit = r.zahl();
    const letztesAngebot = r.zahl();
    const stadt = r.zahl();
    const ziel = r.zahl();
    const restTage = r.zahl();
    const bargeld = r.zahl();
    const terminZusage = r.zahlen(5);
    const aktien = r.zahlen(5);
    const gestohlenesBild = r.zahl();
    const detektiv = r.bool();
    const wechsel = r.zahlen(n);
    const letzterBesuch: number[] = [];
    const lager: number[][] = [];
    for (let c = 0; c < STAEDTE.length; c++) {
      letzterBesuch.push(r.zahl());
      lager.push(r.zahlen(13));
    }
    const bilder = [];
    const gp: number[] = [];
    for (let b = 0; b < 2 * ANZAHL_BILDER; b++) {
      const stadtName = r.text();
      const wert = r.zahl();
      bilder.push({ stadt: stadtIndex(stadtName), wert });
      if (b < ANZAHL_BILDER) gp.push(r.zahl());
    }
    if (p === 0) grundpreis = gp;
    const rebellionAusgeloest = r.bool();
    const sabotage = r.zahl();
    const ausgeschlossen = r.zahlen(6).map((x) => x !== 0);
    spieler.push({
      name,
      stadt,
      ziel,
      restTage,
      inHauptstadt,
      bargeld,
      kredit,
      aktien,
      terminZusage,
      wechsel,
      letzterBesuch,
      lager,
      bilder,
      tresor: new Array<number>(8).fill(0),
      tresorBekannt: new Array<boolean>(8).fill(false),
      rebellionAusgeloest,
      sabotage,
      ausgeschlossen,
      gestohlenesBild,
      detektiv,
      verzoegert: 0,
    letztesAngebot,
      ebenenwechsel: 0,
    });
  }

  const kurse = r.zahlen(5);
  const v = r.zahlen(8);
  const kursVeraenderung = [0, 1, 2, 3].map((i) => [v[i]!, v[i + 4]!]);
  const aussetzung = r.zahlen(4);
  const ereignisStatistik = r.zahlen(17);
  const auktionen = [0, 1, 2, 3].map(() => {
    const maler = r.text();
    const stadt = stadtIndex(r.text());
    const datum = parseKurz(r.text());
    const startpreis = r.zahl();
    const bild = MALER.indexOf(maler);
    if (bild < 0) throw new Error(`Spielstand: unbekannter Maler „${maler}“`);
    return { bild, stadt, datum, startpreis };
  });
  const termingeschaefte = [0, 1, 2, 3, 4].map(() => {
    const preis = r.zahl();
    const datum = { tag: r.zahl(), monat: r.zahl(), jahr: r.zahl() };
    return { preis, datum, ware: r.zahl(), stadt: r.zahl(), bedarf: 0 };
  });
  const weltpreis = r.zahlen(13);
  const kursverlauf: number[][] = [];
  const plantagen = Array.from({ length: 12 }, () => {
    const besitzer = r.zahl();
    const wartungsvertrag = r.bool();
    const waren = r.zahlen(6);
    const zaehler = r.zahlen(6);
    kursverlauf.push(r.zahlen(4));
    const zustand = r.zahlen(2);
    const rest = r.zahlen(2);
    const ziel = r.zahlen(2);
    const ware = r.zahlen(2);
    const ladung = r.zahlen(2);
    const kap = r.zahlen(2);
    const fahrtage = r.zahlen(2);
    return {
      besitzer,
      wartungsvertrag,
      felder: waren.map((w, i) => ({ ware: w, zaehler: zaehler[i]! })),
      schiffe: [0, 1].map((s) => ({
        kapazitaet: kap[s]!,
        zustand: zustand[s]!,
        ware: ware[s]!,
        ladung: ladung[s]!,
        ziel: ziel[s]!,
        restTage: rest[s]!,
        fahrtage: fahrtage[s]!,
      })),
      exportTeil: new Array<number>(13).fill(0),
      inlandTeil: new Array<number>(13).fill(0),
    };
  });
  for (let w = 0; w < 13; w++) {
    const ex = r.zahlen(12);
    const inl = r.zahlen(12);
    plantagen.forEach((pl, k) => {
      pl.exportTeil[w] = ex[k]!;
      pl.inlandTeil[w] = inl[k]!;
    });
  }
  if (r.rest !== 0) throw new Error(`Spielstand: ${r.rest} Werte übrig`);

  return {
    spieler,
    amZug,
    datum: { tag, monat, jahr },
    preisniveau,
    teuerung,
    reisekostenTag,
    transportfaktor,
    tagessatz: 0,
    inflationMonat,
    inflationSumme,
    ausstellungsstadt,
    kurse,
    kursVeraenderung,
    aussetzung,
    kursverlauf,
    weltpreis,
    grundpreis,
    auktionen,
    termingeschaefte,
    plantagen,
    ereignisStatistik,
    parameter,
    geschichteAn: false,
    geschichteIndex,
    plantagenpreis: 0,
    transportUebernommen,
    beendet: false,
  };
}
