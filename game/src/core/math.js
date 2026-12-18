// Shared pure math utilities and cross-layer timing/arena constants.
const { abs, atan2, cos, hypot, max, min, sin } = Math;

export const BEAT = 60 / 111;
export const ALL_ISLAND_MASK = 7;
export const CATCH_LEAD = 0.42;
export const ARENA = { x: 0, z: 0, w: 20, d: 12 };
export const KO = {
  regular: 0.6,
  boss: 1.29,
  stop: 0.091,
  split: 0.22,
  land: 0.71,
};

export const clamp01 = (x) => max(0, min(1, x));
export const clampSym = (x, limit) => max(-limit, min(limit, x));
export const clampRange = (x, lo = 0, hi = 1) => max(lo, min(hi, x));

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

export function constrainAxis(value, origin, span, margin) {
  const limit = max(0, span / 2 - margin);
  return clampRange(value, origin - limit, origin + limit);
}

export function constrain(actor, margin = actor.r + 0.52, bounds = ARENA) {
  actor.x = constrainAxis(actor.x, bounds.x, bounds.w, margin);
  actor.z = constrainAxis(actor.z, bounds.z, bounds.d, margin);
  return abs(actor.x - bounds.x) >= max(0, bounds.w / 2 - margin) - 1e-4
    || abs(actor.z - bounds.z) >= max(0, bounds.d / 2 - margin) - 1e-4;
}

export const districtOf = (index) => min(5, Math.floor(index / 4));
