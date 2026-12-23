// The baked pieces of a Hum, near and far: body, arm and the tip of an ear.
import { bake, shelf } from './bake.js';
import { BREEDS } from './breeds.js';
import { outline, painter } from './skin.js';

const { PI, max } = Math;
const keep = shelf();

export const body = (breed, fine) => keep(`body/${breed}/${fine}`, () => {
  const k = BREEDS[breed];
  const { w, h } = k;
  return bake((b) => {
    const { patch } = painter(k, b);
    const rows = fine ? [-1, -0.86, -0.5, -0.1, 0.3, 0.6, 0.82, 0.95, 1] : [-1, -0.5, 0.2, 0.75, 1];
    b.lathe(rows.map((y) => [w * outline(y), h * y, y < -0.45 ? k.frill : k.back]), fine ? 14 : 8);
    if (fine) {
      b.lathe([
        [w * 0.9, -0.36 * h, k.frill], [w * 1.2, -0.62 * h, k.frill, 0.04, 0.05 * h], [w * 1.42, -0.84 * h, k.frill, 0.07, 0.1 * h],
        [w * 1.46, -0.92 * h, k.tip, 0.07, 0.1 * h],
      ].reverse().map((r, i, all) => [r[0], r[1], all[max(0, i - 1)][2], r[3], r[4]]), 24, { waves: 6 });
      for (const [x, y, r] of [[-0.42, 0.38, 0.15], [0.42, 0.38, 0.15], [0, 0.62, 0.17], [0, 0.12, 0.13]]) patch(x, y, r, r * 1.05, k.tip, 1.02, 7, PI);
    } else b.lathe([[w * 1.42, -0.88 * h, k.frill], [w * 0.9, -0.36 * h, k.frill]], 10);
    b.tube([[0, -0.9 * h, 0], [0, -1.22 * h, -0.08 * w], [0.12 * w, -1.5 * h, -0.02 * w], [0.3 * w, -1.46 * h, 0.1 * w]],
      (u) => w * (0.2 - 0.13 * u), (u) => (u > 0.62 ? k.tip : k.frill), { n: fine ? 5 : 3, seg: fine ? 5 : 2, caps: fine });
    patch(0, 0.14, 0.74, 0.58, k.face, 1.034, fine ? 14 : 8, 0, fine ? 2 : 1);
  }, true);
});

export const arm = (breed, fine) => keep(`arm/${breed}/${fine}`, () => {
  const { w, h, back } = BREEDS[breed];
  return bake((b) => b.at(0, 0, 0, { s: [0.27 * w, 0.39 * w, 0.23 * w] }, (q) => {
    q.lathe(fine ? [[0, -1, back], [0.75, -0.66, back], [1, 0, back], [0.75, 0.66, back], [0, 1, back]] : [[0, -1, back], [1, 0, back], [0, 1, back]], fine ? 7 : 4);
  }), h > 0);
});

export const tip = (breed, fine) => keep(`tip/${breed}/${fine}`, () => bake((b) => b.ball(0, 0, 0, BREEDS[breed].w * 0.27, BREEDS[breed].tip, fine ? 1 : 0), true));
