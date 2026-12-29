// The drawn signs of a blow: a star that flashes, a broken ring that grows, rays that fly out. Few of each; the oldest makes room.
//   const { flash, ring, ray, tick } = makeFlares(fx)      fx = makeFx of fx.js, whose sprites and strokes they draw with
import * as T from 'three';
import { TAU, hash, min, paint, random, smooth, square } from './pool.js';
const V0 = new T.Vector3(),
  V1 = new T.Vector3(),
  gold = paint('#ffb21c'),
  orange = paint('#ff6a10'),
  cream = paint('cream'),
  warm = paint('#ff8a2a');

export function makeFlares(fx) {
  const flashes = Array.from({ length: 10 }, () => ({
      age: 9,
      life: 1,
      x: 0,
      y: 0,
      z: 0,
      size: 1,
      points: 9,
      turn: 0,
      inner: 0.5,
      near: 0.1,
      color: gold,
      rim: orange,
    })),
    rings = Array.from({ length: 6 }, () => ({
      age: 9,
      life: 1,
      p: new T.Vector3(),
      u: new T.Vector3(),
      v: new T.Vector3(),
      r: 1,
      wide: 0.05,
      seed: 0,
      n: 5,
    })),
    rays = Array.from({ length: 24 }, () => ({
      age: 9,
      life: 1,
      p: new T.Vector3(),
      d: new T.Vector3(),
      long: 1,
      wide: 0.03,
      seed: 0,
    }));
  let nf = 0,
    nr = 0,
    ny = 0;
  const flash = (x, y, z, size, life, points = 9, inner = 0.5, near = 0.1, color = gold, rim = orange) => {
      const s = flashes[nf++ % flashes.length];
      s.age = 0;
      s.life = life;
      s.x = x;
      s.y = y;
      s.z = z;
      s.size = size;
      s.points = points;
      s.inner = inner;
      s.near = near;
      s.color = color;
      s.rim = rim;
      s.turn = random() * TAU;
    },
    ring = (p, axis, r, wide, life, n = 5) => {
      const s = rings[nr++ % rings.length];
      s.age = 0;
      s.life = life;
      s.p.copy(p);
      square(axis, s.u, s.v);
      s.r = r;
      s.wide = wide;
      s.seed = random() * 30;
      s.n = n;
    },
    ray = (p, d, from, long, wide, life) => {
      const s = rays[ny++ % rays.length];
      s.age = 0;
      s.life = life;
      s.p.copy(p).addScaledVector(d, from);
      s.d.copy(d);
      s.long = long;
      s.wide = wide;
      s.seed = random() * 40;
    };
  function drawFlashes(dt) {
    for (let i = 0; i < flashes.length; i++) {
      const s = flashes[i],
        t = s.age / s.life;
      s.age += dt;
      if (t >= 1) continue;
      const k = 0.55 + 0.45 * (1 - (1 - min(1, t * 2.6)) ** 2);
      fx.sprites.star(
        s.x,
        s.y,
        s.z,
        s.size * k,
        s.points,
        s.turn,
        s.inner,
        t < 0.4 ? 0 : 0.34 + 0.52 * smooth(0.4, 1, t),
        s.color,
        s.rim,
        1,
        s.near,
      );
      if (t < 0.6) fx.sprites.glow(s.x, s.y, s.z, s.size * 1.7, warm, 0.3 * (1 - t / 0.6), 0, 0);
    }
  }
  function drawRings(dt) {
    for (let i = 0; i < rings.length; i++) {
      const s = rings[i],
        t = s.age / s.life;
      s.age += dt;
      if (t >= 1) continue;
      const k = s.r * (0.25 + 0.75 * (1 - (1 - t) ** 3));
      V0.copy(s.u).multiplyScalar(k);
      V1.copy(s.v).multiplyScalar(k);
      for (let j = 0; j < s.n; j++) {
        const h = hash(s.seed + j);
        fx.strokes.arc(
          s.p,
          V0,
          V1,
          (j / s.n) * TAU + h,
          (TAU / s.n) * (0.55 + 0.35 * h) * (1 - 0.6 * smooth(0.4, 1, t)),
          s.wide * (1.2 - t * 0.9) * (0.7 + 0.6 * h),
          cream,
          0.95 * (1 - smooth(0.75, 1, t)),
          0.9,
          0.55,
          s.seed + j,
          0,
          0.06,
          0.5,
        );
      }
    }
  }
  function drawRays(dt) {
    for (let i = 0; i < rays.length; i++) {
      const s = rays[i],
        t = s.age / s.life;
      s.age += dt;
      if (t >= 1) continue;
      const a = s.long * smooth(0, 0.4, t),
        b = s.long * smooth(0.2, 1, t);
      fx.strokes.line(
        s.p.x + s.d.x * b,
        s.p.y + s.d.y * b,
        s.p.z + s.d.z * b,
        s.d.x * (a - b + 0.001),
        s.d.y * (a - b + 0.001),
        s.d.z * (a - b + 0.001),
        0,
        0,
        0,
        s.wide,
        cream,
        0.95,
        0.9,
        0.7,
        s.seed,
        0.45,
      );
    }
  }
  return {
    flash,
    ring,
    ray,
    tick(dt) {
      drawFlashes(dt);
      drawRings(dt);
      drawRays(dt);
    },
  };
}
