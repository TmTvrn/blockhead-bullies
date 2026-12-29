// How Gravity Drop moves. `aim()` turns a state into plain numbers, `apply()` turns numbers and springs into joints, `tick()` lets the springs run.
// One number rules him: `d`, how far the chain has gone to his left. d > 0: left tray low, right tray high; the wheels turn by d / radius.
// No knees: his height follows from how far his boots are apart, only the steel rods in the stilts give a little.
import { split } from './split.js';
import { makeSeam } from './seam.js';
import * as T from 'three';
import { clamp01, hop } from '../../../../game/src/core/math.js';
import { PI, sin, cos, max, min, abs, sides, beat, span } from '../../../../game/src/actors/kit/curves.js';
import { SCALE } from '../../../bullies-v2/rig.js';
import { clickKey } from '../../../bullies-v2/kit/hardware.js';
import { weld } from '../../kit/weld.js';
import { clock } from '../../kit/stuff.js';
import { HIP, WAIST, ANKLE, LEG, PIN, WHEEL, R, HANG, DROP, PLAY, FRONT, SOLE } from './model.js';
import { makeChain, wrapOf, turnOf, HEAP } from './chain.js';
import { V, Q, spring, run, keys, snap, thrown, corners, lowOf, stand, mix, ease } from './tools.js';
const { exp, floor, hypot, sqrt, atan2, round } = Math,
  U = 1 / SCALE,
  NONE = Object.freeze({}),
  D = PLAY;
const WALK = 1.2 * U,
  STAND = 0.56,
  PACE = 0.95,
  LONG = LEG + 0.42,
  SHORT = LEG - 0.4;
export const CARD = {
  name: 'Gravity Drop',
  line: 'A judge on stilts whose own two hands cannot agree: when one goes down the other goes up, and it is never his fault.',
  weapon: 'Hauls one tray to the very top, leans over you and lets go.',
  tool: 'While the dropped tray lies there with a slack chain, knock the brass hook off it. Then the other one: the chain runs away over his wheels.',
  helps:
    'Shares out the harvest: this one there, that one here, until both trays hang level and his two sides agree for once.',
  size: [2.0, 3.1, 9.6],
};
const T_WIND = 2.3,
  T_STRIKE = 0.55,
  T_REC = 6.55,
  T_SWING = 4.6,
  T_DIS = 7.45,
  T_SUR = 5,
  T_HELP = 5.8,
  T_FID = 8.6,
  T_DIE = 3.1;
export const REEL = {
  'Heavy or not?': [
    ['notice', 0.6],
    ['wind', T_WIND],
    ['strike', T_STRIKE],
    ['recover', T_REC],
  ],
  'Round you go!': [['act', T_SWING, { extra: { act: 'swing' } }]],
  Walk: [['idle', 2.4, { move: 1 }]],
  Fidget: [['act', T_FID, { calm: true, extra: { act: 'fidget' } }]],
  Laugh: [['laugh', 2.4]],
  Gasp: [['gasp', 0.8]],
  Panic: [['panic', 1.3]],
  Punched: [['ouch', 0.5, { hit: 1 }]],
  Dizzy: [['stun', 2, { hit: 1 }]],
  Disarmed: [['act', T_DIS, { extra: { act: 'disarmed' }, hit: 1 }]],
  Surrender: [['act', T_SUR, { extra: { act: 'surrender' } }]],
  Helps: [
    ['act', T_HELP, { extra: { act: 'helps' } }],
    ['act', T_HELP, { extra: { act: 'helps' } }],
  ],
  'Knocked out': [['die', T_DIE, { hit: 1 }]],
};
export const SOLES = ['bootL', 'bootR'];
const UNDER = (([w, back, mid, tip]) => [
    [-w, back],
    [w, back],
    [w, mid],
    [-w, mid],
    [w * 0.76, tip],
    [-w * 0.76, tip],
  ])(SOLE).map(([x, z]) => V(x, 0, z)),
  LR = ['R', 'L'],
  SPOT = [
    [-3.65, 1.95],
    [3.65, 1.95],
  ]; // where broken trays lie

