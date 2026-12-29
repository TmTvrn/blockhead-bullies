// How the beetle moves. He believes he is a grand champion: every fight starts with a bow and the full ceremony.
// `aim()` turns a state into plain numbers (P), `apply()` turns numbers and springs into joints, `tick()` runs springs and cues.
// A body frame for feet: with a0..a3 = 1 a foot hangs on him instead of standing on the floor. What broke off is thrown by `toss`, exact at any time.
import { split } from '../gravitydrop/split.js';
import { makeSeam } from '../gravitydrop/seam.js';
import * as T from 'three';
import { ease, clamp01, hop } from '../../../../game/src/core/math.js';
import { PI, sin, cos, max, min, abs, beat } from '../../../../game/src/actors/kit/curves.js';
import { SCALE } from '../../../bullies-v2/rig.js';
import { clock } from '../../kit/stuff.js';
import { weld } from '../../kit/weld.js';
import { BODY, AXLE, PIN, LUG, CYL, HIP, L1, L2, ANKLE, STANCE, LEGS, SIDE, CASE, CARRY, GRIP, DOOR } from './model.js';
const { exp, floor, sqrt, hypot, round } = Math,
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  mix = (a, b, k) => a + (b - a) * k,
  U = 1 / SCALE,
  NONE = Object.freeze({});
const TOUCH = -0.195,
  WALK = 1.2 * U,
  PACE = 1.45,
  STAND = 0.6,
  G = 34; // horns closed until the tips meet; walking speed; steps a second; how long a foot stands; gravity of toys
export const CARD = {
  name: 'Bonzo',
  line: 'A grand champion of the ring who bows first, charges second and thinks last.',
  weapon: 'He spreads his horns, scrapes the floor with them, charges and flips you over his back.',
  tool: 'Punch the brass hinge pins of the horns while he bows or lies on his back: first one falls, then the other.',
  helps: 'His horns carry beams and little passengers, very carefully.',
  size: [2.1, 3.7, 11],
};
const act = (what, time) => ['act', time, { extra: { act: what } }];
const T_WIND = 5.44,
  T_STRIKE = 1.4,
  T_OVER = 4.2,
  T_OPEN = 1.7,
  T_RUNG = 2.5,
  T_FID = 8.4,
  T_DIS = 7.2,
  T_SUR = 5.2,
  T_HELP = 4.8,
  T_DIE = 2;
export const REEL = {
  'Sumo!': [
    ['notice', 0.45],
    ['wind', T_WIND],
    ['strike', T_STRIKE],
    ['recover', T_OVER],
  ],
  'Horn clap!': [
    ['notice', 0.45],
    ['wind', T_OPEN, { mode: 'clap' }],
    ['strike', 0.55, { mode: 'clap' }],
    ['recover', T_RUNG, { mode: 'clap' }],
  ],
  Walk: [['idle', 2.4, { move: 1 }]],
  Fidget: [['idle', T_FID, { calm: true }]],
  Laugh: [['laugh', 1.7]],
  Gasp: [['gasp', 0.6]],
  Panic: [['panic', 1.3]],
  Punched: [['ouch', 0.34, { hit: 1 }]],
  Dizzy: [['stun', 1.9, { hit: 1 }]],
  Disarmed: [act('disarmed', T_DIS)],
  Surrender: [act('surrender', T_SUR)],
  Helps: [act('helps', T_HELP), act('helps', T_HELP)],
  'Knocked out': [['die', T_DIE]],
};
export const SOLES = LEGS.map(([n]) => 'foot' + n);
const spring = (w, damp, lag, limit) => ({ x: 0, v: 0, w, damp, lag, limit, was: null });
function run(s, dt, want, push = 0) {
  if (s.was !== null) s.x -= (want - s.was) * s.lag;
  s.was = want;
  for (let left = dt; left > 1e-6; left -= 1 / 240) {
    const h = min(left, 1 / 240);
    s.v += (push - s.w * s.w * s.x - 2 * s.damp * s.w * s.v) * h;
    s.x += s.v * h;
  }
  if (!Number.isFinite(s.x + s.v)) {
    s.x = s.v = 0;
    s.was = null;
  }
  if (abs(s.x) > s.limit) {
    s.x = max(-s.limit, min(s.limit, s.x));
    s.v *= 0.4;
  }
}
const rnd = (n) => {
    const v = sin(n * 127.1 + 11.3) * 43758.5453;
    return v - floor(v);
  },
  Q = (x, y, z, o = 'YXZ') => new T.Quaternion().setFromEuler(new T.Euler(x, y, z, o));
const down = (t, a, b) => ease((t - a) / (b - a)),
  fall = (t, a, b) => clamp01((t - a) / (b - a)) ** 2,
  ring = (t, a, w, d) => (t > a ? exp(-(t - a) * d) * sin((t - a) * w) : 0); // ring: a struck spring from the moment a

