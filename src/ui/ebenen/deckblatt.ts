/** Deckblatt (bildschirme.md „Deckblatt“): Notizblock und Kacheln. */
import { MALER, STAEDTE, WAREN } from '../../engine/data';
import { formatKurz, formatLang } from '../../engine/kalender';
import { ebenenwechsel } from '../../engine/reisen';
import type { App, Bildschirm } from '../app';
import { bildUrl } from '../bilder';
import { h } from '../dom';
import { meldung } from '../dialog';
import { geld } from '../format';
import { auktion } from './auktion';
import { bank } from './bank';
import { galerie } from './galerie';
import { markt } from './markt';
import { plantage } from './plantage';
import { reisen } from './reisen';
import { sammlung } from './sammlung';
import { speichernEbene } from './speichern';
import { transport } from './transport';
import { uebersicht } from './uebersicht';
import { auktionHeute } from '../../engine/auktion';

function punktZeile(links: string, rechts: string, extra = ''): HTMLElement {
  return h('div', null, h('span', null, links), h('span', { class: 'punkte' }), h('span', null, rechts), extra ? h('span', { class: 'gruen' }, extra) : null);
}

/** Wechsel vom Deckblatt in eine Ebene, mit Ebenenwechsel-Zähler (V_7aac). */
export async function wechsel(app: App, ziel: Bildschirm): Promise<void> {
  if (ebenenwechsel(app.s)) await meldung('Bitte beeilen Sie sich.\nDer letzte Zug des heutigen Tages wartet auf Sie.');
  app.zeige(ziel);
}

function kachel(titel: string, text: string, icon: Node | string, aktion: () => void, fokus: string): HTMLElement {
  return h('button', { class: 'kachel', onclick: aktion, 'data-fokus': fokus },
    h('span', { class: 'icon' }, icon), h('span', null, h('b', null, titel), h('small', null, text)));
}

function bildIcon(platz: number): HTMLElement {
  return h('img', { src: bildUrl(platz), alt: '' });
}

export function deckblatt(app: App): HTMLElement {
  const sp0 = app.s;
  const sp = app.ich;
  const hauptstadt = sp.inHauptstadt;
  const auktionen = sp0.auktionen.slice(0, 4);
  const notiz = h('section', { class: 'papier notiz' },
    h('div', { class: 'kv' }, h('span', null, 'Name:'), h('b', null, sp.name), h('span', null, 'Ort:'), h('b', null, STAEDTE[sp.stadt]),
      h('span', null, 'Datum:'), h('b', { style: { gridColumn: 'span 3' } }, formatLang(sp0.datum))),
    h('section', null, h('h3', null, 'Auktionen'), h('div', { class: 'liste' },
      auktionen.map((a) => punktZeile(`Am ${formatKurz(a.datum)} in ${STAEDTE[a.stadt]}`, MALER[a.bild]!)))),
    h('section', null, h('h3', null, 'Bargeld: ', geld(sp.bargeld))),
    h('section', null, h('h3', null, 'Termingeschäfte'), h('div', { class: 'liste' },
      sp0.termingeschaefte.map((t, i) => punktZeile(`Am ${formatKurz(t.datum)} in ${STAEDTE[t.stadt]}`, WAREN[t.ware]!, sp.terminZusage[i]! > 0 ? ` ✓ ${sp.terminZusage[i]!.toLocaleString('de-DE')} t` : '')))),
    h('div', { class: 'status' }, hauptstadt ? `${sp.name} ist noch nicht abgereist.` : `Letzter Besuch vor ${sp.letzterBesuch[sp.stadt]} Tagen`));

  const rechts = h('div', { class: 'kacheln' },
    kachel('Reisen', 'Weltkarte, Fahrzeiten und Kosten', '🗺', () => wechsel(app, reisen), 'reisen'),
    hauptstadt
      ? [
          kachel('Auktion', 'Einen Langmaack zum Ersten, zum Zweiten …', bildIcon(sp0.auktionen[0]!.bild), async () => {
            if (!auktionHeute(sp0)) return meldung('Zur Zeit findet keine Auktion statt.');
            await wechsel(app, auktion);
          }, 'auktion'),
          kachel('Galerie', 'Bilder in dieser Stadt verkaufen und transportieren', bildIcon(10), () => wechsel(app, galerie), 'galerie'),
          kachel('Sammlung', 'Ist der Langmaack überhaupt echt?', bildIcon(30), () => wechsel(app, sammlung), 'sammlung'),
          // Original: Hauptstadt-Markt nur über die Übersicht; Kachel nur im Enhanced Mode (DEV-010)
          sp0.enhanced !== false ? kachel('Markt und Lager', 'Lagerbestand dieser Stadt verkaufen oder weiterleiten', '⚖', () => wechsel(app, markt), 'markt') : null,
        ]
      : [
          kachel('Plantage', 'Felder bestellen, Landreform, Information', '🌱', () => wechsel(app, plantage), 'plantage'),
          kachel('Transport', 'Ware verschiffen, Zentrale (Werft)', '⚓', () => wechsel(app, transport), 'transport'),
          kachel('Markt und Lager', 'Inlandsverkauf und Lagerbestand', '⚖', () => wechsel(app, markt), 'markt'),
        ]);
  const unten = h('div', { class: 'unten' },
    kachel('Tresor abspeichern', 'Spielstand sichern oder beenden', '💾', () => wechsel(app, speichernEbene), 'speichern'),
    kachel('Übersicht', 'Plantagen, Statistik, Spielstand', '📊', () => wechsel(app, uebersicht), 'uebersicht'),
    kachel('Bank', 'Aktien, Kredit, Überweisung, Kurse', '🏦', () => wechsel(app, bank), 'bank'));
  return h('main', { class: 'deckblatt' }, notiz, rechts, unten);
}
