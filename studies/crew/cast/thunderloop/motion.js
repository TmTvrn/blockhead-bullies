// The physics of a ring on a floor, worked out once and looked up afterwards.
// A ring stands by five numbers: its middle x, z, its heading w (turn about the vertical), its lean a (0 upright, + falls on its back) and its own turn f.
// Pure rolling: the point that touches the floor stands still, so f' = -(speed of the middle along the ring's plane) / R - w' sin(a).
import * as T from 'three';
import { ease, clamp01 } from '../../../../game/src/core/math.js';
import { R, WIDE } from './model.js';
const { sin, cos, max, PI, tanh, floor, min, round, atan2, abs, hypot } = Math,
  TAU = 2 * PI,
  FINE = 240,
  G = 62;
// What can touch the floor, as circles round the axle: [radius, how far to the front].
const RIMS = [
  [R, WIDE],
  [2.95, 0.45],
  [2.81, 0.55],
  [2.72, 0.6],
  [R, -WIDE],
  [2.95, -0.45],
  [2.81, -0.55],
  [2.72, -0.6],
];
export const height = (a) => {
  const s = sin(a),
    c = abs(cos(a));
  let h = 0;
  for (const [r, z] of RIMS) h = max(h, r * c - z * s);
  return h;
};
// Where the middle is when the ring stands on the spot (x, z) with this heading and lean.
export const over = (x, z, w, a) => {
  const d = R * sin(a) - WIDE * tanh(a * 8) * cos(a);
  return [x - sin(w) * d, z - cos(w) * d];
};
export function roll(time, path, f0 = 0) {
  const n = Math.round(time * FINE),
    keys = ['x', 'z', 'w', 'a', 'f', 'r'],
    out = Object.fromEntries(keys.map((k) => [k, new Float32Array(n + 1)]));
  let f = f0,
    last = null;
  for (let i = 0; i <= n; i++) {
    const q = path(i / FINE, 1 / FINE);
    if (last) {
      const vx = (q.x - last.x) * cos(q.w) - (q.z - last.z) * sin(q.w);
      f += -vx / R - (q.w - last.w) * sin((q.a + last.a) / 2);
    }
    last = { ...q };
    for (const k of keys) out[k][i] = k === 'f' ? f : (q[k] ?? 0);
  }
  out.time = time;
  return out;
}
export const look = (t, u, o) => {
  const x = clamp01(u / t.time) * (t.x.length - 1),
    i = min(t.x.length - 2, floor(x)),
    k = x - i;
  for (const n of ['x', 'z', 'w', 'a', 'f', 'r']) o[n] = t[n][i] + (t[n][i + 1] - t[n][i]) * k;
  return o;
};
// A coin that runs out (Euler's disk): it sinks slowly at first and then all at once, while its wobble gets faster and faster. k 0..1 -> how far it still stands up, 1..0.
const END = 0.01;
export const sink = (k) => ((1 - clamp01(k) + END) ** 0.42 - END ** 0.42) / ((1 + END) ** 0.42 - END ** 0.42); // END: so that the last clap takes three pictures, not one

// ---- "Loop the loop!": once round you, leaning in, two pirouettes on the spot, and then the coin.
export const LOOP = 1.85,
  SPIN = 1.15,
  COIN = 2.6,
  RC = 2.55,
  FROM = -0.75;
