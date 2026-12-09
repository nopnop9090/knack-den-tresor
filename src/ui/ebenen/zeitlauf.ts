/** Zeitlauf nach der Abreise (bildschirme.md „Zeitlauf, Fernschreiber, Spielerwechsel“). */
import { MALER, STAEDTE, WAREN } from '../../engine/data';
import { formatKurz, formatLang } from '../../engine/kalender';
import { MONATE, WOCHENTAGE } from '../../engine/data';
import { wochentag } from '../../engine/kalender';
import { terminRestbedarf, terminZusagen } from '../../engine/termin';
import { tresorAnzeige } from '../../engine/tresor';
import { zeitlauf, type Schritt } from '../../engine/zeitlauf';
import type { App } from '../app';
import { bildElement } from '../bilder';
import { h } from '../dom';
import { frage, jaNein, meldung, telegramm, zahlenbox } from '../dialog';
import { geld, tonnen, zahl } from '../format';
import { deckblatt } from './deckblatt';
import { rebellionSpielen } from './rebellion';
import { spielendeZeigen } from './spielende';

function zeitlaufBild(app: App): HTMLElement {
  const sp0 = app.s;
  const d = sp0.datum;
  return h('main', { class: 'zeitlauf' },
    h('header', { class: 'kopf' }, h('span', { class: 'titel' }, 'Unterwegs')),
    h('div', { class: 'spalten' },
      h('section', { class: 'papier kalenderblatt' },
        h('div', { class: 'blass' }, WOCHENTAGE[wochentag(d)]),
        h('div', { class: 'tag' }, String(d.tag)),
        h('div', { class: 'monat' }, `${MONATE[d.monat]!.name}. ${d.jahr}`)),
      h('section', { class: 'papier' }, h('h3', null, 'Reiseübersicht'),
        h('table', { class: 'reisende' }, h('thead', null, h('tr', null, h('th', null, 'Name'), h('th', null, 'Ort'), h('th', null, 'Ziel'), h('th', { class: 'z' }, 'Resttage'))),
          h('tbody', null, sp0.spieler.map((sp) => h('tr', null, h('td', null, sp.name), h('td', null, STAEDTE[sp.stadt]), h('td', null, STAEDTE[sp.ziel] ?? '–'), h('td', { class: 'z' }, String(Math.max(0, sp.restTage))))))))));
}

/** Nach Abreise oder Aufenthalt: Zeit bis zum nächsten Spieler laufen lassen. */
export async function zeitlaufStarten(app: App): Promise<void> {
  const g = zeitlauf(app.s, app.rng);
  let r = g.next();
  while (!r.done) {
    app.wurzel.replaceChildren(zeitlaufBild(app));
    const antwort = await schrittZeigen(app, r.value);
    if (r.value.typ === 'spielende') {
      await spielendeZeigen(app);
      return;
    }
    r = g.next(antwort);
  }
  if (app.s.beendet) {
    await spielendeZeigen(app);
    return;
  }
  app.autosave();
  app.zeige(deckblatt);
}

async function schrittZeigen(app: App, st: Schritt): Promise<unknown> {
  const sp0 = app.s;
  const kopf = formatLang(sp0.datum);
  switch (st.typ) {
    case 'meldung':
      await telegramm(st.meldung.text, kopf, st.meldung.art);
      return undefined;
    case 'terminangebot':
      await terminAngebot(app);
      return undefined;
    case 'frage':
      if (st.frage === 'tresor') {
        const sp = sp0.spieler[st.spieler]!;
        const z = await zahlenbox(`Tresor: Epoche ${st.epoche + 1}`, { text: `${st.text}\n${tresorAnzeige(sp)}`, max: 9 });
        return z === null ? -1 : z;
      }
      if (st.frage === 'angebot') {
        return frage(st.text, [{ text: 'Nein', wert: false, abbruch: true }, { text: 'Ja', wert: true, haupt: true }], 'Angebot', bildElement(st.bild));
      }
      return jaNein(st.text);
    case 'lotterie': {
      await frage(st.text, [{ text: 'Ziehung', wert: undefined, haupt: true }], 'Jahreslotterie', bildElement(st.bild));
      await meldung(`Gewinner ist ${sp0.spieler[st.gewinner]!.name}!\nDer ${MALER[st.bild]} kommt in die Galerie in ${STAEDTE[st.stadt]}.`, 'Jahreslotterie');
      return undefined;
    }
    case 'rebellion':
      await rebellionSpielen(app, st.k, st.anstifter);
      return undefined;
    case 'spielende':
      return undefined;
    case 'ankunft': {
      const sp = sp0.spieler[st.spieler]!;
      const zeilen: string[] = [];
      if (st.lohn !== undefined && st.lohn > 0) zeilen.push(`Löhne seit dem letzten Besuch: ${geld(st.lohn)}`);
      for (const e of st.ernte ?? []) if (e.menge > 0) zeilen.push(`Ernte Feld ${e.feld + 1}: ${tonnen(e.menge)} ${WAREN[e.ware]}`);
      if (st.plantagenpreis !== undefined) zeilen.push(`Die Plantage in ${STAEDTE[sp.stadt]} ist frei. Kaufpreis: ${geld(st.plantagenpreis)}`);
      if (zeilen.length) await meldung(zeilen.join('\n'), `Ankunft in ${STAEDTE[sp.stadt]}`);
      return undefined;
    }
  }
}

/**
 * Angebot eines neuen Termingeschäfts (termingeschaefte.md „Angebot“). Telegrammgebühren sind noch nicht
 * entschlüsselt (TODO-RE 0x1530e); die Lagerauskunft ist vorerst kostenlos (DEV-008).
 */
async function terminAngebot(app: App): Promise<void> {
  const sp0 = app.s;
  const i = sp0.termingeschaefte.length - 1;
  const t = sp0.termingeschaefte[i]!;
  for (;;) {
    const rest = terminRestbedarf(sp0, i);
    const text = `Warentermingeschäft: ${formatKurz(t.datum)}\n${geld(t.preis)} pro t ${WAREN[t.ware]} nach ${STAEDTE[t.stadt]}.\n` +
      (rest > 0 ? `Es werden noch ${zahl(rest)} t benötigt.` : 'Die gewünschte Menge kann geliefert werden. Danke!');
    const wahl = await frage<number>(text, [
      ...sp0.spieler.map((sp, p) => ({ text: `${sp.name} bietet an`, wert: p, deaktiviert: rest <= 0 })),
      { text: 'Info: Auf Lager', wert: -2 },
      { text: 'Weiter', wert: -1, haupt: true, abbruch: true },
    ], 'Termingeschäft');
    if (wahl === -1) return;
    if (wahl === -2) {
      await meldung(sp0.spieler.map((sp) => `${sp.name}: ${tonnen(sp.lager[t.stadt]![t.ware]!)} ${WAREN[t.ware]} in ${STAEDTE[t.stadt]}`).join('\n'), 'Telegramm: Auf Lager');
      continue;
    }
    const m = await zahlenbox(`${sp0.spieler[wahl]!.name}: Liefermenge`, { einheit: 't', max: rest, text: `${WAREN[t.ware]} nach ${STAEDTE[t.stadt]}, Liefertag ${formatKurz(t.datum)}` });
    if (m === null || m === 0) continue;
    const e = terminZusagen(sp0, wahl, m, i);
    if (!e.ok) await meldung(`Es werden noch ${zahl(e.rest)} t benötigt.`);
  }
}
