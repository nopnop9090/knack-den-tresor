/** Modale Dialoge als Promises: Meldung, Telegramm, Frage, Auswahl, Zahlenbox. Tastatur: Return = Standard, Esc = Abbruch. */
import { h, zeilen } from './dom';
import { dm } from './format';

interface Knopf<T> {
  text: string;
  wert: T;
  haupt?: boolean;
  abbruch?: boolean;
  deaktiviert?: boolean;
}

function oeffnen(inhalt: HTMLElement, tasten: (e: KeyboardEvent) => void): () => void {
  const schleier = h('div', { class: 'schleier', role: 'dialog', 'aria-modal': 'true' }, inhalt);
  const vorher = document.activeElement as HTMLElement | null;
  document.body.append(schleier);
  const fn = (e: KeyboardEvent) => {
    e.stopPropagation();
    tasten(e);
  };
  window.addEventListener('keydown', fn, true);
  return () => {
    window.removeEventListener('keydown', fn, true);
    schleier.remove();
    vorher?.focus?.();
  };
}

export function frage<T>(text: string | Node, knoepfe: Knopf<T>[], titel?: string, extra?: Node): Promise<T> {
  return new Promise((fertig) => {
    let schliessen = () => {};
    const ende = (w: T) => {
      schliessen();
      fertig(w);
    };
    const btns = knoepfe.map((k) => h('button', { class: k.haupt ? 'haupt' : '', disabled: k.deaktiviert, onclick: () => ende(k.wert) }, k.text));
    const box = h('div', { class: 'dialog' }, titel ? h('h2', null, titel) : null, h('div', { class: 'text' }, typeof text === 'string' ? zeilen(text) : text), extra ?? null, h('div', { class: 'knoepfe' }, btns));
    schliessen = oeffnen(box, (e) => {
      if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement && box.contains(e.target))) {
        const k = knoepfe.find((x) => x.haupt) ?? knoepfe[0]!;
        e.preventDefault();
        ende(k.wert);
      } else if (e.key === 'Escape') {
        const k = knoepfe.find((x) => x.abbruch);
        if (k) ende(k.wert);
      }
    });
    (btns[knoepfe.findIndex((k) => k.haupt)] ?? btns[0])?.focus();
  });
}

export function meldung(text: string, titel?: string): Promise<void> {
  return frage<void>(text, [{ text: 'OK', wert: undefined, haupt: true, abbruch: true }], titel);
}

export function jaNein(text: string, titel?: string): Promise<boolean> {
  return frage(text, [
    { text: 'Nein', wert: false, abbruch: true },
    { text: 'Ja', wert: true, haupt: true },
  ], titel);
}

/** Fernschreiber-Karte mit Schreibmaschineneffekt. Klick oder Return: erst fertig schreiben, dann weiter. */
export function telegramm(text: string, kopf: string, art: 'fernschreiber' | 'hinweis' = 'fernschreiber'): Promise<void> {
  return new Promise((fertig) => {
    const ziel = h('div', { class: 'text' });
    const karte = h('div', { class: `telegramm ${art === 'hinweis' ? 'hinweis-karte' : ''}`, tabindex: '0' },
      h('div', { class: 'kopfzeile' }, h('span', null, art === 'fernschreiber' ? 'FERNSCHREIBER' : 'MITTEILUNG'), h('span', null, kopf)),
      ziel, h('div', { class: 'weiter' }, 'Klick oder Return'));
    let i = 0;
    const schnell = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = setInterval(() => {
      i += 3;
      ziel.textContent = text.slice(0, i);
      if (i >= text.length) clearInterval(timer);
    }, 12);
    if (schnell) i = text.length;
    let schliessen = () => {};
    const weiter = () => {
      if (i < text.length) {
        i = text.length;
        ziel.textContent = text;
        clearInterval(timer);
        return;
      }
      clearInterval(timer);
      schliessen();
      fertig();
    };
    karte.addEventListener('click', weiter);
    schliessen = oeffnen(karte, (e) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
        e.preventDefault();
        weiter();
      }
    });
    karte.focus();
  });
}

/**
 * Zahlenbox wie im Original (Ziffern, K = ·1000, Cl, MAX, ←). Liefert die Zahl oder null bei Abbruch.
 */
