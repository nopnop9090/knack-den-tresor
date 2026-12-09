/**
 * Nachbildung von Eigenheiten der GFA-BASIC-Arithmetik, wo sie sichtbare Werte ändern.
 */

/**
 * Konstante, wie GFA-BASIC sie aus einer DATA-Zeile liest: Mantisse auf 48 Bit abgeschnitten (nicht gerundet).
 * Hypothese, gestützt auf den Grundpreis der Bilder TRUNC(80000 · 0,95) = 75.999 im Referenzspiel 1
 * (wirtschaft.md). Mit exaktem 0,95 ergäbe sich 76.000.
 */
export function gfaKonstante(x: number): number {
  if (x === 0 || !Number.isFinite(x)) return x;
  const exp = Math.floor(Math.log2(Math.abs(x)));
  const skala = 2 ** (47 - exp);
  return Math.trunc(x * skala) / skala;
}

/** GFA `TRUNC` */
export const trunc = Math.trunc;

/** Ganzzahlige Division `DIV` (schneidet zur Null hin ab). */
export function div(a: number, b: number): number {
  return Math.trunc(a / b);
}
