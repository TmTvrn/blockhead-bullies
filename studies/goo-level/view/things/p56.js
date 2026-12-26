// Pictures of the things of parts 5, 6 and the way home. Owner: helper 4. export const <view name> = (ctx, thing) => ({ tick?(dt, t) }).
// skins: { <skin>: (shape, solid, ctx) => parts around the solid's middle, y 0 = its top }. Tools: p56-kit.js.
import * as T from 'three';
import { melted, lathe, tube, box, bolts, drips, many, spray, brass, face, rnd, smooth } from './p56-kit.js';
import { handwheel } from './p34.js';
const { sin, cos, PI, max, min, abs, hypot, floor, exp, atan2 } = Math,
  V = (x, y, z) => new T.Vector3(x, y, z);
const poly = (s) => s.poly.map(([x, z]) => [x, -z]),
  plate = (K, s, kind, z0, z1, bevel, inset = 0) => {
    const b = new K.Board(),
      p = inset
        ? poly(s).map(([x, y]) => {
            const l = hypot(x, y);
            return [x * (1 - inset / l), y * (1 - inset / l)];
          })
        : poly(s);
    b.plate(p, z0, z1, { bevel, at: K.at(0, 0, 0, -PI / 2, 0, 0) });
    return b.take(kind);
  };
const turnAll = (parts, m) => {
  for (const p of parts) p.geometry.applyMatrix4(m);
  return parts;
};
const ringBolts = (K, r, y, n, size = 0.09, from = 0) =>
  bolts(
    K,
    Array.from({ length: n }, (_, i) => {
      const a = from + (i / n) * 2 * PI;
      return K.at(r * sin(a), y, r * cos(a));
    }),
    size,
  );
// A round deck with everything a round deck has: floor, thick violet collar, bolts, a softened lip that drips.
const drum = (K, r, depth, { lip = 0.35, n = 48, bolt = 10, seed = 1, foot = true, slab = 'floor' } = {}) => [
  lathe(
    K,
    slab,
    [
      [0, -0.2],
      [r - 0.12, -0.2],
      [r - 0.12, -0.02],
      [r - 0.16, 0, 0.6],
      [0, 0],
    ],
    n,
  ),
  lathe(
    K,
    'violet',
    [
      [0, -depth],
      [r * 0.82, -depth, 0.4],
      [r * 0.9, -depth + 0.12, 0.8],
      [r * 0.9, -min(depth * 0.7, 0.75)],
      [r - 0.02, -min(depth * 0.6, 0.6), 1],
      [r, -min(depth * 0.55, 0.5), 1],
      [r, -0.09, 1],
      [r - 0.05, -0.035, 1],
      [r - 0.12, -0.03],
      [r - 0.12, -0.15],
    ],
    n,
  ),
  ...(bolt ? ringBolts(K, r - 0.34, 0, bolt, 0.085, 0.2) : []),
  ...(lip
    ? [
        melted(
          K,
          'lilac',
          (u) => {
            const a = u * 2 * PI;
            return [(r - 0.06) * sin(a), 0.004, (r - 0.06) * cos(a), sin(a), cos(a)];
          },
          2 * PI * r,
          { closed: true, seed, sag: lip, size: 0.8 },
        ),
      ]
    : []),
  ...(foot ? [] : []),
];
// A thick tongue of goo over a round edge: from a puddle on the rim, over the ring, down the side, a fat drop at its end.
const tongue = (K, a0, r, w, l) => {
  const all = 0.75 + l,
    ph = a0 * 7,
    pt = (s) =>
      s < 0.75
        ? [r - 0.55 + s * 0.98, 0.14 + 0.07 * sin((s / 0.75) * PI)]
        : [r + 0.19 + 0.03 * sin(s * 3 + ph), 0.12 - (s - 0.75)];
  return face(
    K.skin(
      'slime',
      'tongue',
      (u, v) => {
        const s = v * all,
          [q, y] = pt(s),
          t = smooth((s - 0.55) / 0.35),
          g = u * 2 * PI,
          end =
            v > 0.95
              ? Math.sqrt(max(0, 1 - ((v - 0.95) / 0.05) ** 2))
              : v < 0.06
                ? Math.sqrt(max(0, 1 - ((0.06 - v) / 0.06) ** 2))
                : 1,
          bulb = 0.62 * exp(-(((v - 0.9) / 0.075) ** 2)),
          wide = w * (1.15 - 0.72 * smooth(v * 1.5) + bulb + 0.05 * sin(s * 5 + ph)) * end,
          fat = (0.12 + 0.05 * w + bulb * 0.3 * w * 1.6) * end,
          c = cos(g) * wide,
          n = sin(g) * fat,
          ra = q + n * t,
          h = y + n * (1 - t),
          a = a0 + c / r;
        return [ra * sin(a), h, ra * cos(a)];
      },
      18,
      34,
      true,
    ),
    17 * 19 + 5,
    [sin(a0), 0.6, cos(a0)],
  );
};
export * from './p6.js';
export * from './goal.js';
// The orange line that says: land here.
const rimOf = (K, r) =>
  lathe(
    K,
    'amber',
    [
      [r - 0.14, -0.01],
      [r - 0.16, 0.035, 1],
      [r - 0.42, 0.035, 1],
      [r - 0.44, -0.01],
    ],
    40,
  );
