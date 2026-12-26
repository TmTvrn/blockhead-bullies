// Pictures of parts 3 and 4: belts of sponge pads, rollers and their frames, the breathing wringer, the log pile, the bully's own press,
// the lift with its chain, wheel and cage, the door half way, the thrown blocks. export const <view name> = (ctx, thing) => ({ tick?(dt, t) }).
// Everything there is many of (drums, pads, gears, lamps, chain links) is instanced: `many(ctx, part, parts, n)` gives { put(i, matrix), hide(i), done() }.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ROOM } from '../room-parts.js';
import { brass } from './p56-kit.js';
const { sin, cos, PI, min, max, abs, hypot, round, floor, exp, atan2 } = Math,
  TAU = PI * 2,
  M = new T.Matrix4(),
  P = new T.Vector3(),
  Q = new T.Quaternion(),
  S = new T.Vector3(),
  E = new T.Euler(),
  NONE = new T.Matrix4().makeScale(0, 0, 0);
const pose = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx, order = 'XYZ') =>
  M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, order)), S.set(sx, sy, sz));
const R = 0.88,
  HUB = 0.57; // a drum: its radius, and how high its middle is over the belt
const R1 = Math.sqrt(1.25 ** 2 + 1.45 ** 2) / 2; // pitch of the gears of the log pile, which mesh

// Materials for instances. three.js tells only the vertex shader about instancing, so the kit's surfaces forget how an instance is turned and light it as if it were not:
// this define tells both. 'brushed' is the steel of the drums: the kit's steel is a mirror, and in a purple hall full of slime a mirror is black and green.
const own = new WeakMap(),
  twin = (ctx, kind) => {
    let all = own.get(ctx);
    if (!all) own.set(ctx, (all = {}));
    if (all[kind]) return all[kind];
    const s = ctx.mats[kind === 'brushed' ? 'steel' : kind],
      keep = s.userData;
    s.userData = {};
    const m = s.clone();
    m.userData = s.userData = keep;
    m.onBeforeCompile = s.onBeforeCompile;
    m.customProgramCacheKey = s.customProgramCacheKey;
    m.defines = { ...s.defines, USE_INSTANCING: '' };
    m.name = kind;
    if (kind === 'brushed') {
      m.color.set('#e9e4f6').multiplyScalar(1.7);
      m.envMapIntensity = 1.7;
    }
    return (all[kind] = m);
  };
// ---- instances
export function many(ctx, id, parts, n, { shadow = true, ball } = {}) {
  // ball: [x, y, z, r] holds them all: then they cost nothing out of sight
  const by = new Map();
  for (const p of parts) {
    const g = new T.BufferGeometry(),
      c = p.geometry.attributes.position.count;
    for (const a of ['position', 'normal']) g.setAttribute(a, p.geometry.attributes[a]);
    g.setAttribute('edge', p.geometry.attributes.edge ?? new T.Float32BufferAttribute(new Float32Array(c), 1));
    g.setIndex(p.geometry.index ?? [...Array(c).keys()]);
    by.has(p.kind) ? by.get(p.kind).push(g) : by.set(p.kind, [g]);
  }
  const all = [...by].map(([kind, list]) => {
    const m = new T.InstancedMesh(list.length > 1 ? mergeGeometries(list) : list[0], twin(ctx, kind), n);
    m.name = kind;
    m.castShadow = shadow && !['clear', 'lamp', 'amber'].includes(kind);
    m.receiveShadow = kind !== 'slime';
    if (kind === 'clear') m.renderOrder = 2;
    m.frustumCulled = false;
    for (let i = 0; i < n; i++) m.setMatrixAt(i, NONE);
    ctx.group(id).add(m);
    return m;
  });
  return {
    put(i, m) {
      for (const a of all) a.setMatrixAt(i, m);
    },
    hide(i) {
      for (const a of all) a.setMatrixAt(i, NONE);
    },
    done() {
      if (ball && !all[0].frustumCulled)
        for (const a of all) {
          a.boundingSphere = new T.Sphere(new T.Vector3(ball[0], ball[1], ball[2]), ball[3]);
          a.frustumCulled = true;
        }
      for (const a of all) a.instanceMatrix.needsUpdate = true;
    },
    all,
  };
}
// One pool of a kind for a whole part, handed out one by one while the page is built: const i = share(ctx, 'p3', 'drum', make, 12).take()
const pools = new WeakMap();
// Drips of part 3 are collected and hang there as one lot per place (flushed by view/decor/p3.js); everybody else's go straight out.
const wetList = new WeakMap();
export const dripAt = (ctx, id, list) => {
    if (id !== 'p3') return ctx.slime?.drips?.(id, list);
    let l = wetList.get(ctx.L);
    if (!l) wetList.set(ctx.L, (l = []));
    l.push(...list);
  },
  flushDrips = (ctx) => {
    const l = wetList.get(ctx.L);
    if (l?.length) ctx.slime?.drips?.('p3', l.splice(0));
  };
