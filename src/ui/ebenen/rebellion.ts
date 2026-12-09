/**
 * Rebellion als Browser-Minispiel (rebellion.md). Ablauf wie im Original: erst die 20 eigenen Kanonen im Streifen
 * zwischen Fluss und Plantage aufstellen, dann Geschwindigkeit wählen, dann laufen 40 Züge von selbst ab
 * (Regeln, Schüsse und Treffer in `src/engine/rebellion.ts`). Grafik neu gezeichnet (DEV-009).
 */
import { STAEDTE, WAREN } from '../../engine/data';
import type { Meldung } from '../../engine/meldung';
import {
  AUFSTELLUNG, gefechtLaeuft, GEBAEUDE, kanoneAufstellen, kanonenAutomatisch, kanonePlatzFrei, kanonePos, KANONEN,
  REBELLEN, REBELLEN_POS, rebellionAbrechnen, rebellionStarten, VERTEIDIGER, ZIELFLAECHEN, zugAusfuehren, type Rebellionsstand, type Zug,
} from '../../engine/rebellion';
import type { App } from '../app';
import { h } from '../dom';
import { frage, meldung } from '../dialog';

const B = 640, H = 400;
type Tempo = 'normal' | 'zeitlupe' | 'sofort';

export async function rebellionSpielen(app: App, k: number, anstifter: number): Promise<void> {
  await rebellionAustragen(app, rebellionStarten(app.s, k, anstifter));
}

export async function rebellionAustragen(app: App, stand: Rebellionsstand): Promise<void> {
  const sp0 = app.s;
  const besitzer = sp0.spieler[sp0.plantagen[stand.k]!.besitzer]!;
  const enhanced = sp0.enhanced !== false;
  const feld = new Spielfeld(app, stand);
  await meldung(`${besitzer.name}, die Rebellen greifen an.\nSie haben 20 Kanonen zur Verteidigung.\n(Maus in die Mitte, Positionieren und Mausklick,\noder Pfeiltasten und Return)`);
  await feld.aufstellen(enhanced);
  const knoepfe: { text: string; wert: Tempo; haupt?: boolean }[] = [{ text: 'Normal', wert: 'normal', haupt: true }, { text: 'Zeitlupe', wert: 'zeitlupe' }];
  if (enhanced) knoepfe.push({ text: 'Ohne Animation', wert: 'sofort' });
  const tempo = await frage('Bitte wählen Sie\ndie Geschwindigkeit\nder fliegenden Kugeln.', knoepfe);
  await feld.gefecht(tempo);
  const out: Meldung[] = [];
  rebellionAbrechnen(sp0, stand, app.rng, out);
  await app.protokoll(out); // wie im Original über dem Spielfeld
  feld.schliessen();
}

class Spielfeld {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private info: HTMLElement;
  private leiste: HTMLElement;
  private schleier: HTMLElement;
  private krater: [number, number][] = [];
  private kugel: [number, number] | null = null;
  private zeiger: [number, number] = [290, 210];
  private zeigerSichtbar = false;
  private titel: string;

  constructor(private app: App, private stand: Rebellionsstand) {
    this.titel = `Rebellion in ${STAEDTE[stand.k + 6]}`;
    this.canvas = h('canvas', { width: B * 2, height: H * 2, style: { width: 'min(94vw, 960px, calc((100vh - 120px) * 1.6))', aspectRatio: `${B} / ${H}`, borderRadius: '10px', touchAction: 'none', display: 'block' } });
    this.info = h('div', { style: { color: '#fff', textAlign: 'center', marginTop: '8px' } });
    this.leiste = h('div', { style: { display: 'flex', justifyContent: 'center', gap: '8px', marginTop: '8px' } });
    this.schleier = h('div', { class: 'schleier' }, h('div', null, this.canvas, this.info, this.leiste));
    document.body.append(this.schleier);
    this.ctx = this.canvas.getContext('2d')!;
    this.ctx.scale(2, 2);
    this.zeichnen();
  }

  schliessen(): void {
    this.schleier.remove();
  }

  private punkt(e: PointerEvent): [number, number] {
    const r = this.canvas.getBoundingClientRect();
    return [Math.round(((e.clientX - r.left) / r.width) * B), Math.round(((e.clientY - r.top) / r.height) * H)];
  }

