// The Hums. One dome, one ruffled hem, ears like notes on a stave. The ears do
// the acting: they hang on springs, so whatever happens to him, they show it.
import * as T from 'three';
import { bake } from './humBake.js';

const { PI, sin, cos, min, max, hypot, exp } = Math;
const INK = 0x14121f;
const WHITE = 0xffffff;
const BLUSH = 0xff9c74;
const THROAT = 0x7d2f25;
const TONGUE = 0xff9270;
const TEAR = 0x9fe9ff;
const SIZE = 1.3;

// w and h are half sizes in metres, `ear` how long, `note` what he sings.
export const BREEDS = {
  la: { w: 0.4, h: 0.37, ear: 1, ears: 2, note: 69, back: 0xffa66e, face: 0xfff0d8, frill: 0xe26a42, tip: 0xfff3da },
  loo: { w: 0.33, h: 0.49, ear: 1.35, ears: 2, note: 71, back: 0xdd7350, face: 0xffe6cf, frill: 0xa94732, tip: 0xffe2b4 },
  mi: { w: 0.38, h: 0.38, ear: 1.1, ears: 2, note: 73, back: 0xa6e4da, face: 0xf4fff4, frill: 0x2f9d9b, tip: 0xffd27a },
  fa: { w: 0.38, h: 0.32, ear: 0.62, ears: 3, note: 74, back: 0xf8ecd2, face: 0xfffaf0, frill: 0x79b455, tip: 0x5c9c4a },
  pim: { w: 0.29, h: 0.29, ear: 1.25, ears: 1, note: 78, back: 0xffd56b, face: 0xfff6dc, frill: 0xf0933e, tip: 0xe26a42 },
  oom: { w: 0.62, h: 0.47, ear: 0.62, ears: 2, note: 57, back: 0xc3a4ec, face: 0xf6ebff, frill: 0x8a6fca, tip: 0xffe2c0 },
};
// Who turns up where. The lilac one stays rare.
export const breedOf = (hum) => hum.breed || (hum.kind === 'large' ? 'oom' : ['la', 'pim', 'mi', 'loo', 'fa'][hum.index % 5]);

// The right ear, root to tip, in half sizes of the body.
const EAR = {
  hum: [[0.36, 0.84, 0], [0.55, 1.32, -0.05], [0.98, 1.55, -0.08], [1.36, 1.3, -0.02]],
  curious: [[0.36, 0.84, 0], [0.46, 1.4, 0.05], [0.62, 1.86, 0.22], [0.7, 2.02, 0.62]],
  startled: [[0.36, 0.84, 0], [0.62, 1.42, 0], [0.9, 1.98, 0], [1.2, 2.52, 0]],
  whimper: [[0.36, 0.84, 0], [0.9, 1.12, 0.02], [1.24, 0.55, 0.1], [1.18, -0.12, 0.22]],
  cower: [[0.4, 0.8, 0.1], [0.92, 1.16, 0.56], [0.86, 0.72, 1.06], [0.42, 0.42, 1.16]],
  toss: [[0.36, 0.84, 0], [0.66, 1.38, -0.25], [0.52, 1.9, -0.55], [0.98, 2.35, -0.62]],
  joy: [[0.36, 0.84, 0], [0.52, 1.52, 0], [1.05, 1.98, 0.02], [1.42, 1.62, 0.08]],
  asleep: [[0.36, 0.84, 0], [0.86, 1.12, 0], [1.18, 0.72, 0.05], [1.42, 0.28, 0.12]],
  strain: [[0.36, 0.84, 0], [0.92, 1.18, 0], [1.42, 1.12, 0], [1.86, 0.94, 0]],
};
// Where the hands are: x, y, z and how far the arm is raised.
const ARM = {
  hum: [0.98, -0.05, 0.35, 0.4], curious: [0.92, -0.02, 0.55, 0.9], startled: [1.12, 0.25, 0.15, 1.3], whimper: [0.62, -0.18, 0.86, 0.6],
  cower: [0.5, 0.02, 1, 1.2], toss: [1.18, 0.35, 0.1, 1.7], joy: [1.08, 0.5, 0.12, 2.2], asleep: [0.96, -0.12, 0.4, 0.2], strain: [1.1, 0.05, 0.2, 1],
};
// Every mood is ears, arms and a face. Most have their own of each.
const MOOD = {
  sad: ['whimper', 'whimper', 'sad'], smug: ['hum', 'hum', 'smug'], reach: ['startled', 'joy', 'curious'], march: ['whimper', 'strain', 'whimper'],
  ball: ['toss', 'cower', 'toss'], caught: ['strain', 'toss', 'toss'], scared: ['cower', 'cower', 'cower'], squashed: ['strain', 'strain', 'strain'],
  peek: ['curious', 'curious', 'curious'], cheer: ['joy', 'joy', 'joy'], count: ['cower', 'cower', 'hum'],
};
for (const k in EAR) MOOD[k] = [k, k, k];
export const MOODS = Object.keys(MOOD);

