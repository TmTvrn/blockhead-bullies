// Pictures of the things of parts 5, 6 and the way home. Owner: helper 4. export const <view name> = (ctx, thing) => ({ tick?(dt, t) }).
// skins: { <skin>: (shape, solid, ctx) => parts around the solid's middle, y 0 = its top }. Tools: p56-kit.js.

import { bolts, drips, face, lathe, melted, smooth } from './melted.js';

const { hypot, PI, sin, cos, min, max, exp } = Math;

const poly = (s) => s.poly.map(([x, z]) => [x, -z]);

const plate = (K, s, kind, z0, z1, bevel, inset = 0) => {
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

export const ringBolts = (K, r, y, n, size = 0.09, from = 0) =>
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
