// Shared math. No state, no surprises.
const { atan2, cos, hypot, max, min, sin } = Math;

export const KO = {
  regular: 0.6,
  boss: 1.29,
  stop: 0.091,
  split: 0.22,
  land: 0.71,
};

export const clamp01 = (x) => max(0, min(1, x));
export const clampSym = (x, limit) => max(-limit, min(limit, x));

export function ease(x) {
  const u = clamp01(x);
  return u * u * (3 - 2 * u);
}

export const mix = (a, b, p) => a + (b - a) * p;
export const hop = (p) => 4 * p * (1 - p);
export const dist = (a, b) => hypot(a.x - b.x, a.z - b.z);
export const wrapAngle = (a) => atan2(sin(a), cos(a));

// Chance that comes out the same every time. A caller with its own way from a
// seed to a start keeps its own numbers.
export function dice(start) {
  let a = start | 0;
  const roll = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  // Where the dice are, so that work done in slices can pick up where it was.
  roll.mark = () => a;
  roll.back = (mark) => { a = mark; };
  return roll;
}
