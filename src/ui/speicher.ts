/**
 * Spielstände im Browser (DEV-002): localStorage, plus Export/Import als JSON-Datei.
 * Gespeichert wird nur zu Beginn eines Zuges (Spiel + Zustand des Zufallsgenerators).
 */
import type { Spiel } from '../engine/zustand';

export const FORMAT = 1;
const PREFIX = 'knack-den-tresor:';

/** localStorage kann fehlen oder Fehler werfen (z. B. in eingebetteten Ansichten): dann ohne Speichern weiterspielen. */
const ls = {
  get(k: string): string | null {
    try { return ls.get(k); } catch { return null; }
  },
  set(k: string, v: string): void {
    try { ls.set(k, v); } catch { /* nicht verfügbar */ }
  },
  del(k: string): void {
    try { ls.del(k); } catch { /* nicht verfügbar */ }
  },
  keys(): string[] {
    try { return Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)!); } catch { return []; }
  },
};
export const AUTOSAVE = 'autosave';

export interface Spielstand {
  format: number;
  name: string;
  gespeichert: string;
  rng: number;
  spiel: Spiel;
}

export function speichern(slot: string, name: string, spiel: Spiel, rng: number): void {
  const st: Spielstand = { format: FORMAT, name, gespeichert: new Date().toISOString(), rng, spiel };
  ls.set(PREFIX + 'stand:' + slot, JSON.stringify(st));
}

export function laden(slot: string): Spielstand | null {
  const t = ls.get(PREFIX + 'stand:' + slot);
  return t ? pruefen(JSON.parse(t)) : null;
}

export function loeschen(slot: string): void {
  ls.del(PREFIX + 'stand:' + slot);
}

export function liste(): { slot: string; stand: Spielstand }[] {
  const out: { slot: string; stand: Spielstand }[] = [];
  for (const k of ls.keys()) {
    if (!k.startsWith(PREFIX + 'stand:')) continue;
    try {
      const st = pruefen(JSON.parse(ls.get(k)!));
      out.push({ slot: k.slice((PREFIX + 'stand:').length), stand: st });
    } catch {
      /* defekte Einträge überspringen */
    }
  }
  return out.sort((a, b) => b.stand.gespeichert.localeCompare(a.stand.gespeichert));
}

export function pruefen(x: unknown): Spielstand {
  const st = x as Spielstand;
  if (!st || st.format !== FORMAT || !st.spiel || !Array.isArray(st.spiel.spieler)) throw new Error('Kein gültiger Spielstand');
  termineSortieren(st.spiel);
  return st;
}

/** Ältere Stände der Vorabversion hatten die Termingeschäfte unsortiert: einmalig nach Datum ordnen (mit Zusagen). */
function termineSortieren(spiel: Spiel): void {
  const wert = (k: number) => { const d = spiel.termingeschaefte[k]!.datum; return d.jahr * 400 + d.monat * 32 + d.tag; };
  const ord = spiel.termingeschaefte.map((_, k) => k).sort((a, b) => wert(a) - wert(b));
  if (ord.every((k, j) => k === j)) return;
  spiel.termingeschaefte = ord.map((k) => spiel.termingeschaefte[k]!);
  for (const sp of spiel.spieler) sp.terminZusage = ord.map((k) => sp.terminZusage[k] ?? 0);
}

export function exportieren(st: Spielstand): void {
  const blob = new Blob([JSON.stringify(st, null, 1)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${st.name.replace(/[^\w-]+/g, '_') || 'tresor'}.tresor.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export function einstellung<T>(name: string, vorgabe: T): T {
  const t = ls.get(PREFIX + 'opt:' + name);
  return t === null ? vorgabe : (JSON.parse(t) as T);
}
export function einstellungSetzen(name: string, wert: unknown): void {
  ls.set(PREFIX + 'opt:' + name, JSON.stringify(wert));
}

/** Bestenliste (statt BILDER/ALL_STAR.DAT, DEV-002). */
export interface Bestenplatz {
  name: string;
  punkte: number;
  spieler: number;
  jahr: number;
  datum: string;
}
export function bestenliste(): Bestenplatz[] {
  return einstellung<Bestenplatz[]>('bestenliste', []);
}
export function bestenlisteEintragen(e: Bestenplatz): number {
  const l = [...bestenliste(), e].sort((a, b) => b.punkte - a.punkte).slice(0, 10);
  einstellungSetzen('bestenliste', l);
  return l.indexOf(e);
}
export function bestenlisteLoeschen(): void {
  einstellungSetzen('bestenliste', []);
}
