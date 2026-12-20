import { useLayoutEffect, useState } from "react";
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
  const [current, setCurrent] = useState("home");
  useLayoutEffect(() => {
    const home = document.getElementById("home");
    const header = document.querySelector("#home > header");
    const bulletin = document.getElementById("bulletin");
    const chapters = [...document.querySelectorAll("#home > main > section[id]")];
    const projects = document.getElementById("projects");
    const archive = document.getElementById("publications");
    let start, frame, joins, researchStart;

    function measure() {
      const height = Math.max(1, innerHeight - header.offsetHeight);
      // The bulletin shifts both the header edge and the page. Store the
      // scroll offset of each join, independent of the current translation.
      const top = (bulletin ?? header).getBoundingClientRect().bottom;
      const offset = scrollY - top;
      const room = innerHeight - top;
      const boxes = chapters.map((section) => section.getBoundingClientRect());
      // The unnumbered hero has its own transition in useDesk.
      researchStart = offset + boxes[0].top;
      joins = chapters.slice(1).map((next, i) => {
        const previous = chapters[i];
        const gutter = parseFloat(getComputedStyle(previous).paddingBottom);
        // Give the final labels time to clear a shallow gutter.
        const wait = Math.max(0.12, Math.min(0.26, 0.39 - 1.45 * gutter / height));
        return {
          previous, next, wait,
          end: offset + boxes[i + 1].top,
          available: Math.min(room, boxes[i].height),
          overview: !inDetail(previous) && !inDetail(next),
        };
      });
      // The archive controls remount on return and are absent on a paper link.
      const lead = archive.querySelector(".lead");
      const search = archive.querySelector(".archive-bar");
      if (lead && search && !inDetail(archive)) {
        const reach = (lead.offsetTop + lead.offsetHeight + search.offsetTop) / 2;
        start = Math.min(0.38, (lead.offsetTop + 0.84 * lead.offsetHeight) / height);
        archive.style.setProperty("--carry-height", reach + "px");
      }
      cancelAnimationFrame(frame);
      paint();
    }

    function paint() {
      frame = 0;
      const y = scrollY;
      let active = y + 1 >= researchStart ? chapters[0].id : "home";
      joins.forEach(({ previous, next, end, available, wait, overview }) => {
        if (y + 1 >= end) active = next.id;
        const travel = y + available - end;
        const crossing = overview && !reduced.matches && travel > 0 && travel < available;

        if (previous === projects) {
          archive.classList.toggle("carry-colour", crossing);
          if (!crossing) return;
          const progress = travel / available;
          for (let k = 0; k < 3; k++) {
            const lift = smooth((progress - start - k * 0.084) / 0.365);
            archive.style.setProperty("--strip-" + k, (100 * (1 - lift)).toFixed(2) + "%");
          }
          return;
        }

        // Let the final labels clear the bottom edge before the sheet slows.
        const distance = travel - available * wait;
        const overlap = crossing && distance > 0;
        previous.classList.toggle("recede", overlap);
        next.classList.toggle("arrive", overlap);
        if (!overlap) return;
        const ramp = available * 0.14;
        const lag = 0.72 * (distance - ramp * (1 - Math.exp(-distance / ramp)));
        previous.style.setProperty("--lag", lag.toFixed(2) + "px");
        previous.style.setProperty("--shade", String(0.19 * smooth(distance / available)));
        next.style.setProperty("--edge-opacity", String(smooth(distance / (available * 0.32))));
      });
      if (home.dataset.current !== active) {
        home.dataset.current = active;
        setCurrent(active);
      }
    }
    function queue() {
      if (!frame) frame = requestAnimationFrame(paint);
    }
    const views = new MutationObserver(measure);
    chapters.forEach((section) =>
      views.observe(section, { attributeFilter: ["aria-labelledby"] }),
    );
    const observer = new ResizeObserver(measure);
    for (const el of [header, bulletin, home.querySelector(".lab-hero"), ...chapters]) {
      if (el) observer.observe(el, { box: "border-box" });
    }
    addEventListener("scroll", queue, { passive: true });
    addEventListener("resize", measure);
    reduced.addEventListener("change", measure);
    measure();
    return () => {
      cancelAnimationFrame(frame);
      views.disconnect();
      observer.disconnect();
      removeEventListener("scroll", queue);
      removeEventListener("resize", measure);
      reduced.removeEventListener("change", measure);
    };
  }, []);
  return current;
}
