/* Draws the dust that drifts behind the page: two tiles per theme, written to
   public/stage/. Each tile repeats, so a layer that moves up by exactly one
   tile height loops without a seam (src/stage/stage.css). The random numbers
   are seeded: the same script always writes the same files.

   Usage: node scripts/stage-dots.mjs */

import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const OUT = fileURLToPath(new URL('../public/stage/', import.meta.url));
const W = 1000;
const H = 900;

function random(seed) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

/* near: fewer and larger, far: more and smaller. */
const LAYERS = {
  near: { seed: 7, count: 34, min: 5, max: 8.5 },
  far: { seed: 23, count: 52, min: 3, max: 5.5 },
};

/* day: a gold ring with a light centre, like foil confetti on ivory.
   night: a soft warm glow. */
const THEMES = {
  day: [
    [0, '#fdf3df', 0.7],
    [0.26, '#f3dfb8', 0.68],
    [0.5, '#e4c68e', 0.66],
    [0.7, '#e6c88f', 0.32],
    [1, '#e6c88f', 0],
  ],
  night: [
    [0, '#e2c892', 0.26],
    [0.4, '#c9a96e', 0.15],
    [1, '#c9a96e', 0],
  ],
};

const n = (v) => Number(v.toFixed(1));

mkdirSync(OUT, { recursive: true });
for (const [theme, stops] of Object.entries(THEMES)) {
  for (const [layer, { seed, count, min, max }] of Object.entries(LAYERS)) {
    const rnd = random(seed);
    const grow = theme === 'night' ? 1.35 : 1;
    let dots = '';
    for (let i = 0; i < count; i++) {
      const r = (min + rnd() * (max - min)) * grow;
      /* Kept inside the tile, so no dot is cut where two tiles meet. */
      const x = r + rnd() * (W - 2 * r);
      const y = r + rnd() * (H - 2 * r);
      const o = 0.45 + rnd() * 0.55;
      dots += `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" opacity="${n(o)}"/>`;
    }
    const grad = stops.map(([at, color, a]) => `<stop offset="${at}" stop-color="${color}" stop-opacity="${a}"/>`).join('');
    writeFileSync(
      `${OUT}dots-${layer}-${theme}.svg`,
      `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><radialGradient id="d">${grad}</radialGradient><g fill="url(#d)">${dots}</g></svg>\n`,
    );
  }
}
