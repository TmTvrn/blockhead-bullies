// Pictures of parts 3 and 4: belts of sponge pads, rollers and their frames, the breathing wringer, the log pile, the bully's own press,
// the lift with its chain, wheel and cage, the door half way, the thrown blocks. export const <view name> = (ctx, thing) => ({ tick?(dt, t) }).
// Everything there is many of (drums, pads, gears, lamps, chain links) is instanced: `many(ctx, part, parts, n)` gives { put(i, matrix), hide(i), done() }.

import { TAU, many, pose, share, split, turn } from '../../view/shapes/instanced.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { dripAt, gear, gearParts, lampAt, small, stripes } from '../../view/shapes/fittings.js';
import { blockParts } from '../p4/thrower.js';
import * as T from 'three';

const { PI, sin, cos, abs, max, hypot, round, min } = Math;

const R = 0.88;

const HUB = 0.57;

// a drum: its radius, and how high its middle is over the belt
const R1 = Math.sqrt(1.25 ** 2 + 1.45 ** 2) / 2;

// ---- shapes. A drum lies along z, two metres from hub to hub per unit of `len`.
const LEN = 4.7;

const drumParts = (K) => {
  const board = new K.Board();
  const up = K.at(0, 0, 0, PI / 2, 0, 0);
  const h = LEN / 2;
  const out = [];
  board.turned(
    [
      [0, -h],
      [R - 0.1, -h, 0.5],
      [R - 0.05, -h + 0.04, 1],
      [R - 0.05, h - 0.04, 1],
      [R - 0.1, h, 0.5],
      [0, h],
    ],
    44,
    { at: up },
  );
  out.push({ ...board.take('steel', 'drum'), kind: 'brushed' });
  // Ten bars of rubber: they grip, and they show that it turns.
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU;
    board.box(0, R - 0.035, 0, 0.17, 0.09, LEN - 0.5, { bevel: 0.03, at: K.at(0, 0, 0, 0, 0, a) });
  }
  out.push(board.take('black', 'bars'));
  for (const s of [-1, 1]) {
    board.turned(
      [
        [0, h - 0.02],
        [R + 0.03, h - 0.02, 0.8],
        [R + 0.06, h + 0.02, 1],
        [R + 0.06, h + 0.09, 1],
        [R + 0.02, h + 0.13, 0.7],
        [0.62, h + 0.13],
        [0.58, h + 0.08, 0.4],
        [0.4, h + 0.08, 0.3],
        [0.36, h + 0.15, 1],
        [0.32, h + 0.18, 0.8],
        [0, h + 0.18],
      ],
      22,
      { at: K.at(0, 0, 0, (s * PI) / 2, 0, 0) },
    );
  }
  for (const s of [-1, 1])
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU;
      board.turned(
        [
          [0, 0],
          [0.07, 0],
          [0.07, 0.04, 1],
          [0.05, 0.07, 0.6],
          [0, 0.07],
        ],
        6,
        { at: K.at(sin(a) * 0.49, cos(a) * 0.49, s * (h + 0.08), (s * PI) / 2, 0, 0) },
      );
    }
  out.push(board.take('violet', 'caps'));
  return out;
};

// A sponge roller to climb: soft, orange, dented all over. Steel ones bite, sponge ones do not.
const spongeRoll = (K) => {
  const h = LEN / 2;
  const violetBoard = new K.Board();
  const out = [
    K.skin(
      'foam',
      'roll',
      (u, v) => {
        const a = u * TAU;
        const z = (v - 0.5) * (LEN - 0.1);
        const e = Math.min(1, (h - 0.05 - abs(z)) / 0.16);
        const n = K.noise(cos(a) * 2.2 + 5, sin(a) * 2.2 + 5, z * 1.7);
        const pit = K.noise(cos(a) * 3.4 + 9, sin(a) * 3.4 + 2, z * 2.6 + 4);
        const r =
          (R + 0.03) * (0.86 + 0.14 * Math.sqrt(max(0, 1 - (1 - e) ** 2))) +
          0.05 * (n - 0.5) -
          (0.12 * max(0, pit - 0.66)) / 0.34;
        return [cos(a) * r, sin(a) * r, z];
      },
      40,
      24,
      true,
    ),
  ];
  for (const s of [-1, 1])
    violetBoard.turned(
      [
        [0, h - 0.08],
        [R - 0.06, h - 0.08, 0.8],
        [R - 0.02, h - 0.03, 1],
        [R - 0.02, h + 0.06, 1],
        [R - 0.08, h + 0.1, 0.7],
        [0.4, h + 0.1],
        [0.36, h + 0.16, 1],
        [0, h + 0.18],
      ],
      36,
      { at: K.at(0, 0, 0, (s * PI) / 2, 0, 0) },
    );
  out.push(violetBoard.take('violet'));
  return out;
};

