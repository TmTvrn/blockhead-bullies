// Pictures of parts 3 and 4: belts of sponge pads, rollers and their frames, the breathing wringer, the log pile, the bully's own press,
// the lift with its chain, wheel and cage, the door half way, the thrown blocks. export const <view name> = (ctx, thing) => ({ tick?(dt, t) }).
// Everything there is many of (drums, pads, gears, lamps, chain links) is instanced: `many(ctx, part, parts, n)` gives { put(i, matrix), hide(i), done() }.

import * as T from 'three';
import { TAU, many, pose } from '../../view/shapes/instanced.js';
import { handwheel, lampAt, small, stripes } from '../../view/shapes/fittings.js';
import { brass } from '../../view/shapes/melted.js';

const { cos, sin, PI, min, round, hypot, max, floor } = Math;

// ---- the lift: wheel, chain, cage, floor with a roof frame
const linkParts = (K) => {
  const g = new T.TorusGeometry(0.105, 0.036, 6, 11);
  g.scale(0.78, 1.35, 1);
  g.deleteAttribute('uv');
  return [K.own('steel', 'link', g)];
};

export const pulley = (ctx, t) => {
  const w0 = 2.62,
    K = ctx.shape,
    id = t.partId,
    { lift, weight: C } = t,
    z = t.at.z,
    XL = lift.x,
    XC = C.x,
    xm = (XL + XC) / 2,
    RW = (XC - XL) / 2,
    WY = 65.4,
    b = new K.Board(),
    parts = [];
  // The wheel: spokes, a groove for the chain, a tooth ring that turns the little gear with the brake drum.
  const holes = [0, 1, 2, 3, 4, 5].map((i) => {
    const a = (i / 6) * TAU,
      q = 0.36;
    return [...Array(9)]
      .map((_, k) => {
        const u = a - q + (k / 8) * 2 * q;
        return [cos(u) * RW * 0.82, sin(u) * RW * 0.82];
      })
      .concat(
        [...Array(5)].map((_, k) => {
          const u = a + q * 0.62 - (k / 4) * q * 1.24;
          return [cos(u) * RW * 0.36, sin(u) * RW * 0.36];
        }),
      );
  });
  for (const s of [-1, 1]) b.plate(K.circle(RW + 0.16, 72), s * 0.14 - 0.06, s * 0.14 + 0.06, { bevel: 0.035 }, holes);
  b.plate(K.circle(RW - 0.06, 64), -0.1, 0.1, { bevel: 0.02 }, [K.circle(RW * 0.86, 48)]);
  parts.push(b.take('violet'));
  for (const s of [-1, 1]) {
    b.turned(
      [
        [0, 0.2],
        [0.42, 0.2, 0.6],
        [0.42, 0.27, 1],
        [0.3, 0.32, 0.8],
        [0.2, 0.34],
        [0.18, 0.62, 1],
        [0, 0.62],
      ],
      32,
      { at: K.at(0, 0, 0, (s * PI) / 2, 0, 0) },
    );
    for (let i = 0; i < 6; i++) {
      const a = ((i + 0.5) / 6) * TAU;
      b.turned(
        [
          [0, 0.2],
          [0.08, 0.2],
          [0.08, 0.25, 1],
          [0, 0.27],
        ],
        14,
        { at: K.at(cos(a) * RW * 0.92, sin(a) * RW * 0.92, 0, (s * PI) / 2, 0, 0) },
      );
    }
  }
  parts.push(b.take('steel'));
  const wheel = ctx.moving(id, parts);
  wheel.position.set(xm, WY, z);
  // The gantry over it
  for (const s of [-1, 1]) {
    const e = z + s * 0.62;
    b.plate(
      [
        [-0.42, -0.5],
        [0.42, -0.5],
        [1.5, 3.1],
        [-1.5, 3.1],
      ],
      -0.14,
      0.14,
      { bevel: 0.05, at: K.at(xm, WY, e) },
    );
  }
  b.box(xm, WY + 3.3, z, 9.4, 0.6, 1.7, { bevel: 0.09 });
  for (const e of [-1, 1]) b.box(xm, WY + 3.3, z + e * w0, 9.4, 0.5, 0.5, { bevel: 0.07 });
  for (const e of [-1, 0, 1]) b.box(xm + e * 3.6, WY + 3.3, z, 0.5, 0.45, 2 * w0, { bevel: 0.07 });
  for (const s of [-1, 1]) {
    b.box(xm + s * 4.4, WY + 3.3, z, 0.7, 0.9, 2, { bevel: 0.08 });
    b.turned(
      [
        [0.36, 0],
        [0.42, 0.1, 1],
        [0.42, 0.5, 1],
        [0.3, 0.7, 0.6],
        [0.26, 6],
      ],
      24,
      { at: K.at(xm + s * 4.4, WY + 3.7, z) },
    );
  }
  // Four posts of the shaft, from the sump to the wheel, held together by rings
  const w = 2.62,
    posts = [
      [XL - w, z - w],
      [XL + w - 0.24, z - w],
      [XL - w, z + w],
      [XL + w - 0.24, z + w],
    ];
  for (const [px, pz] of posts)
    b.turned(
      [
        [0.24, 38.4],
        [0.2, 38.7, 0.7],
        [0.2, WY + 3, 0.7],
        [0, WY + 3],
      ],
      20,
      { at: K.at(px, 0, pz) },
    );
  for (const y of [42.1, 47.6, 53.4, 63]) {
    for (const s of [-1, 1]) b.box(XL - 0.12, y, z + s * w, 2 * w - 0.2, 0.26, 0.3, { bevel: 0.05 });
    if (y > 58) for (const q of [-w, w - 0.24]) b.box(XL + q, y, z, 0.3, 0.26, 2 * w, { bevel: 0.05 });
  }
  ctx.still(id, [b.take('violet')]);
  for (const [px, pz] of posts)
    for (const y of [42.1, 47.6, 53.4, 63])
      b.turned(
        [
          [0.2, -0.24],
          [0.27, -0.24, 0.8],
          [0.29, -0.2, 1],
          [0.29, 0.2, 1],
          [0.27, 0.24, 0.8],
          [0.2, 0.24],
        ],
        20,
        { at: K.at(px, y, pz) },
      );
  ctx.still(id, [b.take('steel')]);
  // Glass at the back (over the valve) and beside the door
  b.box(XL - 0.12, 56.1, z + w, 2 * w - 0.5, 5, 0.09, { bevel: 0.03 });
  b.box(XL - 0.12, 44.85, z + w, 2 * w - 0.5, 5.2, 0.09, { bevel: 0.03 });
  ctx.still(id, [b.take('clear')]);
  // The cage of the sponge
  b.turned(
    [
      [0, -0.16],
      [1.5, -0.16, 0.7],
      [1.72, -0.06, 1],
      [1.72, 0.1, 1],
      [1.62, 0.14, 0.6],
      [1.5, 0.02],
      [0, 0.02],
    ],
    44,
    {},
  );
  b.turned(
    [
      [1.56, 2.96],
      [1.74, 2.96, 1],
      [1.74, 3.16, 1],
      [1.56, 3.16, 1],
      [1.56, 2.96],
    ],
    44,
    {},
  );
  b.turned(
    [
      [0, 3.7],
      [0.3, 3.7, 0.7],
      [0.36, 3.78, 1],
      [0.3, 4.02, 0.8],
      [0.12, 4.1],
      [0, 4.1],
    ],
    28,
    {},
  );
  const cage = [b.take('violet')];
  for (let i = 0; i < 9; i++) {
    const a = ((i + 0.5) / 9) * TAU,
      s = sin(a),
      c = cos(a);
    b.hose(
      [
        [s * 1.64, 0.02, c * 1.64],
        [s * 1.66, 1, c * 1.66],
        [s * 1.66, 2, c * 1.66],
        [s * 1.64, 3, c * 1.64],
        [s * 0.95, 3.55, c * 0.95],
        [s * 0.22, 3.86, c * 0.22],
      ],
      0.05,
      8,
      { steps: 14 },
    );
  }
  cage.push(b.take('steel'));
  const hang = ctx.moving(id, cage);
  const N = 150,
    links = many(ctx, id, linkParts(K), N, { shadow: false, ball: [xm, 56, z, 14] });
  let swing = 0,
    sv = 0,
    last = lift.top;
  const g = small(ctx, id),
    gi = g.take();
  ctx.light(id, '#ffb45a', 24, [xm - 1, 58.4, z + 2.4], 13);
  ctx.light(id, '#ffb45a', 18, [XL - 1, 46.6, z - 2], 9);
  const eye = ctx.camera.position; // links that hang right before the lens are left out
  return {
    tick(dt, time) {
      const top = lift.top,
        a = -(top - 43) / RW,
        vy = dt ? (top - last) / dt : 0;
      last = top;
      sv += (-swing * 14 - sv * 1.4 + (C.squeezed < 0.1 ? 3 : 0) + vy * 0.02) * min(dt, 0.05);
      swing += sv * min(dt, 0.05);
      wheel.rotation.z = -a;
      g.m.put(gi, pose(xm, WY + RW + 0.45, z, 0, 0, (a * RW) / 0.32));
      g.m.done();
      hang.position.set(C.x, C.y - 0.02, z);
      hang.rotation.set(0, 0, swing * 0.05);
      // Links by length: up from the roof of the lift, over the wheel, down to the cage.
      const from = top + 3.75,
        up = WY - from,
        arc = PI * RW,
        all = up + arc + (WY - C.y - 4.05),
        step = 0.27,
        off = (top - 43) % (2 * step);
      let i = 0;
      for (let s = step - off + (off > step ? step * 2 : 0); s < all && i < N; s += step, i++) {
        const odd = round((s + off) / step) & 1;
        let x,
          y,
          r = 0;
        if (s < up) {
          x = XL;
          y = from + s;
        } else if (s < up + arc) {
          const q = (s - up) / RW;
          x = xm - cos(q) * RW;
          y = WY + sin(q) * RW;
          r = -q;
        } else {
          x = XC;
          y = WY - (s - up - arc);
        }
        if (hypot(x - eye.x, y - eye.y, z - eye.z) < 6.5) {
          links.hide(i);
          continue;
        }
        links.put(i, pose(x, y, z, 0, odd ? PI / 2 : 0, r, 1, 1, 1, 'ZYX'));
      }
      for (; i < N; i++) links.hide(i);
      links.done();
    },
  };
};

