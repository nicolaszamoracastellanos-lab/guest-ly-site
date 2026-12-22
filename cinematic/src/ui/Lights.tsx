import { useEffect, useRef } from 'react';

/* A decorative canvas drawn after mount, again when draw changes and when
   its width does. Keep draw stable (useCallback or a module constant). */
export function Lights({ className, draw }: { className: string; draw: (cv: HTMLCanvasElement) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    draw(cv);
    let width = cv.clientWidth;
    const ro = new ResizeObserver(() => {
      if (cv.clientWidth === width) return;
      width = cv.clientWidth;
      draw(cv);
    });
    ro.observe(cv);
    return () => ro.disconnect();
  }, [draw]);
  return <canvas ref={ref} className={className} aria-hidden="true" />;
}
