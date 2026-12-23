// The crane's neck in the plane it bends in: f is forward, y is up, both from
// between its feet. The fight and the picture must agree where the hook hangs.
const { hypot, sqrt, max, min } = Math;

export const NECK = { f: 0.6, y: 4.4, upper: 3.9, lower: 8 };
export const TUB = { f: -0.9, y: 5.7 };
export const REACH = { near: 4.8, far: 8.8 };

// The bend between the two booms, always up.
export function bend(f, y, out = {}) {
  const { upper: a, lower: b } = NECK;
  const df = f - NECK.f;
  const dy = y - NECK.y;
  const gap = hypot(df, dy) || 0.001;
  const l = max(b - a + 0.01, min(a + b - 0.01, gap));
  const along = (a * a + l * l - b * b) / (2 * l);
  const off = sqrt(max(0, a * a - along * along));
  const uf = df / gap;
  const uy = dy / gap;
  // Up for a neck in front of him, over his own back for one behind.
  out.f = NECK.f + uf * along - uy * off;
  out.y = NECK.y + uy * along + uf * off;
  out.ef = NECK.f + uf * l;
  out.ey = NECK.y + uy * l;
  return out;
}
