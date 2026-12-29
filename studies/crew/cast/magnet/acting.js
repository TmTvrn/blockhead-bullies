// How the magnet moves. `aim()` turns a state into wishes (hub, soles, swing of the face block), `apply()` reaches for them with two
// joints per arm and carries his loot along, `tick()` lets the loose things swing. pose() alone is a pure function of state and time.
// Two things carry the acting: the face block swings under the hub like a clapper, and the poles are feet AND hands.
import * as T from 'three';
import { makeSeam } from '../gravitydrop/seam.js';
import { ease, clamp01 } from '../../../../game/src/core/math.js';
import { HUB, UPPER, LOWER, SHOULDER, ANKLE, BALL, BLOCK, SIT, SHOE, LOOSE, RAD, WIDE, THINGS } from './model.js';
const { PI, sin, cos, abs, min, max, exp, hypot, atan2, acos, floor, sqrt } = Math,
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  Q = () => new T.Quaternion(),
  M4 = () => new T.Matrix4(),
  mix = (a, b, k) => a + (b - a) * k;
import { weld } from '../../kit/weld.js';
import { clickKey } from '../../../bullies-v2/kit/hardware.js';
const L1 = hypot(...UPPER),
  L2 = hypot(...LOWER),
  A1 = atan2(UPPER[1], UPPER[0]),
  A2 = atan2(LOWER[1], LOWER[0]),
  FAR = L1 + L2 - 0.03,
  SPEED = 4.3,
  STAND = 0.6,
  G = 26,
  sides = [-1, 1],
  NAMES = ['R', 'L'];
const up = (t, a, d) => ease((t - a) / d),
  beat = (t, a, b, c, d) => ease((t - a) / (b - a)) * (1 - ease((t - c) / (d - c))),
  ring = (t, w, k) => (t < 0 ? 0 : exp(-t * k) * sin(t * w)),
  back = (u) => {
    u = clamp01(u);
    return 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2;
  };
// Seconds of the steps below.
const D = {
    notice: 0.8,
    pull: 3.0,
    count: 2.6,
    shoot: 2.1,
    after: 3.5,
    wrong: 6.0,
    disarmed: 6.6,
    surrender: 4,
    helps: 4.8,
    die: 3.3,
    fidget: 9,
    laugh: 2.2,
    gasp: 0.8,
    panic: 2.45,
    ouch: 0.5,
    stun: 2.4,
  },
  CALM = 9;
export const SOLES = ['footL', 'footR'];
export const CARD = {
  name: 'Grabber',
  line: 'A horseshoe magnet with sticky feet: everything steel is his, and if it is not, it soon will be.',
  weapon:
    'Pulls all the steel in the room onto himself, counts it lovingly, then throws his poles over and shoots it all back.',
  tool: 'Punch the brass pin out of his hub while he squats and hums: one pole drops off, and a magnet with one pole holds nothing.',
  helps: 'Combs lost screws and bolts out of the grass and drops them in a crate, so that nobody steps on them.',
  needs: ['steel'],
  size: [1.75, 2.9, 8.2],
};
export const REEL = {
  'Give me!': [
    ['notice', D.notice],
    ['wind', D.pull],
    ['wind', D.count, { mode: 'count' }],
    ['strike', D.shoot],
    ['recover', D.after],
  ],
  'Wrong pole!': [['act', D.wrong, { extra: { act: 'wrong' } }]],
  Walk: [['idle', 3.2, { move: 1 }]],
  Fidget: [['act', CALM, { calm: true, extra: { act: 'fidget' } }]],
  Laugh: [['laugh', D.laugh]],
  Gasp: [['gasp', D.gasp]],
  Panic: [['panic', D.panic]],
  Punched: [['ouch', D.ouch, { hit: 1 }]],
  Dizzy: [['stun', D.stun, { hit: 1 }]],
  Disarmed: [['act', D.disarmed, { hit: 1, extra: { act: 'disarmed' } }]],
  Surrender: [['act', D.surrender, { extra: { act: 'surrender' } }]],
  Helps: [
    ['act', D.helps, { extra: { act: 'helps' } }],
    ['act', D.helps, { extra: { act: 'helps' } }],
  ],
  'Knocked out': [['die', D.die]],
};
// ---- his loot: where each piece lies [x, z, turn], when it lets go of the floor, where it lands on him [joint, place, way out, spin].
const sl = RAD,
  el = [RAD * cos(PI / 6), 2.3 + RAD * 0.5],
  LOOT = [
    { at: [4.6, 2.6, 0.4], go: 1.25, on: ['lowerL', [sl + 0.42 - el[0], 1.95 - el[1], 0.66], [0, 0, 1], 0.4] },
    { at: [-5.0, 1.4, 1.2], go: 1.45, on: ['lowerR', [-(sl + 0.4 - el[0]), 2.15 - el[1], 0.66], [0, 0, 1], 0.2] },
    { at: [2.0, 4.6, 0.7], go: 0.95, on: ['footL', [0.1, 0.3, 0.84], [0, 0, 1], 0.25] },
    { at: [-2.6, 4.2, 0], go: 1.05, on: ['footR', [-0.35, 0.5, 0.82], [0, 0, 1], 0] },
    { at: [3.0, 4.4, 0.9], go: 2.05, on: ['block', [0.35, 1.3, 0.35], [0, 1, 0], 0.5] },
    { at: [-4.2, -2.6, 0.5], go: 1.85, on: ['upperR', [-1.42, -0.14, 0.0], [-0.72, 0.69, 0], 0] },
    { at: [5.9, 0.2, 0.2], go: 1.75, on: ['upperL', [1.2, -0.24, 0.62], [0, 0, 1], 0.9] },
    { at: [-3.4, 4.6, 1.9], go: 1.6, on: ['footR', [-0.8, 0.46, 0.05], [-1, 0, 0], 0] },
  ],
  FLY = 0.46,
  HITS = LOOT.map((l) => l.go + FLY),
  LAST = max(...HITS);
const spring = (w, damp, limit) => ({ x: 0, v: 0, w, damp, limit });
function run(s, dt, push = 0) {
  for (let left = dt; left > 1e-6; left -= 1 / 240) {
    const h = min(left, 1 / 240);
    s.v += (push - s.w * s.w * s.x - 2 * s.damp * s.w * s.v) * h;
    s.x += s.v * h;
  }
  if (!Number.isFinite(s.x + s.v)) s.x = s.v = 0;
  if (abs(s.x) > s.limit) {
    s.x = max(-s.limit, min(s.limit, s.x));
    s.v *= -0.3;
  }
}

