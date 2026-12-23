// What Pip gets to stand on in the Overhang: the way in, the lift, the floor
// under the crown and the ring.
import { ink, primer as P, valley } from '../../core/palette.js';
import { both, HEAD, mirrored } from './overhang.js';

const { abs, max, min, round, PI, sin, cos } = Math;

// Light boards on a red back. The origin is the root of the tongue, on top.
export function tongue(f, { w, from, to }) {
  const l = from - to;
  const n = round(l / 2.6);
  const edge = w / 2 - 0.36;
  f.box(P.red, 0, -4, l / 2, w, 7.9, l, P.timber);
  for (let i = 0; i < n; i++) f.box(i % 2 ? P.timber : 0xdca96b, 0, -0.06, (l * (i + 0.5)) / n, w - 1.5, 0.12, l / n - 0.05);
  for (const k of both) {
    f.hazard([k * edge, -0.11, 0], [k * edge, -0.11, l], 0.72, 0.22, { pitch: 1.1 });
    for (let i = 0; i < 7; i++) f.box(P.redDeep, k * (w / 2 + 0.05), -3.4, (l * (i + 0.5)) / 7, 0.3, 5, l / 7 - 0.5);
    f.drum(ink, k * 3.2, -2.6, l + 0.2, 0.4, 0.4, 0.4, 6, ink, 'z');
  }
  f.hazard([-w / 2, -0.11, l - 0.3], [w / 2, -0.11, l - 0.3], 0.62, 0.23, { pitch: 1.1 });
  f.box(P.redDeep, 0, -4.4, l + 0.05, w - 1.2, 5.4, 0.3);
}

export function crownFloor(f, { w, d }) {
  const n = 8;
  const { slot, deep } = HEAD;
  const back = d / 2 - deep;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const x0 = -w / 2 + (w * i) / n;
    const x1 = x0 + w / n;
    const z0 = -d / 2 + (d * j) / n;
    const z1 = z0 + d / n;
    const col = (i + j) % 2 ? P.plate : 0xb0bbc8;
    const lay = (a, b, c, e) => {
      if (b - a > 0.01 && e - c > 0.01) f.quad(col, [a, 0, e], [b, 0, e], [b, 0, c], [a, 0, c]);
    };
    // Everything but the slot that the lift comes up through.
    lay(x0, x1, z0, min(z1, back));
    lay(x0, min(x1, -slot), max(z0, back), z1);
    lay(max(x0, slot), x1, max(z0, back), z1);
  }
  for (const k of both) f.hazard([k * slot, 0.03, d / 2 - 0.45], [(k * w) / 2, 0.03, d / 2 - 0.45], 0.9, 0.12, { pitch: 1.3 });
}

export function royalBox(f, { w, d }) {
  f.box(P.red, 0, -0.6, 0, w, 1.2, d, P.plate);
  f.hazard([-w / 2, -0.12, d / 2 - 0.15], [w / 2, -0.12, d / 2 - 0.15], 0.4, 0.26, { pitch: 0.6 });
  for (const k of both) {
    f.box(P.amber, k * (w / 2 - 0.1), 0.5, 0, 0.36, 1, d, 0xffcf33);
    f.drum(P.amber, k * (w / 2 - 0.1), 1.6, d / 2 - 0.2, 0.34, 0.05, 0.9, 4, P.amber, 'y', 0.5);
    f.beam(P.iron, [k * 2, -1.1, d / 2 - 0.4], [k * 2, -3, -d / 2], 0.4);
  }
  // A curtain made of blocks, because cloth is for the valley.
  for (let i = 0; i < 7; i++) f.box(i % 2 ? P.redDeep : P.red, -w / 2 + (w * (i + 0.5)) / 7, 1.1, -d / 2 + 0.2, w / 7 - 0.06, 2.4 - 0.12 * abs(i - 3), 0.4);
}

// The nose. Pip stands on it all the way up, with an eye on either side.
export function nose(f) {
  const u = 2.2;
  const v = 2.1;
  f.box(P.plate, 0, -0.1, 0, u * 2 - 0.9, 0.2, v * 2 - 0.9);
  for (const k of both) {
    f.hazard([-u, -0.11, k * (v - 0.22)], [u, -0.11, k * (v - 0.22)], 0.44, 0.22, { pitch: 0.6 });
    f.hazard([k * (u - 0.22), -0.11, 0.44 - v], [k * (u - 0.22), -0.11, v - 0.44], 0.44, 0.22, { pitch: 0.6 });
    f.box(ink, k, -2.5, v + 0.42, 0.8, 0.6, 0.3);
  }
  f.box(P.red, 0, -1.7, 0.3, u * 2 - 0.5, 3, v * 2 - 0.2);
  f.box(P.redDeep, 0, -3.3, 0.6, u * 2 - 1.3, 0.5, v * 2 - 1.2);
}

// It stands on stolen land. He painted his own portrait on it himself.
export function portrait(f, r) {
  const [light, dark] = valley.stone;
  const flat = (c, a, y) => f.push(0, y, 0, 0, -PI / 2).paper(c, Array.from({ length: 32 }, (_, i) => [a * sin((i * PI) / 16), a * cos((i * PI) / 16)]), 0).pop();
  flat(dark, r * 0.8, 0.012);
  flat(light, r * 0.76, 0.02);
  flat(dark, r * 0.56, 0.028);
  for (const k of both) f.push(k * 2.2, 0.04, -1.4, 0, -PI / 2).paper(light, mirrored(k, [[-1.4, -0.8], [1.6, 0.9], [1.4, -0.7], [0, -1.1]]), 0).pop();
  f.push(0, 0.04, 2, 0, -PI / 2).paper(light, [[-4, 0.6], [-2.6, -0.4], [-1.2, 0.5], [0, -0.4], [1.2, 0.5], [2.6, -0.4], [4, 0.6], [3.2, -1.7], [-3.2, -1.7]], 0).pop();
}
