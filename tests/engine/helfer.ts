import { readFileSync } from 'node:fs';
import { atariText, leseTre } from '../../src/engine/tre';
import type { Spiel } from '../../src/engine/zustand';

export function ladeTre(name: string): Spiel {
  return leseTre(atariText(readFileSync(new URL(`../../docs/original/savegames/${name}`, import.meta.url))));
}
