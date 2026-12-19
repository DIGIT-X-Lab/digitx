import { identity } from "../assets";
import discovery from "./discovery.svg?raw";
import { physiology, computable } from "./contours";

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
  physiology: {
    image: identity("physiology"),
    paths: physiology,
    tone: "var(--sun)",
  },
  computable: {
    image: identity("computability"),
    paths: computable,
    tone: "var(--rose)",
  },
  systems: {
    image: "data:image/svg+xml;charset=utf-8," + encodeURIComponent(discovery),
    paths,
    tone: "var(--sky)",
    viewBoxSize: 100,
  },
};
