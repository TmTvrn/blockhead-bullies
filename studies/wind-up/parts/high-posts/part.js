// The square posts under the high road, with feet, head blocks, cross beams and bolts.
import { HEIGHT, POSTS } from '../../layout.js';
export const info = { id: 'high-posts', size: [7, 2.4, 9], triangles: 9000 };
export function make({ Board, at }) {
  const parts = [], wood = new Board(), foot = new Board(), iron = new Board(), bolt = new Board();
  for (const { at: [x, y, z], width: w } of POSTS) {
    const y0 = HEIGHT.ground, turn = 0.12 * Math.sin(x * 5 + z), m = at(x, 0, z, 0, turn, 0), h = y - 0.09 - y0;
    // Upright grain: the post is built along x and stood up.
    wood.box(0, 0, 0, h, w, w, { bevel: 0.022, at: m.clone().multiply(at(0, y0 + h / 2, 0, 0, 0, Math.PI / 2)) });
    foot.box(0, y0 + 0.07, 0, w * 1.7, 0.2, w * 1.7, { bevel: 0.035, at: m }); foot.box(0, y - 0.05, 0, w * 1.9, 0.1, w * 1.25, { bevel: 0.022, at: m });
    iron.box(0, y0 + 0.25, 0, w * 1.12, 0.07, w * 1.12, { bevel: 0.012, at: m });
    for (const [px, pz, ry] of [[0, 1, 0], [1, 0, Math.PI / 2], [-1, 0, -Math.PI / 2]]) bolt.turned([[0.026, -0.01], [0.026, 0.008, 0.5], [0.02, 0.016, 1], [0, 0.018]], 16, { at: m.clone().multiply(at(px * w * 0.56, y0 + 0.25, pz * w * 0.56, 0, ry, 0)).multiply(at(0, 0, 0, Math.PI / 2, 0, 0)) });
    // Two short braces up to the head block.
    for (const s of [-1, 1]) wood.box(0, 0, 0, w * 1.05, w * 0.34, w * 0.4, { bevel: 0.014, at: m.clone().multiply(at(s * w * 0.72, y - 0.09 - w * 0.4, 0, 0, 0, s * 0.85)) });
  }
  // A beam ties neighbours together a little below the top.
  for (const [i, k] of [[2, 0], [0, 1], [1, 3], [2, 4]]) {
    const [a, b] = [POSTS[i], POSTS[k]], dx = b.at[0] - a.at[0], dz = b.at[2] - a.at[2], y = Math.min(a.at[1], b.at[1]) - 0.36;
    wood.box(0, 0, 0, Math.hypot(dx, dz), 0.13, 0.1, { bevel: 0.016, at: at((a.at[0] + b.at[0]) / 2, y, (a.at[2] + b.at[2]) / 2, 0, -Math.atan2(dz, dx), 0) });
  }
  parts.push(wood.take('gold', 'posts'), foot.take('trunk', 'feet'), iron.take('black', 'bands'), bolt.take('steel', 'bolts')); return { parts };
}
