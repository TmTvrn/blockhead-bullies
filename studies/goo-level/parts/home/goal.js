// The goal: an old round pressure door, in sight from the first second.
import * as T from 'three';
import { makeParty } from './party.js';
import { lathe, bolts, brass, face, smooth } from '../../view/shapes/melted.js';

const { sin, cos, PI, max, min, floor, atan2 } = Math;

const id = 'p1';
const MIDDLE = 2.25;
const GLASS_HIGH = 3.4;
const HALF_LEAF = 2.3;
const GREEN = new T.Color('#7fd400');
const WARM = new T.Color('#ffc46a');

// Wall piece, thick ring, inner ring, tongue, two hoses and a step.
function frameOf(ctx, mid, at) {
  const { shape: K } = ctx;
  const b = new K.Board();
  const q = PI / 2;
  b.turned(
    [
      [2.15, -2.4],
      [3.3, -2.4],
      [3.3, -0.1, 0.8],
      [3.15, 0.08, 1],
      [2.95, 0.12, 0.6],
      [2.15, 0.12],
    ],
    72,
    { at: mid },
  );
  ctx.still(id, [b.take('violet')], at);
  b.turned(
    [
      [2.02, -1.6],
      [2.4, -1.6],
      [2.4, 0.1],
      [2.72, 0.14, 1],
      [2.78, 0.26, 1],
      [2.72, 0.42, 1],
      [2.36, 0.5, 1],
      [2.1, 0.44, 1],
      [2.02, 0.3, 0.7],
    ],
    72,
    { at: mid },
  );
  ctx.still(
    id,
    [
      b.take('brass'),
      ...bolts(
        K,
        Array.from({ length: 16 }, (_, i) => {
          const a = ((i + 0.5) / 16) * 2 * PI;
          return K.at(2.55 * sin(a), MIDDLE + 2.55 * cos(a), 0.44, q, 0, 0);
        }),
        0.14,
      ),
    ],
    at,
  );
  b.hose(
    [
      [-3, 0.6, -0.5],
      [-3.7, 1, -0.4],
      [-3.8, 2.6, -0.5],
      [-3.3, 4.2, -0.6],
      [-2.3, 5, -0.8],
    ],
    0.22,
    16,
    { steps: 24 },
  );
  ctx.still(id, [b.take('black')], at);
  b.box(0, -0.06, 1.2, 3, 0.2, 2.2, { bevel: 0.05 });
  ctx.still(id, [b.take('steel')], at);
  b.box(0, 0.02, 0.1, 3.2, 0.24, 0.5, { bevel: 0.06 });
  ctx.still(id, [b.take('brass')], at);
}

// A lantern on a post.
function lantern(ctx, x, at) {
  const { shape: K } = ctx;
  const b = new K.Board();
  b.turned(
    [
      [0, 0],
      [0.4, 0, 0.7],
      [0.4, 0.14, 1],
      [0.12, 0.24],
      [0.1, 2.1],
      [0.3, 2.2, 1],
      [0.3, 2.3, 1],
      [0, 2.32],
    ],
    24,
    { at: K.at(x, 0, 1.6) },
  );
  b.turned(
    [
      [0, 2.98],
      [0.4, 2.98, 1],
      [0.36, 3.1, 0.8],
      [0.1, 3.3, 0.6],
      [0.08, 3.42],
      [0, 3.44],
    ],
    24,
    { at: K.at(x, 0, 1.6) },
  );
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * 2 * PI;
    b.box(x + 0.26 * sin(a), 2.64, 1.6 + 0.26 * cos(a), 0.05, 0.72, 0.05, { bevel: 0.01 });
  }
  ctx.still(
    id,
    [
      b.take('brass'),
      lathe(
        K,
        'amber',
        [
          [0, 2.34],
          [0.2, 2.36],
          [0.24, 2.6],
          [0.2, 2.9],
          [0, 2.94],
        ],
        20,
        K.at(x, 0, 1.6),
      ),
    ],
    at,
  );
}

