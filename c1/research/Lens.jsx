import React, { useEffect, useRef } from "react";
import { marks } from "./marks";

const motionOK = matchMedia("(prefers-reduced-motion: no-preference)");
// Coordinates from the original marks, with the origin at bottom left.
const size = 12540,
  mid = size / 2;
const ink = "#121210";
const plates = {};

// Nested strokes are clipped per piece so adjacent chambers never bleed
// across a cut. Build this plate once, then reveal it through a moving aperture.
function engraving(paths, tone) {
  const tile = document.createElement("canvas");
  tile.width = tile.height = 1050;
  const c = tile.getContext("2d");
  c.scale(tile.width / size, tile.height / size);
  c.lineJoin = "round";
  for (const { shape } of paths) {
    c.save();
    c.clip(shape, "evenodd");
    c.fillStyle = ink;
    c.fill(shape, "evenodd");
    for (let depth = 12; depth >= 0; depth--) {
      c.strokeStyle = tone;
      c.lineWidth = depth * 692 + 152;
      c.stroke(shape);
      if (!depth) break;
      c.strokeStyle = ink;
      c.lineWidth = depth * 692;
      c.stroke(shape);
    }
    c.restore();
  }
  return tile;
}
// The new mark uses a 100-unit SVG viewbox, with positive y down.
function plateShape(id, d) {
  const shape = new Path2D(d);
  const { viewBoxSize } = marks[id];
  if (!viewBoxSize) return shape;
  const scale = size / viewBoxSize;
  const path = new Path2D();
  path.addPath(shape, new DOMMatrix([scale, 0, 0, -scale, 0, size]));
  return path;
}
function paint(canvas, id, t, x, y, tone) {
  // Build once per mark. Pointer movement only changes the reveal.
  const paths = (plates[id] ??= marks[id].paths.map((d) => ({
    shape: plateShape(id, d),
  })));
  const c = canvas.getContext("2d");
  const k = canvas.width / size;
  c.clearRect(0, 0, canvas.width, canvas.height);
  c.save();
  c.setTransform(k, 0, 0, -k, 0, canvas.height);
  const tile = (paths.tile ??= engraving(paths, tone));
  c.fillStyle = tone;
  for (const { shape } of paths) c.fill(shape, "evenodd");
  c.beginPath();
  c.arc(
    mid + x * size * 0.34,
    mid + y * size * 0.34,
    (1 - (1 - t) ** 3) * size * 0.279,
    0,
    Math.PI * 2,
  );
  c.clip();
  c.imageSmoothingQuality = "high";
  c.drawImage(tile, 0, 0, size, size);
  c.restore();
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
    const original = mark.querySelector("i");
    let value = 0,
      x = 0,
      y = 0,
      tx = 0,
      ty = 0,
      focus = false,
      hover = false;
    let frame = 0,
      previous = 0,
      tone;
    function render(t, h, v) {
      if (!t) {
        original.style.opacity = "";
        canvas.style.visibility = "hidden";
        return;
      }
      if (!tone) {
        tone = getComputedStyle(mark).color;
        const pixels = Math.ceil(
          mark.clientWidth * Math.max(2, window.devicePixelRatio),
        );
        canvas.width = canvas.height = Math.min(1380, Math.max(400, pixels));
      }
      paint(canvas, id, t, h, v, tone);
      canvas.style.visibility = "visible";
      original.style.opacity = "0";
    }
    function step(now) {
      frame = 0;
      const dt = previous ? Math.min(55, now - previous) : 0;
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
      if (frame || !motionOK.matches) return;
      previous = performance.now();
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
      if (!hover) window.addEventListener("keydown", onKey);
      hover = true;
      wake();
    }
    function onKey(e) {
      if (e.key === "Tab") leave();
    }
    function leave() {
      window.removeEventListener("keydown", onKey);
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
      window.removeEventListener("pointermove", blur);
      focus = false;
      wake();
    }
    function stop() {
      window.removeEventListener("keydown", onKey);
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
