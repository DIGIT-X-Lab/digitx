import { useEffect, useRef } from "react";

// A fixed engraving follows the *inside* of every silhouette, including cutouts.
// Compute the Euclidean distance to clear pixels, first along columns, then
// along the lower envelope of parabolas for each row (Felzenszwalb & Huttenlocher).
function contours(image, n, spacing) {
  const rgba = image.data;
  const vertical = new Int32Array(n * n);
  for (let x = 0; x < n; x++) {
    let d = n;
    for (let i = x; i < n * n; i += n) {
      d = rgba[i * 4 + 3] < 128 ? 0 : d + 1;
      vertical[i] = d;
    }
    d = n;
    for (let i = n * n - n + x; i >= 0; i -= n) {
      d = Math.min(vertical[i], d + 1);
      vertical[i] = d * d;
    }
  }
  const sites = new Int32Array(n);
  const cuts = new Float64Array(n + 1);
  const step = n * spacing,
    weight = Math.max(2.6, n * 0.0061);
  for (let row = 0; row < n * n; row += n) {
    let k = 0;
    sites[0] = 0;
    cuts[0] = -Infinity;
    cuts[1] = Infinity;
    for (let x = 1; x < n; x++) {
      let cut;
      while (true) {
        const p = sites[k];
        cut =
          (vertical[row + x] + x * x - vertical[row + p] - p * p) /
          (2 * (x - p));
        if (cut > cuts[k]) break;
        k--;
      }
      sites[++k] = x;
      cuts[k] = cut;
      cuts[k + 1] = Infinity;
    }
    k = 0;
    for (let x = 0; x < n; x++) {
      while (cuts[k + 1] < x) k++;
      const p = sites[k],
        i = row + x;
      const d = Math.sqrt((x - p) ** 2 + vertical[row + p]);
      const edge = d % step;
      // Preserve the original black edge and draw the light gaps only.
      const coverage = Math.min(
        1,
        Math.max(0, Math.min(edge, step - edge) - weight / 2 + 0.5),
      );
      rgba[i * 4 + 3] *= coverage;
    }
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
  contours(pixels, n, fine ? 0.018 : 0.025);
  // Smooth single-pixel steps along diagonal edges at portrait size.
  const softened = ctx.createImageData(n, n);
  const a = pixels.data;
  for (let i = 4 * n + 7; i < a.length - 4 * n - 4; i += 4) {
    if (!a[i]) continue;
    const k = 4 * n;
    softened.data[i] = Math.round(
      (a[i] * 4 +
        2 * (a[i - 4] + a[i + 4] + a[i - k] + a[i + k]) +
        a[i - k - 4] +
        a[i - k + 4] +
        a[i + k - 4] +
        a[i + k + 4]) /
        16,
    );
  }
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
        started = false;
      }
    }
    card.addEventListener("pointerenter", prepare);
    card.addEventListener("focusin", prepare);
    return () => {
      disposed = true;
      card.removeEventListener("pointerenter", prepare);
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
