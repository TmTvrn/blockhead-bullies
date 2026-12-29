// Lost toys: what sponges look like when nobody has come for them for years.
import { PIT as C } from './places.js';

const { sin, cos, PI, max, abs, hypot } = Math;
const id = 'pit';

export function lostToys(ctx) {
  giantRibs(ctx);
  flatToys(ctx);
}

// The ribs of a giant one stand in the moat, his spine lies on the rim.
function giantRibs(ctx) {
  const K = ctx.shape;
  const b = new K.Board();
  const rib = (a, h, lean) => {
    const r0 = C.floor + 1.1;
    const x0 = C.x + sin(a) * r0;
    const z0 = C.z + cos(a) * r0;
    const tx = cos(a);
    const tz = -sin(a);
    const pts = [];
    for (let i = 0; i <= 8; i++) {
      const u = i / 8;
      const k = sin(u * PI * 0.62);
      const q = -h * 0.42 * u * u;
      pts.push([
        x0 + sin(a) * (0.9 * k - 0.3 + q * 0.55) + tx * lean * u,
        C.y - 2 + h * sin(u * PI * 0.55),
        z0 + cos(a) * (0.9 * k - 0.3 + q * 0.55) + tz * lean * u,
      ]);
    }
    return pts;
  };
  const knob = (p, r) =>
    b.turned(
      Array.from({ length: 9 }, (_, i) => [r * sin((i / 8) * PI), -r * cos((i / 8) * PI)]),
      14,
      { at: K.at(...p) },
    );
  [
    [-2.45, 5.2],
    [-2.2, 6.2],
    [-1.95, 6.8],
    [-1.7, 6.4],
    [-1.45, 5.2],
  ].forEach(([a, h], i) => {
    const q = rib(a, h, 0.5 - i * 0.2);
    b.hose(q, 0.3, 14, {});
    knob(q.at(-1), 0.42);
    const e = q.at(-1);
    knob([e[0] + 0.3, e[1] - 0.2, e[2] + 0.25], 0.36);
    knob(q[4], 0.33);
  });
  ctx.still(id, [b.take('cream')]);
}

// A star, a bear's head and a boat, half squeezed flat. The duck is in duck.js: she still squeaks.
function flatToys(ctx) {
  const { brick: bar, melt } = ctx.shape;
  const K = ctx.shape;
  const soft = (f, lo, hi, m, cell = 0.09) =>
    ctx
      .moving(id, [
        K.soft(
          'foam',
          'toy',
          (x, y, z) =>
            f(x, y, z) + 0.07 * (K.noise(x * 2.7, y * 2.7, z * 2.7) - 0.5) + 0.04 * K.noise(x * 6, y * 6, z * 6),
          [lo, hi],
          cell,
        ),
      ])
      .applyMatrix4(m);
  soft(
    (x, y, z) => {
      const a = Math.atan2(x, z);
      const r = hypot(x, z);
      const s = 1.05 + 0.42 * cos(a * 5);
      return max(r - s, abs(y - 0.42) - 0.36) * 0.75;
    },
    [-1.6, -0.05, -1.6],
    [1.6, 0.95, 1.6],
    K.at(56.3, C.y - 0.05, -98.1, 0, 0.3, 0.05),
  );
  soft(
    (x, y, z) => {
      let d = hypot(x, (y - 1) * 1.06, z * 1.1) - 1.05;
      for (const s of [-1, 1]) d = melt(d, hypot(x - s * 0.85, y - 1.85, (z + 0.1) * 1.6) - 0.42, 0.18);
      d = melt(d, hypot(x * 0.9, y - 0.75, z - 0.95) - 0.42, 0.2);
      for (const s of [-1, 1]) d = max(d, -(hypot(x - s * 0.36, y - 1.25, z - 0.98) - 0.14));
      return max(d, -y) * 0.85;
    },
    [-1.4, -0.05, -1.3],
    [1.4, 2.5, 1.5],
    K.at(55.6, C.y - 0.1, -105.4, -0.1, -0.7, -0.25),
  );
  soft(
    (x, y, z) =>
      max(bar(x, y, z, 0, 0.5, 0, 1.3, 0.9, 2.6, 0.35), -bar(x, y, z, 0, 0.95, 0, 0.75, 0.7, 1.9, 0.2)) * 0.9,
    [-0.8, -0.05, -1.4],
    [0.8, 1.05, 1.4],
    K.at(57.3, C.y - 0.75, -93.1 - 6.4, 0.1, 0.5, 0.35),
  );
  for (const [x, z, a, s] of [
    [39.8, -96.8, 1.9, 0.7],
    [52.8, -89.3, 2.6, 0.8],
  ])
    ctx.set(id, 'foam-chunks', { at: [x, C.y, z], yaw: a, size: s });
}
