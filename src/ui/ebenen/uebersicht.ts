/** Übersicht (bildschirme.md „Übersicht“): Plantagen, Termingeschäfte, Spielstand, Ereignisse, Lager. */
import { ANZAHL_HAUPTSTAEDTE, EREIGNISSE, PUNKTE_KATEGORIEN, STAEDTE, WAREN } from '../../engine/data';
import { formatKurz } from '../../engine/kalender';
import { punkte } from '../../engine/punkte';
import type { App } from '../app';
import { h } from '../dom';
import { dm, tonnen } from '../format';
import { deckblatt } from './deckblatt';
import { hauptstadtTransport } from './hauptstadttransport';
import { markt } from './markt';
import { statistik2 } from './statistik2';

export function uebersicht(app: App): HTMLElement {
  const sp0 = app.s;
  const sp = app.ich;
  const A = sp0.parameter.anbauzeit;
  const plantagen = h('table', null, h('thead', null, h('tr', null, h('th', null, 'Plantage'), h('th', null, 'Besitzer'), ...[1, 2, 3, 4, 5, 6].map((i) => h('th', null, `Feld ${i}`)))),
    h('tbody', null, sp0.plantagen.map((pl, k) => h('tr', null, h('td', null, STAEDTE[k + 6]), h('td', null, pl.besitzer >= 0 ? sp0.spieler[pl.besitzer]!.name : h('span', { class: 'blass' }, 'frei')),
      ...pl.felder.map((f) => h('td', { style: { minWidth: '80px' } },
        f.ware >= 0 ? h('div', null, h('small', null, WAREN[f.ware]), f.ware < 10 ? h('div', { class: 'balken' }, h('div', { style: { width: `${Math.min(100, Math.max(0, (f.zaehler / A) * 100))}%` } })) : null)
          : f.zaehler < 0 && f.zaehler > -sp0.parameter.brachzeit ? h('small', { class: 'blass' }, `Brache noch ${sp0.parameter.brachzeit + f.zaehler} T.`) : h('small', { class: 'blass' }, '–')))))));
  // schmale Bildschirme: je Plantage eine Karte mit 6 Feldkacheln statt der breiten Tabelle (PLAN_MOBIL.md)
  const feldText = (f: { ware: number; zaehler: number }) =>
    f.ware >= 0 ? WAREN[f.ware]! : f.zaehler < 0 && f.zaehler > -sp0.parameter.brachzeit ? `Brache ${sp0.parameter.brachzeit + f.zaehler} T.` : '–';
  const plantagenKarten = h('div', { class: 'plantagenkarten nur-mobil' }, sp0.plantagen.map((pl, k) => h('div', { class: 'pkarte' },
    h('div', { class: 'zeile' }, h('b', null, STAEDTE[k + 6]), h('span', { class: 'blass' }, pl.besitzer >= 0 ? sp0.spieler[pl.besitzer]!.name : 'frei')),
    pl.besitzer >= 0 ? h('div', { class: 'pfelder' }, pl.felder.map((f, i) => h('div', { class: `pfeld ${f.ware >= 0 ? 'belegt' : ''}` }, h('small', null, `${i + 1}`), ' ', feldText(f),
      f.ware >= 0 && f.ware < 10 ? h('div', { class: 'balken' }, h('div', { style: { width: `${Math.min(100, Math.max(0, (f.zaehler / A) * 100))}%` } })) : null))) : null)));
  plantagen.classList.add('nur-desktop');
  const pkt = sp0.spieler.map((_, i) => punkte(sp0, i));
  const stand = h('table', null, h('thead', null, h('tr', null, h('th', null, 'Kategorie'), ...sp0.spieler.map((o) => h('th', { class: 'z' }, o.name)), h('th', { class: 'z' }, 'Optimum'))),
    h('tbody', null, PUNKTE_KATEGORIEN.map((kat, j) => h('tr', null, h('td', null, kat.name.replace('Orginal', 'Original')), ...pkt.map((x) => h('td', { class: 'z' }, String(x.kategorien[j]))), h('td', { class: 'z blass' }, String(kat.optimum)))),
      h('tr', null, h('th', null, 'Summe'), ...pkt.map((x) => h('th', { class: 'z' }, `${x.summe} von 460`)), h('td', null, ''))));
  const ereignisse = h('table', null, h('tbody', null, EREIGNISSE.map((e, i) => h('tr', null, h('td', null, e.replace('Reperatur', 'Reparatur')), h('td', { class: 'z' }, String(sp0.ereignisStatistik[i] ?? 0))))));
  const lager = h('table', null, h('thead', null, h('tr', null, h('th', null, 'Ware'), ...Array.from({ length: ANZAHL_HAUPTSTAEDTE }, (_, c) => h('th', { class: 'z' }, STAEDTE[c])))),
    h('tbody', null, WAREN.map((w, i) => h('tr', null, h('td', null, w), ...Array.from({ length: ANZAHL_HAUPTSTAEDTE }, (_, c) => h('td', { class: 'z' }, sp.lager[c]![i] ? tonnen(sp.lager[c]![i]!) : '–'))))));
  const termine = h('table', null, h('tbody', null, sp0.termingeschaefte.map((t, i) => h('tr', null, h('td', null, formatKurz(t.datum)), h('td', null, WAREN[t.ware]), h('td', null, STAEDTE[t.stadt]),
    h('td', { class: 'z' }, t.preis ? `${dm(t.preis)} DM/t` : ''), h('td', { class: 'z' }, sp.terminZusage[i] ? tonnen(sp.terminZusage[i]!) : '')))));
  const preise = h('table', null, h('tbody', null, WAREN.map((w, i) => h('tr', null, h('td', null, w), h('td', { class: 'z' }, `${dm(sp0.weltpreis[i]!)} DM/t`)))));
  const ausgeschlossen = sp.ausgeschlossen.map((x, c) => (x ? STAEDTE[c] : null)).filter(Boolean);
  // In Hauptstädten zeigt die Übersicht links unten „Transport / Lager, Markt / AUSGANG“ (`0xbbc2`, V_773a) [SCR:emulator]
  const hauptstadtBox = sp.inHauptstadt
    ? h('section', { class: 'papier hauptstadtbox' }, h('h3', null, STAEDTE[sp.stadt]),
        h('div', { class: 'knoepfe' },
          h('button', { onclick: () => app.zeige(hauptstadtTransport) }, 'Transport'), ' ',
          h('button', { onclick: () => app.zeige(markt) }, 'Lager, Markt')))
    : null;
  return h('main', { class: 'zeitlauf' }, app.kopf('Übersicht', () => app.zeige(deckblatt)),
    hauptstadtBox,
    h('section', { class: 'papier' }, h('h3', null, 'Plantagen'), plantagen, plantagenKarten, h('p', { class: 'blass' }, `Anbauzeit ${A} Tage, Brachzeit ${sp0.parameter.brachzeit} Tage. Der Balken zeigt den Fortschritt der Anbauzeit.`)),
    h('div', { class: 'spalten' },
      h('section', { class: 'papier' }, h('h3', null, 'Spielstand'), h('div', { class: 'scroll' }, stand)),
      h('section', { class: 'papier' }, h('h3', null, 'Ereignishäufigkeit'), ereignisse)),
    statistik2(),
    h('div', { class: 'spalten' },
      h('section', { class: 'papier' }, h('h3', null, 'Termingeschäfte'), termine, h('h3', { style: { marginTop: '14px' } }, 'Ausgeschlossen in:'), h('p', null, ausgeschlossen.length ? ausgeschlossen.join(', ') : 'keiner Stadt')),
      h('section', { class: 'papier' }, h('h3', null, 'Weltmarktpreise'), preise)),
    h('section', { class: 'papier' }, h('h3', null, `Lager von ${sp.name} in den Hauptstädten`), h('div', { class: 'scroll' }, lager)));
}
