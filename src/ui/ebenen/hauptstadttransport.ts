/**
 * Transport in Hauptstädten (bildschirme.md „Übersicht“, Schalter „Transport“; im Original `0xbbc2` → `0x1bd2c`).
 * Inhalt wie im Original: Transportpreis je t von hier in die 6 Hauptstädte, Lager dieser Stadt,
 * Termingeschäfte mit Lieferung und Lagerbestand; Transport sofort ins Lager der Zielstadt (transport.md).
 */
import { ANZAHL_HAUPTSTAEDTE, STAEDTE, WAREN } from '../../engine/data';
import { formatKurz, formatLang } from '../../engine/kalender';
import { transportpreisJeT } from '../../engine/transport';
import type { App } from '../app';
import { h } from '../dom';
import { dm, geld, zahl } from '../format';
import { transportDialog } from './markt';
import { uebersicht } from './uebersicht';

export function hauptstadtTransport(app: App): HTMLElement {
  const sp0 = app.s;
  const sp = app.ich;
  const hier = sp.stadt;
  const lager = sp.lager[hier]!;
  const staedte = Array.from({ length: ANZAHL_HAUPTSTAEDTE }, (_, c) => c);
  const preise = h('table', null,
    h('thead', null, h('tr', null, h('th', null, 'Ware'), h('th', { class: 'z' }, `Auf Lager in ${STAEDTE[hier]}`), ...staedte.map((c) => h('th', { class: 'z' }, STAEDTE[c])), h('th', null, ''))),
    h('tbody', null, WAREN.map((w, i) => h('tr', null, h('td', null, w), h('td', { class: 'z' }, lager[i] ? zahl(lager[i]!) : '–'),
      ...staedte.map((c) => h('td', { class: 'z' }, c === hier ? '–' : dm(transportpreisJeT(sp0, hier, c, i)))),
      h('td', null, h('button', { class: 'klein', disabled: lager[i]! <= 0, onclick: async () => { await transportDialog(app, i, lager[i]!); app.zeichnen(); } }, 'Transport nach …'))))));
  const termine = h('table', null,
    h('thead', null, h('tr', null, h('th', null, 'Datum'), h('th', null, 'Ware'), h('th', null, 'Ort'), h('th', { class: 'z' }, 'Lieferung'), h('th', { class: 'z' }, 'auf Lager'))),
    h('tbody', null, sp0.termingeschaefte.map((t, i) => h('tr', null, h('td', { style: { whiteSpace: 'nowrap' } }, formatKurz(t.datum)), h('td', null, WAREN[t.ware]), h('td', null, STAEDTE[t.stadt]),
      h('td', { class: 'z' }, sp.terminZusage[i] ? zahl(sp.terminZusage[i]!) : '–'),
      h('td', { class: 'z' }, zahl(sp.lager[t.stadt]![t.ware] ?? 0))))));
  return h('main', { class: 'zeitlauf' }, app.kopf(`Transport: ${STAEDTE[hier]}`, () => app.zeige(uebersicht)),
    h('section', { class: 'papier' }, h('h3', null, 'Transportpreis je t'), h('div', { class: 'scroll' }, preise),
      h('p', { class: 'blass' }, `Datum: ${formatLang(sp0.datum)} · Bargeld: ${geld(sp.bargeld)}. Aus einer Hauptstadt geht die Ware sofort ins Lager der Zielstadt.`)),
    h('section', { class: 'papier' }, h('h3', null, 'Termingeschäfte'), h('div', { class: 'scroll' }, termine)));
}
