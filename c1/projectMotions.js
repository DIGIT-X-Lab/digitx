import { arc, bird } from "./home/actors";
import { lumosMascotPaths as hood } from "@/site/illustrations/lumos-mascot-paths";
import { motion } from "./motion";

// The gesture ends in the neutral pose. Hold it briefly before the next one.
function library(actor, names) {
  return names.map((id) => {
    const { label, duration, poster } = actor.clips.find(
      (clip) => clip.id === id,
    );
    return {
      label,
      duration: duration + 1.15,
      poster,
      frame: (time) => actor.frame(id, Math.min(time, duration)),
    };
  });
}

// The closed lid bends into a smile. Match the open capsule at both ends
// of the transition so the original eyes stay intact between expressions.
function smilingEye(amount) {
  const x = 39 + 15 * amount;
  const top = -43 + 47 * amount;
  const arch = -98 + 62 * amount;
  const low = 43 - 22 * amount;
  const bottom = 98 - 102 * amount;
  const w = 39 - 7 * amount;
  const curve = 39 - 12 * amount;
  const inner = 39 - 22 * amount;
  const rim = 39 + 25 * amount;
  const cap = 39 + 3 * amount;
  return `M${-x} ${top} C${-curve} ${arch} ${curve} ${arch} ${x} ${top}
    C${rim} ${-15 + 33 * amount} ${cap} ${15 + 20 * amount} ${w} ${low}
    C${inner} ${bottom} ${-inner} ${bottom} ${-w} ${low}
    C${-cap} ${15 + 20 * amount} ${-rim} ${-15 + 33 * amount} ${-x} ${top}Z`;
}

// The eyes lead the turn. Pivot the hood near its base.
function lumos({
  angle = 0,
  dx = 0,
  dy = 0,
  x = 0,
  y = 0,
  left = 1,
  right = left,
  wide = 1,
  scale = 1,
  smile = 0,
  wink = 0,
}) {
  const eye = (i, cx, height, curve) => {
    const shape =
      curve > 0
        ? `<path d="${smilingEye(curve)}"/>`
        : `<path transform="translate(${-cx} -632)" d="${hood[i]}"/>`;
    return `<g transform="translate(${cx + x} ${632 + y}) scale(${wide} ${Math.max(0.055, height)})">${shape}</g>`;
  };
  return `<g transform="translate(${512 + dx} ${828 + dy}) rotate(${angle}) scale(${scale}) translate(-512 -828)">
    <path d="${hood[0]}"/>${eye(1, 370, left, smile)}${eye(2, 657, right, smile || wink)}
  </g>`;
}

function wink({ hold, peak, blink, wave }) {
  const notice = hold(0.32, 0.53, 0.94, 1.16);
  const tilt = hold(1.09, 1.54, 1.94, 2.63);
  const bounce = peak(1.12, 1.45, 1.93);
  return lumos({
    x: -47 * notice + 14 * tilt,
    y: -18 * notice,
    angle: -3 * notice + 9 * tilt,
    dx: -10 * notice + 18 * tilt,
    dy: 7 * wave(2) - 30 * bounce + 12 * peak(1.87, 2.1, 2.46),
    left: 1 - 0.94 * blink(1.01, 3.12) + 0.1 * bounce,
    right: 1 - 0.94 * blink(1.01, 3.12),
    wink: hold(1.28, 1.48, 1.94, 2.2),
  });
}

function peek({ hold, peak, blink, wave }) {
  const duck = hold(0.64, 1.16, 2.99, 3.62);
  const peek = hold(1.55, 1.93, 2.67, 2.88);
  const caught = peak(3.14, 3.51, 3.99);
  return lumos({
    x: 41 * hold(0.19, 0.39, 0.64, 0.95) - 40 * peek,
    y: 29 * duck - 52 * peek - 19 * caught,
    angle: 5 * duck - 13 * peek,
    dx: -30 * peek,
    dy: 8 * wave(2) + 67 * duck - 27 * peek - 41 * caught,
    left:
      1 -
      0.91 * hold(0.72, 0.94, 3.06, 3.33) +
      0.59 * peek -
      0.93 * blink(4.29),
    right: 1 - 0.91 * hold(0.72, 0.94, 3.11, 3.35) - 0.93 * blink(4.29),
    wide: 1 + 0.3 * caught,
  });
}

