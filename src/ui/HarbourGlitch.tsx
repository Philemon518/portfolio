import { useEffect, useRef } from 'react';

type Point = { x: number; y: number; time: number };
const lifetime = 440;
const spacing = 9;
const pixelLayers = ['sky-pixels', 'star-pixels', 'sun-pixels', 'shore-pixels', 'ferry-pixels'];
const rectangle = (x: number, y: number, w: number, h: number) => `M${x} ${y}h${w}v${h}h-${w}z`;

function noise(x: number, y: number) {
  const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return value - Math.floor(value);
}

function svgMatrix({ a, b, c, d, e, f }: DOMMatrixReadOnly) {
  return `matrix(${a} ${b} ${c} ${d} ${e} ${f})`;
}

// Cells belong to the artwork. Pointer samples only determine which cells are
// disturbed. Expiring samples restore each section of the shoreline in place.
function glitchPaths(trail: Point[], now: number) {
  const cells = new Map<string, { col: number; row: number; strength: number }>();
  for (const point of trail) {
    const strength = 1 - (now - point.time) / lifetime;
    const radius = 9 + 16 * strength;
    const col0 = Math.floor(point.x / 12);
    const row0 = Math.floor(point.y / 8);
    for (let row = row0 - 3; row <= row0 + 3; row++) {
      for (let col = col0 - 2; col <= col0 + 2; col++) {
        const distance = Math.hypot(col * 12 + 6 - point.x, row * 8 + 4 - point.y);
        const weight = strength * (1 - distance / radius);
        if (weight <= 0) continue;
        const key = `${col},${row}`;
        if (weight > (cells.get(key)?.strength ?? 0)) cells.set(key, { col, row, strength: weight });
      }
    }
  }
  const strips = ['', ''];
  let digits = '';
  for (const { col, row, strength } of cells.values()) {
    const seed = noise(col, row);
    const x = col * 12, y = row * 8;
    const phase = Math.floor(now / 120 + seed * 4);
    if (strength > .12 && noise(col + phase, row) < .35 + strength * .6) {
      const direction = (Math.abs(row) + Math.floor(phase / 3)) % 2;
      strips[direction] += rectangle(x, y + Math.floor(seed * 3), 12, 2 + Math.round(strength * 3));
    }
    if (strength < .15 + seed * .32) continue;
    // Drift each row along its own track. Digits stay solid until their cell drops out.
    const step = Math.floor(now / 47 + seed * 9) % 12;
    const px = x + (row % 2 === 0 ? step : 11 - step) - 1;
    const py = y + Math.round(seed * 2);
    if (seed < .5) {
      digits += rectangle(px, py, 3, 1) + rectangle(px, py + 4, 3, 1)
        + rectangle(px, py + 1, 1, 3) + rectangle(px + 2, py + 1, 1, 3);
    } else {
      digits += rectangle(px + 1, py, 1, 5) + rectangle(px, py + 1, 1, 1) + rectangle(px, py + 4, 3, 1);
    }
  }
  return [...strips, digits];
}

export function HarbourGlitch() {
  const overlay = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const svg = overlay.current;
    const art = svg?.parentElement;
    const title = art?.closest('[data-opening]')?.querySelector<HTMLElement>('#title');
    if (!svg || !art || !title) return;
    const motion = matchMedia('(prefers-reduced-motion: no-preference)');
    const clips = [...svg.querySelectorAll<SVGPathElement>('[data-glitch-clip]')];
    const layers = [...svg.querySelectorAll<SVGUseElement>('[data-glitch-layer]')].map(copy => ({
      copy, source: art.querySelector<SVGGElement>(copy.getAttribute('href')!)!,
    }));
    let points: Point[] = [];
    let head: Point | null = null;
    let timer = 0;
    function stop() {
      window.clearTimeout(timer);
      timer = 0;
      head = null;
      points = [];
      svg!.style.visibility = 'hidden';
    }
    function paint() {
      const now = performance.now();
      points = points.filter(point => now - point.time < lifetime);
      if (!head && !points.length) { stop(); return; }
      const toLocal = svg!.getScreenCTM()?.inverse();
      if (!toLocal) { stop(); return; }
      for (const { copy, source } of layers) {
        const matrix = source.getScreenCTM();
        if (matrix) copy.setAttribute('transform', svgMatrix(toLocal.multiply(matrix)));
      }
      const samples = head ? [...points, { ...head, time: now }] : points;
      glitchPaths(samples, now).forEach((path, i) => clips[i].setAttribute('d', path));
      svg!.style.visibility = 'visible';
      timer = window.setTimeout(paint, 34);
    }
    function move(event: PointerEvent) {
      if (!motion.matches || event.pointerType === 'touch') return;
      const screen = new DOMPoint(event.clientX, event.clientY);
      const bounds = svg!.getBoundingClientRect();
      const next = { x: screen.x - bounds.left, y: screen.y - bounds.top, time: performance.now() };
      if (head) {
        const count = Math.ceil(Math.hypot(next.x - head.x, next.y - head.y) / spacing);
        // A fast sweep deposits many cells in the same time window. A slow
        // movement only keeps the short distance travelled during that window.
        const start = Math.max(head.time, next.time - 55);
        for (let i = 0; i < count; i++) {
          const t = i / count;
          points.push({ x: head.x + (next.x - head.x) * t, y: head.y + (next.y - head.y) * t, time: start + (next.time - start) * t });
        }
      }
      head = next;
      if (!timer) paint();
    }
    const leave = () => { if (head) points.push({ ...head, time: performance.now() }); head = null; };
    title.addEventListener('pointermove', move, { passive: true });
    title.addEventListener('pointerleave', leave);
    window.addEventListener('scroll', stop, { passive: true });
    window.addEventListener('resize', stop);
    document.addEventListener('visibilitychange', stop);
    motion.addEventListener('change', stop);
    return () => {
      stop();
      title.removeEventListener('pointermove', move);
      title.removeEventListener('pointerleave', leave);
      window.removeEventListener('scroll', stop);
      window.removeEventListener('resize', stop);
      document.removeEventListener('visibilitychange', stop);
      motion.removeEventListener('change', stop);
    };
  }, []);

  return <svg ref={overlay} className="harbour-glitch" aria-hidden="true" shapeRendering="crispEdges">
    <defs>
      <g id="harbour-glitch-source">
        {pixelLayers.map(id => <use key={id} data-glitch-layer href={'#' + id} />)}
      </g>
      {['left', 'right', 'bits'].map(id => <clipPath key={id} id={'harbour-' + id}><path data-glitch-clip /></clipPath>)}
    </defs>
    <g>
      <g clipPath="url(#harbour-left)" className="harbour-tear-left"><use href="#harbour-glitch-source" x="-9" /></g>
      <g clipPath="url(#harbour-right)" className="harbour-tear-right"><use href="#harbour-glitch-source" x="13" y="1" /></g>
      <g clipPath="url(#harbour-bits)" className="harbour-bits"><use href="#harbour-glitch-source" x="3" /></g>
    </g>
  </svg>;
}
