// The raised second piece of the road, the step, and the wide landing on Walker's hill.
import { HIGH } from '../../layout.js';
import { plank } from '../../kit/planks.js';
export const info = { id: 'high-road', size: [13, 3.8, 16], triangles: 24000 };
export function make(kit) {
  const parts = [], two = (pairs, o) => plank(kit, { left: pairs.map((p) => p[0]), right: pairs.map((p) => p[1]), from: [0, 0], to: [pairs.length - 1, pairs.length - 1], border: 0.11, ...o });
  [['plank', 0, 18, 0], ['rose', 18, 40, 0.003]].forEach(([kind, a, b, drop], i) => parts.push(...plank(kit, { left: HIGH.left, right: HIGH.right, from: [a, a], to: [b, b], kind, thick: 0.4, border: 0.11, drop, start: 60 + i * 5 })));
  parts.push(...two(HIGH.step, { kind: 'plank', thick: 0.35, start: 80 }), ...two(HIGH.landing, { kind: 'plank', thick: 0.28, start: 90 }));
  return { parts };
}
