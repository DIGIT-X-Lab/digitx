// Read actual viewport movement. Short bursts create a single interrupt.
// The gate only rearms after the gesture has let go, including trackpad inertia.
const sat = (x) => Math.max(0, Math.min(1, x));
const ease = (x) => sat(x) ** 2 * (3 - 2 * sat(x));
export function makeSense() {
  let y, speed, age, strength, side, quiet, attention, armed;
  return (pos, dt, height, enabled = true) => {
    if (!enabled || y === undefined || dt <= 0 || dt > 0.18) {
      y = pos;
      speed = 0;
      strength = 0;
      age = 10;
      quiet = 1;
      armed = true;
      side = 1;
      attention = 0;
    }
    const delta = (pos - y) / Math.max(1, height);
    y = pos;
    const raw = Math.max(-5, Math.min(5, delta / Math.max(0.006, dt)));
    const update = (old, v, k) => old + (v - old) * (1 - Math.exp(-dt / k));
    speed = update(speed, raw, Math.abs(raw) > Math.abs(speed) ? 0.047 : 0.105);
    // An impulse recorded in a single frame should feel the same at 60 and 120 Hz.
    const rate = Math.max(
      Math.abs(speed),
      Math.min(Math.abs(delta) * 27, Math.abs(raw)),
    );
    age += dt;
    const hit = rate > 0.6;
    if (
      hit &&
      armed &&
      (age > 1.89 || (age > 0.4 && strength < 0.53 && rate > 1.45))
    ) {
      armed = false;
      age = 0;
      side = raw < 0 ? -1 : 1;
      strength = 0;
    }
    quiet = Math.abs(speed) < 0.16 ? quiet + dt : 0;
    if (quiet > 0.093) armed = true;
    if (age < 0.135)
      strength = Math.max(strength, 0.35 + 0.65 * ease((rate - 0.6) / 0.94));
    attention = update(
      attention,
      ease((Math.abs(speed) - 0.04) / 0.35),
      Math.abs(speed) > 0.12 ? 0.067 : 0.48,
    );
    return { age, strength, side, attention, look: Math.tanh(speed * 2.7) };
  };
}
