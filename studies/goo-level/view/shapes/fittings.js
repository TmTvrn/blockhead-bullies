// Fittings of the machines of parts 3 and 4: drips, gears, lamps, warning stripes, trims, the handwheel (used by parts/p3, p4, p5 and drain).

import * as T from 'three';
import { TAU, share } from './instanced.js';

const { cos, sin, PI, round, max, min, abs, hypot, atan2 } = Math;

// Drips of part 3 are collected and hang there as one lot per place (flushed by parts/p3/decor.js); everybody else's go straight out.
const wetList = new WeakMap();

export const dripAt = (ctx, id, list) => {
  if (id !== 'p3') return ctx.slime?.drips?.(id, list);
  let l = wetList.get(ctx.L);
  if (!l) wetList.set(ctx.L, (l = []));
  l.push(...list);
};

export const flushDrips = (ctx) => {
  const l = wetList.get(ctx.L);
  if (l?.length) ctx.slime?.drips?.('p3', l.splice(0));
};

const cogOf = (K, n, r) => {
  const t = (TAU * r) / n / 2;
  return K.cog(n, r - t * 0.75, r + t * 0.6, 0.56, 0.3);
};
const gearHoles = (K, r, sides) =>
  [0, 1, 2, 3, 4].map((i) => {
    const a = ((i + 0.5) / 5) * TAU;
    return K.circle(r * 0.2, sides, cos(a) * r * 0.54, sin(a) * r * 0.54);
  });
export const gearParts =
  (n, r, wide, kind = 'steel') =>
  (K) => {
    const b = new K.Board(),
      holes = gearHoles(K, r, r > 0.7 ? 12 : 7);
    b.plate(cogOf(K, n, r), -wide / 2, wide / 2, { bevel: 0.022 }, holes);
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

// What throws its shadow: the same teeth and holes, cut out of a plain sheet.
export const gearShadow = (n, r, wide) => (K) => {
  const flat = (line) => line.map(([x, y]) => new T.Vector2(x, y)),
    sheet = new T.Shape(flat(cogOf(K, n, r)));
  sheet.holes = gearHoles(K, r, 7).map((line) => new T.Path(flat(line)));
  return new T.ExtrudeGeometry(sheet, { depth: wide, bevelEnabled: false }).translate(0, 0, -wide / 2);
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

export const gear = (ctx, id) => share(ctx, id, 'gear', gearParts(14, 0.5, 0.14), 16, { shadow: false });

export const small = (ctx, id) => share(ctx, id, 'small', gearParts(9, 0.32, 0.18, 'violet'), 9, { shadow: false });

const lamp = (ctx, id) => share(ctx, id, 'lamp', lampParts, 24);

export const lampAt = (ctx, id, x, y, z, rx = 0, rz = 0) => {
  ctx.still(id, lampFoot(ctx.shape), ctx.shape.at(x, y, z, rx, 0, rz));
  const p = lamp(ctx, id),
    i = p.take(),
    m = ctx.shape.at(x, y + (rx || rz ? 0 : 0.02), z, rx, 0, rz);
  p.m.put(i, m);
  return {
    set(on) {
      if (on === this.on) return;
      this.on = on;
      on ? p.m.put(i, m) : p.m.hide(i);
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
