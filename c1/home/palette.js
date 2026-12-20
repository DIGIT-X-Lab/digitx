// Stable hit regions in the two SVG viewBoxes. The animated artwork replaces
// its child nodes each frame, so keep the controls on the desk beside it.
export const actors = [
  { name: "Kepler", wide: [131, 30, 310, 326], compact: [0, -65, 393, 421] },
  { name: "Galah", wide: [584, 36, 232, 248], compact: [513, -167, 321, 342] },
  // Lumos travels across the desk to peek over the far side of the laptop.
  { name: "Lumos", wide: [939, 0, 484, 313], compact: [908, -116, 532, 394] },
];
const tones = ["var(--sun)", "var(--rose)", "var(--sky)"];

function reveal(el, colour, x, y, radius, height) {
  const node = document.createElement("span");
  node.className = "pool";
  node.setAttribute("aria-hidden", "true");
  const paint = height ? node.appendChild(document.createElement("span")) : node;
  if (height) paint.style.height = height + "px";
  paint.style.backgroundColor = colour;
  el.append(node);
  const clip = (r) => "circle(" + r + "px at " + x + "px " + y + "px)";
  const animation = paint.animate(
    [{ clipPath: clip(0) }, { clipPath: clip(radius) }],
    { duration: 650, easing: "ease-in-out", fill: "both" },
  );
  return { node, paint, animation };
}

export function bindPalette(svg, reduced, press) {
  const staff = svg.parentElement;
  const buttons = staff.querySelectorAll(".pour");
  const hero = staff.closest(".lab-hero");
  const header = document.querySelector("#home > header");
  const pending = [];
  let tone = 0;

  function place() {
    const matrix = svg.getScreenCTM();
    if (!matrix) return;
    const origin = staff.getBoundingClientRect();
    const layout = svg.viewBox.baseVal.y < 0 ? "compact" : "wide";
    buttons.forEach((button, i) => {
      const [x, y, w, h] = actors[i][layout];
      const start = new DOMPoint(x, y).matrixTransform(matrix);
      Object.assign(button.style, {
        left: start.x - origin.left + "px",
        top: start.y - origin.top + "px",
        width: w * matrix.a + "px",
        height: h * matrix.d + "px",
      });
    });
  }

  // The desk scrolls natively. Mirror just that displacement behind the
  // sticky masthead so the two arcs always describe one circle.
  function alignHeader() {
    const offset = "translateY(" + -scrollY + "px)";
    for (const wave of pending) wave.top.paint.style.transform = offset;
  }

  function settle(wave) {
    const index = pending.indexOf(wave);
    if (index < 0) return;
    hero.style.setProperty("--room-ink", wave.colour);
    header.style.setProperty("--room-ink", wave.colour);
    // A second tap can start a new reveal before the first one finishes.
    for (const old of pending.splice(0, index + 1)) {
      for (const layer of [old.desk, old.top]) {
        if (!layer) continue;
        layer.animation.cancel();
        layer.node.remove();
      }
    }
    if (!pending.length) {
      header.removeAttribute("data-pouring");
      window.removeEventListener("scroll", alignHeader);
    }
  }

  function finish() {
    if (pending.length) settle(pending.at(-1));
  }

  function pour(event) {
    tone = (tone + 1) % tones.length;
    const wave = { colour: tones[tone] };
    pending.push(wave);
    if (reduced.matches || !hero.animate) return settle(wave);

    const actor = actors[Array.from(buttons).indexOf(event.currentTarget)];
    const origin = press(actor.name);
    // The paused scene still accepts both mouse and keyboard colour changes.
    const rect = !origin && !event.detail && event.currentTarget.getBoundingClientRect();
    const x = origin?.x ?? (rect ? rect.left + rect.width / 2 : event.clientX);
    const y = origin?.y ?? (rect ? rect.top + rect.height / 2 : event.clientY);
    const desk = hero.getBoundingClientRect();
    const bar = header.getBoundingClientRect();
    const height = Math.ceil(desk.bottom + scrollY);
    const radius = Math.hypot(
      Math.max(x - desk.left, desk.right - x),
      Math.max(y - bar.top + scrollY, desk.bottom - y),
    ) + 2;
    header.setAttribute("data-pouring", "");
    wave.desk = reveal(hero, wave.colour, x - desk.left, y - desk.top, radius);
    wave.top = reveal(header, wave.colour, x - bar.left, y - bar.top + scrollY, radius, height);
    alignHeader();
    window.addEventListener("scroll", alignHeader, { passive: true });
    wave.desk.animation.onfinish = () => settle(wave);
  }

  const size = new ResizeObserver(place);
  size.observe(staff);
  size.observe(svg);
  buttons.forEach((button) => button.addEventListener("click", pour));
  window.addEventListener("resize", finish);
  window.addEventListener("pagehide", finish);
  reduced.addEventListener("change", finish);
  return {
    place,
    disconnect() {
      finish();
      size.disconnect();
      buttons.forEach((button) => button.removeEventListener("click", pour));
      window.removeEventListener("resize", finish);
      window.removeEventListener("pagehide", finish);
      reduced.removeEventListener("change", finish);
      header.style.removeProperty("--room-ink");
      hero.style.removeProperty("--room-ink");
    },
  };
}
