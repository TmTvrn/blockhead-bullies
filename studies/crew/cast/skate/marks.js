import { rub as wear } from '../../kit/rub.js';
// He brakes with his chin, his belly and his toes. How bare each edge is worn, by where it is on the part: over 1 broad
// bare metal, .9 a chipped line, .8 nearly whole.
const RUB = {
  head: (x, y, z) => (z > 0.9 ? (y < 0 ? 1.14 : 1.02) : 0.86),
  body: (x, y, z) => (y < -0.5 ? 1.04 : z < -1.6 ? 0.98 : 0.84),
  'key plate': 0.86,
  shoe: (x, y, z) => (z > 0.5 ? 1.08 : 0.88),
  shin: (x, y, z) => (z > 0.2 ? 0.92 : 0.8),
  guard: 0.94,
  thigh: 0.82,
  arm: 0.84,
  core: 0.8,
  'face plate': 0.9,
};
export const rub = (parts) => wear(parts, RUB);