function giggles({ hold, peak, blink, wave }) {
  const glance = hold(0.31, 0.5, 0.97, 1.31);
  const smile = hold(1.04, 1.37, 2.83, 3.13);
  const laugh =
    peak(1.34, 1.57, 1.87) +
    0.74 * peak(1.87, 2.07, 2.35) +
    0.34 * peak(2.36, 2.51, 2.72);
  return lumos({
    x: -48 * glance,
    y: -13 * glance - 12 * laugh,
    angle: -5 * glance + 3 * smile + 2.5 * laugh,
    dy: wave(2) * 7 + 18 * smile - 54 * laugh,
    left: 1 - 0.93 * blink(3.66),
    smile,
  });
}

function doubleTake({ hold, peak, blink, wave }) {
  const dart = hold(0.28, 0.4, 0.89, 1.08) + hold(1.47, 1.57, 3.54, 3.8);
  const tilt = hold(0.4, 0.69, 0.79, 1.17) + 1.28 * hold(1.57, 1.8, 3.37, 4.14);
  const focus = hold(1.88, 2.52, 3.18, 4.05);
  const pop = peak(1.52, 1.77, 2.14);
  return lumos({
    x: 58 * dart,
    y: -28 * pop + 14 * focus,
    angle: 7 * tilt - 3 * focus,
    dx: 35 * tilt,
    dy: 6 * wave(2) - 49 * pop + 16 * focus,
    left: 1 - 0.95 * blink(1.2, 3.62, 4.36) - 0.34 * focus,
    wide: 1 + 0.4 * pop,
    scale: 1 + 0.082 * focus,
  });
}

function scrutinise({ hold, peak, blink, wave }) {
  const lean = hold(0.35, 1.05, 2.76, 3.5);
  const narrow = hold(1.05, 1.46, 2.44, 2.94);
  const nod = peak(3.43, 3.62, 3.98);
  const close = blink(0.35, 2.97, 4.68);
  return lumos({
    x: -36 * lean,
    y: 17 * lean + 15 * nod,
    angle: -10 * lean + 4 * narrow,
    dy: wave(2) * 9 - 16 * lean + 42 * nod,
    scale: 1 + 0.075 * lean,
    left: (1 - 0.92 * close) * (1 - 0.82 * narrow),
    right: (1 - 0.92 * close) * (1 - 0.16 * narrow),
  });
}

function doze({ hold, peak, blink, wave }) {
  const drowsy = hold(0.41, 2.16, 3.44, 3.7);
  const droop = hold(1.64, 2.4, 3.38, 3.65);
  const wake = peak(3.48, 3.76, 4.19);
  const close = Math.max(blink(1.15, 4.3, 4.59), 0.43 * drowsy + 0.57 * droop);
  return lumos({
    x: -24 * drowsy,
    y: 22 * drowsy - 18 * wake,
    angle: -12 * droop + 5 * wake,
    dy: wave(2) * 8 + 64 * droop - 50 * wake,
    left: 1 - close,
    wide: 1 + 0.45 * wake,
  });
}

// The shoulder rises just before the beak reaches it. The second pass
// travels a little further down the wing, then the feathers settle.
function preen({ hold, peak, blink, wave }) {
  const tuck = hold(0.35, 1.05, 2.85, 3.47);
  const first = peak(1.02, 1.3, 1.68);
  const second = peak(1.92, 2.23, 2.7);
  const brush = first + second;
  const lift = peak(0.71, 1.09, 1.58) + peak(1.7, 2.04, 2.49);
  const fluff = peak(3.21, 3.52, 3.89) + 0.53 * peak(3.87, 4.1, 4.45);
  return bird.perch({
    angle: -30 * tuck - 11 * brush + 5 * fluff,
    dx: -23 * tuck - 13 * brush - 16 * second,
    dy: 28 * tuck + 32 * brush + 12 * second - 12 * fluff,
    crest: -6 * tuck + 22 * fluff,
    wing: 2 * tuck + 4 * lift + 6 * fluff,
    tail: 1.5 * tuck - 3 * fluff,
    lookY: 6 * tuck,
    close: Math.max(
      blink(3.56, 4.8),
      hold(0.86, 1.19, 1.59, 1.79),
      hold(1.98, 2.14, 2.61, 2.9),
    ),
    breath: 4 * wave(2) + 6 * tuck,
  });
}

