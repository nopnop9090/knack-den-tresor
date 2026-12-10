/** Titel und Spielstart (spielstart.md, bildschirme.md „Start“). */
import { AKTIEN, MALER, PARAMETER_DATEN, STAEDTE } from '../../engine/data';
import { atariText, leseTre } from '../../engine/tre';
import { MAX_NAMENSLAENGE, MAX_SPIELER, neuesSpiel, plantageVon, standardParameter } from '../../engine/spielstart';
import { Rng } from '../../engine/rng';
import type { Parameter } from '../../engine/zustand';
import { KEIN_ORT } from '../../engine/zustand';
import type { App } from '../app';
import { h, s } from '../dom';
import { frage, jaNein, meldung } from '../dialog';
import { geld, zahl } from '../format';
import { AUTOSAVE, einstellung, einstellungSetzen, laden, liste, pruefen, type Spielstand } from '../speicher';
import { bildpaketLaden } from '../bilder';
import { deckblatt } from './deckblatt';
import { bestenlisteAnzeige } from './spielende';

export function tresorGrafik(): SVGElement {
  return s('svg', { viewBox: '0 0 200 200', width: 150, height: 150, 'aria-hidden': 'true' },
    s('rect', { x: 14, y: 14, width: 172, height: 172, rx: 16, fill: '#3a4b5c', stroke: '#c3953a', 'stroke-width': 5 }),
    s('rect', { x: 30, y: 30, width: 140, height: 140, rx: 10, fill: '#2a3846', stroke: '#1d232b', 'stroke-width': 3 }),
    s('circle', { cx: 100, cy: 100, r: 44, fill: '#d9cfb6', stroke: '#c3953a', 'stroke-width': 6 }),
    ...Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * Math.PI * 2;
      return s('text', { x: 100 + Math.sin(a) * 32, y: 105 - Math.cos(a) * 32, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700, fill: '#1d232b' }, String(i));
    }),
    s('circle', { cx: 100, cy: 100, r: 10, fill: '#c3953a' }),
    s('rect', { x: 160, y: 80, width: 14, height: 40, rx: 4, fill: '#c3953a' }));
}

export function titel(app: App): HTMLElement {
  const auto = laden(AUTOSAVE);
  const staende = liste().filter((x) => x.slot !== AUTOSAVE);
  const datei = h('input', { type: 'file', accept: '.json,.TRE,.tre', style: { display: 'none' } });
  datei.addEventListener('change', async () => {
    const f = datei.files?.[0];
    if (!f) return;
    try {
      if (/\.tre$/i.test(f.name)) {
        const bytes = new Uint8Array(await f.arrayBuffer());
        const sp = leseTre(atariText(bytes));
        app.spiel = sp;
        app.rng = new Rng(Date.now() >>> 0);
        app.standName = f.name.replace(/\.tre$/i, '');
        await meldung('Der Original-Spielstand wurde übernommen. Der Zufallsgenerator startet neu (DEV-005).');
      } else {
        fortsetzen(app, pruefen(JSON.parse(await f.text())));
        return;
      }
      app.zeige(deckblatt);
    } catch (e) {
      await meldung(`Die Datei konnte nicht gelesen werden.\n${(e as Error).message}`);
    }
  });
  return h('main', { class: 'papier', style: { textAlign: 'center', padding: '36px 24px' } },
    tresorGrafik(),
    h('h1', { style: { fontSize: '2.4rem', marginTop: '10px' } }, 'Knack den Tresor'),
    h('p', { class: 'blass' }, 'Kunst, Börse und Plantagen 1960 bis 1980. Nach dem Spiel von Andreas Langmaack (Atari ST, Version 1.9).'),
    h('div', { class: 'zeile', style: { justifyContent: 'center', marginTop: '22px' } },
      h('button', { class: 'haupt', onclick: () => app.zeige(spielEinrichten), 'data-fokus': 'neu' }, 'Neues Spiel'),
      auto ? h('button', { onclick: () => fortsetzen(app, auto) }, `Fortsetzen (${auto.spiel.spieler.map((p) => p.name).join(', ')})`) : null,
      h('button', { onclick: () => datei.click() }, 'Spielstand laden …'),
      h('button', { onclick: () => bestenlisteAnzeige() }, 'Bestenliste')),
    bildpaketWahl(),
    staende.length
      ? h('section', { style: { marginTop: '24px', textAlign: 'left', maxWidth: '640px', marginInline: 'auto' } }, h('h3', null, 'Gespeicherte Spiele'),
          h('table', null, h('tbody', null, staende.map((x) =>
            h('tr', null, h('td', null, x.stand.name), h('td', { class: 'blass' }, x.stand.spiel.spieler.map((p) => p.name).join(', ')),
              h('td', { class: 'blass' }, new Date(x.stand.gespeichert).toLocaleString('de-DE')),
              h('td', { class: 'z' }, h('button', { class: 'klein', onclick: () => fortsetzen(app, x.stand) }, 'Laden')))))))
      : null,
    datei);
}

