import { useEffect, useRef } from "react";
import ContourWorker from "./contours.worker.js?worker&inline";

// Transfer each uncached tile without copying its 4 MiB buffer. Inline
// the worker so the portable review page can run without a server.
async function engrave(pixels, spacing) {
  const worker = new ContourWorker();
  try {
    return await new Promise((resolve, reject) => {
      worker.onmessage = ({ data }) => resolve(data);
      worker.onerror = reject;
      worker.onmessageerror = reject;
      worker.postMessage({ pixels, spacing }, [pixels.data.buffer]);
    });
  } finally {
    worker.terminate();
  }
}

async function makePlate(mark, tone, slug) {
  let img = mark;
  if (mark instanceof SVGSVGElement) {
    const svg = mark.cloneNode(true);
    svg.setAttribute("width", "1024");
    svg.setAttribute("height", "1024");
    img = new Image();
    img.src =
      "data:image/svg+xml;charset=utf-8," +
      encodeURIComponent(new XMLSerializer().serializeToString(svg));
  }
  await img.decode();
  const tile = document.createElement("canvas");
  const n = (tile.width = tile.height = 1024);
  const ctx = tile.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, n, n);
  const pixels = ctx.getImageData(0, 0, n, n);
  const fine = ["fdg", "enhance", "psma", "annotatex", "lumos"].includes(slug);
  const softened = await engrave(pixels, fine ? 0.018 : 0.025);
  ctx.putImageData(softened, 0, 0);
  ctx.globalCompositeOperation = "source-in";
  ctx.fillStyle = tone;
  ctx.fillRect(0, 0, n, n);
  return tile;
}

// A 1024px plate uses 4 MiB. Keep a few recent ones for repeat visits.
const plates = new Map();
function plateFor(mark, tone, slug) {
  const key = slug + tone;
  if (!plates.has(key)) {
    if (plates.size >= 4) plates.delete(plates.keys().next().value);
    plates.set(key, makePlate(mark, tone, slug));
  }
  return plates.get(key);
}

export function Portrait({ slug, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const box = ref.current;
    const card = box.closest(".profile-card");
    const overlay = box.querySelector("canvas");
    const enabled = matchMedia(
      "(any-hover: hover) and (prefers-reduced-motion: no-preference)",
    );
    let disposed = false,
      started = false;
    async function prepare(event) {
      if (started || !enabled.matches || event.pointerType === "touch") return;
      started = true;
      const tone = getComputedStyle(card).backgroundColor;
      try {
        const tile = await plateFor(box.querySelector("img,svg"), tone, slug);
        if (disposed) return;
        overlay.width = overlay.height = tile.width;
        overlay.getContext("2d").drawImage(tile, 0, 0);
        overlay.setAttribute("data-ready", "");
      } catch {
        // If canvas data is inaccessible, the original mark remains visible.
        plates.delete(slug + tone);
      }
    }
    // Scrolling can generate pointerenter beneath a stationary mouse.
    // Only build the engraving for an intentional hover or keyboard focus.
    card.addEventListener("pointermove", prepare);
    card.addEventListener("focusin", prepare);
    return () => {
      disposed = true;
      card.removeEventListener("pointermove", prepare);
      card.removeEventListener("focusin", prepare);
    };
  }, [slug]);
  return (
    <div className="card-mark" aria-hidden="true">
      <div className="engraving" ref={ref}>
        {children}
        <canvas />
      </div>
    </div>
  );
}