// Half width of the body at height y, both in half sizes.
export const outline = (y) => {
  const low = y < -0.22;
  const q = min(1, low ? (-0.22 - y) / 0.78 : (y + 0.22) / 1.22);
  const e = low ? 2.1 : 2.35;
  return max(0, 1 - q ** e) ** (1 / e);
};

const shelf = new Map();
const keep = (key, make) => {
  if (!shelf.has(key)) {
    const g = make();
    g.userData.shared = true;
    shelf.set(key, g);
  }
  return shelf.get(key);
};

// Paints on the skin of one breed.
export function painter({ w, h }, b) {
  const on = (x, y, out = 1.012, turn = 0) => {
    const r = max(0.05, outline(y)) * w;
    const a = x * w / r + turn;
    return [r * sin(a) * out, y * h * out, r * cos(a) * out];
  };
  const patch = (cx, cy, rx, ry, colour, out = 1.02, n = 10, turn = 0, rows = 1) => {
    const at = (f, i) => on(cx + rx * f * cos(i * 2 * PI / n), cy + ry * f * sin(i * 2 * PI / n), out, turn);
    for (let i = 0; i < n; i++) {
      b.tri(at(0, 0), at(1 / rows, i), at(1 / rows, i + 1), colour);
      for (let j = 1; j < rows; j++) b.quad(at(j / rows, i), at((j + 1) / rows, i), at((j + 1) / rows, i + 1), at(j / rows, i + 1), colour);
    }
  };
  const stroke = (points, t, colour = INK, out = 1.058) => {
    const k = w / h;
    const side = points.map((p, i) => {
      const a = points[max(0, i - 1)];
      const d = points[min(points.length - 1, i + 1)];
      const x = d[0] - a[0];
      const y = (d[1] - a[1]) / k;
      const l = hypot(x, y) || 1;
      return [-y / l * t, x / l * t * k];
    });
    for (let i = 1; i < points.length; i++) {
      const [p, q, m, n] = [points[i - 1], points[i], side[i - 1], side[i]];
      b.quad(on(p[0] - m[0], p[1] - m[1], out), on(q[0] - n[0], q[1] - n[1], out), on(q[0] + n[0], q[1] + n[1], out), on(p[0] + m[0], p[1] + m[1], out), colour);
    }
  };
  const arc = (x, y, rx, ry, from, to, t, n = 6) => stroke(Array.from({ length: n + 1 }, (_, i) => {
    const a = from + (to - from) * i / n;
    return [x + rx * cos(a), y + ry * sin(a)];
  }), t);
  return { on, patch, stroke, arc };
}