/** Wahl des Bildpakets (LEGAL.md Abschnitt 3): neutral (eigene Motive) oder gemeinfreie Gemälde. */
function bildpaketWahl(): HTMLElement {
  const wahl = h('select', { 'aria-label': 'Bilder der Gemälde' },
    h('option', { value: 'neutral' }, 'Eigene abstrakte Motive'),
    h('option', { value: 'gemeinfrei' }, 'Gemeinfreie Gemälde (Wikimedia Commons)'));
  wahl.value = einstellung('bildpaket', 'neutral');
  wahl.addEventListener('change', async () => {
    if (await bildpaketLaden(wahl.value)) einstellungSetzen('bildpaket', wahl.value);
    else {
      wahl.value = 'neutral';
      await meldung('Das Bildpaket konnte nicht geladen werden.');
    }
  });
  return h('p', { class: 'zeile', style: { justifyContent: 'center', marginTop: '18px' } }, h('span', { class: 'blass' }, 'Bilder der Gemälde:'), wahl);
}

function fortsetzen(app: App, st: Spielstand): void {
  app.spiel = st.spiel;
  app.rng = new Rng(st.rng);
  app.standName = st.name;
  app.zeige(deckblatt);
}

const PARAM_FELDER: [keyof Parameter, keyof typeof PARAMETER_DATEN, string][] = [
  ['ebenenwechsel', 'ebenenwechsel_deckblatt', 'Zahl der möglichen Ebenenwechsel im Deckblatt'],
  ['anbauzeit', 'anbauzeit_tage', 'Anbauzeit in Tagen'],
  ['brachzeit', 'brachzeit_tage', 'Brachzeit in Tagen'],
  ['lagerAnbau', 'lager_anbau_t', 'Lagerkapazität Anbau in t'],
  ['lagerAbbau', 'lager_abbau_t', 'Lagerkapazität Abbau in t'],
  ['ereignishaeufigkeit', 'ereignishaeufigkeit', 'Ereignishäufigkeit (kleiner = öfter)'],
  ['terminMonate', 'termingeschaefte_monate', 'Termingeschäfte bis zu … Monate im Voraus'],
  ['sabotageVorAusschluss', 'sabotage_vor_ausschluss', 'Sabotagehäufigkeit vor Ausschluss einer Auktionsstadt'],
  ['mengenindex', 'mengenindex', 'Mengenindex'],
];