export const skins = {
  tank: () => null,
  chute: () => null,
  hidden: () => null,
  // A ledge: plate, thick frame, softened front lip, two arms and a lamp under it. Local +z looks away from what it hangs on (arm: which side the arms are, 0 none).
  ledge(K, s) {
    const { w, d } = s,
      arm = s.arm ?? -1,
      m = K.at(0, 0, 0, 0, s.yaw ?? 0, 0),
      out = [],
      b = new K.Board(),
      c = 0.45,
      line = (k) =>
        [
          [-w / 2 + c - k, -d / 2 + k],
          [w / 2 - c + k, -d / 2 + k],
          [w / 2 - k, -d / 2 + c - k],
          [w / 2 - k, d / 2 - c + k],
          [w / 2 - c + k, d / 2 - k],
          [-w / 2 + c - k, d / 2 - k],
          [-w / 2 + k, d / 2 - c + k],
          [-w / 2 + k, -d / 2 + c - k],
        ].map(([x, z]) => [x, z]),
      up = K.at(0, 0, 0, -PI / 2, 0, 0),
      dep = s.depth;
    b.plate(line(0.1), -0.2, 0, { bevel: 0.03, at: up });
    out.push(b.take('floor'));
    b.plate(line(0), -dep * 0.7, -0.05, { bevel: 0.07, at: up });
    b.plate(line(0.32), -dep, -dep * 0.62, { bevel: 0.06, at: up });
    for (const x of [-w * 0.3, w * 0.3])
      if (arm) {
        b.hose(
          [
            [x, -dep - 0.04, arm * d * -0.12],
            [x, -dep - 0.5, arm * d * 0.2],
            [x, -dep - 1.35, arm * d * 0.47],
          ],
          0.13,
          14,
          {},
        );
        b.turned(
          [
            [0, 0],
            [0.32, 0],
            [0.32, 0.1, 1],
            [0.24, 0.16, 0.6],
            [0, 0.16],
          ],
          20,
          { at: K.at(x, -dep - 1.35, arm * d * 0.5, (arm * -PI) / 2, 0, 0) },
        );
      }
    out.push(b.take('violet'));
    b.box(0, -dep * 0.42, (d / 2) * (arm > 0 ? -1 : 1) * 1.005, min(1.2, w * 0.3), 0.14, 0.07, { bevel: 0.03 });
    out.push(b.take('amber'));
    out.push(
      ...bolts(
        K,
        [-1, 1].flatMap((i) => [-1, 1].map((j) => K.at(i * (w / 2 - 0.5), 0, j * (d / 2 - 0.42)))),
        0.085,
      ),
    );
    return turnAll(out, m);
  },
  // The window cleaner's basket: a round floor in a thick collar; its arm and rails are the thing 'gondola'.
  gondola(K, s) {
    return [...drum(K, s.r, 0.6, { lip: 0, n: 40, bolt: 0 }), rimOf(K, s.r)];
  },
  // Hangs on one bolt and gives way: a bare steel plate in a thin frame.
  loose(K, s) {
    const { w, d } = s,
      b = new K.Board(),
      m = K.at(0, 0, 0, 0, s.yaw ?? 0, 0),
      out = [];
    for (let i = 0; i < 6; i++)
      b.box(-w / 2 + 0.36 + (i * (w - 0.72)) / 5, -0.05, 0, 0.3, 0.1, d - 0.5, { bevel: 0.025 });
    out.push(b.take('steel'));
    for (const z of [-1, 1]) b.box(0, -0.07, z * (d / 2 - 0.12), w, 0.2, 0.24, { bevel: 0.05 });
    for (const x of [-1, 1]) b.box(x * (w / 2 - 0.1), -0.07, 0, 0.2, 0.2, d - 0.3, { bevel: 0.05 });
    out.push(b.take('cream'));
    b.box(0, -0.24, 0, w * 0.7, 0.18, 0.5, { bevel: 0.04 });
    b.hose(
      [
        [0, -0.3, -0.2],
        [0, -0.55, -d * 0.35],
        [0, -0.7, -d / 2 - 0.1],
      ],
      0.1,
      12,
      {},
    );
    out.push(b.take('violet'), ...bolts(K, [K.at(0, 0.02, -d / 2 + 0.14)], 0.14));
    return turnAll(out, m);
  },
  // A stone one is meant to land on: a round deck with a thin orange line round it.
  stand(K, s) {
    const r = s.r,
      D = s.depth;
    return [
      ...drum(K, r, 1.2, { lip: 0.3, n: 44, bolt: 0, seed: s.x }),
      rimOf(K, r),
      ...(D > 3
        ? [
            lathe(
              K,
              'violet',
              [
                [0, -D],
                [r * 0.62, -D],
                [r * 0.62, -1.1],
                [0, -1.1],
              ],
              32,
            ),
          ]
        : []),
    ];
  },
  // The acid gutter: a dark trough on brackets, wide enough to run in when it is dry.
  gutter(K, s) {
    const { w, d } = s,
      b = new K.Board(),
      out = [];
    b.box(0, -0.1, 0, w, 0.2, d - 0.3, { bevel: 0.03 });
    out.push(b.take('floor'));
    for (const z of [-1, 1]) b.box(0, 0.28, z * (d / 2 - 0.08), w + 0.3, 1.5, 0.26, { bevel: 0.08 });
    for (const x of [-1, 1]) b.box(x * (w / 2 + 0.05), 0.02, 0, 0.26, 1.0, d - 0.2, { bevel: 0.08 });
    for (let i = 0; i < 5; i++) {
      const x = -w / 2 + 0.6 + (i * (w - 1.2)) / 4;
      b.box(x, -0.55, 0, 0.4, 0.5, d + 0.35, { bevel: 0.08 });
      b.box(x, 0.3, d / 2 + 0.06, 0.3, 1.3, 0.22, { bevel: 0.07 });
      b.hose(
        [
          [x, -0.7, 0],
          [x, -1.6, -0.6],
          [x, -2.4, -3.4],
        ],
        0.17,
        10,
        { steps: 12 },
      );
    }
    out.push(b.take('violet'));
    return out;
  },
  // Floats: a cream disc in a fat rubber ring, with an orange lamp all round it.
  cork(K, s) {
    const r = s.reach;
    return [
      lathe(
        K,
        'cream',
        [
          [0, -0.5],
          [r * 0.8, -0.5],
          [r * 0.86, -0.12],
          [r * 0.82, -0.03, 0.8],
          [r * 0.78, -0.012, 0.6],
          [0, 0],
        ],
        44,
      ),
      lathe(
        K,
        'black',
        Array.from({ length: 17 }, (_, i) => {
          const a = -PI / 2 + (i / 16) * PI;
          return [r * 0.83 + 0.24 * cos(a), -0.27 + 0.25 * sin(a)];
        }).concat([[r * 0.7, -0.05]]),
        44,
      ),
      lathe(
        K,
        'violet',
        [
          [0, -s.depth - 0.25],
          [r * 0.3, -s.depth - 0.25, 0.6],
          [r * 0.62, -s.depth + 0.1, 0.8],
          [r * 0.7, -0.45],
          [0, -0.45],
        ],
        32,
      ),
      rimOf(K, r * 0.8),
      lathe(
        K,
        'violet',
        [
          [r * 0.32, -0.01],
          [r * 0.3, 0.012, 1],
          [0, 0.012],
        ],
        32,
      ),
    ];
  },
  pad(K, s) {
    const r = s.reach;
    return [
      ...drum(K, r, 0.42, { lip: 0.24, seed: s.id.length * 7, n: 40, bolt: 0 }),
      rimOf(K, r),
      lathe(
        K,
        'violet',
        [
          [0, -0.8],
          [0.3, -0.8, 1],
          [0.3, -0.4],
          [0, -0.4],
        ],
        24,
      ),
    ];
  },
  scoop(K, s) {
    const { w, d } = s,
      b = new K.Board(),
      out = [plate(K, s, 'floor', -0.16, 0, 0.03, 0.08)];
    b.plate(poly(s), -0.4, -0.04, { bevel: 0.06, at: K.at(0, 0, 0, -PI / 2, 0, 0) });
    for (const x of [-1, 1]) b.box(x * (w / 2 - 0.06), 0.02, 0, 0.14, 0.2, d * 0.86, { bevel: 0.05 });
    out.push(b.take('violet'));
    b.turned(
      [
        [0, -d / 2 - 0.25],
        [0.12, -d / 2 - 0.25, 1],
        [0.12, d / 2 + 0.25, 1],
        [0, d / 2 + 0.25],
      ],
      16,
      { at: K.at(0, -0.3, 0, PI / 2, 0, 0) },
    );
    out.push(
      b.take('steel'),
      drips(K, [
        [-w * 0.3, -0.38, d * 0.48, 0.7, 0.07],
        [w * 0.1, -0.38, d * 0.49, 0.45, 0.055],
        [w * 0.34, -0.38, d * 0.48, 0.95, 0.08],
      ]),
    );
    return out;
  },
  // The tower: a broad drum on a storey that is open to the east (the grotto).
  tower(K, s) {
    const r = s.r,
      D = s.depth,
      out = drum(K, r, 1.5, { lip: 0.6, n: 72, bolt: 16, seed: 5 }),
      b = new K.Board();
    b.turned(
      [
        [0, -D],
        [r * 0.93, -D, 0.5],
        [r * 1.0, -D + 0.12, 1],
        [r * 1.0, -D + 0.7, 1],
        [r * 0.93, -D + 0.85, 0.6],
        [r * 0.86, -D + 1],
        [r * 0.86, -1.4],
        [0, -1.4],
      ],
      72,
      {},
    );
    out.push(b.take('violet'));
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 2 * PI + 0.13;
      b.box(r * 0.88 * sin(a), -D / 2 - 0.2, r * 0.88 * cos(a), 0.42, D - 2.4, 0.3, {
        bevel: 0.08,
        at: null ?? undefined,
      });
    }
    out.push(b.take('lilac'));
    out.push(
      ...bolts(
        K,
        Array.from({ length: 24 }, (_, i) => {
          const a = (i / 24) * 2 * PI;
          return K.at(r * sin(a), -D + 0.41, r * cos(a), 0, a, 0).multiply(K.at(0, 0, 0, PI / 2, 0, 0));
        }),
        0.1,
      ),
      lathe(
        K,
        'steel',
        [
          [r * 0.3, 0.002],
          [r * 0.32, 0.018, 1],
          [r * 0.36, 0.018, 1],
          [r * 0.38, 0.002],
        ],
        64,
      ),
      lathe(
        K,
        'steel',
        [
          [r * 0.72, 0.002],
          [r * 0.73, 0.014, 1],
          [r * 0.745, 0.014, 1],
          [r * 0.755, 0.002],
        ],
        72,
      ),
    );
    return out;
  },
  grottofloor(K, s) {
    return [
      ...drum(K, s.r, 1.2, { lip: 0.5, n: 64, bolt: 0, seed: 12 }),
      lathe(
        K,
        'violet',
        [
          [0, -s.depth - 4],
          [s.r * 0.8, -s.depth - 4],
          [s.r * 0.8, -1.1],
          [0, -1.1],
        ],
        48,
      ),
    ];
  },
  // The dam: thick clear plastic between steel-bolted posts; the slime behind it is seen through it. Its crown is a walkway.
  dam(K, s) {
    const { w, d, depth: D } = s,
      b = new K.Board(),
      out = [],
      n = max(2, Math.round(d / 4)),
      up = K.at(0, 0, 0, -PI / 2, 0, 0);
    b.box(0, -0.1, 0, w - 0.3, 0.2, d, { bevel: 0.02 });
    out.push(b.take('floor'));
    for (const x of [-1, 1]) b.box(x * (w / 2 - 0.12), -0.32, 0, 0.36, 0.62, d, { bevel: 0.09 });
    b.box(0, -0.45, 0, w - 0.5, 0.3, d, { bevel: 0.02 });
    for (let i = 0; i <= n; i++) {
      const z = -d / 2 + (i / n) * d;
      for (const x of [-0.95, 0.75]) b.box(x, -D / 2, z, 0.34, D, 0.46, { bevel: 0.08 });
    }
    for (const y of [-D + 0.4, -D * 0.55]) for (const x of [-0.95, 0.75]) b.box(x, y, 0, 0.3, 0.5, d, { bevel: 0.08 });
    out.push(b.take('violet'));
    b.box(0.72, -D / 2 - 0.3, 0, 0.04, D - 0.6, d, { bevel: 0 });
    out.push(b.take('clear'));
    const list = [];
    for (let i = 0; i <= n; i++)
      for (const y of [-0.32]) list.push(K.at(w / 2 + 0.05, y, -d / 2 + (i / n) * d * 0.98 + 0.2, 0, 0, -PI / 2));
    out.push(...bolts(K, list, 0.12));
    for (const q of [-1, 1])
      out.push(
        melted(K, 'lilac', (u) => [q * (w / 2 - 0.04), 0.004, (u - 0.5) * d, q, 0], d, {
          seed: s.z + q,
          sag: 0.55,
          size: 1,
        }),
      );
    void up;
    return out;
  },
  // The little sister of the big tank: only her lid is stood on.
  sister(K, s) {
    const r = s.r,
      g = lathe(
        K,
        'clear',
        [
          [r - 0.45, -9.4],
          [r - 0.3, -9.4, 0.5],
          [r - 0.3, -1],
          [r - 0.45, -1],
          [r - 0.45, -9.4],
        ],
        48,
      ),
      b = new K.Board();
    b.turned(
      [
        [0, -30],
        [r * 0.7, -30],
        [r * 0.7, -11.6],
        [r + 0.2, -11.4, 1],
        [r + 0.2, -10.6, 1],
        [r - 0.05, -10.4],
        [r - 0.05, -9.3, 1],
        [0, -9.3],
      ],
      48,
      {},
    );
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 2 * PI;
      b.turned(
        [
          [0, -9.6],
          [0.13, -9.6],
          [0.13, -0.8],
          [0, -0.8],
        ],
        12,
        { at: K.at((r - 0.18) * sin(a), 0, (r - 0.18) * cos(a)) },
      );
    }
    return [
      ...drum(K, r, 1.2, { lip: 0, n: 56, bolt: 10 }),
      g,
      b.take('violet'),
      K.soft(
        'slime',
        'inside',
        (x, y, z) => max(hypot(x, z) - r + 0.55, y + 4.4 - 0.5 * K.noise(x, 1, z)),
        [
          [-r, -9.4, -r],
          [r, -3.6, r],
        ],
        0.24,
      ),
    ];
  },
  // The lid of the big tank: a bolted collar, a clean rolled ring, two brass hoops in the floor, and thick goo over the edge only where the three sponges squirt.
  lid(K, s) {
    const r = s.reach,
      b = new K.Board(),
      out = [
        lathe(
          K,
          'floor',
          [
            [0, -0.2],
            [r - 0.2, -0.2],
            [r - 0.2, -0.015, 0.6],
            [r - 0.25, 0],
            [0, 0],
          ],
          96,
        ),
      ];
    b.turned(
      [
        [r * 0.6, -1.4],
        [r - 0.18, -1.4, 0.6],
        [r - 0.18, -0.95],
        [r + 0.05, -0.82, 1],
        [r + 0.12, -0.7, 1],
        [r + 0.12, -0.14, 1],
        [r + 0.05, -0.05, 1],
        [r - 0.2, -0.04],
        [r - 0.2, -0.3],
      ],
      96,
      {},
    );
    out.push(b.take('violet'));
    for (const q of [2.55, 9.05])
      out.push(
        lathe(
          K,
          'brass',
          [
            [q - 0.09, -0.01],
            [q - 0.06, 0.016, 1],
            [q + 0.06, 0.016, 1],
            [q + 0.09, -0.01],
          ],
          96,
        ),
      );
    out.push(
      ...ringBolts(K, 9.75, 0, 24, 0.12),
      ...bolts(
        K,
        Array.from({ length: 32 }, (_, i) => {
          const a = (i / 32) * 2 * PI;
          return K.at((r + 0.12) * sin(a), -0.42, (r + 0.12) * cos(a), 0, a, 0).multiply(K.at(0, 0, 0, PI / 2, 0, 0));
        }),
        0.13,
      ),
    );
    out.push(
      lathe(
        K,
        'lilac',
        [
          [r - 0.42, -0.02],
          [r - 0.36, 0.09, 0.4],
          [r - 0.2, 0.16, 0.7],
          [r + 0.02, 0.15, 0.9],
          [r + 0.17, 0.04, 0.9],
          [r + 0.2, -0.1, 0.5],
          [r + 0.12, -0.2],
        ],
        96,
      ),
    );
    for (const [deg, w, l] of [
      [-57, 0.42, 1.5],
      [-47, 0.62, 2.7],
      [1, 0.4, 1.3],
      [11, 0.66, 2.3],
      [117, 0.6, 2.5],
      [128, 0.4, 1.2],
    ])
      out.push(tongue(K, (deg * PI) / 180, r, w, l));
    return out;
  },
};
// ---- part 5
// The lamp over the room that says when it draws breath: a big round eyelid of a lamp, green slime light when it comes, plain when it goes.
export const breath = (ctx, t) => {
  const { L, shape: K } = ctx,
    id = t.partId,
    b = new K.Board(),
    S = spray(ctx);
  b.turned(
    [
      [0, 0.9],
      [1.5, 0.9, 0.6],
      [1.7, 0.7, 1],
      [1.7, 0.1, 1],
      [1.45, 0, 0.6],
      [1.35, 0.1],
      [1.2, 0.5],
      [0, 0.55],
    ],
    48,
    {},
  );
  b.turned(
    [
      [0, 0.8],
      [0.5, 0.8],
      [0.4, 1.5, 0.7],
      [0.18, 1.7],
      [0.18, 14],
      [0, 14],
    ],
    24,
    {},
  );
  ctx.still(id, [b.take('violet')], K.at(t.at.x, 73, t.at.z));
  const bulb = ctx.moving(id, [
    lathe(
      K,
      'amber',
      [
        [0, -0.3],
        [0.5, -0.24],
        [0.9, -0.05],
        [1.15, 0.25],
        [1.2, 0.5],
        [0, 0.5],
      ],
      40,
    ),
  ]);
  bulb.position.set(t.at.x, 73, t.at.z);
  const l = ctx.light(id, '#ffb14a', 0, [t.at.x, 71.5, t.at.z], 34);
  let bub = 0;
  return {
    tick(dt, time) {
      const p = L.breath.p;
      bulb.scale.set(1, 0.4 + 1.6 * p, 1);
      l.power = 40 * p * (0.7 + 0.3 * sin(time * 16));
      if (p > 0 && L.breath.up && (bub -= dt) < 0) {
        bub = 0.09;
        const a = Math.random() * 2 * PI,
          r = 4 + Math.random() * 15;
        const x = t.at.x + abs(r * sin(a)) + 1,
          z = t.at.z + r * cos(a);
        if (t.east.inside(x, z)) S(x, t.east.y, z, 5, { vy: 3.4, spread: 1.1, size: 0.16, life: 0.8 });
      }
    },
  };
};
export const wheel = (ctx, t) => {
  const { shape: K } = ctx,
    id = t.partId,
    R = t.arm,
    b = new K.Board(),
    out = [];
  ctx.still;
  for (const z of [-1.95, 1.95]) {
    const at = K.at(0, 0, z);
    for (const [r0, r1] of [
      [R - 0.42, R - 0.08],
      [R * 0.46, R * 0.52],
    ])
      b.turned(
        [
          [r0, -0.12, 0.8],
          [r1, -0.12, 0.8],
          [r1, 0.12, 0.8],
          [r0, 0.12, 0.8],
          [r0, -0.12, 0.8],
        ],
        72,
        { at: at.clone().multiply(K.at(0, 0, 0, PI / 2, 0, 0)) },
      );
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * 2 * PI;
      b.box(0, R * 0.48, 0, i % 2 ? 0.2 : 0.34, R * 0.84, 0.16, {
        bevel: 0.05,
        at: at.clone().multiply(K.at(0, 0, 0, 0, 0, a)),
      });
    }
  }
  out.push(b.take('violet'));
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * 2 * PI;
    b.box(0, R - 0.5, 0, 0.09, 0.95, 3.5, {
      bevel: 0.03,
      at: K.at(0, 0, 0, 0, 0, a).multiply(K.at(0, 0, 0, 0.0, 0, 0)),
    });
  }
  out.push(b.take('lilac'));
  b.turned(
    [
      [0, -2.5],
      [0.34, -2.5, 1],
      [0.34, 2.5, 1],
      [0, 2.5],
    ],
    28,
    { at: K.at(0, 0, 0, PI / 2, 0, 0) },
  );
  out.push(b.take('steel'));
  for (const z of [-1, 1])
    b.turned(
      [
        [0, 0],
        [1, 0, 0.7],
        [1, 0.16, 1],
        [0.62, 0.34, 0.8],
        [0.5, 0.36],
        [0, 0.36],
      ],
      36,
      { at: K.at(0, 0, z * 2.05, (z * PI) / 2, 0, 0) },
    );
  out.push(
    b.take('violet'),
    ...bolts(
      K,
      [-1, 1].flatMap((z) =>
        Array.from({ length: 10 }, (_, i) => {
          const a = (i / 10) * 2 * PI;
          return K.at((R - 0.25) * sin(a), (R - 0.25) * cos(a), z * 2.07, (z * PI) / 2, 0, 0);
        }),
      ),
      0.12,
    ),
  );
  const g = ctx.moving(id, out);
  g.position.set(t.at.x, t.at.y, t.at.z);
  // What it hangs on: two legs out of the slime.
  for (const z of [-2.7, 2.7]) {
    b.box(0, -6, z, 0.8, 13.4, 0.5, { bevel: 0.1 });
    b.turned(
      [
        [0, -0.32],
        [0.85, -0.32, 1],
        [0.85, 0.32, 1],
        [0, 0.32],
      ],
      32,
      { at: K.at(0, 0, z, PI / 2, 0, 0) },
    );
  }
  ctx.still(id, [b.take('violet')], K.at(t.at.x, t.at.y, t.at.z));
  // The spout in the dam pours on it as long as the slime behind it stands high enough.
  const sx = t.at.x - 7.2,
    sy = 59.2,
    sz = t.at.z;
  b.turned(
    [
      [0.62, 0],
      [0.9, 0, 0.6],
      [0.95, 0.1, 1],
      [0.95, 0.4, 1],
      [0.78, 0.5, 0.6],
      [0.78, 1.3],
      [0.9, 1.36, 1],
      [0.9, 1.66, 1],
      [0.62, 1.7, 0.6],
      [0.6, 0.1],
    ],
    36,
    { at: K.at(sx, sy, sz, 0, 0, -PI / 2) },
  );
  ctx.still(id, [
    b.take('violet'),
    ...bolts(
      K,
      Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * 2 * PI;
        return K.at(sx + 0.4, sy + 0.86 * sin(a), sz + 0.86 * cos(a), 0, 0, -PI / 2);
      }),
      0.08,
    ),
  ]);
  const fall = ctx.moving(id, [stream(K, 0.5, 5.8, 1.5)]);
  fall.position.set(sx + 1.4, sy, sz);
  const S = spray(ctx);
  let n = 0;
  return {
    tick(dt, time) {
      g.rotation.z = t.a;
      const y = t.west.y,
        k = smooth((y - 58.4) / 1.4);
      fall.visible = k > 0.02;
      fall.scale.set(0.5 + 0.5 * k, 1, 0.25 + 0.75 * k * (1 + 0.05 * sin(time * 9)));
      if (k > 0.3 && (n -= dt) < 0) {
        n = 0.12;
        S(sx + 2.8, sy - 4.6, sz + (Math.random() - 0.5) * 1.2, 3, {
          vy: 2.4,
          vx: 1,
          spread: 1.6,
          size: 0.13,
          life: 0.6,
        });
      }
    },
  };
};
// Slime that comes out of a hole along +x and falls: r its half width, h how deep, far how far out.
function stream(K, r, h, far) {
  return face(
    K.skin(
      'slime',
      'stream',
      (u, v) => {
        const a = u * 2 * PI,
          q = v * (1.1 + h),
          x = q < 1.1 ? q * 0.9 : 0.99 + (far - 0.9) * (1 - exp(-(q - 1.1) * 0.9)),
          y = q < 1.1 ? -0.05 * q * q : -0.06 - (q - 1.1) ** 1.3 * (h / h ** 1.3),
          t = min(1, max(0, (q - 0.8) / 1.3)),
          f = 1 + 0.12 * cos(5 * a + q * 0.7) + 0.07 * cos(8 * a - q * 1.3),
          w = r * f * (1 - 0.32 * smooth(q / 3.4) + 0.5 * smooth((q - h) / 1.1)),
          nx = sin((t * PI) / 2),
          ny = cos((t * PI) / 2);
        return [x + nx * w * 0.8 * sin(a), y + ny * w * 0.8 * sin(a), w * 1.15 * cos(a)];
      },
      36,
      40,
      true,
    ),
    36 * 0 + 9,
    [0, 1, 0],
  );
}
// The throat of a lung: a horn on a bent pipe that comes out of the slime. It gulps when something is squirted into it, and eight lamps on its lip
// go out one by one as long as the slime stays up. A band round its neck swells while the lung draws breath.
export const throat = (ctx, t) => {
  const { shape: K } = ctx,
    id = t.partId,
    b = new K.Board(),
    S = spray(ctx),
    m = K.at(t.at.x, t.at.y - 0.5, t.at.z, 0, t.yaw, 0).multiply(K.at(0, 0, 0, 0.62, 0, 0));
  b.turned(
    [
      [0.42, -0.9],
      [0.55, -0.9, 0.8],
      [0.6, -0.5],
      [0.78, 0.1],
      [1.12, 0.62],
      [1.5, 0.86, 0.6],
      [1.62, 0.95, 1],
      [1.6, 1.08, 1],
      [1.46, 1.12, 0.8],
      [1.1, 0.86],
      [0.74, 0.32],
      [0.5, -0.3],
      [0.44, -0.9],
    ],
    44,
    {},
  );
  const horn = ctx.moving(id, [
    b.take('violet'),
    lathe(
      K,
      'amber',
      [
        [1.52, 1.05],
        [1.5, 1.13, 1],
        [1.38, 1.07, 1],
        [1.24, 0.92],
      ],
      44,
    ),
    lathe(
      K,
      'dark',
      [
        [0, -0.2],
        [0.52, -0.2],
        [0.52, -0.16],
        [0, -0.16],
      ],
      24,
    ),
  ]);
  m.decompose(horn.position, horn.quaternion, horn.scale);
  const back = V(0, -0.8, 0).applyMatrix4(m),
    end = V(0, -1.6, 0).applyMatrix4(m),
    low = (t.pool.wave?.low ?? t.pool.y) - 2.5;
  b.hose(
    [
      [back.x, back.y, back.z],
      [end.x, end.y, end.z],
      [end.x + (end.x - back.x) * 0.7, end.y - 1.1, end.z + (end.z - back.z) * 0.7],
      [end.x + (end.x - back.x) * 0.8, low, end.z + (end.z - back.z) * 0.8],
    ],
    0.44,
    18,
    { steps: 26 },
  );
  ctx.still(id, [b.take('violet')]);
  const list = Array.from({ length: 8 }, (_, i) => {
      const a = (i / 8) * 2 * PI;
      return m
        .clone()
        .multiply(K.at(1.62 * sin(a), 1.0, 1.62 * cos(a), 0, a, 0))
        .multiply(K.at(0, 0, 0, PI / 2, 0, 0));
    }),
    foot = lathe(
      K,
      'black',
      [
        [0, -0.04],
        [0.17, -0.04, 1],
        [0.17, 0.05, 1],
        [0, 0.06],
      ],
      12,
    ),
    lamps = many(
      ctx,
      id,
      [
        lathe(
          K,
          'amber',
          [
            [0, 0.03],
            [0.14, 0.03],
            [0.13, 0.13],
            [0.06, 0.18],
            [0, 0.18],
          ],
          12,
        ),
      ],
      8,
    );
  for (const a of list) ctx.still(id, [foot], a);
  let lit = -1,
    blow = 0;
  return {
    tick(dt, time) {
      const p = t.pool,
        g = t.gulp,
        n = p.phase === 'rise' ? min(8, Math.ceil(p.p * 8)) : p.phase === 'high' ? Math.ceil(8 * (1 - p.p)) : 0;
      if (n !== lit) {
        lit = n;
        for (let i = 0; i < n; i++) lamps.put(i, list[i]);
        lamps.show(n);
      }
      const k = g < 1.2 ? sin(g * 13) * exp(-g * 3.4) : 0,
        w = 0.02 * sin(time * 2.2) + 0.2 * k + (t.sigh ?? 0) * (0.1 + 0.04 * sin(time * 31));
      horn.scale.set(1 + w, 1 - w * 0.8, 1 + w);
      if (t.sigh > 0 && dt && (blow -= dt) < 0) {
        blow = 0.045;
        const a = time * 9;
        for (const q of [0, PI])
          S(t.at.x + 0.8 * sin(a + q), t.at.y + 0.6, t.at.z + 0.8 * cos(a + q), 1, {
            vy: 16,
            vx: -1.2 * cos(a + q),
            vz: 1.2 * sin(a + q),
            spread: 0.6,
            size: 0.27,
            life: 1.1,
          });
      }
      if (g < 0.5 && dt) S(t.at.x, t.at.y + 0.4, t.at.z, 2, { vy: 3, spread: 1.3, size: 0.13, life: 0.7 });
    },
  };
};
// Cobra's valve. The wheel lies under him; beaten, it hops onto the spindle, spins, and the pipe swings out over the sponge on the hub and pours.
export const cobravalve = (ctx, t) => {
  brass(ctx);
  const { shape: K } = ctx,
    id = t.partId,
    b = new K.Board(),
    { x, y, z } = t.at,
    S = spray(ctx),
    dx = t.hub.x - x,
    dz = t.hub.z - z,
    long = hypot(dx, dz),
    yaw = atan2(dx, dz),
    H = 3.1;
  b.turned(
    [
      [0, 0],
      [0.95, 0, 0.7],
      [0.95, 0.14, 1],
      [0.6, 0.3, 0.8],
      [0.44, 0.42],
      [0.4, 1.3],
      [0.5, 1.36, 1],
      [0.5, 1.6, 1],
      [0.36, 1.66],
      [0, 1.66],
    ],
    32,
    { at: K.at(x, y, z) },
  );
  ctx.still(id, [
    b.take('violet'),
    ...bolts(
      K,
      Array.from({ length: 8 }, (_, i) => K.at(x + 0.78 * sin((i * PI) / 4), y + 0.15, z + 0.78 * cos((i * PI) / 4))),
      0.08,
    ),
  ]);
  b.hose(
    [
      [0, 1.5, 0],
      [0, H - 0.5, 0],
      [0, H, 0.6],
      [0, H, long - 0.6],
      [0, H - 0.15, long - 0.1],
      [0, H - 0.7, long],
    ],
    0.3,
    18,
    { steps: 40 },
  );
  for (const q of [1.4, long * 0.55])
    b.turned(
      [
        [0.3, -0.12],
        [0.44, -0.1, 1],
        [0.44, 0.1, 1],
        [0.3, 0.12],
      ],
      24,
      { at: K.at(0, H, q, PI / 2, 0, 0) },
    );
  b.turned(
    [
      [0.3, -0.3],
      [0.42, -0.34, 1],
      [0.44, 0.1, 1],
      [0.3, 0.14],
    ],
    24,
    { at: K.at(0, H - 0.75, long) },
  );
  const pipe = ctx.moving(id, [
    b.take('violet'),
    lathe(
      K,
      'steel',
      [
        [0.3, 1.74],
        [0.4, 1.76, 1],
        [0.4, 1.95, 1],
        [0.3, 1.97],
      ],
      28,
    ),
  ]);
  pipe.position.set(x, y, z);
  const wheel = ctx.moving(id, handwheel(K));
  const pour = ctx.slime.stream(id, {
      from: [t.hub.x, y + H - 0.9, t.hub.z],
      to: [t.hub.x, 60, t.hub.z],
      r: 0.2,
      on: false,
    }),
    l = ctx.light(id, '#ffc15a', 12, [x, y + 2.6, z], 9);
  let spin = 0;
  return {
    tick(dt, time) {
      const u = t.t < 0 ? 0 : min(1, t.t / 0.7),
        e = smooth(u);
      wheel.position.set(
        t.from.x + (x - t.from.x) * e,
        y + 0.14 + 1.45 * e + 2.6 * 4 * u * (1 - u) * 0.6,
        t.from.z + (z - t.from.z) * e,
      );
      wheel.rotation.set(u < 1 ? u * 2 * PI : 0, (spin += dt * (t.t > 0.7 ? 9 * exp(-(t.t - 0.7) * 1.1) : 0)), 0);
      pipe.rotation.y =
        yaw - 1.45 * (1 - t.turn) + 0.05 * exp(-max(0, t.t - 1.7) * 3) * (t.t > 1.7 ? sin(t.t * 22) : 0);
      if (t.t > 0.7 && t.t < 0.85 && dt) S(x, y + 1.6, z, 5, { vy: 4, spread: 2, size: 0.1 });
      pour.on = t.on;
      pour.at(t.hub.x, t.sponge.solid.top, t.hub.z);
      l.on = t.t < 0 ? 0.3 : 0.8 + 0.2 * sin(time * 3);
    },
  };
};
// The gutter: acid signs, the pipe it comes from, and the lamp that goes from sick green to amber when it is dry.
export const gutter = (ctx, t) => {
  const { shape: K } = ctx,
    id = t.partId,
    { x, z } = t.at,
    y = 57.2,
    b = new K.Board();
  b.hose(
    [
      [x + 6.1, y + 0.9, z - 0.2],
      [x + 6.1, y + 2.1, z - 0.4],
      [x + 6.6, y + 2.7, z - 1.2],
      [x + 8, y + 2.8, z - 2.6],
    ],
    0.42,
    18,
    { steps: 22 },
  );
  b.turned(
    [
      [0.42, -0.25],
      [0.6, -0.2, 1],
      [0.6, 0.1, 1],
      [0.42, 0.14],
    ],
    28,
    { at: K.at(x + 6.1, y + 1.15, z - 0.2) },
  );
  ctx.still(id, [b.take('violet')]);
  for (const q of [-3.6, 2.6]) ctx.props?.mark?.(id, { at: [x + q, y + 0.36, z + 1.5], size: 0.86 });
  const pour = ctx.slime.stream(id, {
      from: [x + 6.1, y + 0.9, z - 0.2],
      to: [x + 5.7, y + 0.9, z],
      r: 0.24,
      on: true,
    }),
    l = ctx.light(id, '#b6ff2a', 10, [x, y + 1.6, z], 9),
    wet = l.color.clone(),
    dry = wet.clone().set('#ffb256');
  return {
    tick() {
      pour.on = !t.dry;
      pour.at(x + 6.1, max(y, t.pool.y), z - 0.1);
      l.color.copy(t.dry ? dry : wet);
    },
  };
};
// Five overflow tubes over the gutter, cut to five lengths: they swing and ring.
export const tubes = (ctx, t) => {
  brass(ctx);
  const { shape: K } = ctx,
    id = t.partId,
    n = t.tubes.length,
    b = new K.Board(),
    top = t.at.y + 4.1,
    z = t.at.z;
  b.box(t.at.x, top + 0.12, z, 8.4, 0.22, 0.26, { bevel: 0.05 });
  for (const s of [-4, 4]) b.box(t.at.x + s, top - 1.9, z - 0.1, 0.22, 4.2, 0.22, { bevel: 0.05 });
  ctx.still(id, [b.take('violet')]);
  b.turned(
    [
      [0.17, -1],
      [0.22, -0.985, 1],
      [0.22, -0.9, 1],
      [0.19, -0.88],
      [0.19, -0.1],
      [0.22, -0.08, 1],
      [0.22, 0, 1],
      [0, 0.02],
    ],
    20,
    {},
  );
  b.turned(
    [
      [0.17, -1],
      [0.17, -0.1],
      [0, -0.1],
    ].reverse(),
    14,
    {},
  );
  const all = many(ctx, id, [b.take('brass')], n);
  return {
    tick(dt) {
      t.tubes.forEach((o, i) => {
        const k = o.t < 3 ? 0.3 * exp(-o.t * 1.6) * sin(o.t * 11) : 0;
        all.set(i, o.x, top, o.z, 1, 1.9 + i * 0.36, 1, 0, -k);
      });
      all.show(n);
      all.done();
    },
  };
};
export const stirrer = (ctx, t) => {
  const { shape: K } = ctx,
    id = t.partId,
    b = new K.Board(),
    out = [];
  b.turned(
    [
      [0, -0.75],
      [1, -0.75, 0.8],
      [1.1, -0.6, 1],
      [1.1, -0.2, 1],
      [0.8, 0, 0.8],
      [0.6, 0.06],
      [0.52, 0.5, 1],
      [0.3, 0.62, 0.6],
      [0, 0.62],
    ],
    40,
    {},
  );
  for (let i = 0; i < 3; i++) {
    const m = K.at(0, 0, 0, 0, (i * 2 * PI) / 3, 0);
    b.box(0, -0.62, t.long / 2, 0.42, 0.26, t.long - 0.6, { bevel: 0.08, at: m });
    b.box(0, -0.86, t.long * 0.55, 0.12, 0.5, t.long * 0.7, { bevel: 0.03, at: m });
  }
  out.push(
    b.take('violet'),
    lathe(
      K,
      'steel',
      [
        [0, -12],
        [0.34, -12],
        [0.34, -0.7],
        [0, -0.7],
      ],
      24,
    ),
    ...ringBolts(K, 0.95, -0.18, 9, 0.07),
  );
  const g = ctx.moving(id, out);
  return {
    tick() {
      g.position.set(t.at.x, t.pool.y + 0.6, t.at.z);
      g.rotation.y = t.a;
    },
  };
};
export const hook = (ctx, t) => {
  const { shape: K } = ctx,
    id = t.partId,
    b = new K.Board(),
    { x, y, z } = t.at,
    tank = id === 'p6',
    a = tank ? atan2(x, z + 130) : (t.yaw ?? 0),
    h = tank ? 2.5 : 4,
    out = [],
    links = [];
  for (let i = 0; i < Math.round(h / 0.27); i++) links.push(i);
  b.turned(
    [
      [0, 0.42],
      [0.14, 0.42],
      [0.2, 0.55, 1],
      [0.14, 0.72],
      [0, 0.74],
    ],
    18,
    {},
  );
  b.hose(
    [
      [0, 0.5, 0],
      [0, 0.22, 0],
      [0.26, 0.02, 0],
      [0.2, -0.3, 0],
      [-0.1, -0.36, 0],
      [-0.26, -0.14, 0],
    ],
    0.085,
    14,
    { steps: 22 },
  );
  const steel = b.take('steel');
  for (const i of links)
    b.hose(
      [
        [0, 0.78 + i * 0.27, -0.06],
        [0.0, 0.94 + i * 0.27, -0.06],
        [0, 1.02 + i * 0.27, 0],
        [0, 0.94 + i * 0.27, 0.06],
        [0, 0.78 + i * 0.27, 0.06],
        [0, 0.7 + i * 0.27, 0],
        [0, 0.78 + i * 0.27, -0.06],
      ],
      0.035,
      7,
      { steps: 14, at: K.at(0, 0, 0, 0, i % 2 ? PI / 2 : 0, 0) },
    );
  out.push(
    steel,
    b.take('black'),
    lathe(
      K,
      'amber',
      [
        [0, -0.12],
        [0.1, -0.1],
        [0.14, 0],
        [0.1, 0.1],
        [0, 0.12],
      ],
      16,
      K.at(-0.02, -0.02, 0),
    ),
  );
  const g = ctx.moving(id, out);
  g.position.set(x, y, z);
  if (tank) {
    b.box(0, h + 0.9, -2, 0.5, 0.5, 5.2, { bevel: 0.1 });
    b.turned(
      [
        [0, 0],
        [0.42, 0, 1],
        [0.42, 0.5, 1],
        [0, 0.5],
      ],
      24,
      { at: K.at(0, h + 0.4, 0) },
    );
    b.hose(
      [
        [0, h + 0.8, 0.2],
        [0, h - 0.2, -2],
        [0, h - 1.4, -3.7],
      ],
      0.14,
      12,
      {},
    );
    ctx.still(id, [b.take('violet')], K.at(x, y, z, 0, a, 0));
  }
  const top = V(0, h + 0.7, 0),
    v = V(0, 0, 0);
  return {
    tick() {
      g.rotation.set(t.lean.z * 0.6, 0, -t.lean.x * 0.6);
      v.copy(top).applyEuler(g.rotation);
      g.position.set(x - v.x, y + top.y - v.y, z - v.z);
    },
  };
};
// A running cable: rope, small clamps that show which way it runs, posts with wheels.
export const cable = (ctx, t) => {
  const { shape: K, L } = ctx,
    id = t.partId,
    c = t.cable,
    P = c.points,
    b = new K.Board(),
    rope = ctx.moving(id, [
      tube(
        K,
        'steel',
        P.filter((_, i) => i % 2 === 0 || i === P.length - 1).map((p) => [p.x, p.y, p.z]),
        id === 'p6' ? 0.07 : 0.05,
        8,
      ),
      ...(id === 'p6'
        ? [
            tube(
              K,
              'amber',
              Array.from({ length: 9 }, (_, i) => {
                const p = c.at(0.1 + i * 0.75, {});
                return [p.x, p.y, p.z];
              }),
              0.105,
              10,
            ),
          ]
        : []),
    ]),
    n = Math.round(c.length / 1.6),
    clamps = many(
      ctx,
      id,
      [
        lathe(
          K,
          'amber',
          [
            [0, -0.16],
            [0.1, -0.14, 1],
            [0.1, 0.14, 1],
            [0, 0.16],
          ],
          10,
          K.at(0, 0, 0, PI / 2, 0, 0),
        ),
      ],
      n,
    ),
    o = {};
  const post = (s, down) => {
    c.at(s, o);
    const a = atan2(o.dx, o.dz),
      side = !down
        ? 0
        : id === 'p6'
          ? (hypot(o.x + cos(a), o.z - sin(a) + 130) > hypot(o.x, o.z + 130) ? 1 : -1) *
            max(1.4, 25 - hypot(o.x, o.z + 130))
          : 1.4,
      x = o.x + cos(a) * side,
      z = o.z - sin(a) * side;
    if (down) {
      b.turned(
        [
          [0, -46],
          [0.36, -46],
          [0.3, 0.5, 0.7],
          [0.42, 0.6, 1],
          [0.42, 1, 1],
          [0.2, 1.1],
          [0, 1.1],
        ],
        20,
        { at: K.at(x, o.y, z) },
      );
      b.box(-side / 2, 0.8, 0, abs(side) + 0.4, 0.26, 0.3, { bevel: 0.06, at: K.at(x, o.y, z, 0, a, 0) });
    }
    b.box(0, 0.45, 0, 0.16, 0.8, 0.5, {
      bevel: 0.05,
      at: K.at(o.x + cos(a) * 0.22, o.y, o.z - sin(a) * 0.22, 0, a, 0),
    });
    ctx.still(id, [
      b.take('violet'),
      lathe(
        K,
        'steel',
        [
          [0, -0.09],
          [0.34, -0.09, 1],
          [0.26, 0, 0.4],
          [0.34, 0.09, 1],
          [0, 0.09],
        ],
        28,
        K.at(o.x, o.y + 0.3, o.z, 0, a, PI / 2),
      ),
    ]);
  };
  // Its first metres glow yellow under a lamp: here one takes hold.
  if (id === 'p6') {
    c.at(0.6, o);
    const { x, y, z } = o;
    ctx.still(id, [
      lathe(
        K,
        'violet',
        [
          [0, 0.62],
          [0.42, 0.62, 1],
          [0.36, 0.8, 0.8],
          [0.1, 1.05],
          [0.06, 1.2],
          [0, 1.2],
        ],
        24,
        K.at(x, y, z),
      ),
      lathe(
        K,
        'amber',
        [
          [0, 0.36],
          [0.2, 0.4],
          [0.27, 0.62],
          [0, 0.62],
        ],
        18,
        K.at(x, y, z),
      ),
    ]);
    ctx.light(id, '#ffb648', 22, [x, y + 0.2, z], 9);
  }
  if (id === 'p6') {
    post(0.6, false);
    for (const u of [0.3, 0.58]) post(c.length * u, true);
    post(c.length - 0.6, true);
  } else {
    post(0.6, true);
    post(c.length - 0.6, true);
  }
  return {
    tick(dt, time) {
      const run = !L.flags.chute;
      rope.visible = run;
      if (!run) return clamps.show(0);
      for (let i = 0; i < n; i++) {
        const s = (i * 1.6 + time * 7) % c.length;
        c.at(s, o);
        clamps.set(i, o.x, o.y, o.z, 1, 1, 1, atan2(o.dx, o.dz));
      }
      clamps.show(n);
      clamps.done();
    },
  };
};
export const knob = (ctx, t) => {
  brass(ctx);
  const { shape: K } = ctx,
    g = ctx.moving(t.partId, [
      lathe(
        K,
        'brass',
        [
          [0, 0],
          [0.16, 0],
          [0.1, 0.2],
          [0.24, 0.34, 0.8],
          [0.27, 0.5, 1],
          [0.18, 0.62, 0.8],
          [0, 0.66],
        ],
        28,
      ),
      lathe(
        K,
        'violet',
        [
          [0, -0.12],
          [0.42, -0.12, 1],
          [0.42, 0, 1],
          [0.2, 0.06],
          [0, 0.06],
        ],
        28,
      ),
    ]);
  g.position.set(t.at.x, t.at.y, t.at.z);
  return {
    tick() {
      g.visible = !t.hold.off;
    },
  };
};
