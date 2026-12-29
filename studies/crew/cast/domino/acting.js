// How domino moves: one stiff slab. Whatever he does, he does it by tipping over one of his bottom edges (`tilt()`
// picks the edge, so he always stands on something). Only his arms bend.
// `aim()` turns a state into plain numbers, `apply()` turns numbers and springs into joints, `tiles()` puts every plate
// where it belongs, `tick()` lets the springs run.
import * as T from 'three';
import { ease, clamp01, mix } from '../../../../game/src/core/math.js';
import { PI, sin, cos, max, min, abs, beat, now, span } from '../../../../game/src/actors/kit/curves.js';
import { feel } from '../../../../game/src/actors/kit/feel.js';
import { FOOT, FORE, PLATE, SHOULDER, SLOT, TILES, UPPER } from './model.js';
import { weld } from '../../kit/weld.js';
import { V, reach, stand, pieces, putInAll, ramp } from '../../kit/acting/pieces.js';
import { matrixIn } from '../../kit/joints.js';
import { springOf as spring, run } from '../../kit/springs.js';
import { AJAR, CROOKED, STANDS, change as moment, changing, door, helping, tips } from './helps.js';
import { LONG, ON } from '../../kit/change.js';
const { floor, hypot, asin } = Math,
  TAU = 2 * PI,
  NONE = Object.freeze({}),
  snap = (s, t, d = 0.1) => ease((s - t) / d),
  out = (x) => 1 - (1 - clamp01(x)) ** 3;
const STEP = 0.44,
  YAW = 0.3,
  [TW, TH, TD] = PLATE,
  BACK = 0.8;

export const CARD = {
  name: 'Domino',
  line: 'A door that has never bent in its life, and the last plate in every row he builds.',
  weapon: 'Sets his plates in a ring round the floor and tips the first one: the last one tips him',
  tool: 'While he bends over the row, knock the brass latch on his belly door: all his plates fall out',
  helps: 'He sets the whole row up again and lets the smallest little one give the push',
  size: [2.4, 2.75, 14],
};
// He builds and pushes on a clock of his own (4.4 s and 3 s, everything below counts in those): the first plate with
// all his care, then faster and faster, the squint along the row in peace, and the row falls like a rattle.
// [real second, his second]. From his first move until he lies on you: 3.6 s.
const WIND = 2.06,
  STRIKE = 1.6,
  clock = (l) => {
    const at = (x) => {
        let i = 0;
        while (i < l.length - 2 && x > l[i + 1][0]) i++;
        const [a, b] = l[i],
          [c, d] = l[i + 1];
        return b + ((d - b) * (x - a)) / (c - a);
      },
      end = l.at(-1)[0];
    return (x) => {
      const w = min(0.05, x, end - x);
      return (at(x - w) + at(x) + at(x + w)) / 3;
    };
  };
const BUILD = clock([
    [0, 0],
    [0.26, 0.35],
    [0.6, 0.8],
    [1.2, 2.78],
    [1.4, 3.2],
    [1.54, 3.45],
    [1.93, 3.98],
    [WIND, 4.4],
  ]),
  FALLS = clock([
    [0, 0],
    [0.4, 0.62],
    [0.6, 0.95],
    [1.08, 2.05],
    [1.5, 2.93],
    [STRIKE, 3],
  ]);
const ACT = (what, s) => [['act', s, { extra: { act: what } }]];
export const REEL = {
  Domino: [
    ['notice', 0.55],
    ['wind', WIND],
    ['strike', STRIKE],
    ['recover', 4.2],
  ],
  Deal: [
    ['wind', 0.8, { mode: 'deal' }],
    ['strike', 0.6, { mode: 'deal' }],
    ['recover', 2.0, { mode: 'deal' }],
  ],
  Walk: [['idle', STEP * 8, { move: 1 }]],
  Fidget: [['idle', 8, { calm: true }]],
  Laugh: [['laugh', 2.4]],
  Gasp: [['gasp', 0.8]],
  Panic: [['panic', 1.6]],
  Punched: [['ouch', 0.4, { hit: 1 }]],
  Dizzy: [['stun', 2.6, { hit: 1 }]],
  Disarmed: ACT('disarmed', 6),
  Surrender: ACT('surrender', 4),
  Change: [...ACT('change', LONG), ...ACT('helps', 4)],
  Helps: ACT('helps', 4),
  'Knocked out': [['die', 1.9]],
};

// The row: from in front of him, round his left side, to his own heels.
const ROW = 14,
  HOMEROW = 9,
  line = (pts, n) => {
    const c = new T.CatmullRomCurve3(
      pts.map(([x, z]) => V(x, 0, z)),
      false,
      'centripetal',
    );
    c.arcLengthDivisions = 300;
    return Array.from({ length: n }, (_, i) => {
      const p = c.getPointAt(i / (n - 1)),
        t = c.getTangentAt(i / (n - 1));
      return { x: p.x, z: p.z, a: Math.atan2(t.x, t.z), gap: c.getLength() / (n - 1) };
    });
  };
const RING = line(
    [
      [-0.9, 4.3],
      [2.0, 4.7],
      [4.6, 3.0],
      [5.2, 0],
      [4.4, -3.0],
      [2.3, -4.7],
      [0.35, -4.1],
      [0, -1.8],
    ],
    ROW,
  ),
  ARC = line(
    [
      [-4.2, 2.6],
      [-2.2, 3.9],
      [0, 4.3],
      [2.2, 3.9],
      [4.2, 2.6],
    ],
    HOMEROW,
  );
const CHAIN = 0.112,
  K = (2 * asin((1.3 - TD) / TH)) / CHAIN ** 2;
// How far each plate of a row has tipped, `t` seconds after the first got its push. A plate leans on the next one until
// that one gives way.
function topple(row, t, wall = 9) {
  const a = [];
  for (let i = row.length - 1; i >= 0; i--) {
    const s = t - i * CHAIN,
      free = s <= 0 ? 0 : (K * s * s) / 2,
      next = a[i + 1];
    const stop =
      next === undefined ? min(PI / 2, wall) : next + asin(max(-0.9, min(0.95, (row[i].gap * cos(next) - TD) / TH)));
    a[i] = max(0, min(free, stop));
  }
  return a;
}