// The glass beside it: as full as the lab. When it is empty, the door opens.
function levelGlass(ctx, at) {
  const { shape: K } = ctx;
  const b = new K.Board();
  const gx = 3.45;
  b.turned(
    [
      [0, 0.02],
      [0.62, 0.02, 0.6],
      [0.62, 0.3, 1],
      [0.5, 0.42, 1],
      [0.38, 0.44],
    ],
    32,
    { at: K.at(gx, 0, 0.1) },
  );
  b.turned(
    [
      [0.38, GLASS_HIGH + 0.4],
      [0.5, GLASS_HIGH + 0.42, 1],
      [0.56, GLASS_HIGH + 0.7, 1],
      [0.3, GLASS_HIGH + 0.95, 0.8],
      [0, GLASS_HIGH + 1],
    ],
    32,
    { at: K.at(gx, 0, 0.1) },
  );
  ctx.still(
    id,
    [
      b.take('violet'),
      lathe(
        K,
        'clear',
        [
          [0.41, 0.42],
          [0.41, GLASS_HIGH + 0.44],
        ],
        36,
        K.at(gx, 0, 0.1),
      ),
    ],
    at,
  );
  for (let i = 0; i < 5; i++)
    b.turned(
      [
        [0.4, -0.035],
        [0.45, -0.03, 1],
        [0.45, 0.03, 1],
        [0.4, 0.035],
      ],
      30,
      { at: K.at(gx, 0.9 + i * 0.68, 0.1) },
    );
  ctx.still(id, [b.take('brass')], at);
  b.hose(
    [
      [gx, GLASS_HIGH + 1, 0.1],
      [gx, GLASS_HIGH + 1.5, 0],
      [gx - 0.6, GLASS_HIGH + 1.9, -0.3],
      [1.6, 5.1, -0.8],
    ],
    0.14,
    12,
    { steps: 16 },
  );
  ctx.still(id, [b.take('violet')], at);
  const fill = ctx.moving(id, [
    lathe(
      K,
      'slime',
      [
        [0, 0],
        [0.37, 0],
        [0.37, 0.96, 0.6],
        [0.33, 1, 1],
        [0, 1],
      ],
      28,
    ),
  ]);
  fill.position.set(gx, 0.42, 0.1).applyMatrix4(at);
  return fill;
}

// Behind it: a warm tunnel, bright at its end.
function tunnel(ctx, at) {
  const { shape: K } = ctx;
  const q = PI / 2;
  ctx.still(
    id,
    [
      face(
        K.skin(
          'cream',
          'tunnel',
          (u, v) => {
            const a = u * 2 * PI;
            const r = 2.06 - 0.1 * v + 0.05 * (floor(v * 5.999) % 2);
            return [r * sin(a), MIDDLE + r * cos(a), -0.2 - 3.4 * v];
          },
          48,
          12,
          true,
        ),
        5 * 49,
        [0, -1, 0],
      ),
      lathe(
        K,
        'amber',
        [
          [0, 0],
          [1.9, 0],
          [1.9, 0.05],
          [0, 0.05],
        ],
        48,
        K.at(0, MIDDLE, -3.6, q, 0, 0),
      ),
    ],
    at,
  );
}

// The leaf: domed, with a little wheel.
function leafFront(ctx) {
  const { shape: K } = ctx;
  const b = new K.Board();
  const q = PI / 2;
  const leaf = [];
  b.turned(
    [
      [0, -0.1],
      [1.9, -0.1, 0.7],
      [2.05, 0, 1],
      [2.05, 0.2, 1],
      [1.85, 0.32, 1],
      [1.32, 0.42, 0.4],
      [1.3, 0.1],
    ],
    64,
    { at: K.at(HALF_LEAF, 0, 0, q, 0, 0) },
  );
  leaf.push(b.take('violet'));
  b.turned(
    [
      [1.02, 0.3],
      [1.02, 0.5, 1],
      [1.34, 0.52, 1],
      [1.4, 0.38, 1],
    ],
    56,
    { at: K.at(HALF_LEAF, 0, 0, q, 0, 0) },
  );
  b.turned(
    [
      [1.45, 0.38],
      [1.5, 0.5, 1],
      [1.7, 0.46, 1],
      [1.76, 0.3],
    ],
    64,
    { at: K.at(HALF_LEAF, 0, 0, q, 0, 0) },
  );
  for (let i = 0; i < 3; i++)
    b.box(0, 0, 0.62, 2.1, 0.13, 0.12, { bevel: 0.03, at: K.at(HALF_LEAF, 0, 0, 0, 0, (i * PI) / 3) });
  b.turned(
    [
      [0.44, 0.62, 1],
      [0.6, 0.62, 1],
      [0.6, 0.8, 1],
      [0.44, 0.8, 1],
      [0.44, 0.62, 1],
    ],
    40,
    { at: K.at(HALF_LEAF, 0, 0, q, 0, 0) },
  );
  b.turned(
    [
      [0, 0.5],
      [0.2, 0.5],
      [0.2, 0.86, 1],
      [0, 0.9],
    ],
    20,
    { at: K.at(HALF_LEAF, 0, 0, q, 0, 0) },
  );
  for (const y of [-0.8, 0.8]) b.box(0.3, y, 0.1, 1.1, 0.34, 0.24, { bevel: 0.06 });
  leaf.push(
    b.take('brass'),
    ...bolts(
      K,
      Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * 2 * PI;
        return K.at(HALF_LEAF + 1.92 * sin(a), 1.92 * cos(a), 0.24, q, 0, 0);
      }),
      0.1,
    ),
  );
  return leaf;
}