const body = (breed, fine) => keep(`body/${breed}/${fine}`, () => {
  const k = BREEDS[breed];
  const { w, h } = k;
  return bake((b) => {
    const { patch } = painter(k, b);
    const rows = fine ? [-1, -0.86, -0.5, -0.1, 0.3, 0.6, 0.82, 0.95, 1] : [-1, -0.5, 0.2, 0.75, 1];
    b.lathe(rows.map((y) => [w * outline(y), h * y, y < -0.45 ? k.frill : k.back]), fine ? 14 : 8);
    if (fine) {
      b.lathe([
        [w * 0.9, -0.36 * h, k.frill], [w * 1.2, -0.62 * h, k.frill, 0.04, 0.05 * h], [w * 1.42, -0.84 * h, k.frill, 0.07, 0.1 * h],
        [w * 1.46, -0.92 * h, k.tip, 0.07, 0.1 * h],
      ].reverse().map((r, i, all) => [r[0], r[1], all[max(0, i - 1)][2], r[3], r[4]]), 24, { waves: 6 });
      for (const [x, y, r] of [[-0.42, 0.38, 0.15], [0.42, 0.38, 0.15], [0, 0.62, 0.17], [0, 0.12, 0.13]]) patch(x, y, r, r * 1.05, k.tip, 1.02, 7, PI);
    } else b.lathe([[w * 1.42, -0.88 * h, k.frill], [w * 0.9, -0.36 * h, k.frill]], 10);
    b.tube([[0, -0.9 * h, 0], [0, -1.22 * h, -0.08 * w], [0.12 * w, -1.5 * h, -0.02 * w], [0.3 * w, -1.46 * h, 0.1 * w]],
      (u) => w * (0.2 - 0.13 * u), (u) => (u > 0.62 ? k.tip : k.frill), { n: fine ? 5 : 3, seg: fine ? 5 : 2, caps: fine });
    patch(0, 0.14, 0.74, 0.58, k.face, 1.034, fine ? 14 : 8, 0, fine ? 2 : 1);
  }, true);
});

const arm = (breed, fine) => keep(`arm/${breed}/${fine}`, () => {
  const { w, h, back } = BREEDS[breed];
  return bake((b) => b.at(0, 0, 0, { s: [0.27 * w, 0.39 * w, 0.23 * w] }, (q) => {
    q.lathe(fine ? [[0, -1, back], [0.75, -0.66, back], [1, 0, back], [0.75, 0.66, back], [0, 1, back]] : [[0, -1, back], [1, 0, back], [0, 1, back]], fine ? 7 : 4);
  }), h > 0);
});

const tip = (breed, fine) => keep(`tip/${breed}/${fine}`, () => bake((b) => b.ball(0, 0, 0, BREEDS[breed].w * 0.27, BREEDS[breed].tip, fine ? 1 : 0), true));