const padParts = (w) => (K) => {
  const g = new RoundedBoxGeometry(0.71, 0.62, w, 1, 0.13);
  const p = g.attributes.position;
  const n = K.noise;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    p.setXYZ(
      i,
      x + 0.03 * (n(y * 4, z * 2.1, 3) - 0.5),
      y + 0.05 * (n(x * 3 + 7, z * 1.7, 1) - 0.5),
      z + 0.07 * (n(x * 4, y * 4, z) - 0.5),
    );
  }
  g.deleteAttribute('uv');
  return [K.own('foam', 'pad', g)];
};

// Goo that is squeezed out at the nip, across the whole belt. It says: here it goes in.
const beadParts = (K) => [
  K.soft(
    'slime',
    'bead',
    (x, y, z) => {
      const e = abs(z) - 2.05;
      const r = 0.14 + 0.07 * K.noise(z * 2.3 + 5, 1, 2) + 0.03 * sin(z * 7);
      return (hypot(x * (1 + 0.3 * sin(z * 3)), y * 1.15, max(0, e)) - r) * 0.8;
    },
    [
      [-0.32, -0.26, -2.35],
      [0.32, 0.26, 2.35],
    ],
    0.1,
  ),
];

const plumeParts = (K) => [
  K.soft(
    'slime',
    'plume',
    (x, y, z) => {
      const h = y / 1.6;
      const bend = 0.45 * h * h;
      const d = hypot(x + bend, z + 0.1 * sin(h * 4)) - (0.24 - 0.15 * h + 0.05 * sin(h * 9));
      let a = y < 1.45 ? d : hypot(x + bend, y - 1.45, z) - 0.1;
      a = K.melt(a, K.ball(x, y, z, -0.52, 1.72, 0.02, 0.15), 0.22);
      a = K.melt(a, K.ball(x, y, z, -0.12, 1.25, 0.16, 0.1), 0.12);
      return max(a, -y - 0.05) * 0.8;
    },
    [
      [-0.85, -0.05, -0.45],
      [0.4, 1.95, 0.45],
    ],
    0.11,
  ),
];

const drum = (ctx, id) => share(ctx, id, 'drum', drumParts, 9);

const bead = (ctx, id) => share(ctx, id, 'bead', beadParts, 7, { shadow: false });

const plume = (ctx, id) => share(ctx, id, 'plume', plumeParts, 8, { shadow: false });

