/** Plantage (bildschirme.md „Plantage“, plantage.md, wirtschaft.md): illustrierter Lageplan mit 6 Feldern. */
import { ERSTE_ABBAUWARE, FELDER, STAEDTE, WAREN } from '../../engine/data';
import { anbauen, anbaupreis, anbaupreisJeHa, arbeiterJeHa, bracheLaeuft, landreform, PLANTAGENSTADT_OFFSET, plantageKaufen } from '../../engine/plantage';
import { rebellionAusloesen, rebellionMoeglich } from '../../engine/rebellion';
import { aktienwert } from '../../engine/bank';
import type { App } from '../app';
import { h, s } from '../dom';
import { auswahl, frage, jaNein } from '../dialog';
import { geld } from '../format';
import { deckblatt } from './deckblatt';
import { rebellionAustragen } from './rebellion';

/** Lage der Felder im eigenen Plan (an die Aufteilung des Originalbilds angelehnt, neu gezeichnet). */
const PLAN: [number, number, number, number][] = [
  [20, 30, 90, 140], [140, 30, 180, 90], [20, 200, 180, 90], [235, 150, 120, 130], [500, 40, 100, 95], [490, 175, 120, 110],
];

export type Feldzustand = 'leer' | 'brache' | 'waechst' | 'reif' | 'abbau';
export function feldzustand(app: App, k: number, i: number): { art: Feldzustand; text: string; anteil: number } {
  const sp0 = app.s;
  const f = sp0.plantagen[k]!.felder[i]!;
  const A = sp0.parameter.anbauzeit;
  // Brachezähler läuft von −x bis −B herunter (plantage.md): Rest = B + z
  const B = sp0.parameter.brachzeit;
  if (f.ware === -1) return bracheLaeuft(sp0, k, i) ? { art: 'brache', text: `Brache, noch ${B + f.zaehler} Tage`, anteil: 0 } : { art: 'leer', text: 'frei', anteil: 0 };
  if (f.ware >= ERSTE_ABBAUWARE) return { art: 'abbau', text: `${WAREN[f.ware]}, Abbau läuft`, anteil: 1 };
  if (f.zaehler <= 0) return { art: 'brache', text: `${WAREN[f.ware]}, während der Brache bestellt: wächst nicht`, anteil: 0 };
  if (f.zaehler >= A) return { art: 'reif', text: `${WAREN[f.ware]}, Anbauzeit abgelaufen (kein Ertrag mehr)`, anteil: 1 };
  return { art: 'waechst', text: `${WAREN[f.ware]}, Tag ${f.zaehler} von ${A}`, anteil: f.zaehler / A };
}

const FARBE: Record<Feldzustand, string> = { leer: '#e7dcc0', brache: '#cbb98f', waechst: '#a9cf98', reif: '#e3c45d', abbau: '#a9a196' };

