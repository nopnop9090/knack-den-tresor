/**
 * Rebellion als Browser-Minispiel (rebellion.md). Regeln (Zugfolge, Treffer, Abrechnung) aus der Engine.
 * Flugbahn, Streuung und Kanonenaufstellung sind eigene Gestaltung, da die Ballistik des Originals nicht entschlüsselt ist (DEV-009).
 */
import { STAEDTE } from '../../engine/data';
import type { Meldung } from '../../engine/meldung';
import { amZug, GEBAEUDE, kanoneTreffer, KANONEN, rebellionAbrechnen, rebellionStarten, REBELLEN, VERTEIDIGER, zielTreffer, zugBeenden, type Rebellionsstand } from '../../engine/rebellion';
import type { App } from '../app';
import { h } from '../dom';
import { frage } from '../dialog';

const B = 640, H = 440, OY = 70;
/** Felder wie im Lageplan (plantage.ts), um OY nach unten versetzt; Gebäude als Ziel 6. */
const ZIELE: [number, number, number, number][] = [
  [20, 30, 90, 140], [140, 30, 180, 90], [20, 200, 180, 90], [235, 150, 120, 130], [500, 40, 100, 95], [490, 175, 120, 110], [130, 108, 70, 60],
].map(([x, y, w, hh]) => [x!, y! + OY, w!, hh!]);
const KANONE = (seite: number, i: number): [number, number] => [20 + i * 31.5, seite === REBELLEN ? 30 : H - 30];

export async function rebellionSpielen(app: App, k: number, anstifter: number): Promise<void> {
  await rebellionAustragen(app, rebellionStarten(app.s, k, anstifter));
}

export async function rebellionAustragen(app: App, stand: Rebellionsstand): Promise<void> {
  const sp0 = app.s;
  const besitzer = sp0.spieler[sp0.plantagen[stand.k]!.besitzer]!;
  const modus = await frage(`${besitzer.name}, die Rebellen greifen an.\nSie haben 20 Kanonen zur Verteidigung.\n(Maus zielen und klicken, oder Pfeiltasten und Return)`,
    [{ text: 'Automatisch austragen', wert: 'auto' }, { text: 'Zeitlupe', wert: 'zeitlupe' }, { text: 'Normal', wert: 'normal', haupt: true }], `Rebellion in ${STAEDTE[stand.k + 6]}`);
  await gefecht(app, stand, modus as 'auto' | 'zeitlupe' | 'normal');
  const out: Meldung[] = [];
  rebellionAbrechnen(sp0, stand, app.rng, out);
  await app.protokoll(out);
}