function spielEinrichten(app: App): HTMLElement {
  const par = standardParameter();
  const namen = h('div', { style: { display: 'grid', gap: '8px' } });
  let anzahl = 2;
  const namenZeichnen = () => {
    const alt = [...namen.querySelectorAll('input')].map((i) => i.value);
    namen.replaceChildren(...Array.from({ length: anzahl }, (_, i) =>
      h('label', { class: 'zeile' }, h('span', { style: { width: '90px' } }, `Spieler ${i + 1}`),
        h('input', { type: 'text', maxlength: MAX_NAMENSLAENGE, value: alt[i] ?? '', placeholder: `Name (max. ${MAX_NAMENSLAENGE} Zeichen)`, required: true }))));
  };
  namenZeichnen();
  const anzahlWahl = h('div', { class: 'leiste' }, Array.from({ length: MAX_SPIELER }, (_, i) =>
    h('button', { class: i + 1 === anzahl ? 'haupt' : '', onclick: (e: Event) => {
      anzahl = i + 1;
      anzahlWahl.querySelectorAll('button').forEach((b, j) => (b.className = j === i ? 'haupt' : ''));
      namenZeichnen();
      (e.currentTarget as HTMLElement).blur();
    } }, String(i + 1))));
  const paramTabelle = h('table', null, h('tbody', null, PARAM_FELDER.map(([k, d, text]) => {
    const info = PARAMETER_DATEN[d] as { min: number; max: number; standard: number };
    const inp = h('input', { type: 'number', min: info.min, max: info.max, value: par[k], style: { width: '120px' } });
    inp.addEventListener('change', () => {
      const v = Math.round(Number(inp.value));
      par[k] = Math.min(info.max, Math.max(info.min, Number.isFinite(v) ? v : info.standard));
      inp.value = String(par[k]);
    });
    return h('tr', null, h('td', null, text), h('td', null, inp), h('td', { class: 'blass' }, `${zahl(info.min)} bis ${zahl(info.max)}`));
  })));
  const enhancedFeld = h('input', { type: 'checkbox', checked: true });
  const los = async () => {
    const liste = [...namen.querySelectorAll('input')].map((i) => i.value.trim());
    if (liste.some((n) => !n)) return meldung('Bitte für jeden Spieler einen Namen eingeben.');
    if (new Set(liste.map((n) => n.toUpperCase())).size !== liste.length) return meldung('Jeder Name darf nur einmal vorkommen.');
    app.rng = new Rng((Math.random() * 2 ** 32) >>> 0);
    app.spiel = neuesSpiel({ namen: liste, parameter: par, enhanced: enhancedFeld.checked }, app.rng);
    app.standName = liste.join(', ');
    await startkapital(app);
    app.zeige(deckblatt);
    app.autosave();
  };
  return h('main', { class: 'papier' },
    h('h1', null, 'Neues Spiel'),
    h('section', null, h('h3', null, 'Wieviele Spieler?'), anzahlWahl),
    h('section', { style: { marginTop: '16px' } }, h('h3', null, 'Namen'), namen),
    h('section', { style: { marginTop: '16px' } }, h('label', { class: 'zeile' }, enhancedFeld, h('b', null, 'Enhanced Mode')),
      h('div', { class: 'blass', style: { marginLeft: '26px' } }, 'Komfort, der vom Original abweicht: eigene Plantagen auf der Weltkarte markiert, Aufenthalt auch bis zu einem Zieldatum wählbar. Ausschalten für das reine Original.')),
    h('details', { style: { marginTop: '16px' } }, h('summary', null, 'Spielparameter (wie im Original einstellbar)'), paramTabelle),
    h('div', { class: 'knoepfe zeile', style: { marginTop: '20px', justifyContent: 'flex-end' } },
      h('button', { onclick: () => app.zeige(titel) }, 'Zurück'), h('button', { class: 'haupt', onclick: los }, 'Spiel beginnen')));
}

/** Startkapital je Spieler zeigen, dann Wartungsfrage und Geschichtsfrage (spielstart.md). */
async function startkapital(app: App): Promise<void> {
  const sp0 = app.s;
  for (let i = 0; i < sp0.spieler.length; i++) {
    const sp = sp0.spieler[i]!;
    const k = plantageVon(sp0, i)[0]!;
    const bilder = sp.bilder.map((b, j) => (b.stadt !== KEIN_ORT ? `${MALER[j % 40]} in ${STAEDTE[b.stadt]}` : null)).filter(Boolean);
    const inhalt = h('div', null,
      h('table', null, h('tbody', null,
        h('tr', null, h('td', null, 'Bargeld'), h('td', { class: 'z' }, geld(sp.bargeld))),
        AKTIEN.map((a, j) => h('tr', null, h('td', null, `Aktien ${a}`), h('td', { class: 'z' }, `${zahl(sp.aktien[j]!)} St.`))),
        h('tr', null, h('td', null, 'Plantage'), h('td', { class: 'z' }, STAEDTE[k + 6])),
        h('tr', null, h('td', null, 'Bilder'), h('td', { class: 'z' }, bilder.length ? bilder.join(', ') : 'keine')))));
    await frage(inhalt, [{ text: 'Weiter', wert: undefined, haupt: true }], `Startkapital für ${sp.name}`);
    const ja = await jaNein(`${sp.name}, sollen die Schiffe Ihrer Plantage ständig gewartet werden?\n(Kosten werden abgebucht)`);
    sp0.plantagen[k]!.wartungsvertrag = ja;
  }
  sp0.geschichteAn = await jaNein('Möchten Sie die Geschichtsmeldungen telegraphiert bekommen?');
}