export function zahlenbox(titel: string, opt: { max?: number; einheit?: string; text?: string; geld?: boolean } = {}): Promise<number | null> {
  return new Promise((fertig) => {
    let wert = '';
    const anzeige = h('div', { class: 'anzeige', 'aria-live': 'polite' });
    const zeigen = () => {
      const n = Number(wert || '0');
      anzeige.textContent = `${opt.geld ? dm(n).replace(/,00$/, '') : n.toLocaleString('de-DE')}${opt.einheit ? ' ' + opt.einheit : ''}`;
    };
    const tippen = (t: string) => {
      if (t === 'K') wert = wert ? String(Number(wert) * 1000) : '';
      else if (t === 'Cl') wert = '';
      else if (t === '←') wert = wert.slice(0, -1);
      else if (t === 'MAX') wert = opt.max !== undefined ? String(Math.max(0, Math.floor(opt.max))) : wert;
      else if (wert.length < 12) wert = (wert + t).replace(/^0+(?=\d)/, '');
      zeigen();
    };
    let schliessen = () => {};
    const ende = (w: number | null) => {
      schliessen();
      fertig(w);
    };
    const tasten = ['7', '8', '9', '←', '4', '5', '6', 'Cl', '1', '2', '3', 'K', '0', 'MAX'].map((t) =>
      h('button', { type: 'button', onclick: () => tippen(t), disabled: t === 'MAX' && opt.max === undefined, style: t === 'MAX' ? { gridColumn: 'span 3' } : undefined }, t));
    const box = h('div', { class: 'dialog zahlenbox' }, h('h2', null, titel), opt.text ? h('div', { class: 'blass' }, opt.text) : null,
      opt.max !== undefined ? h('div', { class: 'blass' }, `Höchstens ${opt.geld ? dm(opt.max) + ' DM' : opt.max.toLocaleString('de-DE')}`) : null,
      anzeige, h('div', { class: 'tasten' }, tasten),
      h('div', { class: 'knoepfe' }, h('button', { onclick: () => ende(null) }, 'Abbruch'), h('button', { class: 'haupt', onclick: () => ende(wert ? Number(wert) : 0) }, 'OK')));
    zeigen();
    schliessen = oeffnen(box, (e) => {
      if (/^[0-9]$/.test(e.key)) tippen(e.key);
      else if (e.key === 'Backspace') tippen('←');
      else if (e.key === 'k' || e.key === 'K') tippen('K');
      else if (e.key === 'Delete') tippen('Cl');
      else if (e.key === 'm' || e.key === 'M') tippen('MAX');
      else if (e.key === 'Enter') ende(wert ? Number(wert) : 0);
      else if (e.key === 'Escape') ende(null);
      else return;
      e.preventDefault();
    });
    (box.querySelector('button.haupt') as HTMLButtonElement).focus();
  });
}

/** Auswahl aus einer Liste (z. B. Ware, Empfänger). */
export function auswahl<T>(titel: string, optionen: { text: string; wert: T; deaktiviert?: boolean; info?: string }[], text?: string): Promise<T | null> {
  return new Promise((fertig) => {
    let schliessen = () => {};
    const ende = (w: T | null) => {
      schliessen();
      fertig(w);
    };
    const liste = h('div', { style: { display: 'grid', gap: '6px', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', marginTop: '10px' } },
      optionen.map((o) => h('button', { disabled: o.deaktiviert, onclick: () => ende(o.wert), style: { textAlign: 'left' } }, o.text, o.info ? h('div', { class: 'blass', style: { fontSize: '0.85em' } }, o.info) : null)));
    const box = h('div', { class: 'dialog' }, h('h2', null, titel), text ? h('div', { class: 'text' }, zeilen(text)) : null, liste,
      h('div', { class: 'knoepfe' }, h('button', { onclick: () => ende(null) }, 'Abbruch')));
    schliessen = oeffnen(box, (e) => {
      if (e.key === 'Escape') ende(null);
    });
    (liste.querySelector('button:not(:disabled)') as HTMLButtonElement | null)?.focus();
  });
}

export function textEingabe(titel: string, text: string, opt: { max?: number; vorgabe?: string } = {}): Promise<string | null> {
  const feld = h('input', { type: 'text', maxlength: opt.max ?? 40, value: opt.vorgabe ?? '', style: { width: '100%', marginTop: '10px' } });
  const p = frage<boolean>(text, [{ text: 'Abbruch', wert: false, abbruch: true }, { text: 'OK', wert: true, haupt: true }], titel, feld);
  setTimeout(() => feld.focus(), 0);
  return p.then((ok) => (ok ? feld.value : null));
}
