/** Bank (bildschirme.md „Bank“, bank.md, boerse.md): 5 Tresore, Guthaben, Kurse, Kredit, Überweisung. */
import { AKTIEN, MONATE } from '../../engine/data';
import { aktienKaufbar, aktienKaufen, aktienStatus, aktienVerkaufen, aktienwert, kreditAufnehmen, kreditTilgen, MAX_AKTIEN, ueberweisen } from '../../engine/bank';
import { MAX_KREDIT } from '../../engine/monat';
import { KEIN_ORT } from '../../engine/zustand';
import type { App } from '../app';
import { h, s } from '../dom';
import { auswahl, frage, meldung, zahlenbox } from '../dialog';
import { dm, geld, zahl } from '../format';
import { deckblatt } from './deckblatt';

async function handeln(app: App, a: number): Promise<void> {
  const sp0 = app.s;
  const p = sp0.amZug;
  const sp = app.ich;
  const kurs = sp0.kurse[a]!;
  const status = aktienStatus(sp0, a);
  const wahl = await frage<string>(
    `Aktie ${AKTIEN[a]}\nKurs: ${dm(kurs)} DM\nIm Tresor: ${zahl(sp.aktien[a]!)} Stück (Wert ${geld(sp.aktien[a]! * kurs)})` +
      (status === 1 ? `\n\nDer Verkauf der Aktie ${AKTIEN[a]} ist ausgesetzt (kein Kauf möglich).` : status === 2 ? `\n\nDer Ankauf der Aktie ${AKTIEN[a]} ist ausgesetzt (kein Verkauf möglich).` : ''),
    [
      { text: 'Kaufen', wert: 'kauf', deaktiviert: status === 1 },
      { text: 'Verkaufen', wert: 'verkauf', deaktiviert: status === 2 || sp.aktien[a]! <= 0 },
      { text: 'Zurück', wert: '', haupt: true, abbruch: true },
    ], `Tresor ${a + 1}: ${AKTIEN[a]}`);
  if (wahl === 'kauf') {
    const max = aktienKaufbar(sp0, p, a);
    if (max <= 0) return meldung('Ihr Bargeld reicht nicht.');
    const n = await zahlenbox(`${AKTIEN[a]} kaufen`, { max, einheit: 'Stück', text: `Kurs ${dm(kurs)} DM` });
    if (!n) return;
    // Zahlenbox begrenzt auf TRUNC(Bargeld / Kurs), kein Kauf auf Schulden (boerse.md)
    if (n > max) return meldung(`Höchstens ${zahl(max)} Stück (Bargeld / Kurs).`);
    if (sp.aktien[a]! + n > MAX_AKTIEN) return meldung(`Höchstens ${zahl(MAX_AKTIEN)} Aktien je Sorte.`);
    aktienKaufen(sp0, p, a, n);
  } else if (wahl === 'verkauf') {
    const n = await zahlenbox(`${AKTIEN[a]} verkaufen`, { max: sp.aktien[a]!, einheit: 'Stück', text: `Kurs ${dm(kurs)} DM` });
    if (!n) return;
    if (!aktienVerkaufen(sp0, p, a, n)) return meldung('So viele Aktien haben Sie nicht.');
  }
}

function kursDiagramm(app: App): SVGElement {
  const v = app.s.kursverlauf;
  const max = Math.max(1, ...v.flat());
  const W = 520, H = 170, bw = W / 12;
  const farben = ['#c3953a', '#3d7a55', '#2b4c8c', '#a8412f'];
  return s('svg', { viewBox: `0 0 ${W} ${H + 22}`, width: '100%', role: 'img', 'aria-label': 'Kursverlauf der Aktien über 12 Monate' },
    ...v.flatMap((m, i) => m.map((k, a) => s('rect', { x: i * bw + 4 + a * ((bw - 8) / 4), y: H - (k / max) * H, width: (bw - 8) / 4 - 1, height: (k / max) * H, fill: farben[a] }, s('title', null, `${MONATE[i]!.name}: ${AKTIEN[a + 1]} ${k}`)))),
    ...MONATE.map((m, i) => s('text', { x: i * bw + bw / 2, y: H + 16, 'text-anchor': 'middle', 'font-size': 11, fill: '#6b6458' }, m.name)));
}

