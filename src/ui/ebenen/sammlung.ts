/** Sammlung (bildschirme.md „Sammlung“): alle 80 Plätze, Originale 1–40, Fälschungen 41–80. */
import { EPOCHEN, MALER, STAEDTE } from '../../engine/data';
import { anzahlOriginale, anzahlVollstaendigeEpochen, tresorAnzeige } from '../../engine/tresor';
import { KEIN_ORT } from '../../engine/zustand';
import type { App } from '../app';
import { bildUrl } from '../bilder';
import { h } from '../dom';
import { geld } from '../format';
import { deckblatt } from './deckblatt';

export function sammlung(app: App): HTMLElement {
  const sp0 = app.s;
  const sp = app.ich;
  const zaehler = EPOCHEN.map((_, e) => [0, 1, 2, 3, 4].filter((n) => sp.bilder[e * 5 + n]!.stadt !== KEIN_ORT || sp.bilder[e * 5 + n + 40]!.stadt !== KEIN_ORT).length);
  const zeile = (platz: number) => {
    const b = sp.bilder[platz]!;
    const da = b.stadt !== KEIN_ORT;
    return h('tr', { style: { opacity: da ? 1 : 0.55 } }, h('td', null, String(platz + 1)), h('td', { class: 'nm' }, da ? h('img', { src: bildUrl(platz), alt: '', style: { width: '40px', height: '30px', objectFit: 'cover', verticalAlign: 'middle' } }) : ''),
      h('td', null, EPOCHEN[Math.floor((platz % 40) / 5)]), h('td', null, MALER[platz % 40]), h('td', { class: 'nm' }, platz < 40 ? 'ja' : 'nein'),
      h('td', null, da ? STAEDTE[b.stadt] : ''), h('td', { class: 'z' }, da ? geld(b.wert) : ''));
  };
  const kopfzeile = h('thead', null, h('tr', null, h('th', null, 'Nr.'), h('th', { class: 'nm' }, ''), h('th', null, 'Epoche'), h('th', null, 'Maler'), h('th', { class: 'nm' }, 'Original'), h('th', null, 'Stadt'), h('th', { class: 'z' }, 'Preis')));
  return h('main', { class: 'zeitlauf' }, app.kopf('Sammlung', () => app.zeige(deckblatt)),
    h('div', { class: 'spalten' },
      h('section', { class: 'papier' }, h('div', { class: 'blass' }, 'Die Ausstellung findet statt in:'), h('h2', null, STAEDTE[sp0.ausstellungsstadt])),
      h('section', { class: 'papier' }, h('table', null, h('tbody', null, EPOCHEN.map((e, i) => h('tr', null, h('td', null, e), h('td', { class: 'z' }, String(zaehler[i]))))))),
      h('section', { class: 'papier' }, h('p', null, `Anzahl der Original-Bilder: ${anzahlOriginale(sp)}`), h('p', null, `Anzahl der vollständigen Epochen: ${anzahlVollstaendigeEpochen(sp)}`), h('p', { class: 'blass' }, tresorAnzeige(sp)))),
    h('section', { class: 'papier' }, h('h3', null, 'Originale'), h('div', { class: 'scroll' }, h('table', null, kopfzeile, h('tbody', null, Array.from({ length: 40 }, (_, i) => zeile(i)))))),
    h('section', { class: 'papier' }, h('h3', null, 'Fälschungen'), h('div', { class: 'scroll' }, h('table', null, kopfzeile.cloneNode(true), h('tbody', null, Array.from({ length: 40 }, (_, i) => zeile(i + 40)))))));
}
