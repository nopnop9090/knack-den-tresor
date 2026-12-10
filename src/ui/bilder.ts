/**
 * Bildpakete (PLAN Phase 3, LEGAL.md). Jedes Gemälde ist ein Slot 0–39 (Epoche · 5 + Nr.).
 * Paket „neutral“: vollständig im Code erzeugte, abstrakte Motive je Epoche (eigene Arbeit, keine Vorlage).
 * Weitere Pakete liegen unter public/packs/<name>/manifest.json und ersetzen einzelne Slots; fehlende Slots fallen auf
 * „neutral“ zurück. Fälschungen (Plätze 40–79) zeigen dasselbe Motiv in Langmaacks erkennbarem Sepia-Stil mit Signatur.
 */
import { EPOCHEN, MALER } from '../engine/data';

/** Deterministischer Zufall je Slot (unabhängig vom Spiel-Zufall). */
function zufall(seed: number): () => number {
  let t = (seed * 2654435761) >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let x = Math.imul(t ^ (t >>> 15), t | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

const PALETTEN: string[][] = [
  ['#efe8d8', '#2b2b2b', '#6d6d6d', '#a9a39a', '#3d3a36'], // Langmaack: Zeichnung
  ['#1d140d', '#6b3f1d', '#c88c3a', '#e9c98a', '#3a2414'], // Barock
  ['#dfe4e6', '#7d8f9c', '#b9a27d', '#f4efe6', '#4b5b67'], // Klassizismus
  ['#22324a', '#7b8fa8', '#e8c27e', '#3f5d4a', '#f2e6c8'], // Romantik
  ['#b9d4e8', '#f2c4ce', '#c9e2b3', '#f7e3a1', '#8fb3d9'], // Impressionismus
  ['#20253b', '#b48a3c', '#6e4f7d', '#e3c77d', '#3b6f73'], // Symbolismus
  ['#e23d28', '#1c55a6', '#f5c518', '#1b1b1b', '#2f9e44'], // Expressionismus
  ['#f2efe8', '#d6402b', '#2b4c8c', '#f0c419', '#1a1a1a'], // Moderne
];

function motiv(slot: number): string {
  const e = Math.floor(slot / 5);
  const r = zufall(slot + 1);
  const p = PALETTEN[e]!;
  const c = (i: number) => p[i % p.length]!;
  const W = 400;
  const H = 300;
  const teile: string[] = [];
  const rr = (a: number, b: number) => a + r() * (b - a);
  switch (e) {
    case 0: {
      teile.push(`<rect width="${W}" height="${H}" fill="${c(0)}"/>`);
      for (let i = 0; i < 26; i++) {
        const x = rr(40, 360), y = rr(30, 270);
        teile.push(`<path d="M${x},${y} q${rr(-80, 80)},${rr(-60, 60)} ${rr(-120, 120)},${rr(-60, 60)}" stroke="${c(1 + (i % 3))}" stroke-width="${rr(0.8, 3)}" fill="none" stroke-linecap="round" opacity="${rr(0.4, 0.9)}"/>`);
      }
      teile.push(`<ellipse cx="${rr(150, 250)}" cy="${rr(110, 170)}" rx="${rr(40, 70)}" ry="${rr(50, 80)}" fill="none" stroke="${c(1)}" stroke-width="2.5"/>`);
      break;
    }
    case 1: {
      teile.push(`<defs><radialGradient id="g" cx="${rr(0.3, 0.7)}" cy="${rr(0.3, 0.6)}" r="0.6"><stop offset="0" stop-color="${c(3)}"/><stop offset="0.45" stop-color="${c(2)}"/><stop offset="1" stop-color="${c(0)}"/></radialGradient></defs>`);
      teile.push(`<rect width="${W}" height="${H}" fill="url(#g)"/>`);
      for (let i = 0; i < 5; i++) teile.push(`<ellipse cx="${rr(80, 320)}" cy="${rr(90, 240)}" rx="${rr(20, 60)}" ry="${rr(30, 80)}" fill="${c(1 + (i % 2) * 3)}" opacity="0.75"/>`);
      teile.push(`<rect x="${rr(0, 40)}" y="0" width="${rr(40, 90)}" height="${H}" fill="${c(4)}" opacity="0.6"/>`);
      break;
    }
    case 2: {
      teile.push(`<rect width="${W}" height="${H}" fill="${c(3)}"/><rect y="${H * 0.72}" width="${W}" height="${H * 0.28}" fill="${c(2)}"/>`);
      const n = 3 + Math.floor(r() * 4);
      for (let i = 0; i < n; i++) {
        const x = 60 + (i * 280) / (n - 1);
        teile.push(`<rect x="${x - 12}" y="70" width="24" height="150" fill="${c(0)}" stroke="${c(1)}"/>`);
      }
      teile.push(`<polygon points="40,70 200,${rr(15, 35)} 360,70" fill="${c(0)}" stroke="${c(1)}"/>`);
      teile.push(`<circle cx="200" cy="${rr(245, 260)}" r="${rr(10, 18)}" fill="${c(4)}"/>`);
      break;
    }
    case 3: {
      const hz = rr(170, 220);
      teile.push(`<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c(0)}"/><stop offset="1" stop-color="${c(1)}"/></linearGradient></defs>`);
      teile.push(`<rect width="${W}" height="${H}" fill="url(#g)"/>`);
      teile.push(`<circle cx="${rr(60, 340)}" cy="${rr(40, 100)}" r="${rr(14, 26)}" fill="${c(4)}" opacity="0.9"/>`);
      let d = `M0,${hz}`;
      for (let x = 0; x <= W; x += 40) d += ` L${x},${hz - rr(0, 70)}`;
      teile.push(`<path d="${d} L${W},${H} L0,${H}Z" fill="${c(3)}"/>`);
      teile.push(`<path d="M${rr(150, 250)},${H} l6,-60 l6,60z" fill="#1a1a1a" opacity="0.7"/>`);
      break;
    }
    case 4: {
      teile.push(`<rect width="${W}" height="${H}" fill="${c(0)}"/>`);
      for (let i = 0; i < 420; i++) teile.push(`<ellipse cx="${rr(0, W)}" cy="${rr(0, H)}" rx="${rr(3, 9)}" ry="${rr(2, 5)}" transform="rotate(${rr(-40, 40)})" fill="${c(Math.floor(r() * 5))}" opacity="${rr(0.5, 0.95)}"/>`);
      break;
    }
    case 5: {
      teile.push(`<rect width="${W}" height="${H}" fill="${c(0)}"/>`);
      for (let i = 0; i < 9; i++) teile.push(`<path d="M${rr(-50, 50)},${rr(0, H)} C${rr(100, 200)},${rr(0, H)} ${rr(200, 300)},${rr(0, H)} ${rr(350, 450)},${rr(0, H)}" stroke="${c(1 + (i % 4))}" stroke-width="${rr(4, 16)}" fill="none" opacity="0.8"/>`);
      teile.push(`<circle cx="${rr(120, 280)}" cy="${rr(90, 200)}" r="${rr(25, 45)}" fill="${c(1)}" opacity="0.9"/>`);
      break;
    }
    case 6: {
      teile.push(`<rect width="${W}" height="${H}" fill="${c(2)}"/>`);
      for (let i = 0; i < 9; i++) {
        const pts = Array.from({ length: 4 + Math.floor(r() * 3) }, () => `${rr(-20, W + 20)},${rr(-20, H + 20)}`).join(' ');
        teile.push(`<polygon points="${pts}" fill="${c(i)}" stroke="#111" stroke-width="3" opacity="0.92"/>`);
      }
      break;
    }
    default: {
      teile.push(`<rect width="${W}" height="${H}" fill="${c(0)}"/>`);
      let x = 0;
      while (x < W) {
        const w = rr(40, 140);
        let y = 0;
        while (y < H) {
          const hh = rr(40, 130);
          teile.push(`<rect x="${x}" y="${y}" width="${w}" height="${hh}" fill="${r() < 0.55 ? c(0) : c(1 + Math.floor(r() * 3))}" stroke="${c(4)}" stroke-width="6"/>`);
          y += hh;
        }
        x += w;
      }
    }
  }
  return teile.join('');
}

function svgUrl(inhalt: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">${inhalt}</svg>`)}`;
}

const cache = new Map<number, string>();

interface Manifest {
  name: string;
  slots: Record<string, { datei: string; werk?: string; quelle?: string; lizenz?: string }>;
}
let paket: { basis: string; manifest: Manifest } | null = null;

/** Optionales Bildpaket laden (public/packs/<name>/manifest.json). Fehler → nur „neutral“. */
export async function bildpaketLaden(name: string): Promise<boolean> {
  if (name === 'neutral') {
    paket = null;
    cache.clear();
    return true;
  }
  try {
    const basis = `${import.meta.env.BASE_URL}packs/${name}/`;
    const res = await fetch(basis + 'manifest.json');
    if (!res.ok) return false;
    paket = { basis, manifest: (await res.json()) as Manifest };
    cache.clear();
    return true;
  } catch {
    return false;
  }
}

/** Werk und Quelle des geladenen Bildpakets für Platz 0–79, falls vorhanden (Bildnachweis). */
export function bildNachweis(platz: number): { werk?: string; quelle?: string; lizenz?: string } | null {
  return paket?.manifest.slots[String(platz % 40)] ?? null;
}

/** Bild-URL für Platz 0–79 (≥ 40 = Fälschung). */
export function bildUrl(platz: number): string {
  const hit = cache.get(platz);
  if (hit) return hit;
  const slot = platz % 40;
  const faelschung = platz >= 40;
  let url: string;
  const extern = paket?.manifest.slots[String(slot)];
  if (extern && !faelschung) url = paket!.basis + extern.datei;
  else if (extern && faelschung) {
    url = svgUrl(`<filter id="s"><feColorMatrix type="matrix" values="0.39 0.77 0.19 0 0 0.35 0.69 0.17 0 0 0.27 0.53 0.13 0 0 0 0 0 1 0"/></filter><image href="${new URL(paket!.basis + extern.datei, location.href).href}" width="400" height="300" preserveAspectRatio="xMidYMid slice" filter="url(#s)"/>${signatur()}`);
  } else {
    const m = motiv(slot);
    url = svgUrl(faelschung ? `<filter id="s"><feColorMatrix type="matrix" values="0.39 0.77 0.19 0 0 0.35 0.69 0.17 0 0 0.27 0.53 0.13 0 0 0 0 0 1 0"/></filter><g filter="url(#s)">${m}</g>${signatur()}` : m);
  }
  cache.set(platz, url);
  return url;
}

function signatur(): string {
  return `<text x="388" y="290" text-anchor="end" font-family="cursive, serif" font-style="italic" font-size="22" fill="#3a2a14" opacity="0.85">A. L.</text>`;
}

export function bildTitel(platz: number): string {
  const slot = platz % 40;
  return `${MALER[slot]} (${EPOCHEN[Math.floor(slot / 5)]})${platz >= 40 ? ', Fälschung' : ''}`;
}

export function bildElement(platz: number | null, leer = false): HTMLElement {
  const img = document.createElement('img');
  if (platz !== null) {
    img.src = bildUrl(platz);
    img.alt = bildTitel(platz);
  } else img.alt = '';
  const d = document.createElement('div');
  d.className = `rahmen${leer ? ' leer' : ''}`;
  d.append(img);
  return d;
}
