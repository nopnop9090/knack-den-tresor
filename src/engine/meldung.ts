/** Meldungen der Engine an die Oberfläche. Texte wie im Original (docs/original/extracted/tresor19_ui.txt). */
export interface Meldung {
  /** fernschreiber = Tagesablauf-Ticker, hinweis = Dialogbox */
  art: 'fernschreiber' | 'hinweis';
  text: string;
  /** betroffener Spieler, falls nur für ihn */
  spieler?: number;
}

export type Protokoll = Meldung[];

export function fernschreiber(out: Protokoll, text: string, spieler?: number): void {
  out.push(spieler === undefined ? { art: 'fernschreiber', text } : { art: 'fernschreiber', text, spieler });
}

export function hinweis(out: Protokoll, text: string, spieler?: number): void {
  out.push(spieler === undefined ? { art: 'hinweis', text } : { art: 'hinweis', text, spieler });
}

/** DM-Anzeige des Originals: zwei Nachkommastellen, abgeschnitten (wirtschaft.md). */
export function dm(x: number): string {
  const t = Math.trunc(x * 100) / 100;
  return t.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
