// One confident ribbon. It swings from side to side and never loses the castle.
import { blend, paint } from '../shape.js';

const { hypot, sin, min, max } = Math;

// Points of its middle, each with half its width.
export function flow(line, north, south) {
  const river = [];
  const z0 = south + 120;
  const z1 = north - 60;
  for (let i = 0; i <= 64; i++) {
    const z = z0 + (z1 - z0) * i / 64;
    let sum = 0;
    let all = 0;
    for (const p of line) {
      const w = 1 / ((p.z - z) ** 2 + 2500);
      sum += p.x * w;
      all += w;
    }
    river.push([sum / all + 46 * sin(z * 0.021 + 1.1) + 12 * sin(z * 0.047), z, 11 + 4 * sin(z * 0.013)]);
  }
  // Metres to the water.
  const shore = (x, z) => river.reduce((d, p) => min(d, hypot(p[0] - x, p[1] - z) - p[2]), Infinity);
  return { river, shore };
}

// A dark bank and lines of current.
export function sewRiver({ river, books, lie, inkAt }) {
  const ribbon = (w0, w1, lift, pick, dash = null) => {
    const end = (j) => {
      const a = river[max(0, j - 1)];
      const b = river[min(river.length - 1, j + 1)];
      const l = hypot(b[0] - a[0], b[1] - a[1]);
      const [x, z, r] = river[j];
      return [w0, w1].map((w) => {
        const q = [x - (b[1] - a[1]) / l * w * r, z + (b[0] - a[0]) / l * w * r];
        return [q[0], lie(...q) + lift, q[1]];
      });
    };
    for (let i = 0; i < river.length - 1; i++) {
      if (dash && !dash(i)) continue;
      const [a, b] = end(i);
      const [d, c] = end(i + 1);
      books.at(river[i][0], river[i][1]).quad(b, a, d, c, paint(pick(inkAt(river[i][0], river[i][1]))));
    }
  };
  ribbon(-1.28, 1.28, 0.9, (q) => q.bank);
  ribbon(-1, 1, 1.3, (q) => q.river);
  for (const [w, o] of [[-0.7, 2], [-0.36, 5], [0.02, 1], [0.36, 7], [0.68, 4]]) {
    ribbon(w, w + 0.07, 1.6, (q) => blend(q.river, q.warm[1], 0.55), (i) => (i + o) % 8 > 2);
  }
}
