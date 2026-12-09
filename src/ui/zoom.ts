/**
 * Zoom und Verschieben für die Weltkarte (PLAN_MOBIL.md, Schritt 2). Reine Darstellung, keine Regel.
 * Ziehen mit einem Finger/der Maus verschiebt, zwei Finger zoomen, Strg+Mausrad zoomt, Knöpfe +/−/⟲.
 * Ein Klick nach einer Ziehbewegung wird verschluckt, damit beim Verschieben keine Stadt gewählt wird.
 */
import { h } from './dom';
import { KARTE_B, KARTE_H } from './weltkarte_pfad';

export function zoombar(svg: SVGElement, mitte?: [number, number]): HTMLElement {
  svg.classList.add('zoombar');
  let vx = 0, vy = 0, vw = KARTE_B;
  let gestartet = false;
  const verhaeltnis = () => { const r = svg.getBoundingClientRect(); return r.width > 0 && r.height > 0 ? r.height / r.width : KARTE_H / KARTE_B; };
  const minB = 180;
  function setzen(): void {
    const q = verhaeltnis();
    vw = Math.max(minB, Math.min(KARTE_B, vw));
    const vh = vw * q;
    vx = Math.max(0, Math.min(KARTE_B - vw, vx));
    vy = vh >= KARTE_H ? (KARTE_H - vh) / 2 : Math.max(0, Math.min(KARTE_H - vh, vy));
    svg.setAttribute('viewBox', `${vx} ${vy} ${vw} ${vh}`);
    svg.classList.toggle('hineingezoomt', vw < KARTE_B - 1);
  }
  function start(): void {
    const q = verhaeltnis();
    // so weit hinein, dass die Karte die Höhe füllt; auf breiten Bildschirmen ist das die ganze Karte
    vw = Math.min(KARTE_B, KARTE_H / q);
    const [mx, my] = mitte ?? [KARTE_B / 2, KARTE_H / 2];
    vx = mx - vw / 2; vy = my - (vw * q) / 2;
    setzen();
  }
  function zoom(faktor: number, ux?: number, uy?: number): void {
    const q = verhaeltnis();
    const cx = ux ?? vx + vw / 2, cy = uy ?? vy + (vw * q) / 2;
    const neu = Math.max(minB, Math.min(KARTE_B, vw / faktor));
    vx = cx - ((cx - vx) * neu) / vw; vy = cy - ((cy - vy) * neu) / vw;
    vw = neu; setzen();
  }
  const zuKarte = (px: number, py: number): [number, number] => {
    const r = svg.getBoundingClientRect();
    return [vx + ((px - r.left) / r.width) * vw, vy + ((py - r.top) / r.width) * vw];
  };

  const zeiger = new Map<number, { x: number; y: number }>();
  let gezogen = false, weg = 0, abstand0 = 0;
  svg.addEventListener('pointerdown', (e) => {
    zeiger.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (zeiger.size === 1) { gezogen = false; weg = 0; }
    if (zeiger.size === 2) { const [a, b] = [...zeiger.values()]; abstand0 = Math.hypot(a!.x - b!.x, a!.y - b!.y); }
  });
  svg.addEventListener('pointermove', (e) => {
    const alt = zeiger.get(e.pointerId);
    if (!alt) return;
    const neu = { x: e.clientX, y: e.clientY };
    zeiger.set(e.pointerId, neu);
    const r = svg.getBoundingClientRect();
    if (zeiger.size === 1) {
      weg += Math.hypot(neu.x - alt.x, neu.y - alt.y);
      if (weg < 6) return;
      if (!gezogen) { gezogen = true; try { svg.setPointerCapture(e.pointerId); } catch { /* egal */ } }
      vx -= ((neu.x - alt.x) / r.width) * vw; vy -= ((neu.y - alt.y) / r.width) * vw;
      setzen();
    } else if (zeiger.size === 2) {
      gezogen = true;
      const [a, b] = [...zeiger.values()];
      const d = Math.hypot(a!.x - b!.x, a!.y - b!.y);
      if (abstand0 > 0) { const [ux, uy] = zuKarte((a!.x + b!.x) / 2, (a!.y + b!.y) / 2); zoom(d / abstand0, ux, uy); }
      abstand0 = d;
    }
  });
  const ende = (e: PointerEvent) => { zeiger.delete(e.pointerId); if (zeiger.size < 2) abstand0 = 0; };
  svg.addEventListener('pointerup', ende);
  svg.addEventListener('pointercancel', ende);
  svg.addEventListener('click', (e) => { if (gezogen) { e.stopPropagation(); e.preventDefault(); gezogen = false; } }, true);
  svg.addEventListener('wheel', (e) => {
    if (!e.ctrlKey && !svg.classList.contains('hineingezoomt')) return;
    e.preventDefault();
    const [ux, uy] = zuKarte(e.clientX, e.clientY);
    zoom(e.deltaY < 0 ? 1.2 : 1 / 1.2, ux, uy);
  }, { passive: false });

  const knopf = (t: string, l: string, f: () => void) => h('button', { class: 'klein', 'aria-label': l, title: l, onclick: f }, t);
  const leiste = h('div', { class: 'zoomleiste' },
    knopf('+', 'Hineinzoomen', () => zoom(1.5)), knopf('−', 'Herauszoomen', () => zoom(1 / 1.5)), knopf('⟲', 'Ausschnitt zurücksetzen', start));
  const huelle = h('div', { class: 'zoomhuelle' }, svg, leiste);
  new ResizeObserver(() => { if (!gestartet) { gestartet = true; start(); } else setzen(); }).observe(svg as unknown as Element);
  return huelle;
}
