// How the hero looks while things happen to him. moves.js says where he is, in metres; here is the acting, in rig units.
//
// It is built the way the original Pip was (game/src/actors/pip):
//   1. A pose is a flat list of numbers, and every act is an exact function of time that blends towards something new,
//      so contacts are never late. The words are `to`, `boot`, `hand`, `mood`.
//   2. Where one act cuts into the next, the difference is handed to damped springs: every seam overshoots and settles.
//   3. On top of that, whatever hangs loose (coil, bowl, hands, neck) is a mass on a spring that feels his real speed change.
// New here: boots are nailed to the floor while they carry him, and a wrist always points back at the shoulder he has not got.
//
//   const acting = makeActing(rig, calm);
//   acting.tick(me, dt); acting.pose(me);      in play. Poses may be asked for as often as you like.
//   acting.idle(dt);                            the turntable: ticks and poses him where the root stands, no `me` needed
//   acting.fidget('box'); acting.FIDGETS        play one now (idle only)
//   acting.still('sheet'|'sceneA'|'sceneB'|'sceneD'); acting.still(null)     hold a picture's pose, or let go of it
//   acting.kick(up, along, across)              shake him, in rig units per second
//   rig.horn gets stream, flare and charge (0..1) written to it by pose(); hand them to the horn's own tick
//   acting.S                                    what can be read: stretch, sway, feet, stream, flare, seams
//   acting.cushion, acting.cushions[0|1]        0..1: how hard the portals in the boots push the bowl up now (all, his right, his left)
import * as T from 'three';
import { live } from './horn.js';

const { PI, sin, cos, abs, min, max, hypot, exp, atan2, asin, tanh, floor, sqrt } = Math;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)),
  mix = (a, b, t) => a + (b - a) * t,
  ease = (x) => ((x = clamp(x)), x * x * (3 - 2 * x)),
  // Up and down again: at `peak` it has arrived, at `hold` it leaves.
  beat = (t, start, peak, hold, end) => ease((t - start) / (peak - start)) * (1 - ease((t - hold) / (end - hold))),
  wrap = (a) => a - 2 * PI * floor((a + PI) / (2 * PI)),
  soft = (x, lo, hi) => (x < 0 ? lo * tanh(x / lo) : hi * tanh(x / hi));
export const SCALE = 0.43;
const FULL = 7.4, // the speed of a full run, metres a second
  SIDE = [-1, 1], // hands and boots: 0 is his right (-x), 1 his left (+x)
  GAZE = 0.16, // how far the eyes go, in the units of face.js
  STEP = 1 / 240;
// What the acting calls a mood, and what the face calls it.
const TELL = {
    fierce: 'determined',
    grin: 'cocky',
    happy: 'delight',
    strain: 'rage',
    shock: 'oh',
    hurt: 'hurt',
    shout: 'shout',
    wink: 'wink',
  },
  MOODS = Object.keys(TELL);

// ---- the list. Behind each name: how stiff and how damped the spring is that bridges a seam.
const KEYS = {},
  GO = {
    body: [30, 0.62],
    turn: [26, 0.6],
    coil: [24, 0.3],
    neck: [22, 0.42],
    boot: [36, 0.8],
    hand: [24, 0.52],
    wrist: [26, 0.6],
    face: [40, 1],
    whole: [34, 0.8],
  };
const NAMES = [];
const have = (group, names) => {
  for (const n of names.split(' ')) {
    KEYS[n] = GO[group];
    NAMES.push(n);
  }
};
have('body', 'px py pz'); // the bowl, away from rest
have('turn', 'lean roll twist'); // + is forward, over to his right, round to his left
have('whole', 'join'); // 1: his hands may touch each other
have('coil', 'sq hdx hdz'); // the coil: longer, and how far the head hangs over
have('neck', 'hx hy hz'); // + is chin down, look left, ear to his right
have('whole', 'rx ry rz pivot mp'); // all of him around a point at height `pivot`; mp: hands go with that
have('face', `lid gx gy stream flare fat ${MOODS.join(' ')}`);
for (const i of [0, 1]) {
  have('boot', `fx${i} fy${i} fz${i} fp${i} ft${i} fr${i}`); // x outward; pitch + is heel up; turn + is toe out
  have('hand', `mx${i} my${i} mz${i}`);
  have('wrist', `mr${i} mf${i} ms${i} ap${i} at${i} aw${i}`); // roll about the arm, bend, splay; own pitch and turn, and how much they count
  have('hand', `mg${i} mk${i}`); // size, closed
}
const N = NAMES.length,
  W = NAMES.map((n) => KEYS[n][0]),
  Z = NAMES.map((n) => KEYS[n][1]),
  AT = Object.fromEntries(NAMES.map((n, i) => [n, i]));
const TURNS = new Set('rx ry rz'.split(' ').map((n) => AT[n]));
const B = [0, 1].map((i) => ({ x: 'fx' + i, y: 'fy' + i, z: 'fz' + i, p: 'fp' + i, t: 'ft' + i, r: 'fr' + i })),
  M = [0, 1].map((i) => ({
    x: 'mx' + i,
    y: 'my' + i,
    z: 'mz' + i,
    roll: 'mr' + i,
    flex: 'mf' + i,
    splay: 'ms' + i,
    ap: 'ap' + i,
    at: 'at' + i,
    aw: 'aw' + i,
    big: 'mg' + i,
    shut: 'mk' + i,
  }));

const CLOCKS = ['tAct', 'tAir', 'tFling', 'tLand', 'tUp', 'tClap', 'tCaught', 'tHeld', 'tCharge', 'tPunch', 'tBlink'];
// A damped spring with nothing to do but come back to zero, or to `to`.
class Loose {
  constructor(w, z) {
    this.w = w;
    this.z = z;
    this.x = this.v = 0;
  }
  step(dt, to = 0) {
    this.v += (this.w * this.w * (to - this.x) - 2 * this.z * this.w * this.v) * dt;
    this.x += this.v * dt;
  }
}

// ================================================================ nothing cuts into anything
// Every part as an egg [middle x y z, half sizes x y z, how square] or a drum [.., 0, how round its edge], in its own node.
const ROUND = {
  bowl: [0, 0.02, 0, 0.56, 0.55, 0.56, 2.12],
  lid: [0, 0, 0, 0.56, 0.075, 0.56, 0, 0.06],
  skull: [0, 0, 0, 1.02, 0.94, 1.0, 2],
  ears: [0, -0.24, 0, 1.075, 0.26, 0.3, 3],
  neck: [0, -0.78, 0, 0.5, 0.16, 0.5, 0, 0.08],
  shoe: [0.01, 0.27, 0.07, 0.455, 0.245, 0.565, 2.2],
  sole: [0, 0.08, 0.05, 0.465, 0.085, 0.555, 0, 0.05],
  cuff: [0, 0.5, -0.1, 0.29, 0.175, 0.29, 0, 0.05],
};
// The glove as nine balls, open, half closed and shut (fitted to the mesh to about .03), and points on the rims of its cuff.
const BALLS = [
  [
    -0.1, -0.14, 0.04, 0.23, -0.1, 0.08, 0.05, 0.31, 0.23, -0.11, 0.05, 0.24, 0.45, -0.46, -0.02, 0.2, 0.14, -0.64,
    -0.03, 0.18, -0.18, -0.62, -0.03, 0.17, 0.11, -0.43, 0.02, 0.16, -0.52, -0.2, -0.03, 0.22, -0.19, -0.42, 0.02, 0.16,
  ],
  [
    -0.12, 0, 0.04, 0.31, 0.18, -0.07, 0.06, 0.25, 0.34, -0.34, 0, 0.16, 0.35, -0.4, -0.2, 0.17, 0.07, -0.52, -0.2,
    0.18, -0.22, -0.53, -0.15, 0.18, 0.06, -0.41, 0.03, 0.18, -0.44, -0.26, -0.18, 0.22, -0.23, -0.37, 0.03, 0.17,
  ],
  [
    -0.17, -0.11, 0.17, 0.25, 0.02, 0.24, 0.01, 0.34, 0.24, -0.2, 0.14, 0.23, 0.27, -0.21, -0.17, 0.2, 0.01, -0.37,
    -0.13, 0.16, -0.34, -0.06, -0.18, 0.18, 0.01, -0.41, 0.08, 0.19, -0.14, -0.17, -0.33, 0.19, -0.29, -0.35, -0.03,
    0.19,
  ],
];
const RIMS = [
    [0.31, 0.29],
    [0.34, 0.12],
    [0.33, 0],
  ], // half width and height of the cuff's rims and of the pink roll, along the wrist
  // The boot: four balls, the edge of the sole, the rims of its cuff.
  BOOT = [0, 0.28, 0.28, 0.32, 0.11, 0.27, 0.1, 0.33, -0.1, 0.27, 0.1, 0.32, -0.03, 0.28, -0.14, 0.33],
  TOP = 0.67,
  AIR = 0.06,
  DEEP = 0.535,
  SOFT = 0.16;
for (let i = 0; i < 12; i++) {
  const c = cos((i * PI) / 6),
    n = sin((i * PI) / 6);
  BOOT.push(0.41 * n, 0.08, 0.05 + 0.5 * c, 0.05, 0.265 * n, 0.655, -0.1 + 0.265 * c, 0.02);
}
class Solid {
  constructor(shape, from) {
    this.s = shape;
    this.from = from;
    this.off = 0;
  }
  // How far the point is outside, and the way out into `n`.
  gap(p, n) {
    const [cx, cy, cz, a, b, c, e, f] = this.s,
      [at, rot] = this.from;
    n.copy(p).sub(at).applyQuaternion(BACK.copy(rot).conjugate());
    if (!e) {
      const x = n.x - cx,
        y = n.y - cy,
        z = ((n.z - cz) * a) / c,
        l = max(hypot(x, z), 1e-5),
        u = l - a + f,
        w = abs(y) - b + f,
        up = Math.sign(y || 1);
      if (u > 0 && w > 0) {
        const d = hypot(u, w);
        n.set(((x / l) * u) / d, (up * w) / d, ((z / l) * u) / d).applyQuaternion(rot);
        return d - f;
      }
      if (u > w) n.set(x / l, 0, z / l);
      else n.set(0, up, 0);
      n.applyQuaternion(rot);
      return max(u, w) - f;
    }
    const x = (n.x - cx) / a,
      y = (n.y - cy) / b,
      z = (n.z - cz) / c,
      q = max(x * x + z * z, 1e-8),
      h = max(abs(y), 1e-4),
      A = q ** (e / 2),
      H = h ** e,
      k = (A + H) ** (1 / e),
      u = k ** (1 - e),
      w = u * q ** (e / 2 - 1);
    n.set((w * x) / a, (u * h ** (e - 1) * Math.sign(y || 1)) / b, (w * z) / c);
    const g = max(n.length(), 1e-3);
    n.divideScalar(g).applyQuaternion(rot);
    return (k - 1) / g;
  }
}
const BACK = new T.Quaternion();
// The spring: a tube from the bowl's collar to the head's.
class Tube {
  constructor(body, head) {
    this.body = body;
    this.head = head;
    this.a = new T.Vector3();
    this.b = new T.Vector3();
    this.off = 0;
  }
  set() {
    const [p, q] = this.body,
      [h, r] = this.head;
    this.a.set(0, 0.06, 0).applyQuaternion(q).add(p);
    this.b.set(0, -0.86, 0).applyQuaternion(r).add(h);
    this.b.sub(this.a);
    this.l = max(this.b.lengthSq(), 1e-6);
    this.r = 0.4 + 0.12 * max(0, 1 - sqrt(this.l) / 0.6);
  }
  gap(p, n) {
    n.copy(p).sub(this.a);
    n.addScaledVector(this.b, -clamp(n.dot(this.b) / this.l));
    const d = max(n.length(), 1e-4);
    n.divideScalar(d);
    return d - this.r;
  }
}
// The horn: balls along its middle line, where it was in the last frame.
class Flame {
  constructor(head) {
    this.head = head;
    this.off = 0;
    this.at = new T.Vector3();
    this.p = new T.Vector3();
  }
  gap(p, n) {
    const s = live.spine;
    if (!s) return 9;
    this.p.copy(p).sub(this.head[0]).applyQuaternion(BACK.copy(this.head[1]).conjugate());
    let best = 9;
    for (let j = 8; j < s.length; j += 2) {
      const c = s[j],
        d = hypot(this.p.x - c.x, this.p.y - c.y, this.p.z - c.z) - 0.95 * c.w;
      if (d < best) {
        best = d;
        n.set(this.p.x - c.x, this.p.y - c.y, this.p.z - c.z);
      }
    }
    if (best < 9) n.normalize().applyQuaternion(this.head[1]);
    return best;
  }
}
const sp = new T.Vector3(),
  sn = new T.Vector3(),
  sm = new T.Vector3();