// One face. `look` moves the eyes, -1 to 1 each way.
const face = (breed, mood, lookX, lookY, blink) => keep(`face/${breed}/${mood}/${lookX}/${lookY}/${blink}`, () => bake((b) => {
  const { patch, stroke, arc, on } = painter(BREEDS[breed], b);
  const ex = 0.31;
  const ey = 0.24;
  const gx = lookX * 0.07;
  const gy = lookY * 0.06;
  const zig = (n, wide, y, tall, t) => stroke(Array.from({ length: n }, (_, i) => [-wide + 2 * wide * i / (n - 1), y + tall * (i % 2 ? 1 : -1)]), t);
  const eye = (x, y, rx, ry) => {
    if (blink) {
      arc(x, y, rx, 0.04, PI, 2 * PI, 0.03, 4);
      return;
    }
    patch(x + gx, y + gy, rx, ry, INK, 1.052, 12);
    patch(x + gx + rx * 0.28, y + gy + ry * 0.42, rx * 0.38, ry * 0.32, WHITE, 1.068, 7);
    patch(x + gx - rx * 0.32, y + gy - ry * 0.42, rx * 0.18, ry * 0.16, WHITE, 1.068, 5);
  };
  const cheeks = (x = 0.54, y = -0.03) => {
    for (const s of [-1, 1]) patch(s * x, y, 0.115, 0.085, BLUSH, 1.048, 7);
  };
  const mouth = (r, y, ry = r) => {
    patch(0, y, r, ry, INK, 1.052, 10);
    patch(0, y, r * 0.6, ry * 0.6, THROAT, 1.064, 8);
  };
  const both = (fn) => [-1, 1].forEach(fn);
  if (mood === 'hum' || mood === 'asleep') {
    both((s) => arc(s * ex, ey + 0.05, 0.13, 0.13, PI * 1.08, PI * 1.92, 0.036));
    cheeks();
    if (mood === 'hum') mouth(0.095, -0.09);
    else arc(0, -0.05, 0.06, 0.05, PI * 1.1, PI * 1.9, 0.026, 4);
  } else if (mood === 'curious') {
    eye(-ex, ey, 0.13, 0.2);
    eye(ex, ey + 0.03, 0.165, 0.245);
    cheeks();
    mouth(0.06, -0.09);
  } else if (mood === 'startled') {
    both((s) => {
      const x = s * (ex + 0.02);
      patch(x, ey + 0.05, 0.2, 0.28, INK, 1.050, 12);
      patch(x, ey + 0.05, 0.162, 0.235, WHITE, 1.062, 12);
      patch(x + gx * 0.8, ey + 0.05 + gy * 1.4, 0.066, 0.095, INK, 1.076, 8);
    });
    mouth(0.115, -0.2, 0.15);
  } else if (mood === 'whimper' || mood === 'sad') {
    both((s) => {
      eye(s * ex, ey - 0.03, 0.145, 0.205);
      stroke([[s * (ex - 0.17), ey + 0.35], [s * (ex + 0.15), ey + 0.21]], 0.034);
      if (mood === 'whimper') patch(s * (ex + 0.05), ey - 0.36, 0.055, 0.1, TEAR, 1.072, 7);
    });
    zig(7, 0.13, -0.14, 0.032, 0.026);
    cheeks(0.56, 0);
  } else if (mood === 'cower' || mood === 'toss' || mood === 'strain') {
    const far = mood === 'cower' ? 0.1 : 0.14;
    both((s) => stroke([[s * (ex + 0.1), ey + far], [s * (ex - 0.11), ey + 0.01], [s * (ex + 0.1), ey - far]], 0.036));
    if (mood === 'cower') zig(5, 0.09, -0.1, 0.028, 0.024);
    else if (mood === 'toss') {
      mouth(0.14, -0.16, 0.18);
      patch(0, -0.25, 0.08, 0.06, TONGUE, 1.072, 7);
    } else {
      zig(5, 0.16, -0.12, 0.03, 0.03);
      cheeks(0.5, -0.06);
    }
  } else if (mood === 'smug') {
    both((s) => {
      stroke([[s * (ex - 0.15), ey + 0.06], [s * (ex + 0.15), ey + 0.1]], 0.036);
      patch(s * ex + gx + 0.04, ey - 0.02, 0.07, 0.07, INK, 1.052, 8);
    });
    stroke([[-0.08, -0.12], [0.04, -0.14], [0.17, -0.05]], 0.03);
    cheeks();
  } else {
    both((s) => arc(s * ex, ey - 0.03, 0.135, 0.17, PI * 0.06, PI * 0.94, 0.04));
    cheeks(0.54, 0.02);
    const edge = (a) => on(0.19 * cos(a), 0.27 * sin(a), 1.054);
    for (let i = 0; i < 8; i++) b.tri(on(0, 0, 1.054), edge(PI + i * PI / 8), edge(PI + (i + 1) * PI / 8), INK);
    patch(0, -0.16, 0.09, 0.06, TONGUE, 1.066, 7);
  }
}));

const root = new T.Matrix4();
const limb = new T.Matrix4();
const spot = new T.Vector3();
const euler = new T.Euler();
const quat = new T.Quaternion();
const size = new T.Vector3();
const curve = new Float32Array(7 * 3);
const piece = new Float32Array(4 * 3);
const paints = {};
const paint = (hex) => (paints[hex] ||= new T.Color(hex));
const STIFF = [0, 300, 190, 130];
const LOOSE = [0, 15, 11, 9];