export function bank(app: App): HTMLElement {
  const sp0 = app.s;
  const p = sp0.amZug;
  const sp = app.ich;
  const bilderwert = sp.bilder.reduce((a, b) => a + (b.stadt !== KEIN_ORT ? b.wert : 0), 0);
  const einnahmen = sp0.spieler.reduce((a, o, i) => a + (i !== p ? o.wechsel[p]! : 0), 0);
  const ausgaben = sp.wechsel.reduce((a, x) => a + x, 0);
  const neu = () => app.zeichnen();
  const tresore = h('div', { class: 'spalten', style: { gridTemplateColumns: 'repeat(5, 1fr)' } }, AKTIEN.map((name, a) => {
    const st = aktienStatus(sp0, a);
    const fuell = Math.min(1, Math.sqrt(sp.aktien[a]! / MAX_AKTIEN));
    return h('button', { class: 'kachel', style: { display: 'block', textAlign: 'center' }, onclick: async () => { await handeln(app, a); neu(); }, 'data-fokus': `tresor${a}` },
      s('svg', { viewBox: '0 0 60 70', width: 60, height: 70, 'aria-hidden': 'true' },
        s('rect', { x: 3, y: 3, width: 54, height: 64, rx: 6, fill: '#3a4b5c', stroke: '#c3953a', 'stroke-width': 3 }),
        s('rect', { x: 9, y: 9 + 52 * (1 - fuell), width: 42, height: 52 * fuell, fill: '#e2bd6b' }),
        s('circle', { cx: 30, cy: 35, r: 9, fill: 'none', stroke: '#f7f2e6', 'stroke-width': 3 })),
      h('b', null, name), h('div', null, `${zahl(sp.aktien[a]!)} St.`), h('small', null, `Kurs ${dm(sp0.kurse[a]!)}`),
      st ? h('div', null, h('span', { class: 'marke rot' }, st === 1 ? 'kein Kauf' : 'kein Verkauf')) : null);
  }));
  const guthaben = h('section', { class: 'papier' }, h('h3', null, 'Guthaben'), h('table', null, h('tbody', null,
    h('tr', null, h('td', null, 'Bargeld'), h('td', { class: 'z' }, geld(sp.bargeld))),
    h('tr', null, h('td', null, 'Aktien'), h('td', { class: 'z' }, geld(aktienwert(sp0, p)))),
    h('tr', null, h('td', null, 'Bilder'), h('td', { class: 'z' }, geld(bilderwert))),
    h('tr', null, h('td', null, 'Kredit (Schulden)'), h('td', { class: 'z rot' }, geld(sp.kredit))),
    h('tr', null, h('td', null, 'Wechsel: ausstehende Einnahmen'), h('td', { class: 'z' }, geld(einnahmen))),
    h('tr', null, h('td', null, 'Wechsel: ausstehende Ausgaben'), h('td', { class: 'z' }, geld(ausgaben))))),
    h('p', { class: 'blass' }, 'Kredit: 10 % Gebühr sofort, 10 % Zinsen je Monat, Restschuld wird am Jahresende abgebucht. Überweisungen werden am Jahresende mit 110 % zurückgezahlt.'),
    h('div', { class: 'leiste' },
      h('button', { onclick: async () => {
        const frei = Math.floor((MAX_KREDIT - sp.kredit) / 1.1);
        const x = await zahlenbox('Kredit aufnehmen', { max: Math.max(0, frei), geld: true, text: 'max. Kredit 2.000.000 DM (Schulden inkl. Gebühr)' });
        if (!x) return;
        if (!kreditAufnehmen(sp0, p, x)) await meldung('max. Kredit 2.000.000 DM');
        neu();
      } }, 'Kredit aufnehmen'),
      h('button', { disabled: sp.kredit <= 0, onclick: async () => {
        const x = await zahlenbox('Kredit tilgen', { max: sp.kredit, geld: true });
        if (!x) return;
        if (!kreditTilgen(sp0, p, x)) await meldung('So hoch ist Ihr Kredit nicht.');
        neu();
      } }, 'Kredit tilgen'),
      h('button', { onclick: async () => {
        if (sp0.spieler.length === 1) return meldung('Sie spielen alleine.');
        const e = await auswahl('Überweisung', sp0.spieler.flatMap((o, i) => (i === p ? [] : [{ text: o.name, wert: i }])), 'An Wen wollen Sie Geld überweisen?');
        if (e === null) return;
        const x = await zahlenbox(`Überweisung an ${sp0.spieler[e]!.name}`, { geld: true, max: Math.max(0, Math.floor(sp.bargeld)) });
        if (!x) return;
        ueberweisen(sp0, p, e, x);
        neu();
      } }, 'Überweisung')));
  return h('main', { class: 'zeitlauf' }, app.kopf('Bank', () => app.zeige(deckblatt)),
    h('section', null, tresore),
    h('div', { class: 'spalten' }, guthaben, h('section', { class: 'papier' }, h('h3', null, 'Kurse der letzten 12 Monate'), kursDiagramm(app),
      h('div', { class: 'leiste blass' }, AKTIEN.slice(1).map((a, i) => h('span', null, h('span', { style: { color: ['#c3953a', '#3d7a55', '#2b4c8c', '#a8412f'][i] } }, '■ '), a))))));
}
