import { useLanguage } from "../i18n/Language";
import { motion as cues, smoothStep as smooth } from "../motion";
import { Transport } from "../shared";
import { makeSense } from "./feel";
import { makeGlance, makeTurn, watchCursor } from "./glance";
import { actors, bindPalette } from "./palette";
import React, { useRef, useLayoutEffect, useState } from "react";
import { arc, bird } from "./actors";
import { lumosMascotPaths as hood } from "@/site/illustrations/lumos-mascot-paths";
import home from "../data/home.json";

const { sin, PI, max, min } = Math;
const TAU = 2 * PI,
  length = 14.4;
const group = (tx, v) => '<g transform="' + tx + '">' + v + "</g>";
const at = (x, y, k = 1) => "translate(" + x + " " + y + ") scale(" + k + ")";
const turn = (angle, x = 0, y = 0) =>
  " rotate(" + angle + " " + x + " " + y + ")";
const stroke = (d, w = 5, ink = "white") =>
  '<path d="' +
  d +
  '" stroke="' +
  ink +
  '" fill="none" stroke-width="' +
  w +
  '" stroke-linecap="round"/>';
const solid = (d, ink = "black") => '<path d="' + d + '" fill="' + ink + '"/>';
const unit = (x) => max(0, min(1, x));
const motion = (t) => cues(t, length);

const mix = (a, b, k) => a + (b - a) * k;
function blend(pose, target, amount) {
  for (const key in target)
    pose[key] = mix(pose[key] ?? 0, target[key], amount);
}
// The colour starts at a point in the current pose, even as the desk moves.
// Only an active gesture needs a clock. Leave the idle loop running underneath.
function makeGesture() {
  let start = -Infinity;
  return {
    press(svg) {
      const matrix = svg.getScreenCTM();
      if (!matrix) return null;
      start = performance.now();
      return new DOMPoint(this.x, this.y).matrixTransform(matrix);
    },
    sample(x, y, now) {
      this.x = x;
      this.y = y;
      const age = (now - start) / 1000;
      return age < 0.54 ? motion(age) : null;
    },
    clear() {
      start = -Infinity;
    },
  };
}