export function makeActing(me) {
  const J = me.joints,
    PTS = {};
  me.root.updateMatrixWorld(true);
  for (const n of [
    'hips',
    'body',
    'armL',
    'armR',
    'wheelL',
    'wheelR',
    'legL',
    'legR',
    'rodL',
    'rodR',
    'bootL',
    'bootR',
    'hookL',
    'hookR',
    'trayL',
    'trayR',
    'gemL',
    'gemR',
    'nut',
    'kid',
  ])
    PTS[n] = corners(J, n, n === 'body' ? ['key'] : []);
  for (let i = 0; i < 12; i++) PTS.body.push(V(0.86 * cos((i * PI) / 6), 1.42 + 0.86 * sin((i * PI) / 6), -2.2)); // the key sweeps this circle
  for (let i = 0; i < 16; i++) PTS.body.push(V(0.62 * cos((i * PI) / 8), -0.1, 0.62 * sin((i * PI) / 8))); // the rim of his waist, which he stands on when he lies about
  weld(me);
  split(me, me.chain, 12, (i) => Math.floor(i / 3)); // he bursts: the chain breaks up
  const live = (me.live = { dizzy: 0 }),
    chain = makeChain(me.chain);
  const fresh = () => ({
    x: 0,
    y: 0,
    z: 0,
    rx: 0,
    ry: 0,
    rz: 0,
    turn: 0,
    d: 0,
    key: 0,
    shake: 0,
    crack: 0,
    dizzy: 0,
    a0: 0,
    a1: 0,
    f0: 0,
    f1: 0,
    up0: 0,
    up1: 0,
    g0: 0,
    g1: 0,
    q0: 0,
    q1: 0,
    hold0: 0,
    hold1: 0,
    hx0: 0,
    hx1: 0,
    hz0: 0,
    hz1: 0,
    hw0: 0,
    hw1: 0,
    fold0: 0,
    fold1: 0,
    wr0: 0,
    wr1: 0,
    whip0: 0,
    whip1: 0,
    low: 0,
    sad: 0,
    in0: 0,
    in1: 0,
    eye: 1,
    tiny: 0,
    x0: 0,
    y0: 0,
    z0: 0,
    p0: 0,
    w0: 0.12,
    r0: 0,
    x1: 0,
    y1: 0,
    z1: 0,
    p1: 0,
    w1: 0.12,
    r1: 0,
  });
  // Flags that are never mixed: off0/off1 hook gone, whirl, bare (no chain), scatter, nut, kid.
  let P = Object.assign(fresh(), { F: {}, on: {}, fl: [], S: {} }),
    from = null,
    start = -9,
    wasK = '',
    wasT = -9,
    wasP = 0,
    wasM = 0,
    S = { time: 0, phase: 'idle', p: 0 },
    speed = null,
    winks = 0,
    heard = {};
  const G = {
    a0: spring(5.2, 0.13, 0.25, 0.9),
    a1: spring(5.6, 0.13, 0.25, 0.9),
    f0: spring(5.4, 0.13, 0.25, 0.8),
    f1: spring(5, 0.13, 0.25, 0.8),
    y: spring(15, 0.28, 0.2, 0.22),
    rx: spring(9, 0.25, 0.2, 0.16),
    rz: spring(9, 0.22, 0.2, 0.16),
    d: spring(17, 0.14, 0.12, 0.28),
    g0: spring(24, 0.2, 0, 0.7),
    g1: spring(22, 0.2, 0, 0.7),
  };

  // ---- wishes
  const put = (i, x = 0, y = 0, z = 0, pitch = 0, roll = 0, yaw = 0.12) => {
    P['x' + i] = x;
    P['y' + i] = max(0, y);
    P['z' + i] = z;
    P['p' + i] = pitch;
    P['r' + i] = roll;
    P['w' + i] = yaw;
  };
  const cue = (name, when = true) => {
    if (when) P.on[name] = true;
  };
  const fling = (n, t, to, lie, up = 14, spin = [1, 0, 0], turns = 1) => {
    if (t > 0) P.fl.push({ n, t, to, lie, up, spin, turns });
  };
  const hold = (i, w, x, z, yaw = 0) => {
    P['hold' + i] = w;
    P['hx' + i] = x;
    P['hz' + i] = z;
    P['hw' + i] = yaw;
  };
  // One step of a boot from a to b ([x, z]) while k goes 0..1; stilts swing out a little.
  const step = (i, a, b, k, up = 0.34) => {
    const s = ease(k),
      h = sin(PI * clamp01(k));
    P['x' + i] = mix(a[0], b[0], s) + 0;
    P['z' + i] = mix(a[1], b[1], s);
    P['y' + i] = up * h;
    P['p' + i] = 0.18 * sin(2 * PI * clamp01(k));
  };
  const jump = (h) => {
    P.y0 += h;
    P.y1 += h;
  };
  // The attack is written for the tray on his right. When a blow has taken that one he hauls the other: the same dance in a mirror. Settled when he starts, kept to the end.
  // What blows have taken, looked at when a clip starts. lone: 1 only the left tray is left, -1 only the right one. none: both gone. spilled: the chain lies on its heap already. runs: it runs off now.
  let lone = 0,
    none = false,
    spilled = false,
    runs = false;
  const hung = { p: V(), q: Q() };
  let other = false;
  const SWAP = Object.keys(fresh()).filter((n) => /0$/.test(n) && n.slice(0, -1) + 1 in P),
    TURNED = ['x', 'turn', 'rz', 'ry', 'd', 'x0', 'x1', 'r0', 'r1', 'hx0', 'hx1', 'hw0', 'hw1', 'q0', 'q1'],
    who = (i) => (other ? 1 - i : i),
    hooked = (i) => !J['hook' + LR[i]].userData.off;
  function mirror() {
    for (const a of SWAP) {
      const b = a.slice(0, -1) + 1;
      [P[a], P[b]] = [P[b], P[a]];
    }
    for (const n of TURNED) P[n] = -P[n];
    P.F.look = -P.F.look;
  }
  // One tray left: that side is always the heavy one, whatever the rest of the pose wants; he leans the other way.
  const burden = (k = 0.4) => {
    if (!lone) return;
    P.d = 1.15 * lone + k * P.d;
    P.rz += 0.08 * lone;
    P.x -= 0.1 * lone;
  };
  // Standing with one tray: he heaves it up, slowly, and it drops back. w fades that out.
  function balance(t, w, F) {
    const c = t % 3.4,
      h =
        keys(c, [
          [0.2, 0],
          [1.5, 0.85],
          [1.75, 0.8],
          [1.92, -0.2, 'i'],
          [2.08, 0.08],
          [2.25, 0],
        ]) * w;
    P.d = lone * (1.15 - 0.7 * h);
    P.rz = lone * (0.08 + 0.1 * h);
    P.x = -lone * (0.1 + 0.16 * h);
    P.y = 0.03 * sin(2.3 * t) * w - 0.05 * max(0, h);
    F.look = 0.7 * lone * w;
    F.up = -0.5 * w;
    F.brow = -0.3;
    if (h > 0.35) F.mood = 'grit';
  }
  // Nothing left: he hangs his head, looks at one bare end, then at the other, and shivers.
  function crest(t, F) {
    const c = t % 5.6,
      a = beat(c, 0.5, 0.95, 1.7, 2.1),
      b = beat(c, 2.3, 2.75, 3.5, 3.9),
      sh = beat(c, 4.4, 4.45, 4.7, 4.8) * sin(t * 62);
    P.y = -0.26 + 0.05 * sin(1.9 * t);
    P.rx = 0.24 + 0.025 * sin(1.9 * t - 0.6) + 0.01 * sh;
    P.rz = 0.07 * (a - b) + 0.02 * sh;
    P.ry = 0.2 * (b - a);
    P.d = 0.35 * (b - a) + 0.1 * sin(1.3 * t);
    P.a0 = 0.16 * a;
    P.a1 = 0.16 * b;
    F.mood = 'sleepy';
    F.brow = 1;
    P.sad = 1;
    look(b - a, -0.9);
  }
  // Mirrored, the tray would come down on his other side: while his boots step out he turns so far that it still lands where he aimed, and the hops at the end bring him back.
  const facingYou = (k, p) => {
    const u = k === 'wind' ? p * T_WIND : 0,
      r = k === 'recover' ? p * T_REC + T_STRIKE - GO - UP : -9;
    return (
      -2 *
      atan2(-LAND[0], LAND[1]) *
      (k === 'wind' ? ease((u - 1.1) / 0.58) : k === 'notice' ? 0 : 1 - ease((r - HOPS[0]) / (HOPS[2] + 0.2 - HOPS[0])))
    );
  };
  // The nut or anything on a tray makes him look: -1 right .. 1 left (from him), as he sees it.
  const look = (x, y = 0) => {
    P.F.look = x;
    P.F.up = y;
  };

  function walk(t, m) {
    if (m < 0.01) return;
    const v = speed ?? m * WALK,
      up = min(1, m * 1.4),
      l = lone > 0 ? 1 : 0;
    // One tray left: he limps, long on the loaded side, a quick step on the other.
    for (const i of [0, 1]) {
      const own = lone ? (i === l ? 0.64 : 0.46) : STAND,
        a = min(1.0, (v * own) / PACE / 2),
        u = (((t * PACE + (lone ? l / 2 + (i === l ? 0 : 0.44) : i / 2)) % 1) + 1) % 1;
      if (u < own) put(i, 0, 0, a * (1 - (2 * u) / own));
      else {
        const s = (u - own) / (1 - own),
          h = sin(PI * s);
        put(
          i,
          sides[i] * 0.34 * up * h,
          0.3 * up * h,
          -a * cos(PI * s),
          0.2 * up * sin(2 * PI * s),
          sides[i] * 0.1 * h * up,
        );
      }
    }
    // A stilt walker: a tray sinks, he leans over it, the other straight leg swings through, the trays change places.
    const q = (t * PACE - STAND / 2) * 2 * PI,
      c = cos(q);
    P.x += sides[0] * 0.42 * up * c;
    P.rz += 0.2 * up * cos(q - 0.25);
    P.ry += 0.15 * up * sin(q);
    P.rx += 0.05 * up + 0.04 * up * cos(2 * q);
    P.d += -1.15 * up * cos(q + 0.5);
    P.a0 += 0.12 * up;
    P.a1 += 0.12 * up;
    P.f0 += 0.16 * up * sin(q);
    P.f1 -= 0.16 * up * sin(q);
    if (lone) {
      const c = cos(q + l * PI),
        hv = max(0, c);
      P.d = 1.15 * lone + 0.4 * (P.d - 1.15 * lone);
      P.y -= 0.2 * up * hv;
      P.rz += 0.05 * lone * up * (1 - hv);
      P.rx += 0.06 * up * hv;
    }
    P.F.look = -0.6 * cos(q + 0.3);
    P.F.up = -0.3;
    cue('step' + (sin(q) > 0 ? 'a' : 'b'), up > 0.5);
  }

  function aim({ time: t = 0, phase: k = 'idle', p = 0, move: m = 0, flash = 0, reduce = false, extra = NONE }) {
    P = fresh();
    Object.assign(P, { F: { mood: 'idle', look: 0, up: 0, brow: 0, glow: 0 }, on: {}, fl: [], S: {} });
    extra = extra ?? NONE;
    p = Number.isFinite(p) ? clamp01(p) : 0;
    if (!Number.isFinite(t)) t = 0;
    if (!Number.isFinite(m)) m = 0;
    const F = P.F,
      calm = (P.calm = reduce ? 0.35 : 1);
    P.t = t;
    if (k === 'idle' || k === 'notice') {
      // the two trays go on arguing under their breath, and his head has to agree with both
      const w = 1 - min(1, m * 2),
        q = t * 1.15,
        s = sin(q),
        e = s + 0.25 * sin(3 * q);
      P.d = 0.62 * e * w;
      P.rz = -0.07 * s * w;
      P.x = 0.16 * s * w;
      P.y = 0.03 * sin(2.3 * t) * w;
      F.look = 0.75 * s * w;
      F.up = -0.35 * abs(s) * w;
      F.brow = -0.2;
      if (none) crest(t, F);
      else if (lone) {
        if (k === 'idle') balance(t, w * (extra.calm ? 1 - span((t % 17) - 7, 4.7, T_FID + 0.3, 0.5) : 1), F);
        else P.d = P.rz = P.x = 0;
      }
    }
    if (k === 'idle') walk(t, m);
    if (none && ['notice', 'wind', 'strike', 'recover', 'sleep', 'fume'].includes(k))
      crest(t, F); // no tray, no attack: kit/fight.js never lets him start one either
    else if (k === 'notice') {
      const s = p * 0.6,
        w = 1 - ease(s / 0.12),
        n = beat(s, 0.02, 0.1, 0.2, 0.3),
        o = beat(s, 0.28, 0.36, 0.46, 0.56);
      P.d = P.d * w + 0.45 * n - 0.45 * o;
      P.rz = P.rz * w - 0.1 * n + 0.1 * o;
      P.y += 0.16 * ease(s / 0.2) * (1 - 0.6 * ease((s - 0.45) / 0.15));
      P.rx = 0.05;
      look(n - o, -0.4);
      F.mood = p < 0.8 ? 'sniff' : 'angry';
      F.brow = -0.5;
    } else if (k === 'wind') wind(p * T_WIND, t, F, calm);
    else if (k === 'strike') after(p * T_STRIKE - GO, t, F, calm);
    else if (k === 'recover') after(p * T_REC + T_STRIKE - GO, t, F, calm);
    else if (k === 'laugh') laugh(p * 2.4, t, F, calm);
    else if (k === 'gasp') {
      // up on his toes; for a moment nothing weighs anything
      const s = p * 0.8,
        u = snap(s, 0.1, 0.1) * (1 - ease((s - 0.5) / 0.1)),
        l = max(0, s - 0.6);
      jump(0.55 * hop(clamp01(s / 0.36)));
      P.y = 0.3 * u - 0.35 * beat(l, 0, 0.05, 0.07, 0.2);
      P.up0 = 1.15 * hop(clamp01((s - 0.04) / 0.54));
      P.up1 = 1.35 * hop(clamp01((s - 0.02) / 0.6));
      P.a0 = P.a1 = 0.12 * u;
      for (const i of [0, 1]) {
        P['p' + i] = 0.3 * u;
        P['g' + i] = 0.5 * hop(clamp01((s - 0.1) / 0.55));
      }
      P.rx = -0.12 * u;
      F.mood = 'shock';
      F.brow = 1;
      F.look = 0;
      cue('land', s > 0.36);
      cue('jerk', s > 0.6);
    } else if (k === 'panic') {
      const q = t * 21;
      for (const i of [0, 1]) {
        const o = sin(q + i * PI),
          a = calm * ease((o - 0.2) / 0.6);
        put(i, sides[i] * 0.3 * a, 0.42 * calm * max(0, o), 0.5 * a, -0.2 * a);
      }
      P.rz = 0.13 * sin(q) * calm;
      P.x = 0.3 * sin(t * 5.2);
      P.ry = 0.26 * sin(t * 5.2);
      P.d = 1.1 * sin(t * 13) * calm;
      P.a0 = 0.3 + 0.2 * sin(t * 13);
      P.a1 = 0.3 - 0.2 * sin(t * 13);
      P.y = -0.1;
      F.mood = 'shock';
      F.look = sin(t * 13);
      F.brow = 1;
      cue('step' + (sin(q) > 0 ? 'a' : 'b'));
    } else if (k === 'ouch') {
      const s = p * 0.5,
        r = snap(s, 0.05, 0) * (1 - ease((s - 0.14) / 0.34)),
        g = sin(extra.from ?? 0.5) >= 0 ? 1 : -1;
      P.rx = -0.3 * r;
      P.rz = 0.2 * r * g;
      P.z = -0.35 * r;
      P.x = -0.25 * r * g;
      P.y = -0.12 * r;
      P.f0 = 0.5 * r;
      P.f1 = 0.4 * r;
      P.d = 0.6 * r * g * sin(s * 20);
      P['p' + (g > 0 ? 1 : 0)] = -0.22 * r;
      F.mood = s < 0.3 ? 'stun' : 'dazed';
      F.brow = 0.6;
    } else if (k === 'stun') dizzy(p * 2, t, F, calm);
    else if (k === 'sleep') {
      const b = sin(t * 1.5);
      P.d = 0.9 + 0.25 * b;
      P.rz = -0.16 - 0.03 * b;
      P.rx = 0.16;
      P.y = -0.2 + 0.05 * b;
      F.mood = 'sleepy';
    } else if (k === 'fume') {
      const s = p * 3,
        i = floor(s),
        q = s - i;
      if (p < 1) put(i % 2, 0, 0.5 * sin(PI * min(1, q * 1.3)), 0.1 * sin(PI * min(1, q * 1.3)));
      P.d = 1.1 * sin(s * PI);
      P.rz = 0.09 * sin(s * PI);
      F.mood = 'rage';
      cue('stamp' + i, q > 0.75);
    } else if (k === 'held' || k === 'thrown') {
      jump(1.2);
      for (const i of [0, 1]) {
        const q = sin(t * 13 + i * PI);
        P['z' + i] = 0.8 * q;
        P['x' + i] = sides[i] * 0.3;
      }
      P.d = 0.8 * sin(t * 9);
      P.a0 = P.a1 = 0.5;
      P.rz = 0.12 * sin(t * 7);
      if (k === 'thrown') P.turn = p * 6;
      F.mood = 'shock';
    } else if (k === 'die') die(p * T_DIE, t, F, calm);
    else if (k === 'act')
      (({ swing, fidget, disarmed, surrender, helps })[extra.act] ?? (() => {}))(
        p * ({ swing: T_SWING, fidget: T_FID, disarmed: T_DIS, surrender: T_SUR, helps: T_HELP }[extra.act] ?? 1),
        t,
        F,
        calm,
      );
    else if (k === 'idle' && extra.calm && m < 0.01) {
      const u = (t % 17) - 7;
      if (u > (lone ? 5.05 : 0) && u < T_FID && !none) {
        P.d = P.rz = P.x = 0;
        fidget(u, t, F, calm);
      }
    }
    if (
      lone &&
      ['notice', 'laugh', 'gasp', 'panic', 'ouch', 'stun', 'sleep', 'fume', 'held', 'thrown', 'die'].includes(k)
    )
      burden();
    if (none && spilled && !P.S.off0 && k !== 'die') {
      P.S.off0 = P.S.off1 = P.S.bare = true;
      P.d = -18.6;
      P.fold0 = P.fold1 = max(P.fold0, 0.14);
    }
    if (k === 'idle' && flash > 0.42) F.mood = 'stun';
    if (k === 'idle' || k === 'recover') {
      P.rx -= 0.16 * clamp01(flash);
      P.z -= 0.1 * clamp01(flash);
    }
  }

  // ---- Heavy or not?  The trays quarrel, one is hauled up tooth by tooth, he turns it over you and holds it there, trembling.
  const YAW = 0.56,
    WIDE = 0.55,
    PULL = [
      [0.06, 0.8],
      [0.36, -1.0],
      [0.64, 1.15],
      [0.9, -1.3],
    ],
    TEETH = [1.16, 1.3, 1.44, 1.58, 1.7],
    MORE = 0.42,
    GO = 0.09;
  function wind(u, t, F, calm) {
    let d = 0,
      jolt = 0,
      was = 0,
      last = 0;
    PULL.forEach(([at, to], i) => {
      d += (to - was) * snap(u - at, 0.12, 0.16);
      was = to;
      const b = beat(u, at, at + 0.07, at + 0.1, at + 0.26);
      jolt += b * (i % 2 ? 1 : -1);
      if (u > at) last = i + 1;
      cue('pull' + i, u > at + 0.09);
    });
    TEETH.forEach((at, i) => {
      d += ((D + 1.3 - MORE) / 5) * snap(u - at, 0.07, 0.25);
      cue('tooth' + i, u > at + 0.04);
    });
    d += MORE * (0.5 * snap(u - 1.88, 0.06, 0.2) + 0.5 * snap(u - 2.14, 0.06, 0.2));
    cue('tooth5', u > 1.92);
    cue('tooth6', u > 2.18);
    const haul = ease((u - 1.12) / 0.62),
      hang = ease((u - 1.76) / 0.12),
      load = ease((u - 2.02) / 0.24),
      still = ease((u - 2.25) / 0.05),
      strain = clamp01((u - 1.78) / 0.46),
      tr = hang * calm * (0.5 + 2.2 * strain ** 2) * (1 - still),
      give = beat(u, 1.97, 2.04, 2.05, 2.15),
      sway = hang * (1 - still) * sin((u - 1.78) * 15) * (0.4 + 0.6 * strain);
    if (lone) {
      // he heaves the tray he has, slowly, and it always drops back at once
      const lift = clamp01(
        ((d = keys(u, [
          [0, -1.15],
          [0.36, -0.15],
          [0.42, -0.15],
          [0.53, -1.45, 'i'],
          [0.6, -1.25],
          [0.66, -1.3],
          [0.98, 0.2],
          [1.02, 0.2],
          [1.13, -1.42, 'i'],
          [1.18, -1.3],
        ])) +
          1.2) /
          1.4,
      );
      jolt = beat(u, 0.44, 0.52, 0.55, 0.68) + beat(u, 1.04, 1.12, 1.15, 1.3) - 0.9 * lift;
      last = (u > 0.42 && u < 0.7) || u > 1.02 ? 1 : 0;
      for (const n in P.on) delete P.on[n];
      cue('pull1', u > 0.52);
      cue('pull3', u > 1.12);
      TEETH.forEach((at, i) => {
        d += ((D + 1.3 - MORE) / 5) * snap(u - at - 0.02, 0.07, 0.25);
        cue('tooth' + i, u > at + 0.06);
      });
      d += MORE * (0.5 * snap(u - 1.88, 0.06, 0.2) + 0.5 * snap(u - 2.14, 0.06, 0.2));
      cue('tooth5', u > 1.92);
      cue('tooth6', u > 2.18);
    }
    P.d = d;
    P.rz = 0.17 * jolt * (1 - haul) - 0.24 * haul - 0.05 * load;
    P.x = -0.3 * jolt * (1 - haul) + 0.42 * haul;
    P.y = -0.12 * abs(jolt) + 0.1 * haul - 0.2 * load;
    P.ry = mix(0.12 * -jolt, YAW, haul) + 0.06 * load;
    P.rx = -0.06 * abs(jolt) - 0.12 * haul - 0.05 * load;
    P.shake = tr;
    for (const i of [0, 1]) {
      const at = [1.1, 1.42][i],
        k = clamp01((u - at) / 0.24);
      step(i, [0, 0], [sides[i] * WIDE, i ? -0.3 : 0.55], k, 0.36);
      P['w' + i] = 0.12 + 0.3 * ease(k) * (i ? 0 : 1);
      cue('plant' + i, k >= 1);
    }
    P.y -= 0.42 * give;
    P.rz -= 0.1 * give;
    P.p1 = -0.16 * give;
    cue('plant3', u > 2.13); // the leg he leans on gives, and catches
    P.a0 = 0.18 * abs(jolt) + 0.17 * sway + 0.03 * sin(t * 31) * tr;
    P.a1 = 0.18 * abs(jolt);
    P.f0 = -0.1 * haul;
    P.g0 = (0.05 + 0.05 * strain) * abs(sin(t * 37)) * tr;
    F.mood =
      u < 0.34 ? 'grit' : u < 0.62 ? 'shock' : u < 1.1 ? 'chatter' : u < 1.76 ? 'angry' : u < 2.02 ? 'manic' : 'rage';
    if (lone && u < 1.16) F.mood = last ? 'shock' : 'grit';
    look(haul > 0.4 ? -0.6 * (1 - hang) : last % 2 && !lone ? 1 : -1, haul > 0.4 ? 0.6 * (1 - hang) : -0.4);
    F.brow = u < 1.1 ? (last % 2 ? -0.8 : 0.6) : -1;
    F.glow = 0.7 * hang;
  }
  // Seconds after he let go: the fall, the other tray that comes up behind his back, the long way down, the long way up.
  const HIT = 0.19,
    BONK = 0.62,
    SPLIT = 1.92,
    DOWN = SPLIT + 1.05,
    OFF = SPLIT + 1.5,
    UP = SPLIT + 2.1,
    SPREAD = [0, 0.25, 0.47, 0.65, 0.81].map((s) => SPLIT + s),
    DRAG = [0.42, 0.68, 0.94],
    HOPS = [1.2, 1.46, 1.7],
    TALL = 1.98;
  const LAND = [-2.42, 3.62]; // where the tray comes down
  function after(u, t, F, calm) {
    const fall = u < 0 ? 0 : min(1, (u / HIT) ** 2),
      hit = u - HIT,
      bonk = u - BONK,
      r = hit > 0 ? exp(-hit * 6) : 0,
      back = ease((u - 0.9) / 0.5);
    let wide = 0;
    SPREAD.forEach((at) => (wide += ease((u - at) / 0.13) / SPREAD.length));
    const low = ease((u - SPLIT) / 0.2) * (1 - ease((u - UP - 1.2) / 0.45)),
      rise = u - UP,
      up = ease((rise - 1.2) / 0.7);
    P.d = mix(D, -D, fall);
    P.ry = mix(YAW + 0.06, YAW, fall) * (1 - ease((u - 1.5) / 0.4));
    P.rz = mix(-0.29, 0.2, ease(u / 0.17)) * (1 - ease((u - 0.3) / 0.35));
    P.rx = mix(-0.17, 0.22, ease(u / 0.17)) * (1 - 0.75 * ease((u - 0.35) / 0.3));
    P.x = mix(0.42, -0.35, ease(u / 0.18)) * (1 - back);
    P.y =
      mix(-0.1, 0.18, ease((u + 0.055) / 0.055)) * (1 - fall) -
      0.5 * beat(u, HIT - 0.04, HIT + 0.05, HIT + 0.08, HIT + 0.32);
    for (const i of [0, 1]) {
      put(i, sides[i] * WIDE, 0, i ? -0.3 : 0.55);
      P['w' + i] = i ? 0.12 : 0.42;
    }
    if (u < 0.12 && u > -0.02) P.p0 = 0;
    // The tray that fell lies still; its chain hangs slack.
    const pick = ease((rise - 1.05) / 0.4);
    if (hit > 0 && pick < 1) hold(0, 1 - pick, LAND[0], LAND[1], YAW);
    P.g0 = hit > 0 ? 0.75 * hop(clamp01(hit / 0.3)) + 0.2 * hop(clamp01((hit - 0.3) / 0.16)) : 0;
    P.q0 = 0.5 * sin(min(1, max(0, hit) / 0.46) * PI);
    cue('go', u > 0);
    cue('crash', hit >= 0);
    F.mood = u < 0 ? 'rage' : hit < 0 ? 'bellow' : 'manic';
    F.brow = -1;
    F.glow = hit < 0 ? 0.8 : 0.5 * r;
    if (lone) return pulled(u, hit, t, F, calm);
    // The other one shoots up, over its own wheel, and comes down on his head.
    P.a1 = keys(u, [
      [0.1, 0],
      [0.24, 0.35, 'i'],
      [0.42, 2.6, 'l'],
      [BONK, 4.5, 'i'],
      [BONK + 0.1, 4.12, 'o'],
      [BONK + 0.2, 4.47, 'i'],
      [OFF - 0.1, 4.47],
      [OFF + 0.08, 4.0, 'i'],
      [OFF + 0.42, 0.2, 'l'],
      [OFF + 0.62, -0.32, 'o'],
      [OFF + 0.9, 0.14],
      [OFF + 1.2, 0],
    ]);
    P.f1 =
      -0.62 *
      keys(u, [
        [0.24, 0],
        [BONK, 1],
        [OFF, 1],
        [OFF + 0.4, 0],
      ]);
    if (hit > 0.05 && bonk < 0) {
      F.mood = hit < 0.3 ? 'haha' : 'shock';
      look(hit < 0.25 ? -0.6 : 0.8, hit < 0.25 ? -0.8 : 1);
      P.y += 0.05 * abs(sin(u * 40));
    }
    if (bonk >= 0) {
      cue('bonk');
      const b = beat(bonk, 0, 0.05, 0.1, 0.34),
        w = ease((bonk - 0.3) / 0.2) * (1 - ease((u - 1.2) / 0.2)),
        q = bonk * 6.2;
      P.y -= 0.42 * b;
      P.rz += -0.2 * b + 0.09 * sin(q) * w * (1 - 0.6 * low);
      P.rx += 0.1 * b + 0.05 * cos(q) * w;
      P.x += 0.22 * sin(q) * w * (1 - low);
      P.dizzy = beat(bonk, 0.05, 0.25, 0.7, 1.0);
      F.mood = bonk < 0.42 ? 'stun' : u < 1.2 ? 'dazed' : 'idle';
      F.brow = 0.6;
      F.glow = 0;
      look(bonk < 0.42 ? 0 : 0.5 * sin(q), 0.4);
      if (u > 1.2) {
        // What is that up there? Shake it off: it slides. Do not move! And just that shift of weight sends his boots away.
        const tip = beat(u, 1.36, 1.5, 1.54, 1.68),
          slid = ease((u - 1.46) / 0.12) * (1 - ease((u - OFF) / 0.1)),
          keep = ease((u - 1.58) / 0.12) * (1 - ease((u - SPLIT) / 0.3));
        P.rz += -0.24 * tip + 0.12 * keep;
        P.x += -0.3 * tip + 0.42 * keep;
        P.y += 0.12 * beat(u, 1.2, 1.3, 1.34, 1.44) - 0.12 * keep;
        P.up1 = 0.42 * slid;
        P.shake = 0.6 * keep * calm;
        cue('scrape', u > 1.48);
        look(0.7, 1);
        F.mood = u < 1.5 ? 'sniff' : 'shock';
        F.brow = 1;
      }
    }
    if (u > SPLIT - 0.12) {
      // Creak. The boots want to go home, each to its own side.
      const k = wide * (1 - up),
        flop = clamp01((u - SPLIT - 0.83) / (DOWN - SPLIT - 0.83)) ** 2,
        lift = SPREAD.reduce((s, at) => s + beat(u, at - 0.02, at + 0.02, at + 0.1, at + 0.14), 0);
      SPREAD.forEach((at, i) => cue('creak' + i, u > at));
      for (const i of [0, 1]) {
        const o = sides[i];
        P['x' + i] = o * (mix(WIDE, 3.2, k) + 0.42 * flop) * (1 - up);
        P['z' + i] = mix(i ? -0.3 : 0.55, 0, wide) * (1 - up);
        P['w' + i] = mix(mix(i ? 0.12 : 0.42, 1.2, k) * (1 - up) + 0.12 * up, 1.45, flop);
        P['r' + i] = 0;
        P['p' + i] = mix(-0.4 * k, -1.42, flop);
        P['y' + i] = 0.05 * lift;
      }
      P.S.sit = flop;
      P.S.bump = 0.34 * hop(clamp01((u - DOWN) / 0.22)) + 0.1 * hop(clamp01((u - DOWN - 0.22) / 0.13)); // flat on the floor, heels down, toes up
      P.y = -0.42 * k + 0.05 * lift;
      P.x *= 1 - ease((u - SPLIT) / 0.5);
      P.rz *= 1 - 0.7 * wide;
      P.rx = 0.06 * wide * (1 - up);
      if (u > SPLIT) {
        F.mood = u < DOWN ? 'shock' : u < DOWN + 0.26 ? 'stun' : u < OFF ? 'grit' : 'sleepy';
        look(u < DOWN ? 0.6 * (floor(u * 5) % 2 ? 1 : -1) : 0, u < DOWN ? -0.9 : 0);
        F.brow = 1;
      }
      if (u > DOWN && u < UP) {
        const s = u - DOWN;
        P.shake = 0.7 * (1 - ease(s / 0.6)) * calm;
        cue('floor');
        if (u > OFF + 0.36) {
          cue('slide');
          F.mood = u < UP - 0.06 ? 'blink' : 'grit';
        }
      }
      if (u > UP) {
        // One heave: nothing. Then the heels bite and drag inwards, jerk by jerk, and only the last bit is hops.
        const s = rise,
          jerk = DRAG.map((at) => ease((s - at) / 0.17)),
          [j0, j1, j2] = jerk,
          h = HOPS.map((at) => clamp01((s - at) / 0.24)),
          heave = clamp01((s - 0.12) / 0.24),
          press = beat(s, 0, 0.1, 0.12, 0.18) + beat(s, 0.34, 0.4, 0.42, 0.48),
          sag = DRAG.reduce((n, at) => n + beat(s, at + 0.1, at + 0.17, at + 0.18, at + 0.27), 0),
          work = ease(s / 0.1) * (1 - ease((s - 1.1) / 0.1));
        const off = 3.62 - 0.36 * j0 - 0.5 * j1 - 0.71 * j2 - 0.8 * ease(h[0]) - 0.7 * ease(h[1]) - 0.55 * ease(h[2]),
          toes = -1.42 + 0.52 * j0 + 0.3 * j1 + 0.25 * j2 + 0.35 * ease(h[0]),
          turn = 1.45 - 0.35 * (j1 + j2) - 0.63 * ease(h[1]);
        for (const i of [0, 1]) {
          put(i, sides[i] * off, 0, 0, toes + 0.05 * sin(t * 58 + i * 2) * work * calm, 0, turn);
          if (h[2] >= 1) put(i);
        }
        P.S.sit = 1 - ease((s - DRAG[0]) / 0.17);
        P.S.bump = 0.36 * hop(heave);
        P.y = -0.16 * press - 0.17 * sag;
        P.rx = 0.2 * press + 0.24 * work * (1 - 0.6 * j2);
        P.rz = 0.09 * (j0 - 2 * j1 + j2) * (1 - h[1]);
        P.shake = 1.3 * work * calm;
        cue('flump', heave >= 1);
        DRAG.forEach((at, i) => cue('drag' + i, s > at + 0.02));
        HOPS.forEach((at, i) => {
          jump([0.42, 0.34, 0.2][i] * hop(h[i]));
          cue('hop' + i, h[i] >= 1);
          P.y -= 0.2 * beat(s, at - 0.07, at, at + 0.01, at + 0.06);
        });
        F.mood = s < 0.36 ? 'grit' : s < 0.42 ? 'shock' : s < 1.9 ? 'grit' : 'angry';
        F.brow = -1;
        look(0, s < 0.36 ? 0 : -0.3);
        P.d = mix(-D, 0, ease((s - 1.15) / 0.7));
        P.a0 = 0.16 * ease((s - 1.2) / 0.2) * (1 - ease((s - 1.8) / 0.3));
        // Straight again. A look to the right: nothing. A look to the left: that one hides behind his hip.
        const v = s - TALL,
          a = beat(v, 0.0, 0.1, 0.24, 0.32),
          b = beat(v, 0.3, 0.4, 0.72, 0.84);
        if (v > 0) {
          look(b - a, -0.5 * (a + b));
          P.rz = 0.09 * a - 0.16 * b;
          P.ry = 0.22 * (b - a);
          P.d = 0.75 * b;
          P.rx = 0.07 * b;
          P.y = 0.08 * b;
          P.f1 = -0.25 * b;
          F.mood = v < 0.3 ? 'sniff' : v < 0.8 ? 'angry' : 'idle';
          F.brow = b > 0.3 ? -1 : 0;
        }
      }
    }
  }

  // The same with one tray. Nothing holds against it: the bare end of the chain runs up over its wheel and slaps his cheek, not hard, the lying tray drags him down to its side.
  // He hangs over it with one stilt in the air and tugs, three times. It stays where it is. (Told for the right tray; mirror() does the rest.)
  const PAT = 0.56,
    TUGS = [
      [1.8, 0.45],
      [2.55, 0.7],
      [3.4, 1],
    ],
    LETGO = 4.35,
    FLIP = 5.0;
  function pulled(u, hit, t, F, calm) {
    P.a1 = keys(u, [
      [0.1, 0],
      [0.22, 0.3, 'i'],
      [0.4, 2.7, 'l'],
      [PAT, 5.06, 'i'],
      [PAT + 0.1, 4.62, 'o'],
      [PAT + 0.21, 5.1, 'i'],
      [PAT + 0.3, 4.98],
      [PAT + 0.4, 5.12],
      [FLIP, 5.12],
      [FLIP + 0.16, 4.1, 'i'],
      [FLIP + 0.42, 0.25, 'l'],
      [FLIP + 0.62, -0.34, 'o'],
      [FLIP + 0.88, 0.12],
      [FLIP + 1.1, 0],
    ]);
    P.whip1 = keys(u, [
      [0.12, 0],
      [0.28, 1.4],
      [0.42, 1.2],
      [PAT - 0.03, 0.5],
      [PAT + 0.05, -0.35],
      [PAT + 0.13, 0.4],
      [PAT + 0.24, -0.5],
      [PAT + 0.36, -0.2],
      [PAT + 0.5, -0.5],
      [FLIP, -0.5],
      [FLIP + 0.14, 1.1],
      [FLIP + 0.3, 1.1],
      [FLIP + 0.46, -1.1],
      [FLIP + 0.68, 0.45],
      [FLIP + 0.9, 0],
    ]);
    P.f1 =
      0.52 *
      keys(u, [
        [0.2, 0],
        [PAT, 1],
        [FLIP, 1],
        [FLIP + 0.4, 0],
      ]);
    const l0 = snap(u - 0.92, 0.3, 0.14) * (1 - ease((u - LETGO) / 0.42)),
      heave = TUGS.reduce((n, [at, k]) => n + k * beat(u, at, at + 0.2, at + 0.42, at + 0.5), 0),
      drop = TUGS.reduce((n, [at, k]) => n + k * beat(u, at + 0.42, at + 0.55, at + 0.57, at + 0.82), 0),
      crouch = TUGS.reduce((n, [at]) => n + beat(u, at - 0.16, at - 0.03, at, at + 0.14), 0),
      pat = beat(u, PAT, PAT + 0.05, PAT + 0.08, PAT + 0.26),
      l = l0 * (1 - 0.55 * heave + 0.14 * drop + 0.06 * crouch),
      home = ease((u - FLIP - 0.2) / 0.6),
      stoop = ease((u - 4.4) / 0.3) * (1 - ease((u - 5.15) / 0.45));
    P.y -= 0.5 * stoop;
    P.rz += 0.14 * stoop;
    P.rx += 0.14 * stoop;
    // He never stands up between the throw and the pull; bent as he is, the light end can drag a bit of chain back over the wheel.
    {
      const bent = ease((u - 0.05) / 0.15) * (1 - min(1, l0)) * (u < LETGO ? 1 : 0);
      P.rz = max(P.rz, 0.27 * bent);
      P.rx = max(P.rx, 0.2 * bent);
      P.x = min(P.x, -0.4 * bent);
      P.d = -D + 0.75 * ease((u - 0.2) / 0.18) * (1 - ease((u - LETGO + 0.1) / 0.3)) * (1 - 0.6 * heave);
    }
    P.rz += 0.5 * l - 0.08 * home + 0.05 * pat;
    P.x += -0.95 * l + 0.1 * home;
    P.z += 0.3 * l;
    P.rx += 0.24 * l + 0.05 * pat;
    P.y += -0.12 * l - 0.12 * pat - 0.14 * drop + 0.1 * heave;
    P.ry = mix(mix(P.ry, 0.4, min(1, l0)), 0.5, stoop) * (1 - home) - 0.25 * pat;
    P.rz += 0.1 * pat;
    P.shake = 1.4 * heave * calm;
    // The stilt that lost the floor paddles for it, comes close with every tug and is snatched away again.
    const kick = l0 > 0.02 ? sin(u * 8.5) * l0 * (1 - min(1, heave)) * calm : 0,
      air = max(0, l0) * (1 - 0.72 * heave + 0.16 * drop);
    put(
      1,
      sides[1] * (WIDE + 0.95 * air),
      1.35 * air + 0.13 * kick * air,
      -0.3 - 0.75 * air + 0.22 * kick,
      0.45 * air + 0.16 * kick,
      0.28 * air,
    );
    cue('plant1', u > LETGO + 0.42);
    TUGS.forEach(([at, k], i) => {
      P.g0 += 0.32 * k * hop(clamp01((u - at - 0.44) / 0.24));
      cue('strain' + i, u > at + 0.04);
      cue('tug' + i, u > at + 0.46);
    });
    cue('pat', u > PAT);
    // Straight again. A shake of the head throws the chain off, and he picks up what he has.
    const no = beat(u, FLIP - 0.24, FLIP - 0.14, FLIP + 0.1, FLIP + 0.24) * sin((u - FLIP) * 26);
    P.rz += 0.09 * no;
    P.ry += 0.12 * no;
    if (u > 5.25) P.d = mix(-D, -1.15, ease((u - 5.25) / 0.65));
    P.a0 = 0.14 * beat(u, 5.15, 5.35, 5.6, 5.9);
    if (u > 5.45) {
      step(0, [sides[0] * WIDE, 0.55], [0, 0], (u - 5.5) / 0.28);
      step(1, [sides[1] * WIDE, -0.3], [0, 0], (u - 5.86) / 0.28);
      P.w0 = mix(0.42, 0.12, ease((u - 5.5) / 0.28));
      cue('stamp0', u > 5.78);
      cue('stamp3', u > 6.14);
    }
    const huff = beat(u, 6.2, 6.34, 6.6, 6.8);
    P.rz += 0.1 * huff;
    P.y += 0.1 * huff;
    F.glow = hit < 0 ? 0.8 : 0;
    F.brow = u < PAT ? -1 : 1;
    F.mood =
      hit < 0
        ? 'bellow'
        : u < PAT - 0.1
          ? 'haha'
          : u < PAT + 0.24
            ? 'blink'
            : u < 1.6
              ? 'shock'
              : heave > 0.15
                ? 'grit'
                : u < LETGO - 0.35
                  ? 'shock'
                  : u < LETGO + 0.4
                    ? 'dazed'
                    : u < FLIP + 0.3
                      ? 'grit'
                      : u < 6.8
                        ? 'angry'
                        : 'idle';
    if (u > LETGO + 0.3 || heave > 0.15) F.brow = -1;
    if (u < 0) F.mood = 'rage';
    look(
      u < PAT - 0.1 ? -0.6 : u < 0.92 ? 0.7 : u > LETGO - 0.35 && u < LETGO + 0.3 ? 0 : -0.8,
      u < PAT - 0.1 ? -0.7 : u < 0.92 ? 1 : -0.8,
    );
  }

  // ---- Round you go! A whole turn and another on one stilt, the trays fly out flat. He stops. They do not.
  function swing(u, t, F, calm) {
    if (none) {
      // Nothing pulls: far too fast, and he stands at once. He braces himself for the pull. It does not come.
      const x = clamp01((u - 0.55) / 0.85),
        s = u - 1.4,
        w = beat(u, 0.05, 0.36, 0.46, 0.6),
        out = ease((u - 0.55) / 0.25) * (1 - ease(s / 0.3)),
        leg = ease((u - 0.46) / 0.2) * (1 - ease((u - 1.26) / 0.14)),
        set_ = beat(s, 0.02, 0.14, 1.0, 1.25),
        a = beat(s, 1.15, 1.3, 1.6, 1.75),
        b = beat(s, 1.68, 1.84, 2.15, 2.3),
        e = ease((s - 2.3) / 0.5),
        P1 = P;
      crest(t, F);
      for (const n of ['y', 'rx', 'rz', 'ry', 'd', 'a0', 'a1']) P1[n] *= e;
      P.sad = e;
      P.turn = (8 * PI * (x < 0.2 ? (x * x) / 0.4 : x - 0.1)) / 0.9;
      P.ry += -0.5 * w + 0.4 * (b - a) + 0.1 * sin(s * 30) * exp(-max(0, s) * 9) * (s > 0 ? 1 : 0);
      P.y += -0.22 * w + 0.12 * out - 0.34 * set_;
      P.S.tight = 1;
      P.rz += -0.12 * leg + 0.05 * (a - b);
      P.rx += 0.12 * set_;
      P.shake = 0.5 * set_ * calm;
      P.a0 += 1.15 * out;
      P.a1 += 1.15 * out;
      P.whip0 = P.whip1 = -0.5 * out + (s > 0 ? 0.9 * sin(s * 13) * exp(-s * 3.2) : 0);
      put(0, 0.85 * leg - 0.35 * set_, 0.3 * sin(PI * leg), 0);
      put(
        1,
        1.25 * leg + 0.35 * set_,
        0.95 * leg + 0.2 * sin(PI * clamp01(s / 0.16)),
        -0.2 * leg,
        0.5 * leg,
        0.25 * leg,
      );
      if (e < 1) {
        F.mood =
          u < 0.34 ? 'smug' : u < 0.55 ? 'grit' : s < 0 ? 'manic' : s < 1.05 ? 'chatter' : s < 2.3 ? 'shock' : 'sleepy';
        F.brow = s < 0 ? -0.6 : 0.8;
        look(b - a, s > 1.1 ? -0.5 : 0);
      }
      cue('whoosh' + floor(u * 9), s < 0 && u > 0.55);
      cue('stop', s > 0);
      return;
    }
    const A = 0.62,
      B = 2.0,
      E = 4 * PI,
      w = beat(u, 0.05, 0.4, 0.5, 0.66),
      x = clamp01((u - A) / (B - A)),
      s = u - B,
      spin = x < 1 ? (E * (x < 0.3 ? (x * x) / 0.6 : x - 0.15)) / 0.85 : E,
      out = ease((u - A) / 0.5) * (1 - ease((s - 0.05) / 0.9));
    P.turn =
      spin +
      (s > 0
        ? keys(s, [
            [0, 0],
            [0.44, 0],
            [0.7, 1.15],
            [0.76, 1.15],
            [1.08, -0.62],
            [1.2, -0.62],
            [1.44, 0.22],
            [1.52, 0.22],
            [1.7, 0],
          ])
        : 0); // the trays take him along, and back, and along
    P.ry = -0.5 * w + (s > 0 ? 0.35 * sin(s * 5) * exp(-s * 1.4) : 0);
    P.y = -0.22 * w + 0.16 * out;
    P.a0 = P.a1 = 0.46 * out + 0.12 * w;
    P.d = 0.25 * sin(u * 9) * (1 - out) * (s > 0 ? 0 : 1);
    const lag = s > 0 ? sin(s * 6.2) * exp(-s * 0.95) : 0;
    P.f0 = 0.45 * w - 0.25 * out * (s < 0 ? 1 : 0) + 0.95 * lag;
    P.f1 = -0.45 * w + 0.25 * out * (s < 0 ? 1 : 0) - 0.95 * lag;
    // On one stilt, the other leg out to the side like a star of the ice.
    const leg = ease((u - A + 0.12) / 0.3) * (1 - ease((u - B + 0.12) / 0.2));
    P.x = -0.0;
    put(0, 0.85 * leg, 0.3 * sin(PI * leg), 0);
    P.p0 = 0.32 * leg;
    P.S.tight = 1;
    put(1, 1.25 * leg, 0.95 * leg, -0.2 * leg, 0.5 * leg, 0.25 * leg);
    P.rz = -0.12 * leg - 0.02 * sin(spin) * leg;
    if (s > 0)
      [
        [0.44, 0.7, 0.62],
        [0.76, 1.08, 0.5],
        [1.2, 1.44, 0.34],
        [1.52, 1.7, 0.2],
      ].forEach(([a, b, h], n) => {
        const k = clamp01((s - a) / (b - a));
        jump(h * hop(k));
        cue('hop' + n, k >= 1);
      }); // he is torn off his feet every time
    const pose_ = beat(s, 0.02, 0.1, 0.28, 0.36),
      again = beat(s, 1.78, 1.94, 2.3, 2.5);
    P.rx = -0.16 * pose_ - 0.1 * again;
    P.y += 0.2 * pose_ + 0.14 * again;
    P.rz += 0.14 * lag * ease((s - 0.3) / 0.12);
    // The pull travels: chains, shoulders, hips, and the boots let go last, heels first.
    {
      const pull = beat(s, 0.29, 0.44, 0.45, 0.66),
        heel = beat(s, 0.34, 0.44, 0.46, 0.6);
      P.ry += 0.5 * pull;
      P.x += 0.22 * pull;
      P.p0 += 0.24 * heel;
      P.p1 += 0.3 * heel;
    }
    if (lone) {
      // One tray (told for the right one): he leans away from it while it flies, and it alone drags him on, lopsided, on one boot.
      const drag = s > 0 ? max(0, sin(s * 6.2 - 1.2)) * exp(-max(0, s - 0.4) * 0.9) * ease((s - 0.3) / 0.15) : 0,
        on = s > 0 ? ease((s - 0.36) / 0.12) * (1 - ease((s - 1.5) / 0.22)) : 0;
      P.rz += -0.2 * leg + 0.3 * on * (0.55 + 0.45 * drag);
      P.x += 0.25 * leg - 0.35 * on;
      P.a0 += 0.3 * out + 0.3 * drag;
      P.a1 *= 0.7;
      P.f1 *= 0.25;
      P.whip1 = -0.35 * out + 0.6 * lag;
      P.x1 += 0.7 * on;
      P.y1 += 0.65 * on;
      P.r1 += 0.25 * on;
      P.p1 += 0.3 * on;
      P.d = -1.15 + 0.4 * P.d;
      P.rz -= 0.08 * (1 - leg) * (1 - on);
      P.x += 0.1 * (1 - leg);
      cue('plant1', s > 1.72);
    }
    F.mood =
      u < 0.34
        ? 'smug'
        : u < A
          ? 'grit'
          : s < 0
            ? 'manic'
            : s < 0.33
              ? 'smug'
              : s < 1.65
                ? 'shock'
                : s < 1.95
                  ? 'dazed'
                  : 'smug';
    look(s > 0.33 && s < 1.6 ? lag * 1.5 : 0, 0);
    F.brow = s > 0.33 && s < 1.7 ? 1 : -0.6;
    P.dizzy = beat(s, 1.3, 1.5, 1.8, 2.2);
    cue('whoosh' + floor(u * 9), s < 0 && u > A);
    cue('stop', s > 0);
  }

  // ---- alone: level at last, until a nut falls; and a little dance nobody must see
  function fidget(u, t, F, calm) {
    if (none) return crest(t, F);
    if (lone && u < 5.05) return balance(t, 1 - ease((u - 4.6) / 0.4), F); // no nut without both trays, only the jig
    P.y = 0.02 * sin(2.3 * t);
    if (u < 5.05) {
      const N = 2.55,
        CR = 3.2,
        still = ease((u - 0.9) / 1.1),
        arg = 0.6 * cos(u * 4.2) * (1 - still) * ease(u / 0.3);
      let d = arg;
      const sink = keys(u, [
          [N + 0.1, 0],
          [N + 0.36, 0.1],
          [CR, D, 'i'],
          [4.08, D],
          [4.36, -0.75],
          [4.62, 0.4],
          [4.86, -0.12],
          [5.05, 0],
        ]),
        over = keys(u, [
          [N + 0.36, 0],
          [CR + 0.04, 1, 'i'],
          [4.04, 1],
          [4.34, -0.35],
          [4.7, 0],
        ]);
      d -= sink;
      P.d = d;
      const tip = beat(u, 1.5, 1.9, N, N + 0.12);
      P.y += 0.2 * tip;
      for (const i of [0, 1]) P['p' + i] = 0.3 * tip + 0.035 * sin(u * 52 + i * 2) * tip * calm;
      const slip = beat(u, 1.92, 2.04, 2.07, 2.17),
        other = beat(u, 2.15, 2.24, 2.26, 2.35),
        proud = beat(u, 2.33, 2.44, N, N + 0.1);
      P.d += 0.3 * slip - 0.16 * other;
      P.y += 0.12 * proud;
      P.rz = 0.12 * arg + 0.34 * over - 0.075 * slip + 0.055 * other;
      P.x = -0.4 * over + 0.12 * -arg + 0.16 * slip - 0.12 * other;
      P.rx = 0.06 * over - 0.05 * proud;
      if (over > 0) put(1, 0.7 * over, 1.05 * over, 0, 0.2 * over, 0.3 * over);
      else if (over < 0) put(0, 0.35 * over, -0.5 * over, 0); // hangs over his own tray, one stilt in the air
      // The nut: tick, on the crystal; later it slides off.
      const h = u - N;
      P.S.nut = u > N - 0.42 && u < 5;
      if (P.S.nut) {
        if (h < 0) {
          P.S.ny = 9 * (1 - ((h + 0.42) / 0.42) ** 2);
          P.S.on = 0;
        } else {
          P.S.on = 1;
          P.S.ny = 0.5 * hop(clamp01(h / 0.2)) + 0.14 * hop(clamp01((h - 0.2) / 0.12));
          const o = u - 3.95;
          if (o > 0) {
            P.S.on = 2;
            P.S.no = o;
          }
        }
        cue('tick', h > 0);
      }
      cue('crash2', u > CR);
      P.g0 = 0.4 * hop(clamp01((u - CR) / 0.24));
      look(
        u < 0.9
          ? Math.sign(arg)
          : u < N
            ? 0.5 * (1 - still) + 0.9 * slip - 0.9 * other
            : u < CR + 0.1
              ? -1
              : u < 4.0
                ? -0.8
                : 0,
        u < N ? -0.3 : u < N + 0.2 ? 0.6 : -0.6,
      );
      F.brow = u > N && u < 4.2 ? 1 : -0.3;
      F.mood =
        u < 0.9
          ? 'sniff'
          : u < 1.5
            ? 'grit'
            : u < N
              ? 'smug'
              : u < CR + 0.55
                ? 'shock'
                : u < 4.05
                  ? 'dazed'
                  : u < 4.6
                    ? 'shock'
                    : 'sleepy';
      cue('put', u > 4.36);
    } else {
      // Is anybody looking? Left, right. Then his boots cannot be held.
      const s = u - 5.05,
        a = beat(s, 0.02, 0.14, 0.28, 0.38),
        b = beat(s, 0.34, 0.46, 0.6, 0.72),
        J0 = 0.72,
        BEAT = 0.27,
        n = floor((s - J0) / BEAT),
        k = (s - J0) / BEAT - n,
        on = s > J0 && n < 7;
      look(a - b, 0);
      P.ry = 0.3 * (a - b);
      F.mood = s < J0 ? 'sniff' : 'chuckle';
      F.brow = 0.3;
      if (on) {
        const g = n % 2 ? 1 : 0,
          h = hop(k),
          pair = n >> 1,
          cross = pair % 2;
        jump(0.3 * h); // cross, kick, cross, kick
        P.x = 0.42 * mix(n ? sides[g] : 0, sides[1 - g], ease(k / 0.45));
        const f = sin(PI * clamp01(k * 1.06));
        put(
          g,
          cross ? -sides[g] * 1.25 * f : sides[g] * 1.2 * f,
          0.3 * h + 0.55 * f,
          cross ? 0.75 * f : 0.3 * f,
          -0.4 * f,
          sides[g] * (cross ? 0 : 0.3 * f),
        );
        P.rz = sides[g] * 0.17 * f;
        P.d = -sides[g] * cos(PI * k) * ease((s - J0) / 0.22);
        P.a0 = P.a1 = 0.32 * h;
        P.rx = -0.08 * h;
        look(0, 0.3);
        cue('jig' + n);
      } else if (s > J0) {
        // Oh. You.
        const e = s - J0 - 7 * BEAT,
          i0 = ease(e / 0.13),
          w = i0 * (1 - ease((e - 0.62) / 0.3));
        put(1, 1.35 * w, 0.85 * w, 0.2 * w, -0.35 * w, 0.32 * w);
        P.x = e < 0.13 ? mix(0.42, -0.4, i0) : -0.4 * w;
        P.rz = 0.17 * w;
        P.d = e < 0.13 ? mix(-1, 1, i0) : w;
        P.a1 = 0.1 * w;
        F.mood = e < 0.62 ? 'shock' : 'idle';
        F.brow = e < 0.62 ? 1 : -0.5;
        look(e > 0.3 && e < 0.62 ? (floor(e * 12) % 2 ? 0.6 : -0.6) : 0, 0);
        cue('put2', e > 0.9);
      }
      burden();
    }
  }

  // His laugh sits in his shoulders: the trays go up and down with it, each crystal hops when its side is up.
  function laugh(s, t, F, calm) {
    const on = ease(s / 0.15) * (1 - ease((s - 2.15) / 0.25)),
      q = s * 4.2 * PI,
      c = sin(q),
      w = 0.75 + 0.25 * ease(s);
    P.d = 1.05 * c * on * w;
    P.g0 = 0.42 * max(0, sin(q + 0.5)) * on;
    P.g1 = 0.42 * max(0, -sin(q + 0.5)) * on;
    P.rx = -0.2 * on + 0.07 * cos(2 * q) * on;
    P.rz = 0.13 * c * on;
    P.y = on * (-0.12 + 0.24 * abs(c));
    P.a0 = P.a1 = 0.14 * on * abs(c);
    P.x = -0.2 * c * on;
    const i = c > 0 ? 1 : 0;
    if (abs(c) > 0.3) {
      const l = ease((abs(c) - 0.3) / 0.7) * on;
      put(i, sides[i] * 0.25 * l, 0.36 * l, 0.25 * l, -0.4 * l);
    }
    P.f0 = P.f1 = 0.12 * on;
    F.mood = 'haha';
    F.up = 0.4 * on;
    cue('ha' + floor(s * 4.2), on > 0.4);
  }

  function dizzy(u, t, F, calm) {
    // His head goes round over two boots that have crossed by themselves; the trays circle after it.
    const w = ease(u / 0.25) * (1 - ease((u - 1.65) / 0.33)),
      q = u * 6.6,
      k = ease((u - 0.1) / 0.24),
      b = ease((u - 1.55) / 0.24),
      c = k * (1 - b);
    P.x = 0.75 * w * sin(q) * calm;
    P.z = 0.45 * w * cos(q) * calm;
    P.rz = -0.24 * w * sin(q + 0.5) * calm;
    P.rx = 0.16 * w * cos(q + 0.5) * calm - 0.25 * beat(u, 0, 0.06, 0.1, 0.3);
    P.d = 0.9 * w * sin(q - 0.9);
    P.a0 = 0.3 * w * sin(q - 1);
    P.a1 = -0.3 * w * sin(q - 1);
    P.f0 = P.f1 = 0.32 * w * cos(q - 1);
    put(0, 0.95 * c, 0.4 * (sin(PI * clamp01((u - 0.1) / 0.24)) + sin(PI * clamp01((u - 1.55) / 0.24))), 0.75 * c);
    put(1, -0.95 * c, 0, -0.6 * c);
    if (k > 0 && k < 1) P.y1 = 0.12 * sin(PI * k);
    if (b > 0 && b < 1) P.y1 = 0.12 * sin(PI * b);
    P.dizzy = w;
    F.mood = u < 0.45 ? 'stun' : 'dazed';
    look(sin(q) * w, cos(q) * w);
    F.brow = 0.5;
    cue('plant0', k >= 1);
  }

  // ---- broken: hooks, trays and chain on the floor
  const e3 = (x, y, z) => Q().setFromEuler(new T.Euler(x, y, z, 'YXZ')),
    HOOK = [
      { to: V(-1.7, 0, 5.0), lie: e3(PI / 2, 0.6, 0) },
      { to: V(5.2, 0, 3.6), lie: e3(PI / 2, 2.2, 0) },
    ];
  const lost = (a = 9, b = 9) => {
    P.S.off0 = a > 0;
    P.S.off1 = b > 0;
    for (const i of [0, 1]) {
      if (P.S['off' + i]) hold(i, 1, ...SPOT[i]);
    }
    if (hooked(0)) fling('hookR', a, HOOK[0].to, HOOK[0].lie, 17, [0, 0.4, 1], 3);
    if (hooked(1)) fling('hookL', b, HOOK[1].to, HOOK[1].lie, 17, [0, 0.4, 1], 3);
  };
  // The right tray leaves from where it hung when the clip began (pose() notes that in `hung`) and falls; if it lay on the floor already it is only knocked aside.
  const UP0 = () => (hung.p.y < 0.4 ? 9 : 0),
    DOWN0 = () => (UP0() + sqrt(UP0() ** 2 + 124 * max(0, hung.p.y))) / 62;
  function disarmed(u, t, F, calm) {
    const SLAP = 0.44,
      BOOM = 0.62,
      SPIN = 1.95,
      SNAP = 3.3,
      FALL = SNAP + 0.27,
      FRAY = SNAP - 0.32,
      hit = snap(u, 0.05, 0) * (1 - ease((u - 0.1) / 0.4));
    lost(u - 0.02, u - SNAP);
    cue('pin0');
    P.S.drop0 = u - 0.02;
    {
      const f = P.S.drop0 - DOWN0();
      cue('boom0', f > 0);
      P.g0 = 0.55 * hop(clamp01((f - 0.02) / 0.27)) + 0.12 * hop(clamp01((f - 0.29) / 0.13));
    }
    if (!P.S.off1) hold(1, 0, 0, 0);
    P.d = keys(u, [
      [0, 0],
      [0.11, -D, 'o'],
      [SLAP, 0.15, 'i'],
      [BOOM, D + 0.1, 'l'],
      [1.42, D + 0.1],
      [1.52, 0.9],
      [1.6, 0.9],
      [1.7, 0.2],
      [1.78, 0.2],
      [1.9, -0.55],
      [SNAP, -0.55],
    ]);
    P.a0 = keys(u, [
      [0.05, 0],
      [SLAP, 4.66, 'i'],
      [SLAP + 0.16, 3.7, 'o'],
      [SLAP + 0.5, 0.2, 'i'],
      [SLAP + 0.64, -0.36, 'o'],
      [SLAP + 0.82, 0.16],
      [1.42, 0],
    ]);
    P.whip0 = keys(u, [
      [0.1, 0],
      [0.3, 1.1],
      [0.36, 1],
      [SLAP, -1.7, 'i'],
      [SLAP + 0.07, -1.8],
      [SLAP + 0.22, 0.5],
      [SLAP + 0.4, 0],
    ]); // the end lashes his face, then over his head and back the way it came
    P.rx = -0.12 * hit;
    P.rz = -0.18 * hit;
    P.x = 0.25 * hit;
    F.mood = 'stun';
    F.brow = 0.7;
    const slap = beat(u, SLAP, SLAP + 0.05, SLAP + 0.1, SLAP + 0.4);
    cue('slap', u > SLAP);
    cue('boom1', u > BOOM);
    P.rx -= 0.24 * slap;
    P.ry = 0.28 * slap;
    P.rz += -0.12 * slap;
    P.y = -0.3 * beat(u, BOOM, BOOM + 0.05, BOOM + 0.08, BOOM + 0.3);
    P.g1 = 0.6 * hop(clamp01((u - BOOM) / 0.28));
    if (u > 0.8) {
      F.mood = u < 1.4 ? 'shock' : u < SPIN ? 'angry' : u < SPIN + 0.5 ? 'manic' : 'smug';
      const see = beat(u, 0.85, 1.0, 1.3, 1.44);
      look(-1, -0.2 + 0.5 * see);
      P.rz = 0.1 * see;
      P.ry = -0.22 * see;
      F.brow = u < 1.4 ? 1 : -1;
      for (const [i, at] of [1.44, 1.62, 1.8].entries()) {
        cue('tooth' + i, u > at);
        P.rz += -0.09 * beat(u, at, at + 0.06, at + 0.08, at + 0.17);
      }
    }
    if (u > SPIN) {
      // He whirls the loose end like a guard his whistle: look out!
      const s = u - SPIN,
        x = min(s, SNAP - SPIN),
        turns = ((x * x) / (0.9 + x)) * 5.4,
        on = ease((s - 0.1) / 0.25) * (1 - ease((u - SNAP) / 0.2)),
        grow = ease(s / 1.25),
        back = beat(s, 0, 0.12, 0.14, 0.34),
        fray = ease((u - FRAY) / 0.1) * (1 - ease((u - SNAP) / 0.1)),
        home = u - SNAP,
        th = 2 * PI * turns;
      P.S.whirl = u < SNAP + 0.1;
      P.a0 = 2 * PI + th;
      P.whip0 = 0.55 * ease(s / 0.5) * (1 - ease(home / 0.2));
      // A little wind-up the other way, then every turn pulls him further round, and first one boot, then the other has to brace.
      P.rz += (0.06 + 0.13 * grow) * sin(th) * on - 0.05 * back;
      P.x = (-(0.14 + 0.2 * grow) * cos(th) + 0.15) * on + 0.12 * back;
      P.y = (0.09 * sin(th) + 0.1 - 0.22 * grow) * on - 0.12 * back;
      P.rx += -0.08 * on + 0.06 * back;
      P.ry += (0.08 - 0.3 * grow * (0.6 + 0.4 * cos(th))) * on + 0.16 * back;
      {
        const a = clamp01((s - 0.08) / 0.2),
          b = clamp01((s - 0.52) / 0.18),
          c = clamp01((s - 0.86) / 0.18),
          h0 = clamp01((home - 0.02) / 0.18),
          h1 = clamp01((home - 0.2) / 0.18),
          k0 = ease(b) * (1 - ease(h0)),
          k1 = 1 - ease(h1);
        put(0, -0.5 * k0, 0.26 * (sin(PI * b) + sin(PI * h0)), -0.35 * k0, 0, 0, 0.12 + 0.2 * k0);
        put(
          1,
          (0.2 * ease(a) + 0.4 * ease(c)) * k1,
          0.26 * (sin(PI * a) + sin(PI * c) + sin(PI * h1)),
          (0.35 * ease(a) + 0.15 * ease(c)) * k1,
        );
        cue('plant0', b >= 1);
        cue('plant1', c >= 1);
      }
      look(-0.5 * on, 0.4 * sin(th));
      F.brow = -0.8;
      if (u > FRAY) {
        // Something rattles on the other side.
        look(1, -0.5);
        F.mood = u < FRAY + 0.12 ? 'dazed' : 'shock';
        F.brow = 1;
        P.a1 = 0.09 * sin(u * 70) * fray;
        P.f1 = 0.06 * sin(u * 57) * fray;
        P.up1 = 0.1 * abs(sin(u * 48)) * fray;
        P.g1 = 0.2 * abs(sin(u * 41)) * fray;
        P.rz -= 0.07 * fray;
        cue('fray' + floor((u - FRAY) * 11), u < SNAP);
      }
      cue('whirl' + floor(turns * 2), u < SNAP);
      if (u > SNAP) {
        // Too much. The other hook goes, and the chain with it, link by link.
        const f = u - SNAP;
        cue('pin1');
        cue('boom2', u > FALL);
        P.S.whirl = f < 0.02;
        P.d =
          -0.55 -
          keys(f, [
            [0.12, 0],
            [1.25, 18.05, 'i'],
          ]);
        P.a0 = mix(((th % (2 * PI)) + 2 * PI) % (2 * PI), 0.05 * sin(f * 17), ease(f / 0.22)) * (f < 1.1 ? 1 : 0);
        P.S.drop1 = f;
        P.g1 = 0.45 * hop(clamp01((u - FALL) / 0.24));
        cue('rattle' + floor(f * 14), f > 0.2 && f < 1.2);
        cue('last', f > 1.18);
        const j = beat(f, 0, 0.05, 0.08, 0.3),
          see = beat(f, 0.18, 0.34, 1.1, 1.3),
          tr = see * sin(t * 60) * 0.02,
          rev = f - 1.42,
          tough = beat(f, 1.36, 1.5, 2.12, 2.3),
          a = beat(f, 2.2, 2.32, 2.5, 2.62),
          b = beat(f, 2.58, 2.7, 2.9, 3.02),
          sad = ease((f - 3.12) / 0.55);
        P.rz += -0.12 * j + 0.12 * see + tr;
        P.y += -0.16 * j - 0.06 * see;
        P.ry += -0.16 * see + 0.24 * (b - a);
        look(f < 0.2 ? 1 : f < 1.3 ? -0.9 : b - a, f < 1.3 ? -0.6 : 0.4);
        F.mood = f < 1.3 ? 'shock' : f < 1.42 ? 'angry' : f < 2.14 ? 'manic' : f < 3.1 ? 'shock' : 'sleepy';
        F.brow = f > 1.3 && f < 2.14 ? -1 : 1;
        // Then with bare wheels! He holds them out and lets them howl. Nothing on them. They run down, tick back by one tooth, and so does he.
        const turned_ =
            rev < 0
              ? 0
              : rev < 0.25
                ? 44 * rev * rev
                : rev < 0.75
                  ? 2.75 + 22 * (rev - 0.25)
                  : 13.75 + 22 * 0.34 * (1 - exp(-(rev - 0.75) / 0.34)),
          tick_ = 0.25 * beat(f, 2.95, 3.05, 3.1, 3.3);
        P.wr0 = -turned_ + tick_;
        P.wr1 = turned_ - tick_;
        cue('whirr' + floor(f * 12), rev > 0.1 && rev < 0.8);
        const howl = tough * sin(u * 66);
        P.fold0 = 0.26 * tough + 0.17 * sad + 0.05 * a;
        P.fold1 = 0.26 * tough + 0.17 * sad + 0.05 * b;
        P.rx += 0.2 * tough + 0.17 * sad;
        P.y += 0.12 * tough - 0.36 * sad;
        P.z = 0.25 * tough;
        P.rz += 0.014 * howl + 0.07 * (a - b);
        if (f > 1.3 && f < 2.9) {
          const st = beat(f, 1.36, 1.52, 2.6, 2.8);
          put(1, 0.15 * st, 0.3 * (beat(f, 1.36, 1.43, 1.45, 1.52) + beat(f, 2.6, 2.68, 2.72, 2.8)), 0.45 * st);
        }
        if (f > 1.3 && f < 2.2) look(0, -0.1);
        if (f > 3.05) F.up = -1;
        P.sad = ease((f - 3.08) / 0.1);
      }
    }
  }

  // Nothing in his hands any more. So he folds in the hands themselves: two bare wheels before his face, tooth in gap, solid steel over both eyes.
  // Each has one window. The pair turns, slowly, until one of them stops before an eye. Shut! And once more, longer, with the other eye.
  const SIDE1 = [
      [1.6, 0],
      [1.7, -1],
      [1.86, -1],
      [1.96, 1],
      [2.14, 1],
    ],
    SIDE2 = [
      [2.98, 0],
      [3.08, 1],
      [3.26, 1],
      [3.38, -1],
      [3.56, -1],
      [3.7, 0],
    ],
    BOUTS = [0.5, 0.95, 2.34],
    EYE_AT = 176,
    CLOSED = 75,
    RAD = PI / 180;
  const RUN = 0.5; // the chain is still on his wheels: first it runs off
  function surrender(u, t, F, calm) {
    if (runs && u < RUN) {
      lost();
      const f = u / RUN,
        s = ease(f / 0.5);
      P.S.bare = false;
      P.d =
        -18.6 *
        keys(f, [
          [0, 0],
          [1, 1, 'i'],
        ]);
      P.y = -0.2 * s;
      P.rx = 0.1 * s;
      P.rz = 0.09 * beat(f, 0, 0.4, 0.6, 1) + 0.012 * sin(u * 70) * f;
      P.ry = -0.16 * s;
      P.a0 = 0.05 * sin(u * 17);
      look(f < 0.35 ? 1 : -0.9, -0.5);
      F.mood = 'shock';
      F.brow = 1;
      P.eye = mix(1, 0.8, s);
      cue('rattle' + floor(u * 14), u > 0.08);
      return;
    }
    if (runs) {
      u -= RUN;
      cue('last');
    }
    const down = ease(u / 0.32),
      up = ease((u - 3.72) / 0.75),
      w = down * (1 - up);
    lost();
    P.S.bare = true;
    P.d = -18.6;
    const one = keys(u, [
        [1.32, 0],
        [1.68, 1],
        [2.14, 1],
        [2.2, 0, 'i'],
      ]),
      two = keys(u, [
        [2.78, 0],
        [3.0, 1],
        [3.72, 1],
        [4.1, 0],
      ]),
      g = CLOSED * (one - two);
    const bout = (s) =>
        BOUTS.reduce((n, at, i) => n + (i ? 1 : 0.8) * beat(s, at, at + 0.04, at + 0.18, at + 0.24), 0) * calm,
      sunk = BOUTS.reduce((n, at) => n + ease((u - at) / 0.3) / 3, 0),
      sh = bout(u) * sin(u * 62),
      late = bout(u - 0.04) * sin((u - 0.04) * 62),
      gasp_ = beat(u, 2.18, 2.24, 2.3, 2.45);
    P.fold0 = down * (1 - up * 0.86);
    P.fold1 = ease((u - 0.05) / 0.3) * (1 - ease((u - 3.8) / 0.75) * 0.86);
    const gap = beat(u, 2.9, 3.05, 3.6, 3.8);
    P.fold0 -= 0.05 * gap + 0.22 * beat(u, 1.42, 1.62, 2.13, 2.2);
    P.fold1 -= 0.33 * gap;
    for (const i of [0, 1]) {
      P['in' + i] = ease((P['fold' + i] - 0.55) / 0.45);
      P['fold' + i] += 0.008 * late;
      put(i, 0, 0, 0, 0, 0, 0.12 - 0.22 * w);
    }
    P.y = -(0.2 + 0.17 * sunk) * w - 0.12 * up - 0.05 * gasp_ + 0.012 * sh;
    P.rx = (0.3 + 0.13 * sunk) * w - 0.17 * (one + two) * w + 0.1 * up + 0.01 * sh;
    P.rz = 0.022 * sh - 0.07 * one + 0.09 * two * (1 - up);
    P.x = 0.03 * sh;
    const rattle = 0.07 * late;
    P.wr1 = (120 - (EYE_AT - CLOSED + g)) * RAD * w + rattle;
    P.wr0 = (EYE_AT + CLOSED + g - 60 - 360) * RAD * w - rattle;
    P.eye = mix(1, 0.5, w);
    P.tiny = w;
    F.mood = u < 3.72 ? 'shock' : u > 4.35 ? 'sleepy' : 'shock';
    F.brow = 1;
    P.sad = u > 4.35 ? 1 : 0;
    look(u < 2.2 ? 0.3 * one * keys(u, SIDE1) : u < 3.72 ? 0.6 * two * keys(u, SIDE2) : 0.35 * sin((u - 3.72) * 3), 0);
    P.y += 0.02 * sin(u * 5) * up;
    // The whole head goes up behind the wheels, turns after the eye, freezes, ducks.
    const spy = one + two * (1 - up),
      side_ = one * keys(u - 0.05, SIDE1) + two * (1 - up) * keys(u - 0.05, SIDE2);
    P.y += 0.42 * spy - 0.14 * gasp_;
    P.rx -= 0.05 * spy;
    P.ry = (side_ > 0 ? 0.27 : 0.09) * side_;
    P.rz += 0.05 * side_;
    P.low = ease((P.fold0 + P.fold1 - 1.5) / 0.4) * (1 - ease(spy / 0.45));
    if (runs) {
      const k = 1 - ease(u / 0.3);
      P.rx += 0.1 * k;
      P.y -= 0.2 * k;
      P.ry -= 0.16 * k;
      for (const i of [0, 1]) P['wr' + i] += near(turnOf(sides[i], -18.6)) * k;
    }
    cue('fold', u > 0.3);
    cue('tik2', u > 2.18);
  }

  // ---- Helps: that one there. No: that one. A little one takes a fruit out of the heavy tray, he leans over and holds the light one down to it,
  // and both hang level: his two sides agree for once. Then the little one hangs on the rim and takes it out again, because he looks so nice when he does that.
  const HEAVY = 1.3,
    DIP = -1.6,
    TAKE = 0.98,
    GIVE = 2.0,
    LEVEL = 2.75,
    BACK = 4.05,
    PUT = 5.35;
  function helps(u, t, F, calm) {
    const d = keys(u, [
      [TAKE, HEAVY],
      [TAKE + 0.2, HEAVY - 0.18],
      [1.3, HEAVY - 0.18],
      [1.72, DIP],
      [GIVE + 0.24, DIP],
      [GIVE + 0.46, 0.38],
      [GIVE + 0.62, -0.12],
      [LEVEL, 0],
      [BACK - 0.06, 0],
      [BACK + 0.1, DIP + 0.1, 'i'],
      [BACK + 0.3, DIP + 0.1],
      [BACK + 0.6, HEAVY + 0.15],
      [BACK + 0.76, HEAVY - 0.18],
      [PUT + 0.1, HEAVY - 0.18],
      [PUT + 0.24, HEAVY + 0.12],
      [PUT + 0.45, HEAVY],
    ]);
    P.d = d;
    P.S.helps = u;
    P.S.bareGems = true;
    const no = beat(u, 0.24, 0.28, 0.4, 0.46) * sin((u - 0.24) * 30),
      bend = beat(u, 0.02, 0.2, 0.62, 0.95),
      nod = beat(u, 0.64, 0.72, 0.75, 0.86),
      dip = beat(u, 1.3, 1.7, GIVE + 0.2, GIVE + 0.45),
      glad = beat(u, LEVEL - 0.15, LEVEL, BACK - 0.12, BACK),
      pull = beat(u, BACK, BACK + 0.1, BACK + 0.28, BACK + 0.55),
      oh = beat(u, BACK, BACK + 0.12, PUT, PUT + 0.2);
    P.rz = -0.09 * d * (1 - pull) + 0.03 * dip;
    P.x = 0.2 * d - 0.15 * dip;
    P.rx = 0.08 + 0.15 * bend + 0.24 * nod + 0.12 * dip - 0.12 * glad + 0.08 * oh;
    P.ry = 0.12 * d + 0.16 * bend + 0.17 * no;
    P.rz -= 0.09 * bend;
    P.x += 0.2 * bend;
    P.y = -0.12 * bend - 0.1 * nod + 0.24 * glad - 0.16 * dip - 0.12 * pull;
    for (const i of [0, 1]) P['p' + i] = 0.34 * glad;
    P.a1 = 0.16 * dip;
    F.mood =
      u < 1.2
        ? 'chuckle'
        : u < GIVE + 0.25
          ? 'idle'
          : u < LEVEL - 0.15
            ? 'shock'
            : u < BACK + 0.04
              ? 'chuckle'
              : u < PUT + 0.15
                ? 'shock'
                : 'chuckle';
    F.brow = 0.7;
    look(
      u < 0.44
        ? 1
        : u < 0.9
          ? 0.35
          : u < 1.25
            ? 0.8
            : u < GIVE + 0.3
              ? -0.8
              : u < BACK
                ? 0
                : u < BACK + 0.5
                  ? -0.9
                  : u < PUT
                    ? mix(-0.7, 0.9, ease((u - BACK - 0.55) / 0.6))
                    : 0.8,
      u > LEVEL && u < BACK ? 0.2 : -0.6,
    );
    cue('plop', u > GIVE + 0.1);
    cue('plop2', u > PUT + 0.12);
  }
  const KID = { L: [2.5, 2.95], R: [-2.75, 2.95] };
  function harvest(u) {
    const go = ease((u - 1.22) / 0.6),
      k = J.kid,
      back = ease((u - BACK - 0.42) / 0.8),
      x = mix(mix(KID.L[0], KID.R[0], go), KID.L[0], back),
      run_ = (u > 1.24 && u < 1.8) || (u > BACK + 0.44 && u < BACK + 1.2),
      cheer = beat(u, LEVEL, LEVEL + 0.1, BACK - 0.45, BACK - 0.3),
      reach = (at) => beat(u, at - 0.16, at, at + 0.12, at + 0.28),
      r0 = reach(TAKE) + reach(PUT),
      r1 = reach(GIVE) + reach(BACK + 0.12),
      far = go * (1 - back),
      ask = [beat(u, 0.04, 0.14, 0.18, 0.3), beat(u, 0.42, 0.52, 0.56, 0.68)],
      asks = ask[0] + ask[1];
    k.visible = true; // this one? (no) that one?
    // It hops up to the tray, leaning over the rim, whenever it takes or puts something.
    k.position.set(
      x + 0.28 * r0 - 0.22 * r1,
      (run_ ? 0.3 * abs(sin(u * 4.4 * PI)) : 0) + 0.24 * abs(sin(u * 12)) * cheer + 0.42 * r0 + 0.3 * r1 + 0.05,
      KID.L[1] + 0.9 * sin(PI * far) - 0.35 * (r0 + r1),
    );
    const face = mix(mix(1.05, -1.05, ease((u - 1.18) / 0.12)), 1.05, ease((u - BACK - 0.36) / 0.12));
    k.position.x += 0.2 * asks;
    k.position.y += 0.6 * asks;
    k.position.z += 0.3 * ask[1] - 0.45 * ask[0];
    k.rotation.set(
      0.12 * (r0 + r1) + 0.3 * asks,
      mix(face, 0.1, cheer) + 0.5 * ask[0] - 0.2 * ask[1],
      run_ ? 0.14 * sin(u * 4.4 * PI) : 0,
    );
    const tray = (i, slot, out) =>
        out
          .set([-0.3, 0.32, 0.02, 0.05][slot], 0.57, [0.12, 0.1, -0.32, 0.36][slot])
          .applyMatrix4(J['tray' + LR[i]].matrix),
      head = (out) => out.set(0, 1.27, 0).applyQuaternion(k.quaternion).add(k.position),
      F = me.fruit,
      O = new T.Object3D(),
      a = V(),
      b = V();
    for (let n = 0; n < 4; n++) {
      const p = O.position;
      if (n === 0) tray(0, 2, p);
      else if (n < 3) tray(1, n - 1, p);
      else {
        const seg = (at, f, g) => {
            const w = ease((u - at) / 0.22);
            f(a);
            g(b);
            p.lerpVectors(a, b, w);
            p.y += 0.34 * hop(w);
            O.rotation.set(0.2, 1, 0.1);
          },
          L = (o) => tray(1, 3, o),
          Rr = (o) => tray(0, 3, o);
        if (u < GIVE) seg(TAKE, L, head);
        else if (u < BACK) seg(GIVE, head, Rr);
        else if (u < PUT) seg(BACK + 0.12, Rr, head);
        else seg(PUT, head, L);
      }
      if (n < 3) O.rotation.set(0.25 * n, n * 2, 0.2 - 0.2 * n);
      if (n === 1 || n === 3) {
        const a = ask[n >> 1];
        p.y += 0.26 * a;
        O.rotation.y += 0.6 * a;
      }
      O.updateMatrix();
      F.setMatrixAt(n, O.matrix);
    }
    F.instanceMatrix.needsUpdate = true;
  }

  // Too heavy on both sides: the chain saws back and forth, faster and faster, until nothing holds.
  function die(u, t, F, calm) {
    // Shorter and quicker rocking, he swells up on his rods, the trays are dragged out and up. Two pictures of nothing. Then.
    const B = 1.02,
      s = u - B,
      k = clamp01(u / 0.84),
      still = ease((u - 0.8) / 0.05),
      a = (1 - 0.72 * k) * (1 - still),
      q = 13 * u + 21 * u * u,
      hurt = snap(u, 0.05, 0) * (1 - k),
      big = k * k;
    P.d = 1.25 * sin(q) * ease(u / 0.2) * a;
    P.rz = 0.22 * sin(q - 0.4) * ease(u / 0.25) * a * calm - 0.18 * hurt;
    P.x = -0.3 * sin(q - 0.4) * ease(u / 0.25) * a;
    P.rx = -0.18 * hurt - 0.1 * big;
    P.shake = (0.3 + 2.2 * big) * calm * (1 - still);
    P.crack = ease(k * 1.3 - 0.2);
    P.y = 0.42 * big;
    F.glow = k;
    F.mood = k < 0.3 ? 'stun' : k < 0.95 ? 'grit' : 'shock';
    F.brow = 1;
    look(still > 0 ? 0 : sin(q), 0);
    P.a0 = P.a1 = 0.62 * big;
    P.f0 = P.f1 = 0.15 * big;
    P.g0 = P.g1 = 0.2 * big * abs(sin(u * 47)) * (1 - still);
    cue('saw' + floor(q / PI), k > 0.15 && k < 1);
    for (const i of [0, 1]) {
      const o = max(0, sin(q + i * PI)) * a * ease(u / 0.2) * calm;
      put(i, 0, 0.26 * o, 0, 0.2 * o);
    }
    if (s <= 0) return;
    cue('burst');
    P.crack = P.shake = 0;
    F.glow = 0;
    F.mood = 'ko';
    P.S.scatter = s;
    const v = (x, z) => V(x, 0, z);
    P.S.block = s;
    cue('corner', s > BLOCK.hit);
    cue('slam', s > BLOCK.slam);
    cue('rest', s > BLOCK.slam + 0.3);
    fling('hips', s, v(-2.9, -2.6), e3(0, 0.9, 0), 20, [1, 0, 0.2], 2);
    fling('armL', s, v(4.0, 0.2), e3(PI / 2, 0.5, 0), 21, [1, 0, 0], 2);
    fling('armR', s, v(-3.6, 0.2), e3(PI / 2, 2.6, 0), 19, [1, 0, 0], 2);
    fling('wheelL', s, v(3.0, 4.6), e3(PI / 2, 0, 0), 24, [1, 0, 0.3], 2);
    fling('wheelR', s, v(-3.5, 3.2), e3(PI / 2, 0.4, 0), 22, [1, 0, -0.3], 2);
    fling('trayL', s, v(4.7, 2.5), e3(0, 0.5, 0), 15, [0, 0, 1], 1);
    fling('trayR', s, v(-5.0, 2.0), e3(PI, 0.8, 0), 17, [0, 0, -1], 1);
    fling('gemL', s, v(1.3, 4.9), e3(PI / 2, 0.8, 0), 25, [1, 0, 0.5], 2);
    fling('gemR', s, v(-1.7, 4.6), e3(PI / 2, -0.7, 0), 23, [1, 0, -0.5], 2);
    fling('hookL', s, v(5.3, -0.6), e3(PI / 2, 1, 0), 22, [0, 0, 1], 3);
    fling('hookR', s, v(-2.4, 5.7), e3(PI / 2, 0.3, 0), 20, [0, 0, 1], 3);
    fling('legL', s, v(3.3, -2.4), e3(PI / 2, 1.2, 0), 18, [1, 0, 0], 2);
    fling('legR', s, v(-1.2, 2.9), e3(PI / 2, 1.45, 0), 15, [1, 0, 0], 1);
    fling('rodL', s, v(3.0, 1.7), e3(PI / 2, 0.7, 0), 21, [1, 0, 0], 3);
    fling('rodR', s, v(-4.9, -0.8), e3(PI / 2, 0.2, 0), 23, [1, 0, 0], 3);
    fling('bootL', s, v(1.7, 2.7), e3(0, 0.6, 0), 14, [1, 0, 0], 1);
    fling('bootR', s, v(-0.6, -4.0), e3(0, 0.4, PI / 2), 19, [1, 0, 0], 2);
    for (let i = 1; i < 4; i++) cue('rain' + i, s > 0.35 + 0.2 * i);
  }

  // The red block has weight: over once in the air, down on its corner, a moment there, one bounce while it goes on turning, flat with a slam, rocks back once.
  const BLOCK = {
    up: 17,
    hit: 0.62,
    hold: 0.1,
    leap: 0.3,
    high: 0.85,
    lie: e3(-0.03, 0.24, 0),
    from: [-1.1, -0.9],
    to: [0.5, -1.2],
  };
  BLOCK.go = BLOCK.hit + BLOCK.hold;
  BLOCK.slam = BLOCK.go + BLOCK.leap;
  const roll = Q(),
    low_ = V(),
    base = V(),
    AXIS = V(0, 0, 1);
  const lowest = (pts, q, out) => {
    let y = 1e9,
      at = null;
    for (const p of pts) {
      const h = low_.copy(p).applyQuaternion(q).y;
      if (h < y) {
        y = h;
        at = p;
      }
    }
    return out.copy(at);
  };
  function block(s) {
    const j = J.body,
      pts = PTS.body,
      B = BLOCK,
      turn = keys(s, [
        [0, 2 * PI],
        [B.hit, 0.8, 'l'],
        [B.go, 0.68, 'l'],
        [B.slam, 0.1, 'l'],
        [B.slam + 0.035, 0, 'i'],
        [B.slam + 0.13, -0.125, 'o'],
        [B.slam + 0.24, 0, 'i'],
        [B.slam + 0.3, 0.03, 'o'],
        [B.slam + 0.36, 0, 'i'],
      ]);
    pa.copy(j.position);
    qa.copy(j.quaternion);
    const set = (a) => q.copy(roll.setFromAxisAngle(AXIS, a)).multiply(B.lie),
      was = ease(s / 0.12);
    if (s < B.hit) {
      // free flight from where he stood to the corner
      set(turn);
      if (was < 1) {
        q2.copy(q);
        q.copy(qa).slerp(q2, was);
      }
      const k = s / B.hit,
        h0 = max(0, pa.y + lowOf(pts, qa)),
        g = (2 * (h0 + B.up * B.hit)) / B.hit ** 2;
      j.position.set(
        mix(pa.x, B.from[0], k),
        max(0, h0 + B.up * s - (g * s * s) / 2) - lowOf(pts, q),
        mix(pa.z, B.from[1], k),
      );
      if (was < 1) {
        j.position.y = max(-lowOf(pts, q), mix(pa.y + B.up * s - (g * s * s) / 2, j.position.y, was));
      }
      j.quaternion.copy(q);
      return;
    }
    // On the corner the point that touches stays where it is, he turns over it.
    set(0.8);
    lowest(pts, q, base);
    v.copy(base).applyQuaternion(q);
    const cx = B.from[0] + v.x,
      cz = B.from[1] + v.z,
      over = min(s, B.go);
    set(
      keys(over, [
        [B.hit, 0.8],
        [B.go, 0.68, 'l'],
      ]),
    );
    v.copy(base).applyQuaternion(q);
    const x = cx - v.x,
      z = cz - v.z,
      k = clamp01((s - B.go) / B.leap);
    set(turn);
    j.position.set(mix(x, B.to[0], k), B.high * hop(k) - lowOf(pts, q), mix(z, B.to[1], k));
    j.quaternion.copy(q);
  }

  // ---- numbers into joints
  const e = new T.Euler(),
    q = Q(),
    q2 = Q(),
    hq = Q(),
    bq = Q(),
    inv = Q(),
    v = V(),
    w = V(),
    X = V(),
    OUT = V(),
    FWD = V(),
    dir = V(),
    M = new T.Matrix4(),
    BM = new T.Matrix4(),
    SKY = V(0, 1, 0),
    ONE = V(1, 1, 1),
    ank = [V(), V()],
    hipAt = [V(), V()],
    flatQ = Q(),
    side = [0, 1].map(() => ({ dir: V(), top: V(), out: V(), h: 1, wrap: 1, to: null, eye: V() })),
    pa = V(),
    qa = Q();
  const PIVOT = 1.67; // the bail's pin above the sole of a tray
  function flung({ n, t, to, lie, up, spin, turns }) {
    const j = J[n];
    pa.copy(j.position);
    qa.copy(j.quaternion);
    const pts = PTS[n],
      h0 = max(0, pa.y + lowOf(pts, qa)),
      [h, k] = thrown(t, h0, up);
    q.copy(qa).slerp(lie, ease(k));
    if (turns)
      q.premultiply(
        q2.setFromAxisAngle(w.set(...spin).normalize(), turns * 2 * PI * (1 - min(1, k / 0.96)) * ease(t / 0.05)),
      );
    v.set(mix(pa.x, to.x, k), h - lowOf(pts, q), mix(pa.z, to.z, k));
    const stay = 1 - ease(t / 0.1);
    if (stay > 0) {
      v.lerp(pa, stay);
      v.y = max(v.y, -lowOf(pts, q));
    }
    j.position.copy(v);
    j.quaternion.copy(q);
  }
  function apply() {
    const t = P.t,
      wob = P.shake * P.calm,
      all = J.all;
    for (const n in J) J[n].scale.setScalar(1);
    all.rotation.y = P.turn;
    me.chain.visible = true;
    // Boots first, each on whichever edge of its sole is lowest.
    let ground = min(P.y0, P.y1),
      sum = 0,
      lift = 0;
    for (const i of [0, 1]) {
      const b = J['boot' + LR[i]],
        g = sides[i];
      b.quaternion.setFromEuler(e.set(P['p' + i], g * P['w' + i], P['r' + i], 'YXZ'));
      let low = 9;
      for (const p of UNDER) low = min(low, v.copy(p).applyQuaternion(b.quaternion).y);
      b.position.set(g * HIP[0] + P['x' + i], P['y' + i] - low, P['z' + i]);
      ank[i].set(0, ANKLE, 0).applyQuaternion(b.quaternion).add(b.position);
    }
    // The hips: as high as the stilts allow, on whichever boot carries him.
    const rx = P.rx + G.rx.x + 0.014 * wob * sin(t * 97),
      rz = P.rz + G.rz.x + 0.02 * wob * sin(t * 83),
      ry = P.ry + 0.012 * wob * sin(t * 71);
    hq.setFromEuler(e.set(0.25 * rx, 0.45 * ry, 0.3 * rz, 'YXZ'));
    const hips = J.hips;
    hips.quaternion.copy(hq);
    hips.position.set(P.x, 0, P.z);
    for (const i of [0, 1]) {
      hipAt[i].set(sides[i] * HIP[0], 0, 0).applyQuaternion(hq);
      const r = hypot(P.x + hipAt[i].x - ank[i].x, P.z + hipAt[i].z - ank[i].z),
        y = ank[i].y + sqrt(max(0.04, LEG * LEG - r * r)) - hipAt[i].y,
        k = 0.0001 + (1 - ease((P['y' + i] - ground) / 0.14));
      sum += k;
      lift += k * y;
    }
    let hy = lift / sum + P.y + G.y.x;
    const most = (i) => {
        const r = hypot(P.x + hipAt[i].x - ank[i].x, P.z + hipAt[i].z - ank[i].z);
        return ank[i].y - hipAt[i].y + sqrt(max(0.01, LONG * LONG - r * r));
      },
      least = (i) => {
        const r = hypot(P.x + hipAt[i].x - ank[i].x, P.z + hipAt[i].z - ank[i].z);
        return ank[i].y - hipAt[i].y + sqrt(max(0, SHORT * SHORT - r * r));
      };
    for (const i of [0, 1]) if (P['y' + i] <= ground + 0.02) hy = min(hy, most(i));
    for (const i of [0, 1]) if (P['y' + i] <= ground + 0.02) hy = max(hy, least(i));
    hips.position.y = mix(max(hy, 0.62), max(0.5, 0.5 + (P.S.bump ?? 0) + 0.3 * G.y.x), P.S.sit ?? 0);
    for (const i of [0, 1]) {
      const n = LR[i],
        b = J['boot' + n];
      hipAt[i].add(hips.position);
      v.subVectors(hipAt[i], ank[i]);
      const l = v.length();
      if (l > LONG || l < SHORT) {
        v.multiplyScalar((l - min(LONG, max(SHORT, l))) / l);
        if (l < SHORT) v.y = 0;
        ank[i].add(v);
        b.position.add(v);
        if (b.position.y < 0) {
          ank[i].y -= b.position.y;
          b.position.y = 0;
        }
        v.subVectors(hipAt[i], ank[i]);
      }
      w.set(0, 0, 1)
        .applyQuaternion(hq)
        .applyAxisAngle(SKY, 0.4 * sides[i] * min(0.6, P['w' + i]));
      stand(q, v, w);
      J['leg' + n].position.copy(hipAt[i]);
      J['leg' + n].quaternion.copy(q);
      J['rod' + n].position.copy(ank[i]);
      J['rod' + n].quaternion.copy(q);
    }
    // The red block on its waist.
    const body = J.body;
    bq.setFromEuler(e.set(rx, ry, rz, 'YXZ'));
    body.quaternion.copy(bq);
    body.position
      .set(0, WAIST - HIP[1], 0)
      .applyQuaternion(hq)
      .add(hips.position);
    BM.compose(body.position, bq, ONE);
    inv.copy(bq).invert();
    X.set(1, 0, 0).applyQuaternion(bq);
    X.y = 0;
    X.normalize();
    FWD.crossVectors(X, SKY);
    const yaw = atan2(FWD.x, FWD.z);
    const bare = P.S.bare,
      turning = P.d + G.d.x * (bare || P.S.off1 ? 0 : 1);
    for (const i of [0, 1]) {
      const n = LR[i],
        g = sides[i],
        o = side[i],
        arm = J['arm' + n],
        wh = J['wheel' + n];
      arm.position.set(g * (PIN[0] - 0.28 * P['in' + i]), PIN[1] - WAIST, PIN[2]).applyMatrix4(BM);
      arm.quaternion
        .copy(bq)
        .multiply(q.setFromAxisAngle(w.set(0, 0, 1), g * (0.08 + 0.3 * P.low) * P['in' + i]))
        .multiply(q.setFromAxisAngle(SKY, -g * PI * P['fold' + i]));
      wh.position
        .set(g * (WHEEL[0] - PIN[0]), 0, WHEEL[2] - PIN[2])
        .applyQuaternion(arm.quaternion)
        .add(arm.position);
      wh.quaternion
        .copy(arm.quaternion)
        .multiply(q.setFromAxisAngle(w.set(0, 0, 1), (bare ? 0 : turnOf(g, turning)) + P['wr' + i]));
      // Down the chain: an angle outwards, an angle forwards.
      const a = P['a' + i] + G['a' + i].x,
        f = P['f' + i] + G['f' + i].x,
        off = P.S['off' + i],
        loose = off || !hooked(i),
        whirl = i === 0 && P.S.whirl;
      OUT.copy(X).multiplyScalar(g);
      dir.copy(OUT).multiplyScalar(sin(a)).addScaledVector(SKY, -cos(a));
      w.copy(dir);
      dir.multiplyScalar(cos(f)).addScaledVector(FWD, sin(f)).normalize();
      if (off && P.S.off1 && i === 0 && P.d < -0.6)
        dir
          .set(
            (HEAP[0] - (wh.position.x + g * R)) * ease((-0.6 - P.d) / 2),
            -wh.position.y,
            (HEAP[1] - wh.position.z) * ease((-0.6 - P.d) / 2),
          )
          .normalize(); // runs off to its heap
      v.copy(dir).applyQuaternion(inv);
      let ab = atan2(g * v.x, -v.y);
      ab += 2 * PI * round((a - ab) / (2 * PI));
      let am = ab;
      if (whirl || off) {
        am = ((((ab + PI / 2) % (2 * PI)) + 2 * PI) % (2 * PI)) - PI / 2;
      }
      o.wrap = wrapOf(am, whirl);
      const at = PI / 2 - o.wrap / R;
      o.top.set(g * (WHEEL[0] + R * cos(at)), WHEEL[1] + R * sin(at) - WAIST, WHEEL[2]).applyMatrix4(BM);
      o.h = HANG + (PI / 2) * R + g * turning - o.wrap;
      o.dir.copy(dir);
      o.free = off;
      o.whip = P['whip' + i] + (loose && !off ? max(-0.8, min(0.8, 0.22 * G['a' + i].v)) : 0);
      o.to = null;
      o.out.copy(OUT).addScaledVector(FWD, 0.2).normalize();
      // Tray: hangs in line with its chain, or stands on the floor.
      const tray = J['tray' + n],
        hook = J['hook' + n],
        gem = J['gem' + n];
      v.copy(w).cross(FWD);
      /* w, FWD and this one are square to each other */ if (g * v.dot(OUT) * cos(a) < 0) v.negate();
      X_.copy(OUT)
        .multiplyScalar(g * cos(a))
        .addScaledVector(SKY, g * sin(a));
      q.setFromRotationMatrix(M.makeBasis(X_, v.copy(w).negate(), Z_.crossVectors(X_, v)));
      q.premultiply(q2.setFromAxisAngle(X_, -f)); // lean forward about its own cross axis
      const up = P['up' + i],
        ho = P['hold' + i];
      pa.copy(o.top).addScaledVector(dir, max(0, o.h - up) + DROP);
      flatQ.setFromAxisAngle(SKY, mix(yaw, P['hw' + i], ho));
      if (ho > 0) {
        pa.lerp(v.set(P['hx' + i], 0, P['hz' + i]), ho);
        q.slerp(flatQ, ho);
      }
      if (off && i === 1 && P.S.drop1 !== undefined) {
        const f = P.S.drop1;
        v.copy(o.top).addScaledVector(dir, HANG + (PI / 2) * R - 0.55 - o.wrap + DROP);
        pa.lerpVectors(v, pa, ease(f / 0.25));
        pa.y = max(0, v.y - 34 * f * f);
      }
      if (i === 0 && P.S.drop0 !== undefined) {
        const f = max(0, P.S.drop0),
          [h, k, n1] = thrown(f, hung.p.y, UP0()),
          after_ = f - DOWN0(),
          tilt = after_ > 0 ? 0.2 * sin(after_ * 21) * exp(-after_ * 7) : 0;
        q.copy(hung.q)
          .slerp(flatQ.setFromAxisAngle(SKY, SPOT[0][2] ?? 0), ease(f / max(0.12, DOWN0())))
          .multiply(q2.setFromAxisAngle(w.set(0, 0, 1), tilt));
        void n1;
        pa.set(mix(hung.p.x, SPOT[0][0], k), h, mix(hung.p.z, SPOT[0][1], k));
        pa.y = h - lowOf(PTS['tray' + n], q);
      }
      let low = pa.y + lowOf(PTS['tray' + n], q);
      const down = low < 0.004 ? 1 : 0;
      if (low < 0) {
        q.slerp(flatQ, min(1, -low / 0.22));
        low = pa.y + lowOf(PTS['tray' + n], q);
        if (low < 0) pa.y -= low;
      }
      o.down = down;
      tray.position.copy(pa);
      tray.quaternion.copy(q);
      tray.updateMatrix();
      const gj = max(0, P['g' + i] + (down || i ? 1 : 1) * G['g' + i].x);
      gem.position
        .set(0, 0.3 + min(gj, 0.62), 0)
        .applyQuaternion(q)
        .add(pa);
      gem.quaternion
        .copy(q)
        .multiply(q2.setFromEuler(e.set(0.12 * gj * sin(gj * 9), P['q' + i] + 0.3 * gj, 0.25 * gj * sin(gj * 7 + i))));
      gem.visible = !P.S.bareGems;
      if (!loose) {
        eye.set(0, DROP, 0).applyQuaternion(q).add(pa);
        const slack = max(0, o.h - eye.distanceTo(o.top)),
          lean = min(1.15, max(0, slack - 0.12) * 1.1);
        hook.quaternion.copy(q).multiply(q2.setFromAxisAngle(w.set(0, 0, 1), -g * lean));
        hook.position.set(0, PIVOT, 0).applyQuaternion(q).add(pa);
        o.eye
          .set(0, DROP - PIVOT, 0)
          .applyQuaternion(hook.quaternion)
          .add(hook.position);
        hook.position.copy(o.eye);
        o.to = o.eye;
      } else if (i === 0 && P.S.drop0 !== undefined) {
        hook.quaternion.copy(hung.q);
        hook.position.set(0, DROP, 0).applyQuaternion(hung.q).add(hung.p);
      } else {
        hook.quaternion.copy(q);
        hook.position.set(0, DROP, 0).applyQuaternion(q).add(pa);
      }
    }
    chain({ body: BM, d: turning, side, scatter: P.S.scatter ?? 0 });
    J.key.rotation.z = clickKey(t, { every: 1.4 }) + P.key;
    J.kid.visible = false;
    J.nut.visible = false;
    me.fruit.visible = false;
    if (P.S.nut) {
      // lands on the crystal's shoulder, rides down with it, slides off
      const N = J.nut,
        G0 = J.gemR;
      N.visible = true;
      v.set(-0.3, 0.98, 0.16).applyQuaternion(G0.quaternion).add(G0.position);
      if (P.S.on === 0) {
        N.position.set(v.x, v.y + 0.3 + P.S.ny, v.z);
        N.rotation.set(P.S.ny * 0.7, 0, P.S.ny * 0.4);
      } else if (P.S.on === 1) {
        N.position.set(v.x, v.y + P.S.ny, v.z);
        N.rotation.set(1.2 + P.S.ny * 5, 0.3, 0.7 - P.S.ny * 3);
      } else {
        const o = P.S.no,
          [h, k] = thrown(o, 1.1, 7);
        N.rotation.set(1.2 + (PI / 2 - 1.2) * k + (1 - k) * o * 14, 0.3, 0.7 * (1 - k));
        N.position.set(mix(-4.3, -5.5, k), h - lowOf(PTS.nut, N.quaternion), mix(2.2, 3.3, k));
        if (o < 0.2) N.position.lerp(v, 1 - ease(o / 0.2));
      }
    }
    if (P.S.helps !== undefined) {
      me.fruit.visible = true;
      harvest(P.S.helps);
    }
    me.lights.cracks.visible = P.crack > 0.02;
    if (P.crack > 0.02) {
      const k = P.crack * (0.8 + 0.3 * sin(t * 51));
      me.lights.cracks.material.color.setRGB(2.1 * k, 0.9 * k * k, 0.05 * k);
    }
    if (P.S.block > 0) block(P.S.block);
    for (const f of P.fl) flung(f);
    if (P.S.block > BLOCK.slam)
      for (const f of P.fl) {
        const j = J[f.n],
          far = hypot(j.position.x - 0.5, j.position.z + 1.2),
          h = 0.75 * max(0, 1 - far / 8.5),
          w = (P.S.block - BLOCK.slam - far * 0.008) / (0.16 + 0.16 * h);
        if (w > 0 && w < 1) j.position.y += h * hop(w);
      } // the floor kicks what lies about
    live.dizzy = P.dizzy;
    clock.value = t;
    const F = P.F,
      face = me.face;
    face.express(F.mood);
    face.look?.(max(-1, min(1, F.look)), max(-1, min(1, F.up)));
    face.brow = F.brow;
    face.glow = F.glow;
    face.flash = clamp01(S.flash ?? 0);
    face.reduce = !!S.reduce;
    const fl = me.paint?.shared?.uFlash;
    if (fl) fl.value = clamp01(S.flash ?? 0) * (S.reduce ? 0.02 : 0.1);
  }
  const X_ = V(),
    Z_ = V(),
    eye = V();

  const REST = Object.entries(fresh()),
    near = (a) => a - 2 * PI * round(a / (2 * PI));
  const settled = (o) => o.S.off0 && o.S.off1 && !o.S.scatter && o.fl.every((f) => f.t > 2); // both hooks lie on the floor
  // Hit while he lies, sits or hangs in the opening: `downed`. He gets from there into what follows (gravitydrop/seam.js): first the weight, a moment later boots and hands (names that end in a figure).
  let downed = false;
  const LIMB = /\d$/,
    seam = makeSeam(me, 'body>hips>leg*>rod*>boot* body>arm*>wheel*>hook*>tray*>gem*');
  function pose(s) {
    S = s;
    const { time: t = 0, phase: k = 'idle' } = s,
      gone = [0, 1].map((i) => !hooked(i)),
      id = k + (s.extra?.act ?? '') + (k === 'idle' ? gone.map(Number).join('') : ''),
      old = P,
      p = s.p ?? 0;
    if (
      k === 'idle' ||
      (!(k === 'recover' && wasK === 'strike') &&
        !(k === 'strike' && wasK === 'wind') &&
        (id !== wasK || t < wasT || p < wasP - 0.3))
    ) {
      // a new clip: what has he got?
      none = gone[0] && gone[1];
      lone = none ? 0 : gone[0] ? 1 : gone[1] ? -1 : 0;
      other = lone > 0 && (['wind', 'strike', 'recover'].includes(k) || s.extra?.act === 'swing');
      spilled = none && (spilled || !!(old.S.off0 && old.S.off1 && old.d < -17));
      runs = none && !spilled;
      if (s.extra?.act === 'disarmed' && !(id === wasK && t >= wasT && p >= wasP)) {
        if (wasK !== id && t >= wasT && t - wasT < 0.12 && !old.S.off0) {
          hung.p.copy(J.trayR.position);
          hung.q.copy(J.trayR.quaternion);
        } else {
          hung.p.set(-WHEEL[0] - R, WHEEL[1] - HANG - DROP, WHEEL[2]);
          hung.q.identity();
        }
      }
    }
    wasP = p;
    aim(s);
    if (other) {
      mirror();
      P.turn += facingYou(k, s.p ?? 0);
    }
    for (const [n, x] of REST) if (!Number.isFinite(P[n])) P[n] = x;
    const m = s.move ?? 0,
      halt = abs(m - wasM) > 0.4;
    wasM = m;
    if (id !== wasK || t < wasT || halt) {
      const same = (k === 'recover' && wasK === 'strike') || (k === 'strike' && wasK === 'wind');
      downed = seam.next(s, wasK, wasT);
      from =
        !same &&
        t >= wasT &&
        t - wasT < 0.12 &&
        ((!old.fl.length && !P.fl.length) || (settled(old) && settled(P) && old.fl.length === P.fl.length))
          ? old
          : null;
      start = t;
      if (!same) heard = {};
    }
    wasK = id;
    wasT = t;
    const left = from ? (downed ? seam.k(t) : 1 - ease((t - start) / 0.16)) : 0,
      lag = from && downed ? seam.lag(t) : left;
    if (left > 0) {
      P.turn += near(from.turn - P.turn) * left;
      const spin = [P.wr0, P.wr1];
      for (const i of [0, 1])
        if (from['hold' + i] > 0 && !P['hold' + i]) for (const n of ['hx', 'hz', 'hw']) P[n + i] = from[n + i]; // a tray that lay somewhere is picked up there
      for (const n in from)
        if (
          typeof P[n] === 'number' &&
          typeof from[n] === 'number' &&
          n !== 't' &&
          n !== 'calm' &&
          n !== 'turn' &&
          !/^h[xzw]/.test(n)
        )
          P[n] = mix(P[n], from[n], LIMB.test(n) ? lag : left);
      const h = 0.16 * sin(PI * left);
      for (const i of [0, 1])
        if (hypot(P['x' + i] - from['x' + i], P['z' + i] - from['z' + i]) > 0.03 && P['y' + i] < h) P['y' + i] = h;
      for (const i of [0, 1])
        P['wr' + i] =
          spin[i] + near(from['wr' + i] + (P.S.bare && !from.S.bare ? turnOf(sides[i], from.d) : 0) - spin[i]) * left;
    } // wheels go the short way round
    seam.free();
    apply();
    seam.mend(S.time ?? 0);
  }

  // ---- what is heard and seen the moment something happens
  const emit = (n, o) => me.fx?.emit(n, o),
    at = (n, x, y, z, o = {}) => ({ on: J[n], x, y, z, ...o }),
    low = (x, z, o = {}) => ({ on: J.all, x, y: 0.05, z, ...o });
  const dust = (x, z, n = 5, r = 0.2) => emit('puff', low(x, z, { n, r, speed: 1.6 })),
    boot = (i, n = 4) => dust(J['boot' + LR[i]].position.x, J['boot' + LR[i]].position.z + 0.2, n, 0.18),
    tray = (i) => J['tray' + LR[i]].position;
  const spark = (i, n = 6, speed = 4) =>
      emit(
        'sparks',
        at('wheel' + LR[i], sides[i] * 0.3, 0.75, 0, { dir: [-sides[i], 0.9, 0.5], n, speed, spread: 0.5 }),
      ),
    crash = (n, r = 1.6) => {
      const i = who(n),
        p = tray(i);
      if (['strike', 'recover'].includes(S.phase) && !hooked(i)) {
        dust(p.x, p.z, 3, 0.16);
        spark(i, 4, 3);
        return;
      }
      if (!hooked(i)) return;
      /* only a bare chain comes down */ emit('slam', low(p.x, p.z, { y: 0.02, r, cracks: true, star: false }));
      dust(p.x, p.z, 9, 0.28);
      G['g' + i].v += 5;
    };
  const DO = {
    go: () => {
      spark(0, 14, 6);
      spark(1, 10, 5);
    },
    crash: () => {
      crash(0, 1.9);
      G.y.v -= 2;
      const p = tray(who(0));
      if (!hooked(who(0))) return;
      emit('sparks', low(p.x, p.z, { dir: [0, 1, 0], n: 16, speed: 5, spread: 1 }));
      emit('chips', low(p.x, p.z, { n: 7, speed: 4, colors: ['#35d04a', '#8ff09c'] }));
    },
    crash2: () => {
      crash(0, 1.1);
      G.rz.v += 0.8;
    },
    bonk: () => {
      const m = other ? -1 : 1;
      emit('clink', at('body', 0.9 * m, 3.1, 0.5, { dir: [0.2, 1, 0.3], r: 0.7 }));
      emit('sparks', at('body', 0.9 * m, 3.05, 0.5, { dir: [0, 1, 0.4], n: 10, speed: 4 }));
      G.y.v -= 3;
      G.g1.v += 5;
    },
    floor: () => {
      for (const x of [-2.4, -1, 1, 2.4]) dust(J.hips.position.x + x, 0.45, 4, 0.24);
      G.g1.v += 5;
      G.rx.v += 1.2;
    },
    slide: () => {
      crash(1, 0.9);
    },
    land: () => {
      boot(0);
      boot(1);
    },
    jerk: () => {
      spark(0, 5, 3);
      spark(1, 5, 3);
      G.y.v -= 3;
      G.g0.v += 4;
      G.g1.v += 4;
    },
    pat: () => {
      const m = other ? -1 : 1;
      emit('sparks', at('body', 1.15 * m, 2.45, 2.6, { dir: [0.4 * m, 0.7, 0.8], n: 7, speed: 3 }));
      G.y.v -= 1;
    },
    boom0: () => crash(0, 0.9),
    stop: () => {
      boot(0, 5);
      boot(1, 5);
    },
    tick: () => emit('sparks', at('gemR', -0.3, 1.0, 0.2, { n: 5, speed: 2 })),
    put: () => boot(1),
    put2: () => boot(1),
    pin0: () => {
      emit('clink', at('trayR', 0, 1.8, 0.3, { dir: [-0.4, 0.4, 1], r: 0.7 }));
      emit('sparks', at('trayR', 0, 1.8, 0.2, { dir: [0, 1, 0.6], n: 14, speed: 5 }));
    },
    pin1: () => {
      emit('sparks', at('trayL', 0, 1.8, 0.2, { dir: [0, 1, 0.6], n: 14, speed: 5 }));
      G.y.v -= 2;
    },
    slap: () => {
      emit('clink', at('body', -1.0, 2.4, 1.9, { dir: [-0.3, 0.2, 1], r: 0.6 }));
      G.rx.v -= 1.5;
    },
    boom1: () => crash(1, 1.5),
    boom2: () => crash(1, 1.0),
    last: () => {
      emit('sparks', low(HEAP[0], HEAP[1], { n: 6, speed: 2.5 }));
      dust(HEAP[0], HEAP[1], 3, 0.16);
    },
    fold: () => emit('sparks', at('wheelL', 0, 0, 0, { n: 3, speed: 1.2 })),
    tik: () => 0,
    tik2: () => 0,
    plop: () => {
      G.a0.v += 0.6;
    },
    plop2: () => {
      G.a1.v += 0.8;
    },
    burst: () => {
      emit('blast', at('body', 0, 1.4, 0.8, { r: 1.7, colors: ['red', 'blue', 'yellow', 'steel'] }));
      emit('chips', at('body', 0, 1.4, 1, { n: 16, speed: 6, colors: ['red', 'blue', '#35d04a'] }));
      emit('puff', at('body', 0, 1.2, 0.8, { n: 10, r: 0.45, speed: 3.5 }));
    },
    corner: () => {
      emit('slam', low(BLOCK.from[0] - 1, BLOCK.from[1] + 0.8, { y: 0.02, r: 1.1, star: false }));
      dust(-2, 0.3, 9, 0.3);
    },
    slam: () => {
      emit('slam', low(BLOCK.to[0], BLOCK.to[1] + 1, { y: 0.02, r: 2.4, cracks: true, star: false }));
      for (const x of [-2, -0.8, 0.8, 2.2]) dust(BLOCK.to[0] + x, 0.6, 5, 0.28);
    },
    rest: () => dust(2, 0.3, 4, 0.18),
    scrape: () => {
      emit('sparks', at('body', 0.9, 3.05, 0.5, { dir: [0.6, 0.6, 0.4], n: 7, speed: 3 }));
      G.g1.v += 3;
    },
    flump: () => {
      for (const x of [-1.6, 1.6]) dust(x, 0.5, 4, 0.2);
      G.g1.v += 4;
      G.g0.v += 3;
    },
    rain1: () => dust(2.5, 2.5, 5),
    rain2: () => dust(-3, 2, 5),
    rain3: () => dust(0, 4, 4),
  };
  function hear(n) {
    if (DO[n]) return DO[n]();
    const k = n.replace(/\d+$|[ab]$/, ''),
      i = +(n.match(/\d+/)?.[0] ?? 0);
    if (k === 'pull') {
      spark(i % 2 ? 0 : 1, 7, 4);
      G.y.v -= 1.6;
      G['g' + (i % 2 ? 0 : 1)].v += 4;
    } else if (k === 'tooth') {
      spark(0, 3, 2.5);
      G['a0'].v += 0.5;
    } else if (k === 'plant' || k === 'stamp' || k === 'trip') boot(i % 2, 4);
    else if (k === 'hop') {
      boot(0, 3);
      boot(1, 3);
      G.y.v -= 1.2;
    } else if (k === 'step') boot(n.at(-1) === 'a' ? 0 : 1, 1);
    else if (k === 'creak') {
      for (const q of [0, 1])
        emit('sparks', low(J['boot' + LR[q]].position.x, 0.1, { dir: [sides[q], 0.3, 0.2], n: 4, speed: 2 }));
    } else if (k === 'strain') spark(who(0), 6, 3);
    else if (k === 'tug') {
      const p = tray(who(0));
      dust(p.x, p.z, 4 + i, 0.18);
      G.y.v -= 1.5;
      G['g' + who(0)].v += 2;
    } else if (k === 'jig') {
      boot(i % 2, 2);
      G['g' + (i % 2)].v += 4;
    } else if (k === 'ha') G.rx.v -= 0.4;
    else if (k === 'whirl') G.rz.v += 0.3;
    else if (k === 'rattle') {
      spark(i % 2, 3, 3);
      emit('sparks', low(HEAP[0], HEAP[1], { n: 2, speed: 2 }));
    } else if (k === 'fray') {
      emit('sparks', at('trayL', 0, 1.8, 0.2, { dir: [i % 2 ? 0.6 : -0.6, 0.8, 0.6], n: 6, speed: 3.5 }));
      spark(1, 3, 3);
      G.g1.v += 2;
    } else if (k === 'drag') {
      for (const q of [0, 1]) {
        const b = J['boot' + LR[q]].position;
        emit('sparks', low(b.x, 0.3, { dir: [sides[q], 0.35, 0.3], n: 5, speed: 2.5 }));
        dust(b.x + sides[q] * 0.4, 0.2, 4, 0.2);
      }
      G.rx.v += 0.5;
    } else if (k === 'saw') {
      spark(0, 6, 4);
      spark(1, 6, 4);
    } else if (k === 'whirr') {
      spark(i % 2, 2, 3);
      G.rx.v += (i % 2 ? 1 : -1) * 0.25;
    } else if (k === 'whoosh') {
      if (i % 3 === 0) dust(0, 0.3, 2, 0.16);
    }
  }

  // The kit has no mouth turned down and no small frightened face: the same outlines, upside down (after pounder) or drawn together round their middle.
  const now = { sad: 0, eye: 1, tiny: 0, low: 0 },
    OUTLINES = [
      { at: 0, n: 0, k: 0 },
      { at: 34, n: 0, k: 1 },
      { at: 68, n: 0, k: 2 },
    ].map((o) => ({ ...o, mine: [], raw: [] }));
  function mouth(dt) {
    const u = me.face?.uniforms,
      L = u?.uP?.value;
    if (!L) return;
    for (const n in now) {
      now[n] += (P[n] - now[n]) * (1 - exp(-dt * 30));
      if (abs(P[n] - now[n]) < 0.01) now[n] = P[n];
    }
    for (const o of OUTLINES) {
      const n = u.uL.value[o.k].y,
        box = u.uB.value[o.k];
      let x0 = 1e9,
        x1 = -1e9,
        lo = 1e9,
        hi = -1e9;
      if (o.mine.length !== n || o.mine.some(([x, y], i) => x !== L[o.at + i].x || y !== L[o.at + i].y)) {
        o.raw = [];
        for (let i = 0; i < n; i++) o.raw.push([L[o.at + i].x, L[o.at + i].y]);
      }
      for (const [x, y] of o.raw) {
        x0 = min(x0, x);
        x1 = max(x1, x);
        lo = min(lo, y);
        hi = max(hi, y);
      }
      const away = o.k < 2 ? 1 - now.eye : 0,
        ox = -away * 0.05 * Math.sign(x0 + x1),
        oy = o.k < 2 ? away * (x0 + x1 < 0 ? -0.015 : -0.05) - 0.05 * now.low : 0.16 * now.low /* behind the wheels */,
        cx = (x0 + x1) / 2,
        cy = (lo + hi) / 2,
        sx = o.k < 2 ? now.eye : 1 - 0.45 * now.tiny,
        sy = o.k < 2 ? now.eye : 1 - 0.8 * now.tiny,
        down = o.k === 2 ? now.sad : 0;
      o.mine = o.raw.map(([x, y], i) => {
        const p = L[o.at + i];
        p.x = ox + cx + (x - cx) * sx;
        p.y = oy + cy + (mix(y, lo + hi - y, down) - cy) * sy;
        return [p.x, p.y];
      });
      if (down || oy || o.off) {
        box.x = x0 + min(ox, 0);
        box.z = x1 + max(ox, 0);
        box.y = lo + min(oy, 0);
        box.w = hi + max(oy, 0);
      }
      o.off = oy !== 0;
    }
  }

  // ---- time passes
  const top = V(),
    was = V(),
    vel = V(),
    acc = V(),
    turned = Q(),
    root = V(),
    rootWas = V();
  let seen = 0;
  function tick(dt) {
    if (dt > 0) {
      dt = min(dt, 0.1);
      const size = me.root.scale.x || 1;
      J.body.updateWorldMatrix(true, false);
      top.set(0, 2.3, 0).applyMatrix4(J.body.matrixWorld).divideScalar(size);
      J.all.getWorldQuaternion(turned).multiply(q2.setFromAxisAngle(SKY, P.ry)).invert();
      acc.set(0, 0, 0);
      if (seen && top.distanceTo(was) < 40 * dt + 0.3) {
        v.copy(top).sub(was).divideScalar(dt);
        acc
          .copy(v)
          .sub(vel)
          .divideScalar(max(dt, 1 / 60))
          .clampLength(0, 160);
        if (seen < 2) acc.set(0, 0, 0);
        vel.copy(v);
        seen = 2;
      } else {
        vel.set(0, 0, 0);
        seen = 1;
      }
      was.copy(top);
      acc.applyQuaternion(turned);
      root.copy(me.root.position).divideScalar(size);
      const go = hypot(root.x - rootWas.x, root.z - rootWas.z) / dt;
      speed = go > 0.4 && go < 14 ? mix(speed ?? go, go, 0.35) : null;
      rootWas.copy(root);
      if (P.S.scatter) acc.set(0, 0, 0);
      acc.multiplyScalar(P.calm * 0.2);
      const quiet = (i) =>
        (side[i].down || P['hold' + i] > 0.5 || P.S.whirl || P.S.off0 ? 0 : 1) * (P['a' + i] > 2 ? 0 : 1);
      for (const i of [0, 1]) {
        const k = quiet(i);
        if (!k)
          for (const c of ['a', 'f']) {
            const s = G[c + i];
            s.x *= exp(-dt * 14);
            s.v = 0;
            s.was = null;
          }
        else {
          const c = P.S.tight ? 0 : 1;
          run(G['a' + i], dt, P['a' + i], -sides[i] * acc.x * c);
          run(G['f' + i], dt, P['f' + i], -acc.z * c);
        }
        run(G['g' + i], dt, 0, 0);
        if (G['g' + i].x < 0) {
          G['g' + i].x = 0;
          if (G['g' + i].v < 0) G['g' + i].v *= -0.35;
        }
      }
      run(G.y, dt, P.y, 0);
      run(G.rx, dt, P.rx, -acc.z * 0.12);
      run(G.rz, dt, P.rz, acc.x * 0.12);
      if (P.S.off0 || P.S.off1) {
        G.d.x = G.d.v = 0;
        G.d.was = null;
      } else run(G.d, dt, P.d, 0);
      if (abs(P.d + G.d.x) > D + 0.05) G.d.x = Math.sign(P.d) * max(0, D + 0.05 - abs(P.d));
      const b = floor(((S.time ?? 0) + 1.1) / 3.1);
      if (b !== winks) {
        winks = b;
        if (S.phase === 'idle') me.face?.blink?.();
      }
      for (const n in P.on) if (!heard[n]) hear(n);
      for (const n in heard) if (!P.on[n]) delete heard[n];
      for (const n in P.on) heard[n] = true;
      seam.free();
      apply();
      seam.mend(S.time ?? 0);
    }
    me.face?.tick?.(dt);
    mouth(dt);
  }
  void FRONT;
  pose(S);
  // `punch(dir, power)`: a blow knocks at everything loose. `dir` in his own space.
  return {
    pose,
    tick,
    punch([x, , z], power = 1) {
      G.rx.v += 2.2 * z * power;
      G.rz.v -= 2.2 * x * power;
      for (const i of [0, 1]) {
        G['f' + i].v += 2.5 * z * power;
        G['a' + i].v += 2.5 * sides[i] * x * power;
        G['g' + i].v += 3 * power;
      }
    },
  };
}
