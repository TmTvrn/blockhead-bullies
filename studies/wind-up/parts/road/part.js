// The winding road: seven bent planks one behind the other, with golden borders and sides.
import { ROAD, cut } from '../../layout.js';
import { plank } from '../../kit/planks.js';
export const info = { id: 'road', size: [9.6, 0.6, 25], triangles: 34000 };
export function make(kit) {
  const ends = [[0, 0], ...ROAD.seams.map(([l, r]) => [cut(...l, ROAD.left), cut(...r, ROAD.right)]), [260, 260]], bow = [0, 0.035, 0.3, -0.14, -0.2, -0.4, -0.4, 0], parts = [];
  ROAD.planks.forEach((kind, i) => parts.push(...plank(kit, { left: ROAD.left, right: ROAD.right, from: ends[i], to: ends[i + 1], kind, thick: ROAD.thick, bow: [bow[i], bow[i + 1]], drop: [0, 0.004, 0.001, 0.005, 0, 0.003, 0.001][i], start: i * 7.3 })));
  return { parts };
}