// Kepler keeps his place in the book through the jump, then lowers it to stare.
function reader(t, small, response) {
  const { age, strength, side, attention, look } = response;
  const beat = motion(age);
  const { ramp, hold, peak, blink, wave } = motion(t);
  const pass = (u) =>
    0.66 * smooth(u / 0.22) +
    0.59 * smooth((u - 0.29) / 0.19) +
    0.75 * smooth((u - 0.56) / 0.24) -
    2 * smooth((u - 0.9) / 0.13);
  const scan =
    -1 +
    [0, 1.94, 3.13, 5.22, 6.42, 9.86, 11.06, 13.29].reduce(
      (v, start) => v + pass(t - start),
      0,
    );
  const page = ramp(1.13, 1.86) + ramp(12.58, 13.23);
  const flip = sin(PI * (page % 1));
  const near = hold(7.5, 8.05, 9.13, 9.78),
    tilt = hold(7.98, 8.42, 8.9, 9.32);
  const squint = hold(7.31, 7.56, 8.33, 8.51);
  const inspect = hold(8.42, 8.58, 9.03, 9.54);
  const reread = hold(4.09, 4.38, 4.74, 5.08);
  const breath = wave(4, 0.03);
  const gaze =
    scan * (1 - 0.82 * near) + reread * 1.1 + 0.41 * inspect + 0.65 * flip;
  const pose = {
    face: {
      look: gaze * 0.8,
      gaze: 0.95 - 0.32 * inspect - 0.2 * near,
      lean: 3 * gaze - 5 * tilt,
      hx: 4 * gaze + 2 * flip,
      hy: 3 * breath + 6 * flip + 10 * near - 10 * inspect,
      tilt: -3 + 3 * gaze - 10 * tilt + 5 * reread + 1.15 * breath,
      headSize: 1 + 0.043 * near,
      shut: blink(1.54, 5.13, 9.51, 12.98),
      squint: squint * 0.48 + 0.26 * reread,
      wide: 0.16 * inspect,
      sink: 2 + 1.8 * breath + 2 * flip + 6 * near,
    },
    page: page % 1,
    x: 4 * flip - 3 * tilt,
    angle: 5 * flip - 4 * tilt + 1.1 * breath,
    raise: 5 * flip + 32 * near - 4 * inspect + 1.8 * breath,
  };

  // Kepler looks over the book, keeping both hands on the same page.
  const cursor = response.near("kepler", small ? 198 : 290, small ? 72 : 136);
  blend(pose.face, {
    look: 1.06 * cursor.x,
    gaze: cursor.y - 0.1,
    squint: 0,
    wide: 0.1,
  }, cursor.eyes);
  blend(pose.face, {
    hx: 8 * cursor.tilt,
    hy: -7 + 4 * cursor.y + 2 * breath,
    tilt: -2 + 5 * cursor.tilt + breath,
    lean: 3 * cursor.tilt,
  }, cursor.head);
  pose.raise = mix(pose.raise, -6 + 1.8 * breath, cursor.head);

  // Compress on planted boots. Galah takes off first. Kepler needs a beat to push off.
  const crouch = beat.peak(0, 0.049, 0.085);
  const u = unit((age - 0.085) / 0.42);
  const flight = 4 * u * (1 - u);
  const tuck = beat.hold(0.126, 0.264, 0.315, 0.487);
  const impact = beat.peak(0.505, 0.562, 0.69);
  const settle = beat.peak(0.603, 0.7, 0.84);
  const startled = beat.hold(0.034, 0.133, 0.338, 0.5);
  const stare = beat.hold(0.512, 0.699, 1.33, 1.71);
  const doubtful = beat.hold(0.692, 0.86, 1.24, 1.46);
  const interrupted = strength * beat.hold(0, 0.085, 1.39, 1.84);
  const attentive = attention * (1 - interrupted);
  pose.face.gaze -= 1.1 * attentive;
  pose.face.look += 0.44 * look;
  pose.face.hy -= 6 * attentive;
  pose.face.tilt += 5 * look;
  pose.face.wide += 0.22 * attentive;
  pose.raise -= 6 * attentive;
  blend(
    pose.face,
    {
      shut: beat.blink(0.526, 1.414),
      wide: 0.55 * startled + 0.11 * stare,
      squint: 0.7 * stare - 0.36 * doubtful,
      doubt: 0.93 * doubtful,
      look: side * (0.42 * startled - 0.56 * beat.hold(0.54, 0.61, 0.72, 0.81)),
      gaze: -0.79 * startled - 0.45 * stare,
      lean: -6 * side * startled + 10 * side * doubtful,
      hy: -7 * startled + 6 * impact - 5 * stare,
      hx: 6 * side * doubtful,
      sink: 22 * crouch + 6 * tuck + 19 * impact - 4 * settle + 2 * stare,
      tilt: side * (10 * startled - 6 * stare - 8 * doubtful),
      headSize: 1 + 0.043 * startled,
    },
    interrupted,
  );
  // The lift moves the whole figure. A separate ankle motion ends before contact.
  pose.face.lift = (small ? 74 : 63) * strength * flight;
  pose.face.kick = side * strength * tuck;
  pose.raise = mix(
    pose.raise,
    21 * startled + 6 * tuck + 6 * impact - 11 * stare,
    interrupted,
  );
  pose.x = mix(pose.x, -4 * side * startled, interrupted);
  pose.angle = mix(
    pose.angle,
    side * (-5 * startled + 4 * impact + 2 * stare),
    interrupted,
  );
  const centre = small ? 205 : 296;
  const tap = response.gestures.Kepler.sample(centre, small ? 249 : 270, response.now);
  if (tap) {
    const liftBook = tap.peak(0, 0.057, 0.125);
    const knock = tap.peak(0.056, 0.135, 0.3);
    const rebound = tap.peak(0.135, 0.27, 0.49);
    pose.raise += liftBook * 10 - knock * 13 + rebound * 5;
    pose.face.sink += knock * 6 - rebound * 3;
    pose.angle += liftBook * 4 - knock * 5 + rebound * 2;
    pose.face.hy += knock * 9 - rebound * 7;
    pose.face.tilt += 6 * knock - 3 * rebound;
    pose.face.joy = tap.hold(0.085, 0.18, 0.365, 0.54);
  }
  return group(
    at(centre, 356, small ? 1.21 : 0.94) + " translate(0 -340)",
    arc.frame("study", pose),
  );
}

