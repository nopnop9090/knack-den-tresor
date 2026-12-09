/** Markt und Lager (bildschirme.md, wirtschaft.md, transport.md). */
import { ANZAHL_HAUPTSTAEDTE, ERDOEL, FELDER, STAEDTE, WAREN } from '../../engine/data';
import { FRACHTER, TANKER } from '../../engine/zustand';
import { arbeiterJeHa, feldertrag, PLANTAGENSTADT_OFFSET, verkaufen, verkaufspreis } from '../../engine/plantage';
import { transportieren, transportpreisJeT } from '../../engine/transport';
import type { App } from '../app';
import { h } from '../dom';
import { auswahl, frage, meldung, zahlenbox } from '../dialog';
import { dm, geld, tonnen, zahl } from '../format';
import { deckblatt } from './deckblatt';

export async function transportDialog(app: App, ware: number, max: number): Promise<void> {
  const sp0 = app.s;
  const sp = app.ich;
  const ziel = await auswahl(`${WAREN[ware]} transportieren`, Array.from({ length: ANZAHL_HAUPTSTAEDTE }, (_, c) => ({
    text: STAEDTE[c]!, wert: c, deaktiviert: c === sp.stadt, info: c === sp.stadt ? 'hier' : `${dm(transportpreisJeT(sp0, sp.stadt, c, ware))} DM/t`,
  })), 'Wohin soll die Ware gebracht werden?');
  if (ziel === null) return;
  const m = await zahlenbox('Transportmenge', { max, einheit: 't', text: `${WAREN[ware]} nach ${STAEDTE[ziel]}` });
  if (!m) return;
  // Wie im Original: zu wenig Bargeld ist nur eine Warnung (TRANSPORT / ABBRUCH, transport.md)
  const k = sp.stadt - PLANTAGENSTADT_OFFSET;
  const kap = sp.inHauptstadt ? m : sp0.plantagen[k]!.schiffe[ware === ERDOEL ? TANKER : FRACHTER]!.kapazitaet;
  const kosten = Math.min(m, kap) * transportpreisJeT(sp0, sp.stadt, ziel, ware);
  if (kosten > sp.bargeld && (sp.inHauptstadt || kap > 0)) {
    const ok = await frage(`Ihr Barvermögen reicht für den\nTransport von ${WAREN[ware]} nicht aus.\nDifferenzbetrag: ${geld(kosten - sp.bargeld)}\nGuthaben: ${geld(sp.bargeld)}`,
      [{ text: 'Transport', wert: true }, { text: 'Abbruch', wert: false, haupt: true, abbruch: true }]);
    if (!ok) return;
  }
  const e = transportieren(sp0, sp0.amZug, ware, ziel, m);
  if (e.ok) return meldung(`${tonnen(e.menge)} ${WAREN[ware]} nach ${STAEDTE[ziel]}.\nKosten: ${geld(e.kosten)}`);
  const texte: Record<string, string> = {
    'kein-tanker': 'Sie müssen sich erst einen Tanker kaufen.\n(Tankerkauf in der Zentrale)',
    'kein-schiff': 'Es liegt kein Schiff im Hafen.\nKein Transport möglich',
    menge: 'So viel ist nicht auf Lager.',
    'nicht-erlaubt': 'Transport nicht möglich.',
  };
  await meldung(texte[e.grund]!);
}

export function markt(app: App): HTMLElement {
  const sp0 = app.s;
  const p = sp0.amZug;
  const sp = app.ich;
  const lager = sp.lager[sp.stadt]!;
  const k = sp.stadt - PLANTAGENSTADT_OFFSET;
  const pl = sp.inHauptstadt ? null : sp0.plantagen[k]!;
  const eigene = pl?.besitzer === p;
  const zeilen = WAREN.map((w, i) => h('tr', null,
    h('td', null, w), h('td', { class: 'z' }, dm(verkaufspreis(sp0, i, sp.inHauptstadt))),
    h('td', { class: 'z' }, zahl(lager[i]!)),
    pl ? h('td', { class: 'z' }, eigene ? zahl(pl.inlandTeil[i]!) : '–') : null,
    pl ? h('td', { class: 'z' }, eigene ? zahl(pl.exportTeil[i]!) : '–') : null,
    h('td', { class: 'z' },
      h('button', { class: 'klein', disabled: lager[i]! <= 0, onclick: async () => {
        const m = await zahlenbox(`${w} verkaufen`, { max: lager[i]!, einheit: 't', text: `${dm(verkaufspreis(sp0, i, sp.inHauptstadt))} DM je t` });
        if (!m) return;
        if (m > lager[i]!) return meldung('So viel ist nicht auf Lager.');
        const erl = verkaufen(sp0, p, i, m);
        await meldung(`Erlös: ${geld(erl)}`);
        app.zeichnen();
      } }, 'Verkaufen'), ' ',
      sp.inHauptstadt && sp0.enhanced !== false ? h('button', { class: 'klein', disabled: lager[i]! <= 0, onclick: async () => { await transportDialog(app, i, lager[i]!); app.zeichnen(); } }, 'Transport') : null)));
  const felder = pl && eigene
    ? h('section', { class: 'papier' }, h('h3', null, 'Felder'), h('table', null,
        h('thead', null, h('tr', null, h('th', null, 'Feld'), h('th', null, 'An/Abbau'), h('th', { class: 'z' }, 'Ertrag je Tag'), h('th', { class: 'z' }, 'Arbeiter'), h('th', { class: 'z' }, 'Lohn je Tag'))),
        h('tbody', null, pl.felder.map((f, i) => h('tr', null, h('td', null, String(i + 1)), h('td', null, f.ware >= 0 ? WAREN[f.ware] : '–'),
          h('td', { class: 'z' }, f.ware >= 0 ? tonnen(feldertrag(sp0, k, i, 1)) : '–'),
          h('td', { class: 'z' }, f.ware >= 0 ? zahl(FELDER[i]!.ha * arbeiterJeHa(f.ware)) : '–'),
          h('td', { class: 'z' }, f.ware >= 0 ? geld(FELDER[i]!.ha * arbeiterJeHa(f.ware) * sp0.teuerung) : '–'))))),
        h('p', { class: 'blass' }, `Letzter Besuch vor ${sp.letzterBesuch[sp.stadt]} Tagen`))
    : null;
  return h('main', { class: 'zeitlauf' }, app.kopf(`Markt und Lager: ${STAEDTE[sp.stadt]}`, () => app.zeige(deckblatt)),
    h('section', { class: 'papier' },
      h('p', { class: 'blass' }, sp.inHauptstadt ? `Verkaufspreis in der Hauptstadt: Weltmarktpreis · 0,6.${sp0.enhanced !== false ? ' Transport in eine andere Hauptstadt sofort ins dortige Lager.' : ''}` : 'Inlandsverkauf: Weltmarktpreis · 0,3. Verschiffen nur aus dem Exportteil (Transport).'),
      h('table', null, h('thead', null, h('tr', null, h('th', null, 'Ware'), h('th', { class: 'z' }, 'DM je t'), h('th', { class: 'z' }, 'Lager (t)'),
        pl ? h('th', { class: 'z' }, 'Inlandsteil') : null, pl ? h('th', { class: 'z' }, 'Exportteil') : null, h('th', null, ''))), h('tbody', null, zeilen))),
    felder);
}