// Move `p`, which carries the balls `S` (x y z r, already turned), out of the solids. Soft: it starts a little before they touch,
// and the deepest points speak loudest, so the way it is moved changes smoothly.
function shove(p, S, n, solids, w = 1, ease_ = 0.05) {
  if (w <= 0) return 0;
  let moved = 0;
  for (let it = 0; it < 7; it++) {
    let still = true;
    for (const o of solids) {
      if (o.off >= 1) continue;
      let s2 = 0,
        s3 = 0;
      sm.set(0, 0, 0);
      for (let i = 0; i < n; i += 4) {
        const d = o.gap(sp.set(p.x + S[i], p.y + S[i + 1], p.z + S[i + 2]), sn) - S[i + 3];
        if (d >= ease_) continue;
        const s = d > -ease_ ? (ease_ - d) ** 2 / (4 * ease_) : -d;
        s2 += s * s;
        s3 += s * s * s;
        sm.addScaledVector(sn, s * s);
      }
      if (s2 < 1e-12) continue;
      const l = sm.length();
      if (l < 1e-9) continue;
      const by = (s3 / s2) * w * (1 - o.off);
      p.addScaledVector(sm, by / l);
      moved += by;
      if (by > 0.002) still = false;
    }
    if (still) break;
  }
  return moved;
}

const HOLD = {}; // the pictures; filled below