// ---- a belt: pads on a chain, round two end drums, over a violet trough
export const belt = (ctx, t) => {
  const K = ctx.shape;
  const { x: X, y, z } = t.at;
  const id = t.partId;
  const { x0, x1, w, v } = t;
  const r = 0.74;
  const cy = y - 0.32 - r;
  const flat = x1 - x0 - 2 * r + 0.3;
  const a0 = x0 + r - 0.15;
  const a1 = x1 - r + 0.15;
  const loop = 2 * flat + TAU * r;
  const n = round(loop / 0.735);
  const dir = Math.sign(v);
  const board = new K.Board();
  const ball = [X, y - 0.8, z, (x1 - x0) / 2 + 3];
  const pads = many(ctx, id, padParts(w)(K), n, { ball });
  for (const s of [-1, 1]) {
    const e = z + s * (w / 2 + 0.17); // side beams with round ends, feet, idler bolts
    const ring = [];
    for (let i = 0; i <= 10; i++) ring.push([a1 - X + 0.42 * sin((i / 10) * PI), -0.42 * cos((i / 10) * PI)]);
    for (let i = 0; i <= 10; i++) ring.push([a0 - X - 0.42 * sin((i / 10) * PI), 0.42 * cos((i / 10) * PI)]);
    board.plate(ring, -0.1, 0.1, { bevel: 0.035, at: K.at(X, cy, e) });
    board.box(X, cy, e + s * 0.12, flat - 0.6, 0.16, 0.08, { bevel: 0.025 });
    for (let x = a0 + 1; x < a1 - 0.6; x += 2.45)
      board.turned(
        [
          [0, 0],
          [0.13, 0],
          [0.13, 0.05, 1],
          [0.08, 0.09, 0.7],
          [0, 0.09],
        ],
        14,
        { at: K.at(x, cy + 0.24, e + s * 0.1, (s * PI) / 2, 0, 0) },
      );
  }
  ctx.still(id, [board.take('violet')]);
  for (const x of [a0, a1])
    for (const s of [-1, 1]) {
      board.turned(
        [
          [0, 0],
          [0.26, 0],
          [0.26, 0.06, 1],
          [0.2, 0.11, 0.6],
          [0.1, 0.12],
          [0.1, 0.2, 0.8],
          [0, 0.2],
        ],
        24,
        { at: K.at(x, cy, z + s * (w / 2 + 0.27), (s * PI) / 2, 0, 0) },
      );
    }
  for (let x = a0 + 0.9; x < a1 - 0.5; x += 1.5)
    board.hose(
      [
        [x, cy + 0.18, z - w / 2 - 0.1],
        [x, cy + 0.18, z + w / 2 + 0.1],
      ],
      0.1,
      10,
      { steps: 1 },
    );
  ctx.still(id, [board.take('steel')]);
  for (const x of [a0, a1])
    board.turned(
      [
        [0, -w / 2 - 0.04],
        [r - 0.36, -w / 2 - 0.04, 1],
        [r - 0.32, -w / 2, 1],
        [r - 0.32, w / 2, 1],
        [r - 0.36, w / 2 + 0.04, 1],
        [0, w / 2 + 0.04],
      ],
      32,
      { at: K.at(x, cy, z, PI / 2, 0, 0) },
    );
  ctx.still(id, [board.take('black')]);
  const G = gear(ctx, id);
  const g = [G.take(), G.take()];
  // Where it is wrung, goo runs out at both sides and down the beam.
  const wet = [];
  for (const x of t.rollers)
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++)
        wet.push([x - dir * (0.25 + i * 0.32), y - 0.34 - 0.05 * i, z + s * (w / 2 + 0.3), 0.75 - 0.18 * i, 0.09]);
  if (wet.length) dripAt(ctx, id, wet);
  const bumps = t.bumps.length ? many(ctx, id, cushion(K), t.bumps.length, { ball }) : null;
  const box = t.cargo ? many(ctx, id, blockParts(K), 5, { ball }) : null;
  // How flat the sponge is at x: pressed quickly, comes up again slowly.
  const mills = t.rollers.map((q) => ({
    x: q,
    gate: ctx.L.things.find((o) => o.view === 'gatewringer' && abs(o.at.x - q) < 0.1 && abs(o.at.z - z) < 1),
  }));
  const thick = (x) => {
    let k = 1;
    for (const q of mills) {
      const u = (x - q.x) * dir;
      if (u < -1.15 || u > 3.4) continue;
      const e = u < 0 ? 0.4 + 0.6 * (u / 1.15) ** 2 : 0.4 + 0.6 * (u / 3.4) ** 0.7;
      k = min(k, q.gate ? e + (1 - e) * q.gate.open : e);
    }
    return k;
  };
  return {
    tick(dt, time) {
      const run = v * time;
      const HALF = 0.31;
      for (let i = 0; i < n; i++) {
        let s = (((run + (i / n) * loop) % loop) + loop) % loop;
        if (s < flat) {
          const x = a0 + s;
          const k = thick(x);
          pads.put(i, pose(x, y - 2 * HALF - 0.01 + HALF * k, z, 0, 0, 0, 1 + 0.06 * (1 - k), k, 1 + 0.13 * (1 - k)));
        } else if ((s -= flat) < PI * r) {
          const a = s / r;
          pads.put(i, pose(a1 + sin(a) * r, cy + cos(a) * r, z, 0, 0, -a));
        } else if ((s -= PI * r) < flat) pads.put(i, pose(a1 - s, cy - r, z, 0, 0, PI));
        else {
          const a = (s - flat) / r;
          pads.put(i, pose(a0 - sin(a) * r, cy - cos(a) * r, z, 0, 0, PI - a));
        }
      }
      pads.done();
      G.m.put(g[0], pose(a0, cy, z + w / 2 + 0.44, 0, 0, (-v * time) / r));
      G.m.put(g[1], pose(a1, cy, z - w / 2 - 0.44, 0, 0, (-v * time) / r));
      G.m.done();
      if (bumps) {
        t.bumps.forEach((q, i) => {
          const on = q.x > x0 + 0.5 && q.x < x1 - 0.4;
          on
            ? bumps.put(
                i,
                pose(q.x, y - 0.06, z, 0, 0, 0, 1 + 0.25 * (1 - q.h), q.h * (1 + 0.05 * sin(time * 9 + i * 2)), 1),
              )
            : bumps.hide(i);
        });
        bumps.done();
      }
      if (box) {
        for (let i = 0; i < 5; i++) {
          const L = x1 - x0;
          const x = x1 - 0.9 - (((-v * time + i * L * 0.41) % (L * 2.05)) + 0);
          x > x0 + 0.9 ? box.put(i, pose(x, y + 0.24, z + (i % 2 ? 1.25 : -1.3), 0, i * 0.7, 0, 0.5)) : box.hide(i);
        }
        box.done();
      }
    },
  };
};