export function makeActing(me) {
  weld(me);
  const J = me.joints,
    live = (me.live = { dizzy: 0 }),
    S0 = { time: 0, phase: 'idle', p: 0 },
    X = V(1, 0, 0),
    Y = V(0, 1, 0),
    Z = V(0, 0, 1);
  const fresh = () => ({
    hx: 0,
    hy: HUB,
    hz: 0,
    rx: 0,
    ry: 0,
    rz: 0,
    sx: 0,
    sz: 0,
    sy: 0,
    bp: 0,
    hang: 1,
    lever: 0.55,
    hum: 0,
    buzz: 0,
    bend: 0,
    w0: RAD,
    y0: 0,
    z0: 0,
    p0: 0,
    q0: 0,
    r0: 0,
    l0: 0,
    w1: RAD,
    y1: 0,
    z1: 0,
    p1: 0,
    q1: 0,
    r1: 0,
    l1: 0,
  });
  let P = fresh(),
    S = S0,
    F = {},
    from = null,
    start = -9,
    wasK = '',
    wasT = -9,
    wasMove = 0,
    slow = 0.14,
    quiet = false,
    keyBeat = 0.7,
    keyWas = 0,
    keyOff = 0,
    nails = true,
    speed = null,
    blinks = 0;
  const g = {
    sx: spring(4.6, 0.16, 0.3),
    sz: spring(4.4, 0.16, 0.2),
    bp: spring(10, 0.14, 0.35),
    lever: spring(38, 0.13, 0.5),
    hy: spring(20, 0.3, 0.12),
    rz: spring(13, 0.22, 0.12),
    rx: spring(13, 0.22, 0.14),
  };

  // ---- wishes. A sole: how far out to his side, how high its lowest point is, how far to the front; pitch, yaw, roll; loose = 1: it hangs from the arm like a hand, y counts from the ankle.
  const put = (i, w, y = 0, z = 0, p = 0, q = 0, r = 0, l = 0) => {
    P['w' + i] = w;
    P['y' + i] = y;
    P['z' + i] = z;
    P['p' + i] = p;
    P['q' + i] = q;
    P['r' + i] = r;
    P['l' + i] = l;
  };
  const to = (i, k, w, y = 0, z = 0, p = 0, q = 0, r = 0, l = 0) => {
    const n = { w, y, z, p, q, r, l };
    for (const c in n) P[c + i] = mix(P[c + i], n[c], k);
  };
  // A hand on the circle round the hub: a = 0 hangs down, PI/2 points back, PI up, 3/2 PI to the front.
  const swing = (i, k, w, long, a, l = 1) =>
    to(i, k, w, P.hy - long * cos(a) - ANKLE, P.hz - long * sin(a), 0, 0, 0, l);
  // Down on his chin: the arch folds, his poles stand wide.
  const squat = (k, w = 3.7, z = 0) => {
    P.hy = mix(P.hy, SIT, k);
    for (const i of [0, 1]) to(i, k, w, 0, z, 0, sides[i] * 0.25);
  };

  function aim(s) {
    const { time: t = 0, phase: k = 'idle', p = 0, move: m = 0, flash = 0, mode = '', reduce = false } = s,
      extra = s.extra ?? {},
      calm = reduce ? 0.35 : 1;
    P = fresh();
    F = { mood: 'smug', x: 0, y: 0, brow: 0, glow: 0 };
    P.t = t;
    P.calm = calm;
    P.free = null;
    P.loot = [];
    P.hits = [];
    P.dizzy = 0;
    P.crate = null;
    P.grass = null;
    P.pinned = 'pin';
    P.pin = null;
    P.screw = null;
    P.burst = null;
    P.cracks = 0;
    P.fix = 0;
    P.own = 0;
    P.air0 = P.air1 = 0;
    P.loosen = 0;
    P.nail0 = P.nail1 = 0;
    P.tip = 0;
    // Standing about: he breathes, his weight goes from pole to pole, the face swings a little behind it.
    const b = sin(t * 1.9);
    P.hy += (0.03 * sin(t * 3.8) - 0.05) * calm;
    P.hx = 0.16 * b * calm;
    P.rz = -0.025 * b * calm;
    P.sz = 0.05 * sin(t * 1.9 - 0.7) * calm;
    P.sx = 0.03 * sin(t * 2.5) * calm;
    if (k === 'idle' || k === 'recover') walk(t, m, calm);
    const u = p * (D[k] ?? 1);
    if (k === 'notice') notice(u, t);
    else if (k === 'wind') mode === 'count' ? count(p * D.count, t) : pull(p * D.pull, t);
    else if (k === 'strike') shoot(p * D.shoot, t);
    else if (k === 'recover') after(p * D.after, t);
    else if (k === 'laugh') laugh(u, t);
    else if (k === 'gasp') gasp(u);
    else if (k === 'panic') panic(u, t);
    else if (k === 'ouch') ouch(u);
    else if (k === 'stun') stun(u, t);
    else if (k === 'die') die(u, t);
    else if (k === 'act') {
      const w = extra.act;
      if (w === 'fidget') fidget(p * CALM, t);
      else if (w === 'wrong') wrong(p * D.wrong, t);
      else if (w === 'disarmed') disarmed(p * D.disarmed, t);
      else if (w === 'surrender') surrender(p * D.surrender, t);
      else if (w === 'helps') helps(p * D.helps, t);
      else notice(p * D.notice, t);
    } else if (k === 'sleep') {
      squat(1, 3.6);
      P.hy += 0.04 * sin(t * 1.6);
      P.bp = 0.12;
      F.mood = 'sleepy';
    } else if (k === 'idle' && extra.calm && m < 0.05) fidget(((t % CALM) + CALM) % CALM, t);
    if (k === 'idle' && flash > 0.42) F.mood = 'stun';
    P.sx -= 0.35 * clamp01(flash) * calm;
  }

  // The arch strides like a pair of compasses: over the standing pole, the other one swings through; the face stays to the front and dangles behind.
  function walk(t, m, calm) {
    if (m < 0.01) return;
    const v = speed ?? m * SPEED,
      half = 1.45 * min(1, v / SPEED),
      f = (v * STAND) / (2 * max(0.2, half)),
      k = min(1, m * 1.3),
      w = 2.15;
    for (let i = 0; i < 2; i++) {
      const u = (((t * f + i / 2) % 1) + 1) % 1;
      if (u < STAND) to(i, k, w, 0, half * (1 - (2 * u) / STAND));
      else {
        const s = (u - STAND) / (1 - STAND);
        to(i, k, w + 0.35 * sin(PI * s), 0.85 * sin(PI * s) ** 1.2, -half * cos(PI * s), 0.5 * sin(2 * PI * s));
      }
    }
    const q = (t * f - STAND / 2) * 2 * PI,
      c = cos(q); // pole R stands in the middle of its step at q = 0
    P.hx = mix(P.hx, -0.8 * c, k);
    P.hy = mix(P.hy, HUB - 0.3 + 0.22 * abs(c), k);
    P.rz = mix(P.rz, 0.13 * cos(q - 0.3), k);
    P.ry = -0.3 * sin(q) * k;
    P.sy = 0.24 * sin(q) * k;
    P.hz = 0.25 * k;
    P.rx = 0.05 * k;
    P.sz = mix(P.sz, 0.13 * cos(q - 1.3) * calm, k);
    P.sx = (0.1 + 0.1 * sin(2 * q)) * k * calm;
    P.bp = -0.05 * sin(2 * q - 0.6) * k;
    F.mood = 'smug';
    F.x = 0.3 * sin(q * 0.5) * k;
  }

  // ---- the attack. Pieces first: `w` counts seconds of the pull.
  const loot = (w) =>
    LOOT.forEach((l, i) => {
      P.loot[i] = { kind: 'pull', w };
      if (w > l.go + FLY) P.hits.push(['clack' + i, w - l.go - FLY, i]);
    });
  // Every catch knocks at him, from the side it came from.
  const knocks = (w) =>
    LOOT.forEach((l, i) => {
      const d = w - HITS[i],
        s = i === 4 ? 0 : /L$/.test(l.on[0]) ? 1 : -1;
      P.rz += s * 0.07 * ring(d, 26, 7);
      P.hy -= 0.16 * ring(d, 30, 9);
      P.sz -= s * 0.07 * ring(d, 9, 3);
      if (i === 4) P.sx += 0.16 * ring(d, 15, 4);
    });
  function notice(u, t) {
    // Something steel over there. And there. And there!
    const a = up(u, 0.05, 0.12) - 2 * up(u, 0.28, 0.12) + 1.6 * up(u, 0.52, 0.1);
    F.x = a;
    F.y = -0.5;
    P.sy = a * 0.45;
    P.sz = -a * 0.13;
    P.ry = a * 0.12;
    P.hx += a * 0.5;
    P.rz -= a * 0.06;
    P.hy -= 0.25 * up(u, 0.5, 0.2);
    P.sx = -0.14 * up(u, 0.5, 0.2);
    F.mood = u < 0.5 ? 'sniff' : 'manic';
    F.brow = 0.4;
    loot(u - D.notice);
  }
  function pull(w, t) {
    const down = back(w / 0.42),
      eager = up(w, 0.7, 1.5);
    const last = up(w, 2.6, 0.35),
      haul = (x) =>
        max(0.42 * beat(x, 0.42, 0.56, 0.66, 0.8), 0.7 * beat(x, 0.86, 1.0, 1.1, 1.24), beat(x, 1.3, 1.48, 2.5, 2.9)),
      h = haul(w),
      tug = w > 1.48 ? 1 - 0.35 * abs(sin((w - 1.48) * 7)) : 1;
    // Three heaves, each deeper: he digs in, throws himself back, and the block hangs behind. Before each one a shoe finds a wider stand.
    squat(min(1.04, down) * mix(0.42, 0.93, last), 3.3, 0.3);
    P.w0 += (0.45 * up(w, 0.68, 0.16) + 0.3 * up(w, 1.12, 0.16)) * (1 - last);
    P.w1 += (0.65 * up(w, 1.12, 0.16) + 0.1) * (1 - last);
    P.hy -= 0.72 * h * tug;
    P.hz = 0.45 * down - 1.05 * h * tug + 0.1 * eager * last;
    P.rx = 0.12 * down - 0.42 * h * tug;
    P.sx = -0.3 * haul(w - 0.08);
    P.bp = 0.1 * haul(w - 0.08);
    P.rz += 0.022 * h * h * sin(t * 57);
    P.hx = 0.03 * h * h * sin(t * 61);
    P.hum = up(w, 0.35, 0.5) * (1 - 0.7 * up(w, LAST, 0.3));
    P.buzz = P.hum * (0.35 + 0.65 * eager);
    P.lever = mix(0.55, 0.8, down);
    // He leans to each piece as it comes.
    let look = 0,
      sum = 0.001;
    LOOT.forEach((l, i) => {
      const h = exp(-(((w - HITS[i] + 0.12) / 0.13) ** 2));
      look += h * Math.sign(l.at[0]) * min(1, abs(l.at[0]) / 3);
      sum += h;
    });
    look *= 1 / max(1, sum);
    F.x = look;
    F.y = -0.45;
    P.sy = 0.4 * look;
    P.sz -= 0.05 * look;
    F.mood = w < 0.4 ? 'grit' : w < 1.1 ? 'angry' : w < 2.45 ? 'manic' : 'haha';
    F.glow = 0.55 * P.hum;
    F.brow = w < 1.1 ? -0.7 : 0.3;
    loot(w);
    knocks(w);
    // The nut on his head: he goes cross-eyed after it.
    if (w > HITS[4] && w < HITS[4] + 0.35) {
      F.mood = 'shock';
      F.y = 1;
      F.x = 0;
    }
  }
  // One for me... and one for me... He weighs each pole in turn, then hugs both.
  function count(u, t) {
    const rise = up(u, 0, 0.35);
    squat(0.93 * (1 - 0.7 * rise), 3.75, 0.3 * (1 - rise));
    P.hz = 0.1 * (1 - rise);
    // The left one is light: up, a nod, down. The right one hardly leaves the floor, sinks back, and needs all of him.
    const L = beat(u, 0.12, 0.32, 0.56, 0.76),
      R = max(0.34 * beat(u, 0.78, 0.96, 1.0, 1.14), beat(u, 1.18, 1.5, 1.86, 2.06)),
      hug = up(u, 2.02, 0.22),
      lift = L - R,
      sag = beat(u, 1.3, 1.62, 1.86, 2.06),
      heft = beat(u, 0.78, 0.92, 1.4, 1.55);
    P.hx -= lift * 1.7;
    P.rz += lift * 0.16;
    to(1, L, 2.3, 1.5 + 0.18 * sin(u * 22), 2.2, 0, -0.3, 0, 0.45);
    to(0, R, 2.5, 1.15 - 0.4 * sag + 0.05 * sin(t * 47) * heft, 2.1, 0, 0.3, 0, 0.45);
    P.rz += 0.3 * sag - 0.1 * heft * R;
    P.hy -= 0.4 * sag;
    P.hx -= 0.5 * sag;
    F.x = lift;
    F.y = -0.35;
    P.sy = lift * 0.5;
    P.sz = -lift * 0.12;
    P.bp = 0.12 * abs(lift) + 0.24 * L * abs(sin((u - 0.3) * 13)) - 0.2 * heft;
    P.sx += 0.14 * heft;
    // Everything jingles for joy.
    P.hy += hug * (0.12 * abs(sin(u * 13)) - 0.35);
    P.rz += hug * 0.07 * sin(u * 13);
    P.sz += hug * 0.12 * sin(u * 13 - 0.8);
    P.sx += hug * -0.12;
    for (const i of [0, 1]) P['w' + i] = mix(P['w' + i], 2.7, 0);
    F.mood =
      u < 0.8 ? 'chuckle' : u < 1.0 ? 'manic' : u < 1.18 ? 'shock' : u < 1.6 ? 'grit' : u < 2.02 ? 'manic' : 'haha';
    loot(D.pull + u);
    P.hum = 0.25;
    P.jingle = max(L * 0.6, R * 0.6, hug);
    P.buzz = 0.1;
  }
  const FLIP = 0.7,
    SHOT = 1.18,
    RECOIL = 0.07; // the arch is over; it all leaves
  function shoot(u, t) {
    count(D.count, t);
    P.jingle = 0;
    /* the poles go out wide on their way over, so his face stays free */ const sit = up(u, 0, 0.22),
      a = u < 0.2 ? 0 : mix(0, 1.5 * PI - 0.07, back((u - 0.2) / (FLIP - 0.2))),
      aim = up(u, 0.12, 0.2),
      shot = max(0, u - SHOT),
      hang = up(u, FLIP, 0.12) * (u < SHOT ? 1 : 0);
    P.hx = P.rz = P.sz = P.sx = P.bp = 0;
    P.hy = mix(P.hy, SIT, sit);
    P.lever = mix(0.8, -0.75, back((u - 0.1) / 0.14));
    // Level, aimed, and off it goes in the same frame; only then the poles punch out and are thrown up.
    const late = max(0, shot - RECOIL),
      kick = up(late, 0, 0.09) * exp(-max(0, late - 0.09) * 6),
      long =
        3.7 +
        0.5 * sin(min(PI, max(0, a - 0.5))) -
        0.75 * up(u, FLIP + 0.05, 0.35) +
        1.35 * up(shot, 0, 0.05) -
        0.6 * up(late, 0, 0.3),
      rest = up(u, SHOT + 0.52, 0.4);
    for (const i of [0, 1]) {
      to(i, sit * (1 - aim), 3.7, 0, 0.2);
      swing(i, aim, 2.75 + 1.35 * up(u, 0.27, 0.22), long * (1 - 0.16 * up(u, 0.27, 0.22)), a - 0.8 * kick);
      to(i, rest, 3.3, 0, 2.2, 0, sides[i] * 0.2, 0, 0);
      P['w' + i] += 1.1 * sin(PI * rest);
    }
    // The flip throws him back, stopping it throws him forward; the shot shoves him back once more.
    P.rx = -0.2 * beat(u, 0.2, 0.42, 0.5, 0.75) + 0.1 * ring(u - FLIP, 24, 7) - 0.34 * kick;
    P.hz = -0.55 * up(late, 0, 0.1) * (1 - up(late, 0.35, 0.35));
    P.sx = 0.16 * kick;
    P.hy += 0.14 * max(0, kick);
    P.hum = hang * 1.0;
    P.buzz = hang;
    F.mood = u < 0.25 ? 'wink' : u < FLIP ? 'grit' : u < SHOT ? 'rage' : u < SHOT + 0.5 ? 'bellow' : 'smug';
    F.glow = hang;
    F.brow = u < SHOT ? -1 : 0;
    F.x = F.y = 0;
    P.sy = 0;
    P.hits = [];
    LOOT.forEach((_, i) => (P.loot[i] = u < SHOT ? { kind: 'stuck', shake: hang } : { kind: 'shot', u: u - SHOT }));
    if (u > FLIP) P.hits.push(['over', u - FLIP]);
    if (u > SHOT) P.hits.push(['shot', u - SHOT]);
  }
  // One nut went straight up. It has not forgotten him: the smallest piece of all knocks the great magnet over.
  const BONK = 0.85,
    HOP = 0.5,
    CLONK = BONK - HOP,
    SLIP = BONK + 0.06,
    DOWN = 0.34,
    RISE = 2.82,
    LEAN = 0.76; // first on the lever, then over the front of the hub, then on his head
  function after(u, t) {
    const d = u - BONK,
      c = u - CLONK,
      rise = up(u, RISE, 0.46),
      huh = up(u, CLONK + 0.08, 0.12) * (d < 0 ? 1 : 0),
      preen = beat(u, 0, 0.16, 0.26, CLONK + 0.06),
      f = u - SLIP - DOWN;
    shootEnd(1 - up(u, RISE + 0.16, 0.5));
    F.mood =
      c < 0.07
        ? 'smug'
        : d < 0
          ? 'shock'
          : d < 0.3
            ? 'stun'
            : f < 0
              ? 'shock'
              : f < 0.48
                ? 'stun'
                : f < 0.92
                  ? 'grit'
                  : f < 1.15
                    ? 'shock'
                    : u < RISE
                      ? 'dazed'
                      : u < 3.25
                        ? 'grit'
                        : 'smug';
    F.y = huh || 0;
    F.x = c < 0 ? 0.8 * sin(u * 14) : 0;
    F.brow = huh || (d > 0.3 ? 0.7 : 0);
    // Well done, me: a nod and a shrug of the arch. Then something knocks at the lever.
    const chin = up(u, 0, 0.3) * (1 - up(d, 0, 0.2));
    P.hy += 0.3 * preen - 0.12 * ring(c, 24, 9);
    P.sx -= 0.24 * chin;
    P.bp += 0.24 * preen * sin(u * 20) - 0.16 * huh;
    P.rz += 0.05 * ring(c, 22, 7);
    P.lever = mix(P.lever, 0.55, back(c / 0.12));
    const stay = 1 - rise;
    P.bp += 0.34 * ring(d, 13, 3) * stay;
    P.dizzy = beat(d, 0.1, 0.3, 1.5, 1.9);
    if (c > 0) P.hits.push(['clonk', c]);
    if (d > 0) P.hits.push(['bonk', d]);
    // One pole skids away under him, he tips over it onto his cheek and rocks. One heave to get up, he drops back, and the pole in the air goes limp.
    const fall = clamp01((u - SLIP) / DOWN) ** 2 * stay,
      slip = up(u, SLIP - 0.04, 0.42) * (1 - up(u, RISE + 0.04, 0.44)),
      heave = beat(f, 0.5, 0.78, 0.86, 1.0) * stay,
      lean =
        fall * LEAN -
        (0.13 * abs(ring(f, 9, 3.2)) + 0.27 * heave * (1 - 0.12 * sin(t * 53)) + 0.07 * abs(ring(f - 1, 11, 4))) * stay,
      high = up(u, SLIP, 0.3) * (1 - up(u, RISE - 0.04, 0.5)),
      limp = up(f, 1.02, 0.4),
      sway = (sin(t * 7) * (1 - 0.6 * limp) + 0.5 * ring(f, 17, 3)) * high;
    if (fall > 0) {
      P.hang = 1 - fall;
      P.rz = mix(P.rz, 0, fall) + lean;
      P.hx = mix(P.hx, 0, fall) - 1.2 * (1 - cos(lean)) - SIT * sin(lean);
      P.hy = mix(P.hy, 1.2 * sin(lean) + SIT * cos(lean) - 0.3 * min(1, 3 * fall), fall);
      P.sz *= stay;
      P.sx *= 1 - fall;
    }
    to(0, slip, 7.35, 0, 2.7, -0.5 * fall, -0.5);
    P.tip = lean > 0 ? 1 : 0;
    // The other pole in the frame of the hub: `lx` out along its drum, `r` away from it, turned a little to the front and back. So the elbow always bends upward.
    const lx = mix(4.35, 3.15, limp) + 0.3 * heave,
      r = mix(1.5, 3.3, limp) - 0.5 * heave + 0.3 * sway + 0.12 * ring(f - 1.35, 15, 4),
      a = 0.35 * sway - 0.25 * (1 - limp),
      co = cos(P.rz),
      si = sin(P.rz);
    to(
      1,
      high,
      P.hx + co * lx + si * r * cos(a),
      P.hy + si * lx - co * r * cos(a) - ANKLE,
      P.hz - r * sin(a),
      0,
      0,
      0,
      1,
    );
    P.w1 += 1.1 * sin(PI * high);
    if (f > 0) P.hits.push(['flop', f]);
    if (f > 0.99) P.hits.push(['flop2', f - 0.99]);
    LOOT.forEach((_, i) => (P.loot[i] = { kind: 'shot', u: D.shoot - SHOT + u }));
    P.loot[4] = { kind: 'bonk', u };
  }
  const shootEnd = (k) => {
    P.hy = mix(P.hy, SIT, k);
    P.hx *= 1 - k;
    P.rz *= 1 - k;
    P.sz *= 1 - k;
    P.sx *= 1 - k;
    for (const i of [0, 1]) to(i, k, 3.3, k > 0.02 && k < 0.98 ? 0.35 * sin(PI * k) : 0, 2.2, 0, sides[i] * 0.2);
    P.lever = mix(0.55, -0.75, k);
  };

  // ---- wrong pole. The lever tips over by itself; what he pulls at now is the floor.
  function wrong(u, t) {
    const tip = 0.62,
      slam = 1.0,
      land = u - slam - 0.17,
      down = clamp01((u - slam) / 0.17) ** 1.7,
      r = up(u, 1.75, 0.75),
      free = 2.55,
      up2 = up(u, 4.35, 0.45),
      sit = up(u, 4.35, 0.5),
      stand = up(u, 5.35, 0.55);
    P.lever =
      u < tip
        ? 0.55 - 0.12 * abs(sin(u * 24)) * up(u, 0.2, 0.2)
        : u < 3.72
          ? -0.75 + 0.3 * ring(u - tip, 40, 8)
          : mix(-0.75, 0.55, back((u - 3.72) / 0.12));
    if (u < slam) {
      const f = up(u, tip + 0.06, 0.12);
      F.mood = u < tip + 0.05 ? 'smug' : 'shock';
      F.y = f;
      F.x = u < 0.5 ? sin(u * 9) * 0.6 : 0;
      P.sx = -0.1 * f;
      P.bp = -0.3 * f;
      P.buzz = f * 0.8;
      P.hum = f;
      P.hy -= 0.2 * f;
      if (u > tip) P.hits.push(['tick', u - tip]);
      return;
    }
    // Flat on his back, spread out like a star.
    // Two heaves with a small give between them; when the shoe comes off he goes on the way he pulled, and swings back once.
    const strain =
        u < free ? max(0.62 * beat(u, 1.72, 1.9, 1.99, 2.12), up(u, 2.18, 0.3)) : 1 - up(u, free + 0.03, 0.14),
      haul = u < free ? strain : 1 - up(u, free + 0.12, 0.45) + 0.45 * ring(u - free, 13, 4.5),
      pop = u > free ? 1 : 0,
      wave = pop * beat(u, free, free + 0.2, 3.0, 3.1),
      slap = u > 3.12,
      reach = up(u, 3.3, 0.35),
      shiver = 0.05 * sin(t * 71);
    const flat = down * (1 - up2),
      hop = 0.34 * abs(sin(min(PI * 2, max(0, land) * 13))) * exp(-max(0, land) * 6);
    P.hy -= 0.2 * (1 - down) * (1 - sit);
    P.rx = mix(0, -PI / 2, flat) + 0.12 * strain * flat;
    const peer = up(u, 1.45, 0.4) * flat;
    P.hang = 1 - flat + 0.36 * peer;
    P.hy = mix(mix(P.hy, SIT, sit), 0.98 + hop, flat);
    P.hz = mix(0, -1.9, flat);
    P.hx *= 1 - down;
    P.rz =
      P.rz * (1 - down) + (0.065 * strain * strain * (u < free ? sin(t * 43) : 0) - 0.16 * haul + 0.13 * wave) * flat;
    P.sx = -0.1 * (1 - down);
    P.sz *= 1 - down;
    for (const i of [0, 1]) {
      put(i, RAD, 0, 0);
      to(i, sit, 3.6, 0, 0.4);
      to(i, flat, 3.75, 0.31, 1.7 + 0.2 * i, 0, 0, 0, 1);
    }
    // The floor holds both shoes; the first comes off with the plop, the other when the lever is back.
    if (nails) {
      P.nail0 =
        max(up(u, 1.22, 0.1) * (1 - up(u, free, 0.06)), up(u, 3.07, 0.05) * (1 - up(u, 3.3, 0.14)), up(u, 3.98, 0.25)) *
        (1 - up(u, 4.33, 0.1));
      P.nail1 = max(up(u, 1.22, 0.1) * (1 - up(u, 3.76, 0.1)), up(u, 4.05, 0.25)) * (1 - up(u, 4.33, 0.1));
    }
    P.hx += 0.85 * haul * flat;
    P.sz -= 0.2 * haul * flat;
    for (const i of [0, 1]) P['y' + i] += 0.8 * sin(PI * up2) ** 0.5 + 0.5 * sin(PI * down) * (u < 1.3 ? 1 : 0);
    if (u < 4.35) {
      // First pole: it stretches, it comes off with a plop, he waves with it, and it slaps back. Then the clever way: the lever.
      const k = slap ? 0 : max(0.38 * strain, wave),
        hand = reach * (1 - up(u, 3.95, 0.3));
      to(0, k * flat, 2.6 + shiver * strain, 2.6 + wave * 0.5 * (1 + 0.3 * sin(t * 24)), 1.2, 0, 0, 0, 1);
      to(0, hand, 1.0, 2.15, -2.5 - 0.35 * beat(u, 3.6, 3.72, 3.8, 3.95), 0, 0, 0, 1);
      to(1, 0.3 * beat(u, 3.75, 3.95, 4.1, 4.35), 3.2, 2.2, 1.4, 0, 0, 0, 1);
    }
    if (u > slam + 0.17) P.hits.push(['slam', land]);
    if (pop) P.hits.push(['plop', u - free]);
    if (u > 3.13) P.hits.push(['slap', u - 3.13]);
    if (u > 3.76) P.hits.push(['tick2', u - 3.76]);
    if (u > 4.7) P.hits.push(['thud', u - 4.7]);
    P.hum = u < 3.74 ? 0.9 : 0;
    P.buzz = u < 3.74 ? 0.25 + strain : 0;
    P.bp =
      -0.3 * (1 - down) + 0.3 * peer + 0.12 * ring(land, 20, 5) - 0.25 * strain * flat + 0.2 * ring(u - 4.72, 14, 4);
    if (stand > 0) {
      P.hy = mix(P.hy, HUB, stand);
      for (const i of [0, 1]) to(i, stand, RAD, 0, 0);
    }
    F.mood =
      land < 0.55
        ? 'stun'
        : u < 1.75
          ? 'dazed'
          : u < free
            ? 'grit'
            : u < 3.1
              ? 'haha'
              : u < 3.35
                ? 'shock'
                : u < 3.76
                  ? 'grit'
                  : u < 4.7
                    ? 'chuckle'
                    : u < 5.1
                      ? 'dazed'
                      : 'smug';
    F.x = strain * -0.8 + wave * -0.8 + (u > 5 ? sin(u * 6) : 0);
    F.y = reach * (u < 3.9 ? 1 : 0);
    P.dizzy = beat(land, 0, 0.1, 0.5, 0.7);
  }

  // ---- idle gags
  function fidget(c, t) {
    if (c > 1.1 && c < 4.8) return lost(c - 1.1, t);
    if (c > 5.0 && c < 8.9) return polish(c - 5.0, t);
  }
  // A screw of his own wants to be with the pole as well. Has anybody seen that?
  function lost(u, t) {
    const near = beat(u, 0.0, 0.4, 3.1, 3.6),
      out = up(u, 0.45, 0.5),
      jump = clamp01((u - 0.95) / 0.2),
      home = up(u, 2.15, 0.35),
      push = beat(u, 2.45, 2.55, 2.6, 2.7) + 0.7 * beat(u, 2.75, 2.85, 2.9, 3.05),
      away = beat(u, 1.0, 1.25, 2.1, 2.4),
      look = u > 1.45 && u < 2.1 ? sin((u - 1.45) * 14.5) : 0;
    P.hx = mix(P.hx, -1.6, near);
    P.hy -= 0.15 * near;
    P.rz += 0.1 * near;
    P.sz = 0;
    P.sx = 0;
    P.bp = 0.05 * push;
    // Close beside the hole; then away with the catch, out of sight; then back, and two pats.
    const over = 1 - up(u, 1.3, 0.4);
    to(
      1,
      near,
      mix(mix(2.62 - 0.36 * push * home, 1.75, over), 3.5, away),
      mix(mix(3.0, 3.85, over), 2.5, away),
      mix(mix(1.95 - 0.25 * push * home, 1.75, over), 1.9, away),
      mix(mix(1.5, 0.35, over), 1.1, away),
      mix(1.06, 1.2, away),
      0,
      0,
    );
    P.air1 = 1;
    P.screw = u < 0.45 || u > 2.62 ? null : { out, jump, home, u, push: up(u, 2.45, 0.12) };
    P.hum = 0.35 * beat(u, 0.3, 0.5, 0.9, 1.1);
    P.only = 1;
    F.mood = u < 0.5 ? 'smug' : u < 1.1 ? 'sniff' : u < 1.45 ? 'shock' : u < 2.15 ? 'grit' : u < 2.9 ? 'blink' : 'wink';
    F.x = u < 0.45 ? 0 : u < 1.45 ? 0.9 : look;
    F.y = u < 1.1 ? 0.7 : 0;
    P.sy = 0.3 * look;
    F.brow = 0.9 * beat(u, 1.1, 1.3, 2.2, 2.6);
    if (u > 1.15) P.hits.push(['click', u - 1.15]);
  }
  // The best nut he ever found: he breathes on it, twice, spins it bright on his pole, and holds it to his cheek.
  function polish(u, t) {
    const sit = up(u, 0, 0.45) * (1 - up(u, 3.4, 0.45)),
      hold = beat(u, 0.3, 0.65, 3.05, 3.4),
      hug = beat(u, 2.45, 2.75, 3.05, 3.3),
      huff = beat(u, 0.75, 0.9, 0.95, 1.08) + beat(u, 1.15, 1.3, 1.36, 1.5),
      whirl = beat(u, 1.4, 1.7, 2.1, 2.45),
      show = beat(u, 1.9, 2.15, 2.4, 2.6),
      turn = 26 * (u < 1.4 ? 0 : u < 2.45 ? ((u - 1.4) ** 2 / 1.05) * 0.8 : 0.84);
    P.hy = mix(P.hy, SIT, sit);
    P.hx *= 1 - sit;
    P.rz *= 1 - sit;
    P.sx *= 1 - sit;
    P.sz *= 1 - sit;
    for (const i of [0, 1]) to(i, sit, 3.2, 0, 1.4, 0, sides[i] * 0.3);
    // The sole looks at him, the nut lies on it.
    to(
      0,
      hold,
      mix(mix(2.75, 3.1, show), 2.55, hug),
      mix(mix(1.1, 2.4, show), 1.05, hug),
      mix(mix(2.3, 1.9, show), 1.25, hug),
      mix(1.35, 1.5, hug),
      mix(-0.75, -1.25, hug),
    );
    P.air0 = hold > 0 ? 1 : 0;
    P.sy = -0.4 * hold * (1 - 0.5 * hug);
    P.sz = 0.1 * hug + 0.025 * sin(t * 9) * hug;
    P.bp = 0.2 * huff - 0.12 * show;
    P.sx = -0.13 * huff;
    P.rz = 0.04 * hug * sin(t * 4.5);
    P.loot[0] = {
      kind: 'held',
      on: ['footR', [0, 0, 0], [0, -1, 0], 0.4 + turn],
      size: up(u, 0.4, 0.15) * (1 - up(u, 3.2, 0.15)),
    };
    P.hum = 0.5 * whirl;
    P.only = 0;
    P.buzz = 0.2 * whirl;
    F.mood =
      u < 0.6
        ? 'smug'
        : huff > 0.3
          ? 'shock'
          : u < 1.4
            ? 'chuckle'
            : hug > 0.4
              ? 'haha'
              : show > 0.3
                ? 'manic'
                : u < 3.2
                  ? 'grit'
                  : 'smug';
    F.x = hug > 0.4 ? 0 : -0.9 * hold;
    F.y = mix(-0.2 * hold, 0.7, show);
    F.brow = 0.6 * show;
    for (const [n, a] of [
      ['huff1', 0.86],
      ['huff2', 1.26],
    ])
      if (u > a) P.hits.push([n, u - a]);
    if (u > 2.2) P.hits.push(['gleam', u - 2.2]);
  }

  // ---- reactions
  // He laughs like a bell: the block swings and knocks at both sides of the arch.
  function laugh(u, t) {
    const on = up(u, 0, 0.2) * (1 - up(u, D.laugh - 0.25, 0.25)),
      w = 2 * PI * 1.9,
      s = sin(w * u),
      ha = abs(s) ** 0.6;
    P.hx = -0.35 * s * on;
    P.rz = 0.1 * s * on;
    P.sz = 0.25 * s * on;
    P.sx = -0.2 * on;
    P.bp = -0.25 * on * (0.5 + 0.5 * ha);
    P.rx = -0.13 * on;
    P.hy = HUB - 0.45 * on + 0.2 * on * ha;
    const n = floor((u * 1.9) / 1),
      v = (u * 1.9) % 1,
      foot = n % 2,
      st = sin(PI * clamp01(v * 1.5));
    for (const i of [0, 1])
      to(i, on, 2.95, i === foot ? 0.7 * st * on : 0, 0.2, i === foot ? -0.35 * st : 0, sides[i] * 0.2);
    P.hx += (foot ? -0.5 : 0.5) * st * on;
    F.mood = u < 1.5 ? 'haha' : 'chuckle';
    F.y = 0.3 * on;
    for (let i = 0; i < 9; i++) {
      const c = (i + 0.5) / 3.8;
      if (u > c && c < D.laugh - 0.3) P.hits.push(['bong' + i, u - c, i]);
    }
  }
  // Both poles jump apart, the face is left hanging and bounces after them.
  function gasp(u) {
    const j = beat(u, 0, 0.12, 0.3, 0.5),
      h = sin(PI * clamp01(u / 0.34));
    P.hy = HUB - 0.5 * j + 0.75 * h;
    P.hx = 0;
    P.rz = 0;
    for (const i of [0, 1])
      to(
        i,
        1,
        RAD + 0.75 * up(u, 0, 0.2) * (1 - up(u, 0.36, 0.3)),
        0.6 * h,
        -0.5 * j,
        0,
        sides[i] * 0.5 * j,
        sides[i] * -0.35 * h,
      );
    P.sx = 0.32 * j;
    P.bp = -0.4 * j + 0.2 * ring(u - 0.3, 16, 4);
    P.lever = 0.55 - 1.0 * j;
    F.mood = 'shock';
    F.brow = 1;
  }
  // Knock-kneed with fear: his own two poles have stuck together, sole to sole, right before his eyes. Three tugs, each stronger, then they burst apart.
  const TUG = [
      [0.46, 0.76, 0.35],
      [0.92, 1.26, 0.65],
      [1.44, 1.88, 1],
    ],
    OFF = 1.88;
  function panic(u, t) {
    const stick = up(u, 0.08, 0.16) * (u < OFF ? 1 : 0),
      o = u - OFF,
      fly = up(o, 0, 0.16),
      calm = up(o, 0.3, 0.27);
    let pull = 0,
      rise = 0;
    TUG.forEach(([a, b, k], i) => {
      pull = max(pull, k * up(u, a, 0.2) * (i < 2 ? 1 - up(u, b - 0.02, 0.05) : 1));
      rise = max(rise, beat(u, a, a + 0.05, a + 0.12, a + 0.2));
    });
    if (o > 0) pull = 0;
    const sh = sin(t * 61) * pull,
      w = 2.0;
    P.hx = 0.05 * sh;
    P.rz = 0.05 * sh * stick;
    P.sz = -0.05 * sin(t * 61 - 0.7) * pull - 0.2 * stick; // the face leans out beside the arm, to be seen
    if (o <= 0) {
      P.hy = mix(P.hy, 5.0 - 0.95 * pull + 0.03 * sin(t * 26), stick);
      P.hz = (-0.35 - 0.45 * pull) * stick;
      P.sx = (0.06 + 0.1 * pull) * stick;
      P.bp = (0.16 - 0.34 * pull) * stick;
      P.rx = -0.16 * pull;
      // Each shoe lies on its side; the lower edge stays where it is, the upper edges are pulled a little apart.
      const v = 0.2 * pull + 0.02 * sh,
        a = SHOE[0] + 0.05,
        lift = a * cos(v) + 0.75 * sin(v) - max(SHOE[0] * cos(v), 0.95 * SHOE[0] * cos(v) + 0.55 * sin(v));
      for (const i of [0, 1]) to(i, stick, a * sin(v) + 0.03, lift, w, 0, 0, -sides[i] * (PI / 2 + v));
      P.fix = u > 0.28 ? 1 : 0;
    } else {
      // From exactly where they stuck: `off` lets go of that pose while the poles already fly.
      const air = sin(PI * clamp01(o / 0.26)),
        wob = sin(o * 26) * exp(-o * 6),
        off = up(o, 0, 0.13),
        v = 0.2,
        a = SHOE[0] + 0.05,
        lift = a * cos(v) + 0.75 * sin(v) - max(SHOE[0] * cos(v), 0.95 * SHOE[0] * cos(v) + 0.55 * sin(v));
      P.own = o < 0.25 ? 1 : 0;
      P.loosen = 7 * (1 - up(o, 0.02, 0.2));
      P.hy = mix(4.05, HUB - 0.55 * (1 - calm), off) + 0.75 * air;
      P.hz = mix(-0.8, -0.4 * (1 - calm), off);
      P.rz = 0.12 * wob;
      P.sz *= 1 - off;
      P.sz -= 0.2 * (1 - off);
      P.sx = 0.16 * (1 - off) - 0.3 * air + 0.1 * wob;
      P.bp = -0.18 * (1 - off) + 0.4 * wob;
      P.rx = -0.16 * (1 - off) - 0.12 * air;
      for (const i of [0, 1])
        put(
          i,
          mix(mix(a * sin(v) + 0.03, 3.7, fly), RAD, calm),
          lift * (1 - off) + 0.9 * air,
          mix(w * (1 - fly), 0, calm),
          0,
          sides[i] * 0.35 * fly * (1 - calm),
          sides[i] * (-(PI / 2 + v) * (1 - up(o, 0, 0.26)) + 0.5 * air * fly),
        );
    }
    P.lever = 0.55 - 0.9 * pull + 0.25 * sin(t * 50) * pull;
    P.hum = stick * (0.45 + 0.5 * pull);
    P.buzz = pull;
    F.mood = o > 0.5 ? 'dazed' : rise > 0.5 ? 'grit' : 'shock';
    F.brow = 1;
    F.x = o > 0 ? 0 : 0.35 * sin(t * 9) * (1 - pull);
    F.y = -0.9 * stick;
    if (u > 0.24) P.hits.push(['clap', u - 0.24]);
    for (const i of [0, 1]) if (u > TUG[i][1] + 0.02) P.hits.push(['clap' + i, u - TUG[i][1] - 0.02]);
    if (o > 0) P.hits.push(['apart', o]);
    if (o > 0.26) P.hits.push(['thud', o - 0.26]);
  }
  // The blow swings the block right back through the arch; it returns and pulls him along.
  function ouch(u) {
    const h = exp(-u * 6);
    P.sx = 0.75 * beat(u, 0, 0.07, 0.1, 0.3) - 0.3 * beat(u, 0.24, 0.34, 0.36, 0.5);
    P.rx = -0.22 * beat(u, 0.02, 0.1, 0.16, 0.45);
    P.hz = -0.55 * beat(u, 0, 0.1, 0.18, 0.5);
    P.sz = 0.16 * ring(u, 21, 5);
    P.rz = 0.09 * ring(u, 18, 6);
    P.bp = -0.45 * beat(u, 0, 0.06, 0.12, 0.35);
    P.hy -= 0.35 * h;
    put(1, RAD + 0.1, 0.3 * beat(u, 0, 0.09, 0.14, 0.3), 0, -0.3 * beat(u, 0, 0.09, 0.14, 0.3));
    F.mood = 'stun';
  }
  // The block goes head over heels in its yoke, twice, and rocks like a cradle until it hangs straight again.
  function stun(u, t) {
    const n = 2 * (1 - (1 - clamp01(u / 0.95)) ** 1.8),
      w = 1 - up(u, 2.05, 0.3);
    P.bp = -2 * PI * n - 0.75 * ring(u - 0.8, 8.5, 1.7);
    P.rx = 0.1 * sin(u * 4) * w;
    P.hx = 0.5 * sin(u * 4.2) * w;
    P.hz = 0.3 * cos(u * 4.2) * w - 0.3 * w;
    P.rz = -0.12 * sin(u * 4.2) * w;
    P.hy = HUB - 0.35 * w;
    P.sz = 0.14 * sin(u * 4.2 - 1) * w;
    P.sx = 0;
    for (const i of [0, 1]) put(i, RAD - 0.35 * w, 0, 0, 0, -sides[i] * 0.35 * w);
    F.mood = u < 1.1 ? 'stun' : 'dazed';
    F.x = sin(u * 6);
    F.y = cos(u * 6) * 0.6;
    P.dizzy = beat(u, 0.1, 0.3, 1.9, 2.2);
    P.lever = 0.55 + 0.5 * sin(u * 9) * w;
    if (u > 2.1) P.hits.push(['tick', u - 2.1]);
  }

  // ---- the pin is out: an arm falls off, and one pole alone holds nothing
  const LIE = {
    at: [4.35, 0.58, -0.95],
    q: new T.Quaternion().setFromAxisAngle(Y, -0.35).multiply(new T.Quaternion().setFromAxisAngle(X, -PI / 2)),
    bend: 0.12,
  }; // the elbow of the arm on the floor
  function disarmed(u, t) {
    P.pinned = 'none';
    P.pin = { u };
    P.free = { u };
    const wob = exp(-max(0, u - 0.3) * 1.6),
      catchB = up(u, 0.12, 0.35),
      stand = catchB,
      tough = beat(u, 1.75, 1.95, 2.95, 3.2),
      sink = up(u, 4.5, 0.35),
      try1 = beat(u, 3.1, 3.4, 4.3, 4.5),
      lean = max(0.7 * beat(u, 3.34, 3.48, 3.56, 3.68), 1.15 * beat(u, 3.7, 3.86, 4.28, 4.5)),
      jump = sin(PI * clamp01((u - 0.64) / 0.2));
    // He hops, leans the hub over the one pole he has left, and lets the face hang out to the free side as a counterweight: so the arm passes beside it.
    const foot = mix(RAD, 2.35, up(u, 0.15, 0.2)),
      hop1 = 0.5 * sin(PI * clamp01((u - 0.15) / 0.2)),
      fig = (a) => {
        const v = (u - a) / 0.36;
        return v > 0 && v < 1 ? sin(PI * v) : 0;
      },
      j = fig(1.85) + fig(2.3),
      fwd = 0.6 * (up(u, 1.85, 0.36) + up(u, 2.3, 0.36));
    P.hx = mix(0, -0.8, stand) + 0.3 * wob * sin(u * 9) * stand;
    P.rz = (0.13 + 0.14 * wob * sin(u * 9 + 0.6)) * stand;
    P.sz = (0.4 + 0.13 * wob * sin(u * 9 - 0.6)) * stand;
    P.hy = HUB - 0.15 + 0.9 * j - 0.25 * (fig(2.17) + fig(1.75)) * 0;
    P.hz = fwd;
    P.sx = -0.12 * tough + 0.1 * j;
    P.rx = 0.1 * tough;
    P.hy += 0.17 * jump - 0.12 * ring(u - 0.84, 22, 8);
    P.bp -= 0.2 * ring(u - 0.66, 14, 4);
    put(0, foot, max(hop1, j * 0.9, 0.13 * jump), fwd, 0, 0);
    P.l1 = 0;
    // Tough with what is left. Then the pull: hum, twitch... the nut rolls off the other way.
    P.hum = 0.9 * tough * 0.6 + try1 * (0.55 + 0.45 * (sin(t * 37) > -0.2 ? 1 : 0.1));
    P.buzz = try1;
    P.lever = 0.55 + 0.25 * try1;
    to(0, 0, 0);
    P.hy -= 0.55 * try1;
    P.bp += 0.12 * try1;
    P.hz += 0.7 * lean;
    P.hx += 0.2 * lean;
    P.rx += 0.16 * lean;
    P.sx -= 0.34 * lean;
    P.hy -= 0.12 * lean;
    P.loot[4] = { kind: 'snub', u: u - 1.9 };
    P.hy = mix(P.hy, SIT, sink ** 1.6);
    P.rz *= 1 - sink;
    P.sz *= 1 - sink;
    P.rx *= 1 - sink;
    P.hx = mix(P.hx, 0.5, sink);
    to(0, sink, 1.9, 0, fwd + 1.9, 0, -0.2);
    P.bp += 0.3 * ring(u - 4.86, 13, 4);
    P.sx += 0.12 * ring(u - 4.86, 9, 3);
    const arm = up(u, 0.75, 0.2) * (1 - up(u, 1.5, 0.2)),
      sad = up(u, 5.2, 0.4);
    P.sy = 0.55 * arm + 0.5 * sad * (1 - 0.0);
    F.x = arm + 0.9 * sad;
    F.y = -0.6 * max(arm, sad) - 0.6 * try1;
    P.bp += 0.16 * sad;
    // One thought: a deep breath out, and his pole goes a hand's width towards the arm. No. Back.
    const breath = beat(u, 5.35, 5.75, 5.82, 6.0),
      go = beat(u, 5.92, 6.12, 6.3, 6.52);
    P.hy += 0.16 * breath;
    P.sx += 0.05 * breath;
    to(0, 0.75 * go, 0.9, 0, fwd + 1.7, 0, 0.1);
    P.sz += 0.05 * go;
    P.rz -= 0.03 * go;
    if (try1 > 0.3) F.x = 0.2 + 0.5 * up(u, 4.0, 0.3);
    F.mood =
      u < 0.35
        ? 'stun'
        : u < 1.6
          ? 'shock'
          : u < 3.1
            ? j > 0.2
              ? 'bellow'
              : 'rage'
            : u < 3.4
              ? 'grit'
              : u < 3.6
                ? 'manic'
                : u < 3.74
                  ? 'grit'
                  : u < 4.12
                    ? 'manic'
                    : u < 4.5
                      ? 'shock'
                      : u < 5.35
                        ? 'dazed'
                        : 'blink';
    F.brow = u > 4.4 || u < 1.6 ? 1 : -1;
    F.glow = 0.4 * tough + 0.5 * try1;
    P.hits.push(['pin', u]);
    if (u > 0.62) P.hits.push(['armdown', u - 0.62]);
    for (const a of [2.21, 2.66]) if (u > a) P.hits.push(['stomp' + a, u - a]);
    if (u > 4.32) P.hits.push(['cough', u - 4.32]);
    if (u > 4.86) P.hits.push(['thud', u - 4.86]);
  }
  // He hides behind what he has: one pole. The other lies where it fell. It is quiet.
  function surrender(u, t) {
    P.pinned = 'none';
    P.free = { u: 9 + u };
    const cover = up(u, 0.03, 0.36) + 0.1 * beat(u, 0.3, 0.4, 0.41, 0.54),
      glance = beat(u, 1.12, 1.3, 1.38, 1.46),
      dip = 0.5 * up(u, 1.98, 0.2) + 0.5 * up(u, 2.34, 0.22),
      over = up(u, 2.46, 0.3),
      low = up(u, 2.98, 0.72),
      hide = min(1, cover) * (1 - 0.32 * glance) * (1 - 0.72 * over) * (1 - low),
      bout = max(
        beat(u, 0.42, 0.48, 0.66, 0.82),
        0.7 * beat(u, 0.94, 0.98, 1.03, 1.12),
        beat(u, 1.48, 1.53, 1.68, 1.86),
        0.45 * beat(u, 2.2, 2.25, 2.3, 2.38),
        0.4 * beat(u, 2.76, 2.8, 2.86, 2.96),
      ),
      shake = (lag) => bout * sin((u - lag) * 63),
      tr = 0.035 * shake(0.04);
    // Between two shivers he draws breath and rises a little; before he goes into hiding he starts up, then sinks behind the pole.
    const breath = beat(u, 0.72, 0.9, 0.92, 1.02) + beat(u, 1.7, 1.94, 2.12, 2.26) + 0.8 * over * (1 - low),
      peek = max(0.4 * glance, over);
    // He shivers in short bouts and holds his breath between them; the shoe trembles a moment later than he does, the lever rattles along.
    // The face turns away in its yoke, into the crook of the arm; the shoe lies flat before it.
    P.hy = SIT;
    P.hx = 0.3;
    P.rz = 0.022 * shake(0) + 0.05 * hide;
    P.hy += 0.2 * beat(u, 0, 0.12, 0.14, 0.42) + 0.17 * breath;
    P.sx = 0.08 * beat(u, 0.2, 0.34, 0.36, 0.5);
    P.sz = 0.024 * shake(0.02);
    P.sy = -0.95 * hide;
    P.bp = 0.14 * hide + 0.12 * low;
    P.rx = 0.08 * hide;
    to(
      0,
      1,
      mix(2.0, 0.5 + 0.1 * over, cover) - tr,
      mix(0.4, 0.86 + 0.12 * breath * (1 - dip), cover) - 0.42 * dip,
      mix(1.6, 1.95, cover) + tr * 2,
      PI / 2,
      -0.35 * cover,
      0,
      0,
    );
    P.loosen = min(1, cover) * (1 - low);
    to(0, low, 1.7, 0, 2.4, 0, -0.2);
    P.air0 = 1 - low;
    P.y0 += 0.4 * sin(PI * clamp01(cover)) * (1 - low) + 0.45 * sin(PI * low);
    F.mood = u < 1.0 ? 'blink' : (low > 0.3 && low < 0.9) || (u > 1.44 && u < 1.95) ? 'blink' : 'shock';
    F.brow = 1;
    F.x = 0.6 * peek * (1 - low);
    F.y = 0.2 * peek - 0.7 * low;
    P.lever = -0.1 + 0.09 * shake(0.05);
  }
  // Mended with a borrowed bolt. He combs the grass: whatever would hurt a foot jumps to his pole, and goes into the crate.
  const PAT = 1.12,
    CRATE = [4.4, 1.0],
    HANG = [
      [
        [-0.32, -WIDE[0] * 0.85, 0.15],
        [0, 0, 1],
      ],
      [
        [0.42, -WIDE[2] * 2.4, 0.2],
        [1, 0, 0],
      ],
      [
        [0.1, -WIDE[4] * 0.85, -0.45],
        [0, 0, 1],
      ],
    ]; // the pieces hang from the sole by one edge
  function helps(u, t) {
    P.pinned = 'spare';
    const n = D.helps,
      sweep = u < 2.35 ? sin(((u - 0.3) / 2.05) * PI * 3) * up(u, 0, 0.35) * (1 - up(u, 2.0, 0.35)) : 0,
      go = up(u, 2.35, 0.5) * (1 - up(u, 4.3, 0.5)),
      drop = 3.15,
      nod = beat(u, 3.3, 3.45, 4.1, 4.3);
    // He stands on the outer pole and leans over it, the face hangs clear of that arm.
    P.hx = -1.35 + 1.15 * go;
    P.hz = 0.35;
    P.hy = HUB - 0.5 - 0.1 * abs(sweep) + 0.1 * go;
    P.rz = 0.1 - 0.05 * go + 0.04 * sweep;
    P.rx = 0.12;
    P.sz = 0.3 - 0.12 * go - 0.05 * sweep;
    P.sx = -0.1;
    P.ry = 0.05 + 0.1 * go;
    put(0, 2.85, 0, 0);
    const pat = beat(u, 3.86, 3.98, 4.0, 4.08) * 0.6 + beat(u, 4.08, 4.2, 4.26, 4.42),
      bob = 0.12 * beat(u, drop - 0.12, drop - 0.03, drop, drop + 0.15) + PAT * pat,
      full = up(u, 0.75, 0.3) * (1 - up(u, drop, 0.2));
    put(
      1,
      mix(2.3 + 0.45 * sweep, CRATE[0] - 0.05, go),
      mix(0.85 + 0.65 * full, 2.15 - bob, go) + 0.4 * sin(PI * go),
      mix(1.75 + 0.2 * cos((u * 10 * PI) / n), CRATE[1], go),
      0,
      0,
      0.0,
      0,
    );
    P.air1 = 1;
    P.p1 = -0.16 * (1 - go);
    P.r1 = -0.1 * sweep;
    P.lever =
      u > drop - 0.06 && u < 4.2
        ? mix(0.55, -0.75, back((u - drop + 0.06) / 0.12))
        : u >= 4.2
          ? mix(-0.75, 0.55, back((u - 4.2) / 0.12))
          : 0.55;
    P.hum = 0.42 * (1 - go) * up(u, 0.1, 0.2) * (1 - up(u, n - 0.3, 0.25)) * (1 - 0.6 * full);
    P.only = 1;
    P.grass = [2.3, 1.85];
    P.crate = CRATE;
    [
      [0, 0.62, 2.8, 1.6],
      [2, 1.15, 1.8, 2.0],
      [4, 1.72, 2.6, 2.3],
    ].forEach(([i, a, x, z], j) => {
      P.loot[i] = { kind: 'help', u, a, x, z, j, drop: drop + j * 0.06 };
      if (u > a + 0.22) P.hits.push(['clink' + i, u - a - 0.22, i]);
      if (u > drop + 0.22 + j * 0.06) P.hits.push(['in' + i, u - drop - 0.22 - j * 0.06, i]);
    });
    [
      [3, -0.3, 0.3],
      [5, 0.1, -0.08],
    ].forEach(([i, x, z]) => (P.loot[i] = { kind: 'kept', x, z })); // what he found before
    F.x = mix(0.55 + 0.25 * sweep, 0.9 - 0.6 * nod, go);
    F.y = -0.7 + 1.0 * nod;
    P.sy = mix(0.35, 0.5 - 0.35 * nod, go) + 0.06 * sweep;
    P.bp = 0.16 * (1 - nod) + 0.14 * nod * sin(u * 16);
    F.mood = nod > 0.4 ? 'haha' : go > 0.5 ? 'smug' : 'chuckle';
    F.brow = 0.5;
  }
  // The pull goes wild: his arch claps shut round his own face, hums, glows... and everything lets go of everything.
  const POP = 1.24,
    STEP = [0.34, 0.52, 0.7, 0.86];
  function die(u, t) {
    const clasp = ease(u / 0.18),
      k = min(u, POP),
      hold = up(u, 0.98, 0.05);
    let grow = 0,
      jolt = 0;
    STEP.forEach((a) => {
      grow += back((k - a) / 0.09) * (k > a ? 0.25 : 0);
      jolt += k > a ? ring(k - a, 46, 11) : 0;
    });
    const s = sin(k * 80) * grow * (1 - hold);
    P.hy = mix(HUB, SIT + 0.05, clasp) + 1.42 * grow + 0.1 * jolt;
    P.hx = 0.05 * sin(k * 67) * grow * (1 - hold);
    P.hz = -0.15 * grow;
    P.rz = 0.05 * s;
    P.sz = P.sx = 0;
    P.bp = 0.12 * jolt + 0.05 * s - 0.1 * grow;
    P.lever = 0.55 + (1.1 * jolt + 0.5 * s) * (1 - hold) - 0.55 * hold;
    P.hang = 1;
    for (const i of [0, 1]) put(i, mix(RAD, 2.35 - 0.5 * grow, clasp), 0, mix(0, 1.1 - 0.4 * grow, clasp), 0, 0);
    P.hum = 1 - grow;
    P.buzz = 1 - hold;
    P.cracks = clasp * grow * 4 + 0.001;
    F.mood = u > POP ? 'ko' : 'shock';
    F.brow = 1;
    F.glow = grow;
    F.y = 0.5 * hold;
    if (u > 0.16) P.hits.push(['clap', u - 0.16]);
    STEP.forEach((a, i) => u > a && P.hits.push(['crack' + i, u - a, i]));
    if (u > POP) {
      P.burst = u - POP;
      P.hits.push(['pop', u - POP]);
      P.hum = 0;
      P.cracks = 0;
      F.glow = 0.6 * exp(-P.burst * 5);
      P.pinned = 'fly';
    }
  }

  // ---- numbers into joints. World = the space of `all`.
  const e = new T.Euler(),
    v = V(),
    w = V(),
    one = V(1, 1, 1),
    q = Q(),
    q2 = Q(),
    Hub = M4(),
    Inv = M4(),
    A = M4(),
    B = M4(),
    C = M4(),
    hubQ = Q(),
    hub = V(),
    ankle = V(),
    feet = [Q(), Q()];
  // The box round everything that hangs on a joint: nothing may sink below the floor.
  const BOX = {};
  for (const n in J) {
    if (n === 'all') continue;
    const b = new T.Box3(),
      m = M4(),
      walk = (o, up1) => {
        for (const c of o.children) {
          m.copy(up1);
          if (c.isMesh && !c.isInstancedMesh) {
            c.geometry.computeBoundingBox();
            b.union(c.geometry.boundingBox.clone().applyMatrix4(up1));
          } else if (c.name in J) {
            c.updateMatrix();
            walk(c, up1.clone().multiply(c.matrix));
          }
        }
      };
    walk(J[n], M4());
    BOX[n] = [0, 1, 2, 3, 4, 5, 6, 7].map((i) =>
      V(i & 1 ? b.min.x : b.max.x, i & 2 ? b.min.y : b.max.y, i & 4 ? b.min.z : b.max.z),
    );
  }
  const boxLow = (n) => {
    let l = 9;
    const j = J[n];
    for (const c of BOX[n]) l = min(l, v.copy(c).applyQuaternion(j.quaternion).y);
    return l + j.position.y;
  };
  // Lying on a corner he rests on what is really there, not on the corner of a box that his clipped edges do not fill.
  const CORNERS = (() => {
    const all = [],
      out = new Set();
    for (const c of J.block.children)
      if (c.isMesh && !c.isInstancedMesh) {
        c.updateMatrix();
        const p = c.geometry.attributes.position;
        for (let i = 0; i < p.count; i++) all.push(V().fromBufferAttribute(p, i).applyMatrix4(c.matrix));
      }
    for (let a = 0; a < 24; a++)
      for (const z of [-0.5, 0, 0.5]) {
        v.set(cos((a * PI) / 12), sin((a * PI) / 12), z);
        let far = -99,
          best;
        for (const p of all) {
          const d = p.dot(v);
          if (d > far) {
            far = d;
            best = p;
          }
        }
        if (best) out.add(best);
      }
    return [...out];
  })();
  const blockLow = () => {
    if (!P.tip || !CORNERS.length) return boxLow('block');
    let l = 9;
    for (const c of CORNERS) l = min(l, v.copy(c).applyQuaternion(J.block.quaternion).y);
    return l + J.block.position.y;
  };
  const set = (name, m) => {
      const j = J[name];
      m.decompose(j.position, j.quaternion, j.scale);
      j.scale.set(1, 1, 1);
    },
    T3 = (x, y, z) => M4().makeTranslation(x, y, z),
    show = (name, on) => (J[name].visible = !!on);
  const KNEE = V(...UPPER, 0),
    WRIST = V(...LOWER, 0),
    UNDER = [-1, 1].flatMap((x) =>
      [-1, 1].flatMap((z) => [0, 0.55].map((y) => V(x * SHOE[0] * (y ? 0.95 : 1), y, z * SHOE[1] * (y ? 0.95 : 1)))),
    );
  const lowest = (qq) => {
    let l = 9;
    for (const p of UNDER) l = min(l, v.copy(p).applyQuaternion(qq).y);
    return l;
  };
  function reach(i) {
    // Ankle in the plane of the arm: a = turn on the drum, then shoulder and elbow bend in it like a crab's leg.
    const s = sides[i];
    v.copy(ankle).applyMatrix4(Inv);
    const x = s * v.x - SHOULDER,
      rho = hypot(v.y, v.z),
      a = atan2(-v.z, -v.y),
      d = max(1.25, min(FAR, hypot(x, rho))),
      f = atan2(-rho, x),
      k = f + acos(max(-1, min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)))),
      l = atan2(d * sin(f) - L1 * sin(k), d * cos(f) - L1 * cos(k));
    let c = l - A2;
    if (c < -PI) c += 2 * PI;
    if (c > PI) c -= 2 * PI;
    return { a, b: k - A1, c };
  }
  function arm(i, { a, b, c }) {
    const s = sides[i],
      n = NAMES[i];
    A.copy(Hub)
      .multiply(B.makeTranslation(s * SHOULDER, 0, 0))
      .multiply(B.makeRotationX(a));
    set('collar' + n, A);
    C.copy(A).multiply(B.makeRotationZ(s * b));
    set('upper' + n, C);
    v.set(s * KNEE.x * cos(b) - s * KNEE.y * sin(b), KNEE.x * sin(b) + KNEE.y * cos(b), 0);
    A.multiply(B.makeTranslation(v.x, v.y, 0)).multiply(B.makeRotationZ(s * c));
    set('lower' + n, A);
  }
  const wristOf = (i) =>
    v
      .set(sides[i] * WRIST.x, WRIST.y, 0)
      .applyMatrix4(B.compose(J['lower' + NAMES[i]].position, J['lower' + NAMES[i]].quaternion, one));
  function shoe(i, qq) {
    const f = J['foot' + NAMES[i]];
    wristOf(i);
    f.quaternion.copy(qq);
    f.position.copy(v).sub(w.set(0, ANKLE, 0).applyQuaternion(qq));
  }
  // Where his shoes lie when the floor holds them fast (Wrong pole!): nail = 1 keeps them there, whatever the rest of him does.
  const NAIL = [0, 1].map(() => ({ at: V(0, 1, 0), q: Q() }));
  const setHub = () => {
    Hub.compose(hub, hubQ, one);
    Inv.copy(Hub).invert();
  };

  function hang(k) {
    // The yoke hangs from its ball: straight down in the world, or fast in the hub when he lies on his back.
    v.set(0, BALL, 0).applyMatrix4(Hub);
    q.setFromEuler(e.set(P.sx + k * g.sx.x, P.ry + P.sy, P.sz + k * g.sz.x, 'YXZ'));
    q2.copy(hubQ).multiply(q.clone().premultiply(Q().setFromAxisAngle(Y, -P.ry)));
    q.slerp(q2, 1 - P.hang);
    J.yoke.position.copy(v);
    J.yoke.quaternion.copy(q);
    J.block.position.copy(v).add(w.set(0, BLOCK - HUB - BALL, 0).applyQuaternion(q));
    J.block.quaternion.copy(q).multiply(q2.setFromAxisAngle(X, P.bp + k * g.bp.x));
  }
  function apply() {
    const t = P.t,
      calm = P.calm,
      bz = P.buzz * calm,
      k = quiet ? 0 : 1,
      still = P.burst !== null ? 0 : 1;
    hub.set(P.hx + 0.012 * bz * sin(t * 97), P.hy + k * g.hy.x + 0.014 * bz * sin(t * 83), P.hz);
    hubQ.setFromEuler(e.set(P.rx + k * g.rx.x, P.ry, P.rz + k * g.rz.x + 0.006 * bz * sin(t * 89), 'YXZ'));
    setHub();
    hang(k);
    const under = blockLow();
    if (under < 0) {
      hub.y -= under;
      setHub();
      hang(k);
    }
    // Where the ankles want to be; planted ones pull him down when he asks too much.
    const goal = [V(), V()],
      sole = [P.free ? 0 : 1, 1];
    for (let round = 0; round < 4; round++) {
      let moved = false;
      for (let i = 0; i < 2; i++) {
        if (i && P.free) continue;
        const s = sides[i],
          loose = P['l' + i];
        q.setFromEuler(e.set(P['p' + i], P['q' + i], P['r' + i], 'YXZ'));
        goal[i].set(0, ANKLE, 0).applyQuaternion(q);
        const low = lowest(q);
        const air = clamp01(P['air' + i]);
        goal[i].x = goal[i].x * (1 - air) + s * P['w' + i];
        goal[i].z = goal[i].z * (1 - air) + P['z' + i];
        goal[i].y = mix(goal[i].y - low + P['y' + i], P['y' + i] + ANKLE, max(loose, air));
        feet[i].copy(q);
        if (loose > 0.5) continue;
        const give = max(0, P['y' + i] - 0.02) * 2.5 + loose * 4; // the higher the sole, the less it holds him
        w.set(s * SHOULDER, 0, 0).applyMatrix4(Hub);
        const d = w.distanceTo(goal[i]),
          o = d - FAR + 0.01 - give;
        if (o > 0) {
          v.subVectors(goal[i], w).multiplyScalar(o / d);
          hub.x += v.x * 0.5;
          hub.z += v.z * 0.5;
          hub.y += v.y * 1.05;
          moved = true;
        }
      }
      if (!moved) break;
      setHub();
      hang(k);
      const deep = blockLow();
      if (deep < 0) {
        hub.y -= deep;
        setHub();
        hang(k);
      }
    }
    // A shoe that the floor holds does not give way: at the end of the arm the body stops, not the shoe.
    for (let round = 0; round < 3; round++)
      for (let i = 0; i < 2; i++)
        if (P['nail' + i] > 0) {
          w.set(sides[i] * SHOULDER, 0, 0).applyMatrix4(Hub);
          v.subVectors(NAIL[i].at, w);
          const o = v.length() - FAR + 0.01;
          if (o > 0) {
            v.y = 0;
            hub.addScaledVector(v.normalize(), o * 1.1 * P['nail' + i]);
            setHub();
            hang(k);
          }
        }
    J.hub.position.copy(hub);
    J.hub.quaternion.copy(hubQ);
    const beat1 = P.hum > 0.4 ? 0.3 : 0.7,
      turn = clickKey(t, { every: beat1 });
    if (k && beat1 !== keyBeat) {
      const o = keyWas - turn;
      keyOff = o - 2 * PI * Math.round(o / (2 * PI));
      keyBeat = beat1;
    }
    J.key.rotation.z = keyWas = turn + k * keyOff;
    J.lever.rotation.x = P.lever + k * g.lever.x;
    for (let i = 0; i < 2; i++) {
      if (i && P.free) continue;
      const n = NAMES[i],
        loose = P['l' + i],
        nail = P['nail' + i];
      if (nail > 0) {
        goal[i].lerp(NAIL[i].at, nail);
        goal[i].y += 0.6 * sin(PI * nail);
      }
      for (let round = 0; round < 3; round++) {
        ankle.copy(goal[i]);
        arm(i, reach(i));
        q.copy(feet[i]);
        const own = J['lower' + n].quaternion;
        if (loose > 0) {
          q2.setFromEuler(e.set(P['p' + i] * 0.6, 0, 0));
          q.slerp(q2.premultiply(own), loose);
        }
        const bent = q.angleTo(own);
        const bow = 1.15 + 0.3 * P.loosen,
          n1 = P['nail' + i];
        if (bent > bow && !P.fix) q.slerp(own, (1 - bow / bent) * max(clamp01(P['y' + i] / 0.3), clamp01(loose * 2)));
        if (n1 > 0) {
          q.slerp(NAIL[i].q, n1);
          if (n1 > 0.99) break;
        } // the ball lets go no further
        const f = shoeLow(i, q);
        if (f < 0 && loose + (P['air' + i] ? 1 : 0) > 0) goal[i].y -= f;
        else break;
      }
      shoe(i, q);
    }
    if (P.free) broken();
    pins();
    if (P.burst !== null) shards(P.burst);
    for (let i = 0; i < THINGS.length; i++) thing(i, P.loot[i]);
    light(t);
    prop('crate', P.crate);
    me.grass.visible = !!P.grass;
    if (P.grass) me.grass.position.set(P.grass[0], 0, P.grass[1]);
    rings(t, calm);
    live.dizzy = P.dizzy;
    const face = me.face;
    if (face) {
      face.express(F.mood);
      face.look?.(max(-1, min(1, F.x)), max(-1, min(1, F.y)));
      face.brow = F.brow;
      face.glow = F.glow;
      face.flash = clamp01(S.flash ?? 0);
      face.reduce = !!S.reduce;
    }
    const flash = me.paint?.shared?.uFlash;
    if (flash) flash.value = clamp01(S.flash ?? 0) * (S.reduce ? 0.02 : 0.1);
  }
  const shoeLow = (i, qq) => {
    wristOf(i);
    const y = v.y;
    w.set(0, ANKLE, 0).applyQuaternion(qq);
    const dy = w.y;
    return y - dy + lowest(qq);
  };
  const prop = (name, at) => {
    show(name, at);
    if (at) J[name].position.set(at[0], 0, at[1]);
  };
  // Six rings, three to a pole, running up into the sole.
  const ringM = M4(),
    dark = new T.Color();
  function rings(t, calm) {
    const h = me.hum,
      on = P.hum > 0.02;
    h.visible = on;
    if (!on) return;
    for (let i = 0; i < 2; i++)
      for (let k = 0; k < 3; k++) {
        const u = (((t * 1.5 + k / 3) % 1) + 1) % 1,
          f = J['foot' + NAMES[i]];
        const dir = P.lever > 0 ? 1 - u : u,
          d = 0.06 + dir * 0.85,
          r = 0.72 + 0.55 * dir;
        w.set(0, -1, 0).applyQuaternion(f.quaternion);
        const down = f.position.y + w.y * d;
        v.set(0, down < 0.03 ? 0.05 + 0.9 * (1 - dir) : -d, 0); // on the floor they climb round the shoe instead
        ringM
          .compose(f.position, f.quaternion, one)
          .multiply(B.makeTranslation(v.x, v.y, 0))
          .multiply(B.makeRotationX(PI / 2))
          .multiply(B.makeScale(down < 0.03 ? 1.05 + 0.5 * dir : r, down < 0.03 ? 1.05 + 0.5 * dir : r, 1));
        if ((i && P.free) || (P.only ?? i) !== i) ringM.makeScale(0, 0, 0);
        h.setMatrixAt(i * 3 + k, ringM);
        h.setColorAt(i * 3 + k, dark.setScalar(P.hum * sin(PI * u) * 0.75));
      }
    h.instanceMatrix.needsUpdate = true;
    h.instanceColor.needsUpdate = true;
  }

  // Light breaks out of one seam after the other.
  function light(t) {
    const h = me.cracks;
    h.visible = P.cracks > 0.05;
    if (!h.visible) return;
    const order = [0, 0, 1, 1, 2, 2, 2, 3];
    h.userData.seams.forEach(([n, m], i) => {
      const j = J[n],
        on = clamp01(P.cracks - order[i]);
      h.setMatrixAt(i, ringM.compose(j.position, j.quaternion, one).multiply(m));
      h.setColorAt(i, dark.setScalar(on * (0.8 + 0.2 * sin(t * 70 + i))));
    });
    h.instanceMatrix.needsUpdate = true;
    h.instanceColor.needsUpdate = true;
  }

  // ---- pieces
  const spotOf = ([n, at, out, spin = 0]) => {
      q.setFromUnitVectors(Y, w.set(...out).normalize());
      return { n, m: M4().compose(V(...at), q.clone().multiply(Q().setFromAxisAngle(Y, spin)), one) };
    },
    SPOT = LOOT.map((l) => spotOf(l.on)),
    EDGE = spotOf(['block', [0.35, 1.3, 1.15], [0, 1, 0], 0.5]),
    pos = V(),
    quat = Q(),
    at0 = V(),
    q0 = Q(),
    size = V();
  const stick = (s, more = 0) => {
    const j = J[s.n];
    A.compose(j.position, j.quaternion, one).multiply(s.m);
    if (more) A.multiply(B.makeRotationY(more));
    A.decompose(pos, quat, size);
  };
  const place = (i, p, qq, k = 1) => {
    const j = J['p' + i];
    j.visible = k > 0.02;
    j.position.copy(p);
    j.quaternion.copy(qq);
    j.scale.setScalar(max(0.02, k));
    if (j.visible && p.y < 1.2) {
      const l = boxLow('p' + i);
      if (l < 0) j.position.y -= l;
    }
  };
  const lie = (l) => {
    at0.set(l.at[0], 0, l.at[1]);
    q0.setFromAxisAngle(Y, l.at[2]);
  };
  // Free flight with bounces: height after u seconds, floor at 0.
  const bounce = (y, vy, u, b = 0.42) => {
    let T0 = (vy + sqrt(vy * vy + 2 * G * y)) / G;
    if (u < T0) return y + vy * u - 0.5 * G * u * u;
    u -= T0;
    let vv = (G * T0 - vy) * b;
    for (let n = 0; n < 5; n++) {
      T0 = (2 * vv) / G;
      if (u < T0) return vv * u - 0.5 * G * u * u;
      u -= T0;
      vv *= b;
    }
    return 0;
  };
  function thing(i, s) {
    show('p' + i, s);
    if (!s) return;
    const l = LOOT[i],
      t = P.t;
    if (s.kind === 'pull') {
      // It works its way out of the ground, trembles, is dragged, leaps. Pulled harder the nearer it is.
      const w0 = s.w,
        born = -0.55 + 0.075 * ((i * 7) % 10),
        grow = clamp01((w0 - born) / 0.12);
      lie({ at: [l.at[0], l.at[1], l.at[2]] });
      at0.set(l.at[0], 0, l.at[1]);
      q0.setFromAxisAngle(Y, l.at[2]);
      const yank = 0.22 * up(w0, 0.46, 0.12) + 0.34 * up(w0, 0.9, 0.12) + 0.4 * up(w0, 1.34, 0.14),
        hop0 = 0.16 * beat(w0, 0.46, 0.52, 0.52, 0.6) + 0.24 * beat(w0, 0.9, 0.96, 0.96, 1.05),
        off = hypot(l.at[0], l.at[1]);
      at0.x -= (yank * l.at[0]) / off;
      at0.z -= (yank * l.at[1]) / off;
      const near = clamp01((w0 - 0.3) / (l.go - 0.3)),
        sh = near * near,
        j = P.calm * sh;
      at0.y = bounce(0, 5, max(0, w0 - born), 0.35) + 0.1 * j * abs(sin(t * 61 + i)) + hop0;
      at0.x += 0.05 * j * sin(t * 73 + i * 2);
      at0.z += 0.05 * j * cos(t * 67 + i);
      q0.multiply(
        q2.setFromEuler(e.set(0.16 * j * sin(t * 59 + i), 0.3 * j * sin(t * 31 + i), 0.16 * j * cos(t * 63 + i))),
      );
      const u = clamp01((w0 - l.go) / FLY),
        k2 = 1 - (1 - u ** 1.7) ** 0.6,
        after = w0 - l.go - FLY;
      stick(SPOT[i], 0.5 * ring(after, 44, 7));
      if (after >= 0) {
        jingle(i);
        return place(i, pos, quat);
      }
      const leap = ease((k2 - 0.3) / 0.7);
      w.copy(at0).lerp(pos, k2);
      if (i === 4) {
        const k = ease(u / 0.55);
        w.copy(at0).lerp(pos, u ** 1.7);
        w.y = mix(at0.y, pos.y + 0.6, k) - 0.6 * u ** 5;
      } else w.y = mix(at0.y, pos.y, leap ** 1.4) + 0.35 * sin(PI * leap);
      /* the one for his head comes from above, past the face */ q0.slerp(quat, ease((k2 - 0.25) / 0.75));
      q0.multiply(q2.setFromAxisAngle(X, i === 4 || i === 3 ? 0 : 0));
      place(i, w, q0, grow);
    } else if (s.kind === 'stuck') {
      stick(SPOT[i]);
      const d = s.shake * P.calm;
      pos.x += 0.03 * d * sin(t * 91 + i);
      pos.y += 0.03 * d * sin(t * 87 + i * 3);
      w.set(0, 0.1 * d, 0).applyQuaternion(quat);
      pos.add(w);
      place(i, pos, quat);
    } else if (s.kind === 'shot' || s.kind === 'bonk') {
      // Out of the poles, which stand wide: half of it crosses before him, the rest goes straight or out. One goes the wrong way.
      const u = max(0, s.u - 0.004 * i),
        M = LAUNCH[i];
      if (!M) return show('p' + i, false);
      pos.setFromMatrixPosition(M);
      quat.setFromRotationMatrix(M);
      if (i === 4) {
        if (s.kind === 'shot') {
          const y = pos.y + 34 * u - 0.5 * G * u * u;
          pos.y = y;
          quat.multiply(q2.setFromEuler(e.set(u * 13, u * 9, 0)));
          return place(4, pos, quat, u > 0.35 ? 0 : 1);
        }
        const c = s.u - BONK;
        stick(SPOT[4], 0.7 * ring(c, 30, 4));
        w.copy(pos);
        q0.copy(quat);
        stick(EDGE);
        if (c < 0) {
          const g1 = min(HOP, c + HOP),
            n = max(0, g1) / HOP;
          at0.set(0, 1.62, 0.25).applyMatrix4(Hub);
          const vy = (pos.y - at0.y + 0.5 * G * HOP * HOP) / HOP;
          const out = 1 - (1 - n) ** 1.6;
          pos.x = mix(at0.x, pos.x, out);
          pos.z = mix(at0.z, pos.z, out);
          /* clear of the hub before it drops past it */ pos.y =
            g1 < 0 ? at0.y - g1 * (15 - 13 * g1) : at0.y + vy * g1 - 0.5 * G * g1 * g1;
          quat.copy(q0).multiply(q2.setFromEuler(e.set(c * 14, c * 5, 0)));
          return place(4, pos, quat, 1);
        }
        // It springs off his head to the other side and lies there, as if nothing had happened.
        pos.setFromMatrixPosition(LAUNCH.bonk);
        quat.setFromRotationMatrix(LAUNCH.bonk);
        const out = 1 - exp(-c * 2.4);
        pos.x += 2.9 * out;
        pos.z += 2.4 * out;
        pos.y = bounce(pos.y, 7, c, 0.4);
        q0.setFromAxisAngle(Y, 1.1);
        quat.slerp(q0, clamp01(c / 1.3)).multiply(q2.setFromAxisAngle(X, 9 * c * (1 - clamp01(c / 1.3))));
        return place(4, pos, quat, 1 - up(s.u, D.after - 0.25, 0.2));
      }
      const a = Math.sign(pos.x) * [-0.24, -0.2, 0.08, -0.4, 0, 0.22, 0.6, 0.12][i],
        along = pos.x * sin(a) + pos.z * cos(a),
        end = 9.2 + 1.5 * ((i * 0.37) % 1),
        far = sqrt(max(0, end * end - pos.x * pos.x - pos.z * pos.z + along * along)) - along,
        fast = 0.7 * far,
        run1 = fast * (1 - exp((-u * 42) / fast)) + 0.3 * far * (1 - (1 - clamp01(u / 1.2)) ** 2.4),
        y0 = pos.y;
      /* a hard shot, then it skitters out within 5 m of him */ pos.x += sin(a) * run1;
      pos.z += cos(a) * run1;
      pos.y = bounce(y0, i === 6 ? 9 : 3 + 3 * ((i * 0.61) % 1), u, 0.45);
      const tumble = 5 * (1 - exp(-u * 2.4));
      q0.setFromAxisAngle(Y, l.at[2] + i);
      quat.slerp(q0, clamp01(u * 1.3));
      if (u < 0.75) quat.multiply(q2.setFromAxisAngle(X, tumble * (1 - clamp01(u / 0.75)) * 2));
      if (pos.y < 0.3 && u < 0.75) pos.y += WIDE[i] * 0.8 * (1 - u / 0.75);
      place(i, pos, quat, 1 - up(u, 1.9, 0.3));
    } else if (s.kind === 'held') {
      stick(spotOf(s.on));
      place(i, pos, quat, s.size);
    } else if (s.kind === 'snub') {
      // The nut of the second beat: a hop towards him, a moment of hope, then it turns on its edge and rolls away.
      const u = s.u - 1.3,
        hop1 = 0.35 * sin(PI * clamp01((u - 0.15) / 0.22)) + 0.2 * sin(PI * clamp01((u - 0.5) / 0.18)),
        k = up(u, 0.15, 0.55) * 0.5,
        tip = up(u, 0.85, 0.2),
        roll = max(0, u - 1.0),
        d = 1.5 * roll * roll + 0.6 * roll,
        r = WIDE[4] * 0.93;
      if (u < 0) {
        at0.set(1.0, 0, 5.2);
        return place(4, at0, q0.setFromAxisAngle(Y, 0.4), up(s.u, 0.0, 0.1));
      }
      at0.set(1.0 + 0.85 * d, hop1 + r * tip * 1.0, 5.2 - k + 0.35 * d);
      q0.setFromAxisAngle(Y, 0.4).slerp(q2.setFromAxisAngle(Y, -0.39).multiply(quat.setFromAxisAngle(X, PI / 2)), tip);
      if (tip > 0.99) q0.multiply(q2.setFromAxisAngle(Y, (d * 0.92) / r));
      w.set(0, -0.13 * tip, 0).applyQuaternion(q0);
      at0.add(w);
      place(4, at0, q0, 1 - up(u, 2.5, 0.3));
    } else if (s.kind === 'help') {
      const T1 = s.a,
        T2 = T1 + 0.22,
        sp = spotOf(['footL', ...HANG[s.j], 0]);
      at0.set(s.x, 0.06, s.z);
      q0.setFromEuler(e.set(0.2, s.j * 2, 0));
      const c = s.u - s.drop;
      if (s.u < T1) {
        const j = up(s.u, T1 - 0.3, 0.3);
        at0.y += 0.12 * j * abs(sin(t * 50));
        return place(i, at0, q0, up(s.u, T1 - 0.34, 0.14));
      } // it shows up when the sweep parts the grass
      stick(sp, 0.5 * ring(s.u - T2, 44, 7));
      if (s.u < T2) {
        const k = 1 - (1 - clamp01((s.u - T1) / 0.22) ** 1.7) ** 0.6;
        return place(i, at0.lerp(pos, k), q0.slerp(quat, k), 1);
      }
      if (c < 0) return place(i, pos, quat);
      at0.set(CRATE[0] + [-0.1, 0.3, -0.3][s.j], 0.2, CRATE[1] + (s.j % 2) * 0.3 - 0.1);
      w.copy(pos);
      w.lerp(at0, clamp01(c / 0.22));
      w.y = max(at0.y, pos.y - 0.5 * 50 * c * c) + 0.12 * abs(sin(min(PI, max(0, c - 0.22) * 16)));
      quat.slerp(q0, clamp01(c / 0.22));
      place(i, w, quat, s.u < 4.23 ? 1 : 0); // gone among the others while the shoe pats the lot down
    } else if (s.kind === 'kept') {
      at0.set(CRATE[0] + s.x, i === 5 ? 0.42 : 0.2, CRATE[1] + s.z);
      place(i, at0, q0.setFromEuler(e.set(i === 5 ? 0.25 : 0, i, i === 5 ? 0.2 : 0)));
    }
  }
  const jingle = (i) => {
    const j = (P.jingle ?? 0) * P.calm;
    if (j > 0) {
      quat.multiply(q2.setFromAxisAngle(Y, 0.25 * j * sin(P.t * 41 + i * 2)));
      w.set(0, 0.05 * j * abs(sin(P.t * 39 + i * 1.7)), 0).applyQuaternion(quat);
      pos.add(w);
    }
  };

  // ---- pin, spare bolt, wandering screw
  function pins() {
    show('pin', P.pinned !== 'spare');
    show('spare', P.pinned === 'spare');
    const u = J.upperL;
    for (const n of ['pin', 'spare']) {
      J[n].position.copy(u.position);
      J[n].quaternion.copy(u.quaternion);
    }
    if (P.pinned === 'none') {
      const c = P.pin?.u ?? 9,
        L = LAUNCH.pin;
      pos.setFromMatrixPosition(L);
      quat.setFromRotationMatrix(L);
      if (LAUNCH.torn && c < 0.5) {
        const o = 1 - ease(c / 0.5);
        pos.lerp(v.setFromMatrixPosition(LAUNCH.torn.pin), o);
        quat.slerp(q0.setFromRotationMatrix(LAUNCH.torn.pin), o);
      }
      const f = 1 - exp(-c * 2.6);
      pos.x += 1.9 * f;
      pos.z += 4.3 * f;
      const T1 = clamp01(c / 1.1);
      pos.y = bounce(pos.y - 0.33, 7, c, 0.36) + 0.33;
      q0.setFromAxisAngle(Y, 0.9 + 0.25 * ring(c - 1.1, 12, 4));
      quat.slerp(q0, T1).multiply(q2.setFromAxisAngle(X, 11 * (1 - T1) * c));
      J.pin.position.copy(pos);
      J.pin.quaternion.copy(quat);
      const low = boxLow('pin');
      if (low < 0) J.pin.position.y -= low;
    }
    A.compose(J.block.position, J.block.quaternion, one).multiply(
      B.makeTranslation(LOOSE[0], LOOSE[1] - BLOCK, LOOSE[2]),
    );
    const s = P.screw;
    if (s) {
      const turn = -s.out * 14,
        off = 0.5 * s.out;
      A.multiply(B.makeTranslation(0, 0, off * (1 - s.home * s.push))).multiply(B.makeRotationZ(turn * (1 - s.push)));
      A.decompose(pos, quat, size);
      const f = J.footL,
        k = s.jump ** 1.8 * (1 - s.home);
      if (k > 0) {
        w.set(0.05, -0.02, 0.1).applyQuaternion(f.quaternion).add(f.position);
        q0.copy(f.quaternion)
          .multiply(q2.setFromUnitVectors(Z, v.set(0, -1, 0)))
          .multiply(q2.setFromAxisAngle(X, 0));
        pos.lerp(w, k);
        quat.slerp(q0, k);
      }
      J.screw.position.copy(pos);
      J.screw.quaternion.copy(quat);
    } else set('screw', A);
  }

  // Something long that lands on one end, d seconds after the first touch: how high is that end, how high the other? `tip` = how high the other one still is,
  // `slap` = when it comes down, `hop` = how high the first end springs.
  const arcs = (d, h) => {
    for (let n = 0; n < 3 && d >= 0; n++) {
      const T0 = 2 * sqrt((2 * h) / G);
      if (d < T0) return (G / 2) * d * (T0 - d);
      d -= T0;
      h *= 0.16;
    }
    return 0;
  };
  const clatter = (d, tip, slap, hop) => [
    arcs(d, hop),
    d < slap ? tip * (1 - max(0, d / slap) ** 1.3) : arcs(d - slap, hop * 0.35),
  ];

  // ---- the arm that came off. It is placed by its elbow; the rest follows.
  const looseArm = (elbow, qq, bend) => {
    J.lowerL.position.copy(elbow);
    J.lowerL.quaternion.copy(qq);
    J.upperL.quaternion.copy(qq).multiply(q2.setFromAxisAngle(Z, bend));
    J.upperL.position.copy(elbow).sub(w.set(KNEE.x, KNEE.y, 0).applyQuaternion(J.upperL.quaternion));
    J.collarL.position.set(SHOULDER, 0, 0).applyMatrix4(Hub);
    J.collarL.quaternion.copy(hubQ);
    shoe(1, qq);
  };
  const onFloor = () => {
    const low = min(boxLow('lowerL'), boxLow('upperL'), boxLow('footL'));
    if (low < 0) for (const n of ['lowerL', 'upperL', 'footL']) J[n].position.y -= low;
  };
  function broken() {
    const f = P.free;
    // A bar of 5.3: the shoulder end hits first and springs up, the shoe slaps down after it; then one small knock each.
    const u = f.u - 0.1,
      d = u - 0.52,
      [ha, hb] = clatter(d, 1.5, 0.09, 0.62),
      arm0 = (f.u < 9 && LAUNCH.torn?.arm) || LAUNCH.arm,
      el0 = V().setFromMatrixPosition(arm0),
      a0 = Q().setFromRotationMatrix(arm0),
      k = clamp01(u / 0.52),
      fall = k * k;
    q.copy(LIE.q).premultiply(q2.setFromAxisAngle(w.set(cos(0.35), 0, sin(0.35)), -Math.atan((hb - ha) / 5.3)));
    q.copy(a0.slerp(q, fall));
    const el1 = V().lerpVectors(el0, v.set(...LIE.at), k);
    el1.y = mix(el0.y, LIE.at[1] + 0.59 * ha + 0.41 * hb, fall) + 0.7 * sin(PI * clamp01(k * 1.15));
    // It lands with a push away from him and skids on, one way, until it is worn out.
    const skid = exp(-max(0, d) * 5) * k;
    el1.x -= 0.42 * skid;
    el1.z += 0.3 * skid;
    q.premultiply(q2.setFromAxisAngle(Y, 0.16 * skid));
    looseArm(el1, q, mix(0, LIE.bend, fall));
    if (LAUNCH.torn && f.u < 0.16)
      for (const [n, m] of LAUNCH.torn.rest) {
        const o = 1 - ease(f.u / 0.16),
          j = J[n];
        j.position.lerp(v.setFromMatrixPosition(m), o);
        j.quaternion.slerp(q0.setFromRotationMatrix(m), o);
      }
    onFloor();
  }

  // ---- toy parts. Each flies from where it was, bounces, and comes to rest on a side that can carry it: [x, z, how high its middle lies, turn].
  const REST = {
    hub: [0.6, -3.4, 0.66, [PI / 2, 0.4, 0]],
    yoke: [-2.6, 3.0, 0.32, [-PI / 2, 0, 0.6]],
    block: [0.3, 1.2, 0.98, [-PI / 2 + 0.0, 0.0, 0.0]],
    upperL: [4.0, 1.2, 0.63, [PI / 2, 0, 0.5]],
    upperR: [-4.6, 0.6, 0.63, [PI / 2, 0, 2.4]],
    lowerL: [3.4, 4.4, 0.66, [PI / 2, 0, 1.3]],
    lowerR: [-5.0, 3.4, 0.66, [-PI / 2, 0, 0.5]],
    collarL: [2.4, -2.4, 0.47, [PI / 2, 0, 1]],
    collarR: [-2.6, -2.2, 0.47, [PI / 2, 0, 2]],
    footL: [2.6, 3.0, 0, [0, 0.8, 0]],
    footR: [-1.4, 5.4, 0, [0, 2.2, 0]],
    pin: [1.5, 5.6, 0.34, [0, 1.2, 0]],
    screw: [-0.8, 4.4, 0.13, [0.25, 2.2, 0]],
  };
  // [long side in its own space, length, where on it the joint sits, how high the far end is at the first touch, how high the near end springs], and what rolls: [axis, how far it still turns]
  const LONG = {
      hub: [[1, 0, 0], 1.7, 0.5, 0.75, 0.3],
      yoke: [[1, 0, 0], 4, 0.5, 1.5, 0.45],
      block: [[1, 0, 0], 2.2, 0.5, 0.45, 0.07],
      upperL: [[0.75, -0.66, 0], 2.4, 0.12, 1.0, 0.4],
      upperR: [[-0.75, -0.66, 0], 2.4, 0.12, 0.9, 0.36],
      lowerL: [[0.12, -0.99, 0], 3.3, 0.1, 1.2, 0.42],
      lowerR: [[-0.12, -0.99, 0], 3.3, 0.1, 1.3, 0.4],
      footL: [[1, 0, 0], 1.5, 0.5, 0.55, 0.22],
      footR: [[1, 0, 0], 1.5, 0.5, 0.6, 0.18],
    },
    ROLL = { collarL: [[1, 0, 0], 1.7], collarR: [[1, 0, 0], -1.4], pin: [[0, 0, 1], 2.4] };
  function shards(u) {
    let i = 0;
    for (const n in REST) {
      const [x, z, h, r] = REST[n],
        j = J[n],
        M = LAUNCH[n + '!'];
      i++;
      pos.setFromMatrixPosition(M);
      quat.setFromRotationMatrix(M);
      const life = 0.95 + 0.1 * (i % 3),
        k = 1 - (1 - clamp01(u / life)) ** 2.2,
        vy = 8 + ((i * 5) % 7) * 1.1 + (n === 'block' ? 3 : 0),
        y0 = pos.y;
      q0.setFromEuler(e.set(...r));
      pos.x = mix(pos.x, x, k);
      pos.z = mix(pos.z, z, k);
      const L = LONG[n],
        R = ROLL[n],
        base = h + (L ? L[2] * L[3] : 0),
        land = (vy + sqrt(vy * vy + 2 * G * max(0, y0 - base))) / G,
        d = u - land,
        c = clamp01(u / land),
        q3 = Q().setFromAxisAngle(w.set(sin(i * 2), cos(i * 3), sin(i)).normalize(), (1 - c) * c * 9);
      if (L) {
        // on one end, then the other
        const [ha, hb] = clatter(d, L[3], 0.1, L[4]);
        w.set(...L[0]).applyQuaternion(q0);
        w.set(w.z, 0, -w.x).normalize();
        q0.premultiply(q2.setFromAxisAngle(w, -Math.asin(max(-1, min(1, (hb - ha) / L[1])))));
        pos.y = d < 0 ? base + max(0, y0 - base) + vy * u - 0.5 * G * u * u : h + ha * (1 - L[2]) + hb * L[2];
      } else pos.y = h + bounce(max(0, y0 - h), vy, u, 0.26);
      if (R) {
        const left = R[1] * (1 - clamp01(d / 0.95)) ** 2;
        w.set(...R[0]).applyQuaternion(q0);
        w.set(w.x, 0, w.z).normalize();
        q0.premultiply(q2.setFromAxisAngle(w, left));
        pos.x -= w.z * left * h;
        pos.z += w.x * left * h;
      }
      quat.slerp(q0, ease(c)).multiply(q3);
      if (d > 0) quat.copy(q0).premultiply(q2.setFromAxisAngle(Y, 0.2 * ring(d, 13, 5)));
      j.position.copy(pos);
      j.quaternion.copy(quat);
      const low = boxLow(n);
      if (low < 0 && !(R && d > 0)) j.position.y -= low;
    }
  }

  // Poses that later flights start from.
  const LAUNCH = {},
    snap = (n) => M4().compose(J[n].position, J[n].quaternion, one); // torn = where arm and pin were when they were hit off, in the middle of whatever he did
  function remember() {
    quiet = true;
    const still = (s) => {
      S = s;
      aim(s);
      apply();
    };
    LAUNCH.pin = LAUNCH.arm = M4();
    for (const n in REST) LAUNCH[n + '!'] = M4();
    still({ time: 0, phase: 'idle', p: 0 });
    LAUNCH.pin = snap('pin');
    LAUNCH.arm = snap('lowerL');
    still({ time: 0, phase: 'strike', p: (SHOT - 1e-4) / D.shoot });
    LOOT.forEach((_, i) => (LAUNCH[i] = snap('p' + i)));
    still({ time: 0, phase: 'recover', p: (BONK - 1e-4) / D.after });
    LAUNCH.bonk = snap('p4');
    nails = false;
    still({ time: 0, phase: 'act', p: 1.7 / D.wrong, extra: { act: 'wrong' } });
    nails = true;
    for (const i of [0, 1]) {
      const f = J['foot' + NAMES[i]];
      NAIL[i].q.copy(f.quaternion);
      NAIL[i].at.set(0, ANKLE, 0).applyQuaternion(f.quaternion).add(f.position);
    }
    still({ time: 0, phase: 'die', p: (POP - 1e-4) / D.die });
    for (const n in REST) LAUNCH[n + '!'] = snap(n);
    quiet = false;
    S = S0;
  }

  // Hit while he lies, sits or hangs in the opening: `downed`. He gets from there into what follows joint by joint (gravitydrop/seam.js), so his own fade is off then.
  let downed = false;
  const seam = makeSeam(me, 'block>hub>pin block>collar*>upper*>lower*>foot* block>screw');
  function pose(s) {
    S = s;
    const { time: t = 0, phase: k = 'idle' } = s,
      old = P,
      id = k + (s.mode ?? '') + (s.extra?.act ?? '');
    // A sole that is on its way somewhere is off the floor. The way behind it and the way still to go (.1 s each) make one small arc: 0 where it leaves, 0 where it lands.
    const time =
        k === 'wind'
          ? s.mode === 'count'
            ? D.count
            : D.pull
          : ({ strike: D.shoot, recover: D.after }[k] ?? D[k] ?? D[s.extra?.act] ?? 1),
      dt = 0.1,
      lift = !(k === 'idle' && (s.move ?? 0) > 0.01),
      other = [];
    if (lift)
      for (const d of [-dt, dt]) {
        aim({ ...s, time: t + d, p: clamp01((s.p ?? 0) + d / time) });
        other.push(P);
      }
    aim(s);
    if (lift && !P.fix && !P.own)
      for (const i of [0, 1]) {
        const way = (o) => hypot(P['w' + i] - o['w' + i], P['z' + i] - o['z' + i], 0.6 * (P['q' + i] - o['q' + i])),
          a = way(other[0]),
          b = way(other[1]);
        P['y' + i] = hypot(
          P['y' + i],
          0.2 * (1 - exp((-12 * a * b) / (a + b + 1e-4))) * (1 - clamp01(P['l' + i] / 0.6)),
        );
      }
    const go1 = s.move ?? 0,
      halt = id === wasK && t >= wasT && k === 'idle' && abs(go1 - wasMove) > 0.3;
    wasMove = go1;
    if (id !== wasK || t < wasT || halt) {
      const off = P.free && !old.free && P.free.u < 0.1,
        on = t >= wasT && t - wasT < 0.12 && !old.burst;
      downed = seam.next(s, wasK, wasT);
      slow = halt ? 0.36 : k === 'ouch' ? 0.06 : 0.14;
      from = !downed && on && (off || !old.free === !P.free) ? old : null;
      LAUNCH.torn =
        from && off
          ? { arm: snap('lowerL'), pin: snap('pin'), rest: ['collarL', 'upperL', 'footL'].map((n) => [n, snap(n)]) }
          : null;
      start = t;
      if (id !== wasK) seen.clear();
    }
    wasK = id;
    wasT = t;
    const left = from ? 1 - ease((t - start) / slow) : 0;
    const was1 = [
      [P.w0, P.z0],
      [P.w1, P.z1],
    ];
    if (left > 0)
      for (const n in P)
        if (
          typeof P[n] === 'number' &&
          ![
            't',
            'calm',
            'burst',
            'jingle',
            'dizzy',
            'only',
            'cracks',
            'fix',
            'own',
            'loosen',
            'nail0',
            'nail1',
            'tip',
          ].includes(n)
        ) {
          let o = from[n] ?? P[n];
          if (n === 'bp') o -= 2 * PI * Math.round((o - P.bp) / (2 * PI));
          P[n] = mix(P[n], o, left);
        }
    if (left > 0)
      for (const i of [0, 1])
        if (!P['l' + i])
          P['y' + i] = hypot(
            P['y' + i],
            min(0.3, hypot(from['w' + i] - was1[i][0], from['z' + i] - was1[i][1]) * 2) * sin(PI * left) ** 0.7,
          );
    seam.free();
    apply();
    seam.mend(S.time ?? 0);
  }

  // ---- time passes
  const seen = new Set(),
    was = V(),
    vel = V(),
    acc = V(),
    root = V(),
    rootWas = V();
  let ready = 0;
  const near = (n, x = 0, y = 0, z = 0) => ({ on: J[n], x, y, z });
  // What rings, sparks and dusts at the moment two things meet.
  const EV = {
    clack: (i) => {
      const o = LOOT[i].on,
        j = near(o[0], ...o[1]);
      me.fx?.emit('sparks', { ...j, dir: o[2], n: 5, speed: 2.4, life: 0.3 });
      me.fx?.emit('clink', { ...j, dir: o[2], r: 0.24 });
      g.lever.v += 5;
      g.bp.v += i === 4 ? 2.4 : 0.5;
    },
    over: () => {
      g.rx.v += 1.6;
      g.lever.v -= 6;
      me.fx?.emit('puff', { on: J.all, x: 0, y: 0.1, z: 0.4, n: 6, r: 0.24, speed: 1.8 });
    },
    shot: () => {
      for (const n of ['footL', 'footR']) {
        me.fx?.emit('puff', { ...near(n, 0, -0.3), kind: 'steam', n: 6, r: 0.24, speed: 3.5, dir: [0, -1, 0] });
        me.fx?.emit('sparks', { ...near(n, 0, -0.2), dir: [0, -1, 0], n: 16, speed: 7, spread: 0.45 });
        me.fx?.emit('clink', { ...near(n, 0, -0.2), dir: [0, -1, 0], r: 0.6 });
      }
      me.fx?.emit('puff', { on: J.all, x: 0, y: 0.1, z: -1, n: 7, r: 0.28, speed: 2.4 });
    },
    clonk: () => {
      me.fx?.emit('clink', { ...near('lever', 0, 0.8, 0), dir: [0, 1, 0.3], r: 0.4 });
      me.fx?.emit('sparks', { ...near('lever', 0, 0.8, 0), dir: [0, 1, 0.4], n: 6, speed: 3, life: 0.3 });
      g.lever.v += 6;
    },
    bonk: () => {
      me.fx?.emit('clink', { ...near('block', 0.35, 1.4, 0.35), dir: [0, 1, 0], r: 0.45 });
      g.sz.v += 0.7;
    },
    tick: () => {
      g.lever.v += 5;
      me.fx?.emit('clink', { ...near('lever', 0, 0.7, 0), dir: [0, 1, 0], r: 0.22 });
    },
    tick2: () => EV.tick(),
    slam: () => {
      me.fx?.emit('slam', { on: J.all, x: 0, y: 0, z: 0.2, r: 1.5, cracks: true, star: false });
      me.fx?.emit('puff', { on: J.all, x: 0, y: 0.1, z: 0, n: 12, r: 0.34, speed: 3.2 });
    },
    slap: () => {
      me.fx?.emit('puff', { ...near('footR'), n: 5, r: 0.24, speed: 1.6 });
      me.fx?.emit('clink', { ...near('footR'), dir: [0, 1, 0], r: 0.35 });
    },
    plop: () => me.fx?.emit('puff', { ...near('footR', 0, -0.2), kind: 'steam', n: 4, r: 0.2 }),
    flop: () => {
      me.fx?.emit('puff', { ...near('block', -1.2, -1.0, 0.6), n: 8, r: 0.28, speed: 2.2 });
      g.lever.v += 8;
      g.bp.v += 0.8;
    },
    thud: () => {
      me.fx?.emit('puff', { on: J.all, x: 0, y: 0.05, z: 0.3, n: 8, r: 0.26, speed: 2 });
      g.lever.v += 6;
    },
    click: () => {
      me.fx?.emit('clink', { ...near('footL', 0, -0.1), dir: [0, 0, 1], r: 0.2 });
    },
    huff: () =>
      me.fx?.emit('puff', {
        ...near('block', -0.4, -0.3, 1.2),
        kind: 'steam',
        n: 4,
        r: 0.13,
        speed: 2.2,
        dir: [-0.8, -0.1, 0.8],
      }),
    gleam: () => me.fx?.emit('clink', { ...near('footR', 0, -0.5), dir: [0, 0, 1], r: 0.32 }),
    crack: (i) => {
      const [n, x, y, z] = [
        ['lowerL', 0.4, -1.2, 0.7],
        ['hub', 0, 0.2, 0.7],
        ['block', -1.3, -0.4, 0],
        ['block', 1.2, 0.8, 0.8],
      ][i];
      me.fx?.emit('sparks', { ...near(n, x, y, z), dir: [x, 0.4, 0.8], n: 7, speed: 3.5, life: 0.35 });
      g.lever.v += 5;
    },
    bong: (i) => {
      me.fx?.emit('clink', {
        ...near('yoke', (i % 2 ? -1 : 1) * 2.0, BLOCK - HUB - BALL, 0.2),
        dir: [i % 2 ? -1 : 1, 0.5, 0.6],
        r: 0.24,
      });
      g.lever.v += 4;
    },
    clap: () => {
      me.fx?.emit('sparks', { on: J.all, x: 0, y: 0.5, z: 0.5, dir: [0, 1, 0], n: 10, speed: 3 });
      g.bp.v += 1;
    },
    apart: () => me.fx?.emit('puff', { on: J.all, x: 0, y: 0.1, z: 0, n: 6, r: 0.24, speed: 2.4 }),
    pin: () => {
      me.fx?.emit('clink', { ...near('hub', SHOULDER, 0, 0.8), dir: [0.3, 0.3, 1], r: 0.6 });
      me.fx?.emit('sparks', { ...near('hub', SHOULDER, 0, 0.8), dir: [0.4, 0.5, 1], n: 14, speed: 5 });
    },
    armdown: () => {
      me.fx?.emit('slam', { on: J.all, x: 4.2, y: 0, z: 0.4, r: 0.9, cracks: false, star: false });
      me.fx?.emit('puff', { on: J.all, x: 4.2, y: 0.1, z: 0.4, n: 9, r: 0.28, speed: 2 });
    },
    stomp: () => {
      me.fx?.emit('slam', { ...near('footR'), r: 0.7, cracks: false, star: false });
      me.fx?.emit('puff', { ...near('footR'), n: 5, r: 0.22, speed: 1.8 });
    },
    cough: () => me.fx?.emit('puff', { ...near('footR', 0, 0.7, 0), kind: 'soot', n: 5, r: 0.2 }),
    clink: () => me.fx?.emit('clink', { ...near('footL', 0, -0.1), dir: [0, -1, 0.4], r: 0.2 }),
    in: () => me.fx?.emit('puff', { on: J.crate, x: 0, y: 0.8, z: 0, n: 2, r: 0.12, speed: 0.6 }),
    pop: () => {
      me.fx?.emit('blast', { on: J.all, x: 0, y: 2.2, z: 0, r: 1.5, colors: ['red', 'blue', 'yellow', 'steel'] });
    },
  };
  function tick(dt, camera) {
    if (dt > 0) {
      dt = min(dt, 0.1);
      const size1 = me.root.scale.x || 1;
      root.copy(me.root.position).divideScalar(size1);
      // How the hub is thrown about tells what hangs from it which way to lag. What the pose does by itself counts a little, his travel fully.
      v.copy(hub).multiplyScalar(0.45).add(root);
      acc.set(0, 0, 0);
      if (ready && v.distanceTo(was) < 40 * dt + 0.3) {
        w.subVectors(v, was).divideScalar(dt);
        acc
          .subVectors(w, vel)
          .divideScalar(max(dt, 1 / 60))
          .clampLength(0, 90);
        if (ready < 2) acc.set(0, 0, 0);
        vel.copy(w);
        ready = 2;
      } else {
        vel.set(0, 0, 0);
        ready = 1;
      }
      was.copy(v);
      acc.applyQuaternion(q.copy(me.root.quaternion).invert());
      const go = hypot(root.x - rootWas.x, root.z - rootWas.z) / dt;
      speed = go > 0.4 && go < 14 ? mix(speed ?? go, go, 0.35) : null;
      rootWas.copy(root);
      const k = P.calm * (P.burst !== null ? 0 : 1);
      run(g.sx, dt, acc.z * 0.3 * k * P.hang);
      run(g.sz, dt, -acc.x * 0.3 * k * P.hang);
      run(g.bp, dt, -acc.z * 0.35 * k + acc.y * 0.08 * k);
      run(g.lever, dt, -acc.z * 2 * k);
      run(g.hy, dt);
      run(g.rz, dt);
      run(g.rx, dt);
      keyOff = abs(keyOff) < 14 * dt ? 0 : keyOff - Math.sign(keyOff) * 14 * dt;
      for (const [n, age, i] of P.hits)
        if (!seen.has(n)) {
          seen.add(n);
          if (age < 0.09) EV[n.replace(/[\d.]+$/, '')]?.(i) ?? 0;
        } else if (age < 0) seen.delete(n);
      const b = floor(((S.time ?? 0) + 1.3) / 3.1);
      if (b !== blinks) {
        blinks = b;
        if (S.phase === 'idle') me.face?.blink?.();
      }
      seam.free();
      apply();
      seam.mend(S.time ?? 0);
    }
    me.face?.tick?.(dt);
  }
  remember();
  pose(S0);
  // A blow sets the clapper swinging. `dir` in his own space.
  return {
    pose,
    tick,
    punch([x, , z], power = 1) {
      g.sx.v -= 2.4 * z * power;
      g.sz.v += 1.8 * x * power;
      g.bp.v -= 2.4 * z * power;
      g.rx.v += 0.8 * z * power;
      g.rz.v -= 0.8 * x * power;
      g.lever.v += 7 * power;
    },
  };
}