// The valve of the lift: a wall behind the shaft, on it a housing turned to whoever arrives, and a glass pipe from there up to the tap over the sponge.
// Slap it and green runs up the pipe: one sees where it goes.
export const valve = (ctx, t) => {
  brass(ctx);
  const K = ctx.shape,
    id = t.partId,
    b = new K.Board(),
    { x, y, z } = t.at,
    c = 77.6,
    q = -87.56,
    face = K.at(x, y, z, 0, t.yaw, 0);
  b.box(c + 0.7, y - 2.3, q, 4.2, 8, 0.5, { bevel: 0.1 });
  b.box(c + 2.6, y - 2.2, q + 0.1, 0.5, 8.3, 0.7, { bevel: 0.1 });
  b.box(c + 0.7, y + 1.72, q + 0.1, 4.5, 0.42, 0.8, { bevel: 0.1 });
  b.turned(
    [
      [0, -1.5],
      [0.92, -1.5],
      [0.92, -0.45, 0.7],
      [1.12, -0.36, 1],
      [1.12, -0.16, 1],
      [1, -0.08, 0.7],
      [0, -0.08],
    ],
    44,
    { at: face.clone().multiply(K.at(0, 0, 0, PI / 2, 0, 0)) },
  );
  ctx.still(id, [b.take('violet')]);
  b.turned(
    [
      [0, -0.1],
      [0.94, -0.1],
      [0.94, -0.05, 0.6],
      [0, -0.05],
    ],
    40,
    { at: face.clone().multiply(K.at(0, 0, 0, PI / 2, 0, 0)) },
  );
  ctx.still(id, [b.take('cream')]);
  b.turned(
    [
      [0, -0.1],
      [0.16, -0.1],
      [0.16, 0.3, 1],
      [0, 0.3],
    ],
    18,
    { at: face.clone().multiply(K.at(0, 0, 0, PI / 2, 0, 0)) },
  );
  for (const s of [-0.45, 1])
    for (const u of [1, -0.2, -1.4, -2.6])
      b.turned(
        [
          [0, 0],
          [0.1, 0],
          [0.1, 0.05, 1],
          [0.05, 0.09, 0.7],
          [0, 0.09],
        ],
        12,
        { at: K.at(c + s * 2.6, y + u, q + 0.45, PI / 2, 0, 0) },
      );
  ctx.still(id, [b.take('steel')]);
  lampAt(ctx, id, c + 2.6, y + 2, q + 0.1);
  lampAt(ctx, id, c - 1.2, y + 1.93, q + 0.1);
  const g = ctx.moving(id, handwheel(K));
  g.position.set(x + sin(t.yaw) * 0.2, y, z + cos(t.yaw) * 0.2);
  g.rotation.set(PI / 2, 0, 0, 'YXZ');
  g.scale.setScalar(0.74);
  // the pipe
  const T0 = t.tap.at,
    way = [
      [c + 2.1, y + 1.9, q + 0.1],
      [c + 2.2, y + 2.6, q + 0.15],
      [c + 4, y + 3.1, q + 0.7],
      [c + 6.2, y + 3.7, q + 1.4],
      [c + 6.5, y + 5, q + 1.5],
      [c + 6.5, y + 13.6, q + 1.5],
      [c + 6.2, y + 15.1, q + 2],
      [T0.x + 0.3, T0.y + 1.1, T0.z - 0.2],
      [T0.x, T0.y + 0.4, T0.z],
    ];
  b.hose(way, 0.24, 16, { steps: 44 });
  ctx.still(id, [b.take('clear')]);
  b.hose(way, 0.17, 10, { steps: 44 });
  const juice = ctx.moving(id, [b.take('slime')]),
    jm = juice.children[0];
  jm.castShadow = false;
  jm.geometry.translate(-c - 4, -y - 8, -q);
  juice.position.set(c + 4, y + 8, q);
  /* its own middle: view/kit.js measures from there */ const all = jm.geometry.index.count;
  jm.geometry.setDrawRange(0, 0);
  for (const [px, py, pz] of [way[0], way[4], way[5]])
    b.turned(
      [
        [0.24, -0.16],
        [0.36, -0.14, 1],
        [0.36, 0.14, 1],
        [0.24, 0.16],
      ],
      22,
      { at: K.at(px, py, pz) },
    );
  ctx.still(id, [b.take('brass')]);
  const l = ctx.light(id, '#ff9a3c', 16, [x - 0.9, y + 1.3, z + 1.4], 7);
  let up = 0,
    down = 1;
  return {
    tick(dt, time) {
      g.rotation.y = t.yaw;
      g.rotation.z = -(t.a ?? 0) - (t.tap.on || ctx.calm ? 0 : 0.12 * max(0, sin(time * 2.2)) * sin(time * 17));
      const on = t.tap.on;
      if (on) {
        up = min(1, up + dt * 2.6);
        down = 0;
      } else if ((down = min(1, down + dt * 1.6)) >= 1) up = 0;
      const n = all / 3;
      jm.visible = up > 0;
      const from = floor((down * n) / 20) * 60,
        to = floor((up * n) / 20) * 60;
      jm.geometry.setDrawRange(from, max(0, to - from));
      l.on = on ? 0.4 : 0.8 + 0.2 * sin(time * 3);
    },
  };
};

