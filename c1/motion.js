// Pass time in seconds. Integer wave counts return to the same pose and velocity.
export function smoothStep(x) {
  const u = Math.max(0, Math.min(1, x));
  return u * u * (3 - 2 * u);
}

export function motion(t, duration) {
  const ramp = (a, b) => smoothStep((t - a) / (b - a));
  const hold = (a, b, c, d) => ramp(a, b) - ramp(c, d);
  const peak = (a, b, c) => hold(a, b, b, c);
  const blink = (...times) =>
    Math.max(0, ...times.map((a) => hold(a - 0.076, a, a + 0.027, a + 0.119)));
  const wave = (count, phase = 0) =>
    Math.sin(2 * Math.PI * ((count * t) / duration + phase));
  return { ramp, hold, peak, blink, wave };
}
