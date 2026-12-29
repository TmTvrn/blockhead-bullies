// Set dressing of p5: the breathing room. A round cage of ribs under a hoop, a paneled wall with round windows to the north and west, baskets for the sponge pockets,
// the slime behind the glass dam (it moves with the west lung), the tide board, and who lives in the nook and the niche.

import { bolts, brass, drips, face, goo, lathe, melted, smooth, tube } from '../../view/shapes/melted.js';
import { id, onRim, panels } from './panels.js';
import { X, Z, rad } from './places.js';
import { whirl } from './whirl.js';

const { sin, cos, PI, max, min } = Math;

// ---- the tide board on the tower's side of the dam: a glass tube each, east and west
function tideGlass(ctx, x, z, pool, lowest, highest, lo, hi) {
  const { shape: K } = ctx;
  ctx.still(
    id,
    [
      lathe(
        K,
        'clear',
        [
          [0.26, 0],
          [0.26, hi - lo],
        ],
        24,
      ),
      lathe(
        K,
        'violet',
        [
          [0, -0.3],
          [0.36, -0.3, 1],
          [0.36, 0.06, 1],
          [0, 0.06],
        ],
        24,
      ),
      lathe(
        K,
        'violet',
        [
          [0, hi - lo - 0.06],
          [0.36, hi - lo - 0.06, 1],
          [0.36, hi - lo + 0.3, 1],
          [0.1, hi - lo + 0.5],
          [0, hi - lo + 0.5],
        ],
        24,
      ),
    ],
    K.at(x, lo, z),
  );
  const g = ctx.moving(id, [
    lathe(
      K,
      'slime',
      [
        [0, 0],
        [0.21, 0],
        [0.21, 1],
        [0, 1],
      ],
      20,
    ),
  ]);
  g.position.set(x, lo, z);
  return () => g.scale.set(1, max(0.02, (pool.y - lowest) / (highest - lowest)) * (hi - lo), 1);
}

// Ribs out of the rim, up, and in to the hoop round the lamp. Only where nobody is seen in front of them.
function cage(ctx) {
  const { shape: K } = ctx;
  const b = new K.Board();
  for (let deg = 176; deg <= 372; deg += 28) {
    if (deg === 232) continue; // the way home comes in there
    const rib = [];
    for (let i = 0; i <= 16; i++) {
      const u = i / 16;
      const r = 23.2 - 18.7 * smooth((u - 0.45) / 0.55);
      const y = 53 + 23.8 * (1 - (1 - u) ** 2.6);
      rib.push([r * sin(rad(deg)), y, r * cos(rad(deg))]);
    }
    b.hose(rib, 0.34, 10, { steps: 40, at: K.at(X, 0, Z) });
    b.turned(
      [
        [0, 0],
        [0.75, 0, 0.7],
        [0.75, 0.3, 1],
        [0.5, 0.42, 0.7],
        [0, 0.42],
      ],
      20,
      { at: onRim(ctx, deg, 23.3, 62.4).multiply(K.at(0, 0, 0, -PI / 2, 0, 0)) },
    );
  }
  b.turned(
    [
      [4.2, 76.2, 0.5],
      [4.8, 76, 1],
      [5, 76.3, 1],
      [5, 76.9, 1],
      [4.7, 77.1, 1],
      [4.2, 76.9, 0.6],
      [4.2, 76.2],
    ],
    64,
    { at: K.at(X, 0, Z) },
  );
  ctx.still(id, [
    b.take('violet'),
    ...bolts(
      K,
      Array.from({ length: 16 }, (_, i) => onRim(ctx, i * 22.5, 5, 76.6).multiply(K.at(0, 0, 0, PI / 2, 0, 0))),
      0.14,
    ),
  ]);
}

// One warm pool of light on every landing.
function warmPools(ctx) {
  for (const [x, y, z, c, p] of [
    [67.5, 58.4, -127, '#ffc37a', 26],
    [50.8, 64.8, -152, '#ffc37a', 26],
    [52.5, 65.5, -139, '#ffeedd', 14],
    [32.8, 65.4, -139.6, '#ffc37a', 26],
  ])
    ctx.light(id, c, p, [x, y, z], 11); // nearly white on the tower, so that his plate stays yellow
}