// ---- the room half way: walls and a shutter. The lever of the grate lifts it, too.
export const liftdoor = (ctx, t) => {
  const K = ctx.shape,
    id = t.partId,
    { x, y, z } = t.at,
    b = new K.Board(),
    fz = t.solid.z;
  b.box(x, y + 1.6, z + 1.98, 5.2, 4.1, 0.24, { bevel: 0.05 });
  b.box(x + 2.55, y + 1.6, z + 0.1, 0.24, 4.1, 3.9, { bevel: 0.05 });
  b.box(x, y + 3.5, z + 0.1, 5.3, 0.4, 4.1, { bevel: 0.08 });
  for (const s of [-1, 1]) b.box(x + s * 2.42, y + 1.6, fz + 0.1, 0.36, 4.2, 0.5, { bevel: 0.06 });
  b.box(x, y + 3.3, fz, 5.2, 0.5, 0.6, { bevel: 0.07 });
  ctx.still(id, [b.take('violet')]);
  ctx.still(id, stripes(K, 4.3, 0.3, K.at(x, y + 3.3, fz - 0.33, 0, PI, 0)));
  const slats = [];
  for (let i = 0; i < 8; i++) b.box(0, 0.22 + i * 0.385, 0, 4.36, 0.34, 0.16, { bevel: 0.05 });
  slats.push(b.take('cream'));
  b.box(0, 0.07, 0, 4.44, 0.16, 0.26, { bevel: 0.05 });
  for (const s of [-1, 1]) b.box(s * 2.16, 1.55, 0, 0.12, 3.05, 0.24, { bevel: 0.04 });
  slats.push(b.take('violet'));
  const door = ctx.moving(id, slats);
  const l = ctx.light(id, '#ffb45a', 20, [x - 0.4, y + 2.6, z], 8);
  for (const s of [-1, 1]) lampAt(ctx, id, x + s * 1.5, y + 3.78, z + 0.4);
  return {
    tick(dt, time) {
      door.position.set(x, t.solid.top - 3.1, fz);
      l.on = 0.75 + 0.1 * sin(time * 2.1);
    },
  };
};

