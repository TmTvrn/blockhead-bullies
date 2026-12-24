// Shapes cut from paper: stars, crescents, blades, clouds and cracks. Each one
// snaps to full size, holds for a beat, then is eaten away from the inside.
// Edges stay hard from first frame to last, so nothing here ever fades.
import { clamp01, ease } from '../../core/math.js';
import { ink } from '../../core/palette.js';
import { Layer } from './marks.js';

const { sin, cos, PI, abs, max, min, floor, hypot, atan2, exp } = Math,
  TAU = 2 * PI;
const POOL = 72,
  EDGE = 0.052;
// The same shape for the same seed, without a random generator to keep.
const grain = (seed, i) => {
  const v = sin(seed * 12.9898 + i * 78.233) * 43758.5453;
  return v - floor(v);
};
const snap = (p, by) => 1 - (1 - clamp01(p / by)) ** 3;

const rimR = new Float32Array(96),
  rimA = new Float32Array(96);

export function makeCuts(scene, lens, { reduce = false } = {}) {
  const low = new Layer(scene, 'Paper on the ground', { verts: 9000, order: 3 });
  const top = new Layer(scene, 'Paper in the air', { verts: 12000, overlay: true, order: 9 });
  const pool = Array.from({ length: POOL }, () => ({ live: false }));
  let next = 0,
    seed = 1;

  // a: main colour, b: second tone, c: edge (0 for none).
  function cut(kind, x, y, z, r, life, a, b = 0, c = ink) {
    const o = pool[next];
    next = (next + 1) % POOL;
    o.live = true;
    o.kind = kind;
    o.x = x;
    o.y = y;
    o.z = z;
    o.r = r;
    o.life = life;
    o.a = a;
    o.b = b;
    o.c = c;
    o.age = 0;
    o.back = o.wall = false;
    o.seed = seed = (seed % 997) + 1;
    o.flat = false;
    o.n = 9;
    o.r0 = 0.46;
    o.w = 0.2;
    o.hold = 0.42;
    o.aim = 0;
    o.wide = 0;
    o.turn = 0;
    o.spin = 0;
    o.fan = TAU;
    o.square = false;
    o.close = false;
    o.core = 0.56;
    o.edge = EDGE;
    o.vx = o.vy = o.vz = 0;
    o.drag = 5;
    o.yaw = 0;
    o.even = false;
    o.pull = 0;
    return o;
  }

  // A band between two copies of one outline, k0 and k1 times its size.
  function band(l, m, k0, k1, out = 0) {
    if ((k1 <= k0 && !out) || !l.room(m * 2 + 2)) return;
    const ix = l.idx.array;
    for (let i = 0; i <= m; i++) {
      const j = i % m,
        a = rimA[j],
        r = rimR[j],
        p = max(0, r * k0 - (k0 > 0 ? out * 0.6 : 0)),
        q = r * k1 + out,
        s = sin(a),
        c = cos(a);
      const n = l.dot(p * c, p * s);
      l.dot(q * c, q * s);
      if (i < m) {
        ix[l.i++] = n;
        ix[l.i++] = n + 1;
        ix[l.i++] = n + 3;
        ix[l.i++] = n;
        ix[l.i++] = n + 3;
        ix[l.i++] = n + 2;
      }
    }
  }
  function layers(l, o, m, hole, size = 1) {
    if (hole >= 1) return;
    if (o.c) {
      l.tint(o.c);
      band(l, m, hole, size, o.edge);
    }
    l.tint(o.a);
    band(l, m, hole, size);
    if (o.b && hole < o.core) {
      l.tint(o.b);
      band(l, m, hole, size * o.core);
    }
  }
  // A flat kite from one point to another, fattest at `belly` along the way.
  function blade(l, x0, y0, x1, y1, w, out = 0, belly = 0.34) {
    const dx = x1 - x0,
      dy = y1 - y0,
      d = hypot(dx, dy) || 1e-6,
      ux = dx / d,
      uy = dy / d;
    x0 -= ux * out * 2;
    y0 -= uy * out * 2;
    x1 += ux * out * 2.4;
    y1 += uy * out * 2.4;
    w += out;
    const mx = x0 + (x1 - x0) * belly,
      my = y0 + (y1 - y0) * belly;
    l.quad(x0, y0, mx - uy * w, my + ux * w, x1, y1, mx + uy * w, my - ux * w);
  }

  const draw = {
    // Small ones are drawn twice and wobble. A big one would flicker.
    star(l, o, p) {
      const n = o.n,
        m = n * 2,
        drawing = o.even || reduce || o.r > 1.8 ? 0 : floor(o.age * 20) % 2,
        s = o.seed + drawing * 31;
      const up = snap(p, 0.16),
        q = ease((p - o.hold) / (1 - o.hold)),
        ca = cos(o.aim),
        sa = sin(o.aim),
        turn = o.turn + o.spin * p;
      const size = o.close ? up * (1 - q) : 0.62 + 0.38 * up + 0.1 * q;
      if (size < 0.02) return;
      for (let i = 0; i < m; i++) {
        const a = turn + (i * PI) / n + (o.even ? 0 : (((grain(s, i) - 0.5) * 0.5) / n) * PI),
          tip = i % 2 === 0;
        let r = o.r * size * (tip ? (o.even ? 1 : 0.7 + 0.42 * grain(s, i + 50)) : o.r0 * (o.even ? 1 : 0.86 + 0.28 * grain(s, i + 90)));
        if (o.wide && tip) {
          // Longer where the blow was going, stubby where it came from.
          const along = cos(a) * ca + sin(a) * sa;
          r *= 1 + o.wide * (along > 0 ? along * along : -0.35 * along * along);
        }
        rimA[i] = a;
        rimR[i] = r;
      }
      layers(l, o, m, o.close ? 0 : q * 1.02);
    },
    // Thick on one side, thin on the other: a ring drawn by hand.
    ring(l, o, p) {
      const q = snap(p, 0.42),
        thin = 1 - ease((p - o.hold) / (1 - o.hold)),
        steps = o.square ? 24 : 46,
        r = o.r * (o.r0 + (1 - o.r0) * q);
      if (thin < 0.02) return;
      for (let pass = 0; pass < 3; pass++) {
        const hue = pass === 0 ? o.c : pass === 1 ? o.a : o.b;
        if (!hue) continue;
        if (!l.room(steps * 2 + 2)) return;
        l.tint(hue);
        const ix = l.idx.array,
          out = pass === 0 ? o.edge * min(1, thin * 2) : 0,
          share = pass === 2 ? 0.42 : 1;
        for (let i = 0; i <= steps; i++) {
          const a = o.turn + (i * TAU) / steps,
            k = o.square ? 1 / max(abs(cos(a - o.turn)), abs(sin(a - o.turn))) : 1,
            c = cos(a),
            s = sin(a);
          const w = share * o.w * thin * k * (o.even ? 1 : 0.42 + 0.58 * (0.5 + 0.5 * cos(a - o.aim))),
            R = r * k,
            far = R + out,
            near = max(0, R - w - out);
          const n = l.dot(near * c, near * s);
          l.dot(far * c, far * s);
          if (i < steps) {
            ix[l.i++] = n;
            ix[l.i++] = n + 1;
            ix[l.i++] = n + 3;
            ix[l.i++] = n;
            ix[l.i++] = n + 3;
            ix[l.i++] = n + 2;
          }
        }
      }
    },
    // Blades that leave the centre and thin out on the way.
    shards(l, o, p) {
      const q = snap(p, 0.8),
        thin = 1 - ease((p - 0.35) / 0.65);
      if (thin < 0.03) return;
      for (let pass = o.c ? 0 : 1; pass < 2; pass++)
        for (let i = 0; i < o.n; i++) {
          const g = grain(o.seed, i),
            a = o.aim + (o.fan > 6 ? (i * TAU) / o.n : o.fan * ((i + 0.5) / o.n - 0.5)) + (g - 0.5) * 0.34,
            k = 0.62 + 0.6 * grain(o.seed, i + 40);
          const r1 = o.r * k * (0.35 + 0.65 * q),
            r0 = min(r1, o.r * k * (o.r0 + 0.75 * ease((p - 0.15) / 0.85)));
          l.tint(pass ? (o.b && i % 2 ? o.b : o.a) : o.c);
          blade(l, r0 * cos(a), r0 * sin(a), r1 * cos(a), r1 * sin(a), o.w * thin * (0.7 + 0.6 * g), pass ? 0 : o.edge * 0.7 * thin);
        }
    },
    // One long stroke straight through the middle.
    slash(l, o, p) {
      const q = snap(p, 0.18),
        thin = 1 - ease((p - o.hold) / (1 - o.hold)),
        c = cos(o.aim),
        s = sin(o.aim);
      const a = -o.r * (0.3 + 0.7 * q) * (1 - 0.8 * ease((p - 0.4) / 0.6)),
        b = o.r * (0.5 + 0.5 * q);
      if (thin < 0.03) return;
      if (o.c) {
        l.tint(o.c);
        blade(l, a * c, a * s, b * c, b * s, o.w * thin, o.edge * thin, 0.5);
      }
      l.tint(o.a);
      blade(l, a * c, a * s, b * c, b * s, o.w * thin, 0, 0.5);
      if (o.b) {
        l.tint(o.b);
        blade(l, a * 0.7 * c, a * 0.7 * s, b * 0.7 * c, b * 0.7 * s, o.w * 0.4 * thin, 0, 0.5);
      }
    },
    // Dust: a scalloped blob with one shadow tone. The hole opens at the top.
    cloud(l, o, p) {
      const up = snap(p, 0.3),
        q = ease((p - o.hold) / (1 - o.hold)),
        m = 36,
        R = o.r * (0.45 + 0.55 * up + 0.18 * q);
      if (q >= 1) return;
      for (let i = 0; i < m; i++) {
        const a = (i * TAU) / m;
        rimA[i] = a;
        rimR[i] = R * (0.8 + 0.24 * abs(cos((a * o.n) / 2 + o.seed)));
      }
      const x = l.ox,
        y = l.oy,
        z = l.oz;
      if (o.c) {
        l.tint(o.c);
        band(l, m, q, 1, o.edge);
      }
      l.tint(o.b || o.a);
      band(l, m, q, 1);
      if (o.b) {
        const d = o.r * 0.13 * (1 - q);
        l.ox += l.vx * d;
        l.oy += l.vy * d;
        l.oz += l.vz * d;
        l.tint(o.a);
        band(l, m, min(1, q * 1.12), 0.86);
        l.ox = x;
        l.oy = y;
        l.oz = z;
      }
    },
    // Jagged lines in the floor. They stay a little longer than the noise.
    crack(l, o, p) {
      const up = snap(p, 0.08),
        gone = ease((p - o.hold) / (1 - o.hold));
      if (gone >= 1) return;
      l.tint(o.a);
      for (let i = 0; i < o.n; i++) {
        const a = o.turn + (i * TAU) / o.n + (grain(o.seed, i) - 0.5) * 0.7,
          L = o.r * (0.55 + 0.5 * grain(o.seed, i + 9)) * up;
        let x = o.r * 0.16 * cos(a),
          y = o.r * 0.16 * sin(a),
          was = o.w * (1 - gone);
        for (let k = 1; k <= 3; k++) {
          const t = k / 3,
            b = a + (k < 3 ? (grain(o.seed, i * 7 + k) - 0.5) * 0.55 : 0),
            nx = L * t * cos(b),
            ny = L * t * sin(b),
            w = o.w * (1 - t) * (1 - gone);
          const d = hypot(nx - x, ny - y) || 1,
            ux = -(ny - y) / d,
            uy = (nx - x) / d;
          l.quad(x + ux * was, y + uy * was, nx + ux * w, ny + uy * w, nx - ux * w, ny - uy * w, x - ux * was, y - uy * was);
          x = nx;
          y = ny;
          was = w;
        }
      }
    },
  };

  // Which way a direction in the world points on the screen.
  function facing(yaw, up = 0) {
    const e = lens.elements,
      x = sin(yaw),
      z = cos(yaw);
    return atan2(x * e[4] + up * e[5] + z * e[6], x * e[0] + up * e[1] + z * e[2]);
  }
  // A tapered stroke between two points in the world, turned to face the lens.
  function streak(l, x0, y0, z0, x1, y1, z1, w0, w1, color) {
    const e = lens.elements,
      dx = x1 - x0,
      dy = y1 - y0,
      dz = z1 - z0;
    const X = dx * e[0] + dy * e[1] + dz * e[2],
      Y = dx * e[4] + dy * e[5] + dz * e[6],
      d = hypot(X, Y);
    if (d < 1e-4) return;
    l.upright(x0, y0, z0, lens).tint(color);
    const nx = -Y / d,
      ny = X / d;
    l.quad(nx * w0, ny * w0, X + nx * w1, Y + ny * w1, X - nx * w1, Y - ny * w1, -nx * w0, -ny * w0);
  }

  // Whatever lands on top of him, smoke too, goes behind him instead and frames
  // him, for the rest of its life and from wherever the camera is by then.
  function behind(o, h) {
    // One that was aimed at somebody else has to hit him in the middle for that.
    const mine = !o.pull;
    if (!o.back && (o.flat || o.wall || o.pull < 0 || o.r < 0.55)) return;
    const e = lens.elements,
      dx = h.x - o.x,
      dy = h.y + 0.75 - o.y,
      dz = h.z - o.z,
      Z = dx * e[8] + dy * e[9] + dz * e[10];
    if (
      !o.back
      && (abs(Z) > (mine ? 4 : 1.6)
        // A big one covers him with its points long before its middle is on him.
      || hypot(dx * e[0] + dy * e[1] + dz * e[2], dx * e[4] + dy * e[5] + dz * e[6]) > (mine ? (o.r > 1.5 || o.kind === 'cloud' ? o.r + 0.5 : o.r * 0.62 + 0.45) : o.r * 0.4 + 0.3))
    )
      return;
    o.back = true;
    o.pull = max(-4, min(-0.01, Z - 0.75));
    if (o.kind === 'cloud') part(o, h);
  }

  // Smoke also parts around him: his hood is as dark as soot, and would be lost
  // in it even from in front. Sideways and up only, never down into the floor.
  function part(o, h) {
    const e = lens.elements,
      dx = o.x - h.x,
      dy = o.y - h.y - 0.75,
      dz = o.z - h.z;
    const X = dx * e[0] + dy * e[1] + dz * e[2],
      Y = dx * e[4] + dy * e[5] + dz * e[6];
    let nx = X,
      ny = 0.25 * max(0, Y),
      d = hypot(nx, ny);
    // Mostly to the sides: above him it would still sit on his hood.
    const clear = o.r + 0.5;
    if (hypot(X, Y) >= clear) return;
    if (d < 0.05) {
      nx = cos(o.seed);
      ny = 0.25 * abs(sin(o.seed));
      d = 1;
    }
    const mx = (nx / d) * clear - X,
      my = (ny / d) * clear - Y;
    o.x += e[0] * mx + e[4] * my;
    o.y += e[1] * mx + e[5] * my;
    o.z += e[2] * mx + e[6] * my;
  }

  return {
    cut,
    facing,
    streak,
    blade,
    low,
    top,
    begin(dt, hero = null) {
      low.reset();
      top.reset();
      for (let i = 0; i < POOL; i++) {
        // Oldest first, so the newest blow is always on top.
        const o = pool[(next + i) % POOL];
        if (!o.live) continue;
        o.age += dt;
        if (o.age >= o.life) {
          o.live = false;
          continue;
        }
        if (o.age < 0) continue;
        if (hero) behind(o, hero);
        if (o.vx || o.vy || o.vz) {
          const k = exp(-o.drag * dt);
          o.vx *= k;
          o.vy *= k;
          o.vz *= k;
          o.x += o.vx * dt;
          o.y += o.vy * dt;
          o.z += o.vz * dt;
        }
        // Pulled towards the lens it covers the one who was hit, and still not
        // the one who stands in front of him.
        const l = o.kind === 'cloud' || o.flat || o.pull ? low : top,
          e = lens.elements;
        if (o.flat) {
          l.flat(o.x, o.y + 0.012, o.z, o.yaw);
          draw[o.kind](l, o, o.age / o.life);
          continue;
        }
        // Paper that comes at the lens stays out of its eye. A wall is as big as it
        // likes, until the lens itself flies past whoever stands before it.
        const deep = (e[12] - o.x) * e[8] + (e[13] - o.y) * e[9] + (e[14] - o.z) * e[10] - o.pull,
          r = o.r,
          w = o.w,
          k = o.wall ? clamp01((deep + o.pull - 1.5) / 3) : o.kind === 'cloud' ? 1 : min(1, deep / (r * 1.7));
        if (deep < 1 || k <= 0) continue;
        l.upright(o.x + e[8] * o.pull, o.y + e[9] * o.pull, o.z + e[10] * o.pull, lens);
        o.r = r * k;
        o.w = w * k;
        draw[o.kind](l, o, o.age / o.life);
        o.r = r;
        o.w = w;
      }
    },
    end() {
      low.flush();
      top.flush();
    },
    clear() {
      for (const o of pool) o.live = false;
      low.reset();
      top.reset();
      low.flush();
      top.flush();
    },
  };
}
