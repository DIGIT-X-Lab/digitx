import { useLayoutEffect } from "react";
import { reduced } from "./shared";
import "./styles/chapters.css";

// The exiting detail stays mounted during its fade. The chapter label
// already points at the active view, including on Back and Escape.
const inDetail = (section) => section.matches('[aria-labelledby$="-detail-title"]');
const clamp = (n) => Math.max(0, Math.min(1, n));
const smooth = (n) => {
  const x = clamp(n);
  return x * x * (3 - 2 * x);
};

// Keep the chapter itself in flow. The reader, menu and browser history
// all use the chapter's position to restore the visitor's place.
export function useChapterMotion() {
  useLayoutEffect(() => {
    const header = document.querySelector("#home > header");
    const bulletin = document.getElementById("bulletin");
    const chapters = [...document.querySelectorAll("#home > main > section[id]")];
    const projects = document.getElementById("projects");
    const archive = document.getElementById("publications");
    const incoming = chapters.slice(1);
    let start, frame, waits;

    function measure() {
      const height = Math.max(1, innerHeight - header.offsetHeight);
      // The archive controls remount on return and are absent on a paper link.
      const lead = archive.querySelector(".lead");
      const search = archive.querySelector(".archive-bar");
      if (lead && search && !inDetail(archive)) {
        const reach = (lead.offsetTop + lead.offsetHeight + search.offsetTop) / 2;
        start = Math.min(0.38, (lead.offsetTop + 0.84 * lead.offsetHeight) / height);
        archive.style.setProperty("--carry-height", reach + "px");
      }
      // When the lower gutter is short, allow more travel before holding the
      // previous section. This keeps the final names and actions readable.
      waits = chapters.map((section) => {
        const gutter = parseFloat(getComputedStyle(section).paddingBottom);
        return Math.max(0.12, Math.min(0.26, 0.39 - 1.45 * gutter / height));
      });
      paint();
    }

    function paint() {
      frame = 0;
      const top = (bulletin ?? header).getBoundingClientRect().bottom;
      const room = innerHeight - top;
      const boxes = chapters.map((section) => section.getBoundingClientRect());
      const enabled = !reduced.matches && room > 0;
      incoming.forEach((next, i) => {
        const previous = chapters[i];
        const available = Math.min(room, boxes[i].height);
        const travel = top + available - boxes[i + 1].top;
        const crossing = enabled && travel > 0 && travel < available;

        if (previous === projects) {
          const show = crossing && !inDetail(projects) && !inDetail(archive);
          archive.classList.toggle("carry-colour", show);
          if (!show) return;
          const progress = travel / available;
          for (let k = 0; k < 3; k++) {
            const lift = smooth((progress - start - k * 0.084) / 0.365);
            archive.style.setProperty("--strip-" + k, (100 * (1 - lift)).toFixed(2) + "%");
          }
          return;
        }

        // Let the final labels clear the bottom edge before the sheet slows.
        const distance = travel - available * waits[i];
        const overlap =
          crossing &&
          distance > 0 &&
          !inDetail(previous) &&
          !inDetail(next);
        previous.classList.toggle("recede", overlap);
        next.classList.toggle("arrive", overlap);
        if (!overlap) return;
        const ramp = available * 0.14;
        const lag = 0.72 * (distance - ramp * (1 - Math.exp(-distance / ramp)));
        previous.style.setProperty("--lag", lag.toFixed(2) + "px");
        previous.style.setProperty("--shade", String(0.19 * smooth(distance / available)));
        next.style.setProperty("--edge-opacity", String(smooth(distance / (available * 0.32))));
      });
    }
    function queue() {
      if (!frame) frame = requestAnimationFrame(paint);
    }
    const views = new MutationObserver(measure);
    chapters.forEach((section) =>
      views.observe(section, { attributeFilter: ["aria-labelledby"] }),
    );
    const observer = new ResizeObserver(measure);
    for (const el of [header, bulletin, ...chapters]) {
      if (el) observer.observe(el);
    }
    addEventListener("scroll", queue, { passive: true });
    addEventListener("resize", measure);
    reduced.addEventListener("change", paint);
    measure();
    return () => {
      cancelAnimationFrame(frame);
      views.disconnect();
      observer.disconnect();
      removeEventListener("scroll", queue);
      removeEventListener("resize", measure);
      reduced.removeEventListener("change", paint);
    };
  }, []);
}
