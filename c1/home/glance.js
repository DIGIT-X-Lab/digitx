import { smoothStep } from "../motion";

// The illustration is transparent to clicks. Listen on the hero and sample
// the most recent movement just once per frame, even on high-rate mice.
export function watchCursor(svg) {
  const hero = svg.closest(".lab-hero");
  const events = new AbortController();
  const { signal } = events;
  let pending, point, moved;
  function clear() {
    pending = point = null;
  }
  function move(event) {
    if (event.pointerType !== "mouse" || event.buttons) {
      clear();
      return;
    }
    pending = new DOMPoint(event.clientX, event.clientY);
  }
  hero.addEventListener("pointermove", move, { signal });
  for (const type of ["pointerleave", "pointercancel"]) {
    hero.addEventListener(type, clear, { signal });
  }
  for (const type of ["scroll", "resize", "blur"]) {
    window.addEventListener(type, clear, { signal, passive: true });
  }
  return {
    clear,
    disconnect: () => events.abort(),
    sample(now) {
      if (pending) {
        const matrix = svg.getScreenCTM();
        if (matrix) {
          const next = pending.matrixTransform(matrix.inverse());
          if (!point || Math.hypot(next.x - point.x, next.y - point.y) >= 2) {
            point = next;
            moved = now;
          }
        }
        pending = null;
      }
      if (point && now - moved > 1550) clear();
      return point;
    },
  };
}

// Coordinates are in the same 1440-unit space as the animated desk.
// Ease the gaze first and the posture second. A quick pass barely registers.
export function makeGlance() {
  let x = 0, y = 0, eyes = 0, head = 0, tilt = 0;
  return (point, dt, cx, cy) => {
    if (!dt) x = y = eyes = head = tilt = 0;
    const dx = point ? point.x - cx : 0;
    const dy = point ? point.y - cy : 0;
    const near = point ? smoothStep((180 - Math.hypot(dx, dy)) / 78) : 0;
    const ease = (from, to, seconds) =>
      from + (to - from) * (1 - Math.exp(-dt / seconds));
    if (near) {
      x = ease(x, Math.tanh(dx / 68), 0.055);
      y = ease(y, Math.tanh(dy / 76), 0.055);
    }
    eyes = ease(eyes, near, near > eyes ? 0.07 : 0.17);
    head = ease(head, eyes, 0.115);
    tilt = ease(tilt, x, 0.095);
    if (head < 0.001 && !near) x = y = eyes = head = tilt = 0;
    return { x, y, eyes, head, tilt };
  };
}

// A bird needs a deliberate turn, never a pose held halfway through it.
// Keep the current profile when the cursor hesitates over the beak.
export function makeTurn() {
  let progress, target;
  return (idle, glance, dt) => {
    if (!dt) progress = undefined;
    if (glance.head > 0.44) {
      if (progress === undefined) {
        progress = idle;
        target = Math.round(idle);
      }
      if (Math.abs(glance.x) > 0.5) target = glance.x > 0 ? 1 : 0;
    }
    if (progress === undefined) return idle;
    const leaving = glance.head < 0.14;
    if (leaving) target = Math.round(idle);
    const step = dt / 0.21;
    progress += Math.max(-step, Math.min(step, target - progress));
    if (leaving && progress === idle) progress = undefined;
    return progress === undefined ? idle : smoothStep(progress);
  };
}