export function makeActing(rig, calm = false) {
  const { root, body, head, bootL, bootR, handL, handR } = rig.nodes,
    boots = [bootR, bootL],
    mitts = [handR, handL],
    REST = rig.REST,
    rh = [REST.hand[0] + 0.2, REST.hand[1], REST.hand[2]], // relaxed they hang a little further out than they were built
    rf = REST.foot,
    foot = Array.isArray(rf) ? rf : [rf, 0, 0.06],
    GAP = REST.head - REST.bowl,
    quiet = calm ? 0.25 : 1;
  const P = {},
    off = new Float64Array(N),
    vel = new Float64Array(N),
    was = new Float64Array(N),
    before = new Float64Array(N);
  for (const n of NAMES) P[n] = 0;

  // ---- the words
  const to = (k, x, w = 1) => {
    P[k] += (x - P[k]) * w;
  };
  function boot(i, w, x, y, z, pitch = 0, turn = 0.12, r = 0) {
    const k = B[i];
    to(k.x, x, w);
    to(k.y, y, w);
    to(k.z, z, w);
    to(k.p, pitch, w);
    to(k.t, turn, w);
    to(k.r, r, w);
  }
  // Where a hand is and how closed. The wrist sorts itself out; roll and bend come on top.
  function hand(i, w, x, y, z, shut = 1, roll = 0, flex = 0) {
    const k = M[i];
    to(k.x, x, w);
    to(k.y, y, w);
    to(k.z, z, w);
    to(k.shut, shut, w);
    to(k.roll, roll, w);
    to(k.flex, flex, w);
    to(k.splay, 0, w);
    to(k.aw, 0, w);
  }
  // Or say outright where the knuckles point: pitch 0 is down, PI/2 ahead, PI up; turn + is inward.
  function point(i, w, pitch, turn = 0) {
    const k = M[i];
    to(k.ap, pitch, w);
    to(k.at, turn, w);
    to(k.aw, 1, w);
  }
  const mood = (id, w = 1) => {
    for (const m of MOODS) to(m, m === id ? 1 : 0, w);
  };
  const both = (fn, ...a) => {
    fn(0, ...a);
    fn(1, ...a);
  };

  // ---- what he remembers
  const mem = {
    clock: 0,
    first: true,
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: 0,
    rate: 0,
    act: '',
    air: false,
    held: false,
    away: [false, false],
    tAct: 9,
    tAir: 9,
    tLand: 9,
    tUp: 9,
    tClap: 9,
    tCaught: 9,
    clap: 0,
    caught: 0,
    wasUp: 9,
    sub: '',
    tHeld: 9,
    tCharge: 9,
    tFling: 9,
    tPunch: 9,
    punch: 0,
    impact: 0,
    fall: 0,
    charge: 0,
    speed: 0,
    along: 0,
    across: 0,
    svx: 0,
    svz: 0,
    surge: 0,
    sway: 0,
    step: 0,
    omega: 12,
    pace: 0,
    skid: 0,
    blink: 2,
    tBlink: 9,
    twice: false,
  };
  const L = {
    up: new Loose(21, 0.12),
    sx: new Loose(14, 0.13),
    sz: new Loose(14, 0.13),
    spin: new Loose(17, 0.24), // the coil
    tx: new Loose(17, 0.3),
    tz: new Loose(17, 0.3), // the bowl
    hands: [0, 1].map((i) => [0, 1, 2].map(() => new Loose(i ? 15.5 : 14, 0.36))),
    big: [new Loose(26, 0.42), new Loose(26, 0.42)],
    stream: new Loose(9, 0.7),
    flare: new Loose(9, 1),
    hover: new Loose(13, 0.2), // the bowl on its cushion
    gx: new Loose(38, 0.9),
    gy: new Loose(38, 0.9),
  };
  // Where the hands of the last frame were, in the root's space, to be able to go on from there.
  const fly = [0, 1].map(() => ({
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    ox: new Loose(75, 1),
    oy: new Loose(75, 1),
    oz: new Loose(75, 1),
    q: new T.Quaternion(),
    oq: new T.Quaternion(),
    k: 0,
    home: true,
  }));
  const feet = [0, 1].map((i) => ({
    x: SIDE[i] * foot[0],
    y: 0,
    z: foot[2],
    p: 0,
    t: 0.12 * SIDE[i],
    r: 0,
    on: true,
    lx: 0,
    lz: 0,
    ly: 0,
    lp: 0,
    k0: 0,
    u: 1,
    span: 0.15,
    wait: 0,
    mode: 'stand',
    push: 0,
  }));
  let hold = null,
    holdK = 0,
    fidgetAt = 0,
    fidgetNow = null,
    tFidget = 0,
    order = 0;

  // ================================================================ the acts
  function atEase(ready) {
    const t = mem.clock,
      q = quiet,
      breath = sin(t * 2.5),
      late = sin(t * 2.5 - 0.9);
    for (const n of NAMES) P[n] = 0;
    P.pivot = 1.1;
    P.mg0 = P.mg1 = 1;
    // Standing he floats: the bowl rides on the portals of his boots.
    P.py = (0.012 * breath + 0.022 * sin(t * 1.7) * (1 - mem.pace)) * q;
    P.sq = 0.022 * late * q;
    P.fierce = 0.3;
    if (ready) {
      // Scene D: planted, fists low and loose, head pushed out at whatever is in front of him.
      P.lean = 0.05;
      P.hdz = 0.05;
      P.hx = -0.03;
      P.twist = 0.1;
      P.hy = -0.08;
      hand(0, 1, 1.14, 1.1 + 0.03 * sin(t * 2.5 - 1.3) * q, 0.5, 0.88, 0.15);
      hand(1, 1, 1.2, 1.2 + 0.03 * sin(t * 2.5 - 2) * q, -0.12, 0.88, 0.15);
      boot(0, 1, foot[0] + 0.02, 0, 0.26, 0, 0.14);
      boot(1, 1, foot[0] + 0.04, 0, -0.16, 0, 0.3);
      P.fierce = 0.7;
    } else {
      for (const i of [0, 1])
        hand(
          i,
          1,
          rh[0] + 0.012 * late * q,
          rh[1] + 0.035 * sin(t * 2.5 - 1.3 - 0.7 * i) * q,
          rh[2],
          0,
          0,
          0.05 * late * q,
        );
      both(boot, 1, foot[0], 0, foot[2], 0, 0.1);
    }
  }

  function standing(w) {
    // Never at rest: the weight goes from one leg to the other, chin follows.
    const s = sin(mem.clock * 0.95) * quiet * w;
    P.roll += 0.035 * s;
    P.px += 0.05 * s;
    P.hz -= 0.045 * s;
    P.hdx += 0.04 * s;
  }

  function running(w) {
    const k = mem.step,
      sn = sin(k),
      cs = cos(k),
      p = (((k % PI) + PI) % PI) / PI;
    // Contact at p = 0. The knees give right after it, then he floats to the next.
    const down = beat(p + (p > 0.7 ? -1 : 0), -0.12, 0.13, 0.2, 0.48),
      up = beat(p, 0.42, 0.68, 0.76, 1.04);
    // The head is heavy: it comes down after the bowl does and is still sinking when the bowl goes up again, which shuts the coil.
    P.py += (0.13 + 0.06 * up - 0.07 * down) * w;
    P.sq +=
      (0.07 * beat(p + (p < 0.4 ? 1 : 0), 0.8, 1.02, 1.08, 1.3) - 0.05 - 0.17 * beat(p, 0.1, 0.36, 0.44, 0.78)) * w;
    P.lean += 0.26 * w;
    P.hdz += 0.02 * w;
    P.hx -= (0.16 - 0.05 * down) * w;
    // The bowl turns with the leading boot, the chest of hands against it, and the head stays on the road.
    P.twist += 0.24 * cs * w;
    P.roll += 0.07 * sn * w;
    P.px -= 0.05 * sn * w;
    P.hy -= 0.16 * cs * w;
    P.hz -= 0.05 * sn * w;
    for (const i of [0, 1]) {
      // Fists pump against the boots: up and in at the front, low and wide behind.
      const g = -cos(k + (i ? PI : 0) - 0.3),
        front = max(0, g),
        rear = max(0, -g);
      hand(
        i,
        w,
        1.2 - 0.2 * front + 0.05 * rear,
        1.3 + 0.36 * front * front + 0.05 * rear,
        0.08 + 1.0 * g,
        1,
        0.55 * front,
        0.35 * front - 0.25 * rear,
      );
    }
    P.stream += 0.95 * w;
    P.flare += 0.6 * w;
    mood('fierce', w);
  }

  function skidding(w) {
    // Heels in, bowl back, the head still wants to go on, hands out for balance.
    boot(0, w, 0.62, 0, 0.72, -0.42, 0.22);
    boot(1, w, 0.6, 0, 0.3, -0.24, 0.35);
    to('lean', -0.2, w);
    to('py', -0.16, w);
    to('pz', -0.2, w);
    to('hx', 0.16, w);
    to('hdz', 0.36, w);
    to('sq', 0.1, w);
    to('twist', 0.25, w);
    to('hy', -0.18, w);
    hand(0, w, 1.35, 2.05, 0.55, 0.1, 0, 0.5);
    hand(1, w, 1.55, 1.9, 0.2, 0.1, 0, 0.5);
    mood('strain', 0.7 * w);
    to('stream', 0.1, w);
  }

  function landing() {
    const k = mem.impact,
      t = mem.tLand,
      down = beat(t, -0.012, 0.04, 0.085, 0.26),
      up = beat(t, 0.18, 0.28, 0.31, 0.5),
      still = 1 - 0.6 * mem.pace;
    // Knees, then coil, then head, then hands: each a little after the one below.
    P.py += k * (-0.3 * down + 0.06 * up);
    P.sq += k * (-0.12 * down + 0.05 * up);
    P.fat += k * (0.09 * down - 0.05 * up);
    P.lean += 0.2 * k * down * still;
    P.hx += k * (0.26 * beat(t, 0.02, 0.09, 0.12, 0.3) - 0.14 * up);
    for (const i of [0, 1]) {
      P[B[i].x] += 0.16 * k * down * still;
      P[M[i].x] += 0.22 * k * down;
      P[M[i].y] += k * (-0.55 * beat(t, 0.02, 0.11, 0.14, 0.32) + 0.14 * up);
      P[M[i].z] += 0.1 * k * down;
      to(M[i].shut, 0.2, k * down * still);
      P[M[i].flex] += 0.7 * k * down;
    }
    if (k > 0.84) {
      // From high up one fist goes to the floor as well.
      const w = ((k - 0.84) / 0.16) * beat(t, -0.01, 0.05, 0.2, 0.42) * still;
      hand(0, w, 0.95, 0.44, 0.75, 1, 0);
      P.py -= 0.14 * w;
      P.lean += 0.14 * w;
      P.roll += 0.06 * w;
      P.hx -= 0.25 * w;
      hand(1, w, 1.5, 1.75, -0.6, 0.3, 0, -0.3);
      mood('strain', clamp(k * down));
    }
  }

  function ground() {
    const r = mem.pace;
    if (r < 1) standing((1 - r) * ease((mem.tLand - 0.35) / 0.4));
    if (r > 0) running(r);
    // A change of speed throws his weight about; a turn is leaned into, head first.
    P.lean += clamp(mem.surge * 0.02, -0.16, 0.2) * (1 - mem.skid);
    const turn = clamp(mem.rate, -9, 9) * r;
    P.roll -= 0.034 * turn;
    P.hy += 0.055 * turn;
    P.hz -= 0.018 * turn;
    P.px += 0.016 * turn;
    P.twist += 0.02 * turn;
    if (mem.skid > 0) skidding(ease(mem.skid * 1.5));
  }

  function air(me) {
    const v = me.vy ?? 0,
      t = mem.tAir,
      rise = clamp(v / 8),
      fall = clamp((-v - 1.5) / 8),
      apex = (1 - rise) * (1 - fall),
      ahead = clamp(mem.along / 17, -1, 1),
      pop = beat(t, -0.02, 0.05, 0.08, 0.32) * clamp(v / 4);
    // Off the floor he is one long line; at the top everything floats up and tucks; then he looks for the ground.
    P.sq += 0.3 * pop + 0.12 * rise - 0.07 * apex + 0.16 * fall;
    P.fat -= 0.05 * pop;
    P.lean += 0.2 * rise * (0.4 + ahead) + 0.1 * apex * ahead - 0.12 * fall;
    P.hx += -0.26 * rise + 0.06 * apex + 0.26 * fall;
    P.py += 0.05 * apex;
    P.twist += 0.16 * apex * ahead;
    boot(0, 1, 0.42, 0.02 * rise + 0.34 * apex, -0.42 * rise + 0.42 * apex, 1.05 * rise - 0.4 * apex, 0.08);
    boot(1, 1, 0.42, 0.3 * rise + 0.42 * apex, 0.2 * rise - 0.26 * apex, 0.25 * rise + 0.55 * apex, 0.08);
    // Hands whip up at takeoff, float out at the top, stay behind on the way down.
    hand(
      0,
      1,
      1.12 + 0.2 * apex,
      1.35 + 0.75 * pop + 0.3 * rise + 0.62 * apex,
      0.3 * rise + 0.3 * apex,
      0.95 * rise + 0.25 * apex,
      0.2,
    );
    hand(
      1,
      1,
      1.12 + 0.24 * apex,
      1.3 + 0.65 * pop + 0.2 * rise + 0.7 * apex,
      -0.2 * rise - 0.05 * apex,
      0.95 * rise + 0.25 * apex,
      0.2,
    );
    if (fall > 0) {
      const c = mem.clock,
        k = sin(c * 21) * 0.17 * quiet,
        f = sin(c * 17) * 0.1 * quiet;
      boot(0, fall, 0.45, -0.05 + k, 0.22 - k, -0.12 + 1.2 * k, 0.15);
      boot(1, fall, 0.45, -0.05 - k, 0.0 + k, 0.2 - 1.2 * k, 0.15);
      hand(0, fall, 1.34, 2.7 + f, 0, 0, 0, 0.3 + f);
      hand(1, fall, 1.34, 2.78 - f, 0, 0, 0, 0.3 - f);
      P.gy -= 0.5 * fall;
      mood('shock', 0.55 * fall * clamp((-v - 7) / 9));
    }
    P.stream += 0.55 * abs(ahead) + 0.25 * rise;
    P.flare += 0.4;
    // Let go of a hook, or kicked off somebody: chest first, everything else is thrown open behind it.
    const f = mem.sub === 'fling' ? beat(mem.tFling, -0.02, 0.09, 0.22, 0.6) : 0;
    if (f > 0) {
      P.lean -= 0.34 * f;
      P.hx -= 0.2 * f;
      P.sq += 0.24 * f;
      P.pz += 0.1 * f;
      boot(0, f, 0.55, 0.1, -0.7, 1.15, 0.2);
      boot(1, f, 0.55, 0.3, -0.5, 1.0, 0.2);
      hand(0, f, 1.55, 2.5, -0.5, 0.05, 0, 0.6);
      hand(1, f, 1.55, 2.7, -0.4, 0.05, 0, 0.6);
      mood('happy', f);
    }
    if (mem.tUp < 0.7) handUp(mem.tUp);
  }

  // Thrown by his own hands: sit on the palms, unwind like a top, leave them behind.
  function handUp(t) {
    const sit = beat(t, -0.02, 0.045, 0.075, 0.15),
      go = beat(t, 0.08, 0.16, 0.24, 0.55),
      tuck = max(sit, go * 0.8);
    P.sq += -0.2 * sit + 0.42 * go;
    P.py -= 0.2 * sit;
    P.fat += 0.07 * sit - 0.05 * go;
    boot(0, tuck, 0.36, 0.1 * sit, 0.12 * sit, 0.2 * go, 0.05);
    boot(1, tuck, 0.36, 0.1 * sit, 0.12 * sit, 0.9 * go, 0.05);
    P.hx += 0.22 * sit - 0.42 * go;
    mood('strain', sit);
    to('fierce', 1, go);
    P.stream += 0.4 * go;
    P.flare += 0.5 * go;
    if (!calm && t > 0.09) P.ry += 2 * PI * (1 - ease((t - 0.09) / 0.46));
    for (const i of [0, 1]) {
      hand(i, sit, 0.55, 0.25, 0.1, 0, 0, 1.4);
      hand(i, 0.9 * go, 1.05, 0.55, -0.15, 0.1, 0, 1.2);
    }
  }

  // The fist is out there; he is the counterweight. In, pulled after it, flung back.
  function punching(me) {
    const p = me.punch;
    if (!p && mem.tPunch > 0.6) return;
    const t = mem.tPunch,
      s = mem.punch,
      twin = !s,
      power = mem.power ?? 0,
      big = (1 + 0.45 * power) * (1 - 0.45 * mem.pace),
      still = me.air ? 0 : 1 - mem.pace,
      load = beat(t, -0.03, 0.02, 0.03, 0.09),
      hit = beat(t, 0.0, 0.09, 0.14, 0.38),
      back = beat(t, 0.24, 0.36, 0.4, 0.68);
    P.sq += 0.3 * hit * big - 0.08 * load - 0.1 * back;
    P.hdz += 0.36 * hit * big - 0.16 * back;
    P.pz += 0.36 * hit * big - 0.12 * load - 0.14 * back;
    P.py -= 0.08 * hit * still;
    P.stream += 0.6 * hit;
    P.flare += (0.5 + 0.5 * power) * hit;
    mood('fierce', max(load, hit));
    mood('shout', hit * clamp(0.25 + power));
    if (twin) {
      P.lean += 0.46 * hit * big - 0.14 * load - 0.3 * back;
      P.hx -= 0.3 * hit;
      if (still) {
        boot(0, hit * still, 0.62, 0, 0.8, 0, 0.2);
        boot(1, hit * still, 0.62, 0, -0.5, 0.5, 0.3);
      }
      return;
    }
    const i = s < 0 ? 0 : 1;
    P.twist -= s * (1.0 * hit - 0.5 * load - 0.35 * back);
    P.hy += s * (0.72 * hit - 0.4 * load - 0.24 * back);
    P.lean += 0.4 * hit * big - 0.12 * load - 0.22 * back;
    P.roll += s * 0.14 * hit;
    P.hx -= 0.2 * hit;
    if (still) {
      boot(i, hit * still, 0.44, 0, 0.85, 0, 0.05);
      boot(1 - i, hit * still, 0.58, 0, -0.55, 0.55, 0.35);
    }
    // The hand that stays goes back and up: it is next.
    hand(1 - i, 0.95 * hit, 1.2, 1.75, -0.62, 1, 0.5, 0.2);
    if (!mem.away[i] && t < 0.12) hand(i, load, 1.05, 1.55, -0.7, 1, 0.5);
  }

  // Loading: everything goes back, low and tight, and starts to shiver.
  function charging(me, w) {
    const i = (me.punch?.side ?? 1) < 0 ? 0 : 1,
      s = SIDE[i],
      c = mem.charge,
      shake = sin(mem.clock * 61) * 0.018 * c * c * quiet;
    P.twist += s * 0.5 * w;
    P.hy -= s * 0.46 * w;
    P.lean -= 0.1 * w;
    P.py -= 0.1 * w;
    P.pz -= 0.08 * w;
    P.sq += (-0.13 * c + shake) * w;
    P.hx += 0.08 * w;
    P.px += shake * w;
    if (!me.air) {
      boot(i, w * (1 - mem.pace), 0.62, 0, -0.42, 0, 0.45);
      boot(1 - i, w * (1 - mem.pace), 0.5, 0, 0.42, 0, 0.1);
    }
    hand(i, w, 1.22 + shake, 1.62 + shake, -0.85, 1, 0.5, 0.1);
    hand(1 - i, w, 0.95, 1.75, 0.95, 0.75, 0.5, 0.5);
    P[M[i].big] += (0.3 + 0.6 * c) * w;
    P.flare += c * w;
    mood('fierce', w);
    to('strain', 0.6 * c, w);
  }

  // Both fists still charged from a clap: chest out, bouncing on his toes.
  function mighty(w) {
    const j = sin(mem.clock * 9) * quiet,
      still = 1 - mem.pace;
    for (const i of [0, 1]) {
      const h = i ? j : -j;
      hand(i, w * still * 0.95, 1.1, 1.75 + 0.1 * h, 0.72, 1, 0.8, 0.55);
    }
    P.py += 0.07 * abs(j) * still * w;
    P.sq += 0.05 * j * still * w;
    P.lean -= 0.1 * still * w;
    P.flare += 0.7 * w;
    mood('grin', 0.8 * w * still);
  }

  function clapping(t) {
    const near = ease(t / 0.055),
      hit = beat(t, 0.02, 0.06, 0.12, 0.34),
      ring = beat(t, 0.05, 0.08, 0.1, 0.3) * sin(t * 70) * quiet,
      w = 1 - ease((t - 0.22) / 0.2),
      gap = mix(1.35, 0.27, near) + 0.95 * ease((t - 0.17) / 0.16);
    P.sq += -0.14 * hit + 0.09 * ring;
    P.py -= 0.14 * hit;
    P.lean += 0.22 * hit - 0.26 * beat(t, 0.1, 0.18, 0.22, 0.45);
    P.hx += 0.16 * hit;
    P.fat += 0.05 * ring;
    if (!mem.air) {
      boot(0, hit, 0.64, 0, 0.34, 0, 0.3);
      boot(1, hit, 0.6, 0, -0.24, 0, 0.35);
    }
    both(hand, w, gap, 1.75, 1.45, 0.12, PI / 2, 0.1);
    both(point, w, 1.75, 0.12);
    P.flare += 0.9 * hit;
    mood('grin', beat(t, 0.1, 0.18, 0.3, 0.5));
    mood('strain', beat(t, 0, 0.04, 0.09, 0.14));
  }

  // Got it. Chest out, chin up, and a hop he can not quite hide.
  function caught(t) {
    const w = beat(t, 0.1, 0.2, 0.5, 0.72);
    P.sq += 0.24 * w - 0.12 * beat(t, 0, 0.03, 0.06, 0.14);
    P.lean -= 0.24 * w;
    P.hx -= 0.18 * w;
    P.py += 0.1 * w;
    mood('grin', w);
    P.flare += 0.4 * w;
  }
  // Into somebody's springy head: down on his heels, coil shut, ready to go.
  function pressing(t) {
    const k = ease(t / 0.06);
    P.py -= 0.24 * k;
    P.sq -= 0.22 * k;
    P.lean += 0.14 * k;
    P.hx += 0.1 * k;
    P.fat += 0.07 * k;
    both(boot, 1, 0.55, 0, 0.05, 0, 0.35);
    both(hand, k, 1.35, 1.0, -0.35, 0.3, 0, 0.8);
    mood('strain', 0.7 * k);
  }

  function carrying() {
    const c = mem.clock,
      w = sin(c * 6.1) * 0.05 * quiet + sin(mem.step) * 0.06 * mem.pace,
      still = (1 - mem.pace) * !mem.air,
      t = mem.tHeld,
      heave = beat(t, -0.02, 0.05, 0.1, 0.28),
      proud = beat(t, 0.16, 0.3, 0.55, 0.85);
    P.sq += -0.1 - 0.12 * heave + 0.2 * proud;
    P.py -= 0.05 + 0.14 * heave;
    P.lean -= 0.16 * (1 - 0.4 * mem.pace);
    P.roll += w;
    P.hz -= 0.8 * w;
    P.hx -= 0.08 + 0.12 * proud;
    both(boot, still, 0.68, 0, 0.08, 0, 0.3);
    // Palms up under the load, fingers out to the sides of it.
    for (const i of [0, 1]) {
      hand(i, 1, 0.78, 3.95 - 0.2 * heave - 0.15 * w * SIDE[i], 0.05, 0.12);
      point(i, 1, PI, 0.35);
      P[M[i].flex] = 1.35;
    }
    mood('grin', 0.5 + 0.5 * proud);
  }

  function throwing(t) {
    const go = beat(t, -0.03, 0.05, 0.12, 0.4),
      w = 1 - ease((t - 0.14) / 0.24);
    P.lean += 0.5 * go;
    P.hdz += 0.25 * go;
    P.sq += 0.22 * beat(t, 0, 0.07, 0.1, 0.3) - 0.1 * beat(t, 0.25, 0.34, 0.36, 0.55);
    P.hx -= 0.25 * go;
    P.pz += 0.12 * go;
    if (!mem.air) {
      boot(0, go * (1 - mem.pace), 0.55, 0, 0.55, 0, 0.1);
      boot(1, go * (1 - mem.pace), 0.6, 0, -0.45, 0.4, 0.3);
    }
    both(
      hand,
      w,
      0.72,
      mix(3.6, 1.7, ease(t / 0.12)),
      mix(0.2, 1.75, ease(t / 0.1)),
      0.05,
      0,
      mix(1, -0.4, ease(t / 0.12)),
    );
    mood('fierce', go);
  }

  // Hung from his fists: the bowl swings like a clapper, boots last.
  function dangle(kick, wind) {
    const c = mem.clock,
      t = mem.tAct,
      k = sin(c * 24) * kick * quiet;
    P.pivot = 4.0;
    P.mp = 1;
    P.rx =
      clamp(mem.surge * -0.02 + wind, -0.8, 0.8) + (0.05 * sin(c * 2.3) + 0.3 * exp(-3.2 * t) * sin(8 * t)) * quiet;
    P.rz = clamp(mem.sway * 0.02, -0.5, 0.5) + 0.05 * sin(c * 1.7) * quiet;
    P.sq += 0.26 + 0.2 * exp(-6 * t) * cos(15 * t) * quiet;
    P.py -= 0.1 + 0.12 * exp(-6 * t) * cos(13 * t);
    boot(0, 1, 0.36, -0.25 + 0.2 * max(0, k), 0.02 + 0.36 * k - 0.4 * P.rx, 0.65 + 0.6 * k, 0.05);
    boot(1, 1, 0.36, -0.2 + 0.2 * max(0, -k), 0.04 - 0.36 * k - 0.4 * P.rx, 0.6 - 0.6 * k, 0.05);
    P.hx -= 0.38;
    both(hand, 1, 0.62, 4.0, 0.35, 1);
    both(point, 1, PI * 0.92, 0);
    mood('strain', 0.35 + 0.3 * kick);
  }
  function ledge() {
    dangle(max(1 - ease((mem.tAct - 0.35) / 0.4), beat(mem.tAct % 4, 2.6, 2.7, 3.1, 3.3)), 0);
    both(hand, 1, 0.62, 3.75, 0.72, 0.55);
    both(point, 1, PI * 0.56, 0);
    P.hdz += 0.02;
    P.hx -= 0.1;
  }

  // The whole of him hangs in line with his arms and kicks the swing on.
  function swinging(me) {
    const t = mem.tAct,
      a = mem.angle ?? 0,
      go = clamp((mem.swingRate ?? 0) * 0.32, -1, 1),
      front = max(0, go),
      rear = max(0, -go);
    P.pivot = 3.9;
    P.mp = 1;
    // Head first, then bowl, then boots: a whip with its handle at the hook.
    P.rx = -(a + 0.16 * go) * ease(t / 0.12);
    P.lean = 0.3 * go;
    P.hdz = -0.16 * go;
    P.sq = 0.4 + 0.2 * abs(go) + 0.26 * exp(-7 * t) * cos(15 * t) * quiet;
    P.py = -0.1 - 0.08 * abs(go);
    P.hx = 0.3 * go - 0.1 - 0.6 * P.rx;
    P.gy = 0.4;
    boot(
      0,
      1,
      0.36,
      -0.2 + 0.5 * front + 0.1 * rear,
      0.05 + 0.85 * front - 0.62 * rear,
      0.35 - 1.35 * front + 1.05 * rear,
      0.05,
    );
    boot(
      1,
      1,
      0.36,
      -0.28 + 0.28 * front + 0.22 * rear,
      -0.05 + 0.6 * front - 0.85 * rear,
      0.45 - 1.05 * front + 1.2 * rear,
      0.05,
    );
    both(hand, 1, 0.42, 4.3, 0.1, 1);
    both(point, 1, PI, 0.05);
    mood('grin', 0.75 * abs(go));
    to('fierce', 1, 0.5);
    P.stream = 0.9 * abs(go);
    P.flare = 0.6;
  }

  function hoisting(k) {
    const pull = beat(k, -0.05, 0.25, 0.45, 0.8),
      tuck = beat(k, 0.35, 0.62, 0.75, 1.1);
    P.sq += 0.34 * pull - 0.16 * tuck;
    P.lean += 0.15 * pull + 0.75 * tuck;
    P.hx -= 0.42 * pull + 0.3 * tuck;
    P.hdz += 0.15 * tuck;
    P.py += 0.2 * tuck;
    boot(0, 1, 0.42, 0.75 * tuck, 0.7 * tuck - 0.3 * pull, 1.0 * pull - 0.5 * tuck, 0.1);
    boot(1, 1, 0.42, 0.35 * tuck, 0.1 * tuck - 0.2 * pull, 1.2 * pull + 0.3 * tuck, 0.1);
    both(hand, 1, 1.0, mix(2.7, 0.62, ease(k / 0.7)), mix(1.0, 0.35, ease((k - 0.5) / 0.5)), 0.15);
    both(point, 1, 0.9, 0.1);
    P.mf0 = P.mf1 = 0.7;
    mood('strain', pull);
  }

  // Heels in, toes up, the coil drawn out of him.
  function pulling(x, heave) {
    const shake = quiet * x * x * sin(mem.clock * 61) * 0.03;
    P.pivot = 0;
    P.rx = -(0.14 + 0.62 * x) - 0.1 * heave;
    P.px = shake;
    P.rz = shake * 0.6;
    P.sq = 0.55 * x + shake;
    P.hdz = 0.3 * x;
    P.lean = 0.1;
    P.hx = 0.12 + 0.4 * x - 0.1 * heave;
    P.hz = shake * 2;
    P.py = -0.2 * x;
    boot(0, 1, 0.6, 0, 0.4 + 0.25 * x, -0.2 - 0.35 * x, 0.2);
    boot(1, 1, 0.54, 0, 0.0 + 0.2 * x, -0.1 - 0.3 * x, 0.25);
    both(hand, 1, 0.8, 1.7, 1.3, 1);
    mood('strain', ease((x - 0.35) / 0.3));
    P.flare = x;
    P.stream = 0.1;
  }

  // After his own fists, an arrow and never a chair.
  function arrow(me) {
    const v = hypot(mem.along, mem.across),
      dive = atan2(max(v, 0.01), (me.vy ?? 0) / SCALE),
      t = mem.tAct,
      k = sin(mem.clock * 26) * quiet;
    P.pivot = 1.9;
    P.mp = 1;
    P.rx = min(dive, 1.6) * ease(t / 0.13 + 0.12);
    P.sq = 0.36 + 0.3 * beat(t, -0.01, 0.05, 0.1, 0.3) * quiet;
    P.hx = -min(dive, 1.6) * 0.62;
    P.hdz = -0.12;
    boot(0, 1, 0.3, -0.25, -0.05 + 0.18 * k, 1.05 + 0.3 * k, 0.03);
    boot(1, 1, 0.3, -0.32, -0.05 - 0.18 * k, 1.1 - 0.3 * k, 0.03);
    hand(0, 1, 0.66, 5.0, 0.15, 1);
    hand(1, 1, 0.8, 4.4, 0.15, 1);
    both(point, 1, PI, 0.05);
    P.stream = 1;
    P.flare = 0.8;
    mood('fierce');
  }

  // A star for two frames so the hit reads, then heels over head.
  function hurting(t) {
    const star = 1 - ease((t - 0.1) / 0.16),
      k = calm ? 0 : 1;
    P.pivot = 1.7;
    P.mp = 1;
    P.rx = -0.3 * star - 2 * PI * k * ease((t - 0.08) / 0.42) - (1 - k) * 0.4 * beat(t, 0.05, 0.15, 0.25, 0.45);
    P.sq = 0.4 * star - 0.14 * beat(t, 0.15, 0.25, 0.35, 0.5);
    P.hx = -0.35 * star;
    P.hz = 0.24 * sin(t * 30) * star * quiet;
    P.hdz = 0.2 * star;
    both(boot, 1, 0.45 + 0.45 * star, 0.2 + 0.1 * star, 0.15 + 0.3 * star, -0.7 * star, 0.6 * star, -0.4 * star);
    both(hand, 1, 1.1 + 0.55 * star, 1.7 + 1.0 * star, 0.35, 0, 0, 0.3);
    mood('shock', star);
    to('hurt', 1, 1 - star);
    P.stream = 0.2;
    P.flare = 0.2;
  }

  // ---------------------------------------------------------------- with nothing to hit
  // Each one plays from 0 to its length; k brings it in and out.
  const FIDGETS = {
    // Both palms on his head, push, push... and let go.
    boing: [
      3.4,
      (t) => {
        const k = beat(t, 0, 0.3, 1.42, 1.6),
          p1 = beat(t, 0.42, 0.62, 0.7, 0.86),
          p2 = beat(t, 0.95, 1.3, 1.44, 1.48),
          press = 0.55 * p1 + p2;
        both(hand, k, 0.66, 3.8 - 0.42 * press, 0.12, 0.08);
        both(point, k, 1.25, 1.15);
        P.sq -= 0.22 * press;
        P.py -= 0.12 * press;
        P.fat += 0.05 * press;
        P.hx += 0.06 * press;
        P.gy += 0.7 * k;
        P.lean -= 0.04 * press;
        if (now(t, 1.46)) kick(calm ? 1 : 9, 0, 1.2);
        const fly_ = beat(t, 1.46, 1.6, 2.1, 2.7);
        both(hand, fly_, 1.5, 2.15 + 0.12 * sin(t * 13) * fly_, 0.25, 0, 0, 0.5);
        mood('strain', p2);
        mood('happy', beat(t, 1.5, 1.62, 2.7, 3.1));
      },
    ],
    // Left, right, and one from below for good measure.
    box: [
      3.5,
      (t) => {
        const k = beat(t, 0, 0.22, 3.05, 3.4),
          hop = sin(t * 13),
          jab = beat(t, 0.55, 0.62, 0.66, 0.86) + beat(t, 0.98, 1.05, 1.09, 1.28),
          cross = beat(t, 1.36, 1.46, 1.52, 1.82),
          dip = beat(t, 1.95, 2.1, 2.16, 2.3),
          upper = beat(t, 2.2, 2.32, 2.44, 2.85);
        mood('fierce', k);
        boot(1, k, 0.5, 0, 0.36, 0, 0.1);
        boot(0, k, 0.56, 0, -0.3, 0.12, 0.35);
        P.py += (0.035 * hop * quiet - 0.05 - 0.14 * dip + 0.05 * upper) * k;
        P.sq += (-0.05 - 0.12 * dip + 0.25 * upper + 0.08 * cross) * k;
        P.lean += (0.1 + 0.1 * jab + 0.2 * cross + 0.14 * dip - 0.16 * upper) * k;
        P.hx += (0.05 - 0.24 * upper) * k;
        P.twist += (-0.25 - 0.22 * jab + 0.95 * cross - 0.3 * dip + 0.5 * upper) * k;
        P.hy += (0.22 + 0.2 * jab - 0.8 * cross + 0.25 * dip - 0.42 * upper) * k;
        P.hdz += (0.06 * jab + 0.14 * cross) * k;
        hand(1, k, 0.98, 1.62 + 0.04 * hop, 1.0, 1, 0.9, 0.5);
        hand(0, k, 0.98, 1.5 - 0.04 * hop, 0.6, 1, 0.9, 0.5);
        hand(1, jab * k, 0.5, 1.75, 2.2, 1, 0.2);
        hand(0, cross * k, 0.3, 1.8, 2.5, 1, 0.1);
        hand(0, dip * k, 1.0, 0.85, 0.1, 1, 0.8);
        hand(0, upper * k, 0.9, 3.15, 0.95, 1, 0);
        point(0, upper * k, PI * 0.95, 0.1);
        P[M[0].roll] += PI * 0.9 * upper * k;
        P[M[0].big] += 0.16 * (cross + upper) * k;
        P.flare += 0.6 * (cross + upper) * k;
        if (now(t, 1.46)) kick(0, 1.6, 0);
        if (now(t, 2.32)) kick(3.5, 0, 0);
      },
    ],
    // Fist in palm, neck to one side, to the other.
    knuckles: [
      2.6,
      (t) => {
        const k = beat(t, 0, 0.28, 2.0, 2.4),
          a = beat(t, 0.45, 0.53, 0.62, 0.8),
          b = beat(t, 1.15, 1.23, 1.32, 1.5),
          s = a + b;
        hand(0, k, 0.34 - 0.07 * s, 1.34, 1.22, 1, 0.3);
        point(0, k, 1.4, 1.15);
        hand(1, k, 0.37 - 0.07 * s, 1.34, 1.24, 0.3, 1.2);
        point(1, k, 1.45, 1.05);
        P.hz += k * (0.3 * beat(t, 0.4, 0.55, 0.85, 1.05) - 0.3 * beat(t, 1.1, 1.25, 1.55, 1.8));
        P.sq -= 0.07 * s;
        P.lean += 0.04 * k;
        P.hx += 0.05 * k;
        P.lid += 0.25 * k;
        P.px += 0.03 * (a - b);
        mood('fierce', k);
        if (now(t, 0.5) || now(t, 1.2)) kick(1.6, 0, 0);
      },
    ],
    // Rubs a cuff until it shines, holds it to the light, likes what he sees.
    polish: [
      4.2,
      (t) => {
        const k = beat(t, 0, 0.35, 3.5, 4.0),
          rub = beat(t, 0.4, 0.55, 1.75, 1.95),
          show = beat(t, 1.9, 2.2, 3.3, 3.7),
          r = sin(t * 19) * rub * quiet;
        // His left arm lies across him, cuff up; the right hand works on it.
        hand(1, k, 0.4, 1.12, 1.2, 0.75, 0.3);
        point(1, k, 0.85, 0.75);
        hand(0, k * rub, 0.16 + 0.14 * r, 1.55 + 0.05 * r, 1.36, 0.55, 0.1);
        point(0, k * rub, 1.0, 0.8);
        P.hx += 0.22 * k * (1 - show);
        P.hy += 0.12 * k;
        P.gy -= 0.8 * k * (1 - show);
        P.gx += 0.3 * k;
        P.roll += 0.03 * r;
        P.hdz += 0.05 * k;
        hand(1, show, 1.5, 2.25, 0.75, 1, 0.9 + 0.35 * sin(t * 3.2) * quiet);
        point(1, show, PI * 0.86, 0.1);
        hand(0, show, 0.92, 1.35, 0.3, 0.9, 0.4);
        P.hy += 0.3 * show;
        P.hz -= 0.14 * show;
        P.hx -= 0.06 * show;
        P.gx += 0.4 * show;
        P.gy += 0.2 * show;
        P.lean -= 0.08 * show;
        P.sq += 0.05 * show;
        mood('grin', show);
        P.flare += 0.4 * show;
      },
    ],
    // One fist, twice round at the wrist, and he watches it.
    roll: [
      2.3,
      (t) => {
        const k = beat(t, 0, 0.25, 1.8, 2.15),
          a = t * 8.2;
        hand(0, k, 0.95, 2.0, 0.95, 1, 0.4 + 0.5 * cos(a), 0.4 + 0.45 * sin(a));
        P.hy -= 0.32 * k;
        P.hx += 0.06 * k;
        P.gx -= 0.5 * k;
        P.twist -= 0.1 * k;
        P.hz += 0.06 * sin(a) * k;
        P.lid += 0.15 * k;
        mood('fierce', 0.8 * k);
      },
    ],
    // Taps a boot, looks at the clock nobody has.
    tap: [
      3.0,
      (t) => {
        const k = beat(t, 0, 0.25, 2.5, 2.85),
          a = max(0, sin(t * 15)) * beat(t, 0.3, 0.4, 2.1, 2.3);
        to('fp1', -0.4 * a, k);
        to('fz1', 0.34, k);
        to('ft1', 0.4, k);
        P.roll += 0.07 * k;
        P.px -= 0.07 * k;
        P.hz -= 0.1 * k;
        P.sq += 0.025 * a * k;
        P.hx -= 0.05 * k;
        hand(0, k, 0.86, 1.3, 0.1, 1, 0.8, 0.3);
        hand(1, k, 0.86, 1.3, 0.1, 1, 0.8, 0.3);
        P.gx += 0.7 * (beat(t, 0.5, 0.6, 1.2, 1.3) - beat(t, 1.35, 1.45, 2.1, 2.2)) * k;
        P.gy += 0.3 * k;
        P.lid += 0.2 * k;
      },
    ],
    // Up on his toes, looks left, looks right: nobody? Good.
    look: [
      2.8,
      (t) => {
        const l = beat(t, 0.1, 0.32, 0.95, 1.15),
          r = beat(t, 1.1, 1.36, 2.1, 2.45);
        P.hy += 0.75 * l - 0.7 * r;
        P.twist += 0.22 * l - 0.2 * r;
        P.gx += 0.6 * l - 0.6 * r;
        P.hz -= 0.09 * (l - r);
        P.sq += 0.14 * (l + r);
        P.hx -= 0.05 * (l + r);
        P.px += 0.05 * (l - r);
      },
    ],
  };
  const NAMES_F = Object.keys(FIDGETS);
  let tWas = 0;
  const now = (t, at) => tWas < at && t >= at;
  function fidgets(dt) {
    if (!fidgetNow) {
      if (mem.clock > fidgetAt && !hold) {
        fidgetNow = NAMES_F[[6, 0, 1, 3, 5, 2, 4][order++ % 7]];
        tFidget = tWas = 0;
      }
      return;
    }
    tWas = tFidget;
    tFidget += dt;
    const [len, play] = FIDGETS[fidgetNow];
    if (tFidget >= len) {
      fidgetNow = null;
      fidgetAt = mem.clock + 2.2 + 1.6 * abs(sin(order * 7.3));
      return;
    }
    play(tFidget);
  }

  // ================================================================ which act
  function kind(me) {
    const a = String(me.act ?? '').toLowerCase();
    if (/hurt|dead/.test(a)) return 'hurt';
    if (/zip|reel|^fly/.test(a)) return 'zip';
    if (me.hook || /swing/.test(a)) return 'swing';
    if (/mantle|hoist|climb/.test(a)) return 'hoist';
    if (/ledge|hang/.test(a)) return 'ledge';
    if (/sling/.test(a)) return 'sling';
    if (/tug|haul/.test(a)) return 'tug';
    if (/press/.test(a)) return 'press';
    return me.air ? 'air' : 'ground';
  }
  function compose(me, dt, showcase) {
    const k = mem.act;
    atEase(!showcase);
    if (k === 'ground') ground();
    else if (k === 'air') air(me);
    else if (k === 'swing') swinging(me);
    else if (k === 'ledge') ledge(me);
    else if (k === 'hoist') hoisting(clamp(me.hoistP ?? mem.tAct / 0.3));
    else if (k === 'sling') pulling(clamp(me.stretch ?? mem.tAct / 0.5), 0);
    else if (k === 'tug') pulling(0.6, 0.5 + 0.5 * sin(mem.clock * 7.5));
    else if (k === 'zip') arrow(me);
    else if (k === 'hurt') hurting(mem.tAct);
    else if (k === 'press') pressing(mem.tAct);
    if (k === 'ground' || k === 'air') {
      if (mem.held) carrying();
      else {
        if (mem.mighty > 0.01) mighty(mem.mighty);
        if (mem.tHeld < 0.4) throwing(mem.tHeld);
      }
      if (mem.charge > 0) charging(me, ease(mem.tCharge / 0.12));
      punching(me);
      if (mem.tClap < 0.5) clapping(mem.tClap);
      if (mem.tCaught < 0.75 && !mem.held && k === 'ground') caught(mem.tCaught);
    }
    if (k === 'ground' && mem.tLand < 0.55) landing();
    if (showcase) fidgets(dt);
    if (hold) HOLD[hold]?.({ P, to, boot, hand, point, mood, both, foot, rh });
  }

  function kick(up = 0, along = 0, across = 0) {
    L.up.v += up;
    L.sz.v += along;
    L.sx.v += across;
  }

  // ================================================================ the clock
  function follow(me, dt, showcase) {
    const m = mem,
      frozen = me.stop > 0;
    // In a hit stop his clocks stand still and only what hangs loose goes on.
    if (frozen) return { seam: false, jumped: false };
    m.clock += dt;
    for (const k of CLOCKS) m[k] += dt;
    const x = me.x ?? 0,
      y = me.y ?? 0,
      z = me.z ?? 0,
      yaw = me.turn ?? 0,
      vx = me.vx ?? 0,
      vy = me.vy ?? 0,
      vz = me.vz ?? 0,
      dx = x - m.x,
      dy = y - m.y,
      dz = z - m.z,
      jumped = m.first || hypot(dx, dy, dz) > 2.5;
    let seam = false;
    const dyaw = jumped ? 0 : wrap(yaw - m.yaw);
    if (dt > 0) m.rate += (clamp(dyaw / dt, -14, 14) - m.rate) * (1 - exp(-dt / 0.06));
    const sy = sin(yaw),
      cy = cos(yaw);
    // His real change of speed, in his own frame, shakes what hangs loose.
    if (!jumped && dt > 0) {
      const ax = (vx - m.vx) / SCALE,
        ay = clamp((vy - m.vy) / SCALE, -60, 60),
        az = (vz - m.vz) / SCALE,
        fwd = ax * sy + az * cy,
        left = ax * cy - az * sy,
        q = quiet;
      L.up.v -= 0.2 * ay * q;
      L.hover.v -= 0.035 * ay * q;
      L.sz.v -= 0.24 * fwd * q;
      L.sx.v -= 0.24 * left * q;
      L.tz.v -= 0.05 * fwd * q;
      L.tx.v -= 0.05 * left * q;
      L.spin.v -= 0.45 * (dyaw / dt - m.yawRate) * 0.12 * q;
      for (const h of L.hands) {
        h[0].v -= 0.34 * left * q;
        h[1].v -= 0.26 * ay * q;
        h[2].v -= 0.34 * fwd * q;
      }
    }
    m.yawRate = dt > 0 ? dyaw / dt : (m.yawRate ?? 0);
    // Feet are nailed to the world: what he moves, they move back.
    if (!jumped) {
      const lx = (dx * cy - dz * sy) / SCALE,
        lz = (dx * sy + dz * cy) / SCALE,
        c = cos(dyaw),
        s = sin(dyaw);
      for (const f of feet) {
        const px = f.x - lx,
          pz = f.z - lz;
        m.dy = dy;
        if (f.mode !== 'free' && f.on) {
          f.x = px * c - pz * s;
          f.z = px * s + pz * c;
          f.t -= dyaw;
        }
      }
    }
    m.x = x;
    m.y = y;
    m.z = z;
    m.vx = vx;
    m.vz = vz;
    m.yaw = yaw;
    m.along = (vx * sy + vz * cy) / SCALE;
    m.across = (vx * cy - vz * sy) / SCALE;
    m.speed = hypot(m.along, m.across);
    const near = 1 - exp(-dt / 0.09);
    if (jumped) {
      m.svx = m.along;
      m.svz = m.across;
    }
    m.svx += (m.along - m.svx) * near;
    m.svz += (m.across - m.svz) * near;
    m.surge = m.along - m.svx;
    m.sway = m.across - m.svz;

    // Acts and their little clocks. One that starts over is a seam.
    const act = kind(me),
      air_ = !!me.air;
    if (act !== m.act) {
      m.act = act;
      m.tAct = 0;
      seam = true;
      m.swingRate = 0;
    }
    if ((me.act ?? '') !== m.sub) {
      if (/press|fling/.test(me.act)) {
        m.tFling = 0;
        seam = true;
      }
      m.sub = me.act ?? '';
    }
    // The swing runs along its own line. He may face the other way.
    if (me.hook) {
      const h = me.hook,
        way = cos(wrap(atan2(h.dx ?? 0, h.dz ?? 1) - yaw));
      m.angle = (h.angle ?? 0) * way;
      m.swingRate = (h.w ?? 0) * way;
      m.taut = h.taut ?? 0.5;
    }
    if (air_ && !m.air) {
      m.tAir = 0;
      seam = true;
      m.fall = 0;
    }
    if (air_) {
      if (
        me.handupT !== undefined ? me.handupT < m.wasUp : !jumped && vy - m.vy > 4 && m.tAir > 0.05 && act === 'air'
      ) {
        m.tUp = 0;
        seam = true;
      }
      m.fall = max(0, -vy);
    }
    m.wasUp = me.handupT;
    if (!air_ && m.air) {
      m.tLand = 0;
      seam = true;
      m.impact = (me.landed !== undefined ? max(clamp(me.landed), 0.18) : clamp(0.1 + m.fall / 19)) * (calm ? 0.5 : 1);
      m.tUp = 9;
      L.up.v -= 5.5 * m.impact * quiet;
      L.hover.v -= 1.5 * m.impact * quiet;
      for (const h of L.hands) h[1].v -= 7 * m.impact * quiet;
    }
    m.vy = vy;
    m.air = air_;
    const held = !!me.held;
    if (held !== m.held) {
      m.held = held;
      m.tHeld = 0;
      seam = true;
    }
    const clap = me.clapT ?? (me.clap > 0 ? (1 - me.clap) * 0.4 : 9);
    if (clap < m.clap && clap < 0.3) {
      m.tClap = 0;
      seam = true;
    }
    m.clap = clap;
    if ((me.caughtT ?? 9) < m.caught) {
      m.tCaught = 0;
      seam = true;
    }
    m.caught = me.caughtT ?? 9;
    // `charged` may be a number from 0 to 1 while a punch loads. Both fists full after a clap: `mighty`.
    const load = me.loading ?? 0,
      c = load === true ? 1 : +load || 0;
    if (c > 0 && !(m.charge > 0)) {
      m.tCharge = 0;
      seam = true;
    }
    if (!(c > 0) && m.charge > 0) seam = true;
    m.charge = c;
    m.mighty = (m.mighty ?? 0) + (clamp((+me.charged || 0) * 5) - (m.mighty ?? 0)) * (1 - exp(-dt / 0.06));
    const p = me.punch;
    if (p && (p !== m.p || (p.t ?? 0) < m.pt - 1e-6)) {
      // A second fist that leaves within a blink of the first makes it a double.
      const s = +p.side || 0;
      m.punch = s;
      m.tPunch = p.t ?? 0;
      m.power = +p.power || 0;
      seam = true;
      L.up.v += 1.6 * quiet;
    }
    if (me.fists?.[0]?.away && me.fists?.[1]?.away && m.tPunch < 0.12) m.punch = 0;
    m.p = p;
    m.pt = p?.t ?? 0;

    // The gait: contacts at whole half turns of `step`, boot 0 first.
    let step = me.step ?? m.step + dt * min(m.speed * SCALE * 3.6, 30),
      dk = step - m.step;
    if (dk < -PI) dk += 2 * PI;
    if (dt > 0 && dk >= 0 && dk < 2) {
      const w = dk / dt;
      if (w > 0.5) m.omega += (clamp(w, 3, 40) - m.omega) * (1 - exp(-dt / 0.05));
    }
    m.step = step;
    const run = clamp(me.run ?? (m.speed * SCALE) / FULL),
      speedK = clamp(((m.speed * SCALE) / FULL) * 1.25);
    m.pace = jumped
      ? min(run, speedK)
      : m.pace + (min(1, max(run * 0.6, speedK)) * (m.speed > 0.7) - m.pace) * (1 - exp(-dt / 0.05));
    if (m.pace < 0.004) m.pace = 0;
    const skid = act === 'ground' && !held ? clamp((-m.surge - 2.2) / 4) * clamp(m.along / 5) : 0;
    m.skid += (skid - m.skid) * (1 - exp(-dt / (skid > m.skid ? 0.02 : m.speed > 9 ? 0.05 : 0.17)));
    if (m.skid < 0.004) m.skid = 0;

    if (m.clock > m.blink) {
      m.tBlink = 0;
      m.twice = sin(m.clock * 37) > 0.4;
      m.blink = m.clock + 2.1 + 2 * abs(sin(m.clock * 12.9));
    }
    if (jumped) {
      snapFeet();
      seam = false;
    }
    return { seam, jumped };
  }

  const snapFeet = () => {
    for (const [i, f] of feet.entries())
      Object.assign(f, {
        x: SIDE[i] * foot[0],
        y: 0,
        z: foot[2],
        p: 0,
        t: 0.1 * SIDE[i],
        r: 0,
        on: true,
        u: 1,
        mode: 'stand',
      });
  };

  // ---------------------------------------------------------------- boots
  // The sole reaches from the heel to the toe; tipping it about either one lifts the boot.
  const HEEL = -0.45,
    TOE = 0.55,
    sole = (p) => max(TOE * sin(p), HEEL * sin(p), 0);
  function walk(i, f, dt) {
    const m = mem,
      d = SIDE[i],
      k = B[i],
      tau = 2 * PI,
      phase = (((m.step + (i ? PI : 0)) % tau) + tau) % tau,
      mode =
        m.act !== 'ground' || hold ? 'free' : m.skid > 0.3 ? 'slide' : m.pace > 0.05 && m.speed > 0.7 ? 'run' : 'stand';
    const lift = (span) => {
      f.on = false;
      f.u = 0;
      f.span = span;
      f.lx = f.x;
      f.lz = f.z;
      f.ly = f.y;
      f.lp = f.p;
      f.k0 = phase;
      f.lt = f.t;
    };
    if (mode === 'free' || mode === 'slide') {
      f.mode = mode;
      f.on = false;
      const w = mode === 'free' ? 1 : 1 - exp(-dt / 0.03);
      f.x += (d * (P[k.x] + off[AT[k.x]]) - f.x) * w;
      f.z += (P[k.z] + off[AT[k.z]] - f.z) * w;
      f.y += (P[k.y] + off[AT[k.y]] - f.y) * w;
      f.p += (P[k.p] + off[AT[k.p]] - f.p) * w;
      f.t += (d * (P[k.t] + off[AT[k.t]]) - f.t) * w;
      f.r += (d * (P[k.r] + off[AT[k.r]]) - f.r) * w;
      f.u = 1;
      f.free = true;
      return;
    }
    if (f.mode === 'free' || f.mode === 'slide') {
      f.on = true;
      f.land = true;
      f.k0 = 0;
      f.wait = 0;
    }
    f.r *= exp(-dt / 0.03);
    const fresh = f.mode !== mode;
    f.mode = mode;
    if (mode === 'run') {
      // How long a boot stands follows from his speed: it can not be somewhere else than where he left it.
      const v = m.speed,
        reach = 0.6 + 0.22 * m.pace,
        stance = clamp((2 * reach * m.omega) / max(v, 0.1), 1.0, PI * 1.05),
        along = m.along / v,
        across = m.across / v;
      if (phase < stance) {
        if (!f.on && (f.was ?? 0) >= stance) {
          f.on = true;
        } else if (fresh && f.on) f.on = true;
        if (f.on) {
          const s = phase / stance,
            p = -0.36 * m.pace * (1 - ease(s / 0.3)) + 0.42 * m.pace * ease((s - 0.52) / 0.48);
          f.p += (p - f.p) * (1 - exp(-dt / 0.014));
          f.y *= exp(-dt / 0.012);
          // Left too far behind: let it go early.
          if (hypot(f.x, f.z) > 1.25) lift();
        }
      } else if (f.on || fresh) lift();
      if (!f.on) {
        const end = phase < f.k0 ? tau : phase,
          u = clamp((end - f.k0) / max(tau - f.k0, 0.2)),
          T_ = (tau - f.k0) / m.omega,
          back = v * T_,
          tx = d * foot[0] * 0.9 + across * reach,
          tz = foot[2] + along * ((v / m.omega) * stance * 0.5),
          h00 = (1 + 2 * u) * (1 - u) ** 2,
          h10 = u * (1 - u) ** 2,
          h01 = u * u * (3 - 2 * u),
          h11 = u * u * (u - 1),
          n0 = -0.5 * back,
          n1 = -0.75 * back;
        f.u = u;
        f.x = h00 * f.lx + h01 * tx + across * (h10 * n0 + h11 * n1);
        f.z = h00 * f.lz + h01 * tz + along * (h10 * n0 + h11 * n1);
        // Low enough to pass under the bowl.
        const high = 0.16 + 0.12 * m.pace;
        f.y = f.ly * (1 - u) ** 2 + high * sin(PI * u ** 0.75) ** 0.9;
        f.p =
          m.pace *
          (mix(f.lp / max(m.pace, 0.2), 1.0, ease(u / 0.2)) * (1 - ease((u - 0.18) / 0.34)) -
            0.36 * ease((u - 0.55) / 0.35));
        f.t += (d * 0.05 - f.t) * (1 - exp(-dt / 0.04));
        if (u >= 1) {
          f.on = true;
          f.y = 0;
        }
      }
      f.was = phase;
      return;
    }
    // Standing: a boot stays where it is until it is wanted somewhere else. Then it is picked up, one at a time.
    const tx = d * P[k.x],
      tz = P[k.z],
      tt = d * P[k.t],
      miss = hypot(tx - f.x, tz - f.z) + 0.3 * abs(wrap(tt - f.t)),
      rush = m.tPunch < 0.2 || m.tClap < 0.2;
    if (f.on) {
      f.wait += dt;
      f.y *= exp(-dt / 0.012);
      f.p += (P[k.p] - f.p) * (1 - exp(-dt / 0.03));
      const other = feet[1 - i];
      if (miss > (f.wait > 0.3 ? 0.06 : 0.17) && (rush || other.on) && (m.tLand > 0.3 || miss > 0.3))
        lift(rush ? 0.075 : m.tLand < 0.5 || m.pace > 0 ? 0.12 : 0.19);
    }
    if (!f.on) {
      if (fresh) {
        lift(max(0.09, 0.16 * (1 - f.u)));
      }
      f.u = min(1, f.u + dt / f.span);
      const e = ease(f.u);
      f.x = mix(f.lx, tx, e);
      f.z = mix(f.lz, tz, e);
      f.t = mix(f.lt, tt, e);
      const far = hypot(tx - f.lx, tz - f.lz);
      f.y = f.ly * (1 - e) + min(0.3, 0.08 + 0.3 * far) * sin(PI * f.u);
      f.p = mix(f.lp, P[k.p], e) + 0.35 * sin(PI * f.u) * min(1, far * 2);
      if (f.u >= 1) {
        f.on = true;
        f.wait = 0;
      }
    }
  }

  // ---------------------------------------------------------------- the springs
  function settle(seam, jumped, dt) {
    if (seam)
      for (let i = 0; i < N; i++) {
        let d = was[i] - P[NAMES[i]];
        if (TURNS.has(i)) d = wrap(d);
        off[i] = d;
        vel[i] = clamp((was[i] - before[i]) / max(dt, 1e-3), -14, 14) * 0.6;
      }
    if (jumped) {
      off.fill(0);
      vel.fill(0);
    }
    const n = max(1, min(40, floor(dt / STEP + 0.99))),
      s = dt / n;
    if (dt > 0)
      for (let j = 0; j < n; j++) {
        for (let i = 0; i < N; i++) {
          vel[i] += (-W[i] * W[i] * off[i] - 2 * Z[i] * W[i] * vel[i]) * s;
          off[i] += vel[i] * s;
        }
        L.up.step(s);
        L.hover.step(s);
        L.sx.step(s);
        L.sz.step(s);
        L.spin.step(s);
        L.tx.step(s);
        L.tz.step(s);
        for (const h of L.hands) for (const o of h) o.step(s);
        L.stream.step(s, P.stream * (calm ? 0.5 : 1));
        L.flare.step(s, P.flare);
        L.gx.step(s, P.gx);
        L.gy.step(s, P.gy);
        for (const f of fly) {
          f.ox.step(s);
          f.oy.step(s);
          f.oz.step(s);
        }
      }
    for (let i = 0; i < N; i++) {
      before[i] = was[i];
      was[i] = P[NAMES[i]] + off[i];
      P[NAMES[i]] = was[i];
    }
  }

  function tick(me, dt, showcase = false) {
    dt = min(dt, 0.1);
    faceDt += dt;
    const { seam, jumped } = follow(me, dt, showcase);
    compose(me, dt, showcase);
    // The boots want the pose as it was meant, not as it is bridged.
    if (mem.act === 'ground' && !hold) both((i) => walk(i, feet[i], dt));
    settle(seam || holdK > 0, jumped, dt);
    if (mem.act !== 'ground' || hold) both((i) => walkFree(i));
    holdK = 0;
    for (const i of [0, 1]) {
      const m = me.fists?.[i],
        want = P[M[i].big] + (hold ? 0 : (m?.away ? 0.75 : 0.42) * (+m?.power || 0));
      L.big[i].step(min(dt, 0.02), want);
      if (jumped) L.big[i].x = want;
      if (dt > 0.02) L.big[i].step(min(dt - 0.02, 0.02), want);
    }
    place(me, dt, jumped);
    mem.first = false;
  }
  function walkFree(i) {
    const f = feet[i],
      d = SIDE[i],
      k = B[i];
    f.x = d * P[k.x];
    f.y = P[k.y];
    f.z = P[k.z];
    f.p = P[k.p];
    f.t = d * P[k.t];
    f.r = d * P[k.r];
    f.on = false;
    f.mode = 'free';
  }

  // ================================================================ putting the parts there
  const v = new T.Vector3(),
    v2 = new T.Vector3(),
    q = new T.Quaternion(),
    qt = new T.Quaternion(),
    qb = new T.Quaternion(),
    e = new T.Euler(),
    X = new T.Vector3(1, 0, 0),
    Y = new T.Vector3(0, 1, 0),
    Zed = new T.Vector3(0, 0, 1),
    q2 = new T.Quaternion(),
    pv = new T.Vector3();
  const out = {
    body: [new T.Vector3(), new T.Quaternion()],
    head: [new T.Vector3(), new T.Quaternion()],
    boots: [0, 1].map(() => [new T.Vector3(), new T.Quaternion()]),
    hands: [0, 1].map(() => [new T.Vector3(), new T.Quaternion()]),
  };
  const tip = (p, rot) => {
    p.sub(pv).applyQuaternion(qt).add(pv);
    rot?.premultiply(qt);
  };
  // Knuckles along `dir`, the back of the hand up or forward, whichever is natural there.
  function wristTo(rot, dir, d, roll, flex, splay) {
    const l = dir.length() || 1,
      th = asin(clamp(dir.x / l, -1, 1)) + d * splay,
      p = atan2(dir.z, -dir.y);
    rot
      .setFromAxisAngle(X, -p)
      .multiply(q2.setFromAxisAngle(Zed, th))
      .multiply(q2.setFromAxisAngle(Y, d * roll))
      .multiply(q2.setFromAxisAngle(X, -flex));
  }

  function place(me, dt, jumped) {
    const stretch = P.sq + soft(L.up.x, -0.2, 0.55),
      sx = P.hdx + soft(L.sx.x, -0.5, 0.5),
      sz = P.hdz + soft(L.sz.x, -0.55, 0.6),
      yaw = P.twist,
      bend = 0.42;
    S.stretch = stretch;
    S.sway = sz;
    pv.set(0, P.pivot, 0);
    qt.setFromEuler(e.set(P.rx, P.ry, P.rz, 'YXZ'));
    const [bp, br] = out.body,
      [hp, hr] = out.head;
    bp.set(P.px, REST.bowl + P.py + soft(L.hover.x, -0.14, 0.12), P.pz);
    br.setFromEuler(e.set(P.lean + 0.5 * soft(L.tz.x, -0.4, 0.4), yaw, P.roll - 0.5 * soft(L.tx.x, -0.4, 0.4), 'YXZ'));
    // The coil bends: the head hangs over to one side, and tips that way.
    qb.setFromEuler(e.set(P.lean * 0.85, yaw, P.roll * 0.85, 'YXZ'));
    hp.set(sx, max(GAP + soft(stretch, -0.27, 1.2), 1.18) - 0.22 * (sx * sx + sz * sz), sz)
      .applyQuaternion(qb)
      .add(bp);
    hr.setFromEuler(
      e.set(
        P.lean * 0.45 + P.hx + bend * (sz - 0.6 * P.hdz),
        yaw * 0.55 + P.hy + soft(L.spin.x, -0.4, 0.4),
        P.roll * 0.4 + P.hz - bend * sx,
        'YXZ',
      ),
    );
    tip(bp, br);
    tip(hp, hr);
    up.set(0, 1, 0).applyQuaternion(qt);
    for (const i of [0, 1]) {
      const f = feet[i],
        [p, r] = out.boots[i],
        ground_ = mem.act === 'ground' && !me.air;
      p.set(
        f.x,
        ground_ ? max(f.y, 0) + sole(f.p) : f.y,
        f.z + (ground_ && f.p > 0 && f.mode !== 'free' ? TOE * (1 - cos(f.p)) : 0),
      );
      r.setFromEuler(e.set(f.p, f.t, f.r, 'YXZ'));
      // In the air the boots belong to the tipped body.
      if (P.rx || P.rz || P.ry) {
        if (P.pivot > 0.01) tip(p, r);
        else if (P.ry) r.premultiply(q2.setFromAxisAngle(Y, P.ry));
      }
    }
    float(dt);
    for (const i of [0, 1]) mitt(i, me, dt, jumped);
    apart(me, dt, jumped);
  }

  // ---- the cushion. Under the bowl two portals push: the closer it comes to a rim, the harder, and it never gets there.
  const up = new T.Vector3(),
    rim = new T.Vector3(),
    cushions = [0, 0];
  function float(dt) {
    const [bp, br] = out.body,
      [hp] = out.head;
    let floor_ = -9,
      sum = 0;
    for (const i of [0, 1]) {
      const [p, r] = out.boots[i],
        share = 1 - ease((feet[i].y - 0.02) / 0.3);
      let top = 0,
        w = 0;
      for (let k = 0; k < 8; k++) {
        rim
          .set(0.27 * sin((k * PI) / 4), TOP, 0.27 * cos((k * PI) / 4) - 0.07)
          .applyQuaternion(r)
          .add(p)
          .sub(bp);
        // How high the bowl's underside is above that place, by how far out it lies.
        const h = rim.dot(up),
          far = sqrt(max(0, rim.lengthSq() - h * h)),
          y = h + AIR + DEEP * (1 - 0.8 * fat01()) * (1 - ease((far - 0.52) / 0.3)),
          u = exp(y * 30);
        top += u * y;
        w += u;
      }
      // Wide apart they still hold him up between them.
      rim.copy(p).sub(bp);
      const flat_ =
          rim.dot(up) - (feet[i].mode === 'free' ? 0 : sole(feet[i].p)) + TOP + AIR + DEEP * (1 - 0.8 * fat01()),
        v_ = exp((flat_ - top / w) * 26);
      top = (top / w + flat_ * v_) / (1 + v_);
      top = top - 9 * (1 - share) * (1 - share);
      cushions[i] = top;
      const u = exp(min(top, 2) * 26);
      floor_ = sum ? (floor_ * sum + top * u) / (sum + u) : top;
      sum += u;
    }
    const d = -floor_,
      lost = d < SOFT ? SOFT * exp((d - SOFT) / SOFT) - d : 0;
    for (const i of [0, 1]) {
      const q = -cushions[i] + lost,
        c = clamp(0.25 * exp(-max(q - SOFT, 0) / 0.2) + 0.75 * (1 - ease(q / SOFT)));
      cushions[i] = c;
    }
    S.cushion = max(cushions[0], cushions[1]);
    if (lost > 0) {
      bp.addScaledVector(up, lost);
      // What the bowl can not sink, the spring takes: it shuts a bit more.
      const long = rim.subVectors(hp, bp).length(),
        give = min(0.6 * lost, max(0, long + lost - 1.2) * 0.8);
      hp.addScaledVector(up, lost - give);
    }
  }
  const fat01 = () => clamp(P.fat, -0.06, 0.12);

  // ---- last of all, parts that would run into each other make room: boots for the bowl and each other, hands for everything.
  const own = (from) => ({ bowl: new Solid(ROUND.bowl, from), lid: new Solid(ROUND.lid, from) }),
    bs = own(out.body),
    coil = new Tube(out.body, out.head),
    flame = new Flame(out.head),
    head_ = [new Solid(ROUND.skull, out.head), new Solid(ROUND.ears, out.head), new Solid(ROUND.neck, out.head)],
    shoe = [0, 1].map((i) => {
      const m = (s) => [s[0] * SIDE[i], ...s.slice(1)];
      return [
        new Solid(m(ROUND.shoe), out.boots[i]),
        new Solid(m(ROUND.sole), out.boots[i]),
        new Solid(m(ROUND.cuff), out.boots[i]),
      ];
    }),
    trunk = [bs.bowl, bs.lid, coil, ...head_],
    reach = [0, 1].map((i) => [...trunk, flame, ...shoe[0], ...shoe[1]]),
    balls = [0, 1].map(() => new Float64Array((9 + 24) * 4)),
    kick_ = new Float64Array(BOOT.length),
    other = new Float64Array(36),
    mate = { off: 0, gap: null };
  const push = [0, 0].map(() => new T.Vector3()),
    loose = [0, 0],
    wq = new T.Quaternion(),
    wp = new T.Vector3(),
    hv = new T.Vector3();
  function apart(me, dt, jumped) {
    coil.set();
    const near = jumped ? 1 : 1 - exp(-dt / 0.035);
    // Boots that carry him stay where they are; one in the air makes way.
    for (const i of [0, 1]) {
      const [p, r] = out.boots[i],
        f = feet[i],
        w = f.mode === 'free' ? 1 : f.on ? 0 : ease(f.y / 0.1);
      loose[i] += (w - loose[i]) * near;
    }
    for (const i of [0, 1]) {
      if (loose[i] < 0.01) continue;
      const [p, r] = out.boots[i];
      for (let k = 0; k < BOOT.length; k += 4) {
        sp.set(BOOT[k] * SIDE[i], BOOT[k + 1], BOOT[k + 2]).applyQuaternion(r);
        kick_[k] = sp.x;
        kick_[k + 1] = sp.y;
        kick_[k + 2] = sp.z;
        kick_[k + 3] = BOOT[k + 3];
      }
      const y = p.y;
      shove(p, kick_, BOOT.length, trunk, loose[i]);
      shove(p, kick_, BOOT.length, shoe[1 - i], loose[i] / (1 + 0.6 * loose[1 - i]));
      if (mem.act === 'ground' && !hold) p.y = max(p.y, min(y, 0));
    }
    for (const i of [0, 1]) {
      const m = me.fists?.[i],
        ph = m?.away && !hold ? m.phase : '',
        [p, r] = out.hands[i],
        S_ = balls[i],
        big = max(0.6, L.big[i].x),
        d = SIDE[i],
        shut = clamp(fly[i].shut ?? 0);
      // The glove, as closed as it is, then the cuff on its wrist.
      const a = shut < 0.4 ? BALLS[0] : BALLS[1],
        b = shut < 0.4 ? BALLS[1] : BALLS[2],
        t = shut < 0.4 ? shut / 0.4 : (shut - 0.4) / 0.6;
      let n = 0;
      const ball = (x, y, z, q) => {
        sp.set(x * d * big, y * big, z * big).applyQuaternion(r);
        S_[n++] = sp.x;
        S_[n++] = sp.y;
        S_[n++] = sp.z;
        S_[n++] = q * big;
      };
      for (let k = 0; k < 36; k += 4)
        ball(
          mix(a[k], b[k], t),
          mix(a[k + 1], b[k + 1], t),
          mix(a[k + 2], b[k + 2], t),
          mix(a[k + 3], b[k + 3], t) + 0.012,
        );
      wq.setFromAxisAngle(Zed, 0.4 * (1 - shut));
      for (const [q, y] of RIMS)
        for (let k = 0; k < 8; k++) {
          wp.set(q * cos((k * PI) / 4), y, q * sin((k * PI) / 4)).applyQuaternion(wq);
          ball(wp.x - 0.12 * (1 - shut), wp.y + mix(0.27, 0.23, shut), wp.z, 0.02);
        }
      hv.copy(p);
      // Hands that hold on to the world stay there; under his soles they carry him.
      if (ph === 'under') p.y = min(p.y, min(out.boots[0][0].y, out.boots[1][0].y) - 0.36 * big);
      else shove(p, S_, n, reach[i], ph === 'latch' || ph === 'ledge' ? 1 - ease((m.age - 0.03) / 0.06) : 1);
      push[i].copy(p).sub(hv);
      p.copy(hv);
    }
    // Two hands meet halfway. Meant to touch, they may press into each other, as far as leather gives.
    const join = clamp(P.join + (me.fists?.[0]?.phase === 'clap' && !hold ? 1 : 0));
    S.join = join;
    for (const i of [0, 1]) out.hands[i][0].add(push[i]);
    {
      const [p, q] = [out.hands[0][0], out.hands[1][0]],
        A = balls[0],
        C = balls[1];
      for (let it = 0; it < 4; it++) {
        let s2 = 0,
          s3 = 0;
        sm.set(0, 0, 0);
        for (let a = 0; a < 132; a += 4)
          for (let b = 0; b < 132; b += 4) {
            sn.set(p.x + A[a] - q.x - C[b], p.y + A[a + 1] - q.y - C[b + 1], p.z + A[a + 2] - q.z - C[b + 2]);
            const l = max(sn.length(), 1e-4),
              g = l - A[a + 3] - C[b + 3] + 0.1 * join;
            if (g >= 0.05) continue;
            const s = g > -0.05 ? (0.05 - g) ** 2 / 0.2 : -g;
            s2 += s * s;
            s3 += s * s * s;
            sm.addScaledVector(sn, (s * s) / l);
          }
        if (s2 < 1e-12 || sm.length() < 1e-9) break;
        sm.normalize().multiplyScalar((0.5 * s3) / s2);
        p.add(sm);
        q.sub(sm);
      }
    }
  }

  function mitt(i, me, dt, jumped) {
    const d = SIDE[i],
      k = M[i],
      o = L.hands[i],
      f = fly[i],
      m = me.fists?.[i],
      away = !!m?.away && !hold,
      [p, r] = out.hands[i],
      shut = P[k.shut];
    if (away) {
      // World metres to his own frame.
      const s = 1 / SCALE,
        x = (m.x - mem.x) * s,
        z = (m.z - mem.z) * s,
        c = cos(mem.yaw),
        n = sin(mem.yaw);
      p.set(x * c - z * n, (m.y - mem.y) * s, x * n + z * c);
      // The cuff trails back to him.
      v.copy(p).sub(v2.set(d * 0.3, mem.act === 'swing' || mem.act === 'ledge' ? 1.5 : 1.7, 0));
      if (mem.punch && p.z > 0.6 && mem.act !== 'swing') v.x *= 0.5;
      if (v.lengthSq() < 0.01) v.set(0, -0.3, 1);
      const ph = m.phase,
        tw = quiet * sin(m.age * 19 + i * 2);
      f.bar = 0;
      f.grab = 1;
      if (ph === 'ledge') {
        v.set(0, 0.1, 1);
        wristTo(r, v, d, 0, 0, 0);
        f.grab = 0.6;
      } else if (ph === 'clap') {
        v.set(0, 0.25, 1);
        wristTo(r, v, d, PI / 2, 0.15, 0);
        f.grab = 0.05;
      } else if (ph === 'under') {
        v.set(d * 0.15, 0, 1);
        wristTo(r, v, d, PI, -0.3, 0);
        f.grab = 0.05;
      } else if (ph === 'hold') {
        v.set(d * 0.2, 1, 0.1);
        wristTo(r, v, d, 0, 1.3, 0);
        f.grab = 0.15;
      } else if (ph === 'latch') {
        wristTo(r, v, d, 0, 0, 0);
        f.bar = 1;
      }
      // On the way home the cuff leads and the knuckles tumble after it.
      else if (ph === 'back') {
        wristTo(r, v, d, 0.3 + 0.5 * tw, 0.2 * tw, 0.2 * tw);
        f.grab = 0.85;
      } else wristTo(r, v, d, 0.25, 0, 0);
    } else {
      const own = 1 - P.mp,
        t = P.twist * 0.55,
        c = cos(t),
        n = sin(t),
        hx = d * P[k.x],
        hz = P[k.z];
      // At home they float beside the bowl: they ride its bob late and turn with it halfway.
      p.set(hx * c + hz * n + P.px * 0.5, P[k.y] + P.py * 0.55, hz * c - hx * n + P.pz * 0.7);
      const up = ease((p.y - 1.4) / 0.9),
        side = mix(0, 0.5, clamp(shut));
      v.set((p.x - d * 0.25) * side, p.y - 2.2, p.z + 0.6 * up);
      if (P.aw0 + P.aw1 > 0 || P[k.aw] !== 0) {
        const w = clamp(P[k.aw]),
          a = P[k.ap],
          l = v.length();
        if (w > 0) {
          v2.set(-d * sin(P[k.at]) * sin(max(a, 0.6)), -cos(a), sin(a) * cos(P[k.at])).multiplyScalar(l);
          v.lerp(v2, w);
        }
      }
      wristTo(
        r,
        v,
        d,
        P[k.roll],
        P[k.flex] - soft(o[2].x, -0.5, 0.5) * 0.6,
        P[k.splay] + 0.4 * soft(o[1].x, -0.5, 0.5),
      );
      if (P.mp > 0) {
        v.copy(p);
        q.copy(r);
        tip(v, q);
        p.lerp(v, P.mp);
        r.slerp(q, P.mp);
      }
      p.x += soft(o[0].x, -0.6, 0.6) * own;
      p.y += soft(o[1].x, -0.6, 0.6);
      p.z += soft(o[2].x, -0.6, 0.6);
      if (!me.air && mem.act === 'ground') p.y = max(p.y, 0.45);
    }
    // A new errand starts from where the hand really is, at the speed it had.
    const home = !away;
    if (jumped) {
      f.ox.x = f.oy.x = f.oz.x = f.ox.v = f.oy.v = f.oz.v = 0;
      f.k = 0;
    } else if (home !== f.home) {
      const w = home ? 23 : 75,
        z = home ? 0.5 : 1,
        cap = home ? 16 : 0;
      for (const [s, a, b, u] of [
        [f.ox, f.x, p.x, f.vx],
        [f.oy, f.y, p.y, f.vy],
        [f.oz, f.z, p.z, f.vz],
      ]) {
        s.x = a - b;
        s.v = clamp(u * 0.3, -cap, cap);
        s.w = w;
        s.z = z;
      }
      f.oq.copy(f.q);
      f.k = 1;
      if (home) {
        // Caught: he takes the knock.
        const z_ = clamp(f.vz, -40, 40),
          y_ = clamp(f.vy, -30, 30);
        if (mem.act === 'ground' || mem.act === 'air') {
          kick(0.06 * y_ * quiet, 0.085 * z_ * quiet, 0.03 * f.vx * quiet);
          L.tz.v += 0.06 * z_ * quiet;
        }
      }
    }
    f.home = home;
    p.x += f.ox.x;
    p.y += f.oy.x;
    p.z += f.oz.x;
    if (f.k > 0) {
      r.slerp(f.oq, ease(f.k));
      f.k = max(0, f.k - dt / (home ? 0.16 : 0.05));
    }
    if (dt > 0) {
      f.vx = (p.x - f.x) / dt;
      f.vy = (p.y - f.y) / dt;
      f.vz = (p.z - f.z) / dt;
    }
    f.x = p.x;
    f.y = p.y;
    f.z = p.z;
    f.q.copy(r);
    const goal = away ? (f.grab ?? 1) : shut,
      quick = jumped ? 1 : 1 - exp(-dt / (away ? 0.02 : 0.035));
    f.shut = (f.shut ?? goal) + (goal - (f.shut ?? goal)) * quick;
    if (!away) f.bar = 0;
  }

  // ---------------------------------------------------------------- his face
  const goal = {};
  let faceDt = 0;
  const tell = (o, ...a) => {
    if (typeof o === 'function') o(...a);
    else if (o?.value?.set) o.value.set(...a);
    else if (o && 'value' in o) o.value = a[0];
  };
  function face() {
    const F = rig.face;
    if (!F) return;
    // Every mood he is in, by weight, on top of the one he always has.
    if (F.moods) {
      let left = 1;
      const base = F.moods.cocky;
      for (const k in base) goal[k] = 0;
      for (const n of MOODS) {
        const w = clamp(P[n]) * (left > 0 ? 1 : 0),
          u = min(w, left),
          m = F.moods[TELL[n]];
        if (u > 0 && m) {
          left -= u;
          for (const k in base) goal[k] += u * m[k];
        }
      }
      for (const k in base) goal[k] += left * base[k];
      goal.upL -= 0.9 * P.lid;
      goal.upR -= 0.9 * P.lid;
      F.express(goal, mem.first || hold ? 1 : 1 - exp(-faceDt / 0.045));
    } else F.express?.(TELL[MOODS.reduce((a, b) => (P[b] > P[a] ? b : a))], 0.3);
    const t = mem.clock,
      b = (x) => (x > 0 && x < 0.15 ? sin((PI * x) / 0.15) : 0),
      wide = 1 - max(P.shock, 0);
    S.blink = max(b(mem.tBlink), mem.twice ? b(mem.tBlink - 0.22) : 0) * wide * (hold ? 0 : 1);
    // Eyes jump, they do not glide; now and then they check a corner.
    const n = floor(t / 1.7),
      dart =
        mem.pace < 0.1 && !hold && mem.act === 'ground' && !fidgetNow
          ? (sin(n * 12.9) > 0.35 ? 0.32 * sin(n * 78.2) : 0) * quiet
          : 0;
    tell(F.gaze, GAZE * clamp(L.gx.x + dart, -1, 1), GAZE * clamp(L.gy.x, -1, 1));
    if (F.blinks) F.blinks(faceDt, !hold && wide > 0.5);
    else tell(F.lid, 1.2 - 1.95 * S.blink - 0.9 * P.lid, -1.2 + 0.72 * S.blink);
    faceDt = 0;
  }

  const S = { cushion: 0, cushions, join: 0, stretch: 0, sway: 0, blink: 0, stream: 0, flare: 0, feet, mem, P, L };
  const set = (node, [p, r]) => {
    node.position.copy(p);
    node.quaternion.copy(r);
  };
  function pose(me) {
    if (me) {
      root.position.set(me.x ?? 0, me.y ?? 0, me.z ?? 0);
      root.rotation.set(0, me.turn ?? 0, 0);
    }
    set(body, out.body);
    set(head, out.head);
    const fat = clamp(P.fat, -0.1, 0.12);
    head.scale.set(1 + 0.5 * fat, 1 - 0.8 * fat, 1 + 0.5 * fat);
    body.scale.set(1 + 0.6 * fat, 1 - 0.6 * fat, 1 + 0.6 * fat);
    for (const i of [0, 1]) {
      set(boots[i], out.boots[i]);
      set(mitts[i], out.hands[i]);
      mitts[i].scale.setScalar(max(0.6, L.big[i].x));
      rig.hands?.[i]?.close?.(clamp(fly[i].shut ?? 0), fly[i].bar ?? 0);
    }
    S.stream = clamp(L.stream.x, 0, 1.15);
    S.flare = clamp(L.flare.x);
    const h = rig.horn;
    if (h) {
      h.stream = S.stream;
      h.flare = S.flare;
      h.charge = mem.charge;
    }
    face();
    rig.wind?.();
  }

  const REST_ME = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, turn: 0, run: 0, step: 0, act: 'idle' };
  tick(REST_ME, 0, true);
  mem.first = true;
  fidgetAt = 2.5;
  return {
    get cushion() {
      return S.cushion;
    },
    cushions,
    tick(me, dt) {
      if (fidgetNow) {
        fidgetNow = null;
      }
      tick(me, dt, false);
    },
    pose,
    S,
    kick,
    idle(dt) {
      REST_ME.x = root.position.x;
      REST_ME.y = root.position.y;
      REST_ME.z = root.position.z;
      REST_ME.turn = root.rotation.y;
      tick(REST_ME, dt, true);
      pose(REST_ME);
    },
    fidget(name) {
      if (FIDGETS[name]) {
        fidgetNow = name;
        tFidget = tWas = 0;
      }
    },
    FIDGETS: NAMES_F,
    still(name) {
      if (name !== hold) {
        hold = name in HOLD ? name : null;
        holdK = 1;
        fidgetNow = null;
        fidgetAt = mem.clock + 2.5;
      }
    },
    STILLS: Object.keys(HOLD),
  };
}

