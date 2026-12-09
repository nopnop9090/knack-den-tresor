import { dm } from '../engine/meldung';
export { dm };
export function zahl(x: number): string {
  return Math.trunc(x).toLocaleString('de-DE');
}
export function tonnen(x: number): string {
  return `${zahl(x)} t`;
}
export function geld(x: number): string {
  return `${dm(x)} DM`;
}