export const share = (ctx, id, name, make, n, o) => {
  let all = pools.get(ctx);
  if (!all) pools.set(ctx, (all = {}));
  const k = id + name;
  if (!all[k]) {
    const m = many(ctx, id, make(ctx.shape), n, o);
    let next = 0;
    all[k] = {
      m,
      take: (c = 1) => {
        const i = next;
        next += c;
        if (next > n) throw new Error(`${k}: more than ${n}`);
        return i;
      },
    };
  }
  return all[k];
};
// A finished goo-room part: what never moves is joined, the rest comes back as groups by name.
const split = (ctx, id, name, at, yaw = 0, size = 1) => {
  const made = ROOM[name].make(ctx.shape, {}),
    m = new T.Matrix4().compose(
      new T.Vector3(...at),
      new T.Quaternion().setFromEuler(new T.Euler(0, yaw, 0)),
      new T.Vector3(size, size, size),
    );
  ctx.still(id, made.parts, m);
  const nodes = {};
  for (const v of made.moving ?? []) {
    const g = ctx.moving(id, v.parts);
    g.matrixAutoUpdate = true;
    const rest = m.clone().multiply(v.parent ? new T.Matrix4() : ctx.shape.at(...v.at, ...(v.turn ?? [0, 0, 0])));
    rest.decompose(g.position, g.quaternion, g.scale);
    g.userData.rest = g.quaternion.clone();
    nodes[v.name] = g;
  }
  return nodes;
};
const turn = (g, a, x = 0, y = 0, z = 1) => {
  g.quaternion.copy(g.userData.rest).multiply(Q.setFromAxisAngle(P.set(x, y, z), a));
};

