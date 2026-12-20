import React, { useEffect, useRef } from "react";
import { grid, marks } from "./marks";

const motionOK = matchMedia("(prefers-reduced-motion: no-preference)");
const ink = "#121210";

// Nested strokes are clipped per piece so adjacent chambers never bleed
// across a cut. Build this plate once, then reveal it through a moving aperture.
function engraving(canvas, id, tone) {
  const { paths, inverted, viewBoxSize = grid } = marks[id];
  canvas.width = canvas.height = 1050;
  const c = canvas.getContext("2d");
  const scale = canvas.width / viewBoxSize;
  if (inverted) c.translate(0, canvas.height);
  c.scale(scale, inverted ? -scale : scale);
  c.lineJoin = "round";
  for (const d of paths) {
    const shape = new Path2D(d);
    c.save();
    c.clip(shape, "evenodd");
    c.fillStyle = ink;
    c.fill(shape, "evenodd");
    for (let depth = 12; depth >= 0; depth--) {
      c.strokeStyle = tone;
      c.lineWidth = ((depth * 692 + 152) * viewBoxSize) / grid;
      c.stroke(shape);
      if (!depth) break;
      c.strokeStyle = ink;
      c.lineWidth = (depth * 692 * viewBoxSize) / grid;
      c.stroke(shape);
    }
    c.restore();
  }
}

const clamp = (n) => Math.min(1, Math.max(-1, n));
export function Lens({ id }) {
  const element = useRef(null);
  // Research restores focus in its layout effect. Listen after that so
  // returning to the index doesn't replay a keyboard reveal.
  useEffect(() => {
    const canvas = element.current,
      mark = canvas.parentElement,
      route = mark.closest(".route");
    let value = 0,
      x = 0,
      y = 0,
      tx = 0,
      ty = 0,
      focus = false,
      hover = false;
    let frame = 0,
      previous = 0,
      ready = false;
    function render(t, h, v) {
      if (!t) {
        canvas.style.visibility = "hidden";
        return;
      }
      if (!ready) {
        engraving(canvas, id, getComputedStyle(mark).color);
        ready = true;
      }
      // Move only the aperture. The underlying silhouette never disappears.
      const radius = (1 - (1 - t) ** 3) * 27.9;
      canvas.style.clipPath = `circle(${radius}% at ${50 + h * 34}% ${50 - v * 34}%)`;
      canvas.style.visibility = "visible";
    }
    function step(now) {
      frame = 0;
      const dt = previous ? Math.max(0, Math.min(55, now - previous)) : 0;
      previous = now;
      const target = hover || focus;
      value = Math.max(0, Math.min(1, value + dt / (target ? 390 : -245)));
      const factor = 1 - Math.exp(-dt / 57);
      x += (tx - x) * factor;
      y += (ty - y) * factor;
      render(value, x, y);
      if (
        target
          ? value < 1 || Math.abs(tx - x) + Math.abs(ty - y) > 0.002
          : value > 0
      )
        frame = requestAnimationFrame(step);
    }
    function wake() {
      if (frame || !motionOK.matches || (!value && !hover && !focus)) return;
      // Use the animation clock throughout. A pointer event can happen
      // after the current frame's timestamp but before its callback.
      previous = 0;
      frame = requestAnimationFrame(step);
    }
    function move(e) {
      if (e.pointerType === "touch" || !motionOK.matches) return;
      const r = mark.getBoundingClientRect();
      const h = (2 * (e.clientX - r.left)) / r.width - 1,
        v = 1 - (2 * (e.clientY - r.top)) / r.height;
      const onLabel = !!e.target.closest(".rname");
      const over = onLabel || (Math.abs(h) <= 1.05 && Math.abs(v) <= 1.05);
      if (!over) {
        if (hover) leave();
        return;
      }
      tx = onLabel ? 0 : clamp(h * 1.17);
      ty = onLabel ? 0 : clamp(v * 1.17);
      if (!value) {
        x = tx;
        y = ty;
      }
      if (!hover) {
        window.addEventListener("keydown", onKey);
        window.addEventListener("scroll", leave, { passive: true });
      }
      hover = true;
      wake();
    }
    function onKey(e) {
      if (e.key === "Tab") leave();
    }
    function leave() {
      if (!hover) return;
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", leave);
      hover = false;
      wake();
    }
    function keyboard() {
      if (!route.matches(":focus-visible")) return;
      focus = true;
      tx = ty = 0;
      window.addEventListener("pointermove", blur, { once: true });
      wake();
    }
    function blur() {
      if (!focus) return;
      window.removeEventListener("pointermove", blur);
      focus = false;
      wake();
    }
    function stop() {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", leave);
      window.removeEventListener("pointermove", blur);
      cancelAnimationFrame(frame);
      frame = value = 0;
      hover = focus = false;
      render(0, 0, 0);
    }
    const events = {
      pointermove: move,
      pointerleave: leave,
      pointercancel: leave,
      focus: keyboard,
      blur,
    };
    Object.entries(events).forEach(([name, fn]) =>
      route.addEventListener(name, fn),
    );
    motionOK.addEventListener("change", stop);
    return () => {
      stop();
      Object.entries(events).forEach(([name, fn]) =>
        route.removeEventListener(name, fn),
      );
      motionOK.removeEventListener("change", stop);
    };
  }, [id]);
  return <canvas ref={element} className="lens-art" aria-hidden="true" />;
}