function lageplan(app: App, k: number, klick?: (i: number) => void): SVGElement {
  const svg = s('svg', { viewBox: '0 0 640 300', width: '100%', role: 'img', 'aria-label': 'Lageplan der Plantage', style: { background: '#6f8f5a', borderRadius: '10px' } },
    s('path', { d: 'M115,0 C120,60 105,120 125,160 C140,200 120,250 130,300', stroke: '#9cc3dc', 'stroke-width': 12, fill: 'none' }),
    s('path', { d: 'M150,150 C260,140 380,125 640,140', stroke: '#d7c9a3', 'stroke-width': 8, fill: 'none' }),
    s('ellipse', { cx: 420, cy: 235, rx: 40, ry: 45, fill: '#9cc3dc' }),
    s('rect', { x: 135, y: 128, width: 60, height: 40, fill: '#7a5b3a', stroke: '#2a1f14' }),
    s('polygon', { points: '130,130 165,108 200,130', fill: '#a8412f', stroke: '#2a1f14' }));
  PLAN.forEach(([x, y, w, hh], i) => {
    const z = feldzustand(app, k, i);
    const g = s('g', { tabindex: klick ? 0 : undefined, role: klick ? 'button' : undefined, style: { cursor: klick ? 'pointer' : 'default' }, 'aria-label': `Feld ${i + 1}: ${z.text}` },
      s('rect', { x, y, width: w, height: hh, rx: 6, fill: FARBE[z.art], stroke: '#3b3325', 'stroke-width': 2 }),
      z.art === 'waechst' ? s('rect', { x, y: y + hh * (1 - z.anteil), width: w, height: hh * z.anteil, rx: 6, fill: '#6e9a58', opacity: 0.55 }) : null,
      ...(z.art === 'waechst' || z.art === 'reif' ? Array.from({ length: 12 }, (_, j) => s('line', { x1: x + 8 + ((j % 6) * (w - 16)) / 5, y1: y + hh - 10 - Math.floor(j / 6) * 22, x2: x + 8 + ((j % 6) * (w - 16)) / 5, y2: y + hh - 18 - Math.floor(j / 6) * 22 - 8 * z.anteil, stroke: '#2f5e26', 'stroke-width': 2 })) : []),
      z.art === 'abbau' ? s('path', { d: `M${x + w / 2 - 15},${y + hh - 15} l15,-35 l15,35 z`, fill: '#5d5650' }) : null,
      s('rect', { x: x + 4, y: y + 4, width: 20, height: 20, fill: '#f7f2e6', stroke: '#3b3325' }),
      s('text', { x: x + 14, y: y + 19, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 700 }, String(i + 1)),
      s('text', { x: x + 30, y: y + 19, 'font-size': 12, fill: '#1d232b' }, app.s.plantagen[k]!.felder[i]!.ware >= 0 ? WAREN[app.s.plantagen[k]!.felder[i]!.ware]! : ''));
    if (klick) {
      g.addEventListener('click', () => klick(i));
      g.addEventListener('keydown', (e) => { if ((e as KeyboardEvent).key === 'Enter') klick(i); });
    }
    svg.append(g);
  });
  return svg;
}

async function feldAktion(app: App, k: number, i: number): Promise<void> {
  const sp0 = app.s;
  const p = sp0.amZug;
  const f = sp0.plantagen[k]!.felder[i]!;
  const z = feldzustand(app, k, i);
  const abbau = FELDER[i]!.abbau;
  if (f.ware >= 0) {
    if (await jaNein(`Feld ${i + 1} (${FELDER[i]!.ha} ha): ${z.text}\n\nLandreform durchführen? Das Feld wird geräumt${abbau ? '.' : ' und liegt danach eine Zeit brach.'}`, 'Landreform')) {
      landreform(sp0, p, i);
    }
    return;
  }
  if (bracheLaeuft(sp0, k, i)) {
    // DEV-007: Regel wie im Original (Anbau möglich, Feld wächst dann nicht), aber mit Warnung
    if (!(await jaNein(`Feld ${i + 1} liegt noch ${sp0.parameter.brachzeit + f.zaehler} Tage brach.\nEin Anbau jetzt wächst nicht (wie im Original). Trotzdem anbauen?`, 'Achtung'))) return;
  }
  const waren = WAREN.map((w, j) => ({ w, j })).filter(({ j }) => (j >= ERSTE_ABBAUWARE) === abbau);
  const ware = await auswahl(`Feld ${i + 1}: ${abbau ? 'Abbau' : 'Anbau'} (${FELDER[i]!.ha} ha)`, waren.map(({ w, j }) => ({
    text: w, wert: j, info: `${geld(anbaupreis(sp0, i, j))}`,
  })), 'Auswahl für den An- bzw. Abbau:');
  if (ware === null) return;
  const preis = anbaupreis(sp0, i, ware);
  const sp = app.ich;
  if (preis > sp.bargeld) {
    // Wie im Original nur eine Warnung; AN/ABBAU bucht trotzdem ab (plantage.md)
    const ok = await frage(`${sp.name}, Ihr Barvermögen reicht nicht aus.\nDifferenzbetrag: ${geld(preis - sp.bargeld)}\nGuthaben: ${geld(sp.bargeld)}`,
      [{ text: 'An/Abbau', wert: true }, { text: 'Abbruch', wert: false, haupt: true, abbruch: true }]);
    if (!ok) return;
  }
  anbauen(sp0, p, i, ware);
}

