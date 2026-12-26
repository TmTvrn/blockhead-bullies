// Pictures of parts 3 and 4: belts of sponge pads, rollers and their frames, the breathing wringer, the log pile, the bully's own press,
// the lift with its chain, wheel and cage, the door half way, the thrown blocks. export const <view name> = (ctx, thing) => ({ tick?(dt, t) }).
// Everything there is many of (drums, pads, gears, lamps, chain links) is instanced: `many(ctx, part, parts, n)` gives { put(i, matrix), hide(i), done() }.

import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { brass } from '../../view/shapes/melted.js';
import { TAU, many, pose } from '../../view/shapes/instanced.js';
import * as T from 'three';
import { lampAt } from '../../view/shapes/fittings.js';

const { min, abs, max, cos, sin, PI, atan2, exp, floor, round } = Math;

export const blockParts = (K) => {
  const g = new RoundedBoxGeometry(1.34, 1.1, 1.34, 4, 0.2),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)],
      k = 1 + 0.05 * (K.noise(x * 2.4 + 3, y * 2.4, z * 2.4) - 0.5);
    p.setXYZ(i, x * k, y * k, z * k);
  }
  g.deleteAttribute('uv');
  return [K.own('foam', 'block', g)];
};

// The roll of sponge that swells up along the edge of the thrower's deck.
export const edgeroll = (ctx, t) => {
  brass(ctx);
  const K = ctx.shape,
    b = new K.Board(),
    h = t.w / 2,
    foam = K.skin(
      'foam',
      'roll',
      (u, v) => {
        const a = u * TAU,
          x = (v - 0.5) * (2 * h - 0.2),
          e = min(1, (h - 0.1 - abs(x)) / 0.12),
          r = 0.33 * Math.sqrt(max(0, 1 - (1 - e) ** 2)) * (1 + 0.1 * (K.noise(x * 1.7, cos(a) + 3, sin(a)) - 0.5));
        return [x, 0.27 + r * 0.92 * cos(a), r * sin(a)];
      },
      18,
      46,
      true,
    );
  {
    const N = foam.geometry.attributes.normal,
      i = 19 * 23,
      I = foam.geometry.index.array;
    if (N.getY(i) < 0) {
      for (let j = 0; j < I.length; j += 3) [I[j], I[j + 1]] = [I[j + 1], I[j]];
      for (let j = 0; j < N.array.length; j++) N.array[j] *= -1;
    }
  }
  for (const x of [-h, -h / 2, 0, h / 2, h]) {
    const e = abs(x) === h ? 0.2 : 0.08;
    b.turned(
      [
        [abs(x) === h ? 0 : 0.3, -e],
        [0.37, -e * 0.8, 1],
        [0.37, e * 0.8, 1],
        [abs(x) === h ? 0 : 0.3, e],
      ],
      20,
      { at: K.at(x, 0.27, 0, 0, 0, PI / 2) },
    );
  }
  const g = ctx.moving(t.partId, [foam, b.take('brass')]);
  g.position.set(t.at.x, t.at.y, t.at.z);
  return {
    tick() {
      const u = t.u;
      g.visible = u > 0;
      if (!g.visible) return;
      const k = u < 1 ? 1 + 0.35 * sin(u * PI) * (1 - u) : 1;
      g.scale.set(1, max(0.03, u * k), 0.5 + 0.5 * u * k);
    },
  };
};

