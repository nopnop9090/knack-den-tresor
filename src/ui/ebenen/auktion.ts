/** Auktion (bildschirme.md „Auktion“, auktion.md): Echtzeit-Countdown, Bieterwahl mit ↑/Return oder Klick. */
import { EPOCHEN, MALER, STAEDTE } from '../../engine/data';
import { auktionStarten, bieten, COUNTDOWN_TAKTE, LANGMAACK, zuschlag, type Auktionsstand } from '../../engine/auktion';
import { epocheVon } from '../../engine/tresor';
import type { App } from '../app';
import { bildElement } from '../bilder';
import { h, s } from '../dom';
import { meldung } from '../dialog';
import { geld } from '../format';
import { deckblatt } from './deckblatt';

/** Ein Takt in ms: 60 Takte ≈ 4,8 s wie im Original. */
const TAKT_MS = 80;

function halbkreis(anteil: number): SVGElement {
  const a = Math.PI * (1 - anteil);
  const x = 60 + 50 * Math.cos(a);
  const y = 60 - 50 * Math.sin(a);
  return s('svg', { viewBox: '0 0 120 66', width: 180, 'aria-hidden': 'true' },
    s('path', { d: 'M10,60 A50,50 0 0 1 110,60', fill: 'none', stroke: '#d3c8b0', 'stroke-width': 10 }),
    anteil > 0 ? s('path', { d: `M10,60 A50,50 0 0 1 ${x.toFixed(1)},${y.toFixed(1)}`, fill: 'none', stroke: anteil > 0.75 ? '#a8412f' : '#c3953a', 'stroke-width': 10 }) : null);
}

export function auktion(app: App): HTMLElement {
  const sp0 = app.s;
  const stand: Auktionsstand = auktionStarten(sp0);
  let takt = 0;
  let wahl = 0;
  let laeuft = true;
  const kreis = h('div');
  const hoechst = h('div', { style: { fontSize: '1.2rem' } });
  const bieterBox = h('div', { style: { display: 'grid', gap: '8px' } });
  const zeichneStand = () => {
    kreis.replaceChildren(halbkreis(takt / COUNTDOWN_TAKTE));
    hoechst.replaceChildren(h('div', { class: 'blass' }, 'Höchstbieter'), h('b', null, stand.hoechstbieter === LANGMAACK ? 'Langmaack' : sp0.spieler[stand.hoechstbieter]!.name),
      h('div', { style: { fontSize: '1.6rem', fontWeight: 700 } }, geld(stand.preis)));
    bieterBox.replaceChildren(...(stand.bieter.length
      ? stand.bieter.map((p, i) => h('button', { class: i === wahl ? 'haupt' : '', onclick: () => { wahl = i; gebot(); } }, `${sp0.spieler[p]!.name} bietet`, h('small', { class: 'blass' }, ` [${i + 1}]`)))
      : [h('p', { class: 'blass' }, 'Niemand kann bieten.')]));
  };
  const gebot = () => {
    if (!laeuft || !stand.bieter.length) return;
    bieten(sp0, stand, stand.bieter[wahl]!, app.rng);
    takt = 0;
    zeichneStand();
  };
  const ende = async () => {
    laeuft = false;
    clearInterval(timer);
    const z = zuschlag(sp0, stand, app.rng);
    if (z.art === 'langmaack') await meldung(`Langmaack ersteigert einen ${MALER[stand.bild]}.`);
    else if (z.art === 'faelschung-entlarvt') await meldung(`Das Bild wird als Fälschung entlarvt!`);
    else {
      await meldung(`${sp0.spieler[z.spieler]!.name} ersteigert den ${MALER[stand.bild]} für ${geld(z.preis)}.` +
        (z.zifferAufgedeckt ? `\n\nDie Epoche ${EPOCHEN[epocheVon(z.platz)]} ist vollständig: Die Tresorziffer ist jetzt bekannt.` : ''));
    }
    app.zeige(deckblatt);
  };
  const timer = setInterval(() => {
    if (!laeuft) return;
    if (!document.body.contains(kreis)) {
      clearInterval(timer);
      return;
    }
    if (document.querySelector('.schleier')) return;
    takt++;
    zeichneStand();
    if (takt >= COUNTDOWN_TAKTE) void ende();
  }, TAKT_MS);
  app.tasten((e) => {
    if (!laeuft) return;
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      wahl = (wahl + (e.key === 'ArrowUp' ? 1 : stand.bieter.length - 1)) % Math.max(1, stand.bieter.length);
      zeichneStand();
    } else if (e.key === 'Enter' || e.key === ' ') gebot();
    else if (/^[1-4]$/.test(e.key) && Number(e.key) <= stand.bieter.length) {
      wahl = Number(e.key) - 1;
      gebot();
    } else return;
    e.preventDefault();
  });
  zeichneStand();
  return h('main', { class: 'zeitlauf' },
    h('header', { class: 'kopf' }, h('span', { class: 'titel' }, `Auktion in ${STAEDTE[stand.stadt]}`)),
    h('div', { class: 'spalten', style: { gridTemplateColumns: '1.2fr 1fr' } },
      h('section', { class: 'papier' }, h('div', { class: 'blass' }, 'Es wird angeboten:'), h('h2', null, `${MALER[stand.bild]} (${EPOCHEN[Math.floor(stand.bild / 5)]})`),
        bildElement(stand.bild), h('p', null, `zum Preise von: ${geld(stand.preis)}`)),
      h('section', { class: 'papier', style: { display: 'grid', gap: '14px', alignContent: 'start' } }, kreis, hoechst,
        h('div', null, h('h3', null, 'Es können bieten'), bieterBox),
        h('p', { class: 'blass' }, 'Bieten: Klick auf den Namen, Zifferntaste, oder ↑ zum Wählen und Return. Ohne Gebot bis zum Ende des Countdowns ersteigert Langmaack das Bild.'))));
}
