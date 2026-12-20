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

self.onmessage = ({ data: { pixels, spacing } }) => {
  const n = pixels.width;
  contours(pixels, n, spacing);
  // Smooth single-pixel steps along diagonal edges at portrait size.
  const softened = new ImageData(n, n);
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
  self.postMessage(softened, [softened.data.buffer]);
};