// A soaked cushion that rides along: fat, orange, goo all over it.
const cushion = (K) => {
  const f = (x, y, z) => {
    const a =
      hypot(x / 0.62, y / 0.46, max(0, abs(z) - 1.25) / 0.55) - 1 + 0.1 * (K.noise(x * 3, y * 3, z * 2.2) - 0.5);
    return a * 0.42;
  };
  return [
    K.soft(
      'foam',
      'cushion',
      (x, y, z) => max(f(x, y, z), -y),
      [
        [-0.72, 0, -1.9],
        [0.72, 0.55, 1.9],
      ],
      0.1,
    ),
    K.soft(
      'slime',
      'coat',
      (x, y, z) => {
        const c = f(x, y, z) - 0.045;
        const low = 0.14 + 0.22 * K.noise(x * 3 + 9, z * 2.6, 4) + 0.12 * sin(z * 5 + x * 3);
        return max(c, (low - y) * 0.7);
      },
      [
        [-0.8, 0, -2],
        [0.8, 0.62, 2],
      ],
      0.085,
    ),
  ];
};

// ---- the frame of a roller: a stout cheek on each side, bearing, gears, lamp
function cheeks(ctx, id, x, y, z, half, { high: tall = 1.75, deep = 1.5, lamps = true } = {}) {
  const K = ctx.shape;
  const board = new K.Board();
  const out = [];
  const low = (s) => (id === 'p3' && s < 0 ? 1.2 : tall); // in part 3 one looks from the north: that side is low
  for (const s of [-1, 1]) {
    const high = low(s);
    const e = z + s * (half + 0.36);
    const arc = [];
    for (let i = 0; i <= 8; i++) {
      const a = (i / 8) * PI;
      arc.push([0.46 * cos(a), high - 0.46 + 0.46 * sin(a)]);
    }
    board.plate(
      [
        [-0.98, -deep],
        [0.98, -deep],
        [0.98, -deep + 0.42],
        [0.62, -0.35],
        [0.56, 0.6],
        ...arc,
        [-0.56, 0.6],
        [-0.62, -0.35],
        [-0.98, -deep + 0.42],
      ],
      -0.17,
      0.17,
      { bevel: 0.05, at: K.at(x, y, e) },
    );
    board.box(x, y - deep + 0.2, e + s * 0.24, 1.7, 0.3, 0.26, { bevel: 0.05 });
    board.box(x, y - 0.62, e + s * 0.22, 0.24, 0.9, 0.2, { bevel: 0.04 });
    ctx.still(id, [board.take('violet')]);
    board.turned(
      [
        [0, 0],
        [0.4, 0, 0.5],
        [0.4, 0.06, 1],
        [0.34, 0.1, 0.8],
        [0.24, 0.11],
        [0.22, 0.2, 1],
        [0, 0.2],
      ],
      32,
      { at: K.at(x, y + HUB, e + s * 0.16, (s * PI) / 2, 0, 0) },
    );
    for (const [q, u] of [
      [-0.72, -deep + 0.24],
      [0.72, -deep + 0.24],
      [0, high - 0.24],
    ])
      board.turned(
        [
          [0, 0],
          [0.085, 0],
          [0.085, 0.04, 1],
          [0.05, 0.08, 0.7],
          [0, 0.08],
        ],
        16,
        { at: K.at(x + q, y + u, e + s * (u < 0 ? 0.36 : 0.16), (s * PI) / 2, 0, 0) },
      );
    out.push(e);
  }
  ctx.still(id, [board.take('steel')]);
  return {
    lamps: lamps ? [-1, 1].map((s) => lampAt(ctx, id, x, y + low(s) + 0.08, z + s * (half + 0.36))) : [],
    e: out,
  };
}

