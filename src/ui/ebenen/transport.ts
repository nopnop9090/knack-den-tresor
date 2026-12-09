/** Transport und Zentrale (bildschirme.md, transport.md). */
import { ANZAHL_HAUPTSTAEDTE, STAEDTE, WAREN, ERDOEL } from '../../engine/data';
import { formatKurz } from '../../engine/kalender';
import { PLANTAGENSTADT_OFFSET } from '../../engine/plantage';
import { imHafen, KAPAZITAET, kapazitaetAendern, reparaturpreisJeProzent, reparieren, schiffsfahrzeit, tankerKaufen, tankerpreis, transportpreisJeT } from '../../engine/transport';
import { FRACHTER, TANKER, type Schiff } from '../../engine/zustand';
import type { App } from '../app';
import { h } from '../dom';
import { frage, jaNein, meldung, zahlenbox } from '../dialog';
import { dm, geld, tonnen, zahl } from '../format';
import { deckblatt } from './deckblatt';
import { transportDialog } from './markt';

const SCHIFF = ['Tanker', 'Frachter'];

function schiffStatus(s: Schiff, k: number): string {
  if (s.kapazitaet === 0) return 'nicht vorhanden';
  if (imHafen(s)) return 'im Hafen';
  if (s.ziel >= 12) return `unterwegs nach ${STAEDTE[s.ziel - 12]} (${tonnen(s.ladung)} ${WAREN[s.ware] ?? ''}), noch ${Math.max(0, s.restTage)} Tage`;
  return `auf der Rückfahrt nach ${STAEDTE[k + PLANTAGENSTADT_OFFSET]}, noch ${Math.max(0, s.restTage)} Tage`;
}

function nichtEigene(app: App, titel: string): HTMLElement {
  return h('main', { class: 'zeitlauf' }, app.kopf(titel, () => app.zeige(deckblatt)), h('section', { class: 'papier' }, 'Diese Plantage gehört Ihnen nicht. Sie können hier nichts ernten, transportieren oder lagern.'));
}

export function transport(app: App): HTMLElement {
  const sp0 = app.s;
  const p = sp0.amZug;
  const sp = app.ich;
  const k = sp.stadt - PLANTAGENSTADT_OFFSET;
  const pl = sp0.plantagen[k]!;
  if (pl.besitzer !== p) return nichtEigene(app, 'Transport');
  const preise = h('table', null, h('thead', null, h('tr', null, h('th', null, 'Nach'), h('th', { class: 'z' }, 'DM je t'), h('th', { class: 'z' }, 'Erdöl DM je t'), h('th', { class: 'z' }, 'Schiff (Tage)'))),
    h('tbody', null, Array.from({ length: ANZAHL_HAUPTSTAEDTE }, (_, c) => h('tr', null, h('td', null, STAEDTE[c]),
      h('td', { class: 'z' }, dm(transportpreisJeT(sp0, sp.stadt, c, 0))), h('td', { class: 'z' }, dm(transportpreisJeT(sp0, sp.stadt, c, ERDOEL))),
      h('td', { class: 'z' }, String(schiffsfahrzeit(sp.stadt, c)))))));
  const exportlager = h('table', null, h('thead', null, h('tr', null, h('th', null, 'Ware'), h('th', { class: 'z' }, 'Exportteil'), h('th', null, ''))),
    h('tbody', null, WAREN.map((w, i) => (pl.exportTeil[i]! > 0 ? h('tr', null, h('td', null, w), h('td', { class: 'z' }, tonnen(pl.exportTeil[i]!)),
      h('td', { class: 'z' }, h('button', { class: 'klein', onclick: async () => { await transportDialog(app, i, pl.exportTeil[i]!); app.zeichnen(); } }, 'Verschiffen'))) : null))));
  const termine = h('table', null, h('thead', null, h('tr', null, h('th', null, 'Termin'), h('th', null, 'Ware'), h('th', null, 'Lieferstadt'), h('th', { class: 'z' }, 'Zusage'), h('th', { class: 'z' }, 'dort auf Lager'))),
    h('tbody', null, sp0.termingeschaefte.map((t, i) => h('tr', null, h('td', { style: { whiteSpace: 'nowrap' } }, formatKurz(t.datum)), h('td', null, WAREN[t.ware]), h('td', null, STAEDTE[t.stadt]),
      h('td', { class: 'z' }, sp.terminZusage[i] ? tonnen(sp.terminZusage[i]!) : '–'), h('td', { class: 'z' }, tonnen(sp.lager[t.stadt]![t.ware]!))))));
  return h('main', { class: 'zeitlauf' }, app.kopf(`Transport ${STAEDTE[sp.stadt]}`, () => app.zeige(deckblatt)),
    h('div', { class: 'spalten' },
      h('section', { class: 'papier' }, h('h3', null, 'Schiffe'), h('table', null, h('tbody', null, [TANKER, FRACHTER].map((nr) => {
        const s = pl.schiffe[nr]!;
        return h('tr', null, h('td', null, SCHIFF[nr]), h('td', null, s.kapazitaet ? `${tonnen(s.kapazitaet)}, Zustand ${s.zustand} %` : ''), h('td', null, schiffStatus(s, k)));
      }))), h('p', { class: 'blass' }, 'Erdöl fährt mit dem Tanker, alles andere mit dem Frachter. Die Menge wird auf die Schiffskapazität gekürzt.'),
        h('button', { onclick: () => app.zeige(zentrale) }, 'Zentrale (Werft)')),
      h('section', { class: 'papier' }, h('h3', null, 'Exportlager'), pl.exportTeil.some((x) => x > 0) ? exportlager : h('p', { class: 'blass' }, 'Kein Exportteil auf Lager.'))),
    h('div', { class: 'spalten' }, h('section', { class: 'papier' }, h('h3', null, 'Transportpreise'), preise), h('section', { class: 'papier' }, h('h3', null, 'Termingeschäfte'), h('div', { class: 'scroll' }, termine))));
}

