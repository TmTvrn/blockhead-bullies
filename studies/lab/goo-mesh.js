// How far a place is from the shore of a puddle that is melted together out of ellipses.

const { min, max, abs, hypot, sin, cos } = Math;
export const melt = (a, b, k) => {
  const h = max(k - abs(a - b), 0) / k;
  return min(a, b) - h * h * k * 0.25;
};
export const ellipse = (x, z, e) => {
  const c = cos(e.turn ?? 0),
    s = sin(e.turn ?? 0),
    u = (x - e.x) * c + (z - e.z) * s,
    v = (z - e.z) * c - (x - e.x) * s,
    k0 = hypot(u / e.rx, v / e.rz),
    k1 = hypot(u / (e.rx * e.rx), v / (e.rz * e.rz));
  return k1 < 1e-6 ? -min(e.rx, e.rz) : (k0 * (k0 - 1)) / k1;
};