// Four points make a bend. Seven rings show it.
function bend(p, o) {
  for (let i = 0; i < 7; i++) {
    const u = i / 2;
    const j = min(2, Math.floor(u));
    const f = u - j;
    for (let k = 0; k < 3; k++) {
      const a = p[o + max(0, j - 1) * 3 + k];
      const b = p[o + j * 3 + k];
      const c = p[o + (j + 1) * 3 + k];
      const d = p[o + min(3, j + 2) * 3 + k];
      curve[i * 3 + k] = b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
    }
  }
}

export class Hum {
  constructor(breed = 'la', large = 1) {
    this.breed = breed;
    this.k = BREEDS[breed];
    this.size = SIZE * large;
    this.n = this.k.ears;
    this.at = new Float32Array(this.n * 12);
    this.speed = new Float32Array(this.n * 12);
    this.arm = [...ARM.hum];
    this.last = { x: NaN, y: 0, z: 0 };
    this.fast = { x: 0, y: 0, z: 0 };
    this.jolt = 0;
    this.jump = 0;
    this.mood = 'hum';
    this.age = 0;
    this.phase = (breed.charCodeAt(0) * 7 + breed.length * 3) % 10;
  }

  get tall() {
    return this.k.h * this.size * 1.9;
  }

  // Where point j of ear e wants to be, in the frame of the body.
  aim(e, j, out) {
    const { k } = this;
    const m = MOOD[this.mood][0];
    let pose = EAR[m];
    let side = e ? -1 : 1;
    let wide = 1;
    let up = 0;
    if (k.ears === 1) {
      wide = 0.75;
      side = 1;
      up = 0.1;
    } else if (e === 1 && m === 'curious') pose = EAR.whimper;
    else if (e === 2) {
      pose = EAR[m === 'cower' || m === 'whimper' ? 'whimper' : 'startled'];
      wide = 0.15;
      side = 1;
      up = 0.14;
    }
    const a = pose[0];
    const p = pose[j];
    const x = a[0] + (p[0] - a[0]) * k.ear;
    out.set(side * (wide < 1 ? (x - 0.36) * wide : x) * k.w, (a[1] + up + (p[1] - a[1]) * k.ear) * k.h, (a[2] + (p[2] - a[2]) * k.ear) * k.w);
    return out;
  }

