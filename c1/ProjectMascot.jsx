import { useLayoutEffect, useRef } from "react";
import { projectMotions } from "./projectMotions";

export function ProjectMascot({ project, playing, still, elapsed }) {
  const ref = useRef(null);
  const { at, viewBox } = projectMotions[project];
  useLayoutEffect(() => {
    const svg = ref.current;
    const paint = () => {
      const { act, time } = at(elapsed.current);
      const artwork = act.frame(time);
      if (svg.dataset.motion !== act.label) svg.dataset.motion = act.label;
      if (artwork !== previous) svg.innerHTML = artwork;
      previous = artwork;
    };
    let previous, raf, last;
    if (still) elapsed.current = 0;
    paint();
    if (!playing) return;
    let visible = false;
    function tick(now) {
      if (last == null) last = now;
      if (now - last >= 1000 / 30 - 0.6) {
        elapsed.current += Math.min(0.08, (now - last) / 1000);
        last = now;
        paint();
      }
      raf = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(raf);
      last = null;
      if (visible && !document.hidden) raf = requestAnimationFrame(tick);
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(svg);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      cancelAnimationFrame(raf);
    };
  }, [at, elapsed, playing, still]);
  return (
    <svg ref={ref} className="mascot" viewBox={viewBox} aria-hidden="true" />
  );
}