export const wringer = (ctx, t) => {
  const id = t.partId;
  const { x, y, z } = t.at;
  const half = t.wide / 2;
  const D = t.soft ? share(ctx, id, 'roll', spongeRoll, 4) : drum(ctx, id);
  const d = D.take();
  const B = bead(ctx, id);
  const k = B.take();
  const wet = ctx.L.things.some((o) => o.view === 'belt' && o.bumps.length && o.rollers.includes(x) && o.at.z === z);
  const F = wet && plume(ctx, id);
  const f = wet && F.take(4);
  const G = gear(ctx, id);
  const H = small(ctx, id);
  const g = G.take();
  const h = H.take();
  const c = cheeks(ctx, id, x, y, z, half);
  let jolt = 0;
  return {
    tick(dt, time) {
      const a = (t.speed * time) / R;
      const side = z + half + 0.36 + 0.36;
      jolt = max(0, t.ouch * 2);
      const shake = jolt * 0.05 * sin(time * 70);
      D.m.put(d, pose(x, y + HUB + shake, z, 0, 0, t.dir * a, 1, 1, t.wide / LEN - 0.03));
      D.m.done();
      G.m.put(g, pose(x, y + HUB, side, 0, 0, t.dir * a));
      G.m.done();
      H.m.put(h, pose(x + 0.42 * t.dir, y + HUB - 0.7, side, 0, 0, (-t.dir * a * 14) / 9 + 0.2));
      H.m.done();
      B.m.put(
        k,
        pose(
          x - t.dir * 0.52,
          y - 0.02 + 0.03 * sin(time * 5),
          z,
          0,
          0,
          t.dir * time * 1.5,
          1 + 0.18 * sin(time * 3.1) + t.near * 0.35,
          1 + 0.15 * sin(time * 4.3),
          1,
        ),
      );
      B.m.done();
      if (wet) {
        const q = t.squirt > 0 ? sin(min(1, (0.62 - t.squirt) / 0.62) * PI) ** 0.6 : 0;
        for (let i = 0; i < 4; i++)
          q
            ? F.m.put(
                f + i,
                pose(
                  x - t.dir * 0.45,
                  y + 0.3,
                  z + (i - 1.5) * 1.12,
                  0,
                  (t.dir > 0 ? 0 : PI) + (i - 1.5) * 0.3,
                  0,
                  1 + 0.2 * q,
                  q * (1.35 + 0.22 * sin(i * 2.3)),
                  1 + 0.2 * q,
                ),
              )
            : F.m.hide(f + i);
        F.m.done();
      }
      const on = t.near < 0.35 || calmOr(ctx, time, 9);
      c.lamps[0]?.set(on);
      c.lamps[1]?.set(on);
    },
  };
};

const calmOr = (ctx, time, f) => ctx.calm || sin(time * f * 2) > -0.1;

