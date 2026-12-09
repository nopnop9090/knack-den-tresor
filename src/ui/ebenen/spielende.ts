/** Spielende und Bestenliste (jahreswechsel.md „Spielende“; Bestenliste im Browser statt ALL_STAR.DAT, DEV-002). */
import { PUNKTE_KATEGORIEN } from '../../engine/data';
import { punkte } from '../../engine/punkte';
import { spielergebnis } from '../../engine/spielende';
import type { App } from '../app';
import { h } from '../dom';
import { frage, jaNein, telegramm } from '../dialog';
import { AUTOSAVE, bestenliste, bestenlisteEintragen, bestenlisteLoeschen, loeschen } from '../speicher';
import { titel } from './start';

export async function bestenlisteAnzeige(markiert = -1): Promise<void> {
  const l = bestenliste();
  const tab = l.length
    ? h('table', null, h('thead', null, h('tr', null, h('th', null, 'Platz'), h('th', null, 'Name'), h('th', { class: 'z' }, 'Punkte'), h('th', { class: 'z' }, 'Spieler'), h('th', { class: 'z' }, 'Ende'))),
        h('tbody', null, l.map((e, i) => h('tr', { style: { fontWeight: i === markiert ? 700 : 400 } }, h('td', null, String(i + 1)), h('td', null, e.name), h('td', { class: 'z' }, String(e.punkte)), h('td', { class: 'z' }, String(e.spieler)), h('td', { class: 'z' }, String(e.jahr))))))
    : h('p', { class: 'blass' }, 'Die Bestenliste ist leer.');
  const loeschenWahl = await frage(tab, [{ text: 'Bestenliste löschen', wert: true }, { text: 'OK', wert: false, haupt: true, abbruch: true }], 'Bestenliste');
  if (loeschenWahl && (await jaNein('Möchten Sie die Bestenliste löschen?'))) bestenlisteLoeschen();
}

export async function spielendeZeigen(app: App): Promise<void> {
  const sp0 = app.s;
  sp0.beendet = true;
  loeschen(AUTOSAVE);
  await telegramm('+++ Wichtige Meldung +++\nDas Spiel ist zu Ende. Es wird gleich bekannt gegeben, wer der Gewinner des Spieles ist und ob eine Aufnahme in die Bestenliste erfolgen kann.', 'Spielende');
  const e = spielergebnis(sp0, app.rng);
  sp0.sieger = e.sieger;
  const sieger = sp0.spieler[e.sieger]!;
  const pk = punkte(sp0, e.sieger);
  const platz = bestenlisteEintragen({ name: sieger.name, punkte: e.wertung[e.sieger]!, spieler: sp0.spieler.length, jahr: sp0.datum.jahr, datum: new Date().toISOString() });
  app.wurzel.replaceChildren(h('main', { class: 'papier', style: { textAlign: 'center' } },
    h('h1', null, `Gewinner: ${sieger.name}`),
    h('p', null, e.vorzeitig ? `${sieger.name} hat alle 40 Originale in der Ausstellung versammelt.` : 'Das Jahr 1980 ist erreicht.'),
    h('table', { style: { maxWidth: '520px', margin: '0 auto' } }, h('tbody', null, PUNKTE_KATEGORIEN.map((k, j) => h('tr', null, h('td', null, k.name.replace('Orginal', 'Original')), h('td', { class: 'z' }, String(pk.kategorien[j])))),
      h('tr', null, h('th', null, 'Summe'), h('th', { class: 'z' }, `${pk.summe} von 460`)))),
    !e.vorzeitig ? h('p', { class: 'blass' }, sp0.spieler.map((sp, i) => `${sp.name}: ${e.wertung[i]} Punkte`).join(' · ')) : null,
    h('p', null, platz >= 0 ? `Aufnahme in die Bestenliste auf Platz ${platz + 1}.` : 'Keine Aufnahme in die Bestenliste.'),
    h('div', { class: 'leiste', style: { justifyContent: 'center' } }, h('button', { onclick: () => bestenlisteAnzeige(platz) }, 'Bestenliste'), h('button', { class: 'haupt', onclick: () => app.zeige(titel) }, 'Zum Titel'))));
}