export function zentrale(app: App): HTMLElement {
  const sp0 = app.s;
  const p = sp0.amZug;
  const sp = app.ich;
  const k = sp.stadt - PLANTAGENSTADT_OFFSET;
  const pl = sp0.plantagen[k]!;
  if (pl.besitzer !== p) return nichtEigene(app, 'Zentrale');
  const karte = (nr: number) => {
    const s = pl.schiffe[nr]!;
    const name = SCHIFF[nr]!;
    const g = KAPAZITAET[nr as 0 | 1];
    const hafen = imHafen(s);
    const nichtImHafen = () => meldung(`Der ${name} befindet sich nicht im Hafen.\nEs sind keine Bauausführungen an diesem Schiff möglich.`);
    if (s.kapazitaet === 0) {
      return h('section', { class: 'papier' }, h('h3', null, name), h('p', null, 'Sie besitzen noch keinen Tanker.'),
        h('button', { class: 'haupt', onclick: async () => {
          if (!(await jaNein(`Tanker (20.000 t) für ${geld(tankerpreis(sp0))} kaufen?`))) return;
          tankerKaufen(sp0, p);
          app.zeichnen();
        } }, `Tanker kaufen (${geld(tankerpreis(sp0))})`));
    }
    return h('section', { class: 'papier' }, h('h3', null, name),
      h('table', null, h('tbody', null,
        h('tr', null, h('td', null, 'Zustand'), h('td', null, h('div', { class: 'balken' }, h('div', { style: { width: `${s.zustand}%` } })), `${s.zustand} %`)),
        h('tr', null, h('td', null, 'Kapazität'), h('td', null, `${tonnen(s.kapazitaet)} (${zahl(g.min)} bis ${zahl(g.max)} t)`)),
        h('tr', null, h('td', null, 'Route'), h('td', null, schiffStatus(s, k))),
        h('tr', null, h('td', null, 'Wartungsvertrag'), h('td', null, pl.wartungsvertrag ? 'ja' : 'nein')))),
      h('div', { class: 'leiste' },
        h('button', { disabled: s.zustand >= 100, onclick: async () => {
          if (!hafen) return nichtImHafen();
          const pr = await zahlenbox(`${name} reparieren`, { max: 100 - s.zustand, einheit: '%', text: `1 % kostet ${geld(reparaturpreisJeProzent(sp0, nr))}` });
          if (!pr) return;
          reparieren(sp0, p, nr, pr);
          app.zeichnen();
        } }, 'Reparieren'),
        h('button', { onclick: async () => {
          if (!hafen) return nichtImHafen();
          const wahl = await frage<number>(`Kapazität des ${name}s ändern (in 1000 t).\nAusbau: 1000 t kosten ${geld(Math.trunc((4 * sp0.tagessatz) / (nr + 1)))}.\nRückbau: Erstattung ${geld(Math.trunc((2 * sp0.tagessatz) / (nr + 1)))} je 1000 t.`,
            [{ text: 'Erhöhen', wert: 1 }, { text: 'Verringern', wert: -1 }, { text: 'Abbruch', wert: 0, haupt: true, abbruch: true }], 'Kapazität');
          if (!wahl) return;
          const max = wahl > 0 ? (g.max - s.kapazitaet) / 1000 : (s.kapazitaet - g.min) / 1000;
          const n = await zahlenbox(wahl > 0 ? 'Erhöhen um … (1000 t)' : 'Verringern um … (1000 t)', { max, einheit: '× 1000 t' });
          if (!n) return;
          if (!kapazitaetAendern(sp0, p, nr, wahl * n)) await meldung(`Kapazität ${zahl(g.min)} bis ${zahl(g.max)} t.`);
          app.zeichnen();
        } }, 'Kapazität ändern')));
  };
  return h('main', { class: 'zeitlauf' }, app.kopf(`Zentrale ${STAEDTE[sp.stadt]}`, () => app.zeige(transport)),
    h('div', { class: 'spalten' }, karte(TANKER), karte(FRACHTER)),
    h('section', { class: 'papier blass' }, `Tagessatz der Werft: ${geld(sp0.tagessatz)}. Der LKW-Transport zum Hafen ist im Original nur Anzeige.`));
}