// ---- the grate across the shaft: two striped leaves like a level crossing. The left one has a lever; the little sponge hangs on it in a stirrup.
export const liftgrate = (ctx, t) => {
  brass(ctx);
  const K = ctx.shape,
    id = t.partId,
    b = new K.Board(),
    { x, y, z } = t.at,
    w = 2.28,
    half = 2.12,
    D = t.D;
  const leaf = (lever) => {
    for (let i = 0; i < 4; i++) b.box(-1.44 + i * 0.96, 0, w / 2, 0.15, 0.15, w, { bevel: 0.04 });
    for (const q of [0.06, w - 0.1]) b.box(0, 0, q, 2 * half, 0.2, 0.2, { bevel: 0.05 });
    if (lever) {
      b.box(0, 0, 0, 4.2, 0.24, 0.24, { bevel: 0.08 });
      b.box(D.x - x, 0, -0.62, 0.2, 0.24, 1.3, { bevel: 0.06 });
      b.turned(
        [
          [0, -0.16],
          [0.2, -0.16, 1],
          [0.2, 0.16, 1],
          [0, 0.16],
        ],
        18,
        { at: K.at(D.x - x, 0, -1.2, 0, 0, PI / 2) },
      );
    }
    const o = [b.take('brass')];
    for (const s of [-1, 1])
      o.push(...stripes(K, w - 0.06, 0.4, K.at(s * (half + 0.02), 0.02, w / 2, 0, (s * PI) / 2, 0)));
    return o;
  };
  const A = ctx.moving(id, leaf(true)),
    B = ctx.moving(id, leaf(false));
  for (const g of [A, B]) g.rotation.order = 'YXZ';
  A.position.set(x, y, z - w);
  B.position.set(x, y, z + w);
  B.rotation.y = PI;
  // the stirrup of the little sponge, and the chain up to the lever
  b.turned(
    [
      [0, -0.2],
      [0.6, -0.2, 0.6],
      [0.86, -0.1, 1],
      [0.86, 0.02, 1],
      [0.8, 0.05, 0.6],
      [0.7, -0.03],
      [0, -0.03],
    ],
    32,
    {},
  );
  b.hose(
    [
      [0.84, 0, 0],
      [0.9, 0.9, 0],
      [0.62, 1.75, 0],
      [0, 2, 0],
      [-0.62, 1.75, 0],
      [-0.9, 0.9, 0],
      [-0.84, 0, 0],
    ],
    0.055,
    8,
    { steps: 30 },
  );
  const dish = ctx.moving(id, [b.take('brass')]),
    n = 16,
    links = many(ctx, id, linkParts(K), n, { shadow: false, ball: [D.x, y - 1.5, D.z, 4] });
  let last = -1,
    sw = 0,
    sv = 0;
  return {
    tick(dt, time) {
      const a = 1.5 * t.u + 0.06 * t.knock * sin(time * 50),
        up = 0.12 * t.knock * (1 - t.u),
        down = 0.55 * max(0, t.u - 0.75) * 4;
      A.rotation.x = B.rotation.x = -a;
      A.position.y = B.position.y = y + up - down * 0.3;
      sv += (-sw * 30 - sv * 2.2 + (D.squeezed < 0.1 ? 6 : 0)) * min(dt, 0.05);
      sw += sv * min(dt, 0.05);
      dish.position.set(D.x, D.y, D.z);
      dish.rotation.y = 0.5 + sw * 0.1;
      const ly = y + up - down * 0.3 - 1.2 * sin(a),
        lz = z - w - 1.2 * cos(a),
        from = D.y + 2;
      const key = ly + D.y;
      if (key === last) return;
      last = key;
      const L = ly - from;
      for (let i = 0; i < n; i++) {
        const q = (i + 0.4) * 0.24;
        q < L
          ? links.put(i, pose(D.x, from + q, D.z + ((lz - D.z) * q) / max(0.2, L), 0, i & 1 ? PI / 2 : 0, 0, 0.8))
          : links.hide(i);
      }
      links.done();
    },
  };
};