  /** Aufstellung (0x1a806–0x1af5c): Mausklick oder Pfeiltasten (Schritt 4) und Return; Zeiger = linke obere Ecke der Kanone. */
  aufstellen(enhanced: boolean): Promise<void> {
    const st = this.stand;
    this.zeigerSichtbar = true;
    return new Promise((fertig) => {
      const setzen = (x: number, y: number) => {
        if (kanoneAufstellen(st, x, y)) this.zeichnen();
        if (st.eigene.length >= KANONEN) ende();
      };
      const bewegen = (e: PointerEvent) => {
        const [x, y] = this.punkt(e);
        this.zeiger = [x - 8, y - 7];
        this.zeichnen();
      };
      const klick = (e: PointerEvent) => {
        const [x, y] = this.punkt(e);
        setzen(x - 8, y - 7);
      };
      const tasten = (e: KeyboardEvent) => {
        const d = { ArrowLeft: [-4, 0], ArrowRight: [4, 0], ArrowUp: [0, -4], ArrowDown: [0, 4] }[e.key];
        if (d) {
          this.zeiger = [Math.max(AUFSTELLUNG.x1 - 1, Math.min(AUFSTELLUNG.x2 + 1, this.zeiger[0] + d[0]!)), Math.max(AUFSTELLUNG.y1 - 20, Math.min(AUFSTELLUNG.y2 + 10, this.zeiger[1] + d[1]!))];
          this.zeichnen();
        } else if (e.key === 'Enter' || e.key === ' ') setzen(...this.zeiger);
        else return;
        e.preventDefault();
        e.stopPropagation();
      };
      this.canvas.addEventListener('pointermove', bewegen);
      this.canvas.addEventListener('pointerup', klick);
      window.addEventListener('keydown', tasten, true);
      if (enhanced) {
        this.leiste.append(h('button', { onclick: () => { kanonenAutomatisch(st, this.app.rng); this.zeichnen(); ende(); } }, 'Restliche Kanonen automatisch aufstellen'));
      }
      const ende = () => {
        this.canvas.removeEventListener('pointermove', bewegen);
        this.canvas.removeEventListener('pointerup', klick);
        window.removeEventListener('keydown', tasten, true);
        this.leiste.replaceChildren();
        this.zeigerSichtbar = false;
        this.zeichnen();
        fertig();
      };
    });
  }

  async gefecht(tempo: Tempo): Promise<void> {
    const pxJeMs = tempo === 'zeitlupe' ? 0.12 : 0.45;
    while (gefechtLaeuft(this.stand)) {
      const zug = zugAusfuehren(this.app.s, this.stand, this.app.rng);
      if (tempo !== 'sofort') await this.zeigen(zug, pxJeMs);
      else for (const s of zug.schuesse) this.krater.push([s.nachX + 8, s.y]);
    }
    this.zeichnen();
    await new Promise((r) => setTimeout(r, tempo === 'sofort' ? 200 : 600));
  }

  private async zeigen(zug: Zug, pxJeMs: number): Promise<void> {
    for (const s of zug.schuesse) {
      const weg = Math.abs(s.nachX - s.vonX);
      const start = performance.now();
      await new Promise<void>((fertig) => {
        const schritt = (jetzt: number) => {
          const t = Math.min(1, ((jetzt - start) * pxJeMs) / weg);
          this.kugel = [s.vonX + (s.nachX - s.vonX) * t + 8, s.y];
          this.zeichnen();
          if (t < 1) requestAnimationFrame(schritt);
          else fertig();
        };
        requestAnimationFrame(schritt);
      });
      this.kugel = null;
      this.krater.push([s.nachX + 8, s.y]);
      this.zeichnen();
      await new Promise((r) => setTimeout(r, 120));
    }
    if (!zug.schuesse.length) this.zeichnen();
  }

