import { useCallback, useEffect, useRef, useState } from 'react';
import { useLang } from './LanguageContext';
import { BrandText } from './BrandText';
import { Chat } from './Chat';
import { drawRing } from './lights';

/* The ring holds one light per person invited to the first wedding. It opens
   with some lit, and every answer in the chat lights the next few. */
const INVITED = 431;
const LIT_AT_OPEN = 196;
const LIT_PER_ANSWER = 24;
const HOLE = 0.44;

function Ring({ lit }: { lit: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  /* What is painted now, so a change starts from there. */
  const painted = useRef(0);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const from = painted.current;
    const opening = from === 0;
    let frame = 0;
    const show = (p: number) => {
      const ease = 1 - (1 - p) ** 3;
      painted.current = Math.round(from + (lit - from) * ease);
      drawRing(cv, INVITED, painted.current, HOLE, opening ? 0.86 + 0.14 * ease : 1);
    };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) show(1);
    else {
      const start = performance.now();
      const step = (now: number) => {
        const p = Math.min(1, Math.max(0, (now - start) / (opening ? 1100 : 500)));
        show(p);
        if (p < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    }
    let width = cv.clientWidth;
    const ro = new ResizeObserver(() => {
      if (cv.clientWidth === width) return;
      width = cv.clientWidth;
      drawRing(cv, INVITED, painted.current, HOLE);
    });
    ro.observe(cv);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
    };
  }, [lit]);

  return <canvas ref={ref} className="ring" aria-hidden="true" />;
}

export function Hero() {
  const { t } = useLang();
  const h = t.hero;
  const [lit, setLit] = useState(LIT_AT_OPEN);
  const onAnswer = useCallback(() => setLit((n) => Math.min(INVITED, n + LIT_PER_ANSWER)), []);

  return (
    <section className="hero night" id="hero">
      <div className="wrap">
        <div className="hero__say">
          <h1>
            <BrandText text={h.title} />
          </h1>
          <p className="lead">{h.lead}</p>
          <div className="hero__acts">
            <a className="btn btn--gold" href="#pricing" data-track="hero-price">
              {h.primary}
            </a>
            <a className="btn btn--ghost" href="#platform">
              {h.secondary}
            </a>
          </div>
          <p className="small">{h.note}</p>
        </div>
        <div className="hero__stage">
          <Ring lit={lit} />
          <Chat onAnswer={onAnswer} />
        </div>
      </div>
      <p className="hero__caption">{h.caption}</p>
    </section>
  );
}