  // o: x, y (his hem), z, yaw, mood, squash, spin, roll, scale, lookX, lookY.
  draw(soup, o, t, dt, far = false) {
    const { k, last, fast, at, speed } = this;
    const mood = MOOD[o.mood] ? o.mood : 'hum';
    const [ears, arms, look] = MOOD[mood];
    if (mood !== this.mood) {
      this.mood = mood;
      this.age = 0;
      this.jump = 2.4;
    }
    this.age += dt;
    const step = min(dt, 0.04);
    // A wobble after every change of mind and every knock.
    this.jump += (-190 * this.jolt - 11 * this.jump) * step;
    this.jolt += this.jump * step;
    const flat = max(-0.45, min(0.72, (o.squash || 0) + this.jolt * 0.55));
    const scale = this.size * (o.scale ?? 1);
    const lift = k.h * 0.9 * (1 - flat) * scale;
    euler.set(o.spin || 0, o.yaw || 0, o.roll || 0, 'YXZ');
    root.compose(spot.set(o.x, o.y + lift, o.z), quat.setFromEuler(euler), size.set(scale * (1 + flat * 0.6), scale * (1 - flat), scale * (1 + flat * 0.6)));
    const cut = !(hypot(o.x - last.x, o.y - last.y, o.z - last.z) < 3);
    const q = 1 / max(dt, 1e-4);
    for (const c of ['x', 'y', 'z']) {
      fast[c] = cut || dt <= 0 ? 0 : fast[c] + ((o[c] - last[c]) * q - fast[c]) * min(1, dt * 24);
      last[c] = o[c];
    }
    soup.add(body(this.breed, !far), root);
    const near = !far;
    const shut = near && !['hum', 'asleep', 'joy'].includes(look) && (t * 0.31 + this.phase) % 1 < 0.036;
    if (near) soup.add(face(this.breed, look, Math.round(o.lookX || 0), Math.round(o.lookY || 0), shut), root);
    else soup.add(face(this.breed, look === 'joy' || look === 'hum' ? look : 'curious', 0, 0, false), root);

    const want = ARM[arms];
    for (let i = 0; i < 4; i++) this.arm[i] += (want[i] - this.arm[i]) * (cut ? 1 : 1 - exp(-16 * dt));
    const wave = look === 'joy' ? 0.35 * sin(t * 13 + this.phase) : 0;
    for (const s of [-1, 1]) {
      const a = this.arm;
      euler.set(-0.2, 0, s * (a[3] + wave * s), 'XYZ');
      limb.compose(spot.set(s * a[0] * k.w, a[1] * k.h, a[2] * k.w), quat.setFromEuler(euler), size.set(1, 1, 1)).premultiply(root);
      soup.add(arm(this.breed, near), limb);
    }

    const run = 1 / (1 + hypot(fast.x, fast.y, fast.z) * 0.12);
    for (let e = 0; e < this.n; e++) {
      for (let j = 0; j < 4; j++) {
        this.aim(e, j, spot);
        // Content ears sway on his own slow beat.
        if (ears === 'hum' || ears === 'curious' || ears === 'asleep') spot.x += 0.03 * j * k.w * sin(t * 2.6 + this.phase + e);
        else if (ears === 'whimper') spot.x += 0.014 * j * k.w * sin(t * 31 + e * 2);
        else if (ears === 'joy') spot.y += 0.09 * j * k.h * sin(t * 13 + this.phase + e * PI);
        spot.applyMatrix4(root);
        const i = (e * 4 + j) * 3;
        if (cut || !j || dt <= 0) {
          at[i] = spot.x;
          at[i + 1] = spot.y;
          at[i + 2] = spot.z;
          speed[i] = speed[i + 1] = speed[i + 2] = 0;
          continue;
        }
        const lag = 0.016 * j * run;
        const goal = [spot.x - fast.x * lag, spot.y - fast.y * lag, spot.z - fast.z * lag];
        const drive = [fast.x, fast.y, fast.z];
        for (let c = 0; c < 3; c++) {
          let v = speed[i + c];
          v += (STIFF[j] * (goal[c] - at[i + c]) - LOOSE[j] * (v - drive[c])) * step;
          at[i + c] += v * step;
          speed[i + c] = v;
        }
        // Never longer than an ear can be.
        const l = hypot(at[i] - spot.x, at[i + 1] - spot.y, at[i + 2] - spot.z);
        const most = 0.3 * j * scale * k.w * 1.6;
        if (l > most) for (let c = 0; c < 3; c++) at[i + c] += ((c === 0 ? spot.x : c === 1 ? spot.y : spot.z) - at[i + c]) * (1 - most / l);
      }
      const r = k.w * scale;
      if (far) {
        piece.set(at.subarray(e * 12, e * 12 + 12));
        soup.tube(piece, 4, r * 0.17, r * 0.1, () => paint(k.back), 3);
      } else {
        bend(at, e * 12);
        soup.tube(curve, 3, r * 0.17, r * 0.147, () => paint(k.back), 6);
        soup.tube(curve.subarray(6, 12), 2, r * 0.15, r * 0.14, () => paint(k.tip), 6);
        soup.tube(curve.subarray(9), 4, r * 0.135, r * 0.1, () => paint(k.back), 6);
      }
      const i = e * 12 + 9;
      limb.compose(spot.set(at[i], at[i + 1], at[i + 2]), quat.identity(), size.set(scale, scale, scale));
      soup.add(tip(this.breed, near), limb);
    }
  }

  // Somebody bumped into him.
  poke(power = 1) {
    this.jump += 3 * power;
  }
}