// ================================================================ the four pictures
HOLD.sheet = ({ P, boot, hand, both, foot, rh, mood }) => {
  P.lean = P.roll = P.twist = P.hx = P.hy = P.hz = P.hdx = P.hdz = P.px = 0;
  both(hand, 1, rh[0], rh[1], rh[2], 0);
  both(boot, 1, foot[0], 0, foot[2], 0, 0.1);
  mood('grin', 1);
};
// From behind at a run: his left boot has just pushed off and shows its sole, fists out wide and half back.
HOLD.sceneA = ({ P, boot, hand, mood }) => {
  P.lean = 0.24;
  P.hdz = 0.1;
  P.hx = -0.12;
  P.twist = 0.16;
  P.roll = -0.06;
  P.hy = -0.2;
  P.hz = -0.06;
  P.py = 0.04;
  P.sq = 0.02;
  boot(0, 1, 0.5, 0, 0.16, 0, 0.1);
  boot(1, 1, 0.42, 0.5, -0.78, 1.2, 0);
  hand(0, 1, 1.4, 1.32, 0.15, 1, 0.3, 0.1);
  hand(1, 1, 1.42, 1.5, 0.1, 1, 0.2, -0.1);
  P.stream = 0.9;
  P.flare = 0.6;
  mood('fierce', 1);
};
// The flying kick with the giant fist: one long diagonal from the back boot to the knuckles.
HOLD.sceneB = ({ P, boot, hand, point, mood }) => {
  P.lean = 0.42;
  P.hdz = 0.1;
  P.sq = 0.42;
  P.hx = -0.36;
  P.twist = -0.3;
  P.hy = 0.0;
  P.hz = 0.08;
  P.py = 0.65;
  P.pz = -0.15;
  boot(0, 1, 0.5, 0.36, 1.35, -0.95, 0);
  boot(1, 1, 0.0, 1.2, -1.15, 1.45, 0);
  hand(1, 1, 0.9, 2.6, 2.4, 1, 0.2);
  point(1, 1, 1.6, 0.05);
  hand(0, 1, 1.1, 2.55, -1.0, 1, 0.2);
  point(0, 1, -0.8, 0);
  P.mg1 = 1.85;
  P.stream = 0.12;
  P.flare = 0.8;
  mood('grin', 1);
};
// Ready: planted, fists low, chin out at the fortress.
HOLD.sceneD = ({ P, boot, hand, mood }) => {
  P.lean = 0.05;
  P.hdz = 0.08;
  P.hx = -0.1;
  P.twist = 0.1;
  P.hy = -0.06;
  P.sq = 0.02;
  hand(0, 1, 1.12, 1.05, 0.72, 0.92, 0.15);
  hand(1, 1, 1.15, 1.24, -0.5, 0.92, 0.15);
  boot(0, 1, 0.55, 0, 0.36, 0, 0.12);
  boot(1, 1, 0.55, 0, -0.3, 0, 0.25);
  mood('grin', 1);
  P.flare = 0.4;
};
