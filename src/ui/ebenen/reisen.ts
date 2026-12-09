/** Reisen (bildschirme.md „Reisen“): Weltkarte, Fahrzeit und Kosten, Abreise oder Aufenthalt. */
import { ANZAHL_HAUPTSTAEDTE, STAEDTE } from '../../engine/data';
import type { Meldung } from '../../engine/meldung';
import { abreisen, bleiben, fahrzeit } from '../../engine/reisen';
import type { App } from '../app';
import { h, s } from '../dom';
import { jaNein, zahlenbox } from '../dialog';
import { geld } from '../format';
import { KARTE_B, KARTE_H, KARTE_N, KARTE_S, LAND_PFAD } from '../weltkarte_pfad';
import { deckblatt } from './deckblatt';
import { zeitlaufStarten } from './zeitlauf';

/** Geografische Lage (Länge, Breite) der 18 Städte, für die eigene Kartendarstellung. */
export const LAGE: [number, number][] = [
  [-74, 40.7], [-0.1, 51.5], [2.35, 48.9], [-99.1, 19.4], [151.2, -33.9], [139.7, 35.7],
  [88.4, 22.6], [79.9, 6.9], [106.8, -6.2], [3.4, 6.5], [-0.2, 5.6], [-43.2, -22.9],
  [-38.5, -13], [-74.1, 4.7], [-90.5, 14.6], [-77.4, 37.5], [-84.4, 33.7], [-95.4, 29.8],
];
/** Beschriftungsversatz gegen Überlappung (dx, dy, Ausrichtung). */
const BESCHRIFTUNG: Record<number, [number, number, string]> = {
  0: [8, -6, 'start'], 1: [-8, -6, 'end'], 2: [8, 12, 'start'], 9: [8, 12, 'start'], 10: [-8, -4, 'end'],
  15: [-8, -6, 'end'], 16: [-8, 4, 'end'], 17: [-8, 14, 'end'], 11: [-8, 12, 'end'], 12: [8, 4, 'start'],
};

export function punkt(stadt: number): [number, number] {
  const [lon, lat] = LAGE[stadt]!;
  return [((lon + 180) / 360) * KARTE_B, ((KARTE_N - lat) / (KARTE_N - KARTE_S)) * KARTE_H];
}

export function weltkarte(opt: { hier?: number; klick?: (c: number) => void; hover?: (c: number | null) => void; erlaubt?: (c: number) => boolean; extra?: SVGElement[] }): SVGElement {
  const svg = s('svg', { class: 'karte', viewBox: `0 0 ${KARTE_B} ${KARTE_H}`, role: 'img', 'aria-label': 'Weltkarte' },
    s('path', { class: 'land', d: LAND_PFAD }));
  const route = s('path', { class: 'route', d: '' });
  svg.append(route, ...(opt.extra ?? []));
  STAEDTE.forEach((name, c) => {
    const [x, y] = punkt(c);
    const erlaubt = opt.erlaubt ? opt.erlaubt(c) : true;
    const [dx, dy, anker] = BESCHRIFTUNG[c] ?? [8, 4, 'start'];
    const g = s('g', { class: `stadt ${c < ANZAHL_HAUPTSTAEDTE ? 'haupt' : 'plantage'} ${erlaubt ? '' : 'gesperrt'} ${c === opt.hier ? 'hier' : ''}`, tabindex: erlaubt && opt.klick ? 0 : undefined, role: opt.klick ? 'button' : undefined, 'aria-label': name },
      s('circle', { cx: x, cy: y, r: c < ANZAHL_HAUPTSTAEDTE ? 7 : 6 }),
      s('text', { x: x + dx, y: y + dy, 'text-anchor': anker }, name));
    if (erlaubt && opt.klick) {
      g.addEventListener('click', () => opt.klick!(c));
      g.addEventListener('keydown', (e) => {
        if ((e as KeyboardEvent).key === 'Enter') opt.klick!(c);
      });
    }
    const zeig = (an: boolean) => {
      opt.hover?.(an ? c : null);
      if (opt.hier !== undefined && an && c !== opt.hier && erlaubt) {
        const [x0, y0] = punkt(opt.hier);
        route.setAttribute('d', `M${x0},${y0} Q${(x0 + x) / 2},${Math.min(y0, y) - 40} ${x},${y}`);
      } else route.setAttribute('d', '');
    };
    g.addEventListener('mouseenter', () => zeig(true));
    g.addEventListener('focus', () => zeig(true));
    g.addEventListener('mouseleave', () => zeig(false));
    g.addEventListener('blur', () => zeig(false));
    svg.append(g);
  });
  return svg;
}

export function reisen(app: App): HTMLElement {
  const sp = app.ich;
  const info = h('div', { class: 'papier', style: { minHeight: '64px' } }, h('span', { class: 'blass' }, 'Ziel wählen: Fahrzeit und Reisekosten erscheinen hier. Ein Klick auf die eigene Stadt bestimmt die Dauer des Aufenthaltes.'));
  const anzeigen = (c: number | null) => {
    if (c === null) return;
    if (c === sp.stadt) {
      info.replaceChildren(h('b', null, STAEDTE[c]), ' (hier): Klick für „Dauer des Aufenthaltes“');
      return;
    }
    const t = fahrzeit(sp.stadt, c);
    info.replaceChildren(h('b', null, `${STAEDTE[sp.stadt]} → ${STAEDTE[c]}`), t === null ? ' keine Verbindung' : h('span', null, `  Fahrzeit ${t} Tage, Kosten ${geld(t * app.s.reisekostenTag)}`));
  };
  const klick = async (c: number) => {
    const out: Meldung[] = [];
    if (c === sp.stadt) {
      const tage = await zahlenbox('Dauer des Aufenthaltes', { einheit: 'Tage', max: 365 });
      if (tage === null) return;
      if (tage > 365) return; // Zahlenbox des Originals: höchstens 365 Tage (0x50a6)
      bleiben(app.s, tage, app.rng, out);
    } else {
      const t = fahrzeit(sp.stadt, c)!;
      if (!(await jaNein(`Nach ${STAEDTE[c]} reisen?\nFahrzeit ${t} Tage, Kosten ${geld(t * app.s.reisekostenTag)}`))) return;
      abreisen(app.s, c, app.rng, out);
    }
    await app.protokoll(out);
    await zeitlaufStarten(app);
  };
  return h('main', { class: 'zeitlauf' }, app.kopf('Reisen', () => app.zeige(deckblatt)),
    h('div', { class: 'papier', style: { padding: '10px' } }, weltkarte({ hier: sp.stadt, klick, hover: anzeigen, erlaubt: (c) => c === sp.stadt || fahrzeit(sp.stadt, c) !== null })),
    info);
}
