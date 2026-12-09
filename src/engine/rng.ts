/**
 * Zufallsgenerator mit Startwert.
 *
 * Original: GFA-BASIC `RND` (0 ≤ x < 1) und `RANDOM(n)` = (rnd16 · n) >> 16, also 0 … n−1.
 * Der Algorithmus des GFA-Generators wird nicht nachgebaut (DEV-005), die Verteilungen sind dieselben:
 * `rnd()` gleichverteilt in [0, 1), `random(n)` gleichverteilt in 0 … n−1.
 *
 * Verfahren: mulberry32 (32-Bit-Zustand, gemeinfrei). Der Zustand ist eine Zahl und wird mit dem Spielstand gespeichert.
 */
export class Rng {
  state: number;

  constructor(seed: number) {
    this.state = seed >>> 0;
  }

  /** 0 ≤ x < 1, wie GFA `RND`. */
  rnd(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** 0 … n−1, wie GFA `RANDOM(n)`. */
  random(n: number): number {
    return Math.floor(this.rnd() * n);
  }
}

/** Testhilfe: liefert vorgegebene Werte. `random(n)` nimmt den nächsten Wert direkt (muss < n sein). */
export class FesteFolge extends Rng {
  private i = 0;
  constructor(private werte: number[]) {
    super(0);
  }
  private naechster(): number {
    const w = this.werte[this.i++];
    if (w === undefined) throw new Error('FesteFolge erschöpft');
    return w;
  }
  override rnd(): number {
    return this.naechster();
  }
  override random(n: number): number {
    const w = this.naechster();
    if (!Number.isInteger(w) || w < 0 || w >= n) throw new Error(`FesteFolge: ${w} passt nicht zu RANDOM(${n})`);
    return w;
  }
}