const book =
  solid("M-144 -40H126Q145 -40 145 -20T126 0H-144Z") +
  stroke("M-134 -30H119Q133 -30 133 -20T119 -10H-134", 5);
function stack(small) {
  const n = small ? 4 : 2;
  return group(
    at(small ? 670 : 696, 356, small ? 1.24 : 1),
    Array.from({ length: n }, (_, i) =>
      group(
        "translate(" +
          [0, 11, -7, 4][i] +
          " " +
          -41 * i +
          ") scale(" +
          (i % 2 ? -1 : 1) +
          " 1)",
        book,
      ),
    ).join("") +
      solid("M63 -53h22v46l-11-8-11 8Z", "white") +
      solid("M66 -49h16v35l-8-6-8 6Z"),
  );
}
function perch(t, small, response) {
  const { age, strength, side, attention, look } = response;
  const beat = motion(age);
  const { hold, peak, blink, wave } = motion(t);
  const curiosity = hold(1.88, 2.1, 2.58, 2.93);
  const lean = hold(2.07, 2.39, 2.67, 2.99);
  // A slow tuck, two short strokes into the shoulder, then a soft shake.
  const tuck = hold(3.13, 3.54, 4.33, 4.75);
  const preen = peak(3.49, 3.66, 3.86) + peak(3.91, 4.11, 4.31);
  const ruffle = hold(4.56, 4.74, 4.89, 5.31) * sin((t - 4.6) * TAU * 4.6);
  const nap = hold(9.42, 10.48, 11.86, 12.18);
  const drop = peak(10.47, 11.1, 11.92);
  const awake = hold(11.98, 12.21, 12.54, 13.07);
  // One glance, a longer look back, then the feathers settle.
  const cursor = response.near("galah", small ? 751 : 756, small ? -106 : 86);
  const yaw = response.turn(
    hold(1.79, 1.985, 2.9, 3.085) + hold(6.5, 6.684, 8.11, 8.31),
    cursor,
  );
  const glance = hold(6.64, 6.89, 7.48, 7.85);
  const dip =
    peak(1.62, 1.76, 1.93) + peak(6.35, 6.47, 6.66) + peak(8.02, 8.08, 8.26);
  const track = hold(0.65, 0.94, 1.39, 1.65) + hold(8.39, 8.55, 9.15, 9.42);
  const breath = wave(5, 0.25);
  const blinkEye = blink(0.8, 2.74, 4.85, 7.53, 12.88);
  const head = {
    yaw,
    angle:
      2.4 * breath -
      9 * lean -
      8 * track -
      37 * tuck -
      6 * preen +
      6 * ruffle -
      16 * nap -
      6 * drop +
      9 * awake +
      6 * glance,
    dx:
      -19 * lean -
      26 * track -
      15 * tuck -
      13 * preen +
      8 * ruffle -
      19 * nap -
      8 * drop +
      6 * glance,
    dy:
      16 * dip -
      6 * breath -
      18 * curiosity +
      50 * tuck +
      21 * preen +
      59 * nap +
      20 * drop -
      14 * awake,
    crest:
      20 * curiosity +
      8 * track -
      5 * tuck +
      10 * ruffle -
      6 * nap +
      31 * awake +
      8 * glance +
      2 * breath,
    wing:
      1.9 * tuck +
      2.6 * preen +
      1.9 * (1 + ruffle) * hold(4.5, 4.76, 4.9, 5.29),
    tail:
      1.2 * tuck +
      0.7 * preen +
      0.8 * (1 + ruffle) * hold(4.52, 4.78, 4.94, 5.31),
    lookX: -6 * curiosity - 3 * nap - 6 * glance - 8 * track,
    lookY: 6 * lean + 4 * nap - 4 * glance,
    close: max(
      blinkEye,
      hold(3.39, 3.58, 4.3, 4.6),
      hold(9.89, 10.5, 11.96, 12.08),
    ),
    wide: 1.7 * curiosity + 2.3 * awake,
    breath: 8 * breath + 7 * tuck + 14 * nap,
  };
  // The head is drawn in left profile, then mirrored for the right profile.
  blend(head, {
    angle: -14 * cursor.y + 2 * breath,
    dx: -9 * Math.abs(cursor.x),
    dy: -10 + 13 * cursor.y - 4 * breath,
    lookX: -6 * Math.abs(cursor.x),
    lookY: 6 * cursor.y,
    wide: 1.8,
    crest: 14 + 2 * breath,
    close: blinkEye,
  }, cursor.head);

  // Galah is delighted. A quick hop leads into a head turn and a second,
  // much smaller inspection. The feet come back to the same perch.
  const pop = beat.hold(0, 0.114, 0.4, 0.65);
  const u = unit((age - 0.036) / 0.364);
  const hop = 4 * u * (1 - u);
  const land = beat.peak(0.388, 0.457, 0.603);
  const stretch = beat.hold(0.52, 0.67, 1.25, 1.58);
  const chirp = beat.peak(0.65, 0.74, 0.85) + beat.peak(0.876, 0.957, 1.07);
  const watch = beat.hold(0.96, 1.125, 1.44, 1.68);
  const react = strength * beat.hold(0, 0.094, 1.49, 1.92);
  const attentive = attention * (1 - react);
  head.angle -= 13 * look;
  head.crest += 18 * attentive;
  head.dx -= 12 * attentive;
  head.lookY += 8 * look;
  head.wide += 2.2 * attentive;
  // Complete the turn the bird is already making, then glance at the neighbour.
  const facing = yaw > 0.5 ? 1 : 0;
  const check = beat.hold(0.47, 0.67, 1.06, 1.27);
  const direction = mix(facing, 1 - facing, check);
  blend(
    head,
    {
      angle: 10 * pop - 12 * land + 14 * stretch - 28 * watch + 6 * chirp,
      dy:
        19 * beat.peak(0, 0.048, 0.095) -
        12 * pop +
        37 * land -
        25 * stretch +
        14 * watch -
        8 * chirp,
      dx: -16 * land - 29 * watch,
      crest: 38 * pop + 19 * stretch + 16 * chirp + 14 * watch,
      wing: 18 * hop + 7 * hop * sin(u * TAU * 1.7) + 4 * chirp,
      tail: -9 * hop + 6 * land + 3 * chirp,
      close: max(
        beat.hold(0.37, 0.42, 0.49, 0.59),
        beat.hold(0.62, 0.705, 0.985, 1.045),
      ),
      wide: 7.8 * pop + 5 * watch,
      lookX: -6 * watch,
      lookY: 4 * pop + 3 * watch,
      chirp: 13 * chirp,
      breath: 8 * stretch,
    },
    react,
  );
  // Half turns expose the back of the head. Only a decisive flick calls for a full one.
  head.yaw = mix(
    yaw,
    direction,
    beat.hold(0.085, 0.21, 1.51, 1.82) * (strength > 0.64 ? 1 : 0),
  );
  const rise = hop * strength;
  const centre = small ? 673 : 699;
  const scale = small ? 0.405 : 0.296;
  const tap = response.gestures.Galah.sample(
    centre + scale * (head.yaw > 0.5 ? 342 : 38),
    small ? -45 : 130,
    response.now,
  );
  if (tap) {
    const wind = tap.peak(0, 0.044, 0.112);
    const peck = tap.peak(0.04, 0.129, 0.288);
    const release = tap.peak(0.14, 0.28, 0.53);
    head.angle += 8 * wind + 9 * release;
    head.dy -= 12 * wind + 13 * release;
    blend(head, { angle: -29, dx: -23, dy: 54, close: 1, crest: 7 }, peck);
    head.crest += release * 23;
    head.wing += 3 * release;
  }
  const face = bird.perch(head);
  return group(
    at(
      centre + side * 10 * rise,
      (small ? 153 : 275) - (small ? 62 : 49) * rise,
      scale,
    ) +
      turn(-5 * rise * side, 0, -395) +
      " translate(-608 -979.5)",
    face,
  );
}