export const skins = {
  // The floor of the lift: plates, a thick edge, and the frame it hangs in.
  lift: (K, s) => {
    const b = new K.Board(),
      up = K.at(0, 0, 0, -PI / 2, 0, 0),
      f = s.poly.map(([x, z]) => [x, -z]),
      k = (q) => f.map(([x, y]) => [x * q, y * q]);
    b.plate(f, -s.depth, -0.03, { bevel: 0.09, at: up });
    const h = 3.45,
      w = s.w / 2 - 0.2;
    if (s.w === 4.4) {
      for (const y of [h]) {
        for (const e of [-1, 1]) {
          b.box(0, y, e * w, 2 * w + 0.3, 0.2, 0.24, { bevel: 0.05 });
          b.box(e * w, y, 0, 0.24, 0.2, 2 * w, { bevel: 0.05 });
        }
        b.box(0, y, 0, 0.34, 0.24, 2 * w, { bevel: 0.05 });
        b.turned(
          [
            [0, h],
            [0.3, h, 0.7],
            [0.32, h + 0.16, 1],
            [0.12, h + 0.3, 0.6],
            [0, h + 0.32],
          ],
          24,
          {},
        );
      }
    }
    const out = [b.take('violet')];
    b.plate(k(0.93), -0.1, 0, { bevel: 0.02, at: up });
    out.push(b.take('floor'));
    if (s.w === 4.4) {
      for (const p of [-1, 1])
        for (const q of [-1, 1])
          b.turned(
            [
              [0.075, -0.05],
              [0.075, h],
            ],
            14,
            { at: K.at(p * w, 0, q * w) },
          );
      out.push(b.take('steel'));
    }
    return out;
  },
  // A drip pan: cream inside, a violet rim all round, goo in the corners never: this is safe ground.
  pan: (K, s) => {
    const b = new K.Board(),
      f = s.poly.map(([x, z]) => [x, -z]),
      k = (q) => f.map(([x, y]) => [x * q, y * q]),
      up = K.at(0, 0, 0, -PI / 2, 0, 0);
    b.plate(f, -s.depth, -0.1, { bevel: 0.08, at: up });
    b.plate(k(1.02), -0.14, 0.12, { bevel: 0.05, at: up }, [k(0.955)]);
    const out = [b.take('violet')];
    b.plate(k(0.962), -0.12, 0, { bevel: 0.02, at: up });
    out.push(b.take('cream'));
    return out;
  },
};
