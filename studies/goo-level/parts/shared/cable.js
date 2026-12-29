// A running cable: rope, small clamps that show which way it runs, posts with wheels. The one of part 6 runs round the tank: its posts stand well outside, and its start is marked.
import { lathe, many, tube } from '../../view/shapes/melted.js';

const { atan2, PI, hypot, cos, sin, max, abs, round } = Math;
// The middle of the tank of part 6.
const TANK_Z = -130;
// From one clamp to the next, in metres.
const STEP = 1.6;

export const cable = (ctx, t) => {
  const { L } = ctx;
  const id = t.partId;
  const c = t.cable;
  const isRound = id === 'p6';
  const rope = ctx.moving(id, ropeParts(ctx.shape, c, isRound));
  const n = round(c.length / STEP);
  const clamps = clampsOf(ctx, id, n);
  if (isRound) markStart(ctx, id, c.at(0.6, {}));
  post(ctx, id, c.at(0.6, {}), isRound ? 0 : 1.4);
  const outside = (q) => {
    const far = hypot(q.x, q.z - TANK_Z);
    const a = atan2(q.dx, q.dz);
    return (hypot(q.x + cos(a), q.z - sin(a) - TANK_Z) > far ? 1 : -1) * max(1.4, 25 - far);
  };
  const more = isRound ? [c.length * 0.3, c.length * 0.58, c.length - 0.6] : [c.length - 0.6];
  for (const s of more) {
    const q = c.at(s, {});
    post(ctx, id, q, isRound ? outside(q) : 1.4);
  }
  const o = {};
  return {
    tick(dt, time) {
      const isRunning = !L.flags.chute;
      rope.visible = isRunning;
      clamps.show(isRunning ? n : 0);
      if (!isRunning) return;
      for (let i = 0; i < n; i++) {
        c.at((i * STEP + time * 7) % c.length, o);
        clamps.set(i, o.x, o.y, o.z, 1, 1, 1, atan2(o.dx, o.dz));
      }
      clamps.done();
    },
  };
};

function ropeParts(K, c, isRound) {
  const line = c.points.filter((_, i) => i % 2 === 0 || i === c.points.length - 1).map((p) => [p.x, p.y, p.z]);
  if (!isRound) return [tube(K, 'steel', line, 0.05, 8)];
  // Its first metres glow yellow: here one takes hold.
  const first = Array.from({ length: 9 }, (_, i) => {
    const p = c.at(0.1 + i * 0.75, {});
    return [p.x, p.y, p.z];
  });
  return [tube(K, 'steel', line, 0.07, 8), tube(K, 'amber', first, 0.105, 10)];
}

function clampsOf(ctx, id, n) {
  const K = ctx.shape;
  return many(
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
  );
}

// A wheel under the cable. side: how far beside it the post stands that holds it, 0 = no post.
function post(ctx, id, o, side) {
  const K = ctx.shape;
  const violetBoard = new K.Board();
  const a = atan2(o.dx, o.dz);
  if (side) {
    const x = o.x + cos(a) * side;
    const z = o.z - sin(a) * side;
    violetBoard.turned(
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
    violetBoard.box(-side / 2, 0.8, 0, abs(side) + 0.4, 0.26, 0.3, { bevel: 0.06, at: K.at(x, o.y, z, 0, a, 0) });
  }
  violetBoard.box(0, 0.45, 0, 0.16, 0.8, 0.5, {
    bevel: 0.05,
    at: K.at(o.x + cos(a) * 0.22, o.y, o.z - sin(a) * 0.22, 0, a, 0),
  });
  ctx.still(id, [
    violetBoard.take('violet'),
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
}

// A lamp over the place where one takes hold.
function markStart(ctx, id, { x, y, z }) {
  const K = ctx.shape;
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