function basket(ctx, b, d) {
  const { shape: K } = ctx;
  const r = (d.r ?? 1.5) + 0.12;
  const m = K.at(d.x, d.y, d.z, 0, d.yaw, 0);
  const hoop = (y, q) => {
    const p = [];
    for (let i = 0; i <= 24; i++) p.push([q * sin((i / 12) * PI), y, q * cos((i / 12) * PI)]);
    return p;
  };
  b.hose(hoop(0.42, r + 0.06), 0.075, 9, { steps: 44 });
  b.hose(hoop(-0.5, r * 0.8), 0.06, 9, { steps: 40 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 2 * PI;
    b.hose(
      [
        [(r + 0.06) * sin(a), 0.42, (r + 0.06) * cos(a)],
        [r * sin(a), 0, r * cos(a)],
        [r * 0.8 * sin(a), -0.5, r * 0.8 * cos(a)],
        [r * 0.25 * sin(a), -0.72, r * 0.25 * cos(a)],
      ],
      0.045,
      6,
      { steps: 8 },
    );
  }
  const steel = b.take('steel');
  for (const s of [-1, 1])
    b.hose(
      [
        [s * 0.5, -0.66, 0.2],
        [s * 0.7, -0.7, 1.6],
        [s * 0.8, -1.5, 2.7],
      ],
      0.12,
      10,
      { steps: 14 },
    );
  b.box(0, -1.1, 2.75, 2.2, 1.5, 0.2, { bevel: 0.07 });
  ctx.still(
    id,
    [
      steel,
      b.take('violet'),
      ...bolts(
        K,
        [-0.85, 0.85].flatMap((x) => [-1.6, -0.6].map((y) => K.at(x, y, 2.65, -PI / 2, 0, 0))),
        0.09,
      ),
      drips(K, [
        [0.5, -0.7, -0.3, 0.7, 0.07],
        [-0.3, -0.7, 0.1, 0.4, 0.05],
      ]),
    ],
    m,
  );
}

// A dish, and a glass pipe with slime in it that goes down into the pool.
function straw(ctx, d) {
  const { shape: K } = ctx;
  const b = new K.Board();
  const m = K.at(d.x, d.y, d.z);
  b.turned(
    [
      [0, 0],
      [1.25, 0, 0.7],
      [1.32, 0.06, 1],
      [1.3, 0.16, 1],
      [1.12, 0.1],
      [0, 0.06],
    ],
    40,
    {},
  );
  b.turned(
    [
      [0.2, -0.1],
      [0.34, -0.1, 1],
      [0.34, 0.2, 1],
      [0.2, 0.24],
    ],
    20,
    { at: K.at(0, 0.1, -1.36, PI / 2, 0, 0) },
  );
  const q = [
    [0, 0.16, -1.1],
    [0, 0.18, -1.7],
    [0, -0.3, -2.1],
    [0, -2, -2.2],
    [0, -6.4, -2.2],
  ];
  ctx.still(id, [b.take('violet'), tube(K, 'clear', q, 0.24, 14), tube(K, 'slime', q, 0.15, 10)], m);
  ctx.light(id, '#ffb256', 16, [d.x, d.y + 3, d.z + 1], 8);
}

// The west lung behind the dam, seen through the glass. A slab as high as the dam that slides down behind it.
function westSlabs(ctx) {
  const { shape: K } = ctx;
  const slabs = [
    [-21.2, -5.2],
    [5.2, 21.2],
  ].map(([z0, z1]) => {
    const w = z1 - z0;
    const g = ctx.moving(id, [
      face(
        K.skin('slime', 'behind', (u, v) => [0.03 * K.noise(u * 9, v * 9, 1), -v * 11, (0.5 - u) * w], 24, 20),
        10 * 25 + 12,
        [1, 0, 0],
      ),
    ]);
    g.position.set(X - 2.225, 60, Z + (z0 + z1) / 2);
    return g;
  });
  return slabs;
}

// Secrets have their own light.
function secretNook(ctx, d, PANE) {
  const { shape: K } = ctx;
  const b = new K.Board();
  const m = K.at(d.x, d.y, d.z, 0, d.yaw + (d.name === 'niche' ? PI : 0), 0);
  const back = d.name === 'nook' ? -0.4 : -1.4;
  b.box(0, 1.9, back - 0.3, 5, 4, 0.3, { bevel: 0.1 });
  for (const x of [-1, 1]) b.box(x * 2.45, 1.9, back + 0.35, 0.3, 4, 1.4, { bevel: 0.1 });
  b.box(0, 3.95, back + 0.4, 5.4, 0.3, 1.9, { bevel: 0.1 });
  const eave = (u) => [(u - 0.5) * 5.4, 4.1, back + 1.34, 0, 1];
  ctx.still(
    id,
    [
      b.take(PANE),
      melted(K, 'lilac', eave, 5.4, { size: 1.3 }),
      goo(K, eave, 5.4, { at: [0.17, 0.3, 0.86], seed: d.x, size: 1.2 }),
      lathe(
        K,
        'amber',
        [
          [0, -0.3],
          [0.2, -0.25],
          [0.26, 0],
          [0.18, 0.2],
          [0, 0.22],
        ],
        18,
        K.at(0, 3.3, back + 0.5),
      ),
      tube(
        K,
        'steel',
        [
          [0, 3.5, back + 0.5],
          [0, 3.9, back + 0.5],
        ],
        0.03,
      ),
    ],
    m,
  );
  ctx.light(id, '#ffb256', 12, [d.x, d.y + 2.6, d.z], 8);
  const at = (x, z) => {
    const v = new ctx.T.Vector3(x, 0, z).applyMatrix4(m);
    return [v.x, v.y, v.z];
  };
  if (ctx.props) {
    if (d.name === 'nook') {
      ctx.props.stool?.(id, { at: at(-1.4, back + 0.7), yaw: 0.3 });
      ctx.props.lunch?.(id, { at: at(1.4, back + 0.6), yaw: d.yaw - 0.2 });
    } else ctx.props.cleaning?.(id, { at: at(1.4, back + 0.6), yaw: d.yaw + PI });
  }
}

export default function (ctx) {
  const { L, shape: K } = ctx;
  const b = new K.Board();
  const W = L.pools.find((p) => p.name === 'west lung');
  const E = L.pools.find((p) => p.name === 'east lung');
  cage(ctx);
  // No window behind Cobra as one sees him from the dam (deg 297 to 357): his yellow face has plain violet there.
  const PANE = ctx.slime.wet(W);
  brass(ctx);
  panels(ctx, b, PANE, 282, 372, 6, [0, 5]);
  panels(ctx, b, PANE, 176, 258, 6, [1, 4]);
  warmPools(ctx);
  const high = ctx.light(id, '#a6ff2e', 0, [37.5, 61, -134], 17);
  const up = ctx.slime.up(W);
  const mine = (name) => L.decor.filter((d) => d.partId === id && d.name === name);
  for (const d of mine('basket')) basket(ctx, b, d);
  for (const d of mine('straw')) straw(ctx, d);
  const whirls = mine('whirl').map((d) => whirl(ctx, d));
  const spill = ctx.light(id, '#ffae4a', 40, [74.4, 52.4, -140], 12); // a warm strip out of the old door
  const slabs = westSlabs(ctx);
  const board = [
    tideGlass(ctx, X - 1.2, Z - 5.6, E, 49.6, 54.4, 61.5, 64.2),
    tideGlass(ctx, X - 1.2, Z + 5.6, W, 54, 60.8, 61.5, 64.2),
  ];
  for (const d of L.decor) if (d.partId === id && (d.name === 'nook' || d.name === 'niche')) secretNook(ctx, d, PANE);
  if (ctx.props) {
    ctx.props.sign?.(id, { at: [71.2, 55, -129], yaw: 0.35, size: 0.9 });
    ctx.props.cone?.(id, { at: [34.6, 62, -138.4] });
  }
  return {
    tick(dt, time) {
      high.power = 70 * up.value;
      high.at.y = W.y + 1.5;
      for (const f of whirls) f(time);
      spill.on = E.phase === 'low' && !L.flags.drained ? 0.85 + 0.15 * sin(time * 2.3) : 0;
      for (const g of slabs) g.position.y = min(60.9, W.y);
      for (const f of board) f();
    },
  };
}
