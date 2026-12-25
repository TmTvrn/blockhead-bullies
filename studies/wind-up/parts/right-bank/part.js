// The green step between road and river, the far bank, the round island, and the hill around the third gear.
import { GEARS, HEIGHT, ISLAND, ROAD, ray } from '../../layout.js';
import { beside, facing, strip } from '../../kit/banks.js';
import { hillside } from '../../kit/hills.js';
export const info = { id: 'right-bank', size: [16, 4, 26], triangles: 32000 };
const { hypot, max, min } = Math, up = (x, y) => y;
export function make(kit) {
  const { Board, at } = kit, y = HEIGHT.shelf, f = HEIGHT.far, g = HEIGHT.ground, mid = ROAD.left.map((p, i) => p.map((v, k) => (v + ROAD.right[i][k]) / 2)).filter((_, i) => i % 3 === 0);
  // From the water up over a soft shoulder, and on until it is under the road.
  const towards = (k) => beside('shore', 0.09, y).map((p, i, l) => { const q = mid.reduce((b, m) => (hypot(m[0] - p[0], m[2] - p[2]) < hypot(b[0] - p[0], b[2] - p[2]) ? m : b)), t = k * (1 - 0.72 * max(0, min(1, (i / (l.length - 1) - 0.8) * 9))); return [p[0] + (q[0] - p[0]) * t, y, p[2] + (q[2] - p[2]) * t]; });
  const parts = [facing(strip(kit, 'meadow', 'shelf', [[0.012, g], [0, y - 0.1], [0.012, y - 0.05], [0.035, y - 0.016], [0.085, y]].map(([k, h]) => beside('shore', k, h)).concat([towards(0.2), towards(0.5), towards(1)])), up)];
  parts.push(facing(strip(kit, 'meadow', 'far bank', [[0.01, g], [0, f - 0.09], [0.012, f - 0.045], [0.04, f - 0.012], [0.1, f], [0.45, f - 0.02], [0.8, f - 0.12], [1.15, f - 0.34], [1.4, g - 0.01]].map(([k, h]) => beside('far', k, h))), up));
  const b = new Board(), r = ISLAND.radius, [ix, iy, iz] = ISLAND.at, h = iy - g;
  b.turned([[r * 1.03, 0], [r * 1.015, h - 0.13], [r * 1.0, h - 0.06], [r * 0.975, h - 0.025], [r * 0.93, h - 0.008], [r * 0.8, h], [0, h + 0.012]], 80, { at: at(ix, g, iz) }); parts.push(b.take('meadow', 'island'));
  const top = ray(1535, 366, 38), wide = ((262 / 1500) * 38) * 0.35;
  parts.push(...hillside(kit, [{ at: top, wide: wide * 1.12, deep: wide * 0.72 }], [GEARS[2]], { fine: () => [112, 36], ahead: 2.6 }));
  return { parts };
}
