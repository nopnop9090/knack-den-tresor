/** App-Zustand und Bildschirmwechsel. */
import { formatLang } from '../engine/kalender';
import { STAEDTE } from '../engine/data';
import type { Meldung } from '../engine/meldung';
import { Rng } from '../engine/rng';
import type { Spiel } from '../engine/zustand';
import { h } from './dom';
import { telegramm } from './dialog';
import { geld } from './format';
import { AUTOSAVE, speichern } from './speicher';

export type Bildschirm = (app: App) => HTMLElement;

export class App {
  spiel: Spiel | null = null;
  rng: Rng = new Rng(Date.now() >>> 0);
  /** Name des Spielstands (für Speichern) */
  standName = '';
  private aktuell: Bildschirm | null = null;
  private tastenHandler: ((e: KeyboardEvent) => void) | null = null;

  constructor(readonly wurzel: HTMLElement) {
    window.addEventListener('keydown', (e) => this.tastenHandler?.(e));
  }

  get s(): Spiel {
    if (!this.spiel) throw new Error('Kein Spiel');
    return this.spiel;
  }
  get ich() {
    return this.s.spieler[this.s.amZug]!;
  }

  zeige(b: Bildschirm): void {
    this.aktuell = b;
    this.tastenHandler = null;
    this.zeichnen();
  }

  /** Aktuellen Bildschirm neu aufbauen (nach Aktionen). */
  zeichnen(): void {
    if (!this.aktuell) return;
    const y = window.scrollY;
    const fokusId = (document.activeElement as HTMLElement | null)?.dataset?.fokus;
    this.wurzel.replaceChildren(this.aktuell(this), fuss());
    if (fokusId) (this.wurzel.querySelector(`[data-fokus="${fokusId}"]`) as HTMLElement | null)?.focus();
    window.scrollTo(0, y);
  }

  tasten(fn: (e: KeyboardEvent) => void): void {
    this.tastenHandler = fn;
  }

  /** Meldungen aus dem Protokoll der Engine nacheinander zeigen. */
  async protokoll(out: Meldung[]): Promise<void> {
    while (out.length) {
      const m = out.shift()!;
      await telegramm(m.text, this.spiel ? formatLang(this.s.datum) : '', m.art);
    }
  }

  autosave(): void {
    if (this.spiel && !this.s.beendet) speichern(AUTOSAVE, this.standName || 'Automatisch', this.s, this.rng.state);
  }

  /** Kopfzeile für Ebenen. */
  kopf(titel: string, zurueck?: () => void): HTMLElement {
    const sp = this.ich;
    return h('header', { class: 'kopf' },
      h('span', { class: 'titel' }, titel),
      h('span', { class: 'infos' },
        h('span', { class: 'info' }, h('b', null, sp.name), ' in ', STAEDTE[sp.stadt]),
        h('span', { class: 'info' }, formatLang(this.s.datum)),
        h('span', { class: 'info' }, 'Bargeld ', h('b', null, geld(sp.bargeld)))),
      zurueck ? h('button', { class: 'haupt', onclick: zurueck, 'data-fokus': 'zurueck' }, 'Ausgang') : null);
  }
}

function fuss(): HTMLElement {
  return h('footer', { class: 'fuss' },
    'Remake von „Knack den Tresor“ (Atari ST, Andreas Langmaack, Public Domain). ',
    h('a', { href: 'https://github.com/nopnop9090/knack-den-tresor', target: '_blank', rel: 'noopener' }, 'Quelltext und Dokumentation'),
    // Badge von notbyhumans.fyi (frei nutzbar, Verlinkung erbeten), siehe docs/LEGAL.md
    h('a', { class: 'badge', href: 'https://notbyhumans.fyi', target: '_blank', rel: 'noopener', title: 'Entwickelt von einer KI (Claude)' },
      h('img', { src: 'https://notbyhumans.fyi/badges/developed-ink.svg', width: 165, height: 54, alt: 'Developed by AI, not by humans', loading: 'lazy', referrerpolicy: 'no-referrer',
        onerror: (e: Event) => { const a = (e.target as HTMLElement).parentElement!; a.replaceChildren('Developed by AI, not by humans'); a.classList.add('text'); } })));
}