// ---- the wringer that opens and closes: a portal, the drum hangs in a yoke on two pistons
export const gatewringer = (ctx, t) => {
  const K = ctx.shape;
  const id = t.partId;
  const { x, y, z } = t.at;
  const half = t.wide / 2;
  const board = new K.Board();
  const D = drum(ctx, id);
  const d = D.take();
  const B = bead(ctx, id);
  const k = B.take();
  const G = gear(ctx, id);
  const g = G.take();
  const H = small(ctx, id);
  const h = H.take();
  for (const s of [-1, 1]) {
    const e = z + s * (half + 0.42);
    board.box(x, y + 5.55, e, 1.6, 1.5, 0.5, { bevel: 0.07 });
    if (s < 0) continue; // it hangs from its far side only: from the north one sees right under it
    for (const q of [-1, 1]) {
      board.box(x + q * 0.72, y + 2.3, e, 0.26, 7.8, 0.5, { bevel: 0.07 });
      board.box(x + q * 0.72, y + 5.1, e + 0.1, 0.36, 2.6, 0.7, { bevel: 0.09 });
    }
    board.box(x, y - 0.75, e, 1.5, 1.3, 0.5, { bevel: 0.07 });
    board.box(x, y - 1.35, e, 2.1, 0.5, 0.8, { bevel: 0.07 });
  }
  // The box on top is hollow: the yoke goes up into it.
  for (const s of [-1, 1]) board.box(x + s * 0.72, y + 5.45, z, 0.22, 1.5, t.wide + 1.3, { bevel: 0.06 });
  board.box(x, y + 6.3, z, 1.8, 0.36, t.wide + 1.7, { bevel: 0.08 });
  ctx.still(id, [board.take('violet')]);
  for (const s of [-1, 1]) {
    ctx.still(id, stripes(K, t.wide - 0.3, 0.34, K.at(x + s * 0.86, y + 4.98, z, 0, (s * PI) / 2, 0)));
    for (const e of [-1.4, 1.4])
      board.turned(
        [
          [0, 0],
          [0.34, 0, 0.5],
          [0.36, 0.05, 1],
          [0.36, 0.7, 1],
          [0.3, 0.78, 0.7],
          [0.14, 0.8],
          [0.12, 0.95, 0.7],
          [0, 0.95],
        ],
        28,
        { at: K.at(x, y + 6.45, z + e) },
      );
  }
  ctx.still(id, [board.take('black')]);
  for (const s of [-1, 1])
    for (const [q, u] of s < 0
      ? [
          [-0.4, 5.55],
          [0.4, 5.55],
        ]
      : [
          [-0.72, 0.9],
          [0.72, 0.9],
          [-0.72, 2.4],
          [0.72, 2.4],
          [0, 5.55],
          [0, -0.7],
        ])
      board.turned(
        [
          [0, 0],
          [0.09, 0],
          [0.09, 0.04, 1],
          [0.05, 0.08, 0.7],
          [0, 0.08],
        ],
        16,
        { at: K.at(x + q, y + u, z + s * (half + 0.67), (s * PI) / 2, 0, 0) },
      );
  for (const s of [1]) board.box(x, y + 2.3, z + s * (half + 0.14), 0.34, 4.9, 0.07, { bevel: 0.02 });
  ctx.still(id, [board.take('steel')]); // rails
  const Y = share(
    ctx,
    id,
    'yoke' + t.wide,
    () => {
      board.box(0, 1.42, 0, 1.02, 0.74, t.wide - 0.35, { bevel: 0.07 });
      for (const s of [-1, 1]) board.box(0, 0.5, s * (half - 0.06), 0.62, 1.7, 0.16, { bevel: 0.05 });
      const v = board.take('violet');
      for (const e of [-1.4, 1.4])
        board.turned(
          [
            [0.17, 1.7],
            [0.17, 5.4],
          ],
          20,
          { at: K.at(0, 0, e) },
        );
      return [v, board.take('steel')];
    },
    4,
  );
  const yoke = Y.take();
  const lamps = [-1, 1].flatMap((s) =>
    [-1, 1].map((e) =>
      lampAt(
        ctx,
        id,
        x + s * (e < 0 ? 0.85 : 0.87),
        y + (e < 0 ? 5.6 : 3.05),
        z + e * (half + (e < 0 ? 0.2 : 0.42)),
        0,
        (-s * PI) / 2,
      ),
    ),
  );
  const l = ctx.light(id, '#ff9a2e', 26, [x, y + 3.4, z], 11);
  return {
    tick(dt, time) {
      const up = t.solid.top - 1.45;
      const a = (t.speed * time) / R;
      const shake = t.ouch * 0.08 * sin(time * 70);
      Y.m.put(yoke, pose(x, up + HUB - 0.55 + shake, z));
      Y.m.done();
      D.m.put(d, pose(x, up + HUB + shake, z, 0, 0, t.dir * a, 1, 1, t.wide / LEN - 0.09));
      D.m.done();
      G.m.put(g, pose(x, y + 2.4, z + half + 0.82, 0, 0, t.dir * a));
      G.m.done();
      H.m.put(h, pose(x + 0.45, y + 1.72, z + half + 0.82, 0, 0, (-t.dir * a * 14) / 9));
      H.m.done();
      t.open < 0.1
        ? B.m.put(
            k,
            pose(
              x - t.dir * 0.52,
              y - 0.02,
              z,
              0,
              0,
              t.dir * time * 1.5,
              1.1 + 0.18 * sin(time * 3.1),
              1 + 0.15 * sin(time * 4.3),
              1,
            ),
          )
        : B.m.hide(k);
      B.m.done();
      const on = t.warn ? calmOr(ctx, time, 7) : t.open < 0.5;
      for (const q of lamps) q.set(on);
      l.on = on ? 1 : 0.12;
    },
  };
};