export function makeActing(me) {
  weld(me);
  split(me, 'yoke', 2, (v) => (v.x > 0 ? 0 : 1));
  /* two hinges with nothing between them */ const J = me.joints,
    live = (me.live = { dizzy: 0 }),
    F0 = { mood: 'idle', look: 0, up: 0, brow: 0, glow: 0 };
  const fresh = () => {
    const p = {
      x: 0,
      y: 0,
      z: 0,
      rx: 0,
      ry: 0,
      rz: 0,
      over: 0,
      hx: 0,
      hrx: 0,
      hry: 0,
      hrz: 0,
      hood: 0,
      k: 0.1,
      qL: 0.02,
      qR: 0.02,
      cL: 0,
      cR: 0,
      fan: 0,
      shake: 0,
      fork: 0,
      tip: 0,
      slide: 0,
      rise: 0,
      palL: 0,
      palR: 0,
      palLean: 0,
      palTurn: 0,
      palHop: 0,
      dL: 0,
      dR: 0,
      knot: 1,
    };
    for (let i = 0; i < 4; i++)
      Object.assign(p, { ['x' + i]: 0, ['y' + i]: 0, ['z' + i]: 0, ['p' + i]: 0, ['w' + i]: 0, ['a' + i]: 0 });
    return p;
  };
  let P = fresh(),
    from = null,
    start = -9,
    fade = 0.14,
    wasK = '',
    wasT = -9,
    S = { time: 0, phase: 'idle', p: 0 },
    speed = null,
    fanAt = 0,
    winks = 0,
    rest = 0; // rest: when he began to stand still, his gags count from there
  const X = {
    rx: spring(13, 0.22, 0.25, 0.25),
    rz: spring(12, 0.2, 0.25, 0.25),
    y: spring(19, 0.26, 0.15, 0.2),
    hL: spring(23, 0.13, 0.45, 0.4),
    hR: spring(21, 0.13, 0.45, 0.4),
    k: spring(17, 0.2, 0.3, 0.4),
    hood: spring(30, 0.13, 0.5, 0.6),
    cL: spring(34, 0.13, 0.45, 0.5),
    cR: spring(31, 0.13, 0.45, 0.5),
    nod: spring(18, 0.18, 0.3, 0.3),
    tilt: spring(16, 0.18, 0.2, 0.3),
  };
  const foot = (i, x, y, z, p = 0, w = 0) => {
    P['x' + i] = x * LEGS[i][1];
    P['y' + i] = y;
    P['z' + i] = z;
    P['p' + i] = p;
    P['w' + i] = w * LEGS[i][1];
  }; // x: outwards
  // A small step from the old place to a new one, k 0..1: it is in the air while it moves.
  const step = (i, k, x, z, w = 0) => foot(i, x * k, 0.45 * hop(clamp01(k)), z * k, 0, w * k);
  // A foot that hangs on him: x, y, z from its place under him, in his own frame. k = how much.
  const hang = (i, k, x, y, z, p = 0) => {
    if (k <= 0) return;
    const s = LEGS[i][1];
    P['a' + i] = max(P['a' + i], k);
    P['x' + i] = mix(P['x' + i], x * s, k);
    P['y' + i] = mix(P['y' + i], y, k);
    P['z' + i] = mix(P['z' + i], z, k);
    P['p' + i] = mix(P['p' + i], p, k);
  };
  const paddle = (k, t, pace, big = 1) => {
    for (let i = 0; i < 4; i++) {
      const a = t * pace + [0, 2.2, 3.4, 5][i];
      hang(
        i,
        k,
        -0.35 + 0.3 * cos(a * 0.5) * big,
        0.5 + 0.38 * sin(a) * big,
        0.55 * cos(a) * big,
        0.5 * sin(a + 1) * big,
      );
    }
  };
  // Steps over the floor: [which feet, from, to, where]. A foot stands dead still between its steps.
  // In a fight a horn is really gone. heavy(): the side of the only one left, +1 = left, 0 = both or none.
  const off = (n) => !!J['horn' + n].userData.off,
    heavy = () => (off('L') === off('R') ? 0 : off('L') ? -1 : 1);
  let lastOff = 1;
  const wasOff = { L: false, R: false };
  const PAIR = [0, 1, 1, 0],
    travel = (t, z0, list, lift = 0.55) => {
      for (let i = 0; i < 4; i++) {
        let z = z0,
          x = 0,
          y = 0,
          pitch = 0;
        for (const [pair, a, b, to, side = 0] of list) {
          if (pair !== PAIR[i] || t <= a) continue;
          const k = clamp01((t - a) / (b - a));
          y = k < 1 ? lift * hop(k) : 0;
          pitch = k < 1 ? 0.3 * sin(2 * PI * k) : 0;
          z = mix(z, to, ease(k));
          x = mix(x, side, ease(k));
        }
        foot(i, 0, y, z, pitch);
        P['x' + i] = x;
      }
    };
  // All feet turned round him by `ang`, each as far as its own k says; between 0 and 1 it is in the air.
  const plant = (i, ang, k, lift = 0.45) => {
    const x = STANCE[0] * LEGS[i][1],
      z = STANCE[1][i < 2 ? 0 : 1] - BODY[2],
      a = ang * k,
      c = cos(a),
      s = sin(a),
      n = (k * 2) % 1;
    P['x' + i] = x * c + z * s - x;
    P['z' + i] = -x * s + z * c - z;
    P['y' + i] = lift * max(0, hop(n)) ** 0.5;
    P['w' + i] = a;
  };
  const horns = (q) => {
      P.qL = P.qR = q;
    },
    cases = (c) => {
      P.cL = P.cR = c;
    };

  // He waddles like a wrestler: two feet at a time, crosswise, his whole weight over the pair that stands.
  function walk(t, m, v = null, pace = PACE, lift = 0.7) {
    if (m < 0.01) return;
    v ??= speed ?? m * WALK;
    const a = min(1.0, (v * STAND) / pace / 2),
      up = min(1, m * 1.4);
    for (let i = 0; i < 4; i++) {
      const u = (((t * pace + (i === 0 || i === 3 ? 0 : 0.5)) % 1) + 1) % 1;
      if (u < STAND) foot(i, 0, 0, a * (1 - (2 * u) / STAND));
      else {
        const s = (u - STAND) / (1 - STAND);
        foot(i, 0.18 * sin(PI * s) * up, lift * up * sin(PI * s), -a * cos(PI * s), 0.35 * up * sin(2 * PI * s));
      }
    }
    const q = (t * pace - STAND / 2) * 2 * PI;
    P.rz += 0.125 * up * cos(q - 0.3);
    P.x += -0.16 * up * cos(q);
    P.ry += 0.07 * up * sin(q);
    P.y += 0.09 * up * abs(cos(q)) - 0.04;
    P.rx += 0.03 * up * cos(2 * q);
    P.hrz -= 0.06 * up * cos(q - 0.6);
    P.qL += 0.05 * up * sin(q - 1);
    P.qR -= 0.05 * up * sin(q - 1);
    P.k += 0.05 * cos(2 * q - 1) * up;
  }

  function aim({
    time: t = 0,
    phase: k = 'idle',
    p = 0,
    move: m = 0,
    flash = 0,
    mode = '',
    reduce = false,
    extra = NONE,
  }) {
    P = fresh();
    extra = extra ?? NONE;
    const F = { ...F0 },
      calm = reduce ? 0.35 : 1;
    P.loose = null;
    P.F = F;
    P.t = t;
    P.calm = calm;
    P.gone = 0;
    P.clip = k;
    P.ct = 0;
    // Resting: he breathes with his shoulders, the horns drift.
    const br = sin(2.1 * t);
    P.y = -0.03 + 0.05 * br * calm;
    P.k = 0.1 + 0.025 * sin(2.1 * t - 0.7) * calm;
    P.qL = 0.02 + 0.03 * br * calm;
    P.qR = 0.02 + 0.03 * sin(2.1 * t - 0.3) * calm;
    P.hrx = 0.02 * sin(2.1 * t - 1);
    P.hood = 0.02 + 0.02 * br;
    P.rz = 0.012 * sin(1.3 * t) * calm;
    walk(t, m);
    const sec = (len) => (P.ct = p * len);
    if (k === 'notice') notice(p, F);
    else if (k === 'wind') {
      if (mode === 'clap') {
        P.clip = 'brace';
        brace(sec(T_OPEN), F, calm);
      } else {
        P.clip = 'sumo';
        ceremony(sec(T_WIND), t, F, calm);
      }
    } else if (k === 'strike') {
      if (mode === 'clap') {
        P.clip = 'clap';
        clap(sec(0.55), F, calm);
      } else {
        P.clip = 'charge';
        charge(sec(T_STRIKE), t, F, calm);
      }
    } else if (k === 'recover') {
      if (mode === 'clap') {
        P.clip = 'rung';
        rung(sec(T_RUNG), t, F, calm);
      } else {
        P.clip = 'over';
        over(sec(T_OVER), t, F, calm);
      }
    } else if (k === 'laugh') laugh(sec(1.7), t, F, calm);
    else if (k === 'gasp') gasp(p, t, F);
    else if (k === 'panic') panic(sec(1.3), t, F, calm);
    else if (k === 'ouch') ouch(p, F);
    else if (k === 'stun') stun(sec(1.9), t, F, calm);
    else if (k === 'die') die(sec(T_DIE), t, F, calm);
    else if (k === 'act') {
      const a = extra.act;
      P.clip = a;
      if (a === 'disarmed') disarmed(sec(T_DIS), t, F, calm);
      else if (a === 'surrender') surrender(sec(T_SUR), t, F, calm);
      else if (a === 'helps') helps(p, t, F, calm);
    } else if (k === 'idle' && extra.calm && m < 0.01) {
      P.clip = 'fidget';
      fidget(p > 0 ? sec(T_FID) : (P.ct = max(0, ((t - rest) % 12) - 3)), t, F, calm);
    } else if (k === 'sleep') {
      P.y = -0.95 + 0.05 * br;
      P.hood = 0.75;
      P.k = 1.0;
      P.hrx = 0.12;
      F.mood = 'sleepy';
      P.cL = P.cR = 0.05 + 0.04 * br;
    }
    // One heavy horn pulls him over to its side.
    const h = heavy();
    if (h) {
      const w =
        k === 'idle' || k === 'notice' || k === 'wind'
          ? 1
          : k === 'strike' && !mode
            ? 1 - down(P.ct, 0.7, 0.8)
            : k === 'recover'
              ? mode
                ? 1
                : down(P.ct, 3.6, 3.95)
              : 0;
      P.rz -= 0.1 * h * w;
      P.x += 0.16 * h * w;
      P.hrz += 0.05 * h * w;
    }
    if ((k === 'idle' || k === 'recover') && flash > 0) {
      P.rx -= 0.14 * clamp01(flash);
      P.hood += 0.2 * clamp01(flash);
      if (flash > 0.42) F.mood = 'stun';
    }
  }

  function notice(p, F) {
    const u = beat(p, 0, 0.25, 0.6, 1);
    P.y += 0.35 * u;
    P.rx -= 0.12 * u;
    P.k -= 0.12 * u;
    horns(0.02 + 0.3 * u);
    P.hood -= 0.22 * u;
    F.mood = p > 0.15 ? 'smug' : 'idle';
  }

  // Ceremony: a bow so polite that the horns touch the floor; left stamp, right stamp; a pinch of dust; then the horns scrape the floor.
  // up, lean: from, to; go: the foot starts to fall; land: it is down. back: the swing the other way before it; lost: he nearly loses it while it hangs.
  const BOW = 1.74,
    DIP = 1.9; // where the horns touch the floor
  const LATE = 0.54,
    SHIKO = [
      {
        lean: [0, 0.2],
        up: [0.06, 0.27],
        go: 0.42,
        land: 0.51,
        tip: 0.34,
        high: 2.7,
        tremble: 0.015,
        hard: 0.7,
        back: 0,
        lost: 0,
      },
      {
        lean: [0.17, 0.5],
        up: [0.24, 0.58],
        go: 1.02,
        land: 1.11,
        tip: 0.57,
        high: 4.5,
        tremble: 0.05,
        hard: 1.35,
        back: 1,
        lost: 1,
      },
    ];
  function ceremony(t, now, F, calm) {
    // The bow: slowly, the body first, the heavy horns after it; they touch down softly.
    const bow = down(t, 0, 0.36) * (1 - down(t, 0.64, 0.95)),
      bend = down(t, 0, 0.46) * (1 - down(t, 0.66, 1.04)),
      h = heavy();
    P.rx += 0.3 * bow;
    P.y -= 0.35 * bow;
    P.z -= 0.25 * bow;
    P.y -= 0.07 * ring(t, 0.4, 19, 9);
    P.k = mix(P.k, BOW, bend);
    horns(mix(0.02, 0.1, bend));
    P.hrx += 0.14 * bow + 0.05 * ring(t, 0.42, 19, 9);
    P.hood += 0.12 * bow;
    F.mood = bow > 0.5 ? 'blink' : t < 0.4 ? 'smug' : 'grit';
    // Shiko: lean over three feet, throw the fourth to the sky, and down like a hammer. The first is a short one. The second starts from a swing the other way,
    // goes higher, hangs too long, nearly tips him over, and lands twice as hard.
    for (const [i, a, sd, L] of [
      [0, 1.0, 1, SHIKO[0]],
      [1, 1.52, -1, SHIKO[1]],
    ]) {
      const s = t - a,
        l = s - L.land;
      if (s < 0) continue;
      const lean = down(s, L.lean[0], L.lean[1]) * (1 - fall(s, L.go, L.land + 0.02)),
        up = down(s, L.up[0], L.up[1]) * (1 - fall(s, L.go, L.land)),
        hang = clamp01((s - L.up[1]) / (L.go - L.up[1])),
        sh = mix(0.015, L.tremble, hang) * sin(now * 26) * up * calm,
        big = L.tip / 0.5;
      const back = L.back * beat(s, 0, 0.15, 0.17, 0.36),
        lost = L.lost * beat(s, 0.76, 0.86, 0.9, 1.0);
      P.rz += sd * (L.tip * lean + sh + 0.19 * lost - 0.2 * back);
      P.x -= sd * (0.95 * big * lean - 0.45 * back);
      P.y += 0.3 * big * lean - 0.25 * back;
      foot(i, 0.45 * up, L.high * up, 0.5 * up, -0.5 * up + 0.35 * lost);
      P['w' + i] = 0;
      P.hrz -= sd * (0.3 * lean - 0.12 * lost);
      P.k -= 0.16 * lean;
      P[sd > 0 ? 'qL' : 'qR'] += 0.16 * lean + 0.3 * lost;
      P[sd > 0 ? 'qR' : 'qL'] += 0.3 * lean - 0.25 * lost;
      P.ry += sd * 0.1 * lean;
      if (l > 0) {
        const r = L.hard * exp(-l * (9 - 2 * L.hard));
        P.y -= 0.42 * r * cos(l * 22) + 0.34 * L.lost * beat(l, 0, 0.04, 0.11, 0.26);
        P.k += 0.22 * L.lost * r * cos(l * 17);
        P.hood += 0.18 * r * abs(sin(l * 24));
        cases(0.14 * r * abs(sin(l * 26)));
      }
      if (lean > 0.3) {
        F.mood = lost > 0.3 ? 'shock' : up > 0.6 ? 'grit' : 'angry';
        F.look = -sd * 0.6;
        F.up = -0.3;
        F.brow = lost;
      }
      if (l > 0 && l < 0.3) F.mood = 'bellow';
    }
    // With one horn the bow pulls him sideways, and a hind foot has to catch him.
    if (h) {
      const i = h > 0 ? 2 : 3,
        go = down(t, 0.78, 0.95) - down(t, 2.68, 2.84);
      P.rz -= 0.13 * h * beat(t, 0.62, 0.84, 0.9, 1.1);
      P.x += 0.35 * h * beat(t, 0.62, 0.86, 0.92, 1.15);
      if (go > 0) step(i, go, 0.5, -0.2);
    }
    // He lets the big one ring. Then a pinch of dust, picked up from the floor and thrown high with the horns: he watches it fall.
    const dip = beat(t, 2.88, 3.09, 3.25, 3.34),
      fling = beat(t, 3.26, 3.36, 3.52, 3.66),
      pinch = beat(t, 3.09, 3.17, 3.26, 3.36);
    P.k = mix(P.k, DIP, dip);
    horns(mix(P.qL, 0.42, dip * (1 - pinch)));
    horns(mix(P.qL, TOUCH, pinch));
    P.y += 0.05 * ring(t, 3.16, 40, 14);
    P.rx += 0.2 * dip - 0.24 * fling;
    P.k -= 0.5 * fling;
    horns(P.qL + 0.25 * fling);
    P.hrx -= 0.12 * fling;
    if (fling > 0.3) {
      F.mood = 'smug';
      F.up = 0.9;
    }
    if (dip > 0.3) F.mood = 'grit';
    // He backs up to the rope with small quick steps. Then down into the crouch: the horns come down, open, and scrape the floor out, in and out again, trembling.
    t -= LATE;
    if (t > 2.98)
      travel(
        t,
        0,
        [
          [0, 3.0, 3.17, -1.4],
          [1, 3.13, 3.31, -2.7],
          [0, 3.27, 3.45, START],
          [1, 3.41, 3.58, START],
        ],
        0.6,
      );
    const bk = ease((t - 3.0) / 0.58),
      c = down(t, 3.52, 3.75),
      u = clamp01((t - 3.62) / 1.0),
      low = down(t, 3.5, 3.74);
    if (t > 2.98) {
      P.z += START * bk;
      P.rx -= 0.1 * beat(t, 3.0, 3.1, 3.4, 3.58);
      P.rz += 0.07 * sin((t - 3.0) * 23) * beat(t, 3.0, 3.08, 3.5, 3.6) * calm;
      if (t < 3.55) {
        F.mood = 'smug';
        F.look = 0.5;
      }
    }
    if (c > 0) {
      const out = 0.62 * down(t, 3.76, 4.02) - 0.5 * down(t, 4.08, 4.26) + 0.73 * down(t, 4.32, 4.62),
        tr = (0.012 + 0.035 * u) * calm * low;
      P.y -= 0.6 * c;
      P.z -= 0.55 * c;
      P.rx += 0.08 * c;
      P.k = mix(P.k, 2.4, low);
      horns(mix(P.qL, out, c));
      P.qL += tr * sin(now * 61);
      P.qR += tr * sin(now * 67 + 1);
      P.shake = 0.5 * u * u + 0.1;
      P.hrx += 0.07 * sin((t - 3.76) * 12) * low * (1 - down(t, 4.5, 4.7));
      P.rz += 0.05 * (down(t, 3.76, 3.95) - 2 * down(t, 4.08, 4.26) + down(t, 4.32, 4.6)) * calm;
      F.mood = t < 4.1 ? 'angry' : 'rage';
      F.glow = u;
      F.brow = -1;
      F.look = 0;
      P.hx += 0.15 * c;
    }
  }

  // Short fast steps, horns low. Then the greatest throw anyone has ever seen, and nobody to stop it.
  const START = -3.2; // where he starts his run
  function charge(t, now, F, calm) {
    const h = heavy(),
      lean = beat(t, 0, 0.14, 0.17, 0.3),
      run = clamp01((t - 0.17) / 0.5),
      far = run ** 1.6,
      low = down(t, 0.1, 0.24) * (1 - down(t, 0.78, 0.86)),
      stop = t > 0.67 ? exp(-(t - 0.67) * 9) : 0,
      dip = beat(t, 0.6, 0.7, 0.73, 0.8),
      up = down(t, 0.75, 0.86),
      tipp = down(t, 0.88, 1.34);
    travel(
      t,
      START,
      [
        [0, 0.16, 0.29, -2.0, 0.65 * h],
        [1, 0.26, 0.4, -0.6, 0.45 * h],
        [0, 0.38, 0.51, 0],
        [1, 0.49, 0.62, 0],
      ],
      0.75,
    );
    P.x += 0.75 * h * sin(PI * far);
    P.ry += 0.3 * h * cos(PI * far) * beat(t, 0.1, 0.2, 0.58, 0.72);
    P.z = START - 0.55 - 0.5 * lean + (0.55 - START - 0.45) * far - 0.7 * down(t, 0.75, 1.0);
    P.y += -0.6 - 0.12 * lean + 0.6 * up + 0.16 * abs(sin(run * 4 * PI)) * (run < 1 ? 1 : 0);
    P.rz *= 0.4;
    P.rz += 0.07 * sin(run * 4 * PI) * calm;
    P.rx = 0.08 - 0.12 * lean + 0.1 * low + 0.12 * stop + 0.1 * dip - 0.46 * up * (1 - 0.6 * tipp);
    P.hx = 0.15 + 0.1 * low - 0.15 * up;
    P.k = mix(mix(mix(2.4, 1.45, lean), 2.0, down(t, 0.17, 0.36)), 2.3, dip);
    horns(mix(0.85, 0.62, run));
    P.k = mix(P.k, -0.42, up);
    horns(mix(P.qL, -0.05, up));
    F.mood = t < 0.6 ? 'rage' : 'bellow';
    F.glow = 0.8;
    F.brow = -1;
    P.hrx = -0.1 * low - 0.12 * up;
    P.hood += 0.1;
    if (up > 0) {
      cases(0.35 * beat(t, 0.76, 0.86, 0.96, 1.2));
      teeter(tipp, now, up);
      if (t > 1.05) {
        F.mood = 'shock';
        F.glow = 0.2;
        F.brow = 0.6;
        F.look = -0.7;
      }
    }
  }
  // On two feet, over the edge of falling: k 0..1. They hop under him to catch the weight.
  function teeter(k, now, up = 1) {
    P.rz = 1.02 * k;
    P.x = -0.9 * k;
    P.y = mix(0.3 * up, 1.25, k);
    foot(0, 0.2 * up * (1 - k), 0.9 * up * (1 - k), 0.5 * up, -0.4 * up);
    for (const i of [1, 3]) foot(i, -1.1 * k, 0.55 * hop(k), 0);
    hang(0, k, 0.4, 0.9 + 0.2 * sin(now * 19), 0.4, -0.5);
    hang(2, k, 0.3, 0.8 + 0.2 * sin(now * 19 + 2), -0.3, 0.5);
  }

  // He rocks on the flat of his roof: the long edge he stands on keeps its place on the floor. The cap under him is squashed flat, and pops up again when he has shaken himself.
  const rolled = (a) => -2.3 * sin(a) - (a < 0 ? -1 : 1) * 1.5 * (1 - cos(a));
  // His own swing takes him over. On his round back; the wing cases try to help; the last pop does.
  const POP = 3.86;
  function over(t, now, F, calm) {
    P.k = -0.42;
    horns(-0.05);
    {
      const was = 1 - down(t, 0, 0.42);
      P.z -= 1.15 * was;
      P.rx -= 0.1 * was;
      P.hrx -= 0.12 * was;
      P.hood += 0.1;
    }
    if (t < 0.42) {
      teeter(1, now);
      P.rz += (0.1 * sin(t * 15) * (1 - t) + 0.16 * fall(t, 0.2, 0.42)) * calm;
      P.k = mix(-0.42, 0.5, down(t, 0, 0.4));
      F.mood = 'shock';
      F.look = -0.8 + 1.0 * down(t, 0.05, 0.2);
      F.brow = 1;
      P.qL = 0.4 * down(t, 0, 0.3);
      P.qR = 0.1;
      return;
    }
    const roll = clamp01((t - 0.42) / 0.26),
      land = 0.68,
      jump = clamp01((t - 3.14) / 0.42),
      feet = 3.56;
    if (t < 3.14) {
      const l = max(0, t - land),
        r = exp(-l * 1.15),
        w1 = l * 5.6,
        grow = down(t, 2.3, 3.0),
        c = (0.3 * down(t, 1.34, 1.45) + 0.7 * down(t, 1.42, 1.74)) * (1 - fall(t, 1.98, 2.09)),
        at0 = 1 - down(t, 0.42, 0.6),
        g = sin((t - 2.3) * 8.2) * grow * (t > 2.3 ? 1 : 0);
      P.knot = 1 - 0.94 * fall(t, 0.6, 0.7);
      if (at0 > 0) teeter(1, now);
      P.over = 1 - at0;
      P.rz =
        mix(1.18, PI, roll ** 1.4) +
        (t > land ? (0.24 * r * sin(w1) * (1 - grow) * (1 - 0.75 * c) + 0.46 * g) * calm : 0);
      P.rx = t > land ? 0.09 * r * sin(w1 * 0.73 + 0.6) * (1 - grow) * calm - 0.145 + 0.06 * (1 - grow) : 0;
      P.ry = 0.35 * l * 0.35 * (1 - grow) * calm;
      P.x = mix(-0.9, 0, ease(roll)) + (t > land ? rolled(P.rz - PI) : 0);
      P.y = 1.25 * at0;
      P.up = 1.3 * hop(roll) * 0.6 + (t > land ? 0.35 * max(0, sin(min(PI, l * 13))) : 0);
      P.k = mix(0.5, 2.3, down(t, 0.42, 0.66)) + 0.12 * sin(now * 7) * (l > 0 ? r : 0);
      horns(0.3 + 0.12 * sin(now * 5.2));
      P.qL = mix(P.qL, 0.4, at0);
      P.qR = mix(P.qR, 0.1, at0);
      paddle(down(t, 0.42, 0.6), now, mix(17, 24, grow), 1 - 0.5 * beat(t, 1.42, 1.5, 2.0, 2.2));
      P.hood = 0.12;
      // One great push: the cases open below him and lift him like a jack, slowly; at the top he hangs trembling while the fans blow at the floor. Nothing. He lets go and drops.
      const top = beat(t, 1.66, 1.74, 1.97, 2.01);
      cases(0.55 * c + 0.008 * sin(now * 58) * top * calm);
      P.rx += 0.16 * c;
      P.rz += 0.012 * sin(now * 37) * top * calm;
      P.up += 0.3 * hop(clamp01((t - 2.09) / 0.17));
      P.fan = 46 * beat(t, 1.44, 1.7, 1.98, 2.4);
      P.shake = 0.6 * top;
      F.mood =
        t < land + 0.35
          ? 'stun'
          : t < 1.42
            ? 'dazed'
            : t < 1.72
              ? 'grit'
              : t < 1.98
                ? 'manic'
                : t < 2.36
                  ? 'dazed'
                  : 'grit';
      F.look = -sin(w1) * 0.7;
      F.brow = t > 2.02 && t < 2.4 ? 1 : 0;
      P.dizzy = t > land && t < 1.4 ? 1 : 0;
      return;
    }
    // The click of a real beetle: both cases slam open against the floor and throw him up and round.
    const l = t - feet;
    if (l < 0) {
      P.over = 1 - jump;
      P.rz = PI + 0.262 + (PI - 0.262) * ease(jump * 1.05);
      P.up = 2.1 * hop(jump) * calm + 0.2 * hop(jump);
      P.x = rolled(0.262) * (1 - jump);
      P.rx = -0.145 * (1 - jump);
      P.knot = 0.06;
      cases(down(t, 3.12, 3.17) * (1 - down(t, 3.24, 3.5)));
      P.k = mix(2.3, 0.3, jump);
      horns(0.2);
      paddle(1 - down(t, 3.36, 3.54), now, 10, 0.6);
      F.mood = 'shock';
      P.y = 0;
      P.fan = 20 * (1 - jump);
      return;
    }
    const r = exp(-l * 7) * down(l, 0, 0.06);
    P.y -= 0.7 * r * cos(l * 17);
    {
      const was = 1 - down(l, 0, 0.12);
      P.k += 0.72 * (1 - down(l, 0, 0.26));
      horns(0.02 + 0.18 * was + 0.3 * r * cos(l * 15));
    }
    cases(0.2 * r * abs(sin(l * 18)));
    P.hood += 0.5 * r;
    P.k += 0.5 * r * cos(l * 13);
    const s = beat(t, 3.68, 3.74, 3.92, 4.0);
    P.rz += 0.12 * sin(l * 34) * s * calm;
    P.hry += 0.12 * sin(l * 34 + 1) * s;
    F.mood = l < 0.16 ? 'shock' : t < 3.95 ? 'grit' : 'smug';
    const pr = down(t, 3.9, 4.05);
    P.rx -= 0.08 * pr * (1 - down(t, 4.1, 4.2));
    P.knot = 0.06 + 0.94 * down(t, POP, POP + 0.06) + 0.6 * ring(t, POP + 0.03, 40, 12);
    if (t > POP && t < POP + 0.12) {
      F.mood = 'blink';
      P.hood += 0.12;
    }
    P.hrx += 0.1 * beat(t, POP, POP + 0.03, POP + 0.05, POP + 0.18);
  }

  // The second trick: the biggest clap in the world. The horns open notch by notch, he grows with every one; and he stands between them.
  function brace(t, F, calm) {
    const c = down(t, 0, 0.3),
      u = clamp01((t - 0.2) / 1.25),
      s = min(4, floor(u * 5)),
      into = u * 5 - s,
      n = s + ease(into * 2.6),
      jerk = u < 1 ? exp(-into * 5) * ease(into * 9) : 0,
      held = down(t, 1.35, 1.55);
    P.y += -0.45 * c + 0.13 * n * c + 0.12 * jerk;
    P.rx -= 0.02 * c + 0.055 * n;
    P.z -= 0.09 * n;
    horns(0.02 + (0.03 + 0.185 * n) * c + 0.05 * jerk + 0.03 * sin(t * 58) * held * calm);
    P.k = 0.1 - 0.05 * n * c;
    P.shake = 0.12 * n;
    P.hood -= 0.15 * c;
    cases(0.05 * n * jerk);
    P.hrz = 0.05 * (s % 2 ? 1 : -1) * jerk * calm;
    F.mood = n < 1.5 ? 'smug' : n < 4 ? 'manic' : 'rage';
    F.up = u;
    F.look = (n < 4.5 ? (s % 2 ? 0.8 : -0.8) : 0) * c;
    F.brow = -u;
    step(0, down(t, 0, 0.22), 0.3, 0.1);
    step(1, down(t, 0.2, 0.42), 0.3, 0.1);
  }
  function clap(t, F, calm) {
    const go = fall(t, 0.07, 0.17),
      l = t - 0.17,
      hit = l > 0 ? exp(-l * 7) : 0;
    P.y += 0.2 + 0.2 * beat(t, 0, 0.06, 0.08, 0.17) - 0.35 * go;
    P.z -= 0.45 * (1 - go);
    P.rx = mix(-0.3, 0.12, go) - 0.1 * beat(t, 0, 0.06, 0.08, 0.17);
    horns(mix(0.98, TOUCH, go) + (l > 0 ? 0.13 * exp(-l * 6) * abs(sin(l * 30)) : 0));
    P.k = mix(-0.15, 0.3, go);
    P.hood -= 0.15 * (1 - go);
    F.mood = l < 0 ? 'bellow' : l < 0.12 ? 'rage' : 'shock';
    F.brow = l > 0.12 ? 1 : -1;
    if (l > 0) {
      P.y -= 0.5 * hit * cos(l * 20);
      cases(0.3 * hit);
      P.hood += 0.35 * hit * abs(sin(l * 30));
      P.qL += 0.05 * sin(l * 190) * calm;
      P.qR += 0.05 * sin(l * 190) * calm;
    }
    foot(0, 0.3, 0, 0.1);
    foot(1, 0.3, 0, 0.1);
  }
  // Steel rings. The hum runs down the horns into the hood, the wing cases and his knees, and takes his wits with it.
  function rung(t, now, F, calm) {
    const z = 1 - down(t, 0.35, 0.85),
      s = sin(now * 71),
      o = down(t, 0.55, 0.95) * (1 - down(t, 1.72, 1.86)),
      a = (t - 0.55) * 5.4,
      sh = beat(t, 1.74, 1.82, 2.06, 2.16),
      done = down(t, 1.7, 1.95);
    horns(mix(TOUCH + 0.03, 0.02, done));
    P.qL += 0.05 * s * z * calm;
    P.qR += 0.05 * s * z * calm;
    P.k = mix(0.3, 0.1, done) + 0.05 * sin(now * 63) * z * calm;
    P.rz += 0.045 * s * z * calm;
    P.y += -0.15 * (1 - done) + 0.05 * sin(now * 83) * z * calm;
    cases((0.12 + 0.1 * sin(now * 57)) * z * down(t, 0, 0.1));
    P.hood += (0.16 + 0.16 * sin(now * 52)) * z * down(t, 0, 0.1);
    P.rx += 0.12 * (1 - down(t, 0, 0.3));
    P.hrz = 0.05 * sin(now * 77) * z * calm;
    // Now everything goes round, with the weight of two closed horns on top.
    P.rz += 0.2 * o * sin(a) * calm;
    P.x -= 0.5 * o * sin(a - 0.3);
    P.rx += 0.09 * o * (1 - cos(a)) * calm;
    P.z += 0.2 * o * cos(a);
    P.k += o * (0.34 + 0.3 * sin(a * 0.9 - 0.6));
    P.y -= 0.35 * o;
    P.hood += 0.2 * o;
    P.hrz -= 0.2 * o * sin(a - 0.8);
    P.rz += 0.1 * sin((t - 1.74) * 36) * sh * calm;
    P.hry += 0.16 * sin((t - 1.74) * 36 + 1) * sh * calm;
    P.qL += 0.2 * sh;
    P.qR += 0.2 * sh;
    for (let i = 0; i < 4; i++) {
      const b = down(t, 2.06 + 0.12 * (i % 2), 2.24 + 0.12 * (i % 2)),
        h = i < 2 ? 1 - b : 0;
      foot(
        i,
        0.3 * h,
        0.05 * max(0, sin(now * 66 + i * 2)) * z * down(t, 0, 0.1) + (i < 2 ? 0.45 * hop(b) : 0),
        0.1 * h,
      );
    }
    P.dizzy = o;
    F.mood = t < 0.6 ? 'stun' : t < 1.74 ? 'dazed' : t < 2.1 ? 'grit' : 'smug';
    F.look = o * cos(a);
    F.up = o * sin(a);
    F.brow = t < 1.7 ? 1 : 0;
  }

  // Castanets.
  function laugh(t, now, F, calm) {
    const w = t * 17,
      ha = abs(sin(w / 2 + 0.4)),
      on = beat(t, 0, 0.12, 1.5, 1.7),
      clack = cos(w) > 0 ? 1 - ease(cos(w) * 1.3) : 1;
    horns(mix(0.02, mix(TOUCH, 0.3, clack), on));
    P.y += on * (0.3 * ha - 0.18) * calm;
    P.rx -= on * (0.17 + 0.07 * sin(w)) * calm;
    P.rz += on * 0.1 * sin(t * 5.3) * calm;
    P.k = 0.1 + 0.1 * on * sin(w);
    cases(on * (0.05 + 0.24 * (1 - ha)));
    P.hood += on * 0.16 * (1 - ha);
    P.hx = on * (0.12 - 0.3 * (1 - ha));
    P.hrx -= 0.08 * on;
    F.mood = t > 0.06 && t < 1.62 ? 'haha' : 'smug';
    F.up = 0.5;
    const b = max(0, sin(w / 2)) * on;
    foot(0, 0.2 * b * b, 0.75 * b, 0.45 * b * b, -0.4 * b * b);
    const b2 = max(0, -sin(w / 2)) * on;
    foot(1, 0.2 * b2 * b2, 0.75 * b2, 0.45 * b2 * b2, -0.4 * b2 * b2);
  }
  function gasp(p, now, F) {
    const u = beat(p, 0, 0.18, 0.5, 1),
      a = beat(p, 0, 0.16, 0.24, 0.42);
    P.up = 0.9 * a;
    P.rx -= 0.24 * u;
    P.z -= 0.3 * u;
    horns(0.02 + 0.55 * u);
    P.k -= 0.4 * u;
    cases(0.75 * u);
    P.hood -= 0.35 * u;
    P.fan = 24 * u;
    P.hx -= 0.55 * u;
    for (let i = 0; i < 4; i++) {
      const b = down(p, 0.6 + 0.08 * (i % 2), 0.88 + 0.08 * (i % 2)),
        o1 = down(p, 0, 0.14),
        o = p < 0.24 ? o1 : 1 - b;
      foot(
        i,
        0.35 * o,
        0.4 * hop(b) + 0.3 * (p < 0.24 ? sin(o1 * 1.57) * (1 - down(p, 0.2, 0.24)) : 0),
        (i < 2 ? 0.25 : -0.3) * o,
        0,
      );
    }
    for (let i = 0; i < 4; i++) hang(i, a, 0.4, 0.3, i < 2 ? 0.28 : -0.33, i < 2 ? -0.5 : 0.5);
    F.mood = 'shock';
    F.brow = 1;
  }
  // He hides under his hood while the feet run, one way and then the other; none of them agrees to leave.
  function panic(t, now, F, calm) {
    const on = beat(t, 0, 0.1, 1.15, 1.3),
      way = sin(t * 9.6);
    for (let i = 0; i < 4; i++) {
      const s = max(0, sin(now * 29 + PAIR[i] * PI)) * on;
      foot(i, 0.25 * way * s * s * LEGS[i][1], 0.75 * s, 0.8 * way * s * s, 0.5 * way * s);
    }
    P.rz -= 0.12 * way * on;
    P.ry += 0.5 * way * on;
    P.x = 0.45 * way * on;
    P.y += 0.12 * on + 0.14 * abs(sin(now * 29)) * on;
    horns(0.2);
    P.qL += 0.32 * sin(now * 27) * on * calm;
    P.qR += 0.32 * sin(now * 27 + 2) * on * calm;
    P.k += 0.3 * sin(now * 13) * on;
    P.hood = on * (0.3 + 0.55 * max(0, sin(t * 15)));
    P.hx = -0.5 * on;
    cases(on * (0.18 + 0.16 * sin(now * 31)));
    P.fan = 25 * on;
    F.mood = 'shock';
    F.look = way;
    F.brow = 1;
  }
  function ouch(p, F) {
    const u = beat(p, 0, 0.12, 0.3, 1);
    P.rx -= 0.3 * u;
    P.z -= 0.55 * u;
    P.hx -= 0.75 * u;
    P.hrz = 0.2 * u;
    P.rz += 0.08 * u;
    P.k -= 0.35 * u;
    P.qL += 0.4 * u;
    P.qR += 0.25 * u;
    P.hood += 0.5 * u;
    cases(0.3 * u);
    F.mood = 'stun';
    foot(0, 0.05, 0.4 * u, 0.2 * u, -0.4 * u);
  }
  // The dome swims round like a coin that is about to lie down; the horns are too heavy now.
  function stun(t, now, F, calm) {
    const on = beat(t, 0, 0.12, 1.5, 1.9),
      a = t * 5.2,
      r = on * (1 - (0.35 * t) / 1.9);
    P.rx += 0.2 * r * sin(a) * calm;
    P.rz += 0.24 * r * cos(a) * calm;
    P.x += -0.5 * r * cos(a - 0.4);
    P.z += 0.4 * r * sin(a - 0.4);
    P.y -= 0.25 * on;
    P.k = mix(P.k, 0.45 + 0.28 * sin(a + 1), on);
    P.qL = 0.4 * on + 0.12 * sin(a * 1.4);
    P.qR = 0.5 * on + 0.12 * cos(a * 1.4);
    P.hrz = -0.3 * r * cos(a - 1);
    P.hood = on * (0.1 + 0.14 * sin(a * 1.5));
    P.cL = on * (0.1 + 0.1 * sin(a));
    P.cR = 0.3 * on;
    [
      [-0.5, 0.35, 0.02],
      [0.45, -0.15, 0.2],
      [0.3, -0.2, 0.12],
      [-0.55, 0.3, 0.3],
    ].forEach(([x, z, a0], i) => {
      const g = down(t, a0, a0 + 0.22) - down(t, 1.45 + a0 * 0.6, 1.65 + a0 * 0.6);
      step(i, g, x, z);
    });
    const st = beat(t, 0.8, 0.94, 0.96, 1.1);
    P.y1 += 0.8 * st;
    P.rz -= 0.1 * st;
    F.mood = t < 0.45 ? 'stun' : 'dazed';
    F.look = cos(a);
    F.up = sin(a);
    P.dizzy = on;
  }

  // 0.3: he turns his side to you: the fans! They can lift him. Exactly one foot. 4.7: he wipes his feet, squats and shows his horns.
  function fidget(t, now, F, calm) {
    if (t > 0.3 && t < 4.55) {
      const TURN = -1.05,
        o = beat(t, 0.95, 1.18, 3.4, 3.56),
        rise = down(t, 1.15, 1.5) * (1 - down(t, 3.2, 3.45)),
        back = beat(t, 1.16, 1.3, 1.5, 1.62),
        cough = beat(t, 1.44, 1.48, 1.56, 1.72),
        squat = beat(t, 1.66, 1.88, 1.94, 2.16),
        sp = down(t, 1.25, 2.1) * (1 - down(t, 3.05, 3.5)) * (1 - 0.8 * cough),
        str = down(t, 1.96, 2.42) * (1 - fall(t, 3.2, 3.34)),
        one = beat(t, 2.35, 2.6, 3.12, 3.3),
        l = max(0, t - 3.34),
        r = t > 3.34 ? exp(-l * 6) * down(l, 0, 0.06) : 0;
      const turned = (d) =>
        (down(t, 0.35 + d, 0.53 + d) + down(t, 0.65 + d, 0.83 + d)) / 2 -
        (down(t, 3.6 + d, 3.78 + d) + down(t, 3.9 + d, 4.08 + d)) / 2;
      for (let i = 0; i < 4; i++) plant(i, TURN, turned(PAIR[i] * 0.15));
      const tn = (turned(0) + turned(0.15)) / 2;
      P.ry += TURN * tn;
      P.hry += 0.5 * tn;
      cases(1.5 * o + 0.04 * sin(now * 47) * sp * calm);
      P.rise = rise;
      P.fan = 52 * sp;
      P.y += 0.85 * str - 0.6 * r * cos(l * 18);
      P.shake = 0.7 * str;
      P.rx += 0.06 * o - 0.1 * str;
      P.k += 0.35 * str;
      horns(0.02 + 0.22 * str + 0.2 * r);
      P.hood += 0.4 * r;
      P.hry += 0.3 * back;
      P.hrz += 0.2 * back;
      P.hx += 0.2 * back;
      P.rz += 0.07 * back;
      {
        const c = t > 1.46 ? exp(-(t - 1.46) * 9) * down(t, 1.46, 1.49) : 0,
          w = cos((t - 1.46) * 34);
        P.y += 0.22 * c * w;
        P.cL -= 0.55 * c;
        P.cR -= 0.4 * c * w;
        P.rx += 0.1 * c * w;
        P.hood += 0.35 * c * abs(w);
      }
      P.y -= 0.6 * squat;
      P.rx += 0.07 * squat;
      P.k += 0.3 * squat;
      P.hx -= 0.3 * squat;
      P.y0 += 1.5 * one;
      P.p0 = (-0.45 + 0.25 * sin(now * 20)) * one;
      P.rz += 0.17 * one;
      P.hrz -= 0.14 * one;
      P.hrx -= 0.1 * str;
      F.mood =
        t < 1.46 ? 'smug' : t < 1.68 ? 'shock' : t < 2.45 ? 'grit' : t < 3.22 ? 'manic' : t < 3.7 ? 'shock' : 'dazed';
      F.look = one > 0.3 ? 0.9 : 0.7 * tn + 0.3 * back;
      F.up = one > 0.3 ? -0.8 : 0.4 * str + 0.8 * back;
      F.brow = t > 3.3 ? 1 : 0;
      if (t > 4.0) {
        const s = beat(t, 4.0, 4.15, 4.35, 4.55);
        P.hrz -= 0.14 * s;
        F.look = 0.7 * s;
        P.y -= 0.25 * s;
      }
    } else if (t > 4.7 && t < 8.3) {
      // Like a bull: the left boot is lifted, digs its toe in and throws the dirt back, twice; the right one does it once, long and hard.
      const scrapeFoot = (i, sd, a, list, end) => {
        const o = beat(t, a, a + 0.16, end - 0.2, end);
        if (o <= 0) return;
        let z = 0,
          y = 0,
          dig = 0,
          kick = 0;
        for (const [u0, u1, z0, z1, hi] of list) {
          const k = clamp01((t - u0) / (u1 - u0)),
            b = clamp01((t - u1 - 0.1) / (0.06 + 0.05 * (z0 - z1)));
          if (t < u0) break;
          z = mix(mix(z, z0, ease(k)), z1, ease(b));
          y = 0.05 + hi * hop(k) ** 0.8;
          dig = down(k, 0.6, 1) * (1 - down(t, u1 + 0.1, u1 + 0.24));
          {
            const q = (t - u1 - 0.1) / (0.06 + 0.05 * (z0 - z1));
            kick = max(kick, down(q, 0, 0.8) * (1 - down(q, 0.85, 1.75)) * (z0 - z1));
          }
        } // the boot comes down again without a snap
        const back = down(t, end - 0.2, end);
        foot(
          i,
          0.1 * o,
          back > 0 ? 0.05 * (1 - back) + 0.4 * hop(back) : y,
          z * (1 - back),
          (0.42 * dig - 0.25 * kick) * (1 - back),
        );
        P.rz += sd * 0.15 * o;
        P.x -= sd * 0.4 * o;
        P.hrz -= sd * 0.16 * o;
        P.rx += 0.06 * o + 0.09 * dig;
        P.z += 0.34 * dig * o - 0.12 * kick;
        P.y -= 0.16 * dig * o;
        P.k += (0.3 + 0.3 * dig) * o;
        F.mood = kick > 0.1 ? 'bellow' : 'angry';
        F.look = sd * 0.7;
        F.up = -0.8;
      };
      scrapeFoot(
        0,
        1,
        4.75,
        [
          [4.75, 5.0, 0.7, -0.7, 0.85],
          [5.25, 5.5, 0.8, -0.6, 1.0],
        ],
        5.86,
      );
      scrapeFoot(1, -1, 5.82, [[5.82, 6.24, 1.1, -1.25, 1.5]], 6.86);
      // The pose: feet wide, deep squat, chest up, horns thrown open ; pumped twice, then the wink.
      const q = beat(t, 6.85, 7.05, 7.95, 8.25),
        pump = t > 7.1 && t < 7.7 ? abs(sin(((t - 7.1) / 0.6) * 2 * PI)) : 0;
      P.y -= 0.75 * q - 0.22 * pump;
      P.rx -= 0.3 * q;
      P.ry -= 0.3 * q;
      P.hry += 0.2 * q;
      P.hood -= 0.1 * q;
      horns(P.qL + (0.62 - 0.42 * pump) * q);
      P.k += (0.05 + 0.2 * pump) * q;
      cases(0.14 * q * pump);
      for (let i = 0; i < 4; i++)
        if (t > 6.85)
          step(
            i,
            down(t, 6.85 + (i % 2) * 0.12, 7.02 + (i % 2) * 0.12) -
              down(t, 7.96 + (i % 2) * 0.12, 8.12 + (i % 2) * 0.12),
            0.45,
            i < 2 ? 0.3 : -0.2,
          );
      if (q > 0.3) {
        F.mood = t < 7.72 ? 'bellow' : 'wink';
        F.look = F.up = 0;
      }
      P.hrz += 0.14 * beat(t, 7.72, 7.8, 7.95, 8.1);
    }
  }

  // ---- broken, sorry, useful
  const REST = {
    hornL: [[5.3, 1.2], Q(-PI / 2, 0, 0).premultiply(Q(0, -0.5, 0))],
    hornR: [[-5.4, 1.3], Q(-PI / 2, 0, 0).premultiply(Q(0, 0.6, 0))],
  };
  function disarmed(t, now, F, calm) {
    // The first horn bursts off with the hit. The second hangs on by a thread: it creaks down in two jerks, stops, and drops like a stone.
    const a = 0.12,
      a2 = 3.5,
      off1 = a + 0.05,
      off2 = a2 + 0.62,
      s2 = t - a2,
      bare = off('L');
    if (t > a) P.qL = 0.02 + 0.2 * fall(t, a, off1);
    if (bare || t > off1)
      (P.loose ??= {}).hornL = { s: bare ? 9 + t : t - off1, v: 9, spin: [1.4, 0.6, -4.2], to: REST.hornL };
    if (t > off2) (P.loose ??= {}).hornR = { s: t - off2, v: 0.3, spin: [0.2, 0, 0.3], to: REST.hornR, dull: 0.4 };
    const n1 = bare || t > off1 ? 1 : 0,
      n2 = t > off2 ? 1 : 0;
    P.gone = n1 + n2;
    const hit = t > a && !bare ? exp(-(t - a) * 6) * down(t, a, a + 0.06) : 0;
    P.rx -= 0.25 * hit;
    P.rz += -0.16 * hit;
    P.y += 0.18 * hit;
    P.k -= 0.2 * hit;
    // He looks where it went, looks at the camera, at the empty place, blinks and ducks; and pretends. In a fight the horn is in the air already: he follows it down and has 1.5 s for all of it.
    const T0 = bare ? 1.0 : 2.15;
    const e = t - LAND2 - 0.16,
      dropped = fall(e, 0.42, 0.62),
      see = bare ? beat(t, 0, 0.14, 0.42, 0.56) : beat(t, 0.7, 0.95, 1.4, 1.6),
      think = beat(t, T0 - 0.5, T0 - 0.38, T0 - 0.24, T0 - 0.12),
      duck = beat(t, T0 - 0.2, T0 - 0.06, T0 - 0.02, T0 + 0.12),
      show = down(t, T0, T0 + 0.22) * (1 - dropped),
      pump = t > T0 + 0.2 && t < a2 ? sin((t - T0 - 0.2) * 10.5) : 0;
    P.hry += 0.34 * see;
    P.ry += 0.2 * see;
    P.rz -= 0.09 * see;
    P.y -= 0.15 * see;
    P.hry += 0.24 * think;
    P.hrz -= 0.16 * think;
    P.rz -= 0.06 * think;
    P.k += 0.14 * think;
    P.y -= 0.3 * duck;
    P.rx += 0.07 * duck;
    P.hood += 0.2 * duck;
    P.k += 0.2 * duck;
    if (t < a + 0.2 && !bare) F.mood = 'stun';
    else if (t < T0) {
      F.mood = duck > 0.3 ? 'blink' : 'shock';
      F.look = 0.95 * max(see, think);
      F.up = (bare ? mix(0.7, -0.6, down(t, 0.06, 0.34)) : -0.6) * see + 0.85 * think;
      F.brow = 0.7;
    }
    P.y += 0.48 * show;
    P.rx -= 0.2 * show;
    P.rz += 0.1 * show;
    P.ry += 0.42 * show;
    cases(0.22 * show);
    P.hood -= 0.18 * show;
    P.k += show * (-0.1 + 0.16 * pump);
    if (t > T0 - 0.15) P.qR = 0.02 + show * (0.12 + 0.2 * pump);
    P.hry -= 0.25 * show;
    if (show > 0.2) {
      F.mood = t < T0 + 0.75 ? 'rage' : 'smug';
      F.look = -0.5;
      F.up = 0.4;
    }
    if (s2 > 0) {
      const j1 = fall(s2, 0, 0.09),
        j2 = fall(s2, 0.32, 0.41);
      P.qR += 0.24 * j1 + 0.36 * j2 + 0.05 * (ring(s2, 0.09, 48, 11) + ring(s2, 0.41, 48, 11));
      const tug = beat(s2, 0, 0.05, 0.07, 0.24) + 0.6 * beat(s2, 0.32, 0.39, 0.41, 0.56);
      P.rz += 0.05 * tug;
      P.y -= 0.07 * tug;
    }
    // He holds the pose until it has hit the floor, and a moment longer. The eyes go first, then the head, then all of him.
    if (e > 0) {
      const eye = beat(e, 0, 0.07, 0.5, 0.75),
        lk = beat(e, 0.14, 0.27, 0.56, 0.8),
        l = max(0, e - 0.62);
      F.look = mix(F.look, -0.95, eye);
      F.up = mix(F.up, -0.6, eye);
      F.brow = 1;
      P.hry -= 0.4 * lk;
      P.ry -= 0.2 * lk * dropped;
      if (e > 0.17) F.mood = 'shock';
      sagged(dropped);
      P.y -= 0.16 * ring(l, 0, 21, 8);
      // He thinks. This stump, that stump; one thrust with the horns he has not got; nothing. He sinks deeper, and the hood comes last.
      const left = beat(e, 0.88, 1.0, 1.2, 1.3),
        right = beat(e, 1.24, 1.36, 1.47, 1.58),
        wind = beat(e, 1.56, 1.76, 1.8, 1.86),
        jab = beat(e, 1.8, 1.87, 2.06, 2.24),
        sink = down(e, 2.12, 2.4);
      const way = left - right;
      P.hry += 0.42 * way;
      P.hrz -= 0.2 * way;
      P.rz -= 0.05 * way;
      if (e > 0.85) {
        F.look = 0.95 * way;
        F.up = 0.75 * max(abs(way), jab) - 0.3 * sink;
      }
      P.k += 0.12 * abs(way) + 0.45 * wind - 1.5 * jab;
      P.y += -0.16 * wind + 0.62 * jab - DEEP * sink;
      P.rx += 0.12 * wind - 0.2 * jab;
      P.hx += 0.3 * jab;
      P.hood += 0.22 * down(e, 2.24, 2.42) - 0.2 * jab;
      if (e > 1.58 && e < 1.93) F.mood = 'grit';
      if (e > 2.34 && e < 2.45) F.mood = 'blink';
    }
  }
  // The end of `disarmed` and the beginning of `surrender`: sunk on his knees, hood down, stumps hanging.
  const LAND2 = 4.5,
    DEEP = 0.14,
    sagged = (k) => {
      P.y -= 0.42 * k;
      P.rx += 0.07 * k;
      P.hood += 0.24 * k;
      P.k += 0.75 * k;
      P.hx -= 0.3 * k;
    };
  const lying = () => {
    P.gone = 2;
    P.loose = { hornL: { s: 9, to: REST.hornL }, hornR: { s: 9, to: REST.hornR } };
  };
  // He has no hands. He has a shell: both halves swing round to the front on their arms and shut before his face like two doors. One opens a crack:
  // he looks one way, then the other, it slams once more at nothing; and only then does he put the shell back and let you see him.
  const CRACK = 0.17;
  const LEAD = 0.4; // one last look before the doors: at the stump, or in a fight after the horn that has just flown off, and only then he sinks
  function surrender(t0, now, F, calm) {
    const t = t0 - LEAD,
      fight = off('L') && off('R'),
      sag = fight ? down(t0, 0.14, 0.42) : 1;
    lying();
    const shut = (a) => down(t, 0.04 + a, 0.72 + a) * (1 - down(t, 3.2 + a, 4.05 + a)),
      peek = down(t, 1.7, 1.98) * (1 - fall(t, 2.84, 2.93)),
      inn = down(t, 0.05, 0.5),
      out = down(t, 3.25, 4.1),
      fl = beat(t, 4.22, 4.28, 4.34, 4.6),
      l = max(0, t - 0.74),
      th = exp(-l * 9) * (t > 0.74 ? 1 : 0),
      l2 = max(0, t - 2.93),
      th2 = exp(-l2 * 9) * (t > 2.93 ? 1 : 0),
      s0 = (1 - inn) * sag,
      bout = (t) =>
        (beat(t, 0.84, 0.9, 1.05, 1.13) * sin((t - 0.84) * 57) +
          0.8 * beat(t, 1.36, 1.41, 1.53, 1.6) * sin((t - 1.36) * 68) +
          0.5 * beat(t, 3.02, 3.05, 3.14, 3.22) * sin((t - 3.02) * 82)) *
        calm,
      sh = bout(t) + 0.22 * sin(now * 47) * peek * calm,
      late = bout(t - 0.04); // two short bouts of shivers, he holds his breath between them; the doors follow and knock against each other
    P.dL = shut(0) - CRACK * peek - 0.014 * max(0, late);
    P.dR = shut(0.06) - 0.014 * max(0, -late);
    const low = inn * (1 - 0.75 * out) + 0.3 * fl;
    P.y -= 0.57 * low + (0.42 + DEEP) * s0 + 0.08 * down(t, 0.8, 1.66) * (1 - down(t, 1.7, 1.95));
    P.y += 0.1 * th * abs(sin(l * 20)) + 0.07 * th2 * abs(sin(l2 * 20));
    P.x += 0.05 * sh;
    P.rz += 0.024 * sh;
    P.ry += 0.012 * sh;
    P.k = 0.85 * s0;
    P.cL = P.cR = 0;
    P.rx = 0.05 * inn * (1 - out) + 0.07 * s0;
    P.hood = 0.05 + 0.44 * s0 + 0.25 * inn * (1 - 0.5 * out) - 0.14 * peek + 0.4 * fl + 0.05 * abs(late);
    P.hx = -0.3 * s0 - 0.75 * inn * (1 - out) + 0.95 * peek - 0.6 * fl;
    P.hrx = -0.08 * max(peek, out);
    for (let i = 0; i < 4; i++)
      step(
        i,
        down(t, 0.05 + 0.1 * i, 0.25 + 0.1 * i) - down(t, 3.5 + 0.17 * (i ^ 1), 3.75 + 0.17 * (i ^ 1)),
        0.15,
        i < 2 ? -0.3 : 0.25,
      );
    const lk = beat(t, 2.05, 2.15, 2.38, 2.48) - beat(t, 2.48, 2.58, 2.76, 2.84);
    F.look = 0.95 * lk;
    F.up = 0.5 * peek * (1 - abs(lk));
    P.hry = 0.28 * peek + 0.12 * lk;
    F.mood = (t > 3.86 && t < 3.96) || (t > 4.23 && t < 4.36) ? 'blink' : 'shock';
    F.brow = 1;
    P.hrz = 0.09 * out;
    const w = fight ? lastOff : -1,
      g = fight ? beat(t0, 0, 0.09, 0.34, 0.5) : beat(t0, 0.03, 0.14, 0.32, 0.46);
    if (g > 0) {
      F.look = 0.95 * w * g;
      F.up = (fight ? mix(0.6, -0.8, down(t0, 0.04, 0.3)) : 0.75) * g;
      P.hry += 0.36 * w * g;
      P.hrz += (fight ? -0.08 : -0.16) * w * g;
      P.rz -= 0.05 * w * g;
      P.k += (fight ? 0 : 0.14) * g;
    }
  }
  // With his horns back on, one strapped, one patched, he carries: a beam in two saddles and a small friend who walks along it; so he leans, very gently, the other way.
  // Down, brace, push; halfway it sticks and his knees tremble; up, a proud moment; then he lets them down as if they were eggs, and the friend goes for a walk just now.
  // Hops of the friend: from, to, where to, how high. Over there in five careful ones; back in two great leaps.
  const EDGE = 1.2,
    HOPS = [
      [2.62, 2.78, -0.72, 0.3],
      [2.84, 2.99, -0.25, 0.26],
      [3.06, 3.21, 0.22, 0.3],
      [3.27, 3.42, 0.7, 0.26],
      [3.48, 3.63, EDGE, 0.3],
      [3.98, 4.2, 0.05, 0.75],
      [4.28, 4.5, -EDGE, 0.75],
    ];
  function helps(p, now, F, calm) {
    const t = p * T_HELP,
      walker = (t) => {
        let x = -EDGE,
          y = 0,
          n = 0,
          dip = 0;
        t = ((t % T_HELP) + T_HELP) % T_HELP;
        for (const [a, b, to, hi] of HOPS) {
          if (t <= a) break;
          const k = clamp01((t - a) / (b - a));
          x = mix(x, to, k);
          y = hi * hop(k);
          n += ease(k);
          if (t > b) dip += hi * exp(-(t - b) * 11) * sin(min(PI, (t - b) * 20));
        }
        return [x, y, n, dip];
      };
    const [x, y, n, dip] = walker(t),
      was = walker(t - 0.1)[0],
      stall = beat(t, 0.66, 0.74, 1.22, 1.3),
      tip = beat(t, 0.72, 0.84, 1.1, 1.3),
      late = beat(t, 0.82, 0.96, 1.2, 1.4),
      top = beat(t, 1.58, 1.66, 2.3, 2.42);
    const up =
        -0.17 * beat(t, 0, 0.26, 0.4, 0.52) +
        0.52 * down(t, 0.42, 0.68) -
        0.09 * down(t, 0.74, 1.22) +
        0.67 * down(t, 1.26, 1.52) -
        0.1 * down(t, 1.52, 1.7) -
        1.0 * down(t, 2.5, 4.4),
      knees = stall * calm;
    P.fork = 1;
    P.y = -0.62 + 1.1 * up + 0.045 * sin(now * 57) * knees - 0.22 * dip + 0.03 * sin(t * 9) * top;
    P.rx = 0.05 - 0.1 * up + 0.04 * stall;
    P.x = -0.22 * (was / EDGE) - 0.2 * late + 0.05 * sin(now * 43) * knees;
    P.rz = ((0.055 * was) / EDGE + 0.09 * late + 0.012 * sin(now * 43 + 1) * knees) * calm - 0.03 * dip * x;
    P.k = CARRY - P.rx + 0.05 * dip;
    horns(GRIP);
    P.hrz = -P.rz;
    P.hrx = -0.14 - 0.06 * up + 0.1 * stall;
    P.hood = 0.1 * knees * abs(sin(now * 29));
    // The friend: tips when it sticks, cheers at the top, and moves along the beam only while he is in the air.
    P.slide = x;
    P.palHop = (y + top * abs(sin((t - 1.58) * 11)) * 0.55 * calm) / 0.7;
    const out = down(t, 2.62, 2.78) - down(t, 3.98, 4.2),
      back = down(t, 3.98, 4.2) - down(t, 4.5, 4.66),
      rock = cos(n * PI) * (t < 4.5 ? 1 : 1 - down(t, 4.5, 4.66)) * down(t, 2.62, 2.78);
    P.palTurn = 0.7 * out - 0.7 * back;
    P.palLean = (0.26 * tip * (1 + 0.3 * sin(now * 14)) - 0.1 * rock) * calm;
    const cheer = max(top, y > 0.4 ? 1 : 0),
      flap = 0.13 * sin(now * 6) + 0.55 * tip * sin(now * 17) + 0.3 * rock;
    P.palL = mix(0.15 + flap, 1.15 + 0.25 * sin(now * 22), cheer);
    P.palR = mix(0.15 - flap, 1.15 - 0.25 * sin(now * 22), cheer);
    F.up = 0.9;
    F.look = (0.75 * x) / EDGE;
    F.brow = 0.5;
    F.mood =
      t < 1.5 ? (t > 0.8 && t < 1.2 ? 'shock' : 'grit') : t < 2.5 ? 'haha' : t > 3.98 && t < 4.5 ? 'shock' : 'smug';
  }

  // Wound up until every bolt rattles, then he comes apart. The fans have not heard about it.
  const BURST = 0.55;
  // It builds: a rattle; the cases jump, left, right, left, right, higher each time; the horns shake out of step, the feet drum; and in the last .08 s everything is sucked in.
  function shiver(t, now, F, calm) {
    const u = clamp01(t / BURST),
      q = clamp01((t - BURST + 0.11) / 0.07),
      suck = q * (2 - q),
      on = 1 - suck,
      kick = (a, big) => (t > a ? big * down(t, a, a + 0.03) * exp(-(t - a) * 11) : 0),
      g = u ** 1.3 * calm * on;
    P.shake = (0.3 + 1.8 * u) * on;
    const jump = kick(0.1, 0.35) - kick(0.19, 0.5) + kick(0.28, 0.7) - kick(0.38, 0.9);
    P.cL = (0.05 + kick(0.1, 0.5) + kick(0.28, 1.0)) * on;
    P.cR = (0.05 + kick(0.19, 0.7) + kick(0.38, 1.3)) * on;
    P.y += -0.3 * down(t, 0, 0.1) + (0.15 + 0.75 * u * u) * down(t, 0.06, 0.3) + 0.15 * abs(jump) * on - 1.0 * suck;
    P.rz += 0.13 * jump * on * calm;
    P.rx += -0.14 * u * on + 0.06 * suck;
    P.k = 0.1 - 0.45 * u * on + 0.3 * g * sin(t * 47) + 0.5 * suck;
    P.qL = mix(0.06 + 1.0 * g * abs(sin(t * 29)), TOUCH, suck);
    P.qR = mix(0.06 + 1.0 * g * abs(sin(t * 23 + 1)), TOUCH, suck);
    P.hood = 0.5 * g * abs(sin(t * 31)) + 0.45 * suck;
    P.hx = 0.25 * u * on - 0.75 * suck;
    P.hrz = 0.1 * g * sin(t * 41);
    for (let i = 0; i < 4; i++) {
      const b = max(0, sin(t * 34 + [0, 3.14, 4.4, 1.3][i])) * down(t, 0.08, 0.2) * on;
      foot(i, 0.12 * b, (0.35 + 0.8 * u) * b, 0.2 * b, -0.4 * b * u);
    }
    F.mood = suck > 0.3 ? 'grit' : 'shock';
    F.glow = u * u;
    F.brow = 1;
    P.fan = 40 * u;
  }
  const SPOTS = {
    caseL: [[5.0, -3.2], Q(-0.35, 0.9, 0.5), 9.5, [2, 1, 5]],
    caseR: [[-5.0, -2.4], Q(0.2, -0.7, PI * 0.96), 10.5, [1, -1, 4]],
    hood: [[-2.9, 4.6], Q(-1.9, 0.7, 0), 11, [7, 1, 0]],
    head: [[-1.2, 4.7], Q(-0.35, -0.25, 1.25), 6, [-6.0, 0, 0]],
    yoke: [[0.6, -4.9], Q(-1.2, 0.15, 0), 9, [0, 0, 0]],
    hornL: [[5.2, 1.9], Q(-PI / 2, 0, 0).premultiply(Q(0, -0.4, 0)), 12.5, [3, 5, -6]],
    hornR: [[-4.6, 1.4], Q(-PI / 2, 0, 0).premultiply(Q(0, 2.2, 0)), 13.5, [2, -4, 7]],
    thighFL: [[2.6, 5.0], Q(0, 0.4, PI / 2), 8, [3, 0, 6]],
    thighFR: [[-5.9, 3.7], Q(0, 1.2, PI / 2), 9, [5, 0, 4]],
    thighBL: [[6.7, -0.5], Q(0, 2.4, PI / 2), 9, [1, 0, 7]],
    thighBR: [[-2.4, -5.6], Q(0, 0.3, PI / 2), 10, [6, 0, 2]],
    shinFL: [[4.0, 4.4], Q(0, 1.9, PI / 2), 10, [2, 0, 6]],
    shinFR: [[-1.2, 6.1], Q(0, 0.2, PI / 2), 11, [4, 0, 6]],
    shinBL: [[2.7, -5.3], Q(0, 1.1, PI / 2), 11, [5, 0, 1]],
    shinBR: [[-6.7, -0.4], Q(0, 2.8, PI / 2), 8, [4, 0, 3]],
    footFL: [[2.3, 6.3], Q(0, 0, 0), 7, [6.28, 0, 0]],
    footFR: [[-4.4, 5.4], Q(PI * 0.62, 0.5, 0), 8, [6, 0, 3]],
    footBL: [[5.6, 4.6], Q(0, 0.6, 0), 9, [0, 0, 6.28]],
    footBR: [[-5.6, -5.0], Q(PI, 0.6, 0), 10, [4, 0, 3]],
  };
  function die(t, now, F, calm) {
    shiver(min(t, BURST), t < BURST ? now : 0, F, calm);
    if (t < BURST) return;
    const s = t - BURST;
    P.gone = 3;
    P.loose = {};
    P.shake = 0;
    P.fan = 34;
    F.mood = 'ko';
    F.glow = exp(-s * 3);
    F.brow = 0;
    for (const n in SPOTS) {
      const [xz, q, v, spin] = SPOTS[n];
      P.loose[n] = { s, v: v * mix(1, 0.7, reduceOf()), spin, to: [xz, q] };
    }
    // The tub drops on its belly and stays.
    P.y = mix(P.y, -1.7, fall(s, 0, 0.22));
    P.ry = 2.45 * ease(s / 0.75);
    P.rx = 0;
    P.rz = 0.07 * ease(s / 0.2);
  }
  const reduceOf = () => (S.reduce ? 1 : 0);

  // ---- numbers into joints
  // Corner points of a joint's own metal, to know what touches the floor.
  const ways = (n) =>
      Array.from({ length: n }, (_, i) => {
        const y = 1 - (2 * i + 1) / n,
          a = i * 2.39996,
          r = sqrt(1 - y * y);
        return V(cos(a) * r, y, sin(a) * r);
      }),
    FLAT = Array.from({ length: 60 }, (_, i) => {
      const a = i * 2.39996,
        r = 0.2 * (i / 60) ** 1.5;
      return [V(cos(a) * r, -1, sin(a) * r), V(cos(a) * r, 1, sin(a) * r)];
    }).flat(),
    FEW = [...ways(300), ...FLAT],
    MANY = [...ways(1000), ...FLAT],
    HULL = {};
  for (const n in J) {
    const WAYS = /case|yoke|hood|body|head|horn/.test(n) ? MANY : FEW,
      best = WAYS.map(() => [-1e9, null]),
      v = V();
    for (const m of J[n].children)
      if (m.isMesh && !m.material.transparent) {
        const A = m.geometry.attributes.position;
        for (let i = 0; i < A.count; i++) {
          v.fromBufferAttribute(A, i);
          for (let k = 0; k < WAYS.length; k++) {
            const d = v.dot(WAYS[k]);
            if (d > best[k][0]) best[k] = [d, v.clone()];
          }
        }
      }
    HULL[n] = [...new Set(best.map((b) => b[1]).filter(Boolean))].filter(
      (p, i, l) => l.findIndex((o) => o.distanceToSquared(p) < 1e-4) === i,
    );
  }
  const v = V(),
    w = V(),
    u = V(),
    hip = V(),
    ank = V(),
    knee = V(),
    pole = V(),
    nx = V(),
    ny = V(),
    nz = V(),
    q = new T.Quaternion(),
    q2 = new T.Quaternion(),
    M = new T.Matrix4(),
    e = new T.Euler(0, 0, 0, 'YXZ'),
    ONE = V(1, 1, 1),
    bodyInv = new T.Matrix4();
  const lowest = (n, m) => {
    const E = m.elements,
      a = E[1],
      b = E[5],
      c = E[9],
      H = HULL[n];
    let y = 1e9;
    for (let i = 0; i < H.length; i++) {
      const p = H[i],
        h = a * p.x + b * p.y + c * p.z;
      if (h < y) y = h;
    }
    return y + E[13];
  };
  const RAISED = ['knot', 'body', 'head', 'hood', 'caseL', 'caseR', 'yoke', 'hornL', 'hornR'];
  HULL.capped = [...HULL.hood, ...HULL.knot.map((p) => p.clone().add(J.knot.position))]; // a hood that has come off lies on its cap as well
  const HOME = Object.fromEntries(Object.entries(J).map(([n, j]) => [n, j.position.clone()])),
    Am = Object.fromEntries(Object.keys(J).map((n) => [n, new T.Matrix4()]));
  const compose = (n, parent) => {
    J[n].updateMatrix();
    parent ? Am[n].multiplyMatrices(Am[parent], J[n].matrix) : Am[n].copy(J[n].matrix);
    return Am[n];
  };
  // Door d: 0 = the case lies at home, 1 = it stands before the face. The arm turns once round its pin; the case tips up on its end on the way out and closes like a door on the way in.
  const GR = V(...DOOR.grip).sub(w.set(...DOOR.at)),
    REACH = hypot(GR.x, GR.z),
    LEAN = Math.atan2(-GR.x, -GR.z),
    SWING = PI + 2 * LEAN;
  function door(n, s, d) {
    const c = J['case' + n],
      a = J['arm' + n],
      al = SWING * (1 - d);
    a.visible = d > 0.03;
    a.position.copy(HOME['arm' + n]);
    const rise = d < 0.8 ? 0.28 * sin(PI * (d / 0.8) ** 0.75) : 0;
    a.rotation.set(-rise, s * al, 0);
    if (d <= 0) return;
    const yaw = d > 0.5 ? (al / SWING) * PI : (ease(d / 0.45) * PI) / 2,
      tilt = (ease((d - 0.04) / 0.42) * PI) / 2,
      b = al - LEAN;
    c.quaternion.setFromEuler(e.set(tilt, s * min(PI / 2, yaw), 0));
    w.set(DOOR.grip[0] * s, DOOR.grip[1], DOOR.grip[2])
      .sub(u.set(...BODY))
      .sub(HOME['case' + n])
      .applyQuaternion(c.quaternion);
    c.position
      .copy(a.position)
      .add(u.set(s * sin(b) * REACH * cos(rise), sin(rise) * REACH, cos(b) * REACH * cos(rise)))
      .sub(w);
  }
  const AX = { L: CASE.axis(1), R: CASE.axis(-1) },
    FANAX = V(0, 1, 0);
  let started = {};
  // A part that has come off: from where it was (Am) to where it will lie. h = height of its lowest point, so it never goes through the floor.
  function toss(n, { s, v: vy = 6, spin = [0, 0, 0], to: [xz, rest], dull = 1 }, parent) {
    const A = started[n],
      pos = V(),
      rot = new T.Quaternion(),
      h0 = max(0, A.low),
      T1 = (vy + sqrt(vy * vy + 2 * G * h0)) / G,
      vb = min(9, G * T1 - vy) * 0.36 * dull,
      T2 = (2 * vb) / G,
      T3 = T2 * 0.45,
      end = T1 + T2 + T3;
    let h = 0;
    if (s < T1) h = h0 + vy * s - (G * s * s) / 2;
    else if (s < T1 + T2) {
      const a = s - T1;
      h = vb * a - (G * a * a) / 2;
    } else if (s < end) {
      const a = s - T1 - T2;
      h = vb * 0.45 * a - (G * a * a) / 2;
    }
    const k = clamp01(s / end),
      far = 1 - (1 - k) ** 1.7,
      turn = clamp01(s / (T1 + T2 * 0.6));
    rot.copy(A.q).slerp(rest, ease(turn));
    const left = 1 - turn;
    if (left > 0)
      rot.premultiply(
        q2.setFromEuler(e.set(spin[0] * turn * left * 2, spin[1] * turn * left * 2, spin[2] * turn * left * 2)),
      );
    if (s >= T1 && s < end + 0.6) {
      const a = s - T1;
      rot.premultiply(q2.setFromEuler(e.set(0.14 * exp(-a * 5) * sin(a * 19), 0, 0.12 * exp(-a * 5) * sin(a * 16))));
    }
    M.compose(pos.set(0, 0, 0), rot, ONE);
    pos.set(mix(A.p.x, xz[0], far), max(0, h) - lowest(n === 'hood' ? 'capped' : n, M), mix(A.p.z, xz[1], far));
    M.compose(pos, rot, ONE);
    Am[n].copy(M);
    if (parent) M.premultiply(bodyInv.copy(Am[parent]).invert());
    M.decompose(J[n].position, J[n].quaternion, w);
  }
  // Knee and ankle by the law of cosines; the knee looks up and out.
  function leg(i) {
    const [n, s] = LEGS[i],
      th = J['thigh' + n],
      sh = J['shin' + n],
      ft = J['foot' + n],
      f = i < 2 ? 0 : 1,
      B = J.body,
      a = P['a' + i];
    if (P.gone === 3) return;
    v.set(STANCE[0] * s + P['x' + i], P['y' + i], STANCE[1][f] + P['z' + i]);
    e.set(P['p' + i], P['w' + i], 0);
    q.setFromEuler(e);
    if (a < 1) {
      ft.quaternion.copy(q);
      ft.position.copy(v);
      if (P['p' + i]) ft.position.y = v.y - lowest('foot' + n, M.compose(w.set(0, 0, 0), q, ONE));
    }
    if (a > 0) {
      v.sub(w.set(...BODY))
        .applyQuaternion(B.quaternion)
        .add(B.position);
      q2.copy(B.quaternion).multiply(q);
      if (a >= 1) {
        ft.position.copy(v);
        ft.quaternion.copy(q2);
      } else {
        ft.position.lerp(v, a);
        ft.quaternion.slerp(q2, a);
      }
    }
    hip
      .set(HIP[0] * s, HIP[1], HIP[2][f])
      .sub(w.set(...BODY))
      .applyQuaternion(B.quaternion)
      .add(B.position);
    let clear = a > 0 && a < 1 ? 0.05 : 0;
    for (let n2 = 0; n2 < 2; n2++) {
      ank.set(0, ANKLE, 0).applyQuaternion(ft.quaternion).add(ft.position);
      u.subVectors(ank, hip);
      const far = u.length(),
        top = L1 + L2 - 0.015,
        lowr = 0.5;
      if (far > top) {
        ft.position.addScaledVector(u, (top - far) / far);
        clear = 0.05;
      } else if (far < lowr) ft.position.addScaledVector(u, (lowr - far) / max(far, 0.01));
    }
    ank.set(0, ANKLE, 0).applyQuaternion(ft.quaternion).add(ft.position);
    const y = lowest('foot' + n, M.compose(ft.position, ft.quaternion, ONE));
    if (y < clear) {
      ft.position.y += clear - y;
      ank.y += clear - y;
    } // a foot that is pulled along never drags
    u.subVectors(ank, hip);
    const d = min(L1 + L2 - 0.002, u.length()),
      along = (L1 * L1 - L2 * L2 + d * d) / (2 * d),
      up = sqrt(max(0, L1 * L1 - along * along));
    u.normalize();
    pole.set(0.75 * s, 1, 0).applyQuaternion(B.quaternion);
    pole.y += 0.9 * (1 - a);
    pole.addScaledVector(u, -pole.dot(u)).normalize();
    knee.copy(hip).addScaledVector(u, along).addScaledVector(pole, up);
    nz.crossVectors(pole, u).multiplyScalar(s).normalize();
    for (const [j, a0, b0] of [
      [th, hip, knee],
      [sh, knee, ank],
    ]) {
      ny.subVectors(b0, a0).normalize();
      nx.crossVectors(ny, nz).normalize();
      w.crossVectors(nx, ny);
      M.makeBasis(nx, ny, w);
      j.quaternion.setFromRotationMatrix(M);
      j.position.copy(a0);
    }
  }
  function apply() {
    const t = P.t,
      B = J.body,
      sh = P.shake * P.calm,
      die3 = P.gone === 3;
    const g = (s) => X[s].x;
    e.set(
      P.rx + g('rx') * (1 - P.over) + 0.012 * sh * sin(t * 97),
      P.ry + 0.008 * sh * sin(t * 71),
      P.rz + g('rz') * (1 - P.over) + 0.012 * sh * sin(t * 83),
    );
    B.quaternion.setFromEuler(e);
    J.head.position.copy(HOME.head);
    J.head.position.z += P.hx;
    J.head.rotation.set(P.hrx + g('nod'), P.hry, P.hrz + g('tilt'));
    J.hood.position.copy(HOME.hood);
    J.hood.rotation.set(max(-0.12, P.hood + g('hood')), 0, 0);
    J.yoke.position.copy(HOME.yoke);
    for (const [n] of SIDE) {
      const c = J['case' + n];
      c.position.copy(HOME['case' + n]);
      c.quaternion.setFromAxisAngle(AX[n], max(0, P['c' + n] + g('c' + n)));
      door(n, n === 'L' ? 1 : -1, P['d' + n]);
      {
        const f = J['fan' + n],
          out = n === 'L' ? 1 : -1,
          b = HOME['fan' + n],
          h = b.y - 0.1 + 0.55 * P.rise;
        f.quaternion
          .setFromAxisAngle(w.set(0, 0, 1), -out * 0.5 * P.rise)
          .multiply(q.setFromAxisAngle(FANAX, out * fanAt));
        f.position
          .set(b.x, 0.1, b.z)
          .add(v.set(0, h, 0).applyAxisAngle(w, -out * 0.5 * P.rise)); /* the post leans out of its mount */
      }
      J['horn' + n].position.copy(HOME['horn' + n]);
    }
    const swing = (k) => {
      J.yoke.rotation.set(k, 0, 0);
      compose('yoke', 'body');
      for (const [n, s] of SIDE) {
        J['horn' + n].rotation.set(0, 0, -s * max(TOUCH, min(1.1, P['q' + n] + (P.fork ? 0 : g('h' + n)))));
        compose('horn' + n, 'yoke');
      }
    };
    B.position.set(BODY[0] + P.x, 0, BODY[2] + P.z);
    compose('body');
    let k = P.k + (P.fork ? 0 : g('k'));
    swing(k);
    for (const n of ['head', 'hood', 'caseL', 'caseR']) compose(n, 'body');
    J.knot.scale.set(1.3 - 0.3 * P.knot, P.knot, 1.3 - 0.3 * P.knot);
    J.knot.position.y = HOME.knot.y - 0.17 * clamp01(1 - P.knot);
    compose('knot', 'hood');
    // How high he is: on his feet, but never with anything through the floor; on his back he lies on what is lowest.
    let low = 1e9;
    for (const n of [
      'body',
      'hood',
      'knot',
      'caseL',
      'caseR',
      ...(P.gone < 3 ? ['head'] : []),
      ...(P.over > 0 || abs(P.rz) > 0.8 ? ['yoke', ...(P.gone ? [] : ['hornL', 'hornR'])] : []),
    ])
      low = min(low, lowest(n, Am[n]));
    if (die3) low = lowest('body', Am.body);
    B.position.y = max(mix(BODY[1] + P.y + (P.over ? 0 : g('y')), -low, P.over) + (P.up ?? 0), -low);
    for (const n of RAISED) Am[n].elements[13] += B.position.y;
    // The horns stop at the floor.
    if (!(P.over > 0) && P.gone < 2) {
      const deep = () => {
        const r = lowest('hornR', Am.hornR);
        return P.gone ? r : min(r, lowest('hornL', Am.hornL));
      };
      if (deep() < 0.01) {
        let a = min(0.2, k),
          b = k;
        for (let i = 0; i < 12; i++) {
          const m = (a + b) / 2;
          swing(m);
          if (deep() < 0.01) b = m;
          else a = m;
        }
        swing(a);
      }
    }
    if (P.loose) {
      const key = P.clip;
      if (started.key !== key) {
        started = { key };
      }
      for (const n in P.loose) {
        if (!started[n]) {
          started[n] = origin(n);
        }
        toss(n, P.loose[n], n.startsWith('horn') ? 'yoke' : /thigh|shin|foot/.test(n) ? null : 'body');
        if (n === 'yoke') {
          compose('yoke', 'body');
        }
      }
    }
    // Pistons: the foot looks at the eye, the eye looks at the foot. With no horn they hang folded.
    for (const [n, s] of SIDE) {
      const c = J['cyl' + n],
        r = J['rod' + n];
      v.set(CYL[0] * s, CYL[1] - AXLE[1], CYL[2] - AXLE[2]);
      const off = P.loose?.['horn' + n];
      w.set((LUG[0] - PIN[0]) * s, LUG[1] - PIN[1], LUG[2] - PIN[2])
        .applyQuaternion(off ? q.setFromAxisAngle(nz.set(0, 0, 1), -s * P['q' + n]) : J['horn' + n].quaternion)
        .add(HOME['horn' + n]);
      if (off) w.lerp(u.set(CYL[0] * s + 0.62 * s, CYL[1] - AXLE[1] + 1.22, 0), ease(off.s / 0.2));
      u.subVectors(w, v).normalize();
      q.setFromUnitVectors(FANAX, u);
      c.position.copy(v);
      c.quaternion.copy(q);
      r.position.copy(w);
      r.quaternion.copy(q);
    }
    for (let i = 0; i < 4; i++) leg(i);
    J.beam.visible = J.pal.visible = P.fork > 0;
    if (P.fork > 0) carry();
    live.dizzy = P.dizzy ?? 0;
    const F = P.F,
      face = me.face;
    if (face) {
      face.express(F.mood);
      face.look?.(max(-1, min(1, F.look)), max(-1, min(1, F.up)));
      face.brow = F.brow;
      face.glow = F.glow;
      face.flash = clamp01(S.flash ?? 0);
      face.reduce = !!S.reduce;
    }
    const flash = me.paint?.shared?.uFlash;
    if (flash) flash.value = clamp01(S.flash ?? 0) * (S.reduce ? 0.02 : 0.1);
  }
  // Where a part was when it came off: the same body, a moment before.
  function origin(n) {
    if (P.clip === 'die') {
      const keep = P;
      P = fresh();
      Object.assign(P, { F: keep.F, t: 0, calm: keep.calm, gone: 0, clip: 'x', loose: null });
      shiver(BURST, 0, { ...F0 }, 1);
      P.fan = 0;
      const g0 = {};
      for (const k in X) {
        g0[k] = X[k].x;
        X[k].x = 0;
      }
      apply();
      for (const m in SPOTS) {
        if (/thigh|shin|foot/.test(m)) compose(m);
        const p = V(),
          r = new T.Quaternion(),
          c = V();
        Am[m].decompose(p, r, c);
        started[m] = { p, q: r, low: lowest(m, Am[m]) };
      }
      for (const k in X) X[k].x = g0[k];
      P = keep;
      apply2();
      return started[n];
    }
    const p = V(),
      r = new T.Quaternion(),
      c = V();
    Am[n].decompose(p, r, c);
    return { p, q: r, low: lowest(n, Am[n]) };
  }
  function apply2() {
    const l = P.loose;
    P.loose = null;
    apply();
    P.loose = l;
  }
  // The beam lies in two saddles on the backs of the horns and goes where they go; the friend stands on it and balances with his arms.
  const palMesh = J.pal.children.find((m) => m.isMesh),
    palBase = palMesh.geometry.attributes.position.array.slice();
  function carry() {
    J.beam.position.setFromMatrixPosition(Am.yoke);
    J.beam.quaternion.setFromRotationMatrix(Am.yoke);
    q.setFromAxisAngle(nx.set(1, 0, 0), -CARRY).premultiply(J.beam.quaternion);
    const pal = J.pal;
    pal.position
      .set(...me.deck)
      .applyMatrix4(Am.yoke)
      .add(v.set(P.slide, 0.26 + 0.7 * P.palHop, 0).applyQuaternion(q));
    pal.quaternion.copy(q).multiply(q2.setFromEuler(e.set(0, P.palTurn, P.palLean)));
    const A = palMesh.geometry.attributes.position;
    for (let i = 0; i < A.count; i++) {
      const x = palBase[i * 3],
        y = palBase[i * 3 + 1] - 0.86;
      if (abs(x) < 0.47 || y < -0.2) continue;
      const s = x > 0 ? 1 : -1,
        r = s > 0 ? P.palL : P.palR,
        X = abs(x) - 0.46;
      A.array[i * 3] = s * (0.46 + X * cos(r) - y * sin(r));
      A.array[i * 3 + 1] = 0.86 + X * sin(r) + y * cos(r);
    }
    A.needsUpdate = true;
  }

  // Hit while he lies, sits or hangs in the opening: `downed`. He gets from there into what follows joint by joint (gravitydrop/seam.js), so his own fade is off then.
  let downed = false;
  const seam = makeSeam(me, 'body>beam body>thighF*>shinF*>footF* body>thighB*>shinB*>footB*');
  function pose(s) {
    for (const n of ['L', 'R']) {
      const o = off(n);
      if (o && !wasOff[n]) lastOff = n === 'L' ? 1 : -1;
      wasOff[n] = o;
    }
    S = s;
    const { time: t = 0, phase: k = 'idle' } = s,
      old = P,
      key =
        k +
        (s.mode ?? '') +
        (s.extra?.act ?? '') +
        (k !== 'idle' ? '' : s.move > 0.01 ? 'go' : s.extra?.calm && s.p > 0 ? 'gag' : '');
    clock.value = t;
    if (!(t >= wasT && t - wasT < 0.12) || k !== 'idle' || s.move > 0.01 || s.p > 0) rest = t;
    aim(s);
    if (key !== wasK || t < wasT) {
      downed = seam.next(s, wasK, wasT);
      from =
        !downed &&
        t >= wasT &&
        t - wasT < 0.12 &&
        k !== 'ouch' &&
        ((old.gone ?? 0) === P.gone || off('L') || off('R')) &&
        P.gone < 3 &&
        !(!s.mode && (k === 'recover' || k === 'strike'))
          ? old
          : null;
      fade = old.clip === 'fidget' || wasK === 'idlego' ? 0.24 : 0.14;
      start = t;
      started = {};
    }
    wasK = key;
    wasT = t;
    const left = from ? 1 - ease((t - start) / fade) : 0;
    if (left > 0) {
      from.rz -= 2 * PI * round((from.rz - P.rz) / (2 * PI));
      for (const n in P)
        if (typeof P[n] === 'number' && !['t', 'ct', 'calm', 'gone', 'lev', 'fork', 'slide', 'up'].includes(n))
          P[n] = mix(P[n], from[n] ?? P[n], left);
      if (!(s.move > 0.01))
        for (let i = 0; i < 4; i++) {
          const d = left * hypot(from['x' + i] - P['x' + i], from['z' + i] - P['z' + i]);
          if (d > 0.004 && P['a' + i] === 0) P['y' + i] = max(P['y' + i], 0.05 + 0.3 * min(1, d) * hop(left));
        }
    }
    seam.free();
    apply();
    seam.mend(S.time ?? 0);
  }

  // ---- time passes: springs, cues
  const top = V(),
    was = V(),
    vel = V(),
    acc = V(),
    turned = new T.Quaternion(),
    root = V(),
    rootWas = V();
  let seen = 0,
    cueK = '',
    cueT = 0;
  const puff = (x, z, n = 4, r = 0.26, o = {}) => me.fx?.emit('puff', { on: J.all, x, y: 0.08, z, n, r, ...o }),
    at = (n, p = [0, 0, 0]) => ({ on: J[n], x: p[0], y: p[1], z: p[2] }),
    stamp = (i, r = 1.1) => {
      const f = J['foot' + LEGS[i][0]].position;
      me.fx?.emit('slam', { on: J.all, x: f.x, y: 0.03, z: f.z, r, star: false });
      puff(f.x, f.z, 6, 0.24);
      jolt(3);
    };
  const jolt = (k) => {
      k *= P.calm;
      X.hood.v += k * 1.1;
      X.cL.v += k;
      X.cR.v += k * 0.8;
      X.hL.v -= k * 0.7;
      X.hR.v -= k * 0.6;
      X.y.v -= k * 0.25;
    },
    clack = () => {
      v.set(...me.tip.L).applyMatrix4(Am.hornL);
      puff(v.x, v.z, 7, 0.24, { y: v.y, speed: 2.6 });
      me.fx?.emit('chips', {
        on: J.all,
        x: v.x,
        y: v.y,
        z: v.z,
        n: 9,
        speed: 4,
        dir: [0, 1, 0.5],
        colors: ['steel', 'brass'],
        size: 0.06,
      });
    },
    scrape = (dir, n = 3) => {
      for (const [h, sd] of SIDE) {
        if (off(h)) continue;
        v.set(...me.tip[h]).applyMatrix4(Am['horn' + h]);
        puff(v.x, v.z, n, 0.2, { dir: [dir * sd, 0.5, 0.2], speed: 2.2 });
        me.fx?.emit('chips', {
          on: J.all,
          x: v.x,
          y: 0.1,
          z: v.z,
          n: 3,
          speed: 2.4,
          dir: [dir * sd, 0.9, 0.3],
          colors: ['steel'],
          size: 0.04,
        });
      }
    };
  const CUES = {
    sumo: [
      [
        0.42,
        () => {
          puff(1.2, 5.4, 2, 0.16);
          puff(-1.2, 5.4, 2, 0.16);
        },
      ],
      [1.51, () => stamp(0, 0.9)],
      [
        2.63,
        () => {
          stamp(1, 1.8);
          jolt(3);
        },
      ],
      [
        3.17,
        () => {
          puff(0, 5.4, 4, 0.16);
        },
      ],
      [
        3.3,
        () => {
          for (const x of [-1.6, 0, 1.6])
            me.fx?.emit('puff', { on: J.all, x, y: 0.5, z: 5.6, n: 6, r: 0.24, speed: 4.2, dir: [x * 0.25, 1, -0.1] });
        },
      ],
      ...[3.17, 3.31, 3.45, 3.58].map((c, i) => [
        c + LATE,
        () => {
          for (const j of [0, 1, 2, 3])
            if (PAIR[j] === i % 2) puff(3.85 * LEGS[j][1], P['z' + j] + (j < 2 ? 1.2 : -2.35), 2, 0.2);
          jolt(0.8);
        },
      ]),
      [
        3.74 + LATE,
        () => {
          scrape(1, 4);
          jolt(1.5);
        },
      ],
      ...[3.84, 3.92, 4.0].map((c) => [c + LATE, () => scrape(1)]),
      ...[4.13, 4.21].map((c) => [c + LATE, () => scrape(-1)]),
      ...[4.38, 4.46, 4.54, 4.62].map((c) => [c + LATE, () => scrape(1)]),
    ],
    charge: [
      ...[0.29, 0.4, 0.51, 0.62].map((c, i) => [
        c,
        () => {
          for (const j of [0, 1, 2, 3])
            if (PAIR[j] === i % 2) {
              const x = 3.85 * LEGS[j][1],
                z = P['z' + j] + (j < 2 ? 1.2 : -2.35);
              puff(x, z - 0.6, 4, 0.28, { dir: [0, 0.4, -1], speed: 3 });
              if (i > 1) me.fx?.emit('slam', { on: J.all, x, y: 0.03, z, r: 0.7, star: false });
            }
          jolt(1.5);
        },
      ]),
      [
        0.66,
        () => {
          me.fx?.emit('slam', { on: J.all, x: 0, y: 0.03, z: 2.4, r: 2.1, star: false });
        },
      ],
      [
        0.77,
        () => {
          me.fx?.emit('slash', {
            on: J.all,
            x: 1.9 * heavy(),
            y: 3.4,
            z: 2.6,
            axis: [-1, 0, 0],
            dir: [0, 0.7, 0.7],
            r: 2.2,
            sweep: 2.6,
            wide: 0.2,
            color: 'cream',
            life: 0.34,
          });
          puff(0, 4.2, 8, 0.34);
          jolt(4);
        },
      ],
    ],
    over: [
      [
        0.68,
        () => {
          me.fx?.emit('slam', { on: J.all, x: P.x, y: 0.03, z: -0.6, r: 1.9, star: true });
          puff(0, 0, 12, 0.36);
          jolt(6);
        },
      ],
      [
        1.5,
        () => {
          puff(-3, -1, 5);
          puff(2.4, -1, 5);
        },
      ],
      ...[1.62, 1.74, 1.86].map((c) => [
        c + 0.06,
        () => {
          puff(-3.2, -2, 4, 0.22, { speed: 3 });
          puff(2.4, -2, 4, 0.22, { speed: 3 });
        },
      ]),
      [
        2.09,
        () => {
          puff(P.x, 0, 8);
          jolt(3);
        },
      ],
      [
        3.16,
        () => {
          me.fx?.emit('slam', { on: J.all, x: 0, y: 0.03, z: -1, r: 1.4, star: true });
          puff(0, 0, 9, 0.3);
        },
      ],
      [
        3.57,
        () => {
          for (let i = 0; i < 4; i++) stamp(i, 0.7);
          jolt(4);
        },
      ],
      [
        POP,
        () => {
          me.fx?.emit('puff', { on: J.hood, x: 0, y: 2.2, z: -0.35, n: 5, r: 0.14, speed: 1.6 });
        },
      ],
    ],
    brace: [0.2, 0.45, 0.7, 0.95, 1.2].map((c) => [c + 0.08, () => jolt(1.6)]),
    clap: [
      [
        0.17,
        () => {
          clack();
          me.fx?.emit('slam', { on: J.all, x: 1.6 * heavy(), y: 0.03, z: 3.2, r: heavy() ? 1.1 : 2.0, star: false });
          puff(1.6 * heavy(), 3.4, 10, 0.3);
          jolt(5);
        },
      ],
    ],
    rung: [0.08, 0.24, 0.42].map((c) => [
      c,
      () => {
        for (const j of [0, 1, 2, 3]) {
          const f = J['foot' + LEGS[j][0]].position;
          puff(f.x, f.z, 1, 0.16);
        }
      },
    ]),
    gasp: [
      [
        0.25,
        () => {
          for (let i = 0; i < 4; i++) stamp(i, 0.5);
        },
      ],
    ],
    fidget: [
      ...[0.53, 0.68, 0.83, 0.98, 3.78, 3.93, 4.08, 4.23].map((c, i) => [
        c,
        () => {
          for (const j of [0, 1, 2, 3])
            if (PAIR[j] === i % 2) {
              const f = J['foot' + LEGS[j][0]].position;
              puff(f.x, f.z, 2, 0.18);
            }
        },
      ]),
      [
        1.47,
        () => {
          for (const n of ['L', 'R'])
            me.fx?.emit('puff', { on: J['fan' + n], x: 0, y: 0.5, z: 0, kind: 'soot', n: 5, r: 0.24, speed: 2 });
          jolt(1.5);
        },
      ],
      ...[2.0, 2.25, 2.5, 2.8].map((c) => [
        c,
        () => {
          puff(-2.6, -3.4, 3, 0.2, { speed: 2.4 });
          puff(3.4, -1.6, 3, 0.2, { speed: 2.4 });
        },
      ]),
      [
        3.3,
        () => {
          stamp(0, 0.9);
          jolt(4);
        },
      ],
      ...[5.14, 5.64].map((c) => [c, () => puff(3.8, 0.2, 6, 0.24, { dir: [0, 0.45, -1], speed: 3 })]),
      ...[6.38, 6.44, 6.5].map((c, i) => [
        c,
        () => {
          puff(-3.8, 0.9 - i, 6, 0.3, { dir: [0, 0.6, -1], speed: 4.4 });
          if (i === 1) jolt(2);
        },
      ]),
      [
        7.1,
        () => {
          jolt(3);
        },
      ],
      [7.7, () => jolt(2)],
    ],
    disarmed: [
      [
        0.12,
        () => {
          if (!off('L')) pop(1);
        },
      ],
      [
        0.93,
        () => {
          if (off('L')) return;
          puff(5, 0.6, 9, 0.28);
          jolt(1);
        },
      ],
      [3.5, () => pop(-1)],
      [3.82, () => jolt(1.5)],
      [
        4.5,
        () => {
          puff(-5, 0.6, 9, 0.3);
          jolt(1);
        },
      ],
    ],
    surrender: [
      [
        0.6 + LEAD,
        () => {
          puff(0, 2.6, 5, 0.22);
          puff(3, 0, 4, 0.22);
          puff(-3, 0, 4, 0.22);
        },
      ],
    ],
    die: [
      [
        BURST,
        () => {
          me.fx?.emit('blast', { on: J.all, x: 0, y: 2.6, z: 0, r: 1.7, colors: ['red', 'blue', 'brass', 'yellow'] });
          puff(0, 0, 14, 0.4);
        },
      ],
      [
        1.35,
        () => {
          puff(5, 2, 4);
          puff(-4.6, 1.4, 4);
        },
      ],
    ],
  };
  const pop = (s) => {
    const p = { on: J.yoke, x: PIN[0] * s, y: PIN[1] - AXLE[1], z: 0.8 };
    me.fx?.emit('clink', { ...p, r: 0.6, dir: [0, 0, 1] });
    me.fx?.emit('chips', { ...p, n: 9, speed: 5, dir: [s, 0.6, 1], colors: ['brass', 'red', 'steel'], size: 0.09 });
    jolt(4);
  };

  function tick(dt, camera) {
    if (dt > 0) {
      dt = min(dt, 0.1);
      const size = me.root.scale.x || 1,
        B = J.body;
      top.set(0, 1.5, 1.5).applyQuaternion(B.quaternion).add(B.position);
      root.copy(me.root.position).divideScalar(size);
      top.add(root);
      turned.copy(B.quaternion).invert();
      acc.set(0, 0, 0);
      if (seen && top.distanceTo(was) < 40 * dt + 0.3) {
        v.subVectors(top, was).divideScalar(dt);
        acc
          .copy(v)
          .sub(vel)
          .divideScalar(max(dt, 1 / 60))
          .clampLength(0, 220);
        if (seen < 2) acc.set(0, 0, 0);
        vel.copy(v);
        seen = 2;
      } else {
        vel.set(0, 0, 0);
        seen = 1;
      }
      was.copy(top);
      acc.applyQuaternion(turned).multiplyScalar(P.calm);
      const go = hypot(root.x - rootWas.x, root.z - rootWas.z) / dt;
      speed = go > 0.4 && go < 14 ? mix(speed ?? go, go, 0.35) : null;
      rootWas.copy(root);
      const a = acc,
        over1 = P.over > 0.02;
      if (over1) X.rx.was = X.rz.was = X.y.was = null;
      run(X.rx, dt, over1 ? 0 : P.rx, -a.z * 0.03);
      run(X.rz, dt, over1 ? 0 : P.rz, a.x * 0.03);
      run(X.y, dt, over1 || P.gone === 3 ? 0 : P.y, 0);
      if (over1) {
        X.rx.was = X.rz.was = X.y.was = null;
      }
      if (P.clip === 'clap' && P.ct > 0.06 && P.ct < 0.2)
        for (const n of ['hL', 'hR']) {
          X[n].x *= exp(-dt * 40);
          X[n].v = 0;
          X[n].was = null;
        } // the tips meet when the pose says so
      run(X.hL, dt, P.qL, -a.y * 0.1 + a.x * 0.16);
      run(X.hR, dt, P.qR, -a.y * 0.1 - a.x * 0.16);
      run(X.k, dt, P.k, -a.z * 0.14 - a.y * 0.05);
      run(X.nod, dt, P.hrx, a.y * 0.1);
      run(X.tilt, dt, P.hrz, a.x * 0.1);
      run(X.hood, dt, P.hood, -a.y * 0.35);
      for (const n of ['cL', 'cR']) {
        if (P.over >= 1) {
          X[n].x *= exp(-dt * 30);
          X[n].v = 0;
          X[n].was = null;
          continue;
        }
        run(X[n], dt, P[n], -a.y * 0.35);
        if (P[n] + X[n].x < 0) {
          X[n].x = -P[n];
          if (X[n].v < 0) X[n].v *= -0.36;
        }
      }
      fanAt = (fanAt + dt * min(P.fan, 60)) % (2 * PI);
      if (!Number.isFinite(fanAt)) fanAt = 0;
      if (P.clip !== cueK || P.ct < cueT - 0.01) {
        cueK = P.clip;
        cueT = P.ct > 0.12 ? P.ct : -1;
      }
      for (const [c, f] of CUES[cueK] ?? []) if (cueT < c && P.ct >= c) f();
      cueT = P.ct;
      const b = floor(((S.time ?? 0) + 1.1) / 3.1);
      if (b !== winks) {
        winks = b;
        if (S.phase === 'idle') me.face?.blink?.();
      }
      seam.free();
      apply();
      seam.mend(S.time ?? 0);
    }
    me.face?.tick?.(dt);
  }

  pose(S);
  return {
    pose,
    tick,
    punch([x, , z], power = 1) {
      X.rx.v += 2 * z * power;
      X.rz.v -= 2 * x * power;
      jolt(4 * power);
    },
  };
}