  private zeichnen(): void {
    const c = this.ctx;
    const st = this.stand;
    const pl = this.app.s.plantagen[st.k]!;
    c.clearRect(0, 0, B, H);
    // Gelände: Ufer der Rebellen, Fluss, Mittelstreifen, Plantage
    c.fillStyle = '#7d9a63';
    c.fillRect(0, 0, B, H);
    c.fillStyle = '#6b8a55';
    c.fillRect(0, 0, 150, H);
    c.fillStyle = '#3f6f9a';
    c.beginPath();
    c.moveTo(165, 0);
    c.bezierCurveTo(240, 90, 150, 170, 175, 240);
    c.bezierCurveTo(195, 300, 150, 340, 170, H);
    c.lineTo(225, H);
    c.bezierCurveTo(205, 340, 245, 300, 225, 240);
    c.bezierCurveTo(205, 170, 290, 90, 235, 0);
    c.closePath();
    c.fill();
    c.fillStyle = '#90ab74';
    c.fillRect(352, 55, 230, 315);
    c.strokeStyle = '#6a5a3e';
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(355, 370);
    c.bezierCurveTo(380, 290, 470, 270, 580, 255);
    c.stroke();
    c.lineWidth = 1;
    // Aufstellungsbereich
    c.setLineDash([4, 4]);
    c.strokeStyle = 'rgba(255,255,255,0.55)';
    c.strokeRect(AUFSTELLUNG.x1, AUFSTELLUNG.y1, AUFSTELLUNG.x2 - AUFSTELLUNG.x1 + 16, AUFSTELLUNG.y2 - AUFSTELLUNG.y1 + 14);
    c.setLineDash([]);
    // Felder und Gebäude
    ZIELFLAECHEN.forEach(([x1, x2, y1, y2], i) => {
      if (i === GEBAEUDE) {
        c.fillStyle = st.gebaeude ? '#5a4a3a' : '#e9e2d0';
        c.fillRect(x1, y1 + 8, x2 - x1, y2 - y1 - 8);
        c.fillStyle = st.gebaeude ? '#3a2f25' : '#a8412f';
        c.beginPath();
        c.moveTo(x1 - 4, y1 + 9);
        c.lineTo((x1 + x2) / 2, y1 - 6);
        c.lineTo(x2 + 4, y1 + 9);
        c.fill();
        return;
      }
      const f = pl.felder[i]!;
      c.fillStyle = f.ware === -1 ? '#bba57a' : f.ware >= 10 ? '#8f877c' : '#4f7d3a';
      c.fillRect(x1, y1, x2 - x1, y2 - y1);
      c.strokeStyle = '#2b2418';
      c.strokeRect(x1 + 0.5, y1 + 0.5, x2 - x1 - 1, y2 - y1 - 1);
      c.fillStyle = '#fff';
      c.font = 'bold 9px system-ui';
      c.fillText(f.ware >= 0 ? WAREN[f.ware]!.slice(0, 8) : 'leer', x1 + 3, y1 + 11);
    });
    // Einschläge
    c.fillStyle = 'rgba(35,25,15,0.75)';
    for (const [x, y] of this.krater) {
      c.beginPath();
      c.arc(x, y, 3.5, 0, Math.PI * 2);
      c.fill();
    }
    // Kanonen
    for (let i = 0; i < KANONEN; i++) this.kanone(REBELLEN_POS[i]!, REBELLEN, st.zerstoert[REBELLEN]![i]!);
    for (let i = 0; i < st.eigene.length; i++) this.kanone(kanonePos(st, VERTEIDIGER, i), VERTEIDIGER, st.zerstoert[VERTEIDIGER]![i]!);
    if (this.zeigerSichtbar && st.eigene.length < KANONEN) {
      const [x, y] = this.zeiger;
      c.globalAlpha = 0.6;
      this.kanone([x + 8, y + 7], VERTEIDIGER, false, kanonePlatzFrei(st, x, y) ? undefined : '#c0392b');
      c.globalAlpha = 1;
    }
    if (this.kugel) {
      c.fillStyle = '#111';
      c.beginPath();
      c.arc(this.kugel[0], this.kugel[1], 2.5, 0, Math.PI * 2);
      c.fill();
    }
    const rest = [REBELLEN, VERTEIDIGER].map((s) => st.zerstoert[s]!.filter((x) => !x).length);
    this.info.textContent = st.eigene.length < KANONEN
      ? `${this.titel} · Kanone ${st.eigene.length + 1} von ${KANONEN} aufstellen (im gestrichelten Bereich)`
      : `${this.titel} · Zug ${Math.min(st.zug + 1, 2 * KANONEN)} von ${2 * KANONEN} · Rebellen ${rest[0]} Kanonen · eigene ${rest[1]} Kanonen · beschädigte Felder ${st.beschaedigt}${st.gebaeude ? ' · Gebäude getroffen' : ''}`;
  }

  private kanone([x, y]: [number, number], seite: number, zerstoert: boolean, farbe?: string): void {
    const c = this.ctx;
    if (zerstoert) {
      c.fillStyle = '#2a2a2a';
      c.fillRect(x - 6, y - 5, 12, 10);
      c.strokeStyle = '#d0d0d0';
      c.beginPath();
      c.moveTo(x - 5, y - 4);
      c.lineTo(x + 5, y + 4);
      c.moveTo(x + 5, y - 4);
      c.lineTo(x - 5, y + 4);
      c.stroke();
      return;
    }
    c.fillStyle = farbe ?? (seite === REBELLEN ? '#a8412f' : '#24457f');
    const r = seite === REBELLEN ? 1 : -1;
    c.fillRect(x - 5, y - 3, 10, 6);
    c.fillRect(seite === REBELLEN ? x + 3 : x - 9, y - 2, 6, 3);
    c.fillStyle = '#222';
    c.beginPath();
    c.arc(x - 2 * r, y + 4, 2.2, 0, Math.PI * 2);
    c.arc(x + 3 * r, y + 4, 2.2, 0, Math.PI * 2);
    c.fill();
  }
}