// A glance over the shoulder, then a closer look. The crest settles after
// the head, and the feet stay planted throughout the turn.
function lookBack({ hold, peak, blink, wave }) {
  const follow = hold(0.52, 0.9, 1.53, 1.91);
  const yaw = hold(2.03, 2.24, 3.75, 3.96);
  const perk = hold(2.18, 2.49, 2.88, 3.58);
  const turn = peak(1.86, 2.04, 2.29) + peak(3.61, 3.78, 4.04);
  const dip = hold(4.46, 4.9, 5.41, 5.83);
  const tilt = peak(5.71, 6.05, 6.77);
  const breath = wave(3);
  return bird.perch({
    yaw,
    angle: 1.6 * breath - 8 * follow + 7 * perk - 17 * dip + 6 * tilt,
    dx: -17 * follow + 7 * perk - 19 * dip,
    dy: -4 * breath + 15 * turn - 17 * perk + 30 * dip - 13 * tilt,
    crest:
      8 * follow +
      19 * hold(2.28, 2.6, 2.96, 3.65) +
      15 * peak(5.85, 6.19, 6.87),
    wing: 3 * dip + 2 * breath,
    lookY: 6 * dip + 4 * follow - 4 * perk,
    close: blink(1.61, 3.48, 5.69, 7.83),
  });
}

function feathers({ hold, peak, blink, wave }) {
  const stoop = hold(0.31, 0.82, 1.42, 1.77);
  const ruffle = peak(1.4, 1.73, 2.1) + 0.72 * peak(2, 2.26, 2.74);
  const lifted = hold(1.72, 2.13, 2.9, 3.57);
  const tip = peak(3.35, 3.79, 4.46);
  return bird.perch({
    angle: -24 * stoop + 9 * lifted - 12 * tip,
    dx: -25 * stoop,
    dy: 44 * stoop - 24 * lifted + 11 * tip,
    crest: 25 * lifted + 8 * ruffle - 5 * stoop,
    wing: 16 * ruffle,
    tail: -6 * ruffle,
    breath: 6 * wave(2),
    lookY: 6 * stoop,
    close: blink(1.49, 2.08, 3.77),
  });
}

function gesture(label, duration, poster, draw) {
  return { label, duration, poster, frame: (t) => draw(motion(t, duration)) };
}

function sequence(name, viewBox, acts) {
  const duration = acts.reduce((sum, act) => sum + act.duration, 0);
  // Elapsed time belongs to the project, even when the SVG moves to another page.
  function at(seconds) {
    let time = seconds % duration;
    for (const act of acts) {
      if (time < act.duration) return { act, time };
      time -= act.duration;
    }
    return { act: acts[0], time: 0 };
  }
  return { name, viewBox, acts, at };
}

export const projectMotions = {
  kepler: sequence(
    "Kepler",
    arc.viewBox,
    library(arc, [
      "write",
      "run",
      "doubt",
      "find",
      "surprise",
      "listen",
      "think",
      "success",
      "wait",
      "idle",
    ]),
  ),
  brezn: sequence("Galah", bird.viewBox, [
    gesture("Preening", 5.68, 1.28, preen),
    gesture("Looking back", 8.7, 2.82, lookBack),
    ...library(bird, ["listen"]),
    gesture("Feather shake", 5.91, 1.77, feathers),
    ...library(bird, ["report", "ready"]),
  ]),
  arche: sequence("Lumos", "-125 -125 1274 1274", [
    gesture("Wink", 4.65, 1.63, wink),
    gesture("Double take", 5.36, 1.83, doubleTake),
    gesture("Sneaking a peek", 5.5, 2.12, peek),
    gesture("A closer look", 5.62, 1.88, scrutinise),
    gesture("Giggles", 4.86, 1.57, giggles),
    gesture("Nodding off", 6.48, 2.7, doze),
  ]),
};