export function plantage(app: App): HTMLElement {
  const sp0 = app.s;
  const p = sp0.amZug;
  const sp = app.ich;
  const k = sp.stadt - PLANTAGENSTADT_OFFSET;
  const pl = sp0.plantagen[k]!;
  const stadt = STAEDTE[sp.stadt]!;
  const zurueck = () => app.zeige(deckblatt);
  let inhalt: HTMLElement;
  if (pl.besitzer === p) {
    inhalt = h('div', { class: 'spalten', style: { gridTemplateColumns: '2fr 1fr' } },
      h('section', { class: 'papier' }, h('p', { class: 'blass' }, 'Feld anklicken: freie Felder bestellen, bestellte Felder per Landreform räumen.'),
        lageplan(app, k, async (i) => { await feldAktion(app, k, i); app.zeichnen(); })),
      h('section', { class: 'papier' }, h('h3', null, 'Information'), h('table', null, h('tbody', null, pl.felder.map((_, i) => {
        const z = feldzustand(app, k, i);
        return h('tr', null, h('td', null, `${i + 1}`), h('td', null, `${FELDER[i]!.ha} ha`), h('td', null, z.text));
      }))),
      h('p', { class: 'blass' }, `Anbauzeit ${sp0.parameter.anbauzeit} Tage, Brachzeit ${sp0.parameter.brachzeit} Tage.`),
      h('details', null, h('summary', null, 'An- und Abbaupreise je ha'), h('table', null, h('tbody', null, WAREN.map((w, j) =>
        h('tr', null, h('td', null, w), h('td', { class: 'z' }, geld(anbaupreisJeHa(sp0, j))), h('td', { class: 'z blass' }, `${arbeiterJeHa(j)} Arbeiter/ha`))))))));
  } else if (pl.besitzer === -1) {
    inhalt = h('section', { class: 'papier' }, h('h2', null, `Die Plantage in ${stadt} steht zum Verkauf`),
      h('p', null, `Der Preis beträgt: ${geld(sp0.plantagenpreis)}`),
      h('p', null, `Eigenes Vermögen: ${geld(sp.bargeld + aktienwert(sp0, p))} (Bargeld+Aktien)`),
      h('p', { class: 'blass' }, `Zum Vergleich: Anbau auf Feld 1 (40 ha) kostet je nach Ware ab ${geld(Math.min(...WAREN.slice(0, ERSTE_ABBAUWARE).map((_, j) => anbaupreis(sp0, 0, j))))}.`),
      lageplan(app, k),
      h('div', { class: 'leiste', style: { marginTop: '12px' } }, h('button', { class: 'haupt', onclick: async () => {
        const knapp = sp.bargeld < sp0.plantagenpreis;
        // Wie im Original keine Prüfung des Bargelds; die Oberfläche warnt nur (plantage.md)
        if (!(await jaNein(`Plantage in ${stadt} für ${geld(sp0.plantagenpreis)} kaufen?` + (knapp ? `\n\nAchtung: Ihr Bargeld (${geld(sp.bargeld)}) reicht dafür nicht. Der Kauf wird wie im Original trotzdem abgebucht, Ihr Bargeld wird dann negativ.` : '')))) return;
        const w = await jaNein('Sollen die Schiffe Ihrer Plantage ständig gewartet werden?\n(Kosten werden abgebucht)');
        plantageKaufen(sp0, p, w);
        app.zeichnen();
      } }, 'Plantage kaufen')));
  } else {
    const besitzer = sp0.spieler[pl.besitzer]!;
    inhalt = h('section', { class: 'papier' },
      h('p', null, `Diese Plantage ist im Besitz von ${besitzer.name}. Sie können hier nichts ernten, transportieren oder lagern.`), lageplan(app, k),
      rebellionMoeglich(sp0, p, k)
        ? h('div', { class: 'leiste', style: { marginTop: '12px' } }, h('button', { onclick: async () => {
            const ja = await frage('Wollen Sie eine Rebellion auslösen?', [{ text: 'Nein', wert: false, haupt: true, abbruch: true }, { text: 'Ja', wert: true }]);
            if (!ja) return;
            const stand = rebellionAusloesen(sp0, p, k);
            await rebellionAustragen(app, stand);
            app.zeichnen();
          } }, 'Rebellion auslösen …'))
        : null);
  }
  return h('main', { class: 'zeitlauf' }, app.kopf(`Plantage ${stadt}`, zurueck), inhalt);
}