// ---- his spare spoon: a cradle on the deck, a long red arm, and a bowl one can sit in. Its lamps are dark until he is beaten.
export const spoon = (ctx, t) => {
  const K = ctx.shape,
    id = t.partId,
    b = new K.Board(),
    { x, y, z } = t.at,
    yaw = atan2(t.to[0] - x, t.to[2] - z),
    m = K.at(x, y, z, 0, yaw, 0),
    long = 3.3,
    px = long;
  // the frame stands in front of the bowl, on the side he flies to
  for (const s of [-1, 1]) {
    b.box(s * 0.75, 0.14, px * 0.62, 0.3, 0.28, px * 1.1, { bevel: 0.07 });
    b.plate(
      [
        [-0.7, 0.2],
        [0.7, 0.2],
        [0.24, 1.5],
        [-0.24, 1.5],
      ],
      -0.12,
      0.12,
      { bevel: 0.04, at: K.at(s * 0.75, 0, px, 0, PI / 2, 0) },
    );
  }
  b.box(0, 0.14, px + 0.5, 1.8, 0.28, 0.3, { bevel: 0.07 });
  ctx.still(id, [b.take('violet')], m);
  b.turned(
    [
      [0, -1.05],
      [0.14, -1.05, 1],
      [0.14, 1.05, 1],
      [0, 1.05],
    ],
    18,
    { at: K.at(0, 1.3, px, 0, 0, PI / 2) },
  );
  ctx.still(id, [b.take('steel')], m);
  const arm = [],
    up = -0.28;
  b.hose(
    [
      [0, 0, 0],
      [0, 0.1, -long * 0.5],
      [0, -0.55, -long + 0.9],
    ],
    0.17,
    12,
    { steps: 12 },
  );
  b.box(0, 0.02, 0.55, 0.5, 0.5, 1, { bevel: 0.1 });
  arm.push(b.take('steel'));
  b.turned(
    [
      [0, -1.13],
      [0.5, -1.12],
      [0.95, -1.0],
      [1.16, -0.82, 0.6],
      [1.22, -0.74, 1],
      [1.16, -0.7, 1],
      [1.02, -0.8],
      [0.8, -0.95],
      [0, -0.98],
    ],
    36,
    { at: K.at(0, 0, -long) },
  );
  arm.push(b.take('violet'));
  arm.push(
    (() => {
      b.turned(
        [
          [1.1, -0.735],
          [1.13, -0.69, 1],
          [1.2, -0.69, 1],
          [1.22, -0.735],
        ],
        36,
        { at: K.at(0, 0, -long) },
      );
      return b.take('amber');
    })(),
  );
  void up;
  const g = ctx.moving(id, arm),
    o = K.at(0, 1.3, px).premultiply(m);
  g.position.setFromMatrixPosition(o);
  g.rotation.order = 'YXZ';
  const lamps = [-1, 1].map((s) => {
      const v = new T.Vector3(s * 0.75, 1.52, px).applyMatrix4(m);
      return lampAt(ctx, id, v.x, v.y, v.z);
    }),
    l = ctx.light(id, '#ffb45a', 0, [x, y + 2, z], 9);
  return {
    tick(dt, time) {
      const s = t.shot,
        live = t.live && !ctx.L.flags.drained,
        fling = s < 0.1 ? s / 0.1 : s < 0.5 ? 1 + 0.1 * sin(s * 40) * exp(-(s - 0.1) * 8) : max(0, 1 - (s - 0.5) / 1.1),
        rest = live ? 0 : 0.0;
      g.rotation.set(1.75 * fling + 0.09 * t.load * -1 + rest, yaw, 0);
      for (const q of lamps) q.set(live && (time * 2.4) % 1 < 0.62);
      l.power = live ? 18 : 0;
    },
  };
};

// ---- thrown blocks: in the air, over his head, and in the basket
export const slinger = (ctx, t) => {
  const K = ctx.shape,
    id = t.partId,
    n = 26,
    air = many(ctx, id, blockParts(K), n, { ball: [t.at.x + 3, t.at.y + 3, -107, 26] }),
    b = new K.Board(),
    { L } = ctx,
    pile = [];
  t.always = false;
  const bx = 80.4,
    by = t.at.y,
    bz = -128.5;
  for (const y of [0.12, 0.95, 1.75])
    b.turned(
      [
        [1.38, y - 0.1],
        [1.5, y - 0.1, 1],
        [1.5, y + 0.1, 1],
        [1.38, y + 0.1, 1],
        [1.38, y - 0.1],
      ],
      40,
      { at: K.at(bx, by, bz) },
    );
  b.turned(
    [
      [0, 0.02],
      [1.4, 0.02],
      [1.4, 0.08],
      [0, 0.08],
    ],
    40,
    { at: K.at(bx, by, bz) },
  );
  ctx.still(id, [b.take('violet')]);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    b.hose(
      [
        [bx + sin(a) * 1.44, by, bz + cos(a) * 1.44],
        [bx + sin(a) * 1.44, by + 1.85, bz + cos(a) * 1.44],
      ],
      0.05,
      8,
      { steps: 1 },
    );
  }
  ctx.still(id, [b.take('steel')]);
  for (let i = 0; i < 11; i++) {
    const lay = floor(i / 4),
      a = i * 1.7 + lay;
    pile.push([
      bx + sin(a) * (i === 10 ? 0 : 0.68),
      by + 0.55 + lay * 0.8,
      bz + cos(a) * (i === 10 ? 0 : 0.68),
      a * 1.3,
    ]);
  }
  let left = 11;
  return {
    tick(dt, time) {
      let i = 0;
      const show = (x, y, z, rx, ry, k = 1, sy = k) => {
        if (i < n) air.put(i++, pose(x, y, z, rx, ry, 0, k, sy, k));
      };
      for (const o of t.shots) {
        const u = min(1, o.t / o.time),
          h = o.hop ? 2.4 : o.mean ? 8.5 : 5.5,
          z = o.from[2] + (o.to[2] - o.from[2]) * u;
        show(
          o.from[0] + (o.to[0] - o.from[0]) * u,
          o.from[1] + (o.to[1] - o.from[1]) * u + 4 * h * u * (1 - u) + 0.5 * u,
          z,
          o.time * u * 6,
          u * 2,
          o.spot ? 1.15 : 1,
        );
      }
      for (const s of L.shots) if (s.kind === 'cube') show(s.x, s.y, s.z, s.age * 9, s.yaw ?? 0, 0.8);
      const c = L.s.hero.carry;
      if (c?.kind === 'cube') show(c.x, c.y + 0.2, c.z, 0, c.yaw ?? 0, 0.8 + 0.02 * sin(time * 12));
      left += ((t.over ? 3 : 11) - left) * min(1, dt * 2);
      pile.slice(0, round(left)).forEach(([x, y, z, r], q) => show(x, y, z, 0, r, 0.72));
      for (; i < n; i++) air.hide(i);
      air.done();
    },
  };
};
