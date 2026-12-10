/** Galerie (bildschirme.md „Galerie“, galerie.md). */
import { EPOCHEN, MALER, STAEDTE } from '../../engine/data';
import { bildVerkaufen, detektivBeauftragen, verkaufWarnung, zurAusstellung } from '../../engine/galerie';
import type { Meldung } from '../../engine/meldung';
import { KEIN_ORT } from '../../engine/zustand';
import type { App } from '../app';
import { bildElement, bildNachweis } from '../bilder';
import { h } from '../dom';
import { frage, jaNein, meldung } from '../dialog';
import { geld } from '../format';
import { MALERTEXTE } from '../malertexte';
import { deckblatt } from './deckblatt';

let epoche = 0;

function nachweis(b: number): HTMLElement | null {
  const n = bildNachweis(b);
  if (!n?.werk) return null;
  return h('div', { class: 'blass', style: { fontSize: '0.8rem' } }, n.werk, n.quelle ? [' · ', h('a', { href: n.quelle, target: '_blank', rel: 'noopener' }, n.lizenz === 'CC0' ? 'Quelle (CC0)' : 'Quelle (gemeinfrei)')] : null);
}

export function galerie(app: App): HTMLElement {
  const sp0 = app.s;
  const p = sp0.amZug;
  const sp = app.ich;
  const hier = sp.stadt;
  const plaetze = Array.from({ length: 5 }, (_, n) => {
    const b = epoche * 5 + n;
    const orig = sp.bilder[b]!.stadt === hier;
    const fake = sp.bilder[b + 40]!.stadt === hier;
    return { b, platz: orig ? b : fake ? b + 40 : null, beide: orig && fake };
  });
  const blaettern = (d: number) => {
    epoche = (epoche + d + 8) % 8;
    app.zeichnen();
  };
  app.tasten((e) => {
    if (document.querySelector('.schleier')) return;
    if (e.key === 'ArrowUp') blaettern(-1);
    else if (e.key === 'ArrowDown') blaettern(1);
  });
  const verkaufen = async (b: number) => {
    const wert = [b, b + 40].reduce((a, x) => a + (sp.bilder[x]!.stadt === hier ? sp.bilder[x]!.wert : 0), 0);
    if (verkaufWarnung(sp0, p, b)) {
      const ok = await frage(`ACHTUNG!!! Sie verkaufen Ihr ${MALER[b]} Original und die Fälschung zusammen.`, [{ text: 'Nicht OK', wert: false, abbruch: true, haupt: true }, { text: 'OK', wert: true }]);
      if (!ok) return;
    } else if (!(await jaNein(`${MALER[b]} für ${geld(wert * 0.9)} verkaufen? (90 % des Wertes)`))) return;
    const erl = bildVerkaufen(sp0, p, b, app.rng);
    await meldung(`Erlös: ${geld(erl)}`);
    app.zeichnen();
  };
  const transport = async () => {
    const out: Meldung[] = [];
    const gestohlen = zurAusstellung(sp0, p, epoche, app.rng, out);
    if (gestohlen >= 0) {
      const kosten = sp0.grundpreis[gestohlen % 40]!;
      const det = await frage(out.shift()!.text, [{ text: 'Das ist schade', wert: false, haupt: true }, { text: `Detektivkosten: ${geld(kosten)}`, wert: true }], 'Diebstahl');
      if (det) detektivBeauftragen(sp0, p, gestohlen);
    } else await meldung(`Die Bilder der Epoche ${EPOCHEN[epoche]} sind in ${STAEDTE[sp0.ausstellungsstadt]} angekommen.`);
    app.zeichnen();
  };
  const imOrt = plaetze.some((x) => x.platz !== null);
  return h('main', { class: 'zeitlauf' }, app.kopf(`Galerie ${STAEDTE[hier]}`, () => app.zeige(deckblatt)),
    h('section', { class: 'papier' },
      h('div', { class: 'zeile' }, h('button', { onclick: () => blaettern(-1), 'aria-label': 'Epoche zurück' }, '↑'), h('h2', { style: { margin: 0 } }, `Epoche ${epoche + 1}: ${EPOCHEN[epoche]}`),
        h('button', { onclick: () => blaettern(1), 'aria-label': 'Epoche vor' }, '↓'),
        h('span', { style: { marginLeft: 'auto' } }, h('button', { disabled: !imOrt || hier === sp0.ausstellungsstadt, onclick: transport }, `Transport zur Ausstellung (${STAEDTE[sp0.ausstellungsstadt]})`))),
      h('div', { class: 'galerie', style: { marginTop: '14px' } }, plaetze.map((x, n) => h('figure', null,
        bildElement(x.platz, x.platz === null),
        h('figcaption', null, h('b', null, `${n + 1}. ${MALER[x.b]}`), nachweis(x.b), x.platz !== null ? h('div', { class: 'blass' }, `Wert ${geld([x.b, x.b + 40].reduce((a, y) => a + (sp.bilder[y]!.stadt === hier ? sp.bilder[y]!.wert : 0), 0))}`) : h('div', { class: 'blass' }, 'nicht hier'),
          h('div', null, x.platz !== null ? h('button', { class: 'klein', onclick: () => verkaufen(x.b) }, 'Verkaufen') : null, ' ',
            // Information (Original: Lexikontext nach Nummer); Texte neu geschrieben, DEV-004
            h('button', { class: 'klein', onclick: () => meldung(MALERTEXTE[x.b]!, `${n + 1}. ${MALER[x.b]}`) }, 'Information')))))),
      h('p', { class: 'blass' }, hier === sp0.ausstellungsstadt ? 'Diese Stadt ist die Ausstellungsstadt.' : 'Gezeigt werden nur Bilder, die in dieser Stadt liegen. Verkauf zu 90 % des Wertes.')),
    sp.bilder.some((b) => b.stadt !== KEIN_ORT && b.stadt !== hier) ? h('section', { class: 'papier blass' }, 'Weitere Bilder liegen in anderen Städten (siehe Sammlung).') : null);
}
