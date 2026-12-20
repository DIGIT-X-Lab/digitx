import { useLayoutEffect } from "react";

// Let the desk settle on the top edge of the next page. All geometry is
// measured on layout changes. Scrolling itself never changes document flow.
export function useDesk() {
  useLayoutEffect(() => {
    const room = document.querySelector(".quiet");
    const bar = room.querySelector(".room-actions");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let space, delay, frame, previous;
    function paint() {
      frame = 0;
      const travel = reduced.matches ? 0 : Math.max(0, scrollY - delay);
      const u = Math.min(1, travel / (space * 2.15));
      if (previous === u) return;
      previous = u;
      const shift = space * (1 - (1 - u) * (1 - u));
      const t = Math.min(1, travel / (space * 0.57));
      const opacity = 1 - t * t * (3 - 2 * t);
      room.style.setProperty("--settle", shift.toFixed(2) + "px");
      room.style.setProperty("--controls", String(opacity));
      room.toggleAttribute("data-folded", opacity < 0.32);
    }
    function measure() {
      const box = room.getBoundingClientRect();
      // The visible bar may already have moved when the viewport changes.
      // Measure its untransformed position so reversing a scroll remains smooth.
      space = Math.max(1, room.offsetHeight - bar.offsetTop);
      const news = document.getElementById("bulletin").getBoundingClientRect().height;
      delay = Math.max(0, box.bottom + scrollY - news - innerHeight);
      previous = null;
      paint();
    }
    function sync() {
      if (
        !frame &&
        (!previous || previous < 1 || scrollY < delay + space * 2.15)
      )
        frame = requestAnimationFrame(paint);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(room, { box: "border-box" });
    observer.observe(bar, { box: "border-box" });
    measure();
    addEventListener("scroll", sync, { passive: true });
    addEventListener("resize", measure);
    reduced.addEventListener("change", measure);
    return () => {
      observer.disconnect();
      removeEventListener("scroll", sync);
      removeEventListener("resize", measure);
      reduced.removeEventListener("change", measure);
      cancelAnimationFrame(frame);
    };
  }, []);
}