function leafBack(ctx, leaf) {
  const { shape: K } = ctx;
  const q = PI / 2;
  const b = new K.Board();
  const back = K.at(HALF_LEAF, 0, -0.1, -q, 0, 0);
  b.turned(
    [
      [1.42, 0],
      [1.44, 0.1, 1],
      [1.66, 0.1, 1],
      [1.68, 0],
    ],
    48,
    { at: back },
  );
  b.turned(
    [
      [0, 0.14],
      [0.5, 0.13, 0.7],
      [0.56, 0.08, 1],
      [0.56, 0],
    ],
    36,
    { at: back },
  );
  leaf.push(b.take('brass'));
  for (let i = 0; i < 6; i++)
    b.box(0, 0.98, 0, 0.26, 0.9, 0.12, { bevel: 0.04, at: K.at(HALF_LEAF, 0, -0.12, 0, 0, (i * PI) / 3) });
  leaf.push(b.take('violet'));
}

// Everything here belongs to part 1 (it is beside the start), so what stands still is joined with the rest of the level.
export const goal = (ctx, t) => {
  brass(ctx);
  const { shape: K } = ctx;
  const q = PI / 2;
  const at = K.at(t.at.x, t.at.y, t.at.z, 0, t.yaw, 0);
  const mid = K.at(0, MIDDLE, 0, q, 0, 0);
  frameOf(ctx, mid, at);
  for (const x of [-3.7, 3.7]) lantern(ctx, x, at);
  const fill = levelGlass(ctx, at);
  tunnel(ctx, at);
  const leaf = leafFront(ctx);
  const pane = ctx.moving(id, [
    lathe(
      K,
      'lamp',
      [
        [1.31, 0.3],
        [0, 0.3],
      ],
      40,
      K.at(HALF_LEAF, 0, 0, q, 0, 0),
    ),
  ]);
  const glow = (pane.children[0].material = pane.children[0].material.clone());
  pane.traverse((o) => {
    if (o.isMesh) o.castShadow = false;
  });
  leafBack(ctx, leaf);
  const hinge = new T.Group();
  hinge.applyMatrix4(at.clone().multiply(K.at(-HALF_LEAF, MIDDLE, 0.45)));
  const g = ctx.moving(id, leaf);
  ctx.group(id).add(hinge);
  hinge.add(g, pane);
  const l = ctx.light(id, '#ffc15a', 0, [t.at.x + 3 * sin(t.yaw), t.at.y + 2.4, t.at.z + 3 * cos(t.yaw)], 18);
  const lg = ctx.light(id, '#a4ff3a', 9, [t.at.x + 1.8 * sin(t.yaw), t.at.y + 1.6, t.at.z + 1.8 * cos(t.yaw)], 9);
  const party = makeParty(ctx, t);
  return {
    tick(dt, time) {
      const { open: o, knock: kn } = t; // struck, it trembles; opening, it first gives way inwards, then flies open and trembles once more
      const swing =
        kn > 0
          ? 0.03 * sin(kn * 50) * kn
          : o < 0.35
            ? -0.06 * sin((o / 0.35) * PI)
            : 1.02 * smooth((o - 0.35) / 0.55) + 0.06 * sin(min(1, max(0, (o - 0.8) / 0.2)) * PI);
      hinge.rotation.y = atan2(sin(t.yaw), cos(t.yaw)) - swing * 1.95;
      const f = max(0.001, t.full);
      fill.visible = f > 0.01;
      fill.scale.set(1, GLASS_HIGH * 0.9 * f + 0.02 * sin(time * 2), 1);
      const c = glow.color.copy(GREEN).lerp(WARM, 1 - f);
      c.multiplyScalar(0.75 + 0.2 * sin(time * 2.1));
      lg.on = f * (0.8 + 0.2 * sin(time * 2.1));
      l.power = 70 * smooth(o) * (0.9 + 0.1 * sin(time * 7));
      party.tick();
    },
  };
};