export function makeActing(me) {
  weld(me);
  me.reel = REEL;
  const J = me.joints,
    all = J.all,
    live = (me.live = { dizzy: 0 }),
    KEEP = ['t', 'calm', 'p', 'burst', 'show', 'q', 'ry', 'carry', 'haul', 'hang', 'chums'];
  const fresh = () => ({
    y: 0,
    z: 0,
    x: 0,
    rx: 0,
    ry: 0,
    rz: 0,
    door: 0,
    latch: 0,
    shake: 0,
    dizzy: 0,
    burst: -1,
    chums: 0,
    haul: -1,
    hang: 0,
    legs: 0,
    float: 0,
    show: '',
    q: 0,
    lost: 0,
    carry: -1,
    x0: 1.0,
    y0: 2.95,
    z0: 1.25,
    u0: 0,
    v0: 0,
    w0: 0,
    c0: 0,
    g0: 0,
    X0: 0,
    Y0: 0,
    Z0: 0,
    x1: 1.0,
    y1: 2.95,
    z1: 1.25,
    u1: 0,
    v1: 0,
    w1: 0,
    c1: 0,
    g1: 0,
    X1: 0,
    Y1: 0,
    Z1: 0,
  });
  let P = fresh(),
    S = { time: 0, phase: 'idle', p: 0 },
    from = null,
    start = -9,
    wasK = '',
    wasT = -9,
    speed = null,
    winks = 0,
    burstWas = -1,
    qWas = 0,
    downWas = false;
  const G = {
      rx: spring(9, 0.2, 0.2, 0.16),
      rz: spring(9, 0.2, 0.2, 0.16),
      door: spring(14, 0.2, 0.5, 0.9),
      floor: spring(20, 0.12, 0.2, 0.3),
    },
    D = Array.from({ length: 2 }, () => [
      spring(15, 0.3, 0.3, 0.5),
      spring(15, 0.3, 0.3, 0.5),
      spring(15, 0.3, 0.3, 0.5),
    ]);
  // A hand: where its wrist is (x counts outwards), where its fingers point (0 = along the arm), and whether the second
  // finger is curled.
  const hand = (i, k, [x, y, z], [u, v, w] = [0, 0, 0], c = 0) => {
      if (k <= 0) return;
      k = min(1, k);
      const o = { x, y, z, u, v, w, c };
      for (const n in o) P[n + i] = mix(P[n + i], o[n], k);
    },
    both = (k, ...a) => {
      hand(0, k, ...a);
      hand(1, k, ...a);
    },
    grip = (i, k, x, y, z) => {
      P['g' + i] = k;
      P['X' + i] = x;
      P['Y' + i] = y;
      P['Z' + i] = z;
    };
  const FINGER = [[2.0, 4.6, 1.35], [0, 1, 0.1], 1],
    SIDE = [[2.15, 2.75, 0.3], [0, -1, 0], 0],
    UP = [[2.3, 5.9, 0.4], [0.1, 1, 0], 0],
    OUT = [[3.3, 4.7, 0.5], [1, 0.3, 0], 0],
    CHEEK = [[1.75, 3.95, 1.35], [-0.1, 1, 0], 0];
  const hopUp = (s, t, h, d = 0.3) => {
    const u = (s - t) / d;
    if (u > 0 && u < 1) P.y += 4 * h * u * (1 - u);
  };

  // Like a wardrobe being moved: on one bottom edge, then on the other, and turning round it each time. The edge he
  // stands on goes back exactly as fast as he goes forward.
  function walk(t, m) {
    if (m < 0.01) return;
    const n = floor(t / STEP),
      u = t / STEP - n,
      s = n % 2 ? 1 : -1,
      Y = asin(min(0.6, ((speed ?? m * 1.8) * STEP) / (2 * FOOT[0]))) || YAW,
      k = min(1, Y / 0.2);
    P.ry = s * asin(sin(Y) * (2 * u - 1));
    P.rz = -s * 0.15 * k * sin(PI * u);
    P.y = 0.03 * k * sin(PI * u);
    both(k, SIDE[0], SIDE[1], 0);
    hand(n % 2 ? 1 : 0, 0.4 * k * sin(PI * u), [2.9, 3.6, 0.5], [0.8, -0.6, 0]);
  }

  function aim({
    time: t = 0,
    phase: k = 'idle',
    p = 0,
    move: m = 0,
    flash = 0,
    mode = '',
    yaw = 0,
    reduce = false,
    extra = NONE,
  }) {
    P = fresh();
    extra = extra ?? NONE;
    const F = { mood: 'idle', look: 0, up: 0, brow: 0, glow: 0 },
      calm = reduce ? 0.35 : 1;
    P.calm = calm;
    P.t = t;
    P.p = p;
    P.F = F;
    // Before the curtain: upright, mitts together; now and then one finger goes up for silence and he squints along a
    // line only he can see.
    const u = ((t % 6) + 6) % 6,
      q = ramp(2.2, 2.4, u) * (1 - ramp(4.2, 4.5, u));
    hand(0, q, ...FINGER);
    P.x0 += 0.12 * q * sin(t * 9) * (sin(t * 2.2) > 0 ? 1 : 0.2);
    P.rx = 0.012 * sin(t * 1.9) * calm + 0.05 * q;
    P.rz = 0.012 * sin(t * 1.3) * calm;
    if (q > 0.5) {
      F.mood = 'wink';
      F.look = sin((u - 2.4) * 1.8 + 0.6);
    }
    walk(t, m);
    const f = feel(t, k, p, { extra, reduce, yaw }, 8);
    if (f.mood) {
      F.mood = f.mood;
      P.rx -= f.lean * 0.4;
      P.rz += f.roll * 0.4;
      F.look = f.look;
    }
    if (k === 'notice') {
      const h = beat(p, 0.02, 0.15, 0.4, 0.8);
      hopUp(p, 0.05, 0.45, 0.45);
      P.rx = -0.1 * h;
      both(h, OUT[0], OUT[1]);
      hand(0, ramp(0.6, 0.9, p), ...FINGER);
      F.mood = p < 0.5 ? 'shock' : 'smug';
    } else if (k === 'laugh') laugh(t, p, F, calm);
    else if (k === 'gasp') {
      const a = beat(p, 0, 0.12, 0.62, 1);
      hopUp(p, 0.02, 0.8, 0.35);
      P.rx = -0.12 * a;
      both(a, CHEEK[0], CHEEK[1]);
      P.door = 1.1 * beat(p, 0.05, 0.18, 0.5, 0.75);
      F.mood = 'shock';
      F.brow = 0.9;
    } else if (k === 'panic') panic(t, p, F, calm);
    else if (k === 'fume') {
      P.shake = 1;
      both(1, [1.9, 2.9, 0.9], [-0.4, -1, 0], 1);
      P.door = 0.12 + 0.1 * sin(t * 31);
      F.mood = 'angry';
    } else if (k === 'wind') (mode === 'deal' ? load : setUp)(t, p, F, calm);
    else if (k === 'strike') (mode === 'deal' ? deal : push)(t, p, F, calm);
    else if (k === 'recover') (mode === 'deal' ? oneMore : tidy)(t, p, F, calm);
    else if (k === 'ouch') {
      const h = beat(p, -0.02, 0.07, 0.26, 1),
        a = extra.from || 0;
      P.rx = -0.26 * h * cos(a);
      P.rz = -0.2 * h * sin(a);
      both(h, OUT[0], OUT[1]);
      P.door = 0.35 * h;
      F.mood = 'stun';
    } else if (k === 'stun') dizzy(t, p, F, calm);
    else if (k === 'act') (({ disarmed, surrender, change, helps })[extra.act] ?? (() => {}))(t, p, F, calm);
    else if (k === 'die') die(t, p, F, calm);
    else if (k === 'sleep') {
      P.rx = -0.05 + 0.02 * sin(t * 1.5);
      F.mood = 'sleepy';
    } else if (k === 'held' || k === 'thrown') {
      P.y = 0.5;
      both(1, [2.9, 5.2, 0.6], [0.6, 0.8, 0]);
      P.y0 += 0.5 * sin(t * 17);
      P.y1 -= 0.5 * sin(t * 17);
      P.legs = 0.5 * sin(t * 15);
      F.mood = f.mood || 'shock';
    } else if (k === 'idle' && extra.calm && m < 0.01) fidget(t, F, calm);
    if (k === 'idle') {
      P.rx -= 0.1 * clamp01(flash);
      if (flash > 0.42) F.mood = 'stun';
    }
  }

  // ---- the row. The door opens; three plates he sets down by hand, one by one, and straightens each by a hair; the
  // rest leave in one rattling run while he turns once round himself, each through the open door; the last one by hand
  // again.
  const THETA = RING.map((r, i) => (i === ROW - 1 ? PI : Math.atan2(r.x, r.z))),
    byHand = (i) => i < 3 || i === ROW - 1,
    DEALT = (i) => (i < 3 ? 0.35 + 0.45 * i : i < ROW - 1 ? 1.72 + 0.09 * (i - 3) : 2.78),
    FLY = (i) => (byHand(i) ? 0.24 : 0.3),
    CLEAR = 1.9;
  // Where he stands and looks: [second, turn, how far he has stepped that way].
  const STEPS = [
    [0.1, 0, 0],
    ...[0, 1, 2].flatMap((i) => {
      const far = max(0, hypot(RING[i].x, RING[i].z) - 4.0);
      return [
        [DEALT(i) + 0.02, THETA[i], far],
        [DEALT(i) + 0.36, THETA[i], far],
      ];
    }),
    ...Array.from({ length: ROW - 4 }, (_, k) => [DEALT(k + 3) + 0.06, THETA[k + 3], 0]),
    [2.78, PI, -1.15],
    [3.2, PI, -1.15],
    [3.5, TAU, 0],
  ];
  function steps(s) {
    let i = 0;
    while (i < STEPS.length - 2 && s > STEPS[i + 1][0]) i++;
    const [a, r0, d0] = STEPS[i],
      [b, r1, d1] = STEPS[i + 1],
      x = clamp01((s - a) / (b - a)),
      k = i > 6 && i < STEPS.length - 4 ? x : ease(x),
      y = mix(r0, r1, k),
      d = mix(d0, d1, k);
    P.ry = y;
    P.x += d * sin(y);
    P.z += d * cos(y);
    return abs(r1 - r0) + abs(d1 - d0) > 0.05 ? sin(PI * x) : 0;
  }
  function setUp(t, p, F, calm) {
    const s = BUILD(p * WIND),
      step = steps(s),
      rattle = s > 1.7 && s < 2.75 ? abs(sin((PI * (s - 1.72)) / 0.09)) : 0,
      squint = beat(s, 3.5, 3.62, 3.88, 4.02);
    P.show = 'ring';
    P.q = s;
    P.door = 1.75 * ramp(0.08, 0.3, s) * (1 - ramp(3.2, 3.42, s));
    P.y = 0.1 * step * (s < 1.7 || s > 2.7 ? 1 : 0) + 0.04 * rattle;
    P.rz = 0.03 * (rattle - 0.5 * (rattle > 0 ? 1 : 0)) * calm;
    both(ramp(0.05, 0.3, s) * (1 - ramp(3.3, 3.55, s)), [2.4, 3.3, 1.0], [0.4, -0.6, 0.7]);
    [0, 1, 2, ROW - 1].forEach((i) => {
      const d = s - DEALT(i),
        last = i > 3,
        on = ramp(0.02, 0.12, d) * (1 - ramp(0.38, 0.5, d));
      if (on <= 0) return;
      P.rx += (last ? 0.3 : 0.4) * on;
      hand(0, on, [1.2, 3.3, 1.8], [0.25, -0.6, 0.76]);
      P.g0 = on;
      P.carry = i;
    });
    P.rx += 0.21 * squint;
    hand(0, ramp(4.05, 4.3, s), ...FINGER);
    F.mood =
      s < 0.3 ? 'smug' : s < 1.65 ? 'wink' : s < 2.75 ? 'manic' : s < 3.5 ? 'wink' : squint > 0.3 ? 'wink' : 'smug';
    F.up = s < 1.65 || (s > 2.78 && s < 3.2) ? -0.8 : -0.5 * squint;
    F.look = squint > 0.3 ? mix(-0.8, 0.9, (s - 3.6) / 0.3) : 0;
    F.glow = 0.3 * ramp(3.9, 4.4, s);
  }
  // Tips over his toes, stiff as a board, until one finger reaches the first plate.
  const LEAN = 0.6,
    TOUCH = [RING[0].x - TD / 2 - 0.02, 1.55, RING[0].z - 0.15];
  function lean(k, dx = 0) {
    P.rx = mix(P.rx, LEAN, k);
    hand(0, k, [1.5, 3.2, 1.8], [0.62, -0.72, 0.28], 1);
    grip(0, k, TOUCH[0] - 0.72 + dx, TOUCH[1] + 0.86, TOUCH[2] - 0.32);
    hand(1, k, [2.7, 3.7, -0.7], [0.5, -0.4, -0.7]);
  }
  // One tiny push. It runs round him; his eyes run with it; he is so proud. He notices one plate too late.
  const TIP = 0.62,
    HIT = TIP + (ROW - 1) * CHAIN + 0.1,
    SLAM = HIT + 0.75,
    FLAT = 1.38;
  function push(t, p, F, calm) {
    const s = FALLS(p * STRIKE),
      down = ramp(0, 0.35, s) * (1 - ramp(0.75, 1.05, s)),
      poke = beat(s, 0.5, 0.62, 0.7, 0.9),
      run = clamp01((s - TIP) / (HIT - TIP)),
      proud = ramp(1.0, 1.3, s) * (1 - ramp(HIT - 0.12, HIT - 0.02, s)),
      sway = s - HIT;
    P.show = 'ring';
    P.q = 4.4 + s;
    hand(0, 1 - ramp(0, 0.2, s), ...FINGER);
    lean(down, 0.09 * poke);
    both(proud, [2.5, 5.3, 0.4], [0.3, 1, 0]);
    P.rz = 0.02 * sin(s * 20) * proud * calm;
    F.mood = s < 0.8 ? 'wink' : s < HIT - 0.14 ? 'haha' : s < SLAM ? 'shock' : 'ko';
    F.look = down > 0.4 ? 0.5 : s < HIT - 0.12 ? sin(PI * min(1, run * 1.1)) : -0.9 * (1 - ramp(HIT, HIT + 0.1, s));
    F.up = -0.8 * down;
    F.brow = s > HIT - 0.14 ? 1 : 0;
    if (sway > 0) {
      const a = clamp01(sway / 0.75),
        k = 0.16 * sin(PI * min(1, a / 0.5)) * (a < 0.5 ? 1 : 0) + 0;
      P.rx = max(k * 0.9 + 0.1 * ramp(0, 0.3, a), (FLAT * ramp(0.3, 1.25, a) ** 1.4) / ramp(0.3, 1.25, 1) ** 1.4);
      const w = t * 21,
        r = 1 - ramp(0.85, 1, a),
        g = ramp(0, 0.18, a);
      hand(0, g, [2.9, 4.6 + 1.1 * sin(w) * r, 0.5 + 0.8 * cos(w) * r], [0.9, 0.3, 0]);
      hand(1, g, [2.9, 4.6 - 1.1 * sin(w) * r, 0.5 - 0.8 * cos(w) * r], [0.9, 0.3, 0]);
      P.shake = 0;
    }
    if (s > SLAM) {
      const a = s - SLAM;
      P.rx = FLAT - bounce(a);
      splat(1);
      P.z0 -= mitts(a);
      P.z1 -= mitts(a);
      F.mood = 'ko';
    }
  }
  // Lands: one bounce of the slab, and the mitts jump a moment later.
  const bump = (a, d) => (a > 0 && a < d ? sin((PI * a) / d) : 0),
    bounce = (a) => 0.055 * bump(a, 0.16) + 0.014 * bump(a - 0.16, 0.1),
    mitts = (a) => 0.14 * bump(a - 0.05, 0.17);
  const splat = (k) => both(k, [2.65, 4.5, 0.7], [0.9, 0.25, 0]);
  // Lies there. Pushes himself up like a plank, goes a bit too far back, whistles, and the plates hop home one after
  // the other.
  const HOME = (i) => 2.0 + (ROW - 1 - i) * 0.105;
  const homeTurn = (s) => {
    const x = clamp01((HOME(0) + 0.3 - s) / 0.105 / (ROW - 1)) * (ROW - 1),
      i = min(ROW - 2, floor(x));
    return mix(THETA[i], THETA[i + 1], x - i) * (s > 3.6 ? 1 - ramp(3.6, 3.8, s) : 1);
  }; // the same turn backwards: he faces every plate as it comes in
  function tidy(t, p, F) {
    const s = p * 4.2,
      up = ramp(0.75, 1.55, s),
      over = beat(s, 1.5, 1.72, 1.76, 2.0),
      open = ramp(1.75, 1.95, s) * (1 - snap(s, 3.72, 0.12)),
      slap = beat(s, 3.6, 3.74, 3.8, 4.0);
    P.show = 'home';
    P.q = s;
    P.ry = s < 2.05 ? PI * ramp(1.58, 2.05, s) : homeTurn(s);
    P.y += 0.12 * sin(PI * clamp01((s - 1.58) / 0.47));
    P.rx = FLAT * (1 - up) - 0.17 * over + 0.03 * sin(s * 30) * beat(s, 0.5, 0.6, 0.7, 0.8);
    splat(1 - ramp(0.35, 0.6, s));
    const g = ramp(0.35, 0.6, s) * (1 - ramp(0.95, 1.15, s));
    for (const i of [0, 1]) {
      hand(i, g, [2.4, 4.3, 0.9], [0.15, sin(P.rx), cos(P.rx)]);
      grip(i, g, (i ? 1 : -1) * 2.5, 0.5 + 0.3 * up, 5.2);
    }
    both(over, [2.9, 4.8 + 0.5 * sin(t * 24), 0.8], [0.9, 0.4, 0]);
    P.door = 1.75 * open;
    both(open, [2.5, 3.2, 0.9], [0.4, -0.7, 0.5]);
    hand(1, slap, [1.0, 2.6, 1.6], [-0.7, 0, -0.5]);
    P.rx += 0.03 * slap;
    P.y += open * 0.03 * abs(sin(s * 30));
    F.mood = s < 0.7 ? 'ko' : s < 1.4 ? 'grit' : s < 1.95 ? 'stun' : s < 3.7 ? 'yawn' : 'smug';
    F.up = s > 2 ? -0.5 : 0;
    F.look = s > 2 && s < 3.6 ? 0.7 * sin(s * 5) : 0;
  }

  // ---- deal: a slap on his own back, the door flies open, three plates shoot out flat over the floor. And one more,
  // late, against his own chin.
  function load(t, p, F) {
    const a = ramp(0, 0.35, p);
    P.show = 'deal';
    P.q = 0;
    P.rx = -0.2 * a;
    P.shake = p;
    hand(0, a, [2.1, 5.6, -0.3], [-0.2, 1, -0.3]);
    hand(1, a, [2.3, 3.0, 0.7], [0.2, -1, 0], 1);
    P.door = 0.07 * a * (1 + sin(t * 37));
    F.mood = p < 0.35 ? 'angry' : 'rage';
    F.glow = 0.5 * p;
  }
  function deal(t, p, F) {
    const go = ramp(0.08, 0.35, p),
      s = p * 0.6;
    P.show = 'deal';
    P.q = s;
    P.rx = mix(-0.2, 0.13, go) - 0.1 * beat(p, 0.4, 0.5, 0.6, 1);
    hand(0, 1, [2.1, 5.6, -0.3], [-0.2, 1, -0.3]);
    hand(0, go, [2.5, 3.0, 1.2], [0.2, -0.5, 1]);
    hand(1, 1, [2.3, 3.0, 0.7], [0.2, -1, 0], 1);
    hand(1, ramp(0.5, 1, p), [2.5, 3.0, 1.2], [0.2, -0.5, 1]);
    P.door = 1.9 * snap(p, 0.22, 0.14);
    F.mood = 'bellow';
    F.brow = -1;
    F.glow = 1 - p;
  }
  function oneMore(t, p, F) {
    const s = p * 2.0,
      look = ramp(0.15, 0.4, s) * (1 - ramp(0.6, 0.66, s)),
      bonk = beat(s, 0.7, 0.78, 0.9, 1.4);
    P.show = 'deal';
    P.q = 0.6 + s;
    P.rx = 0.13 * (1 - ramp(0, 0.2, s)) + 0.2 * look - 0.27 * bonk;
    both(1 - ramp(0.2, 0.5, s), [2.5, 3.0, 1.2], [0.2, -0.5, 1]);
    both(bonk, OUT[0], OUT[1]);
    P.door = 1.9 * (1 - snap(s, 1.62, 0.12));
    hand(1, beat(s, 1.45, 1.64, 1.7, 1.95), [1.0, 2.6, 1.6], [-0.7, 0, -0.5]);
    F.mood = s < 0.2 ? 'manic' : s < 0.68 ? 'blink' : s < 1.35 ? 'stun' : 'angry';
    if (s > 0.3 && s < 0.68) F.mood = 'smug';
    F.up = -look;
  }

  // Laughs heel to toe, further every time, until he nearly goes over; and that is not funny.
  function laugh(t, p, F, calm) {
    const on = ramp(0, 0.05, p) * (1 - ramp(0.94, 1, p)),
      a = p * 2.4 * TAU * 1.25,
      big = 0.05 + 0.2 * p,
      late = beat(p, 0.74, 0.79, 0.86, 0.96);
    P.rx = big * sin(a) * on * calm * (1 - late) - 0.3 * late;
    both(on, [1.25, 2.5, 1.35], [-0.8, -0.1, 0.2]);
    hand(0, late, [2.9, 4.7 + 0.9 * sin(t * 26), 0.6 + 0.6 * cos(t * 26)], [0.9, 0.3, 0]);
    hand(1, late, [2.9, 4.7 - 0.9 * sin(t * 26), 0.6 - 0.6 * cos(t * 26)], [0.9, 0.3, 0]);
    P.door = 0.12 * abs(sin(a * 2)) * on;
    F.mood = late > 0.2 ? 'shock' : p > 0.92 ? 'blink' : 'haha';
    F.up = 0.3;
  }
  // On one bottom edge, windmilling; over to the other edge; same again.
  function panic(t, p, F, calm) {
    const on = span(p, 0.03, 0.96, 0.05),
      a = t * TAU * 1.25,
      side = sin(a);
    P.rz = -0.27 * Math.sign(side) * abs(side) ** 0.6 * on * calm;
    P.rx = 0.05 * sin(t * 19) * on;
    const w = t * 24;
    hand(0, on, [2.9, 4.5 + 1.1 * sin(w), 0.6 + 0.7 * cos(w)], [0.9, 0.2, 0]);
    hand(1, on, [2.9, 4.5 + 1.1 * cos(w), 0.6 + 0.7 * sin(w)], [0.9, 0.2, 0]);
    P.door = 0.25 * on * abs(sin(t * 13));
    F.mood = 'shock';
    F.look = side;
    F.brow = 1;
  }
  // Like a coin that is about to lie down: round and round on his bottom edge, lower, faster; then he remembers that he
  // is a door.
  function dizzy(t, p, F, calm) {
    const on = ramp(0, 0.06, p) * (1 - ramp(0.86, 0.96, p)),
      a = p * 2.6 * (3.4 + 2.2 * p),
      lay = (0.13 + 0.13 * p) * on * calm;
    P.rx = lay * cos(a);
    P.rz = -lay * sin(a);
    P.ry = 0.35 * sin(a * 0.5) * on * calm;
    hand(0, on, [2.8, 3.7 + 0.5 * sin(a), 0.4], [0.7, -0.6, 0]);
    hand(1, on, [2.8, 3.7 - 0.5 * sin(a), 0.4], [0.7, -0.6, 0]);
    P.door = 0.3 * on * (0.5 + 0.5 * sin(a));
    P.dizzy = on;
    F.mood = p < 0.15 ? 'stun' : p > 0.92 ? 'blink' : 'dazed';
    F.look = sin(a) * on;
    F.up = cos(a) * on;
  }

  // He bends over the row and has eyes for nothing else. The latch goes, the door swings, everything clatters out. He
  // keeps the last one for a shield; a knock on the wrist, and that is gone too.
  function disarmed(t, p, F, calm) {
    const s = p * 6,
      down = 1 - ramp(1.0, 1.25, s),
      hit = beat(s, 0.88, 0.94, 0.98, 1.15),
      sh = ramp(1.9, 2.25, s) * (1 - snap(s, 3.9, 0.08)),
      peek = beat(s, 2.6, 2.8, 3.1, 3.2) + beat(s, 3.45, 3.6, 3.8, 3.9),
      hit2 = beat(s, 3.86, 3.93, 4.0, 4.4),
      empty = ramp(4.35, 4.6, s) * (1 - ramp(5.3, 5.6, s));
    P.show = 'spill';
    P.q = s;
    P.lost = s < 0.95 ? 0 : 1;
    P.latch = min(1, s / 0.3);
    lean(down);
    P.rx += 0.012 * sin(t * 25) * down * calm - 0.2 * beat(s, 1.15, 1.35, 1.4, 1.7) - 0.17 * hit2;
    P.rz = 0.08 * hit * calm + 0.1 * hit2;
    P.door = 1.9 * snap(s, 0.95, 0.16) - 0.25 * ramp(1.3, 1.8, s);
    both(beat(s, 1.0, 1.2, 1.5, 1.9), OUT[0], OUT[1]);
    both(sh, [1.05, 4.0 - 0.85 * peek, 1.75], [-0.6, 0.6, 0.35]);
    hand(0, hit2, [2.9, 5.0, 0.4], [0.7, 0.8, 0]);
    hand(1, hit2, [2.6, 3.6, 0.6], [0.7, -0.5, 0]);
    both(empty, [1.35, 3.55, 1.7], [-0.15, 0.95, 0.25]);
    both(ramp(5.4, 5.8, s), SIDE[0], SIDE[1]);
    P.rx += 0.05 * ramp(5.3, 5.8, s) + 0.03 * empty;
    F.mood =
      s < 0.9
        ? 'wink'
        : s < 1.8
          ? 'shock'
          : s < 3.86
            ? peek > 0.3
              ? 'smug'
              : 'shock'
            : s < 4.3
              ? 'stun'
              : s < 5.2
                ? 'shock'
                : 'sniff';
    F.look = s < 0.9 ? 0.5 : s > 4.5 && s < 5.3 ? (s % 0.8 < 0.4 ? -0.8 : 0.8) : 0;
    F.up = s < 0.9 ? -0.9 : s > 1.2 && s < 1.9 ? -1 : s > 4.4 ? -0.7 : 0;
    F.brow = 0.8;
  }
  // Falls over in one piece, face to the floor, mitts over the back of his head. Rises on his toes, peeks under the
  // edge, sinks back once. Then slowly all the way up.
  function surrender(t, p, F, calm) {
    const s = p * 4,
      fall = clamp01((s - 0.2) / 0.55) ** 2.2,
      boing = bounce(s - 0.75),
      quake = span(s, 0.98, 1.36, 0.06) + span(s, 2.12, 2.34, 0.05),
      peek = ramp(1.45, 1.75, s) * (1 - ramp(2.0, 2.15, s)) * 0.75 + ramp(2.35, 2.7, s),
      rise = ramp(2.95, 3.85, s);
    P.show = 'floor';
    P.lost = 1;
    P.door = 0.04;
    P.rx = (1.5 * fall - boing) * (1 - rise) - 0.52 * peek * (1 - rise);
    const over = ramp(0.05, 0.35, s) * (1 - ramp(3.05, 3.6, s));
    both(1, SIDE[0], SIDE[1]);
    both(over, [1.42, 5.3, -1.12 - mitts(s - 0.75)], [-1, 0.12, 0]);
    P.rx -= 0.022 * (0.5 + 0.5 * sin(t * 63)) * quake * calm;
    P.rz = 0.008 * sin(t * 63) * quake * calm;
    P.y0 += 0.035 * sin(t * 63 - 2.5) * quake * calm;
    P.y1 -= 0.035 * sin(t * 63 - 2.5) * quake * calm;
    both(ramp(3.5, 3.95, s), [1.0, 2.75, 1.25]);
    F.mood = s < 0.8 ? 'shock' : peek > 0.35 && rise < 0.6 ? 'shock' : rise > 0.6 ? 'sniff' : 'blink';
    F.brow = 1;
    F.up = 0.9 * peek * (1 - rise);
    F.look = peek > 0.6 && rise < 0.3 ? 0.7 * sin(s * 8) : 0;
  }
  // Somebody brings him his door back. He goes behind his arms; nothing; one eye. It hangs on one barrel only. He
  // stands ONE plate up, and does not look while the little one tips it over. And that was all right.
  function change(t, p, F, calm) {
    const s = p * LONG,
      c = moment(s),
      sad = 1 - ramp(ON, 2.3, s),
      reach_ = beat(s, 2.38, 2.56, 2.66, 2.86),
      wince = beat(s, 2.7, 2.8, 2.98, 3.1);
    P.show = 'try';
    P.q = s;
    P.haul = s;
    P.hang = c.hang;
    P.door = AJAR * c.on + 0.5 * c.jolt;
    both(sad, [1.0, 2.75, 1.25]);
    both(c.flinch * (1 - 0.6 * c.peek), [0.95, 4.75 - 0.3 * c.peek, 1.85], [-0.5, 0.8, 0.1]);
    both(c.fly * (1 - c.on) + c.jolt, OUT[0], OUT[1]);
    hand(0, reach_, [2.5, 3.0, 1.9], [0.35, -0.75, 0.55], 1);
    both(c.proud * 0.9, [1.5, 3.0, 1.5], [-0.6, -0.2, 0.3]);
    both(beat(s, 3.02, 3.14, 3.3, 3.5), UP[0], UP[1]);
    P.rx = 0.05 * sad - 0.17 * c.flinch + 0.1 * c.peek + 0.14 * c.jolt + 0.08 * c.amazed + 0.13 * reach_ - 0.06 * wince;
    P.rz = 0.012 * sin(t * 61) * c.flinch * (1 - c.peek) * calm + 0.05 * c.jolt * sin(s * 40) + 0.05 * reach_;
    P.ry = 0.1 * ramp(0.1, 0.4, s) * (1 - ramp(ON, 2.3, s)) - 0.3 * ramp(2.36, 2.56, s) * (1 - ramp(3.3, 3.55, s));
    hopUp(s, 3.06, 0.26, 0.28);
    F.mood =
      s < 0.32
        ? 'sniff'
        : c.flinch > 0.4 && !(c.peek > 0.5) && s < 1.6
          ? 'stun'
          : s < 1.6
            ? 'wink'
            : s < 2.4
              ? 'shock'
              : s < 2.72
                ? 'smug'
                : s < 3.02
                  ? 'grit'
                  : 'haha';
    F.brow = s < 3 ? 1 : 0.6;
    F.look = s < ON ? 0.6 * (1 - c.drag) + 0.1 : s < 2.4 ? 0 : -0.7;
    F.up = s < 2.4 && s > ON ? -0.9 : -0.6;
    F.much = 0.85;
  }
  // Later: the whole row, set up with great care, and the smallest one gives the push. Then his finger runs along the
  // row, and one after the other they get up.
  // He turns with his finger in four steps: he rocks onto one foot and swings round it. [from, to, angle before, angle
  // after, the foot that stays]
  const TURNS = [
    [2.3, 2.5, 0, -0.3, 1],
    [2.62, 2.87, -0.3, 0.06, -1],
    [3.02, 3.27, 0.06, 0.42, 1],
    [3.55, 3.85, 0.42, 0, -1],
  ];
  function turnBy(s) {
    let x = 0,
      z = 0;
    for (const [a, b, r0, r1, f] of TURNS) {
      if (s <= a) break;
      const k = clamp01((s - a) / (b - a)),
        r = mix(r0, r1, ease(k));
      P.ry = r;
      x += f * FOOT[0] * (cos(r0) - cos(r));
      z += f * FOOT[0] * (sin(r) - sin(r0));
      P.rz -= 0.085 * f * sin(PI * k);
    }
    const home = 1 - clamp01((s - 3.55) / 0.3);
    P.x += x * home;
    P.z += z * home;
  }
  function helps(t, p, F, calm) {
    const s = p * 4,
      up = ramp(2.3, 2.48, s) * (1 - ramp(3.55, 3.9, s)),
      along = clamp01((s - 2.5) / 0.96),
      joy = beat(s, 1.75, 1.9, 2.1, 2.3);
    P.show = 'row';
    P.q = s;
    P.chums = 1;
    P.hang = 1;
    P.door = AJAR + 0.05 * sin(PI * p) ** 2;
    hand(
      0,
      up,
      [mix(3.1, -0.3, along), 3.15 - 0.35 * sin(PI * along), mix(1.0, 1.75, sin(PI * along))],
      [mix(0.7, -0.6, along), -0.35, 0.75],
      1,
    );
    turnBy(s);
    both(joy, UP[0], UP[1]);
    hopUp(s, 1.8, 0.3, 0.26);
    P.rz += -0.045 * sin(PI * clamp01((s - 0.7) / 1.0)) * cos(clamp01((s - 0.7) / 1.0) * PI) * calm;
    P.rx = 0.05 * (1 - joy) + 0.1 * up;
    F.look =
      s < 0.7 ? -0.9 : s < 1.75 ? mix(-0.9, 0.9, clamp01((s - 0.7) / 0.95)) : s < 2.4 ? 0 : mix(-0.9, 0.9, along) * up;
    F.up = -0.5;
    F.mood = joy > 0.2 ? 'haha' : s < 0.7 || s > 2.5 ? 'smug' : 'manic';
    F.brow = 0.6;
  }
  function die(t, p, F, calm) {
    const s = p * 1.9,
      c = ramp(0, 0.52, s);
    P.shake = 2.4 * c;
    P.rz = 0.12 * sin(s * 22) * c * calm;
    P.door = 0.9 * c * abs(sin(s * 19));
    both(c, OUT[0], OUT[1]);
    F.mood = s < 0.2 ? 'shock' : 'ko';
    F.glow = c;
    if (s > 0.55) {
      P.burst = s - 0.55;
      P.shake = 0;
      P.rz = 0;
      P.door = 0;
    }
  }

  // Two small stories: a plate he stands on the floor with great care falls over as soon as he looks away. And he
  // conducts a row nobody else can see.
  function fidget(t, F, calm) {
    const a = now(t, 8, 3.6, 0.5),
      h = now(t, 8, 3.0, 4.7);
    if (a >= 0) {
      const s = a * 3.6,
        d = ramp(0.1, 0.35, s) * (1 - ramp(1.5, 1.8, s));
      P.show = 'one';
      P.q = s;
      P.door = 1.5 * beat(s, 0.0, 0.18, 0.4, 0.6) + 1.5 * beat(s, 3.0, 3.15, 3.3, 3.5);
      P.rx = mix(P.rx, 0.26, d);
      hand(0, 1 - ramp(3.3, 3.6, s), ...SIDE);
      hand(0, d, [1.0, 2.4, 2.0], [0.25, -0.8, 0.5], 1);
      hand(0, beat(s, 1.8, 2.0, 2.2, 2.4), ...FINGER);
      F.mood = s < 1.5 ? 'wink' : s < 2.15 ? 'smug' : s < 2.5 ? 'blink' : 'angry';
      F.up = d > 0.4 || s > 2.3 ? -0.9 : 0.4;
      F.look = s > 1.75 && s < 2.2 ? 0.9 : 0;
      hopUp(s, 2.95, 0.25, 0.25);
    } else if (h >= 0) {
      const s = h * 3.0,
        on = ramp(0, 0.2, s) * (1 - ramp(2.75, 3.0, s)),
        w = s * 6.2;
      both(on, [2.0, 4.0, 1.3], [0, 0.9, 0.4], 1);
      P.x0 += 0.5 * sin(w) * on;
      P.y0 += 0.45 * abs(sin(w)) * on;
      P.x1 += 0.5 * sin(w) * on;
      P.y1 += 0.45 * abs(sin(w)) * on;
      P.rz = 0.03 * sin(w) * on * calm;
      const end = beat(s, 2.3, 2.38, 2.6, 2.75);
      both(end, [2.6, 5.2, 0.6], [0.3, 1, 0]);
      F.mood = end > 0.2 ? 'manic' : 'yawn';
      F.look = 0.5 * sin(w) * on;
    }
  }

  // ---- numbers into joints
  const e = new T.Euler(),
    v = V(),
    w = V(),
    z1 = V(),
    sh = V(),
    wr = V(),
    el = V(),
    dir = V(),
    back = V(),
    M = new T.Matrix4(),
    I = new T.Matrix4(),
    R = new T.Matrix4(),
    B = new T.Matrix4(),
    Q = new T.Quaternion(),
    Q2 = new T.Quaternion(),
    one = V(1, 1, 1),
    rest = Object.fromEntries(Object.entries(J).map(([n, j]) => [n, j.position.clone()])),
    Y = V(0, 1, 0);
  // The slab tips over the bottom edge on the side it leans to: that corner stays on the floor.
  function tilt(rx, ry, rz) {
    const px = rz < 0 ? FOOT[0] : -FOOT[0],
      pz = rx > 0 ? FOOT[2] : FOOT[1];
    J.stand.quaternion.setFromEuler(e.set(rx, 0, rz, 'XYZ'));
    v.set(-px, 0, -pz).applyQuaternion(J.stand.quaternion);
    v.x += px;
    v.z += pz;
    J.stand.quaternion.premultiply(Q.setFromAxisAngle(Y, ry));
    v.applyAxisAngle(Y, ry);
    J.stand.position.set(v.x + P.x, v.y + P.y, v.z + P.z);
  }
  function apply() {
    const t = P.t,
      wob = P.shake * P.calm,
      burst = P.burst >= 0;
    for (const n in J) {
      J[n].position.copy(rest[n]);
      J[n].quaternion.identity();
      J[n].scale.setScalar(1);
      J[n].visible = true;
    }
    const still = burst || abs(P.rx) > 0.7 ? 0 : 1;
    tilt(P.rx + G.rx.x * still + 0.006 * wob * sin(t * 91), P.ry, P.rz + G.rz.x * still + 0.008 * wob * sin(t * 83));
    J.stand.updateMatrix();
    I.copy(J.stand.matrix).invert();
    J.door.rotation.y = max(0, min(2.2, P.door + (P.door > 0.02 ? G.door.x : max(0, G.door.x * 0.3))));
    J.latch.rotation.z = (PI / 2) * P.latch;
    J.legL.rotation.x = P.legs;
    J.legR.rotation.x = -P.legs;
    J.latch.visible = !P.lost;
    if (P.carry >= 0) {
      const s = P.q - DEALT(P.carry);
      dealt(P.carry, s, M);
      v.set(0, TH, 0).applyMatrix4(M);
      P.X0 = v.x - 0.55 * sin(P.ry) - 0.3 * cos(P.ry);
      P.Y0 = v.y + 0.62;
      P.Z0 = v.z - 0.55 * cos(P.ry) + 0.3 * sin(P.ry);
    }
    for (const i of [0, 1]) {
      const s = i ? 1 : -1,
        n = i ? 'L' : 'R',
        c = 1 - P['g' + i],
        g = P['g' + i];
      sh.set(s * SHOULDER[0], SHOULDER[1], SHOULDER[2]);
      wr.set(s * (P['x' + i] + D[i][0].x * c), P['y' + i] + D[i][1].x * c, P['z' + i] + D[i][2].x * c);
      if (g > 0) wr.lerp(v.set(P['X' + i], P['Y' + i], P['Z' + i]).applyMatrix4(I), g);
      reach(sh, wr, UPPER, FORE, w.set(s, -0.5, -0.35), el);
      const arm = J['arm' + n],
        fore = J['fore' + n],
        mitt = J['mitt' + n];
      back.set(s * 0.5, 0.1, 1);
      stand(arm, v.subVectors(sh, el), back);
      stand(fore, v.subVectors(el, wr), back);
      Q2.copy(fore.quaternion);
      fore.quaternion.premultiply(Q.copy(arm.quaternion).invert());
      back.x *= 1 - g;
      dir.set(s * P['u' + i], P['v' + i], P['w' + i]);
      const k = min(1, dir.length());
      v.subVectors(wr, el).normalize();
      if (k > 0.001) dir.normalize().lerp(v, 1 - k);
      else dir.copy(v);
      dir.x += 1.4 * s * k * (1 - k) * (1 - g);
      dir.z += 1.4 * k * (1 - k) * (1 - g) * (abs(P.rx) > 0.7 ? 0 : 1);
      stand(mitt, v.copy(dir).negate(), back);
      mitt.quaternion.premultiply(Q.copy(Q2).invert());
      J['curl' + n].rotation.x = -1.75 * P['c' + i];
    }
    J['stump door'].visible = !!J.door.userData.off || (P.haul >= 0 && P.haul < ON);
    if (P.hang) {
      J.door.rotation.z = CROOKED * P.hang;
      J.latch.rotation.z = 0.5 * P.hang;
    }
    if (P.haul >= 0) {
      if (P.haul < ON) putInAll(J.door, all, door(P.haul, matrixIn(all, J.door, M), C));
      changing(me.kids, P.haul);
    } else if (P.chums) helping(me.kids, P.p * 4);
    else me.kids.visible = false;
    tiles();
    me.clock.value = t;
    live.dizzy = P.dizzy;
    if (burst) fly(P.burst);
    const F = P.F,
      face = me.face;
    face.express(F.mood, F.much ?? 1);
    face.look(max(-1, min(1, F.look)), max(-1, min(1, F.up)));
    face.brow = F.brow;
    face.glow = F.glow;
    face.flash = clamp01(S.flash ?? 0);
    face.reduce = !!S.reduce;
    const fl = me.paint?.shared?.uFlash;
    if (fl) fl.value = clamp01(S.flash ?? 0) * (S.reduce ? 0.02 : 0.1);
  }

  // ---- every plate: in his belly, in the air, on its feet, tipping, or flat on the floor
  const belly = Array.from({ length: 5 }, (_, i) =>
      new T.Matrix4().makeRotationY(PI / 2).setPosition((i - 2) * SLOT[0], SLOT[1], SLOT[2]),
    ),
    HID = new T.Matrix4().makeScale(0.0001, 0.0001, 0.0001).setPosition(0, 1.8, 0);
  const inside = (i, o) => o.multiplyMatrices(J.stand.matrix, belly[((i % 5) + 5) % 5]),
    stands = (r, a, o, x = 0, z = 0) => {
      o.makeRotationY(r.a);
      o.setPosition(r.x + x, 0, r.z + z);
      return o
        .multiply(R.makeTranslation(0, 0, TD / 2))
        .multiply(R.makeRotationX(a))
        .multiply(R.makeTranslation(0, 0, -TD / 2));
    };
  const q0 = new T.Quaternion(),
    q1 = new T.Quaternion(),
    p0 = V(),
    p1 = V(),
    s0 = V();
  // From one place to another in a bow, with whole somersaults on the way; never under the floor.
  function hop(A0, A1, u, h, turns, o) {
    A0.decompose(p0, q0, s0);
    A1.decompose(p1, q1, s0);
    const k = clamp01(u);
    p0.lerp(p1, k);
    p0.y += 4 * h * k * (1 - k);
    q0.slerp(q1, k);
    if (turns) q0.multiply(Q.setFromAxisAngle(z1.set(1, 0, 0), turns * TAU * k));
    o.compose(p0, q0, one);
    return above(o);
  }
  const above = (o) => {
    const E = o.elements;
    let low = 9;
    for (const x of [-TW / 2, TW / 2])
      for (const y of [0, TH])
        for (const z of [-TD / 2 - 0.05, TD / 2]) low = min(low, E[1] * x + E[5] * y + E[9] * z + E[13]);
    if (low < 0) E[13] -= low;
    return o;
  };
  const FL = (x, z, a, face = 1) =>
      new T.Matrix4()
        .makeRotationY(a)
        .setPosition(x, TD / 2, z)
        .multiply(new T.Matrix4().makeRotationX((face * PI) / 2))
        .multiply(new T.Matrix4().makeTranslation(0, -TH / 2, 0)),
    SPILL = [FL(-2.9, 2.9, 0.5), FL(2.7, 3.4, -0.4), FL(-1.1, 4.2, 1.9), FL(1.0, 5.0, 0.2), FL(3.9, 1.0, 1.2)],
    AWAY = [FL(-2.9, 2.9, 0.5), FL(3.3, 2.2, -0.4), FL(-3.4, -0.4, 1.9), FL(3.6, -1.2, 0.2), FL(-2.9, 5.0, 1.2)],
    THROWN = [FL(-3.0, 6.2, -0.5), FL(0.2, 6.8, 0), FL(3.1, 6.1, 0.5)],
    ONE = { x: -0.5, z: 2.9, a: 0 },
    A = new T.Matrix4(),
    C = new T.Matrix4();
  // Out of the belly: first straight on through the open door until it is clear of him, then to its place. Into the
  // belly: the same way back.
  const F0 = new T.Matrix4(),
    F1 = new T.Matrix4(),
    doorway = (slot, k) =>
      inside(slot, F0)
        .premultiply(F1.copy(J.stand.matrix).invert())
        .premultiply(R.makeTranslation(0, 0, CLEAR * k))
        .premultiply(J.stand.matrix);
  function dealt(i, s, o) {
    const fly = FLY(i),
      u = s / fly,
      hd = byHand(i);
    if (u < 1) {
      if (u < 0.42) return o.copy(doorway(i, ease(u / 0.42)));
      return hop(doorway(i, 1), stands(RING[i], 0, C), (u - 0.42) / 0.58, hd ? 0.15 : 1.1, hd ? 0 : i % 2 ? 1 : -1, o);
    }
    stands(RING[i], 0, o);
    if (hd)
      o.multiply(R.makeRotationY(0.2 * (1 - ramp(0.24, 0.42, s)) + 0.05 * sin(s * 50) * (1 - ramp(0.34, 0.42, s))));
    return o;
  }
  function tiles() {
    const m = me.tiles,
      q = P.q,
      set = (i, o) => m.setMatrixAt(i, o);
    for (let i = 0; i < TILES; i++) set(i, HID);
    const keep = (n) => {
        for (let i = 0; i < 5; i++) if (!n.includes(i)) set(TILES - 1 - i, inside(i, M));
      },
      shows = P.show;
    if (P.burst >= 0) {
      const s = P.burst;
      for (let i = 0; i < 5; i++) {
        const a = i * 1.26 + 0.6,
          end = FL(cos(a) * (3.4 + (i % 2)), sin(a) * (3.4 + (i % 2)), a);
        set(i, hop(inside(i, A), end, s / (0.75 + 0.06 * i), 2.6 + 0.4 * i, 1 + (i % 2), C));
      }
    } else if (shows === 'ring') {
      const fall = topple(RING, q - 4.4 - TIP, q - 4.4 < HIT + 0.12 ? 0.44 : 9);
      keep(q > DEALT(ROW - 5) && q < 7.6 ? [0, 1, 2, 3, 4].filter((i) => q > DEALT(ROW - 5 + i)) : []);
      for (let i = 0; i < ROW; i++) {
        const s = q - DEALT(i);
        if (s < 0) continue;
        if (s < (byHand(i) ? 0.45 : FLY(i))) dealt(i, s, M);
        else {
          const r = byHand(i) ? 9 : s - FLY(i),
            wob = 0.13 * Math.exp(-7 * r) * abs(sin(r * 24));
          stands(RING[i], max(wob, fall[i]), M);
        }
        set(i, M);
      }
    } else if (shows === 'home') {
      const fall = topple(RING, 9);
      for (let i = 0; i < ROW; i++) {
        const s = q - HOME(i),
          slip = i === ROW - 1 ? -1.9 * ramp(0.95, 1.15, q) : i === ROW - 2 ? -0.9 * ramp(0.95, 1.15, q) : 0;
        stands(RING[i], i === ROW - 1 && q > 0 ? PI / 2 : fall[i], A, i > ROW - 3 ? 0.1 * slip : 0, slip);
        if (s <= 0) set(i, A);
        else if (s < 0.5)
          set(
            i,
            s < 0.34 ? hop(A, doorway(i, 1), s / 0.34, 2.2, 1, M) : M.copy(doorway(i, 1 - ease((s - 0.34) / 0.16))),
          );
      }
      keep([0, 1, 2, 3, 4].filter((i) => q < HOME(i) + 0.5 && q < 3.9));
    } else if (shows === 'deal') {
      keep(q > 0.16 && q < 2.05 ? [1, 2, 3, ...(q > 1.15 && q < 1.9 ? [0] : [])].filter(() => q < 1.95) : []);
      [2, 1, 3].forEach((slot, i) => {
        const s = q - 0.16 - 0.03 * i;
        if (s <= 0 || q > 2.45) return;
        const gone = ramp(1.75, 2.0, q);
        hop(inside(slot, A), THROWN[i], out(s / 0.5), 0.35, 0, M);
        if (gone > 0) hop(THROWN[i], inside(slot, C), gone, 2.2, 1, M);
        set(i, M);
      });
      const s = q - 1.15;
      if (s > 0 && s < 0.9) {
        const end = AWAY[0];
        inside(0, A);
        B.makeRotationX(0.5).setPosition(0, 4.4, 1.75);
        if (s < 0.14) hop(A, B, s / 0.14, 0, 0, M);
        else if (s < 0.6) hop(B, end, (s - 0.14) / 0.46, 0.7, 1, M);
        else hop(end, A.copy(inside(0, C)), (s - 0.6) / 0.25, 1.5, 0, M);
        if (s < 0.85) set(5, M);
      }
    } else if (shows === 'spill') {
      stands(RING[0], 0.12 * beat(q, 0.9, 0.96, 1.0, 1.1), A);
      set(6, A);
      for (let i = 0; i < 5; i++) {
        const s = q - 1.0 - 0.09 * i;
        inside(i, A);
        if (s <= 0) {
          set(i, A);
          continue;
        }
        if (i < 4) {
          set(i, hop(A, SPILL[i], s / 0.6, 0.55 + 0.2 * (i % 2), 1, M));
          continue;
        }
        A.copy(J.stand.matrix).multiply(R.makeRotationX(-0.08).setPosition(0, P.y0 - 0.1 - 0.62, 2.12));
        if (q < 2.2) hop(inside(i, C), A, ramp(1.55, 2.2, q), 0.1, 0, M);
        else if (q < 3.9) M.copy(A);
        else hop(A, SPILL[4], (q - 3.9) / 0.62, 1.7, 2, M);
        set(i, M);
      }
    } else if (shows === 'floor') AWAY.forEach((o, i) => set(i, o));
    else if (shows === 'try')
      AWAY.forEach((o, i) => {
        if (i || q < 2.5) {
          set(i, o);
          return;
        }
        const u = (q - 2.5) / 0.24,
          k = tips(q),
          knock = q > 3.02 ? 0.1 * abs(sin((q - 3.02) * 14)) * Math.exp(-7 * (q - 3.02)) : 0;
        if (u < 1) hop(o, stands(STANDS, 0, C), u, 0.7, 0, M);
        else stands(STANDS, (PI / 2) * k - knock, M);
        set(0, M);
      });
    else if (shows === 'row') {
      keep([]);
      const fall = topple(ARC, q - 0.62);
      for (let i = 0; i < HOMEROW; i++) {
        const s = q - 2.6 - i * 0.12,
          up = ease(s / 0.2);
        stands(
          ARC[i],
          fall[i] * (1 - up) +
            0.1 * abs(sin(max(0, s - 0.2) * 22)) * Math.exp(-7 * max(0, s - 0.2)) * (s > 0.2 ? 1 : 0),
          M,
        );
        M.elements[13] += 0.4 * sin(PI * clamp01(s / 0.22));
        set(i, M);
      }
    } else if (shows === 'one') {
      keep(q > 0.2 && q < 3.35 ? [2] : []);
      if (q > 0.2 && q < 3.35) {
        const r = max(0, q - 2.2),
          a = min(PI / 2, 9 * r * r) - (r > 0.42 ? 0.12 * abs(sin((r - 0.42) * 14)) * Math.exp(-6 * (r - 0.42)) : 0);
        if (q < 0.55) hop(inside(2, A), stands(ONE, 0, C), (q - 0.2) / 0.35, 0.5, 0, M);
        else if (q < 3.0) {
          stands(ONE, a, M);
          if (q < 1.5)
            M.multiply(
              R.makeRotationY(0.16 * (1 - ramp(0.9, 1.4, q)) + 0.05 * sin(q * 19) * beat(q, 0.8, 0.9, 1.3, 1.45)),
            );
        } else hop(stands(ONE, PI / 2, C), inside(2, A), (q - 3.0) / 0.35, 1.6, 1, M);
        set(5, M);
      }
    } else keep([]);
    m.instanceMatrix.needsUpdate = true;
  }
  const fly = pieces(J, all, [
    ['top', [0, 0, 0], 0.9, [0.5, 7, -1.2], [-0.25, 0.4, 0]],
    ['low', [0, 0, 0], 0.8, [-0.4, 3.5, 0.6], [0.2, -0.3, 0]],
    ['door', [-1.1, 0, 0.1], 0.2, [-1.6, 8, 3.8], [1.45, 0.6, 0]],
    ...[
      [1, 'L'],
      [-1, 'R'],
    ].flatMap(([s, n]) => [
      ['arm' + n, [0, -0.5, 0], 0.3, [s * 4.6, 7 + s, -0.6], [0.6, 0.5, s * 1.57]],
      ['fore' + n, [0, -0.5, 0], 0.3, [s * 3.4, 9, 2.4], [1.57, 0.8 * s, 0]],
      ['mitt' + n, [0, -0.6, 0], 0.3, [s * 5.4, 10 - s, 1.0], [1.57, 0, s * 0.8]],
      ['leg' + n, [0, -0.6, 0.2], 0.4, [s * 2.9, 5, -3 * s], [0, 0.6 * s, s > 0 ? 0 : 1.57]],
    ]),
  ]);

  function pose(s) {
    S = s;
    const { time: t = 0, phase: k = 'idle' } = s,
      old = P,
      tag = k + (s.extra?.act ?? '') + (s.mode ?? '');
    aim(s);
    if (tag !== wasK || t < wasT) {
      from =
        k !== 'strike' && k !== 'die' && k !== 'recover' && t >= wasT && t - wasT < 0.12 && old.burst < 0 ? old : null;
      start = t;
    }
    wasK = tag;
    wasT = t;
    const left = from ? 1 - ease((t - start) / 0.14) : 0;
    if (left > 0)
      for (const n in P) if (typeof P[n] === 'number' && !KEEP.includes(n)) P[n] = mix(P[n], from[n] ?? P[n], left);
    apply();
  }

  // ---- time passes
  const was = V(),
    vel = V(),
    acc = V(),
    here = V(),
    turned = new T.Quaternion(),
    root = V(),
    rootWas = V(),
    hw = V();
  let seen = 0;
  const passed = (x) => qWas < x && P.q >= x && P.q - qWas < 0.3;
  function tick(dt) {
    if (dt > 0) {
      dt = min(dt, 0.1);
      const size = me.root.scale.x || 1,
        fx = me.fx;
      J.top.updateWorldMatrix(true, false);
      here.setFromMatrixPosition(J.top.matrixWorld).divideScalar(size);
      J.top.getWorldQuaternion(turned).invert();
      acc.set(0, 0, 0);
      if (seen && here.distanceTo(was) < 40 * dt + 0.3) {
        acc.copy(here).sub(was).divideScalar(dt);
        v.copy(acc);
        acc
          .sub(vel)
          .divideScalar(max(dt, 1 / 60))
          .clampLength(0, 200);
        if (seen < 2) acc.set(0, 0, 0);
        vel.copy(v);
        seen = 2;
      } else {
        vel.set(0, 0, 0);
        seen = 1;
      }
      was.copy(here);
      acc.applyQuaternion(turned);
      root.copy(me.root.position).divideScalar(size);
      const go = hypot(root.x - rootWas.x, root.z - rootWas.z) / dt;
      speed = go > 0.4 && go < 12 ? mix(speed ?? go, go, 0.35) : null;
      rootWas.copy(root);
      const a = acc.multiplyScalar(P.calm);
      run(G.rx, dt, 0);
      run(G.rz, dt, 0);
      run(G.door, dt, P.door, -a.x * 0.05 - a.z * 0.05);
      for (const i of [0, 1]) {
        hw.set(P['x' + i], P['y' + i], P['z' + i]);
        [hw.x, hw.y, hw.z].forEach((x, n) => run(D[i][n], dt, x, n === 1 ? -a.y * 0.12 : 0));
      }
      if (P.show === 'ring') {
        for (let i = 0; i < ROW; i++)
          if (passed(DEALT(i) + FLY(i)))
            fx?.emit('puff', { on: all, at: [RING[i].x, 0.05, RING[i].z], n: 2, r: 0.16, speed: 1 });
        for (let i = 0; i < ROW; i++)
          if (passed(4.4 + TIP + (i + 1) * CHAIN))
            fx?.emit('sparks', { on: all, at: [RING[i].x, 1.4, RING[i].z], n: 3, speed: 3 });
        if (passed(4.4 + HIT)) fx?.emit('clink', { on: all, at: [0, 1.6, -BACK - 0.1], dir: [0, 0, -1], r: 0.5 });
        if (passed(4.4 + SLAM)) {
          fx?.emit('slam', { on: all, at: [0, 0.02, 4.6], r: 2.6 });
          fx?.emit('puff', { on: all, at: [0, 0.1, 6.6], n: 9, r: 0.36, speed: 3.6 });
          G.door.v += 4;
        }
      }
      if (P.show === 'spill') {
        if (passed(0.95)) {
          fx?.emit('sparks', { on: J.door, at: [-2.2, 0, 0.3], n: 14, speed: 5 });
          fx?.emit('clink', { on: J.door, at: [-2.2, 0, 0.3], dir: [0, 0, 1], r: 0.5 });
        }
        for (let i = 0; i < 4; i++)
          if (passed(1.6 + 0.09 * i))
            fx?.emit('puff', {
              on: all,
              at: [SPILL[i].elements[12], 0.05, SPILL[i].elements[14]],
              n: 3,
              r: 0.2,
              speed: 1.4,
            });
        if (passed(3.9)) fx?.emit('clink', { on: J.top, at: [-1.0, -0.6, 2.0], dir: [0, 0, 1], r: 0.5 });
      }
      if (P.show === 'deal' && passed(0.17))
        fx?.emit('puff', { on: J.low, at: [0, 0, 1.4], dir: [0, 0, 1], n: 7, r: 0.3, speed: 4.5 });
      if (P.show === 'deal' && passed(1.29))
        fx?.emit('clink', { on: J.top, at: [0, -0.6, 1.3], dir: [0, 0, 1], r: 0.55 });
      const lies = P.rx > 1.3;
      if (lies && !downWas && P.show === 'floor')
        fx?.emit('puff', { on: all, at: [0, 0.1, 6.4], n: 7, r: 0.3, speed: 2.6 });
      downWas = lies;
      qWas = P.q;
      if (P.burst >= 0 && burstWas < 0)
        fx?.emit('blast', { on: J.stand, at: [0, 3.5, 0], r: 1.6, colors: ['red', 'blue', 'brass', 'yellow'] });
      burstWas = P.burst;
      const k = floor(((S.time ?? 0) + 0.7) / 3.1);
      if (k !== winks) {
        winks = k;
        if (S.phase === 'idle') me.face.blink();
      }
    }
    me.face.tick(dt);
  }
  pose(S);
  return {
    pose,
    tick,
    punch([x, , z], power = 1) {
      G.rx.v += 1.6 * z * power;
      G.rz.v -= 1.6 * x * power;
      G.door.v += 5 * power;
    },
  };
}
