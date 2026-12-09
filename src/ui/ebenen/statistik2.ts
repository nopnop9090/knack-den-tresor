/**
 * Statistik 2 der Übersicht (bildschirme.md „Übersicht“, Code `0x1e950`, Zeichnen `0x1fba4`).
 * Je Ware vier Ansichten als Kästchen-Balken auf der Weltkarte:
 * Ernteindex (12 Plantagenstädte), Anteil an der Weltproduktion (9 Länder), Exportanteil an der jährl. Ernte
 * (9 Länder), Importanteil der Weltproduktion (6 Hauptstädte). Bis 30 % ein leeres Kästchen je Prozent,
 * ab 31 % ein gekreuztes Kästchen je 4 % (TRUNC((Wert−1)/4) Stück); 10 Kästchen je Säule.
 */
import { ANZAHL_HAUPTSTAEDTE, ERTRAGSINDEX, EXPORTANTEIL_LAND, EXPORTINDEX, LAENDER, STAEDTE, WAREN, WELTPRODUKTION } from '../../engine/data';
import { h, s } from '../dom';
import { KARTE_B, KARTE_H, KARTE_N, KARTE_S } from '../weltkarte_pfad';
import { punkt, weltkarte } from './reisen';
import { zoombar } from '../zoom';

/** Ungefähre Lage (Länge, Breite) der 9 Länder; eigene Geodaten statt der Bildschirmpunkte des Originals. */
const LAND_LAGE: [number, number][] = [
  [78, 23], [80.7, 7.8], [113, -1], [8, 9.5], [-1.5, 7.9], [-52, -10], [-73, 3], [-90.3, 15.5], [-98, 38],
];

type Ansicht = { titel: string; orte: () => { name: string; x: number; y: number }[]; werte: (w: number) => readonly number[] };

function landPunkt(j: number): [number, number] {
  const [lon, lat] = LAND_LAGE[j]!;
  return [((lon + 180) / 360) * KARTE_B, ((KARTE_N - lat) / (KARTE_N - KARTE_S)) * KARTE_H];
}

const laender = () => LAENDER.map((name, j) => { const [x, y] = landPunkt(j); return { name, x, y }; });

const ANSICHTEN: Ansicht[] = [
  { titel: 'Ernteindex', orte: () => Array.from({ length: 12 }, (_, k) => { const [x, y] = punkt(k + 6); return { name: STAEDTE[k + 6]!, x, y }; }), werte: (w) => ERTRAGSINDEX[w]! },
  { titel: 'Anteil an der Weltproduktion', orte: laender, werte: (w) => WELTPRODUKTION[w]! },
  { titel: 'Exportanteil an der jährl. Ernte', orte: laender, werte: (w) => EXPORTANTEIL_LAND[w]! },
  { titel: 'Importanteil der Weltproduktion', orte: () => Array.from({ length: ANZAHL_HAUPTSTAEDTE }, (_, c) => { const [x, y] = punkt(c); return { name: STAEDTE[c]!, x, y }; }), werte: (w) => EXPORTINDEX[w]! },
];

const K = 6; // Kästchengröße in Kartenpunkten
const ABSTAND = 7;

/** Kästchen-Säulen eines Werts wie im Original: bis 30 je 1 %, sonst je 4 % (gekreuzt), 10 je Säule. */
export function kaestchen(wert: number): { anzahl: number; vier: boolean } {
  if (wert <= 0) return { anzahl: 0, vier: false };
  if (wert <= 30) return { anzahl: wert, vier: false };
  return { anzahl: Math.trunc((wert - 1) / 4), vier: true };
}

function balken(x: number, y: number, wert: number): SVGElement {
  const g = s('g', { class: 'st2-balken' });
  const { anzahl, vier } = kaestchen(wert);
  for (let i = 0; i < anzahl; i++) {
    const bx = x - 3 + Math.floor(i / 10) * ABSTAND;
    const by = y - 10 - ((i % 10) + 1) * ABSTAND;
    g.append(s('rect', { x: bx, y: by, width: K, height: K, class: vier ? 'vier' : '' }));
    if (vier) g.append(s('path', { d: `M${bx},${by} l${K},${K} M${bx + K},${by} l${-K},${K}` }));
  }
  if (wert > 0) {
    const hoehe = Math.min(anzahl, 10) * ABSTAND;
    g.append(s('text', { x: x - 3, y: y - 14 - hoehe }, `${wert}`));
  }
  return g;
}

export function statistik2(): HTMLElement {
  let ware = 0;
  let ansicht = 2;
  const kartenplatz = h('div');
  const liste = h('ol', { class: 'st2-liste' });
  const warenKnoepfe = WAREN.map((name, w) => h('button', { class: 'klein', onclick: () => { ware = w; zeichnen(); } }, name));
  const ansichtKnoepfe = ANSICHTEN.map((a, i) => h('button', { class: 'klein', onclick: () => { ansicht = i; zeichnen(); } }, a.titel));
  const kopf = h('h3');
  function zeichnen(): void {
    const a = ANSICHTEN[ansicht]!;
    const werte = a.werte(ware);
    const orte = a.orte();
    const extra = orte.map((o, i) => balken(o.x, o.y, werte[i]!));
    if (a.orte === laender) orte.forEach((o, i) => werte[i]! > 0 && extra.push(s('text', { class: 'st2-land', x: o.x, y: o.y + 4, 'text-anchor': 'middle' }, o.name)));
    kartenplatz.replaceChildren(zoombar(weltkarte({ extra }), [500, 170]));
    kopf.textContent = `${a.titel}: ${WAREN[ware]}`;
    warenKnoepfe.forEach((b, w) => b.classList.toggle('haupt', w === ware));
    ansichtKnoepfe.forEach((b, i) => b.classList.toggle('haupt', i === ansicht));
    const sortiert = orte.map((o, i) => ({ name: o.name, wert: werte[i]! })).filter((x) => x.wert > 0).sort((p, q) => q.wert - p.wert);
    liste.replaceChildren(...(sortiert.length ? sortiert.map((x) => h('li', null, h('span', null, x.name), h('b', null, ansicht === 0 ? String(x.wert) : `${x.wert} %`))) : [h('li', { class: 'blass' }, 'nirgends')]));
  }
  zeichnen();
  return h('section', { class: 'papier' }, h('h3', null, 'Statistik 2'),
    h('div', { class: 'zeile', style: { flexWrap: 'wrap', gap: '6px' } }, ...warenKnoepfe),
    h('div', { class: 'zeile', style: { flexWrap: 'wrap', gap: '6px', marginTop: '6px' } }, ...ansichtKnoepfe),
    h('div', { class: 'st2' }, h('div', null, kartenplatz, h('p', { class: 'blass' }, '□ entspricht 1 Prozent, ⊠ entspricht 4 Prozent (ab 31). Ernteindex ohne Einheit.')),
      h('div', null, kopf, liste)));
}
