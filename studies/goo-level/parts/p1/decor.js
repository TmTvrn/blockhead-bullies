// Set dressing of part 1, the drip: rails, lanterns, the foot of the canal wall with its spillways, glass pipes, the nook behind the start, the little island. Shapes: p12-kit.js.
import { bolt, brass, column, dressed, lantern, pipe, rail, ring, tube } from '../../view/shapes/lacquer.js';
const { sin, cos, PI, hypot, min, max } = Math,
  ID = 'p1';
// A pipe mouth in a wall that lets slime run out: middle of the mouth, radius, where the wall is behind it (dz).
export function spout(ctx, id, [x, y, z], r, floor, back = 1.4) {
  const K = ctx.shape,
    v = new K.Board(),
    g = new K.Board(),
    d = new K.Board(),
    m = K.at(x, y, z, PI / 2, 0, 0);
  v.turned(
    [
      [r * 0.86, -back],
      [r, -back],
      [r, -0.3],
      [r * 1.18, -0.26, 1],
      [r * 1.2, 0, 1],
      [r * 0.9, 0.02, 1],
      [r * 0.86, -0.1],
      [r * 0.86, -back],
    ],
    36,
    { at: m },
  );
  v.turned(
    [
      [r * 1.0, -back + 0.02],
      [r * 1.5, -back + 0.02, 1],
      [r * 1.5, -back + 0.2, 1],
      [r, -back + 0.26],
    ],
    36,
    { at: m },
  );
  g.turned(
    [
      [r, -back * 0.55 - 0.08],
      [r * 1.08, -back * 0.55 - 0.06, 1],
      [r * 1.08, -back * 0.55 + 0.06, 1],
      [r, -back * 0.55 + 0.08],
    ],
    36,
    { at: m },
  );
  d.turned(
    [
      [0, -back + 0.3],
      [r * 0.87, -back + 0.3],
    ],
    30,
    { at: m },
  );
  g.turned(
    [
      [r * 0.855, -back + 0.3],
      [r * 0.85, -0.08],
    ].reverse(),
    36,
    { at: m },
  );
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4 + 0.2;
    bolt(K, g, 0, 0, 0, r * 0.1, m.clone().multiply(K.at(r * 1.3 * cos(a), -back + 0.2, r * 1.3 * sin(a))));
  }
  ctx.still(id, [v.take('violet'), g.take('brass'), d.take('dark')]);
  // The slime fills the lower half of the pipe up to its rim, and bends over the lip as one thick tongue: only then does it fall.
  const path = [
      [-back + 0.35, -0.34],
      [-0.55 * r, -0.34],
      [-0.1, -0.35],
      [0.24 * r, -0.4],
      [0.46 * r, -0.58],
      [0.58 * r, -0.86],
      [0.64 * r, -1.25],
      [0.68 * r, -1.75],
    ],
    n = path.length - 1,
    mix = (a, b, k) => a + (b - a) * k;
  ctx.still(id, [
    K.skin(
      'slime',
      'tongue',
      (u, v) => {
        const f = v * n,
          i = min(n - 1, Math.floor(f)),
          k = f - i,
          q = (j) => path[max(0, min(n, j))],
          c = (d) => {
            const [a, b, e, g] = [q(i - 1)[d], q(i)[d], q(i + 1)[d], q(i + 2)[d]];
            return 0.5 * (2 * b + (e - a) * k + (2 * a - 5 * b + 4 * e - g) * k * k + (3 * b - a - 3 * e + g) * k ** 3);
          },
          t = [q(i + 1)[0] - q(i)[0], (q(i + 1)[1] - q(i)[1]) * r],
          t2 = [q(i + 2)[0] - q(i + 1)[0] || t[0], (q(i + 2)[1] - q(i + 1)[1]) * r || t[1]],
          z1 = mix(t[0], t2[0], k),
          y1 = mix(t[1], t2[1], k),
          l = hypot(z1, y1),
          out = max(0, min(1, (v - 0.3) / 0.36)),
          o = out * out * (3 - 2 * out),
          a = -u * PI * 2,
          end = v > 0.985 ? 0.5 : 1,
          X = r * mix(0.84 * cos(a), 0.68 * cos(a), o) * end,
          H =
            r *
            mix(
              min(0.84 * sin(a), 0.14 + 0.03 * sin(cos(a) * 5)) + 0.34,
              0.27 * sin(a) * (1 + 0.12 * sin(cos(a) * 6 + 1)),
              o,
            ) *
            end;
        return [x + X, y + c(1) * r + (H * z1) / l, z + c(0) - (H * y1) / l];
      },
      40,
      40,
      true,
    ),
  ]);
  return ctx.slime?.fall?.(id, {
    from: [x, y - r * 1.05, z + 0.6 * r],
    to: [x, floor, z + 0.6 * r + 0.45],
    w: r * 1.36,
    r: r * 0.28,
  });
}
export default function (ctx) {
  brass(ctx);
  const K = ctx.shape,
    S = ctx.slime,
    P = ctx.props ?? {},
    at = K.at,
    still = (parts, m) => ctx.still(ID, parts, m),
    lamp = (x, y, z, yaw, h = 2.6) => {
      still(lantern(K, h), at(x, y, z, 0, yaw, 0));
      way.push(ctx.light(ID, '#ffb158', 24, [x + 0.55 * cos(yaw), y + h - 0.7, z - 0.55 * sin(yaw)], 9));
    },
    way = [];
  dressed(ctx, ID);
  // ---- lanterns where the way goes on
  lamp(-3.3, 30, -17.2, 0.4);
  lamp(-12.2, 30, -13, -2.6);
  lamp(-20.2, 34.4, -14.8, 0);
  lamp(-19.6, 33, -25.6, 0.5, 2.3);
  lamp(4.9, 35.6, -26.8, PI);
  // ---- the foot of the canal: a plinth over the slime, pilasters, two spillways
  {
    const v = new K.Board(),
      g = new K.Board(),
      l = new K.Board();
    v.box(1.5, 26.4, -28.6, 51.6, 4.4, 1.6, { bevel: 0.1 });
    v.box(1.5, 28.5, -28.2, 52, 0.5, 1.7, { bevel: 0.12 });
    g.box(1.5, 28.17, -27.62, 51.8, 0.12, 0.5, { bevel: 0.04 });
    for (const x of [-23.4, -11, -6.8, 6.8, 10.2, 17, 23.6, 26.4]) {
      v.box(x, 29.6, -27.75, 1.25, 9, 0.7, { bevel: 0.12 });
      v.box(x, 33.9, -27.6, 1.6, 0.5, 1, { bevel: 0.1 });
      g.box(x, 33.55, -27.55, 1.42, 0.12, 0.85, { bevel: 0.035 });
      const m = at(x, 31.4, -27.4, PI / 2, 0, 0);
      g.turned(
        [
          [0.2, 0],
          [0.3, 0.02, 1],
          [0.3, 0.12, 1],
          [0.2, 0.14],
        ],
        18,
        { at: m },
      );
      l.turned(
        [
          [0.21, 0.02],
          [0.16, 0.14],
          [0, 0.2],
        ],
        16,
        { at: m },
      );
    }
    still([v.take('violet'), g.take('brass'), l.take('amber')]);
  }
  spout(ctx, ID, [13.6, 30.9, -26.2], 1.15, 26);
  spout(ctx, ID, [20.3, 30.5, -26.2], 0.9, 26);
  ctx.light(ID, '#b4ff14', 20, [15, 28.5, -23.5], 13);
  // ---- a fat glass pipe that dives in and out of the slime on the right
  still(
    pipe(
      K,
      [
        [17.6, 23, 9.5],
        [17.6, 29.4, 6],
        [18.4, 30.2, -6],
        [19.4, 28.6, -14],
        [18.6, 23.6, -18.5],
      ],
      0.85,
      { glass: true, every: 5, corner: 3 },
    ),
  );
  // ---- goo that got everywhere: thick drips under some rims
  if (S) {
    S.edge(ID, [-3.8, 29.72, -13.36], [-1.6, 29.72, -13.36], { every: 0.7, long: 0.5 });
    S.edge(ID, [-12.6, 29.72, -12.36], [-7.6, 29.72, -12.36], { every: 0.8, long: 0.6 });
    S.edge(ID, [-20.6, 34.1, -8.02], [-14.3, 34.1, -8.02], { every: 1, long: 0.7 });
    S.edge(ID, [-19.8, 32.7, -21.32], [-14.4, 32.7, -21.32], { every: 0.9, long: 0.6 });
    S.edge(ID, [-5, 35.3, -18.42], [5, 35.3, -18.42], { every: 0.8, long: 0.9, r: 0.09 });
  }
  // ---- machines on the way
  ctx.set(ID, 'slime-barrel', { at: [-7.9, 30, -17.3], yaw: 0.4, size: 0.62, stage: 1 });
  ctx.set(ID, 'small-tank', { at: [-19.2, 34.4, -9.7], yaw: 0.6, size: 0.62 });
  ctx.set(ID, 'pump', { at: [-14.9, 33, -25.1], yaw: -0.4, size: 0.72 });
  P.can?.(ID, { at: [-15.3, 34.4, -9], yaw: 1.2, size: 0.8, down: true });
  P.pack?.(ID, { at: [-4.6, 35.6, -26.4], yaw: 0.7, size: 0.8 });
  for (const d of ctx.L.decor)
    if (d.partId === ID) {
      const M = at(d.x, d.y, d.z);
      // The little island on the right: loaves of foam and somebody's lunch
      if (d.name === 'isle') {
        ctx.set(ID, 'foam-chunks', { at: [d.x + 1.1, d.y, d.z - 1.2], yaw: 0.7, size: 0.62 });
        P.lunch?.(ID, { at: [d.x - 1.2, d.y, d.z - 1.5], yaw: 0.9, size: 0.8 });
        lamp(d.x + 2, d.y, d.z + 0.9, 2.4, 2.2);
      }
      // Behind the start: an armchair of foam with a lamp, a small table, a very small carpet. Whoever sat here had the best view.
      if (d.name === 'nook') {
        const f = (n, x, y, z, w, h, dd, r) =>
            K.soft(
              'foam',
              n,
              (a, b, c) => K.brick(a, b, c, x, y, z, w, h, dd, r) + 0.02 * (K.noise(a * 5, b * 5, c * 5) - 0.5),
              [
                [x - w / 2 - 0.05, y - h / 2 - 0.05, z - dd / 2 - 0.05],
                [x + w / 2 + 0.05, y + h / 2 + 0.05, z + dd / 2 + 0.05],
              ],
              0.06,
            ),
          c = at(d.x - 2.5, d.y, d.z + 1.9, 0, PI - 0.25, 0);
        still(
          [
            f('seat', 0, 0.42, 0, 1.3, 0.5, 1.1, 0.18),
            f('back', 0, 0.95, -0.52, 1.35, 1.3, 0.42, 0.2),
            f('arm', -0.74, 0.55, 0, 0.36, 0.75, 1.15, 0.17),
            f('arm', 0.74, 0.55, 0, 0.36, 0.75, 1.15, 0.17),
          ],
          c,
        );
        const v = new K.Board(),
          g = new K.Board(),
          w = new K.Board();
        v.turned(
          [
            [0.36, 0],
            [0.4, 0.05, 1],
            [0.12, 0.12],
            [0.1, 0.5],
            [0.46, 0.56, 1],
            [0.46, 0.64, 1],
            [0, 0.64],
          ],
          28,
          { at: at(1.35, 0, 0.35) },
        );
        w.turned(
          [
            [1.05, 0],
            [1.1, 0.02, 1],
            [1.05, 0.04],
            [0, 0.045],
          ],
          40,
          { at: at(0.1, 0, 1.5) },
        );
        g.turned(
          [
            [0.78, 0.03],
            [0.82, 0.05, 1],
            [0.86, 0.03],
          ],
          40,
          { at: at(0.1, 0.004, 1.5) },
        );
        for (const q of [-0.5, 0.5])
          for (const z of [-0.4, 0.4])
            v.turned(
              [
                [0.08, 0],
                [0.1, 0.16, 1],
                [0, 0.18],
              ],
              12,
              { at: at(q, 0, z) },
            );
        still([v.take('violet'), g.take('brass'), w.take('cream')], c);
        still(lantern(K, 2.3, 0.7), c.clone().multiply(at(1.35, 0, -0.5, 0, PI * 0.85, 0)));
        ctx.light(ID, '#ffb158', 20, [d.x - 2.6, d.y + 1.8, d.z + 1], 8);
        P.can?.(ID, { at: [d.x - 3.75, d.y + 0.64, d.z + 1.2], yaw: 0.6, size: 0.7 });
        P.wrapper?.(ID, { at: [d.x - 0.9, d.y, d.z + 0.6], yaw: 2 });
        P.board?.(ID, { at: [d.x + 2.75, d.y, d.z - 1.7], yaw: -PI / 2 - 0.35, size: 0.58 });
        ctx.set(ID, 'slime-barrel', { at: [d.x + 0.8, d.y, d.z + 1.9], size: 0.55, stage: 2 });
      }
    }
  // The way is lit for him: a lamp wakes when he comes near, and stays awake.
  for (const l of way) l.on = 0.12;
  ctx.on('restart', () => {
    for (const l of way) l.on = 0.12;
  });
  return {
    tick(dt) {
      const h = ctx.L.me;
      for (const l of way)
        if (l.on < 1 && (l.on > 0.13 || hypot(l.at.x - h.x, l.at.z - h.z) < 7.5)) l.on = min(1, l.on + dt * 2.4);
    },
  };
}