// ---- the log pile: three drums between two stepped cheeks, their gears mesh
export const log = (ctx, t) => {
  const K = ctx.shape;
  const id = t.partId;
  const { x, y, z } = t.at;
  const half = t.wide / 2;
  const D = share(ctx, id, 'roll', spongeRoll, 4);
  const d = D.take();
  const W = share(ctx, id, 'wheel', gearParts(18, R1, 0.2, 'violet'), 6);
  const w = W.take(2);
  const cy = y - R;
  if (t.i === 0) {
    const board = new K.Board();
    const dz = 1.25;
    const dy = 1.45;
    const y0 = y - 1.45;
    for (const s of [-1, 1]) {
      const e = x + s * (half + 0.3);
      const at = K.at(e, y0, z, 0, -PI / 2, 0);
      const step = [
        [-0.75, 0],
        [dz * 2 + 1.5, 0],
        [dz * 2 + 1.5, dy * 2 + 1.25],
        [dz * 2 - 0.45, dy * 2 + 1.25],
        [dz * 2 - 0.75, dy + 1.2],
        [dz - 0.45, dy + 1.2],
        [dz - 0.75, 1.2],
        [-0.45, 1.2],
      ].map(([u, v]) => [-u + 0, v]);
      void at;
      board.plate(step.map(([u, v]) => [-u, v]).reverse(), -0.14, 0.14, {
        bevel: 0.05,
        at: K.at(e, y0, z, 0, -PI / 2, 0),
      });
      board.box(e, y0 + 0.12, z + dz, 0.5, 0.24, 4.3, { bevel: 0.05 });
    }
    ctx.still(id, [board.take('violet')]);
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++)
        board.turned(
          [
            [0, 0],
            [0.26, 0],
            [0.26, 0.28, 1],
            [0.2, 0.34, 0.7],
            [0, 0.34],
          ],
          24,
          { at: K.at(x + s * (half + 0.42), y0 + 1.45 - R + dy * i, z + dz * i, 0, 0, (-s * PI) / 2) },
        );
    ctx.still(id, [board.take('steel')]);
    for (const s of [-1, 1]) lampAt(ctx, id, x + s * (half + 0.3), y0 + dy * 2 + 1.34, z + dz * 2.6);
    ctx.light(id, '#ffa040', 22, [x, y0 + 5.6, z + 1], 11);
  }
  // Phases so that tooth meets gap up the pile, for one direction of turning after the other.
  const N = 18;
  const up = Math.atan2(1.45, 1.25);
  const phase = [0, 0.5, 0][t.i] * (TAU / N);
  return {
    tick(dt, time) {
      const a = (t.v * time) / R;
      D.m.put(d, pose(x, cy, z, 0, PI / 2, a, 1, 1, t.wide / LEN - 0.02, 'YXZ'));
      D.m.done();
      for (const s of [-1, 1])
        W.m.put(w + (s > 0 ? 1 : 0), pose(x + s * (half + 0.66), cy, z, 0, PI / 2, a + up + phase, 1, 1, 1, 'YXZ'));
      W.m.done();
    },
  };
};

// ---- the low tunnel of the return belt
export const tunnel = (ctx, t) => {
  const K = ctx.shape;
  const id = t.partId;
  const { x, y, z } = t.at;
  const board = new K.Board();
  const arch = [
    [-2.95, -1.8],
    [-2.95, 4.6],
    [-2.4, 5.1],
    [2.4, 5.1],
    [2.95, 4.6],
    [2.95, -1.8],
    [2.35, -1.8],
    [2.35, 1.05],
    [2, 1.62],
    [-2, 1.62],
    [-2.35, 1.05],
    [-2.35, -1.8],
  ].reverse();
  board.plate(arch, -1.2, 1.2, { bevel: 0.09, at: K.at(x, y, z, 0, PI / 2, 0) });
  ctx.still(id, [board.take('violet')]);
  for (const s of [-1, 1]) {
    ctx.still(id, stripes(K, 4.3, 0.36, K.at(x + s * 1.24, y + 1.98, z, 0, (s * PI) / 2, 0)));
    ctx.set(id, 'lever-hatch', { at: [x + s * 1.24, y + 2.5, z - 1], yaw: (s * PI) / 2, size: 1.15 });
    ctx.set(id, 'gauge', { at: [x + s * 1.24, y + 2.6, z + 1], yaw: (s * PI) / 2, size: 1.25 });
  }
  const flap = many(
    ctx,
    id,
    (() => {
      board.box(0, -0.62, 0, 0.05, 1.24, 0.5, { bevel: 0.02 });
      return [board.take('black')];
    })(),
    16,
  );
  return {
    tick(dt, time) {
      for (let i = 0; i < 16; i++) {
        const s = i < 8 ? -1 : 1;
        const q = i % 8;
        flap.put(i, pose(x + s * 1.02, y + 1.6, z + (q - 3.5) * 0.53, 0, 0, -0.75 + 0.16 * sin(time * 7 + i * 1.9)));
      }
      flap.done();
    },
  };
};