export const loop = (() => {
  const run = (fix) => {
    let ang = 0,
      w = 0,
      r = 0;
    const goal = TAU;
    let norm = 0;
    const speed = (q) => ease(q / 0.2) * (1 - 0.3 * ease((q - 0.75) / 0.25));
    for (let i = 0; i < 1000; i++) norm += speed(i / 1000) / 1000;
    return roll(LOOP + SPIN + COIN, (t, dt) => {
      if (t <= LOOP) {
        ang = min(goal, ang + (goal / norm) * speed(t / LOOP) * (dt / LOOP));
        w = -ang;
        const k = t / LOOP,
          a = -0.6 * ease(k / 0.3) * (1 - ease((k - 0.78) / 0.22)),
          [x, z] = over(RC * sin(ang) + FROM * (1 - ease(t / 0.35)), RC * (1 - cos(ang)), w, a);
        return { x, z, w, a, r: 0 };
      }
      const s = t - LOOP;
      if (s <= SPIN) {
        const k = s / SPIN;
        w -= (3.4 + 11.5 * ease(k / 0.45) - 4 * ease((k - 0.6) / 0.4)) * dt;
        w += (fix * dt) / SPIN;
        return { x: 0, z: 0, w, a: 0.02 * k, r: 0 };
      }
      const k = (s - SPIN) / COIN,
        a = 0.02 + (PI / 2 - 0.02) * (1 - sink(k)),
        dw = -(7.4 + 3.5 * (1 - k) ** 2 + 25 * k ** 5) * dt,
        free = ease((a - 0.2) / 0.55);
      w += dw;
      r -= dw * free;
      return { x: 0.5 * sin(k * 5) * (1 - k), z: -R * ease(k / 0.9), w, a, r };
    });
  };
  const t = run(0),
    n = t.w.length - 1,
    end = t.w[n] + t.r[n];
  return run(TAU * round(end / TAU) - end);
})();
export const flatTurn = loop.f[loop.f.length - 1] + loop.w[loop.w.length - 1]; // how the ring lies when it has come to rest, his face the right way up
// Times at which the coin's edge comes round to the front again: that is when it rings.
export const RINGS = (() => {
  const l = [],
    n = Math.round((LOOP + SPIN) * FINE);
  let c = floor(loop.w[n] / TAU);
  for (let i = n; i < loop.w.length; i++) {
    const q = floor(loop.w[i] / TAU);
    if (q !== c) {
      c = q;
      l.push(i / FINE - LOOP - SPIN);
    }
  }
  return l;
})();

// ---- The ring runs away from him, once round, and lies down beside him.
export const FREE = 1.55,
  DROP = 1.25,
  HOME = [-4.75, -0.7],
  SLIP = 2.1;
export const away = (() => {
  const P = [
      [-1.5, -SLIP],
      [0, -SLIP],
      [2.9, -2.2],
      [5.2, 0.3],
      [4.4, 3.6],
      [0.8, 5.0],
      [-2.9, 4.0],
      [-4.8, 1.7],
      HOME,
      [-4.0, -2.6],
    ].map(([x, z]) => new T.Vector3(x, 0, z)),
    c = new T.CatmullRomCurve3(P.slice(1, 9)),
    p = new T.Vector3(),
    d = new T.Vector3();
  let w = 0,
    last = 0;
  return roll(FREE + DROP, (t, dt) => {
    const k = min(1, t / FREE),
      s = k * (0.62 + 0.38 * k) * 1;
    c.getPointAt(min(1, s), p);
    c.getTangentAt(min(1, s), d);
    if (t <= FREE) {
      let q = -atan2(d.z, d.x);
      while (q - w > PI) q -= TAU;
      while (q - w < -PI) q += TAU;
      last = (q - w) / dt;
      w = q;
      return { x: p.x, z: p.z, w, a: -0.42 * ease(t / 0.35) };
    }
    const j = (t - FREE) / DROP;
    w -= (3.2 + 24 * j ** 4) * dt;
    return { x: HOME[0], z: HOME[1], w, a: -(0.42 + (PI / 2 - 0.42) * (1 - sink(j))) };
  });
})();
export const AWAYRINGS = (() => {
  const l = [],
    n = Math.round(FREE * FINE);
  let c = floor(away.w[n] / TAU);
  for (let i = n; i < away.w.length; i++) {
    const q = floor(away.w[i] / TAU);
    if (q !== c) {
      c = q;
      l.push(i / FINE);
    }
  }
  return l;
})();

// Something thrown: [height, how much of its way it has gone 0..1, landings] after t seconds, from height y with speed vy.
export function thrown(t, y, vy, ground, bounce = 0.36) {
  let way = 0,
    k = 1,
    left = t;
  for (let i = 0; i < 5; i++) {
    const T0 = (vy + Math.sqrt(max(0, vy * vy + 2 * G * (y - ground)))) / G;
    if (left < T0) return [y + vy * left - (G / 2) * left * left, way + k * left, i];
    left -= T0;
    way += k * T0;
    vy = (G * T0 - vy) * bounce;
    y = ground;
    k *= 0.6;
    if (vy < 2.4) break;
  }
  return [ground, way + (k * (1 - Math.exp(-4 * left))) / 4, 9];
}
void hypot;