// ---- shapes. A drum lies along z, two metres from hub to hub per unit of `len`.
const LEN = 4.7;
const drumParts = (K) => {
  const b = new K.Board(),
    up = K.at(0, 0, 0, PI / 2, 0, 0),
    h = LEN / 2,
    out = [];
  b.turned(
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
  out.push({ ...b.take('steel', 'drum'), kind: 'brushed' });
  // Ten bars of rubber: they grip, and they show that it turns.
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU;
    b.box(0, R - 0.035, 0, 0.17, 0.09, LEN - 0.5, { bevel: 0.03, at: K.at(0, 0, 0, 0, 0, a) });
  }
  out.push(b.take('black', 'bars'));
  for (const s of [-1, 1]) {
    b.turned(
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
      b.turned(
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
  out.push(b.take('violet', 'caps'));
  return out;
};
// A sponge roller to climb: soft, orange, dented all over. Steel ones bite, sponge ones do not.
const spongeRoll = (K) => {
  const h = LEN / 2,
    b = new K.Board(),
    out = [
      K.skin(
        'foam',
        'roll',
        (u, v) => {
          const a = u * TAU,
            z = (v - 0.5) * (LEN - 0.1),
            e = Math.min(1, (h - 0.05 - abs(z)) / 0.16),
            n = K.noise(cos(a) * 2.2 + 5, sin(a) * 2.2 + 5, z * 1.7),
            pit = K.noise(cos(a) * 3.4 + 9, sin(a) * 3.4 + 2, z * 2.6 + 4),
            r =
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
    b.turned(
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
  out.push(b.take('violet'));
  return out;
};
export const gearParts =
  (n, r, wide, kind = 'steel') =>
  (K) => {
    const b = new K.Board(),
      t = (TAU * r) / n / 2,
      holes = [0, 1, 2, 3, 4].map((i) => {
        const a = ((i + 0.5) / 5) * TAU;
        return K.circle(r * 0.2, r > 0.7 ? 12 : 7, cos(a) * r * 0.54, sin(a) * r * 0.54);
      });
    b.plate(K.cog(n, r - t * 0.75, r + t * 0.6, 0.56, 0.3), -wide / 2, wide / 2, { bevel: 0.022 }, holes);
    for (const s of [-1, 1])
      b.turned(
        [
          [0, wide / 2],
          [r * 0.3, wide / 2, 0.4],
          [r * 0.3, wide / 2 + 0.05, 1],
          [r * 0.2, wide / 2 + 0.09, 0.8],
          [0, wide / 2 + 0.09],
        ],
        20,
        { at: K.at(0, 0, 0, (s * PI) / 2, 0, 0) },
      );
    return [b.take(kind, 'gear')];
  };
const lampParts = (K) => {
  const b = new K.Board();
  b.turned(
    [
      [0.13, 0],
      [0.125, 0.1, 0.5],
      [0.09, 0.18, 0.7],
      [0.04, 0.215],
      [0, 0.22],
    ],
    20,
    {},
  );
  return [b.take('amber')];
};
const lampFoot = (K) => {
  const b = new K.Board();
  b.turned(
    [
      [0, -0.1],
      [0.17, -0.1, 0.6],
      [0.19, -0.07, 1],
      [0.19, 0, 1],
      [0.14, 0.03, 0.7],
      [0, 0.03],
    ],
    20,
    {},
  );
  return [b.take('black')];
};
const padParts = (w) => (K) => {
  const g = new RoundedBoxGeometry(0.71, 0.62, w, 1, 0.13);
  const p = g.attributes.position,
    n = K.noise;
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
      const e = abs(z) - 2.05,
        r = 0.14 + 0.07 * K.noise(z * 2.3 + 5, 1, 2) + 0.03 * sin(z * 7);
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
      const h = y / 1.6,
        bend = 0.45 * h * h,
        d = hypot(x + bend, z + 0.1 * sin(h * 4)) - (0.24 - 0.15 * h + 0.05 * sin(h * 9));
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
const blockParts = (K) => {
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
const drum = (ctx, id) => share(ctx, id, 'drum', drumParts, 9),
  gear = (ctx, id) => share(ctx, id, 'gear', gearParts(14, 0.5, 0.14), 16, { shadow: false }),
  small = (ctx, id) => share(ctx, id, 'small', gearParts(9, 0.32, 0.18, 'violet'), 9, { shadow: false }),
  bead = (ctx, id) => share(ctx, id, 'bead', beadParts, 7, { shadow: false }),
  plume = (ctx, id) => share(ctx, id, 'plume', plumeParts, 8, { shadow: false }),
  lamp = (ctx, id) => share(ctx, id, 'lamp', lampParts, 24);
export const lampAt = (ctx, id, x, y, z, rx = 0, rz = 0) => {
  ctx.still(id, lampFoot(ctx.shape), ctx.shape.at(x, y, z, rx, 0, rz));
  const p = lamp(ctx, id),
    i = p.take(),
    m = ctx.shape.at(x, y + (rx || rz ? 0 : 0.02), z, rx, 0, rz);
  p.m.put(i, m);
  p.m.done();
  return {
    set(on) {
      if (on === this.on) return;
      this.on = on;
      on ? p.m.put(i, m) : p.m.hide(i);
      p.m.done();
    },
  };
};
// Black and cream slanted stripes on a plate, w wide and h high, looking to +z.
export const stripes = (K, w, h, at) => {
  const b = new K.Board(),
    out = [];
  b.box(0, 0, 0, w, h, 0.05, { bevel: 0.015, at });
  out.push(b.take('cream'));
  const n = round(w / (h * 1.1));
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + ((i + 0.5) * w) / n,
      u = w / n / 4,
      s = h * 0.42;
    b.plate(
      [
        [x - u - s * 0.35, -s],
        [x + u - s * 0.35, -s],
        [x + u + s * 0.35, s],
        [x - u + s * 0.35, s],
      ],
      0.02,
      0.034,
      { bevel: 0.004, at },
    );
  }
  out.push(b.take('black'));
  return out;
};

// ---- a belt: pads on a chain, round two end drums, over a violet trough
export const belt = (ctx, t) => {
  const K = ctx.shape,
    { x: X, y, z } = t.at,
    id = t.partId,
    { x0, x1, w, v } = t,
    r = 0.74,
    cy = y - 0.32 - r,
    flat = x1 - x0 - 2 * r + 0.3,
    a0 = x0 + r - 0.15,
    a1 = x1 - r + 0.15,
    loop = 2 * flat + TAU * r,
    n = round(loop / 0.735),
    dir = Math.sign(v),
    b = new K.Board();
  const ball = [X, y - 0.8, z, (x1 - x0) / 2 + 3],
    pads = many(ctx, id, padParts(w)(K), n, { ball });
  for (const s of [-1, 1]) {
    const e = z + s * (w / 2 + 0.17); // side beams with round ends, feet, idler bolts
    const ring = [];
    for (let i = 0; i <= 10; i++) ring.push([a1 - X + 0.42 * sin((i / 10) * PI), -0.42 * cos((i / 10) * PI)]);
    for (let i = 0; i <= 10; i++) ring.push([a0 - X - 0.42 * sin((i / 10) * PI), 0.42 * cos((i / 10) * PI)]);
    b.plate(ring, -0.1, 0.1, { bevel: 0.035, at: K.at(X, cy, e) });
    b.box(X, cy, e + s * 0.12, flat - 0.6, 0.16, 0.08, { bevel: 0.025 });
    for (let x = a0 + 1; x < a1 - 0.6; x += 2.45)
      b.turned(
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
  ctx.still(id, [b.take('violet')]);
  for (const x of [a0, a1])
    for (const s of [-1, 1]) {
      b.turned(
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
    b.hose(
      [
        [x, cy + 0.18, z - w / 2 - 0.1],
        [x, cy + 0.18, z + w / 2 + 0.1],
      ],
      0.1,
      10,
      { steps: 1 },
    );
  ctx.still(id, [b.take('steel')]);
  for (const x of [a0, a1])
    b.turned(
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
  ctx.still(id, [b.take('black')]);
  const G = gear(ctx, id),
    g = [G.take(), G.take()];
  // Where it is wrung, goo runs out at both sides and down the beam.
  const wet = [];
  for (const x of t.rollers)
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++)
        wet.push([x - dir * (0.25 + i * 0.32), y - 0.34 - 0.05 * i, z + s * (w / 2 + 0.3), 0.75 - 0.18 * i, 0.09]);
  if (wet.length) dripAt(ctx, id, wet);
  const bumps = t.bumps.length ? many(ctx, id, cushion(K), t.bumps.length, { ball }) : null,
    box = t.cargo ? many(ctx, id, blockParts(K), 5, { ball }) : null;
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
      const run = v * time,
        HALF = 0.31;
      for (let i = 0; i < n; i++) {
        let s = (((run + (i / n) * loop) % loop) + loop) % loop;
        if (s < flat) {
          const x = a0 + s,
            k = thick(x);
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
          const L = x1 - x0,
            x = x1 - 0.9 - (((-v * time + i * L * 0.41) % (L * 2.05)) + 0);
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

// ---- what makes a slab a machine: plates with seams and screws on top, a rolled lip, ribs and bolts and lit portholes round its sides
export function trim(ctx, s, { sides = 'nsew', plate = 2.3, drip = true, port = true, lip = true } = {}) {
  const K = ctx.shape,
    id = s.partId,
    b = new K.Board(),
    xs = s.poly.map((p) => p[0]),
    zs = s.poly.map((p) => p[1]),
    w = max(...xs) - min(...xs),
    d = max(...zs) - min(...zs),
    { x, z, top: y } = s,
    D = min(s.depth, 6),
    nx = max(1, round(w / plate)),
    nz = max(1, round(d / plate));
  const flat = s.poly.map(([px, pz]) => [px, -pz]),
    up = K.at(x, y, z, -PI / 2, 0, 0),
    k = (m) => flat.map(([a, c]) => [a * (1 - m / (w / 2)), c * (1 - m / (d / 2))]);
  if (lip) {
    b.plate(k(-0.05), -0.2, 0.022, { bevel: 0.04, at: up }, [k(0.24).reverse()]);
    ctx.still(id, [b.take('violet')]);
  }
  for (let i = 1; i < nx; i++) b.box(x - w / 2 + (i * w) / nx, y, z, 0.045, 0.014, d - 0.5, { bevel: 0.004 });
  for (let i = 1; i < nz; i++) b.box(x, y, z - d / 2 + (i * d) / nz, w - 0.5, 0.014, 0.045, { bevel: 0.004 });
  ctx.still(id, [b.take('dark')]);
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++)
      for (const [p, q] of [
        [-1, -1],
        [1, 1],
      ]) {
        const u = ((i + 0.5) / nx - 0.5) * w + p * (w / nx / 2 - 0.42),
          v = ((j + 0.5) / nz - 0.5) * d + q * (d / nz / 2 - 0.42);
        if (
          s.poly.every(([ax, az], n) => {
            const [bx, bz] = s.poly[(n + 1) % s.poly.length],
              a = (bx - ax) * (v - az) - (bz - az) * (u - ax),
              c = (bx - ax) * -az + (bz - az) * ax;
            return a * c > 0 && abs(a) / hypot(bx - ax, bz - az) > 0.3;
          })
        )
          b.turned(
            [
              [0.085, 0],
              [0.075, 0.014, 1],
              [0, 0.018],
            ],
            10,
            { at: K.at(x + u, y, z + v) },
          );
      }
  const lit = [],
    wet = [];
  for (const [c, dx, dz] of [
    ['n', 0, -1],
    ['s', 0, 1],
    ['e', 1, 0],
    ['w', -1, 0],
  ]) {
    if (!sides.includes(c) || D < 0.7) continue;
    const run = s.poly.filter((p) => abs(p[0] * dx + p[1] * dz - (dx ? w : d) / 2) < 0.05).map((p) => p[dx ? 1 : 0]),
      L = max(0.6, (run.length > 1 ? max(...run) - min(...run) : dx ? d : w) - 0.3),
      o = dx ? w / 2 : d / 2,
      yaw = atan2(dx, dz),
      at = (u, v, out, rx = 0) =>
        K.at(x + dx * (o + out) + dz * u, y - v, z + dz * (o + out) - dx * u, 0, yaw, 0).multiply(
          K.at(0, 0, 0, rx, 0, 0),
        ),
      n = max(1, round(L / 2.1));
    b.box(0, 0, 0, L + 0.3, 0.26, 0.2, { bevel: 0.05, at: at(0, 0.62, 0.06) });
    if (D > 1.6) b.box(0, 0, 0, L + 0.3, 0.34, 0.26, { bevel: 0.06, at: at(0, D - 0.3, 0.08) });
    if (D > 1.6)
      for (let i = 0; i <= n; i++) {
        const u = (i / n - 0.5) * (L - 0.2);
        b.box(0, 0, 0, 0.3, D - 1, 0.18, { bevel: 0.05, at: at(u, D / 2 + 0.1, 0.05) });
      }
    ctx.still(id, [b.take('violet')]);
    for (let i = 0; i <= n; i++) {
      const u = (i / n - 0.5) * (L - 0.2);
      b.turned(
        [
          [0, 0],
          [0.1, 0],
          [0.1, 0.05, 1],
          [0.05, 0.09, 0.7],
          [0, 0.09],
        ],
        10,
        { at: at(u, 0.62, 0.15, PI / 2) },
      );
    }
    if (port && D > 3)
      for (let i = 0; i < n; i += 2) {
        const u = ((i + 0.5) / n - 0.5) * (L - 0.2);
        b.turned(
          [
            [0.36, 0],
            [0.5, 0, 0.7],
            [0.52, 0.1, 1],
            [0.44, 0.17, 1],
            [0.36, 0.12, 0.8],
            [0.36, 0],
          ],
          24,
          { at: at(u, 1.85, 0.02, PI / 2) },
        );
        lit.push(at(u, 1.85, 0.04, PI / 2));
      }
    ctx.still(id, [b.take('steel')]);
    if (drip)
      for (let u = 0.5 - L / 2, q = 0; u < L / 2 - 0.2; u += 0.55 + 1.3 * K.noise(u * 3.1 + x, q * 5.3, z), q++)
        wet.push([
          x + dx * (o + 0.13) + dz * u,
          y - 0.76,
          z + dz * (o + 0.13) - dx * u,
          0.2 + 0.5 * K.noise(q * 4.7, u, x),
          0.05 + 0.05 * K.noise(u, q * 3.9, z),
        ]);
  }
  if (wet.length) dripAt(ctx, id, wet);
  if (lit.length) {
    for (const m of lit)
      b.turned(
        [
          [0, 0.03],
          [0.4, 0.02],
          [0.4, 0],
        ].reverse(),
        20,
        { at: m },
      );
    ctx.still(id, [b.take('amber')]);
  } else
    ctx.still(
      id,
      [b.take('steel')].filter((p) => p.geometry.attributes.position.count),
    );
}

// ---- the frame of a roller: a stout cheek on each side, bearing, gears, lamp
function cheeks(ctx, id, x, y, z, half, { high: tall = 1.75, deep = 1.5, lamps = true } = {}) {
  const K = ctx.shape,
    b = new K.Board(),
    out = [];
  const low = (s) => (id === 'p3' && s < 0 ? 1.2 : tall); // in part 3 one looks from the north: that side is low
  for (const s of [-1, 1]) {
    const high = low(s),
      e = z + s * (half + 0.36),
      arc = [];
    for (let i = 0; i <= 8; i++) {
      const a = (i / 8) * PI;
      arc.push([0.46 * cos(a), high - 0.46 + 0.46 * sin(a)]);
    }
    b.plate(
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
    b.box(x, y - deep + 0.2, e + s * 0.24, 1.7, 0.3, 0.26, { bevel: 0.05 });
    b.box(x, y - 0.62, e + s * 0.22, 0.24, 0.9, 0.2, { bevel: 0.04 });
    ctx.still(id, [b.take('violet')]);
    b.turned(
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
      b.turned(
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
  ctx.still(id, [b.take('steel')]);
  return {
    lamps: lamps ? [-1, 1].map((s) => lampAt(ctx, id, x, y + low(s) + 0.08, z + s * (half + 0.36))) : [],
    e: out,
  };
}
export const wringer = (ctx, t) => {
  const id = t.partId,
    { x, y, z } = t.at,
    half = t.wide / 2,
    D = t.soft ? share(ctx, id, 'roll', spongeRoll, 4) : drum(ctx, id),
    d = D.take(),
    B = bead(ctx, id),
    k = B.take(),
    wet = ctx.L.things.some((o) => o.view === 'belt' && o.bumps.length && o.rollers.includes(x) && o.at.z === z),
    F = wet && plume(ctx, id),
    f = wet && F.take(4),
    G = gear(ctx, id),
    H = small(ctx, id),
    g = G.take(),
    h = H.take(),
    c = cheeks(ctx, id, x, y, z, half);
  let jolt = 0;
  return {
    tick(dt, time) {
      const a = (t.speed * time) / R,
        side = z + half + 0.36 + 0.36;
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
  const K = ctx.shape,
    id = t.partId,
    { x, y, z } = t.at,
    half = t.wide / 2,
    b = new K.Board(),
    D = drum(ctx, id),
    d = D.take(),
    B = bead(ctx, id),
    k = B.take(),
    G = gear(ctx, id),
    g = G.take(),
    H = small(ctx, id),
    h = H.take();
  for (const s of [-1, 1]) {
    const e = z + s * (half + 0.42);
    b.box(x, y + 5.55, e, 1.6, 1.5, 0.5, { bevel: 0.07 });
    if (s < 0) continue; // it hangs from its far side only: from the north one sees right under it
    for (const q of [-1, 1]) {
      b.box(x + q * 0.72, y + 2.3, e, 0.26, 7.8, 0.5, { bevel: 0.07 });
      b.box(x + q * 0.72, y + 5.1, e + 0.1, 0.36, 2.6, 0.7, { bevel: 0.09 });
    }
    b.box(x, y - 0.75, e, 1.5, 1.3, 0.5, { bevel: 0.07 });
    b.box(x, y - 1.35, e, 2.1, 0.5, 0.8, { bevel: 0.07 });
  }
  // The box on top is hollow: the yoke goes up into it.
  for (const s of [-1, 1]) b.box(x + s * 0.72, y + 5.45, z, 0.22, 1.5, t.wide + 1.3, { bevel: 0.06 });
  b.box(x, y + 6.3, z, 1.8, 0.36, t.wide + 1.7, { bevel: 0.08 });
  ctx.still(id, [b.take('violet')]);
  for (const s of [-1, 1]) {
    ctx.still(id, stripes(K, t.wide - 0.3, 0.34, K.at(x + s * 0.86, y + 4.98, z, 0, (s * PI) / 2, 0)));
    for (const e of [-1.4, 1.4])
      b.turned(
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
  ctx.still(id, [b.take('black')]);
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
      b.turned(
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
  for (const s of [1]) b.box(x, y + 2.3, z + s * (half + 0.14), 0.34, 4.9, 0.07, { bevel: 0.02 });
  ctx.still(id, [b.take('steel')]); // rails
  const Y = share(
      ctx,
      id,
      'yoke' + t.wide,
      () => {
        b.box(0, 1.42, 0, 1.02, 0.74, t.wide - 0.35, { bevel: 0.07 });
        for (const s of [-1, 1]) b.box(0, 0.5, s * (half - 0.06), 0.62, 1.7, 0.16, { bevel: 0.05 });
        const v = b.take('violet');
        for (const e of [-1.4, 1.4])
          b.turned(
            [
              [0.17, 1.7],
              [0.17, 5.4],
            ],
            20,
            { at: K.at(0, 0, e) },
          );
        return [v, b.take('steel')];
      },
      4,
    ),
    yoke = Y.take();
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
    ),
    l = ctx.light(id, '#ff9a2e', 26, [x, y + 3.4, z], 11);
  return {
    tick(dt, time) {
      const up = t.solid.top - 1.45,
        a = (t.speed * time) / R,
        shake = t.ouch * 0.08 * sin(time * 70);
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
  const K = ctx.shape,
    id = t.partId,
    { x, y, z } = t.at,
    half = t.wide / 2,
    D = share(ctx, id, 'roll', spongeRoll, 4),
    d = D.take(),
    W = share(ctx, id, 'wheel', gearParts(18, R1, 0.2, 'violet'), 6),
    w = W.take(2),
    cy = y - R;
  if (t.i === 0) {
    const b = new K.Board(),
      dz = 1.25,
      dy = 1.45,
      y0 = y - 1.45;
    for (const s of [-1, 1]) {
      const e = x + s * (half + 0.3),
        at = K.at(e, y0, z, 0, -PI / 2, 0),
        step = [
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
      b.plate(step.map(([u, v]) => [-u, v]).reverse(), -0.14, 0.14, { bevel: 0.05, at: K.at(e, y0, z, 0, -PI / 2, 0) });
      b.box(e, y0 + 0.12, z + dz, 0.5, 0.24, 4.3, { bevel: 0.05 });
    }
    ctx.still(id, [b.take('violet')]);
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++)
        b.turned(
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
    ctx.still(id, [b.take('steel')]);
    for (const s of [-1, 1]) lampAt(ctx, id, x + s * (half + 0.3), y0 + dy * 2 + 1.34, z + dz * 2.6);
    ctx.light(id, '#ffa040', 22, [x, y0 + 5.6, z + 1], 11);
  }
  // Phases so that tooth meets gap up the pile, for one direction of turning after the other.
  const N = 18,
    up = Math.atan2(1.45, 1.25),
    phase = [0, 0.5, 0][t.i] * (TAU / N);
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
  const K = ctx.shape,
    id = t.partId,
    { x, y, z } = t.at,
    b = new K.Board(),
    arch = [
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
  b.plate(arch, -1.2, 1.2, { bevel: 0.09, at: K.at(x, y, z, 0, PI / 2, 0) });
  ctx.still(id, [b.take('violet')]);
  for (const s of [-1, 1]) {
    ctx.still(id, stripes(K, 4.3, 0.36, K.at(x + s * 1.24, y + 1.98, z, 0, (s * PI) / 2, 0)));
    ctx.set(id, 'lever-hatch', { at: [x + s * 1.24, y + 2.5, z - 1], yaw: (s * PI) / 2, size: 1.15 });
    ctx.set(id, 'gauge', { at: [x + s * 1.24, y + 2.6, z + 1], yaw: (s * PI) / 2, size: 1.25 });
  }
  const flap = many(
    ctx,
    id,
    (() => {
      b.box(0, -0.62, 0, 0.05, 1.24, 0.5, { bevel: 0.02 });
      return [b.take('black')];
    })(),
    16,
  );
  return {
    tick(dt, time) {
      for (let i = 0; i < 16; i++) {
        const s = i < 8 ? -1 : 1,
          q = i % 8;
        flap.put(i, pose(x + s * 1.02, y + 1.6, z + (q - 3.5) * 0.53, 0, 0, -0.75 + 0.16 * sin(time * 7 + i * 1.9)));
      }
      flap.done();
    },
  };
};

// ---- somebody's own press. What goes in comes out flat, and does not mind much.
export const flatpress = (real, t) => {
  // turned: the whole machine a quarter round, so that things go through it to +z
  const id = t.partId,
    W = t.turned
      ? new T.Matrix4()
          .makeTranslation(t.at.x, t.at.y, t.at.z)
          .multiply(new T.Matrix4().makeRotationY(-PI / 2))
          .multiply(new T.Matrix4().makeTranslation(-t.at.x, -t.at.y, -t.at.z))
      : new T.Matrix4(),
    at = (m) => m.premultiply(W),
    ctx = Object.create(real, { still: { value: (i, parts) => real.still(i, parts, W) } }),
    { x, y, z } = t.at,
    half = t.wide / 2,
    K = ctx.shape,
    D = drum(real, id),
    d = D.take(),
    G = gear(real, id),
    g = G.take(),
    H = small(real, id),
    h = H.take(),
    b = new K.Board();
  cheeks(ctx, id, x, y, z, half, { high: 2, deep: 0.02, lamps: false });
  t.always = true;
  b.box(x + 1.15, y + 0.06, z, 1.7, 0.12, t.wide, { bevel: 0.03 });
  b.block(
    [
      [-1.55, 0],
      [-0.45, 0],
      [-0.45, 0.1],
      [-1.55, 0.02],
    ].flatMap(([u, v]) => [-half, half].map((e) => [x + u, y + v, z + e])),
    { bevel: 0.01 },
  );
  ctx.still(id, [b.take('steel')]);
  ctx.still(id, stripes(K, t.wide - 0.2, 0.3, K.at(x - 1.85, y + 0.015, z, -PI / 2, 0, PI / 2)));
  let last = null,
    base = 1;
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
  let help = null,
    mate = null;
  return {
    tick(dt, time) {
      const a = ((t.busy ? 5 : t.speed) * time) / R,
        sh = (t.ouch + t.busy * 0.6) * 0.06 * sin(time * 70),
        sc = t.wide / LEN;
      D.m.put(d, at(pose(x, y + HUB + sh + t.busy * 0.1, z, 0, 0, a, 1, 1, sc - 0.04)));
      D.m.done();
      G.m.put(g, at(pose(x, y + HUB, z + half + 0.72, 0, 0, a)));
      G.m.done();
      H.m.put(h, at(pose(x + 0.42, y + HUB - 0.33, z + half + 0.72, 0, 0, (-a * 14) / 9, 0.6)));
      H.m.done();
      if (t.foe) {
        const v = t.through,
          up = max(0, min(1, (t.t - 1.5) / 0.5)),
          spring = up < 1 ? up * up * (3 - 2 * up) : 1,
          thin = 0.075 + (1 - 0.075) * (1 - min(1, max(0, v * 1.6)));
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
// A big yellow handwheel: "turn me". The same one lies under Cobra in part 5. In the plane y = 0, middle of its rim at 1.15.
export const handwheel = (K) => {
  const b = new K.Board(),
    rim = K.skin(
      'brass',
      'rim',
      (u, v) => {
        const a = u * TAU,
          p = v * TAU,
          w = 0.13 + 0.014 * cos(a * 14);
        return [(1.15 + w * cos(p)) * sin(a), 0.14 * sin(p), (1.15 + w * cos(p)) * cos(a)];
      },
      72,
      12,
      true,
    ),
    N = rim.geometry.attributes.normal;
  if (N.getZ(0) < 0) {
    const I = rim.geometry.index.array;
    for (let j = 0; j < I.length; j += 3) [I[j], I[j + 1]] = [I[j + 1], I[j]];
    for (let j = 0; j < N.array.length; j++) N.array[j] *= -1;
  }
  for (let i = 0; i < 4; i++)
    b.hose(
      [
        [0, 0, 0.2],
        [0.05, 0.03, 0.7],
        [0, 0, 1.1],
      ],
      0.08,
      10,
      { at: K.at(0, 0, 0, 0, (i * PI) / 2, 0), steps: 6 },
    );
  b.turned(
    [
      [0, -0.16],
      [0.28, -0.16, 0.8],
      [0.28, 0.16, 0.8],
      [0, 0.18],
    ],
    20,
    {},
  );
  return [rim, b.take('brass')];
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

export const dial = (ctx, t) => {
  const n = split(ctx, t.partId, 'gauge', [t.at.x, t.at.y, t.at.z], t.yaw, 1.15);
  return {
    tick(dt, time) {
      if (n.needle) turn(n.needle, -t.a * 1.5 + 0.05 * sin(time * 13));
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
void floor;
void exp;
