import type { CSSProperties } from 'react';
import './stage.css';

/* The world behind the page: a sunlit wash, gold dust that rises slowly and
   petals at the edges of the frame. It is plain elements moved by CSS
   transforms only, so the browser's compositor runs it and the page's main
   thread stays free for taps and scrolling. It used to be a WebGL scene.

   Positions are fixed numbers, not random ones: the prerendered page and the
   first client render must match. */

interface Petal {
  /* Pixels outside the content column. Negative is left of it. Petals stay in
     the margins, so none ever crosses the text. */
  x: number;
  y: number;
  size: number;
  /* Resting turn, and how far the petal is tipped away (90 is edge on). */
  turn: number;
  tip: number;
  color: 1 | 2 | 3 | 4 | 5;
  seconds: number;
}

/* Half of the content column's widest size (overlay.css). */
const COLUMN_HALF = 570;

const PETALS: Petal[] = [
  { x: -18, y: 24, size: 2.2, turn: 28, tip: 24, color: 5, seconds: 23 },
  { x: -64, y: 74, size: 1.8, turn: -52, tip: 58, color: 1, seconds: 19 },
  { x: -120, y: 91, size: 2.4, turn: 40, tip: 20, color: 2, seconds: 27 },
  { x: -40, y: 9, size: 2.6, turn: 6, tip: 30, color: 3, seconds: 25 },
  { x: -96, y: 53, size: 1.6, turn: -18, tip: 66, color: 2, seconds: 21 },
  { x: -150, y: 96, size: 1.7, turn: 64, tip: 38, color: 5, seconds: 18 },
  { x: -30, y: 16, size: 2.0, turn: 76, tip: 34, color: 2, seconds: 29 },
  { x: -84, y: 72, size: 2.7, turn: 12, tip: 46, color: 3, seconds: 24 },
  { x: -132, y: 38, size: 1.9, turn: -34, tip: 62, color: 4, seconds: 20 },
  { x: -210, y: 7, size: 2.2, turn: 36, tip: 26, color: 5, seconds: 26 },
  { x: -300, y: 86, size: 2.3, turn: -70, tip: 48, color: 1, seconds: 22 },
  { x: -52, y: 60, size: 2.5, turn: 22, tip: 30, color: 2, seconds: 28 },
  { x: 24, y: 93, size: 1.7, turn: -42, tip: 40, color: 1, seconds: 20 },
  { x: 70, y: 6, size: 1.8, turn: 18, tip: 62, color: 4, seconds: 25 },
  { x: 112, y: 80, size: 2.0, turn: 50, tip: 28, color: 5, seconds: 22 },
  { x: 140, y: 45, size: 1.8, turn: 72, tip: 36, color: 2, seconds: 19 },
  { x: 46, y: 26, size: 1.7, turn: -12, tip: 52, color: 1, seconds: 27 },
  { x: 90, y: 87, size: 1.8, turn: 4, tip: 64, color: 2, seconds: 23 },
  { x: 128, y: 57, size: 2.4, turn: -8, tip: 32, color: 5, seconds: 26 },
  { x: 34, y: 15, size: 2.7, turn: -46, tip: 22, color: 2, seconds: 21 },
  { x: 190, y: 67, size: 2.4, turn: 58, tip: 60, color: 1, seconds: 29 },
  { x: 270, y: 34, size: 2.1, turn: 30, tip: 44, color: 3, seconds: 24 },
  { x: 60, y: 76, size: 2.6, turn: -28, tip: 26, color: 5, seconds: 20 },
  { x: 350, y: 22, size: 2.3, turn: 66, tip: 50, color: 4, seconds: 28 },
];

export function Stage() {
  return (
    <div className="stage" aria-hidden="true">
      <div className="stage-wash" />
      <div className="stage-dust stage-dust-far" />
      <div className="stage-dust stage-dust-near" />
      <div className="stage-petals">
        {PETALS.map((p, i) => (
          <i
            key={i}
            className={`petal petal-${p.color}`}
            style={
              {
                '--x': `${p.x < 0 ? p.x - COLUMN_HALF - 24 : p.x + COLUMN_HALF}px`,
                '--y': `${p.y}vh`,
                '--size': `${p.size}vh`,
                '--turn': `${p.turn}deg`,
                '--tip': `${p.tip}deg`,
                '--s': `${p.seconds}s`,
              } as CSSProperties
            }
          />
        ))}
      </div>
    </div>
  );
}