// ---- somebody's own press. What goes in comes out flat, and does not mind much.
export const flatpress = (real, t) => {
  // turned: the whole machine a quarter round, so that things go through it to +z
  const id = t.partId;
  const W = t.turned
    ? new T.Matrix4()
        .makeTranslation(t.at.x, t.at.y, t.at.z)
        .multiply(new T.Matrix4().makeRotationY(-PI / 2))
        .multiply(new T.Matrix4().makeTranslation(-t.at.x, -t.at.y, -t.at.z))
    : new T.Matrix4();
  const at = (m) => m.premultiply(W);
  const ctx = Object.create(real, { still: { value: (i, parts) => real.still(i, parts, W) } });
  const { x, y, z } = t.at;
  const half = t.wide / 2;
  const K = ctx.shape;
  const D = drum(real, id);
  const d = D.take();
  const G = gear(real, id);
  const g = G.take();
  const H = small(real, id);
  const h = H.take();
  const steelBoard = new K.Board();
  cheeks(ctx, id, x, y, z, half, { high: 2, deep: 0.02, lamps: false });
  t.always = true;
  steelBoard.box(x + 1.15, y + 0.06, z, 1.7, 0.12, t.wide, { bevel: 0.03 });
  steelBoard.block(
    [
      [-1.55, 0],
      [-0.45, 0],
      [-0.45, 0.1],
      [-1.55, 0.02],
    ].flatMap(([u, v]) => [-half, half].map((e) => [x + u, y + v, z + e])),
    { bevel: 0.01 },
  );
  ctx.still(id, [steelBoard.take('steel')]);
  ctx.still(id, stripes(K, t.wide - 0.2, 0.3, K.at(x - 1.85, y + 0.015, z, -PI / 2, 0, PI / 2)));
  let last = null;
  let base = 1;
  const flat = (f, th, lie, bend, squash = 1) => {
    const m = ctx.crew?.bodyFor?.(f);
    if (last && last !== m) {
      last.root.scale.setScalar(base);
      last.root.rotation.order = 'XYZ';
      last = null;
    }
    if (!m) return;
    if (!last) {
      last = m;
      base = m.root.scale.x;
    }
    const r = m.root;
    r.rotation.order = 'YXZ';
    r.rotation.set(-lie * 1.5 + bend, f.yaw, bend * 0.5);
    r.scale.set(base * (1 + 0.16 * (1 - th)), base * (1 + 0.22 * (1 - th)) * squash, base * th);
    r.position.y += 0.12 * lie;
  };
  let help = null;
  let mate = null;
  return {
    tick(dt, time) {
      const a = ((t.busy ? 5 : t.speed) * time) / R;
      const sh = (t.ouch + t.busy * 0.6) * 0.06 * sin(time * 70);
      const sc = t.wide / LEN;
      D.m.put(d, at(pose(x, y + HUB + sh + t.busy * 0.1, z, 0, 0, a, 1, 1, sc - 0.04)));
      D.m.done();
      G.m.put(g, at(pose(x, y + HUB, z + half + 0.72, 0, 0, a)));
      G.m.done();
      H.m.put(h, at(pose(x + 0.42, y + HUB - 0.33, z + half + 0.72, 0, 0, (-a * 14) / 9, 0.6)));
      H.m.done();
      if (t.foe) {
        const v = t.through;
        const up = max(0, min(1, (t.t - 1.5) / 0.5));
        const spring = up < 1 ? up * up * (3 - 2 * up) : 1;
        const thin = 0.075 + (1 - 0.075) * (1 - min(1, max(0, v * 1.6)));
        flat(t.foe, thin, min(1, v * 2.2) * (1 - spring), t.sway, 1 + 0.08 * sin(time * 9) * (1 - spring));
      } else if (last) flat(null, 1, 0, 0);
      // The same fellow later on, still flat.
      help ??= ctx.L.foes.find((f) => f.id === 'helper-punchy3') ?? false;
      const on = help && help.here && ctx.L.flags.survivors?.punchy3?.flat ? ctx.crew?.bodyFor?.(help) : null;
      if (mate && mate.m !== on) {
        mate.m.root.scale.setScalar(mate.s);
        mate = null;
      }
      if (on) {
        mate ??= { m: on, s: on.root.scale.x };
        on.root.scale.set(mate.s * 1.14, mate.s * 1.2, mate.s * 0.08);
        on.root.rotation.z = 0.09 * sin(time * 2.3);
      }
    },
  };
};

export const dial = (ctx, t) => {
  const n = split(ctx, t.partId, 'gauge', [t.at.x, t.at.y, t.at.z], t.yaw, 1.15);
  return {
    tick(dt, time) {
      if (n.needle) turn(n.needle, -t.a * 1.5 + 0.05 * sin(time * 13));
    },
  };
};
