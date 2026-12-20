import discovery from "./discovery.svg?raw";
import { physiology, computable } from "./contours";

// Use the very same contours for the solid mark and its engraving. The two
// original drawings have a bottom-left origin, unlike the discovery SVG.
const artwork = (svg) => "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
export const grid = 12540;
function traced(paths, tone) {
  const image = artwork(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${grid} ${grid}">` +
    `<g transform="translate(0 ${grid}) scale(1 -1)" fill-rule="evenodd">` +
    paths.map((d) => `<path d="${d}"/>`).join("") + "</g></svg>",
  );
  return { image, paths, tone, inverted: true };
}

// The static mark, split ribbon under the lens, and related-area thumbnail
// share the exact same drawing. Its viewBox starts at the top left.
const svg = new DOMParser().parseFromString(discovery, "image/svg+xml");
const paths = Array.from(svg.querySelectorAll("path[d]"), (node) =>
  node.getAttribute("d"),
);
if (
  svg.documentElement.getAttribute("viewBox") !== "0 0 100 100" ||
  !paths.length
) {
  throw new Error("The discovery mark needs paths in a 100-unit SVG viewBox");
}

export const marks = {
  physiology: traced(physiology, "var(--sun)"),
  computable: traced(computable, "var(--rose)"),
  systems: {
    image: artwork(discovery),
    paths,
    tone: "var(--sky)",
    viewBoxSize: 100,
  },
};
