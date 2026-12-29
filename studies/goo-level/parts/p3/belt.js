// A belt of sponge pads on a chain round two end drums. The pads are pressed flat under its rollers; cushions or crates may ride along.

import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { dripAt, gear } from '../../view/shapes/fittings.js';
import { TAU, many, pose } from '../../view/shapes/instanced.js';
import { blockParts } from '../shared/block.js';

const { PI, sin, cos, abs, max, hypot, round, min } = Math;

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

// How the pads run: the radius at both ends, the height of the drums, the length on top, the ends, once round.
function trackOf(t) {
  const { y } = t.at;
  const { x1, x0 } = t;
  const r = 0.74;
  const cy = y - 0.32 - r;
  const flat = x1 - x0 - 2 * r + 0.3;
  const a0 = x0 + r - 0.15;
  const a1 = x1 - r + 0.15;
  const loop = 2 * flat + TAU * r;
  return { loop, cy, flat, a1, a0, r };
}

// Side beams with round ends, feet and idler bolts, the end drums, and the rollers the pads run over.
function beltFrame(ctx, t) {
  const id = t.partId;
  const K = ctx.shape;
  const board = new K.Board();
  const { z, x: X } = t.at;
  const { w } = t;
  const { cy, flat, a1, a0, r } = trackOf(t);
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
}

// Where it is wrung, goo runs out at both sides and down the beam.
function wetBeam(ctx, t, dir) {
  const id = t.partId;
  const { y, z } = t.at;
  const { w } = t;
  const wet = [];
  for (const x of t.rollers)
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++)
        wet.push([x - dir * (0.25 + i * 0.32), y - 0.34 - 0.05 * i, z + s * (w / 2 + 0.3), 0.75 - 0.18 * i, 0.09]);
  if (wet.length) dripAt(ctx, id, wet);
}

// How flat the sponge is at x: pressed quickly, comes up again slowly.
function squeezeAlong(ctx, t, dir) {
  const { z } = t.at;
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
  return thick;
}

// Cushions that ride along, flat where they were stamped or wrung.
function ridingBumps(t, bumps, time) {
  const { x0, x1 } = t;
  const { y, z } = t.at;
  if (bumps) {
    t.bumps.forEach((q, i) => {
      const on = q.x > x0 + 0.5 && q.x < x1 - 0.4;
      if (on)
        bumps.put(
          i,
          pose(q.x, y - 0.06, z, 0, 0, 0, 1 + 0.25 * (1 - q.h), q.h * (1 + 0.05 * sin(time * 9 + i * 2)), 1),
        );
      else bumps.hide(i);
    });
    bumps.done();
  }
}

// The return belt brings back crates.
function ridingCargo(t, box, time) {
  const { x1, x0, v } = t;
  const { y, z } = t.at;
  if (box) {
    for (let i = 0; i < 5; i++) {
      const L = x1 - x0;
      const x = x1 - 0.9 - (((-v * time + i * L * 0.41) % (L * 2.05)) + 0);
      if (x > x0 + 0.9) box.put(i, pose(x, y + 0.24, z + (i % 2 ? 1.25 : -1.3), 0, i * 0.7, 0, 0.5));
      else box.hide(i);
    }
    box.done();
  }
}

// The pads on their way: along the top, round one drum, back below, round the other.
function circulate(t, time, pads, thick) {
  const { v } = t;
  const { loop, flat, r, a1, cy, a0 } = trackOf(t);
  const n = round(loop / 0.735);
  const { z, y } = t.at;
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
}

export const belt = (ctx, t) => {
  const K = ctx.shape;
  const { x: X, y, z } = t.at;
  const id = t.partId;
  const { x0, x1, w, v } = t;
  const { loop, cy, a1, a0, r } = trackOf(t);
  const n = round(loop / 0.735);
  const dir = Math.sign(v);
  const ball = [X, y - 0.8, z, (x1 - x0) / 2 + 3];
  const pads = many(ctx, id, padParts(w)(K), n, { ball });
  beltFrame(ctx, t);
  const G = gear(ctx, id);
  const g = [G.take(), G.take()];
  // Where it is wrung, goo runs out at both sides and down the beam.
  wetBeam(ctx, t, dir);
  const bumps = t.bumps.length ? many(ctx, id, cushion(K), t.bumps.length, { ball }) : null;
  const box = t.cargo ? many(ctx, id, blockParts(K), 5, { ball }) : null;
  const thick = squeezeAlong(ctx, t, dir);
  return {
    tick(dt, time) {
      circulate(t, time, pads, thick);
      G.m.put(g[0], pose(a0, cy, z + w / 2 + 0.44, 0, 0, (-v * time) / r));
      G.m.put(g[1], pose(a1, cy, z - w / 2 - 0.44, 0, 0, (-v * time) / r));
      G.m.done();
      ridingBumps(t, bumps, time);
      ridingCargo(t, box, time);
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