const cup =
  solid("M34 356L25 266H102L94 356Z") +
  stroke("M52 279L34 192 M65 273L75 208 M81 278L107 221", 9, "black") +
  stroke("M46 282H82", 4) +
  solid("M30 190L32 177L39 189Z");
const laptop =
  solid(
    "M-252 -13H-199L-167 -149Q-165 -158 -155 -158H23Q35 -158 31 -143L-1 -11V0H-245Z",
    "white",
  ) +
  solid("M-246 -10H-5L-9 -4Q-11 0 -18 0H-232Q-244 0 -246 -10Z") +
  solid(
    "M-195 -14L-162 -144Q-161 -151 -154 -151H16Q25 -151 23 -143L-6 -14Z",
    "black",
  ) +
  solid(
    "M-101 -96h10l10 15 15-15h11l-22 21 13 19h-11l-8-14-14 14h-11l20-20Z",
    "white",
  );
function analyst(t, small, response) {
  const { age, strength, side, attention, look } = response;
  const beat = motion(age);
  const { hold, peak, blink, wave } = motion(t);
  const notice = hold(0.4, 0.96, 1.49, 2.13);
  const read = hold(2.64, 3.38, 4.55, 5.04);
  const closer = hold(4.88, 5.74, 7.27, 8.06);
  const hide = hold(5.1, 5.84, 6.11, 6.62);
  const peek = hold(6.11, 6.56, 7.4, 7.93);
  const top = peak(6.28, 6.53, 6.85);
  const focus = hold(10.98, 11.43, 12.51, 13.13);
  const easeBack = peak(7.62, 8.11, 8.71);

  const y = wave(4, 0.005) * 7 + wave(7, 0.84) * 2;
  // Lumos flinches, ducks under the screen, peeks over the lid twice and
  // cautiously comes back out. The laptop itself is anchored to the desk.
  const lift = beat.peak(0.018, 0.126, 0.284);
  const shelter = beat.hold(0.108, 0.395, 1.41, 1.95);
  const duck = beat.hold(0.16, 0.388, 0.676, 0.955);
  const inspect = beat.hold(0.707, 0.98, 1.052, 1.185);
  const second = beat.hold(1.055, 1.28, 1.49, 1.82);
  const flinch = beat.hold(0.014, 0.092, 0.218, 0.36);
  const peekEyes = beat.hold(0.74, 0.906, 1.51, 1.73);
  const jump = strength * beat.hold(0, 0.105, 1.47, 1.99);
  const aware = attention * (1 - jump);
  const scale =
    (small ? 0.352 : 0.28) * (1 - (small ? 0.33 : 0.215) * duck * jump);
  const normalX =
    (small ? 1080 : 1074) +
    (small ? 202 : 216) * closer +
    24 * notice +
    18 * read -
    12 * easeBack +
    42 * focus;
  const normalY =
    (small ? 255 : 299) +
    y +
    10 * notice -
    11 * read +
    (small ? 68 : 32) * hide -
    55 * peek -
    13 * top +
    11 * easeBack +
    10 * focus;
  // Aim from Lumos's current position, including the peek over the laptop.
  const cursor = response.near("lumos", normalX, normalY - 280 * scale);
  const behind = small ? 1302 : 1288;
  const base = small ? 255 : 299;
  const x = mix(
    normalX + 7 * cursor.tilt * cursor.head - 18 * aware,
    mix(normalX, behind, shelter) -
      28 * lift +
      7 * duck -
      22 * inspect -
      50 * second,
    jump,
  );
  const z = mix(
    normalY + (6 * cursor.y - 5) * cursor.head - 20 * aware,
    base -
      49 * lift +
      (small ? 117 : 71) * duck +
      25 * shelter -
      (small ? 52 : 78) * inspect -
      (small ? 87 : 116) * second,
    jump,
  );
  let pitch = mix(
    1.6 * wave(3, 0.24) +
      9 * notice -
      4 * read +
      5 * closer -
      11 * peek -
      4 * easeBack +
      9 * focus -
      7 * look,
    -12 * side * lift + 7 * duck - 6 * inspect - 13 * second,
    jump,
  );
  let dx = mix(
    40 +
      22 * notice -
      32 * read +
      18 * focus -
      88 * peek +
      32 * hold(6.59, 6.76, 6.94, 7.09),
    -32 * flinch - 72 * peekEyes + 53 * beat.hold(1.27, 1.345, 1.48, 1.58),
    jump,
  );
  let dy = mix(
    11 + 21 * notice - 19 * read - 27 * peek + 16 * focus + 26 * look,
    -24 * flinch - 13 * peekEyes,
    jump,
  );
  pitch = mix(pitch, 5 * cursor.tilt + wave(3, 0.24), cursor.head * (1 - jump));
  dx = mix(dx, 76 * cursor.x, cursor.eyes * (1 - jump));
  dy = mix(dy, 46 * cursor.y, cursor.eyes * (1 - jump));
  const tap = response.gestures.Lumos.sample(
    x + scale * (dx - 120),
    z + scale * (dy - 272),
    response.now,
  );
  const wink = tap ? tap.hold(0.015, 0.102, 0.244, 0.367) : 0;
  if (tap) {
    const tilt = tap.peak(0, 0.137, 0.46);
    pitch -= 10 * tilt;
    dx = mix(dx, 0, tilt);
    dy -= 18 * tilt;
  }
  const shut = mix(
    max(
      blink(1.63, 3.81, 6.98, 9.21, 12.84, 13.12),
      0.34 * notice + 0.4 * focus,
    ),
    max(
      beat.hold(0.196, 0.284, 0.624, 0.76),
      beat.hold(1.02, 1.105, 1.15, 1.235),
      beat.hold(1.51, 1.57, 1.58, 1.675),
    ),
    jump,
  );
  const round = jump * (flinch + 0.78 * peekEyes);
  const sx = 1 + 0.64 * round;
  // Hold the opposite eye open if the wink lands during a normal blink.
  const blinkAmount = tap ? shut * (1 - tap.hold(0, 0.04, 0.32, 0.49)) : shut;
  const sy = (1 - 0.94 * blinkAmount) * (1 - 0.18 * round);
  const eye = group(
    "translate(" +
      dx +
      " " +
      (632 + dy) +
      ") scale(1 " +
      sy +
      ") translate(0 -632)",
    group(
      `translate(370 632) scale(${sx + 0.14 * wink} ${1 - 0.91 * wink}) translate(-370 -632)`,
      solid(hood[1]),
    ) +
      group(
        "translate(657 0) scale(" + sx + " 1) translate(-657 0)",
        solid(hood[2]),
      ),
  );
  const ghost = group(
    at(x, z, scale) + turn(pitch, 0, -410) + " translate(-512 -912)",
    solid(hood[0]) + eye,
  );
  return (
    '<g clip-path="url(#behind-screen)">' +
    ghost +
    "</g>" +
    group(at(small ? 1407 : 1394, 356, small ? 1.18 : 1.04), laptop)
  );
}

