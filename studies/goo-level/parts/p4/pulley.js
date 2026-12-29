// The pulley of the slime lift: wheel, chain and the cage of the sponge that pulls it up.

import { small } from '../../view/shapes/fittings.js';
import { TAU, many, pose } from '../../view/shapes/instanced.js';
import { linkParts } from './chain.js';

const { cos, sin, PI, min, round, hypot } = Math;

const WY = 65.4;
const LINKS = 150;

// The wheel: spokes, a groove for the chain, a tooth ring that turns the little gear with the brake drum.
function makeWheel(ctx, t) {
  const parts = [];
  const K = ctx.shape;
  const b = new K.Board();
  const { weight: C, lift } = t;
  const XC = C.x;
  const XL = lift.x;
  const RW = (XC - XL) / 2;
  const id = t.partId;
  const xm = (XL + XC) / 2;
  const z = t.at.z;
  const holes = [0, 1, 2, 3, 4, 5].map((i) => {
    const a = (i / 6) * TAU;
    const q = 0.36;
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
  return wheel;
}

// The gantry over it. What it puts on the board goes out with the shaft.
function gantry(ctx, t, b) {
  const { lift, weight: C } = t;
  const XL = lift.x;
  const XC = C.x;
  const xm = (XL + XC) / 2;
  const z = t.at.z;
  const K = ctx.shape;
  const w0 = 2.62;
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
}

// Four posts, from the sump to the wheel, held together by rings. Glass at the back (over the valve) and beside the door.
function shaft(ctx, t, b) {
  const { lift } = t;
  const XL = lift.x;
  const z = t.at.z;
  const id = t.partId;
  const K = ctx.shape;
  const w = 2.62;
  const posts = [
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
}

// The cage of the sponge.
function makeCage(ctx, t) {
  const K = ctx.shape;
  const b = new K.Board();
  const id = t.partId;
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
    const a = ((i + 0.5) / 9) * TAU;
    const s = sin(a);
    const c = cos(a);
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
  return hang;
}

// Links by length: up from the roof of the lift, over the wheel, down to the cage.
function runChain(ctx, t, links) {
  const { lift, weight: C } = t;
  const top = lift.top;
  const XC = C.x;
  const XL = lift.x;
  const RW = (XC - XL) / 2;
  const eye = ctx.camera.position;
  const z = t.at.z;
  const xm = (XL + XC) / 2;
  const from = top + 3.75;
  const up = WY - from;
  const arc = PI * RW;
  const all = up + arc + (WY - C.y - 4.05);
  const step = 0.27;
  const off = (top - 43) % (2 * step);
  let i = 0;
  for (let s = step - off + (off > step ? step * 2 : 0); s < all && i < LINKS; s += step, i++) {
    const odd = round((s + off) / step) & 1;
    let x;
    let y;
    let r = 0;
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
  for (; i < LINKS; i++) links.hide(i);
  links.done();
}

export const pulley = (ctx, t) => {
  const K = ctx.shape;
  const id = t.partId;
  const { lift, weight: C } = t;
  const z = t.at.z;
  const XL = lift.x;
  const XC = C.x;
  const xm = (XL + XC) / 2;
  const RW = (XC - XL) / 2;
  const b = new K.Board();
  const wheel = makeWheel(ctx, t);
  gantry(ctx, t, b);
  shaft(ctx, t, b);
  const hang = makeCage(ctx, t);
  const links = many(ctx, id, linkParts(K), LINKS, { shadow: false, ball: [xm, 56, z, 14] });
  let swing = 0;
  let sv = 0;
  let last = lift.top;
  const g = small(ctx, id);
  const gi = g.take();
  ctx.light(id, '#ffb45a', 24, [xm - 1, 58.4, z + 2.4], 13);
  ctx.light(id, '#ffb45a', 18, [XL - 1, 46.6, z - 2], 9);
  // links that hang right before the lens are left out
  return {
    tick(dt) {
      const top = lift.top;
      const a = -(top - 43) / RW;
      const vy = dt ? (top - last) / dt : 0;
      last = top;
      sv += (-swing * 14 - sv * 1.4 + (C.squeezed < 0.1 ? 3 : 0) + vy * 0.02) * min(dt, 0.05);
      swing += sv * min(dt, 0.05);
      wheel.rotation.z = -a;
      g.m.put(gi, pose(xm, WY + RW + 0.45, z, 0, 0, (a * RW) / 0.32));
      g.m.done();
      hang.position.set(C.x, C.y - 0.02, z);
      hang.rotation.set(0, 0, swing * 0.05);
      runChain(ctx, t, links);
    },
  };
};
