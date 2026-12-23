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

export function socket(actor, side, forward) {
  const s = sin(actor.yaw);
  const c = cos(actor.yaw);
  return {
    x: actor.x + c * side + s * forward,
    z: actor.z - s * side + c * forward,
  };
}
