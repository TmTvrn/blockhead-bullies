// The hills left of the road with the niches of two gears, and the round wall of raw wood in the hollow behind the spring.
import { GEARS, HEIGHT, HILLS } from '../../layout.js';
import { hillside } from '../../kit/hills.js';
export const info = { id: 'left-hills', size: [24, 6.5, 24], triangles: 32000 };
export function make(kit) {
  const parts = hillside(kit, HILLS.left, [GEARS[0], GEARS[1]], { fine: (k) => [[112, 34], [80, 24], [96, 30]][k], ahead: 3 }), { Board, at } = kit, b = new Board(), { at: [x, y, z], wide, deep } = HILLS.recess, h = y - HEIGHT.ground;
  // A turned bowl: a thick rounded rim, a wall going down inside, and a floor the spring's seat stands on.
  b.turned([[0.94, 0], [0.985, h * 0.3], [1, h * 0.62, 0.2], [0.997, h * 0.66], [0.985, h * 0.68], [0.997, h * 0.7], [0.995, h * 0.9, 0.3], [0.975, h * 0.97, 1], [0.94, h, 0.6], [0.91, h * 0.98, 0.8], [0.895, h * 0.93], [0.88, h * 0.62], [0.86, h * 0.58], [0, h * 0.58]], 72, { at: at(x, HEIGHT.ground, z).multiply(new kit.T.Matrix4().makeScale(wide * 0.78, 1.12, deep * 0.9)) }); parts.push(b.take('trunk', 'recess'));
  return { parts };
}
