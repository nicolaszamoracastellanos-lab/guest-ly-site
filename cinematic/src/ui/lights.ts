/* The guest lights: one small diamond per guest, gold once lit. The same
   drawing as the portal (guestly-portal src/components/guest-lights). The
   unlit colour is the canvas's own CSS color. */

type Point = [number, number];

const GOLDEN = Math.PI * (3 - Math.sqrt(5));
const GOLD = '#c9a96e';

/* Sizes the canvas to its box (at most 2x) and returns its context. */
function fit(cv: HTMLCanvasElement) {
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  const w = cv.clientWidth;
  const h = cv.clientHeight;
  cv.width = w * ratio;
  cv.height = h * ratio;
  const c = cv.getContext('2d');
  c?.scale(ratio, ratio);
  return { c, w, h };
}

function gem(c: CanvasRenderingContext2D, [x, y]: Point, s: number) {
  c.moveTo(x, y - s);
  c.lineTo(x + s, y);
  c.lineTo(x, y + s);
  c.lineTo(x - s, y);
}

function paint(cv: HTMLCanvasElement, c: CanvasRenderingContext2D, points: Point[], lit: number, size: number, dim = 0.3) {
  c.fillStyle = getComputedStyle(cv).color;
  c.globalAlpha = dim;
  c.beginPath();
  points.slice(lit).forEach((p) => gem(c, p, size * 0.68));
  c.fill();
  c.fillStyle = GOLD;
  c.globalAlpha = 1;
  c.beginPath();
  points.slice(0, lit).forEach((p) => gem(c, p, size));
  c.fill();
}

/* n lights in a ring; hole is the empty middle, scale opens it. */
export function drawRing(cv: HTMLCanvasElement, n: number, lit: number, hole: number, scale = 1) {
  const { c, w } = fit(cv);
  const radius = w / 2 - 6;
  if (!c || radius <= 0) return;
  const inner = hole * hole;
  const points = Array.from({ length: n }, (_, i): Point => {
    const r = radius * scale * Math.sqrt(inner + (1 - inner) * ((i + 0.5) / n));
    return [w / 2 + r * Math.cos(i * GOLDEN), w / 2 + r * Math.sin(i * GOLDEN)];
  });
  paint(cv, c, points, lit, Math.min(6, Math.max(1.6, Math.sqrt((Math.PI * radius * radius * (1 - inner)) / n) * 0.3)));
}

/* n lights in even rows that fill the canvas. */
export function drawRows(cv: HTMLCanvasElement, n: number, lit: number) {
  const { c, w, h } = fit(cv);
  if (!c || !w || !h) return;
  const cols = Math.max(1, Math.floor(w / Math.sqrt((w * h) / n)));
  const gx = w / cols;
  const gy = h / Math.ceil(n / cols);
  const points = Array.from({ length: n }, (_, i): Point => [((i % cols) + 0.5) * gx, (Math.floor(i / cols) + 0.5) * gy]);
  paint(cv, c, points, lit, Math.min(gx, gy) * 0.32);
}

/* A crowd that thins out upwards; the same one every time. */
export function drawCrowd(cv: HTMLCanvasElement) {
  const { c, w, h } = fit(cv);
  if (!c) return;
  const gap = 15;
  const crowd: { p: Point; seed: number }[] = [];
  for (let row = 0; row * gap < h; row++)
    for (let x = ((row % 2) * gap) / 2; x < w + gap; x += gap) {
      const seed = Math.abs(Math.sin(x * 12.9898 + row * 78.233) * 43758.5453) % 1;
      if (seed > ((row * gap) / h) ** 1.3) crowd.push({ p: [x, h - 6 - row * gap], seed });
    }
  crowd.sort((a, b) => a.seed - b.seed);
  paint(cv, c, crowd.map((g) => g.p), Math.floor(crowd.length * 0.62), 3.7, 0.26);
}