function scene(t, small, response) {
  // Stagger the longer dwell times as the room loops. The film uses a common loop seam.
  const clock = (rest) => {
    const u = t % (length + rest);
    return u >= length ? 0 : u;
  };
  return (
    '<defs><clipPath id="behind-screen"><path d="M850 -360H1440V338H850Z"/></clipPath></defs>' +
    (small ? "" : cup) +
    reader(clock(0.14), small, response) +
    stack(small) +
    perch(clock(1.26), small, response) +
    analyst(clock(0), small, response)
  );
}

// The reader's page and the bird's turn belong to their idle clock.
// Keep gesture timing in real seconds so a flinch can finish while that clock rests.
function makePlayer(gestures) {
  const sense = makeSense();
  const turn = makeTurn();
  const glances = {
    kepler: makeGlance(),
    galah: makeGlance(),
    lumos: makeGlance(),
  };
  let idle = 0;
  return (t, dt, y, height, small, enabled, point) => {
    const response = sense(y, dt, height, enabled);
    if (t === 0) idle = 0;
    const freeze =
      motion(response.age).hold(0, 0.065, 1.49, 1.8) *
      smooth((response.strength - 0.34) / 0.3);
    idle += Math.min(0.065, dt) * (1 - freeze);
    return scene(idle, small, {
      ...response,
      gestures,
      now: performance.now(),
      near: (name, cx, cy) => glances[name](freeze ? null : point, dt, cx, cy),
      turn: (yaw, glance) => turn(yaw, glance, dt),
    });
  };
}
export function Home() {
  const { t } = useLanguage();
  const stage = useRef(),
    control = useRef();
  const [playing, setPlaying] = useState(
    () => !matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useLayoutEffect(() => {
    const el = stage.current,
      small = matchMedia("(max-width:640px)"),
      reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let t = 0,
      last = null,
      raf,
      inFrame = false,
      run = !reduced.matches;
    const gestures = Object.fromEntries(actors.map(({ name }) => [name, makeGesture()]));
    const player = makePlayer(gestures);
    const cursor = watchCursor(el);
    const palette = bindPalette(el, reduced, (name) =>
      run && inFrame ? gestures[name].press(el) : null,
    );
    function paint(dt = 0, point = null) {
      el.innerHTML = player(
        t,
        dt,
        scrollY,
        innerHeight,
        small.matches,
        !reduced.matches,
        point,
      );
    }
    function resize() {
      cursor.clear();
      el.setAttribute(
        "viewBox",
        small.matches ? "0 -242 1440 598" : "0 0 1440 356",
      );
      palette.place();
      paint();
    }
    function tick(now) {
      if (!run || !inFrame || document.hidden) return;
      if (last === null || now - last >= 1000 / 60 - 0.6) {
        const dt = last === null ? 0 : (now - last) / 1000;
        t += Math.min(0.065, dt);
        paint(dt, reduced.matches ? null : cursor.sample(now));
        last = now;
      }
      raf = requestAnimationFrame(tick);
    }
    function sync() {
      cursor.clear();
      cancelAnimationFrame(raf);
      last = null;
      if (run && inFrame && !document.hidden) raf = requestAnimationFrame(tick);
    }
    function pref() {
      t = 0;
      for (const gesture of Object.values(gestures)) gesture.clear();
      run = !reduced.matches;
      setPlaying(run);
      resize();
      sync();
    }
    control.current = () => {
      run = !run;
      setPlaying(run);
      sync();
    };
    const io = new IntersectionObserver(([e]) => {
      inFrame = e.isIntersecting;
      sync();
    });
    io.observe(el);
    small.addEventListener("change", resize);
    document.addEventListener("visibilitychange", sync);
    reduced.addEventListener("change", pref);
    pref();
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      cursor.disconnect();
      palette.disconnect();
      small.removeEventListener("change", resize);
      reduced.removeEventListener("change", pref);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);
  return (
    <section className="lab-hero pad s1 quiet" aria-label={t("Home")}>
      <h1>
        {t(home.headline, "hero")
          .replace("in health", "in\u00a0health")
          .replace("and disease.", "and\u00a0disease.")}
      </h1>
      <div
        className="players staff"
        role="group"
        aria-label={t(
          "Kepler reads, Galah perches on books and Lumos peeks over a laptop. On a fast scroll Kepler jumps with his book, Galah hops and Lumos ducks.",
          "mascots",
        )}
      >
        <svg ref={stage} viewBox="0 0 1440 356" aria-hidden="true" />
        {actors.map(({ name }) => (
          <button
            type="button"
            className="pour"
            key={name}
            aria-label={name + " · " + t("Change the background colour")}
          />
        ))}
      </div>
      <div className="room-actions">
        <a className="textlink research-jump" href="#research">
          {t("Explore our research")}{" "}
          <svg
            className="arrow"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            aria-hidden="true"
          >
            <path d="M12 2v20M2.5 12.5 12 22l9.5-9.5" />
          </svg>
        </a>
        <Transport
          subject="mascot scene"
          playing={playing}
          onClick={() => control.current()}
        />
      </div>
    </section>
  );
}