function gefecht(app: App, stand: Rebellionsstand, modus: 'auto' | 'zeitlupe' | 'normal'): Promise<void> {
  const sp0 = app.s;
  const rng = app.rng;
  return new Promise((fertig) => {
    const canvas = h('canvas', { width: B * 2, height: H * 2, style: { width: 'min(92vw, 900px)', aspectRatio: `${B} / ${H}`, borderRadius: '10px', cursor: 'crosshair', background: '#6f8f5a', touchAction: 'none' } });
    const info = h('div', { style: { color: '#fff', textAlign: 'center', marginTop: '8px' } });
    const schleier = h('div', { class: 'schleier' }, h('div', null, canvas, info));
    document.body.append(schleier);
    const ctx = canvas.getContext('2d')!;
    ctx.scale(2, 2);
    let ziel: [number, number] = [B / 2, H / 2];
    let flug: { von: [number, number]; nach: [number, number]; t: number; seite: number; i: number } | null = null;
    let benutzt = new Set<number>();
    let eigeneNr = 0;
    const dauer = modus === 'zeitlupe' ? 2200 : modus === 'auto' ? 260 : 900;

    const zeichnen = () => {
      ctx.clearRect(0, 0, B, H);
      ctx.fillStyle = '#6f8f5a';
      ctx.fillRect(0, 0, B, H);
      ctx.fillStyle = '#4f6b3f';
      ctx.fillRect(0, 0, B, 55);
      ctx.fillRect(0, H - 55, B, 55);
      const pl = sp0.plantagen[stand.k]!;
      ZIELE.forEach(([x, y, w, hh], i) => {
        if (i === GEBAEUDE) {
          ctx.fillStyle = stand.gebaeude ? '#4a3a2a' : '#7a5b3a';
          ctx.fillRect(x, y, w, hh);
          ctx.fillStyle = '#a8412f';
          ctx.beginPath();
          ctx.moveTo(x - 5, y);
          ctx.lineTo(x + w / 2, y - 22);
          ctx.lineTo(x + w + 5, y);
          ctx.fill();
          return;
        }
        const f = pl.felder[i]!;
        ctx.fillStyle = f.ware === -1 ? '#cbb98f' : f.ware >= 10 ? '#a9a196' : '#a9cf98';
        ctx.fillRect(x, y, w, hh);
        ctx.strokeStyle = '#3b3325';
        ctx.strokeRect(x, y, w, hh);
        ctx.fillStyle = '#1d232b';
        ctx.font = 'bold 13px system-ui';
        ctx.fillText(String(i + 1), x + 6, y + 16);
      });
      for (const seite of [REBELLEN, VERTEIDIGER]) {
        for (let i = 0; i < KANONEN; i++) {
          const [x, y] = KANONE(seite, i);
          const weg = stand.zerstoert[seite]![i];
          ctx.fillStyle = weg ? '#3a3a3a' : seite === REBELLEN ? '#a8412f' : '#2b4c8c';
          ctx.beginPath();
          ctx.arc(x, y, 9, 0, Math.PI * 2);
          ctx.fill();
          if (!weg && seite === VERTEIDIGER && i === eigeneNr && amZug(stand).seite === VERTEIDIGER) {
            ctx.strokeStyle = '#e2bd6b';
            ctx.lineWidth = 3;
            ctx.stroke();
            ctx.lineWidth = 1;
          }
        }
      }
      if (amZug(stand).seite === VERTEIDIGER && !flug) {
        ctx.strokeStyle = '#fff';
        ctx.beginPath();
        ctx.arc(ziel[0], ziel[1], 10, 0, Math.PI * 2);
        ctx.moveTo(ziel[0] - 15, ziel[1]);
        ctx.lineTo(ziel[0] + 15, ziel[1]);
        ctx.moveTo(ziel[0], ziel[1] - 15);
        ctx.lineTo(ziel[0], ziel[1] + 15);
        ctx.stroke();
      }
      if (flug) {
        const t = Math.min(1, flug.t);
        const x = flug.von[0] + (flug.nach[0] - flug.von[0]) * t;
        const y = flug.von[1] + (flug.nach[1] - flug.von[1]) * t - Math.sin(Math.PI * t) * 90;
        ctx.fillStyle = '#111';
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      const rest = [REBELLEN, VERTEIDIGER].map((s) => stand.zerstoert[s]!.filter((x) => !x).length);
      info.textContent = `Zug ${Math.min(stand.zug + 1, 2 * KANONEN)} von ${2 * KANONEN} · Rebellen ${rest[0]} Kanonen · Verteidiger ${rest[1]} Kanonen · beschädigte Felder ${stand.beschaedigt}${stand.gebaeude ? ' · Gebäude getroffen' : ''}`;
    };

    const einschlag = (x: number, y: number, seite: number) => {
      const gegner = seite === REBELLEN ? VERTEIDIGER : REBELLEN;
      for (let i = 0; i < KANONEN; i++) {
        const [kx, ky] = KANONE(gegner, i);
        if (!stand.zerstoert[gegner]![i] && Math.hypot(kx - x, ky - y) < 14) {
          kanoneTreffer(stand, gegner, i);
          return;
        }
      }
      if (seite !== REBELLEN) return;
      const z = ZIELE.findIndex(([zx, zy, w, hh]) => x >= zx && x <= zx + w && y >= zy && y <= zy + hh);
      if (z >= 0) zielTreffer(sp0, stand, z);
    };

    const naechster = () => {
      if (flug) return;
      const z = amZug(stand);
      if (!z.aktiv) return ende();
      if (z.seite === REBELLEN) {
        if (stand.zug % (2 * KANONEN) === 0) benutzt = new Set();
        let i: number;
        do i = rng.random(KANONEN);
        while (benutzt.has(i));
        benutzt.add(i);
        if (stand.zerstoert[REBELLEN]![i]) {
          zugBeenden(stand);
          return naechster();
        }
        // Zielwahl: Feld, Gebäude oder Verteidigerkanone, Streuung wie RANDOM(20)−RANDOM(20)
        const art = rng.random(3);
        let tx: number, ty: number;
        if (art === 0) {
          const [kx, ky] = KANONE(VERTEIDIGER, rng.random(KANONEN));
          tx = kx; ty = ky;
        } else {
          const [zx, zy, w, hh] = ZIELE[rng.random(ZIELE.length)]!;
          tx = zx + w / 2; ty = zy + hh / 2;
        }
        tx += 2 * (rng.random(20) - rng.random(20));
        ty += 2 * (rng.random(20) - rng.random(20));
        starte(KANONE(REBELLEN, i), [tx, ty], REBELLEN, i);
      } else {
        while (eigeneNr < KANONEN && stand.zerstoert[VERTEIDIGER]![eigeneNr]) eigeneNr++;
        if (eigeneNr >= KANONEN) {
          zugBeenden(stand);
          return naechster();
        }
        if (modus === 'auto') {
          const lebend = stand.zerstoert[REBELLEN]!.flatMap((w, j) => (w ? [] : [j]));
          const [kx, ky] = KANONE(REBELLEN, lebend.length ? lebend[rng.random(lebend.length)]! : 0);
          schuss([kx + 2 * (rng.random(12) - rng.random(12)), ky + 2 * (rng.random(12) - rng.random(12))]);
        }
        zeichnen();
      }
    };

    const schuss = (punkt: [number, number]) => {
      if (flug || amZug(stand).seite !== VERTEIDIGER) return;
      const von = KANONE(VERTEIDIGER, eigeneNr);
      // leichte Streuung mit der Entfernung (eigene Gestaltung)
      const d = Math.hypot(punkt[0] - von[0], punkt[1] - von[1]) / 400;
      const nach: [number, number] = [punkt[0] + (rng.rnd() - 0.5) * 16 * d, punkt[1] + (rng.rnd() - 0.5) * 16 * d];
      starte(von, nach, VERTEIDIGER, eigeneNr);
      eigeneNr++;
    };

    let start = 0;
    const starte = (von: [number, number], nach: [number, number], seite: number, i: number) => {
      flug = { von, nach, t: 0, seite, i };
      start = performance.now();
      requestAnimationFrame(schritt);
    };
    const schritt = (jetzt: number) => {
      if (!flug) return;
      flug.t = (jetzt - start) / dauer;
      zeichnen();
      if (flug.t < 1) return void requestAnimationFrame(schritt);
      const f = flug;
      flug = null;
      einschlag(f.nach[0], f.nach[1], f.seite);
      zugBeenden(stand);
      zeichnen();
      setTimeout(naechster, modus === 'auto' ? 60 : 250);
    };

    const pos = (e: MouseEvent): [number, number] => {
      const r = canvas.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * B, ((e.clientY - r.top) / r.height) * H];
    };
    canvas.addEventListener('pointermove', (e) => { ziel = pos(e); if (!flug) zeichnen(); });
    canvas.addEventListener('click', (e) => schuss(pos(e)));
    const tasten = (e: KeyboardEvent) => {
      const d = e.shiftKey ? 2 : 8;
      if (e.key === 'ArrowLeft') ziel[0] -= d;
      else if (e.key === 'ArrowRight') ziel[0] += d;
      else if (e.key === 'ArrowUp') ziel[1] -= d;
      else if (e.key === 'ArrowDown') ziel[1] += d;
      else if (e.key === 'Enter' || e.key === ' ') schuss([...ziel]);
      else return;
      e.preventDefault();
      e.stopPropagation();
      if (!flug) zeichnen();
    };
    window.addEventListener('keydown', tasten, true);
    const ende = () => {
      window.removeEventListener('keydown', tasten, true);
      schleier.remove();
      fertig();
    };
    zeichnen();
    setTimeout(naechster, 400);
  });
}
