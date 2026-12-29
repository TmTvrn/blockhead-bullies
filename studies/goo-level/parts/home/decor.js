// Set dressing of the way home: a string of lamps over the goal door that lights up bulb by bulb when it opens, and what people left there. Also moves the shared slime spray.
import { brass, spray, many, lathe, tube } from '../../view/shapes/melted.js';

const { sin, cos, PI, floor, min } = Math;
const id = 'p1';

// A place before the door: x to the side, y up, z in front.
function before(door, x, y, z) {
  const c = cos(door.yaw);
  const s = sin(door.yaw);
  return [door.at.x + x * c + z * s, door.at.y + y, door.at.z - x * s + z * c];
}

// Two strings of lamps from post to post, over his head, so that the last picture has a sky of its own. They light up one after the other as the door opens.
function lampStrings(ctx, door) {
  const { shape: K } = ctx;
  const p = [];
  const n = 17;
  const W = (x, y, z) => before(door, x, y, z);
  const POST = [
    [-4.7, 6.6, 1.2],
    [4.9, 6.9, 0.9],
    [-4.6, 5.6, 5.6],
    [4.4, 5.8, 5.9],
  ];
  for (const [i, j, sag] of [
    [0, 1, 1.0],
    [0, 2, 0.5],
    [1, 3, 0.5],
  ]) {
    const a = POST[i];
    const b = POST[j];
    const at = (u) =>
      W(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - 4 * sag * u * (1 - u), a[2] + (b[2] - a[2]) * u);
    const line = Array.from({ length: 17 }, (_, k) => at(k / 16));
    const m = i || j > 1 ? 8 : n;
    ctx.still(id, [tube(K, 'black', line, 0.035, 6)]);
    for (let k = 0; k < m; k++) {
      const q = at((k + 0.5) / m);
      q[1] -= 0.2;
      p.push(q);
    }
  }
  for (const [x, h, z] of POST)
    ctx.still(
      id,
      [
        lathe(
          K,
          'violet',
          [
            [0, 0],
            [0.28, 0, 1],
            [0.28, 0.12, 1],
            [0.09, 0.3],
            [0.07, h - 0.05],
            [0.16, h, 1],
            [0, h + 0.15],
          ],
          16,
        ),
      ],
      K.at(...W(x, -0.1, z)),
    );
  const bulbs = many(
    ctx,
    id,
    [
      lathe(
        K,
        'amber',
        [
          [0, -0.17],
          [0.09, -0.15],
          [0.14, -0.05],
          [0.1, 0.07],
          [0.05, 0.1],
          [0, 0.1],
        ],
        10,
      ),
    ],
    p.length,
  );
  const dark = many(
    ctx,
    id,
    [
      lathe(
        K,
        'dark',
        [
          [0, -0.17],
          [0.09, -0.15],
          [0.14, -0.05],
          [0.1, 0.07],
          [0.05, 0.1],
          [0, 0.1],
        ],
        8,
      ),
    ],
    p.length,
  );
  p.forEach((q, i) => {
    bulbs.put(i, K.at(...q));
    dark.put(i, K.at(...q));
  });
  return () => {
    const lit = min(p.length, floor((door?.open ?? 0) * 1.05 * p.length));
    bulbs.show(lit);
    dark.show(lit < p.length ? p.length : 0);
  };
}

// The railing on the lid of the tank, which jumps up when the valve is off.
function lidRailing(ctx) {
  const { L, shape: K } = ctx;
  const B = new K.Board();
  const out = [];
  const R = 10.35;
  const rail = L.chute.rail;
  const hoop = (y, r, kind) => {
    let run = [];
    const end = () => {
      if (run.length > 1) out.push(tube(K, kind, run, r, 9));
      run = [];
    };
    const n = rail.length;
    const f = rail.findIndex((q) => q.open);
    for (let i = 1; i <= n; i++) {
      const q = rail[(f + i) % n];
      if (q.open) end();
      else
        for (const d of [-0.5, 0, 0.5])
          if (!run.length || d > -0.5) run.push([R * sin(q.a + (d * 2 * PI) / n), y, R * cos(q.a + (d * 2 * PI) / n)]);
    }
    end();
  };
  hoop(1.05, 0.09, 'brass');
  hoop(0.55, 0.05, 'steel');
  rail.forEach((q, i) => {
    if (!q.open && i % 2 === 0)
      B.turned(
        [
          [0, -0.5],
          [0.09, -0.5],
          [0.09, 0.95],
          [0.15, 1, 1],
          [0.15, 1.12, 1],
          [0, 1.18],
        ],
        12,
        { at: K.at(R * sin(q.a), 0, R * cos(q.a)) },
      );
  });
  const fence = ctx.moving('p6', [...out, B.take('violet')]);
  fence.position.set(0, 87, -130);
  return () => {
    const u = L.flags.drained ? min(1, (L.time - L.flags.drainedAt) * 2.4) : 0;
    fence.visible = u > 0;
    fence.position.y = 87 - 1.25 * (1 - u) + 0.35 * sin(u * PI);
  };
}

export default function (ctx) {
  brass(ctx);
  const S = spray(ctx);
  const door = ctx.L.things.find((t) => t.view === 'goal');
  const tickStrings = lampStrings(ctx, door);
  ctx.props?.stool?.(id, { at: before(door, 4.2, 0, 4.4), yaw: 0.9 });
  const tickRailing = lidRailing(ctx);
  return {
    tick(dt) {
      S.tick(dt);
      tickRailing();
      tickStrings();
    },
  };
}
