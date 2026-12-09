/** Tresor abspeichern (bildschirme.md): Speichern im Browser statt Diskette (DEV-002), Export als Datei. */
import type { App } from '../app';
import { h } from '../dom';
import { jaNein, meldung, textEingabe } from '../dialog';
import { exportieren, liste, loeschen, speichern, type Spielstand, FORMAT } from '../speicher';
import { deckblatt } from './deckblatt';
import { titel } from './start';

export function speichernEbene(app: App): HTMLElement {
  const staende = liste();
  const aktuell = (): Spielstand => ({ format: FORMAT, name: app.standName, gespeichert: new Date().toISOString(), rng: app.rng.state, spiel: app.s });
  return h('main', { class: 'zeitlauf' }, app.kopf('Tresor abspeichern', () => app.zeige(deckblatt)),
    h('section', { class: 'papier' },
      h('div', { class: 'leiste' },
        h('button', { class: 'haupt', onclick: async () => {
          const name = await textEingabe('Abspeichern', 'Name des Spielstands:', { vorgabe: app.standName, max: 40 });
          if (!name) return;
          app.standName = name;
          speichern(name, name, app.s, app.rng.state);
          await meldung('Der Spielstand wurde im Browser gespeichert.');
          app.zeichnen();
        } }, 'Abspeichern'),
        h('button', { onclick: () => exportieren(aktuell()) }, 'Als Datei exportieren'),
        h('button', { onclick: async () => {
          if (await jaNein('Spiel beenden? Nicht gespeicherte Züge gehen verloren (der Zugbeginn ist automatisch gesichert).')) app.zeige(titel);
        } }, 'Ende')),
      h('p', { class: 'blass' }, 'Spielstände bleiben in diesem Browser. Mit „Als Datei exportieren“ lässt sich ein Spiel auf einen anderen Rechner mitnehmen.')),
    h('section', { class: 'papier' }, h('h3', null, 'Gespeicherte Spiele'),
      staende.length ? h('table', null, h('tbody', null, staende.map((x) => h('tr', null, h('td', null, x.slot === 'autosave' ? 'Automatisch (Zugbeginn)' : x.stand.name),
        h('td', { class: 'blass' }, new Date(x.stand.gespeichert).toLocaleString('de-DE')),
        h('td', { class: 'z' }, x.slot === 'autosave' ? '' : h('button', { class: 'klein', onclick: async () => {
          if (await jaNein(`Spielstand „${x.stand.name}“ löschen?`)) {
            loeschen(x.slot);
            app.zeichnen();
          }
        } }, 'Löschen'))))))
        : h('p', { class: 'blass' }, 'Noch keine.')));
}
