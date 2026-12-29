// How the skater moves. `aim()` turns a state into plain numbers, `apply()` turns numbers and springs into joints, `tick()` lets the springs run.
// Solved, not faked: shoes are places on the floor and the knees find them; a tilted runner lifts itself until its edge just touches; the pirouette keeps its spin:
// arms up over his head and he turns fast, arms out and he turns slowly, whether he wants to or not.
import * as T from 'three';
import { ease, clamp01, hop } from '../../../../game/src/core/math.js';
import { PI, sin, cos, max, min, abs, beat, now, span } from '../../../../game/src/actors/kit/curves.js';
import { feel } from '../../../../game/src/actors/kit/feel.js';
import { SCALE } from '../../../bullies-v2/rig.js';
import { clock } from '../../kit/stuff.js';
import { springOf as spring, run } from '../../kit/springs.js';
import { reach, where, toss, Floor } from '../../kit/acting/floor.js';
import { BODY, ANKLE, THIGH, SHIN, BALL } from './model.js';
import { weld } from '../../kit/weld.js';
const { exp, hypot, floor, round } = Math,
  NONE = Object.freeze({}),
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  mix = (a, b, k) => a + (b - a) * k,
  Q = (x, y, z) => new T.Quaternion().setFromEuler(new T.Euler(x, y, z)),
  TAU = 2 * PI;
export const CARD = {
  name: 'Skate',
  line: 'The star of every show, and the only one who knows there is a show.',
  weapon: 'Two coils on his arms with a bolt between them, whirled round in a pirouette',
  tool: 'When the pirouette lets go of him he hangs there dizzy with both arms down: twist off the brass collars. One coil gone, and the bolt has nowhere to go but him.',
  helps: 'Glides through the village at dusk and lights the dark street lamps with the tip of a coil',
  pace: 1.9,
  size: [2.0, 2.4, 11],
};
const act = (what, time) => [['act', time, { extra: { act: what } }]],
  WIND = 2.6,
  STRIKE = 1.3,
  RECOVER = 5.6,
  HELPS = 5.6;
export const REEL = {
  'Pirouette!': [
    ['notice', 0.4],
    ['wind', WIND],
    ['strike', STRIKE],
    ['recover', RECOVER],
  ],
  'Live wire': [
    ['notice', 0.3],
    ['wind', 0.9, { mode: 'glide' }],
    ['strike', 0.6, { mode: 'glide' }],
    ['recover', 3.6, { mode: 'glide' }],
  ],
  Walk: [['idle', 2.8, { move: 1 }]],
  Fidget: [['idle', 8, { calm: true }]],
  Laugh: [['laugh', 1.9]],
  Gasp: [['gasp', 0.8]],
  Panic: [['panic', 1.6]],
  Punched: [['ouch', 0.4, { hit: 1 }]],
  Dizzy: [['stun', 2, { hit: 1 }]],
  Disarmed: act('disarmed', 5.4),
  Surrender: act('surrender', 4.6),
  Helps: act('helps', HELPS),
  'Knocked out': [['die', 2.2]],
};
const SPEED = 1.9 / SCALE,
  STRIDE = 6.2,
  FOOT = ['x', 'y', 'z', 'w', 'p', 'l'],
  ARMS = ['dx', 'dy', 'dz'];
// Where an arm points (the left one; the right is its mirror).
const REST = [0.93, -0.33, -0.14],
  TRAIL = [0.3, 0.2, -0.93],
  OUT = [0.98, 0.14, 0.1],
  UP = [0.04, 0.98, 0.16],
  LOW = [0.82, -0.36, -0.42],
  WIRE = [0.86, -0.5, 0.02],
  HANG = [0.86, -0.5, 0.05],
  PRESS = [0.72, -0.62, 0.3],
  TADA = [0.72, 0.68, 0.1],
  SHY = [0.3, -0.35, -0.88],
  CLAP = [0.05, 0.86, 0.5];
// The spin: how far the arms are out (1) or over his head (0), and what that does to him. Added up once, whole turns.
const SPUN = 2.95,
  out = (s) => {
    const a = 1 - ease((s - 1.6) / 0.16) * (1 - ease((s - 2.36) / 0.16));
    return a - ease((s - 2.86) / 0.12) * (1 - ease((s - 3.3) / 0.14)) * 0.9;
  };
const END = STRIKE + SPUN - 0.35,
  speedAt = (s) => (ease(s / 0.14) * exp(-0.13 * s) * (1 - ease((s - END + 0.5) / 0.5))) / (0.34 + 0.66 * out(s)),
  TURNS = (() => {
    const l = [0],
      h = 1 / 240;
    for (let i = 0; i < END * 240; i++) l.push(l[i] + speedAt(i * h) * h);
    const n = (-7 * TAU) / l[l.length - 1];
    return l.map((x) => x * n);
  })(),
  turned_ = (s) => {
    const i = clamp01(s / END) * (TURNS.length - 1),
      k = floor(i);
    return mix(TURNS[k], TURNS[min(TURNS.length - 1, k + 1)], i - k);
  };

export function makeActing(me) {
  weld(me);
  const J = me.joints,
    floorOf = new Floor(me),
    live = (me.live = { dizzy: 0, smoke: 0 }),
    F0 = { mood: 'smug', look: 0, up: 0, brow: 0, glow: 0, k: 1 };
  const fresh = () => {
    const o = {
      ax: 0,
      ay: 0,
      az: 0,
      turn: 0,
      x: 0,
      y: 0,
      z: 0,
      rx: 0.1,
      ry: 0,
      rz: 0,
      nx: -0.12,
      ny: 0,
      nz: 0,
      bolt: 0.55,
      nip: 0,
      nipBy: 0,
      shake: 0,
      dizzy: 0,
      smoke: 0,
      lost: 0,
      goneL: -1,
      goneR: -1,
      lamps: 0,
      u: 0,
      die: 0,
      sit: 0,
    };
    for (const i of [0, 1]) {
      FOOT.forEach((n) => {
        o['f' + n + i] = 0;
      });
      o['fx' + i] = 1.2;
      o['fw' + i] = 0.06;
      ARMS.forEach((n, j) => {
        o[n + i] = REST[j];
      });
    }
    return o;
  };
  let P = fresh(),
    from = null,
    start = -9,
    wasK = '',
    wasT = -9,
    S = { time: 0, phase: 'idle', p: 0 },
    way = 0,
    winks = 0;
  const G = {
    rx: spring(14, 0.13, 0.12, 0.14),
    rz: spring(14, 0.13, 0.12, 0.14),
    y: spring(16, 0.16, 0.1, 0.2),
    nx: spring(19, 0.12, 0, 0.16),
    nz: spring(19, 0.12, 0, 0.16),
    key: spring(20, 0.1, 0, 0.6),
    a: [0, 1].map(() => [spring(13, 0.14, 0.14, 0.4), spring(13, 0.14, 0.14, 0.4), spring(13, 0.14, 0.14, 0.4)]),
  };
  const arm = (i, d, k = 1) => {
      k = clamp01(k);
      if (k > 0)
        ARMS.forEach((n, j) => {
          P[n + i] = mix(P[n + i], d[j], k);
        });
    },
    arms = (d, k = 1) => {
      arm(0, d, k);
      arm(1, d, k);
    },
    bend = (i, x, y = 0, z = 0) => {
      P['dx' + i] += x;
      P['dy' + i] += y;
      P['dz' + i] += z;
    };
  const foot = (i, o, k = 1) => {
    k = clamp01(k);
    if (k > 0) for (const n in o) P['f' + n + i] = mix(P['f' + n + i], o[n], k);
  };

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
    // He waits to be looked at: knees bent, arms low and out to the sides, one toe drawing little arcs.
    P = fresh();
    extra = extra ?? NONE;
    const F = { ...F0 },
      calm = reduce ? 0.35 : 1,
      b = sin(t * 1.9);
    P.y = 0.03 * b;
    P.rx += 0.015 * b;
    P.x = -0.08;
    P.rz = 0.03;
    bend(0, 0, 0.04 * sin(t * 1.9 - 0.6));
    bend(1, 0, 0.04 * sin(t * 1.9 - 0.9));
    P.bolt = k === 'idle' ? 0 : 0.5;
    foot(1, { x: 1.55 + 0.12 * cos(t * 2.2), z: 0.42 + 0.2 * sin(t * 2.2), w: 0.4 + 0.22 * sin(t * 2.2), p: 0.2 });
    P.ny = 0.1 * sin(t * 0.7);
    P.nz = 0.06;
    if (m > 0.01) skate(m, F, calm);
    const f = feel(t, k, p, { extra, reduce }, 12);
    if (f.mood && k !== 'idle') {
      F.mood = f.mood;
      F.look = f.look;
    }
    if (k !== 'idle') {
      P.rz = 0;
      P.nz = 0;
      P.ny = 0;
      P.x = 0;
      foot(1, { x: 1.2, z: 0, w: 0.06, p: 0 });
    }
    if (k === 'wind') mode === 'glide' ? crouch(t, p * 0.9, F, calm) : show(t, p * WIND, F, calm);
    else if (k === 'strike') mode === 'glide' ? shoot(t, p, F, calm) : whirl(t, p * STRIKE, F, calm);
    else if (k === 'recover') mode === 'glide' ? splits(t, p * 3.6, F, calm) : whirl(t, STRIKE + p * RECOVER, F, calm);
    else if (k === 'laugh') {
      const r = f.ha;
      P.rx = -0.2 * f.back;
      P.nx = -0.1 - 0.16 * r;
      P.y = 0.07 * r - 0.08;
      arm(1, TADA, 0.5 * f.back);
      arm(0, PRESS, f.back);
      bend(0, 0, 0.3 * r);
      foot(1, { p: -0.22 * f.back, y: 0.1 * r, z: 0.3 }, 1);
      P.rz = 0.6 * f.roll;
      P.bolt = 0.3 + r;
    } else if (k === 'notice') {
      const u = beat(p, 0.02, 0.2, 0.5, 0.95);
      P.y = 0.2 * u;
      P.nx = -0.12 - 0.12 * u;
      P.ny = 0.2 * u;
      arm(1, TADA, 0.5 * u);
      P.bolt = 0.5 + u;
    } else if (k === 'gasp') {
      const u = beat(p, 0, 0.14, 0.55, 1),
        j = hop(clamp01((p - 0.02) / 0.34));
      P.ay = 0.5 * j;
      P.y = 0.22 * u;
      arms([0.5, 0.86, 0.1], u);
      for (const i of [0, 1]) foot(i, { x: 1.0 - 0.1 * u, w: -0.3 * u, l: 0.25 * j });
      P.rx = 0.1 - 0.2 * u;
      F.brow = u;
      P.bolt = 1.3 * u + 0.4;
    }
    // His feet run and run. He stays where he is.
    else if (k === 'panic') {
      const on = ease(p / 0.08) * (1 - ease((p - 0.9) / 0.1)),
        a = t * 15;
      for (const i of [0, 1]) {
        const s = sin(a + i * PI),
          c = cos(a + i * PI);
        foot(i, { z: 0.95 * s, y: 0.42 * max(0, c), p: 0.22 * s, x: 1.15 }, on);
        arm(i, [0.72, 0.55 * cos(a * 0.7 + i * PI), 0.6 * sin(a * 0.7 + i * PI)], on);
      }
      P.rx = mix(0.1, 0.02, on);
      P.y = 0.12 * on;
      P.nx = -0.05 * on - 0.1;
      P.x = 0.12 * sin(a) * on * calm;
      P.rz = 0.08 * cos(a) * on * calm;
      P.ny = 0.3 * sin(t * 5) * on;
      F.look = sin(t * 5) * on;
      F.brow = 1;
      P.bolt = 0.5 + 0.8 * on;
    } else if (k === 'ouch') {
      const hit = beat(p, -0.02, 0.06, 0.24, 1),
        a = extra.from || 0;
      P.rx = 0.1 - 0.34 * hit * cos(a);
      P.rz = 0.22 * hit * sin(a);
      P.az = -0.5 * hit * cos(a);
      P.ax = -0.5 * hit * sin(a);
      P.turn = 0.45 * hit;
      P.y = -0.12 * hit;
      arms(OUT, hit * 0.8);
      foot(1, { p: -0.3, y: 0.2 }, hit);
      P.bolt = 0.6;
    } else if (k === 'stun') {
      const w = ease(p / 0.08) * (1 - ease((p - 0.84) / 0.14));
      wobble(t, w, F);
      F.mood = p < 0.3 ? 'stun' : 'dazed';
    } else if (k === 'act') (({ disarmed, surrender, helps })[extra.act] ?? nod)(t, p, F, calm);
    else if (k === 'die') {
      const on = ease(p / 0.28);
      P.die = p;
      P.turn = -p * 8 * on;
      P.y = 0.15 * on;
      P.shake = 1.4 * on;
      P.smoke = on;
      P.bolt = 1.6;
      P.nip = on;
      P.nipBy = floor(t * 14) % 2;
      arms([0.7, 0.4, 0.5 * sin(t * 30)], on);
      F.mood = p < 0.3 ? 'shock' : 'ko';
      F.brow = 1;
      F.glow = on;
    } else if (k === 'sleep') {
      P.rx = 0.16 + 0.03 * sin(t * 1.6);
      P.nx = 0.1;
      P.y = -0.2;
      arms(HANG, 0.9);
      P.bolt = 0;
      F.mood = 'sleepy';
    } else if (k === 'idle' && extra.calm) fidget(t, F, calm);
    if (k === 'idle' && flash > 0.42) F.mood = 'stun';
    P.F = F;
    P.t = t;
    P.calm = calm;
    P.k = k;
  }
  const nod = (t, p) => {
    P.nx = 0.15 * hop(p);
  };
  // Dizzy on two wet noodles: knees together, arms hanging, collars at a height where Pip can get them.
  // He goes round like a top that runs down; the runners slip away from each other and he pulls them together. `fall`: nearly over, to his left, and caught.
  function wobble(t, w, F, fall = 0) {
    const s = sin(t * 5.7),
      c = cos(t * 5.7),
      late = sin(t * 5.7 - 0.7),
      later = cos(t * 5.7 - 0.7),
      v = (((t * 0.8) % 1) + 1) % 1,
      slip = (v < 0.72 ? ease(v / 0.72) : 1 - ease((v - 0.72) / 0.14)) * w;
    P.dizzy = w;
    P.x += 0.2 * s * w;
    P.y -= (0.1 + 0.2 * slip) * w;
    P.rx += (0.12 * c - 0.04) * w;
    P.rz += -0.13 * s * w;
    P.ny += 0.25 * sin(t * 2.85) * w;
    P.nz += -0.2 * late * w;
    P.nx += (0.08 + 0.1 * later) * w;
    arms(HANG, w);
    bend(0, 0, 0.26 * late * w, 0.24 * later * w);
    bend(1, 0, -0.26 * late * w, 0.24 * later * w);
    foot(0, { x: 1.3 + 0.5 * slip, w: -0.42 + 0.3 * slip, l: 0.12, z: 0.18 * s }, w);
    foot(1, { x: 1.3 + 0.5 * slip, w: -0.42 + 0.3 * slip, l: 0.12, z: -0.18 * s }, w);
    if (fall) {
      P.x += 0.7 * fall;
      P.rz -= 0.26 * fall;
      P.nz += 0.3 * fall;
      arms([0.86, 0.5, 0.1], abs(fall));
      bend(0, 0, 0.3 * sin(t * 30) * fall);
      bend(1, 0, -0.3 * sin(t * 30) * fall);
      foot(0, { y: 0.75 * max(0, fall), x: 1.9, l: 0.3 }, max(0, fall));
      foot(1, { x: 1.5 }, max(0, fall));
      F.brow = fall;
    }
    P.bolt = mix(P.bolt, 0, w);
    F.look = s * w;
  }
  // A long push to the side, then he glides on one runner with the other leg stretched out behind him.
  function skate(m, F, calm) {
    const c = way / STRIDE,
      u = ((c % 1) + 1) % 1;
    for (const i of [0, 1]) {
      const q = (u + i * 0.5) % 1,
        push = q < 0.24 ? ease(q / 0.24) : 1 - ease((q - 0.52) / 0.32),
        air = q > 0.25 ? hop(clamp01((q - 0.25) / 0.58)) : 0;
      foot(
        i,
        {
          x: 1.0 + 1.15 * push,
          z: 0.2 - 1.5 * push,
          w: 0.12 + 0.5 * push,
          l: -0.22 * push,
          y: 0.5 * air,
          p: 0.35 * air,
        },
        m,
      );
    }
    const s = cos((u - 0.17) * TAU),
      late = cos((u - 0.17) * TAU - 0.45);
    P.x = mix(P.x, 0.34 * s, m);
    P.rz = mix(P.rz, -0.13 * s * calm, m);
    P.nz = mix(P.nz, 0.12 * late, m);
    P.turn = 0.12 * s * m;
    P.ny = mix(P.ny, -0.12 * s, m);
    P.y += (0.06 * cos((u - 0.17) * 2 * TAU) - 0.12) * m;
    P.rx = mix(P.rx, 0.2, m);
    P.nx = mix(P.nx, -0.22, m);
    arms(TRAIL, m);
    bend(0, 0.42 * late * m, 0.2 * late * m, 0.1 * late * m);
    bend(1, -0.42 * late * m, -0.2 * late * m, -0.1 * late * m);
    P.bolt = 0.6;
    F.mood = 'smug';
  }

  const COIL = [0.2, 0.68]; // how far he is wound up against the spin: runners, and shoulders on top of that
  // Tell: a bow, for you. Load: one round on the inside edge. Hang: he winds himself up, all to one side.
  function show(t, s, F, calm) {
    const bow = span(s, 0.0, 0.62, 0.2),
      u = ease((s - 0.62) / 1.05),
      R = 1.15,
      a = u * TAU,
      going = hop(clamp01((s - 0.62) / 1.05)) ** 0.5,
      load = ease((s - 1.72) / 0.3),
      quiver = ease((s - 2.05) / 0.4);
    P.rx = 0.1 + 0.36 * bow;
    P.nx = -0.12 - 0.1 * bow;
    P.az = -0.2 * bow;
    arm(1, OUT, bow);
    arm(0, SHY, bow);
    foot(1, { z: 0.7, p: -0.18, x: 1.3 }, bow);
    P.y = -0.25 * bow;
    P.ax = -R + R * cos(a);
    P.az += R * sin(a);
    P.turn = -a;
    P.rz = 0.24 * going * calm;
    P.nz = -0.1 * going;
    arms(TRAIL, going);
    foot(0, { x: 0.9, z: 0.5 * cos(a * 2), y: 0.24 * max(0, sin(a * 2)) }, going);
    foot(1, { x: 0.9 + 0.3 * sin(a * 2), z: -0.6 - 0.5 * cos(a * 2), y: 0.24 * max(0, -sin(a * 2)), w: 0.2 }, going);
    P.ny = -0.3 * going;
    P.turn += COIL[0] * load;
    P.ry = COIL[1] * load + 0.02 * sin(t * 50) * quiver * calm;
    P.y -= 0.85 * load;
    P.rz -= 0.2 * load;
    P.ny += -0.6 * load;
    P.shake = 0.5 * load + 1.2 * quiver;
    arm(0, [0.42, 0.88, -0.2], load);
    arm(1, [0.62, 0.72, 0.3], load);
    bend(0, 0, 0.05 * sin(t * 47) * quiver);
    bend(1, 0, 0.05 * sin(t * 47 + 1) * quiver);
    foot(0, { x: 1.75, w: -0.1 }, load);
    foot(1, { x: 1.75, w: 0.3 }, load);
    P.bolt = 0.5 + 0.9 * load + 0.4 * bow;
    F.mood = s < 0.2 ? 'smug' : s < 0.5 ? 'wink' : s < 1.72 ? 'chuckle' : 'manic';
    F.look = 0.5 * load;
    F.up = 0.3 * bow;
  }
  // Up on one runner and round. He is wonderful. He is finished. He is not finished: arms up, faster. Arms out, slower. A sneeze of a bolt, arms up: faster.
  function whirl(t, s, F, calm) {
    const o = out(s),
      e = ease(s / 0.18) * (1 - ease((s - END + 0.42) / 0.34)),
      w = span(s, END - 0.1, END + 2.3, 0.24),
      start = 1 - ease(s / 0.16),
      sl = ease((s - END - 0.1) / 0.55) * (1 - ease((s - END - 2.12) / 0.22)),
      vain = ease((s - END - 2.3) / 0.3),
      v = min(1, speedAt(s));
    P.turn = turned_(s) + COIL[0] * start;
    P.ry = COIL[1] * (1 - ease(s / 0.09)) - 0.4 * beat(s, 0.02, 0.12, 0.16, 0.42);
    P.y = 0.42 * e - 0.85 * start;
    P.rz = 0;
    P.rx = mix(0.1, -0.04, e);
    P.nx = -0.08;
    foot(0, { x: mix(1.2, 0.18, e), w: 0 });
    P.x = 0;
    foot(1, { x: mix(1.2, 0.8, e), y: 1.15 * e, z: 0.35 * e, p: 0.15 * e, w: mix(0.06, -0.5, e) });
    const g = ease((s - 1.44) / 0.14);
    arms(LOW, e);
    arms(OUT, e * 0.6 * g);
    arms(TADA, e * beat(s, 1.24, 1.36, 1.44, 1.6));
    arms(UP, e * (1 - clamp01(o)));
    P.rz = 0.05 * sin(s * 9) * e * calm;
    const kick = span(s, 1.7, 2.5, 0.16) + span(s, 2.9, 3.3, 0.1);
    foot(1, { y: 0.8 + 0.3 * sin(s * 21), z: 0.9 * sin(s * 13), x: 1.6 }, kick * 0.9 * e);
    P.nz = 0.1 * sin(s * 17) * kick;
    P.bolt = s < 1.4 ? 1.5 : 0.5 + 0.7 * (1 - o);
    P.shake = 0.7 * (1 - o) * e;
    const brake = span(s, END - 0.75, END - 0.05, 0.16);
    foot(1, { x: 2.2, y: 0.02, z: 0.2, w: 0.7, l: -0.15, p: 0 }, brake);
    P.y -= 0.4 * brake;
    const T1 = beat(s, END + 0.95, END + 1.14, END + 1.2, END + 1.38),
      T2 = beat(s, END + 1.5, END + 1.68, END + 1.74, END + 1.92),
      nearly = max(T1, T2);
    if (w > 0) wobble(s + 0.4, w * (1 - 0.45 * sl), F, 0);
    // The runners slide apart, slowly, and he with them. Together again? Nearly. Again? Nearly.
    if (sl > 0) {
      P.y += (-1.4 + 0.4 * nearly) * sl;
      for (const i of [0, 1]) foot(i, { x: 3.0 - 0.45 * nearly, z: 0.1, w: 0.1, l: -0.5, y: 0, p: 0 }, sl);
      arms([0.95, 0.16, 0.05], 0.8 * sl);
      P.shake = max(P.shake, 0.6 * nearly * sl);
      P.rx = mix(P.rx, 0.04, 0.6 * sl);
    }
    arms(OUT, 0.5 * vain * (1 - ease((s - END - 2.65) / 0.3)));
    P.nx -= 0.1 * vain;
    F.mood =
      s < 1.18
        ? 'haha'
        : s < 1.5
          ? 'smug'
          : s < 1.75
            ? 'shock'
            : s < 2.3
              ? 'chatter'
              : s < 2.82
                ? 'dazed'
                : s < 3.3
                  ? 'shock'
                  : s < END
                    ? 'grit'
                    : s < END + 2.3
                      ? s < END + 0.4
                        ? 'stun'
                        : nearly > 0.4
                          ? 'grit'
                          : 'dazed'
                      : 'smug';
    F.brow = s > 1.5 && s < 3.4 ? 1 : 0;
    if (w < 0.1) F.look = s > 1.5 && s < 3.3 ? sin(s * 12) : 0;
    P.smoke = brake;
  }

  // Second trick: down on one knee and through, with the bolt drawn along behind him like a tripwire.
  const LONG = 2.6;
  function crouch(t, s, F, calm) {
    const u = ease(s / 0.4);
    P.az = -0.7 * u;
    P.y = -0.5 * u;
    P.rx = 0.1 + 0.1 * u;
    P.nx = -0.24 * u;
    arms([0.7, 0.15, -0.7], u);
    foot(0, { z: 0.5 }, u);
    foot(1, { z: -0.9, w: 0.5, x: 1.6 }, u);
    P.shake = 0.5 * u;
    P.bolt = 0.5 + 0.8 * u;
    F.mood = s < 0.35 ? 'smug' : 'manic';
    F.up = -0.2;
  }
  const lunge = (k) => {
    P.y = -0.42 * k;
    P.rx = 0.1 + 0.2 * k;
    P.nx = -0.12 - 0.2 * k;
    arms(WIRE, k);
    foot(0, { x: 0.7, z: 0.4 }, k);
    foot(1, { x: 1.0, z: -2.1, y: 0.85, p: 0.5, w: 0.1 }, k);
    P.x = 0.24 * k;
    P.rz = -0.05 * k;
  };
  function shoot(t, p, F, calm) {
    const go = ease(p / 0.92),
      u = ease(p / 0.25);
    crouch(t, 0.9, F, calm);
    P.az = mix(-0.7, LONG, go);
    arms(WIRE, u);
    foot(1, { z: 0, x: 1.2, w: 0.06 }, u);
    foot(0, { z: 0 }, u);
    P.y = 0;
    lunge(1);
    P.y = mix(-0.5, -0.42, u);
    P.shake = 0.3;
    P.bolt = 1.5;
    F.mood = p < 0.6 ? 'bellow' : 'haha';
  }
  // He wants to brake. The runners go their own ways. There he sits; his own bolt helps him up.
  function splits(t, s, F, calm) {
    const down = ease((s - 0.12) / 0.4),
      upp = ease((s - 1.96) / 0.22),
      sit = down * (1 - upp),
      T1 = beat(s, 0.96, 1.14, 1.2, 1.36),
      T2 = beat(s, 1.36, 1.54, 1.6, 1.74),
      nip = span(s, 1.8, 2.02, 0.05),
      fly = hop(clamp01((s - 1.96) / 0.5)),
      home = ease((s - 2.5) / 0.9),
      gl = hop(clamp01((s - 2.5) / 0.9));
    lunge(1 - ease(s / 0.2));
    P.az = LONG * (1 - home) + 0.1 * down * (1 - home);
    P.y -= 1.72 * sit - 0.32 * (T1 + T2) * sit;
    P.rx = mix(P.rx, 0, sit);
    P.nx = mix(P.nx, -0.05, sit);
    for (const i of [0, 1]) foot(i, { x: 3.0 - 0.22 * (T1 + T2), z: 0.1, w: 0.1, l: -0.5, y: 0, p: 0 }, sit);
    arms(OUT, sit * ease((s - 0.4) / 0.2));
    arms([0.9, -0.36, 0.05], sit * ease((s - 0.8) / 0.16));
    P.ay = 1.25 * fly;
    arms([0.55, 0.8, 0.1], ease((s - 1.94) / 0.1) * (1 - ease((s - 2.4) / 0.2)));
    if (fly > 0)
      for (const i of [0, 1]) foot(i, { x: 1.2 + 0.3 * fly, p: 0.3 * fly, y: 0.3 * fly }, ease((s - 1.96) / 0.16));
    P.nip = nip;
    P.bolt = nip > 0 ? 1.8 : s < 0.5 ? 1 : 0.3;
    P.shake = 0.6 * (T1 + T2);
    arms(TRAIL, gl);
    P.rz = 0.12 * sin(home * TAU) * calm;
    for (const i of [0, 1]) foot(i, { z: (i ? 0.6 : -0.6) * sin(home * TAU), w: -0.25 }, gl);
    F.mood =
      s < 0.12
        ? 'haha'
        : s < 0.5
          ? 'shock'
          : s < 0.96
            ? 'blink'
            : s < 1.78
              ? 'grit'
              : s < 2.4
                ? 'shock'
                : s < 2.62
                  ? 'sniff'
                  : 'smug';
    F.look = s > 0.7 && s < 0.95 ? 0.8 : 0;
    F.brow = s < 0.6 || (s > 1.78 && s < 2.4) ? 1 : 0;
    F.up = sit > 0.5 ? 0.2 : 0;
  }

  // One coil gone: the bolt has only him. Both gone: he rubs the stumps together. Nothing. He puts them behind his back, where the audience cannot see them.
  function disarmed(t, p, F, calm) {
    const s = p * 5.4;
    P.lost = 1;
    P.goneL = s - 0.25;
    P.goneR = s - 2.5;
    const look = span(s, 0.4, 0.95, 0.16),
      n1 = span(s, 1.0, 1.26, 0.05),
      n2 = span(s, 1.55, 1.95, 0.05),
      nip = n1 + n2,
      off = span(s, 2.2, 2.6, 0.12),
      rub = span(s, 2.95, 4.2, 0.24),
      hide = ease((s - 4.25) / 0.4),
      z = sin(s * 34) * nip;
    arms(OUT, 0.7 * (1 - ease((s - 4.2) / 0.3)));
    arm(1, [0.6, 0.3, 0.74], look);
    P.ny = 0.55 * look;
    bend(0, 0, 0.5 * z, 0.3 * z);
    bend(1, 0, -0.4 * z, 0.3 * z);
    P.ay = 0.42 * (hop(clamp01((s - 1.0) / 0.3)) + hop(clamp01((s - 1.55) / 0.34)));
    P.nip = nip;
    P.nipBy = 0;
    P.bolt = s > 2.5 ? 0 : nip > 0 ? 1.7 : 0.0;
    P.shake = 1.2 * nip;
    for (const i of [0, 1]) foot(i, { x: 1.2 + 0.4 * nip, w: -0.2 * nip, p: 0.2 * P.ay });
    arm(0, [0.9, 0.44, 0.1], off);
    P.rz = -0.12 * off + 0.06 * look;
    arms([-0.12, 0.98, 0.2], rub);
    for (const i of [0, 1]) bend(i, 0.12 * sin(s * 22) * rub, 0, 0.34 * sin(s * 22 + i * PI) * rub);
    P.rx = 0.1 + 0.24 * rub;
    P.nx = -0.12 - 0.26 * rub;
    P.y -= 0.12 * rub;
    P.ny += 0.4 * sin(s * 4.6) * rub;
    arms(SHY, hide);
    P.nx += 0.2 * hide;
    P.y -= 0.18 * hide;
    foot(1, { x: 1.35, z: 0.3 + 0.15 * sin(s * 7), w: 0.4, p: 0.2 }, hide);
    F.mood =
      s < 0.4
        ? 'shock'
        : s < 1.0
          ? 'sniff'
          : nip > 0.2
            ? 'stun'
            : s < 2.2
              ? 'dazed'
              : s < 2.95
                ? 'shock'
                : s < 4.2
                  ? 'grit'
                  : s < 4.7
                    ? 'chatter'
                    : 'blink';
    F.brow = (s > 2.2 && s < 2.95) || s > 4.2 ? 1 : 0;
    F.look = 0.8 * look + (rub > 0.3 ? 0.7 * sin(s * 4.6) : 0);
    F.up = rub > 0.3 ? 0.4 : 0;
  }
  // Down with a bump; both runners up and crossed before his face. They open like curtains.
  function surrender(t, p, F, calm) {
    P.lost = 1;
    P.goneL = P.goneR = 99;
    P.bolt = 0;
    const s = p * 4.6,
      sit = ease(s / 0.24),
      cross = ease((s - 0.16) / 0.22),
      open = 0.75 * span(s, 1.3, 1.9, 0.18),
      wide = ease((s - 2.5) / 0.4),
      d1 = ease((s - 2.95) / 0.62),
      d0 = ease((s - 3.6) / 0.62),
      tr = (1 - wide) * (1 - 0.6 * open) * calm,
      w = max(open, wide);
    P.sit = sit;
    P.y = -1.62 * sit + 0.12 * hop(clamp01((s - 0.24) / 0.14));
    P.rx = mix(0.1, -0.16, sit);
    P.nx = -0.02 + 0.1 * cross * (1 - w);
    arms([0.8, -0.5, -0.3], sit);
    for (const i of [0, 1]) {
      const dn = i ? d1 : d0;
      foot(
        i,
        {
          x: mix(0.12, 1.5, w),
          y: 1.55 + 0.03 * sin(t * 39 + i) * tr,
          z: mix(i ? 2.95 : 2.6, 2.4, w),
          p: -1.38,
          l: mix(0.62, -0.08, w),
          w: 0,
        },
        cross,
      );
      foot(i, { x: 1.45, y: 0, z: 1.75, p: -0.12, l: 0, w: 0.2 }, dn);
    }
    P.nz = 0.1 * open;
    P.shake = 0.5 * tr;
    F.mood = s < 0.3 ? 'shock' : s < 1.35 || (s > 1.95 && s < 2.5) || s > 4.4 ? 'blink' : 'shock';
    F.brow = 1;
    F.k = 0.9;
    F.look = open > 0.3 ? 0.5 * sin((s - 1.3) * 9) : 0.3 * d0 * -1;
    F.up = -0.2 * d0;
  }
  // Later: a slow figure eight round two dark street lamps. A touch with the coil, a bow to the light.
  const WINGS = [0.8, 0.36, -0.4],
    LX = 1.8,
    AT = [0.77, 0.27],
    SLOW = 0.86 / (4 * PI); // where the lamps stand, when each is lit (B, A), and how he slows down for it
  function helps(t, p, F, calm) {
    P.lamps = 1;
    P.u = p;
    const a = TAU * (p - 0.03 + SLOW * sin(4 * PI * (p - 0.28) + PI)),
      X = 4.7,
      Z = 2.6,
      dx = X * cos(a),
      dz = 2 * Z * cos(2 * a),
      dd = atan(dx, dz);
    P.ax = X * sin(a);
    P.az = Z * sin(2 * a);
    P.turn = dd;
    const curve = sin(a) * abs(sin(a));
    P.rz = -0.2 * curve * calm;
    P.nz = 0.12 * curve;
    const g = sin(a * 4);
    arms(WINGS);
    for (const i of [0, 1])
      foot(i, { x: 1.0, z: (i ? 0.5 : -0.5) * g, y: 0.3 * max(0, (i ? 1 : -1) * cos(a * 4)) * 0.6, p: 0.1 });
    for (const i of [1, 0]) {
      // He turns to it, reaches out until the ball of the coil is at the glass; light; then a bow with one runner behind.
      const at = AT[i],
        side = i ? 1 : -1,
        c = span(p, at - 0.09, at + 0.045, 0.05),
        bow = span(p, at + 0.035, at + 0.14, 0.035),
        near = max(c, bow);
      P.rz *= 1 - near;
      P.turn += side * (0.28 * c + 0.95 * bow);
      P.rx += 0.02 * c;
      const gx = side * LX - P.ax,
        gz = -P.az,
        C = cos(P.turn),
        N = sin(P.turn),
        lx = gx * C - gz * N - side * 0.94,
        lz = gx * N + gz * C + 1.28,
        ly = 2.36 - 3.3,
        r = P.rx,
        l = hypot(lx, ly, lz);
      const REACH = [(side * lx) / l, (ly * cos(r) + lz * sin(r)) / l, (lz * cos(r) - ly * sin(r)) / l];
      foot(1 - i, { z: -1.2, x: 0.9, p: 0.35, y: 0 }, bow);
      foot(i, { z: 0.35, y: 0, p: 0 }, bow);
      arms(OUT, bow);
      arm(1 - i, [0.35, -0.7, 0.6], span(p, at - 0.15, at + 0.18, 0.05));
      arm(i, REACH, c * (1 - bow));
      P.rx += 0.36 * bow;
      P.y -= 0.3 * bow;
      P.ny += side * 0.5 * c * (1 - bow);
      P.nx += 0.12 * bow;
      F.look += side * 0.6 * c;
      if (c > 0.3) F.mood = 'chuckle';
      if (bow > 0.2) F.mood = 'haha';
    }
    P.bolt = 0.5;
  }
  const atan = Math.atan2;

  // One: his own bolt nips him in the seat. Nobody saw that. Two: he bows left and right, waits for the applause, and in the end claps for himself.
  function fidget(t, F, calm) {
    const a = now(t, 8, 2.6, 0.3),
      c = now(t, 8, 4.4, 3.3);
    if (a >= 0) {
      const s = a * 2.6,
        sw = span(s, 0.1, 0.8, 0.2),
        n = span(s, 0.8, 1.05, 0.05),
        j = hop(clamp01((s - 0.84) / 0.42)),
        look = span(s, 1.35, 2.3, 0.16);
      P.bolt = n > 0 ? 1.7 : 0.6 * sw;
      P.nip = n;
      P.ay = 0.75 * j;
      P.rz += 0.08 * sin(s * 9) * sw;
      arms([0.6, 0.75, 0.1], j);
      for (const i of [0, 1]) foot(i, { x: 1.15, w: -0.3 * j, z: 0, p: 0.25 * j }, max(n, j));
      P.rx = mix(P.rx, -0.1, j);
      P.ny = mix(P.ny, 0.55 * sin((s - 1.35) * 6.6), look);
      P.nx -= 0.08 * look;
      F.mood = s < 0.8 ? 'smug' : s < 1.3 ? 'shock' : s < 2.25 ? 'sniff' : 'smug';
      F.brow = j;
      F.look = sin((s - 1.35) * 6.6) * look;
    } else if (c >= 0) {
      const s = c * 4.4,
        b1 = span(s, 0.1, 0.85, 0.2),
        b2 = span(s, 0.95, 1.7, 0.2),
        wait = span(s, 1.8, 2.75, 0.16),
        cl = span(s, 2.95, 4.1, 0.2),
        k = abs(sin((s - 2.95) * 13));
      P.turn = 0.4 * b1 - 0.4 * b2;
      P.rx += 0.34 * (b1 + b2);
      P.nx -= 0.06 * (b1 + b2);
      P.y -= 0.26 * (b1 + b2);
      arm(1, OUT, b1);
      arm(0, OUT, b2);
      foot(1, { x: 1.25, z: 0.6, p: -0.16, w: 0.1 }, b1);
      foot(0, { x: 1.25, z: 0.6, p: -0.16, w: 0.1 }, b2);
      P.rz = mix(P.rz, 0.16, wait);
      P.ny = mix(P.ny, 0.35, wait);
      arms(CLAP, cl);
      for (const i of [0, 1]) bend(i, 0.34 * k * cl);
      P.y += 0.05 * k * cl;
      P.bolt = cl > 0.2 ? 1.6 * (1 - k) : 0;
      F.mood = s < 1.8 ? 'wink' : s < 2.3 ? 'smug' : s < 2.9 ? 'shock' : s < 4.15 ? 'haha' : 'smug';
      F.look = 0.8 * wait;
      F.brow = wait > 0.5 && s > 2.3 ? 1 : 0;
    }
  }

  // ---- numbers into joints
  const v = V(),
    w = V(),
    u = V(),
    q = new T.Quaternion(),
    q1 = new T.Quaternion(),
    q2 = new T.Quaternion(),
    eu = new T.Euler(),
    DOWN = V(0, -1, 0),
    YUP = V(0, 1, 0),
    pole = V(),
    hipAt = V(),
    M = new T.Matrix4(),
    ba = V(),
    bb = V(),
    rest = Object.fromEntries(Object.keys(J).map((n) => [n, J[n].position.clone()])),
    keyRot = J.key.rotation.clone(),
    EDGE = [
      [-0.18, 1.12],
      [0.18, 1.12],
      [-0.18, -1.4],
      [0.18, -1.4],
      [0, 1.7, 0.4],
    ];
  const PIECES = [
      ['body', [0, 1.0, -1.2], [0.15, 0.2, 0], 1.0],
      ['head', [0.3, 1.1, 2.4], [-1.45, 0, 0.1], 2.2],
      ['footL', [2.7, 0.2, 1.2], [0, 0.5, 1.5], 1.4],
      ['footR', [-2.5, 0, 0.4], [0, -0.5, 0], 1.2],
      ['thighL', [2.8, 0.3, -2.2], [1.5, 0, 0.6], 2.4],
      ['thighR', [-2.9, 0.3, -2.2], [1.5, 0, -0.5], 2.2],
      ['armL', [1.6, 0.4, -3.6], [1.57, 0, 0.4], 3],
      ['armR', [-1.4, 0.4, -3.8], [1.57, 0, -0.7], 3.4],
      ['coilL', [3.6, 0.4, 3.6], [1.57, 0, 0.7], 4.4],
      ['coilR', [-3.2, 0.4, 3.9], [1.57, 0, -0.5], 5],
      ['key', [-0.8, 0.05, 5.2], [1.57, 0, 0], 4.4],
    ],
    HOMES = PIECES.map(([, to]) => V(...to)),
    flying = new Set(PIECES.map((x) => x[0]));
  function apply() {
    const t = P.t,
      sh = P.shake * P.calm;
    J.all.position.set(P.ax, P.ay, P.az);
    J.all.rotation.set(0, P.turn, 0);
    J.body.position.set(P.x, max(P.sit || P.y < -1 ? 1.3 : 1.95, BODY[1] + P.y + G.y.x), P.z);
    J.body.rotation.set(
      P.rx + G.rx.x + 0.006 * sh * sin(t * 83),
      P.ry,
      P.rz + G.rz.x + 0.008 * sh * sin(t * 71),
      'YXZ',
    );
    J.body.updateMatrix();
    M.copy(J.body.matrix).invert();
    q2.copy(J.body.quaternion).invert();
    J.head.position.copy(rest.head);
    J.head.rotation.set(P.nx + G.nx.x, P.ny, P.nz + G.nz.x + 0.01 * sh * sin(t * 97), 'YXZ');
    J.key.position.copy(rest.key);
    J.key.rotation.copy(keyRot);
    J.key.rotation.z = keyRot.z + t * 0.8 + G.key.x;
    for (const [n, s, i] of [
      ['L', 1, 1],
      ['R', -1, 0],
    ]) {
      const f = J['foot' + n],
        thigh = J['thigh' + n],
        g = (k) => P['f' + k + i];
      f.rotation.set(g('p'), s * g('w'), s * g('l'), P.sit ? 'ZXY' : 'YXZ');
      let low = 9;
      for (const [x, z, y = 0] of EDGE) low = min(low, v.set(x, y, z).applyQuaternion(f.quaternion).y);
      f.position.set(s * g('x'), P.sit ? max(g('y'), -low) : g('y') - min(0, low), g('z'));
      thigh.position.copy(rest['thigh' + n]);
      J['shin' + n].position.copy(rest['shin' + n]);
      hipAt.copy(thigh.position).applyMatrix4(J.body.matrix);
      w.set(0, ANKLE, 0).applyQuaternion(f.quaternion).add(f.position);
      u.subVectors(w, hipAt);
      const far = u.length(),
        most = (THIGH + SHIN) * 0.995;
      if (far > most) {
        u.multiplyScalar(most / far)
          .add(hipAt)
          .sub(w);
        f.position.add(u);
        w.add(u);
      }
      w.applyMatrix4(M);
      pole.set(s * 0.25, 0.35, 1).applyQuaternion(q2);
      reach(thigh, J['shin' + n], THIGH, SHIN, w, pole);
      const a = J['arm' + n],
        L = G.a[i];
      a.position.copy(rest['arm' + n]);
      a.quaternion.setFromUnitVectors(
        DOWN,
        v
          .set(s * (g2('dx', i) + L[0].x), g2('dy', i) + L[1].x + 0.02 * sh * sin(t * 90 + i), g2('dz', i) + L[2].x)
          .normalize(),
      );
      J['coil' + n].position.copy(rest['coil' + n]);
      J['coil' + n].quaternion.identity();
    }
    if (P.lost) {
      drop('coilL', P.goneL, 0);
      drop('coilR', P.goneR, 1);
    }
    for (const [i, n] of [
      [0, 'A'],
      [1, 'B'],
    ]) {
      me.lamps[i].visible = me.bulbs[i].visible = !!P.lamps;
      J['lamp' + n].position.set(i ? -LX : LX, 0, 0);
      const at = AT[1 - i],
        k = P.lamps ? ease((P.u - at) / 0.012) * (1 - ease((P.u - 0.97) / 0.03)) : 0;
      me.bulbs[i].material.emissiveIntensity = k * (2.2 + 0.8 * beat(P.u, at, at + 0.015, at + 0.02, at + 0.08));
      me.bulbs[i].material.color.setRGB(0.07 + 0.9 * k, 0.06 + 0.7 * k, 0.04 + 0.3 * k);
    }
    if (P.die > 0.3) burst((P.die - 0.3) * 2.2);
    spark(t);
    const F = P.F,
      face = me.face;
    face.express(F.mood, F.k);
    face.look?.(max(-1, min(1, F.look)), F.up);
    face.brow = F.brow;
    face.glow = F.glow;
    face.flash = clamp01(S.flash ?? 0);
    face.reduce = !!S.reduce;
    const flash = me.paint?.shared?.uFlash;
    if (flash) flash.value = clamp01(S.flash ?? 0) * (S.reduce ? 0.02 : 0.1);
    live.dizzy = P.dizzy;
    live.smoke = P.smoke;
  }
  const g2 = (n, i) => P[n + i];
  // From ball to ball; or, when it cannot, into himself.
  const tip = (o, n) =>
      o.set(0, -BALL, 0).applyMatrix4(M.multiplyMatrices(w4.copy(me.root.matrixWorld).invert(), J[n].matrixWorld)),
    w4 = new T.Matrix4();
  function spark(t) {
    const k = P.die > 0.3 ? 0 : P.bolt;
    const noL = J.coilL.userData.off,
      noR = J.coilR.userData.off,
      self = noL || noR || P.nip > 0.1,
      by = noL ? 0 : noR ? 1 : P.nipBy;
    me.bolt.visible = noL || noR ? !(noL && noR) && k > 0.9 : k > 0.05;
    if (!me.bolt.visible) return; // with one coil left the bolt goes into himself me.root.updateWorldMatrix(true, true); tip(ba, by ? 'coilL' : 'coilR'); if (self) { bb.set(by ? 0.4 : -0.4, 0.6, -0.9).applyMatrix4(M.multiplyMatrices(w4.copy(me.root.matrixWorld).invert(), J.body.matrixWorld)); } else tip(bb, P.nipBy ? 'coilR' : 'coilL');
    u.subVectors(bb, ba).normalize();
    ba.addScaledVector(u, 0.34);
    if (!self) bb.addScaledVector(u, -0.34);
    const n = floor(t * (S.reduce ? 4 : 17));
    me.bolt.lay(ba, bb, (0.034 + 0.034 * min(1.6, k)) * (S.reduce ? 0.8 : 1), n % 61);
  }
  const a0 = V(),
    LIE = [
      [V(3.4, 0.3, 2.2), Q(PI / 2, 0, 0.9)],
      [V(-3.2, 0.3, 2.6), Q(PI / 2, 0, -0.7)],
    ],
    AX = [V(0.7, 0.2, -0.6).normalize(), V(0.8, -0.2, 0.5).normalize()];
  function drop(n, s, i) {
    if (s <= 0) return;
    where(me.root, J[n], a0, q);
    const k = toss(v, a0, LIE[i][0], 0.6, 1.3, s);
    q1.setFromAxisAngle(AX[i], (1 - k) * TAU);
    floorOf.place(n, v, q.slerp(LIE[i][1], k).premultiply(q1), flying);
  }
  const bv = V(),
    bq = new T.Quaternion(),
    p0 = PIECES.map(() => [V(), new T.Quaternion()]);
  function burst(s) {
    PIECES.forEach(([n], i) => where(me.root, J[n], ...p0[i]));
    PIECES.forEach(([n, , turn, tall], i) => {
      const [at, tq] = p0[i],
        k = toss(bv, at, HOMES[i], 0.6 + (i % 4) * 0.1, tall, s);
      bq.setFromAxisAngle(w.set(sin(i * 2.4), 0.3, cos(i * 2.4)).normalize(), (1 - k) * TAU * (i > 3 ? 1 : 0));
      floorOf.place(n, bv, tq.slerp(Q(...turn), k).premultiply(bq), flying);
    });
  }

  const KEEP = new Set(['t', 'calm', 'lost', 'goneL', 'goneR', 'lamps', 'die', 'u', 'nip', 'nipBy', 'bolt', 'sit']);
  function pose(s) {
    S = s;
    clock.value = s.time ?? 0;
    const { time: t = 0, phase: k = 'idle' } = s,
      old = P,
      id = k + (s.extra?.act ?? '') + (s.mode ?? '');
    aim(s);
    if (id !== wasK || t < wasT) {
      from =
        k !== 'strike' &&
        k !== 'die' &&
        t >= wasT &&
        t - wasT < 0.12 &&
        !old.die &&
        old.lost === P.lost &&
        old.lamps === P.lamps
          ? old
          : null;
      if (from) from.turn -= round((from.turn - P.turn) / TAU) * TAU;
      start = t;
    }
    wasK = id;
    wasT = t;
    const left = from ? 1 - ease((t - start) / 0.18) : 0;
    if (left > 0)
      for (const n in P) if (typeof P[n] === 'number' && !KEEP.has(n)) P[n] = mix(P[n], from[n] ?? P[n], left);
    apply();
  }

  // ---- time passes
  const cues = {},
    cue = (n, c) => {
      const r = c && !cues[n];
      cues[n] = c;
      return r;
    },
    was = V(),
    vel = V(),
    acc = V(),
    top = V(),
    rootWas = V(),
    turned = new T.Quaternion();
  let seen = 0,
    grind = 0;
  function tick(dt, camera) {
    if (dt > 0) {
      dt = min(dt, 0.1);
      const size = me.root.scale.x || 1,
        k = P.calm,
        fx = me.fx;
      v.copy(me.root.position).divideScalar(size);
      if (seen) {
        const dx = v.x - rootWas.x,
          dz = v.z - rootWas.z,
          go = hypot(dx, dz);
        if (go > 1e-4 && go < 2) way += dx * sin(me.root.rotation.y) + dz * cos(me.root.rotation.y);
        else way += SPEED * (S.move ?? 0) * dt;
      }
      rootWas.copy(v);
      J.body.updateWorldMatrix(true, false);
      top.setFromMatrixPosition(J.body.matrixWorld).divideScalar(size);
      J.body.getWorldQuaternion(turned).invert();
      acc.set(0, 0, 0);
      if (seen && top.distanceTo(was) < 40 * dt + 0.3) {
        acc.copy(top).sub(was).divideScalar(dt);
        v.copy(acc);
        acc
          .sub(vel)
          .divideScalar(max(dt, 1 / 60))
          .clampLength(0, 120);
        if (seen < 2) acc.set(0, 0, 0);
        vel.copy(v);
        seen = 2;
      } else {
        vel.set(0, 0, 0);
        seen = 1;
      }
      was.copy(top);
      const a = acc.applyQuaternion(turned).multiplyScalar(k);
      run(G.rx, dt, P.rx, -a.z * 0.05);
      run(G.rz, dt, P.rz, a.x * 0.05);
      run(G.y, dt, P.y);
      run(G.nx, dt, 0, -a.z * 0.05 + a.y * 0.02);
      run(G.nz, dt, 0, a.x * 0.05);
      run(G.key, dt, 0, a.z * 0.2);
      for (const i of [0, 1])
        ARMS.forEach((n, j) =>
          run(G.a[i][j], dt, P[n + i], j === 1 ? -a.y * 0.14 : j === 0 ? -(i ? 1 : -1) * a.x * 0.1 : -a.z * 0.1),
        );
      // Sounds you can see: steel on the floor, copper with nowhere to go.
      const ph = S.phase,
        big = S.mode !== 'glide',
        p = S.p ?? 0,
        s = ph === 'strike' ? p * STRIKE : ph === 'recover' ? STRIKE + p * RECOVER : -1,
        foots = (i, n = 3, z = -1.2) =>
          fx?.emit('sparks', {
            on: J[i ? 'footL' : 'footR'],
            at: [0, 0.08, z],
            dir: [0, 0.5, -1],
            n,
            speed: 3,
            life: 0.35,
          });
      grind += dt;
      const grate = grind > 0.05;
      if (grate) grind = 0;
      if (big && s >= 0) {
        const w = speedAt(s);
        if (grate && w > 0.5) foots(0, 2, 0);
        if (cue('sweep' + floor(s / 0.42), ph === 'strike'))
          fx?.emit('slash', {
            on: J.all,
            at: [0, 1.7, 0],
            axis: [0, 1, 0],
            dir: [0, 0, 1],
            r: 3.3,
            sweep: 2.8,
            wide: 0.1,
          });
        if (grate && s > END - 0.72 && s < END - 0.1) foots(1, 6, 0);
        if (cue('halt', s > END - 0.08))
          fx?.emit('puff', { on: J.all, at: [0, 0.05, 0.3], n: 10, r: 0.26, speed: 2.2 });
      }
      if (!big && ph === 'strike' && grate) foots(0, 3);
      if (cue('plump', !big && ph === 'recover' && p * 3.6 > 0.46)) {
        fx?.emit('puff', { on: J.all, at: [0, 0.05, 0.2], n: 12, r: 0.32, speed: 2.8 });
        fx?.emit('clink', { on: J.body, at: [0, 1.6, 1.3], r: 0.8 });
        G.y.v -= 2;
        for (const L of G.a) L[1].v += 3;
      }
      if (cue('down', !big && ph === 'recover' && p * 3.6 > 2.46)) for (const i of [0, 1]) foots(i, 6);
      if (ph === 'act' && P.sit && cue('seat', p * 4.6 > 0.24)) {
        fx?.emit('puff', { on: J.all, at: [0, 0.05, -0.6], n: 12, r: 0.32, speed: 2.8 });
        G.nx.v += 2;
      }
      if (ph !== 'act') cues.seat = false;
      if (cue('nip', P.nip > 0.5)) {
        fx?.emit('sparks', { on: J.body, at: [0, 0.9, -1], n: 14, speed: 4 });
        G.rx.v -= 1.6;
        G.key.v += 9;
      }
      if (P.lost)
        for (const [n, i, g] of [
          ['coilL', 1, P.goneL],
          ['coilR', 0, P.goneR],
        ]) {
          if (cue('off' + n, g > 0 && g < 9)) {
            fx?.emit('clink', { on: J['arm' + (i ? 'L' : 'R')], at: [0, -1, 0], r: 0.7 });
            G.a[i][1].v += 3;
          }
          if (cue('land' + n, g > 0.6 && g < 9))
            fx?.emit('puff', { on: J.ground, at: LIE[1 - i][0].toArray(), n: 6, r: 0.26, speed: 2 });
        }
      if (P.lamps)
        for (const [i, at] of [
          [1, AT[1]],
          [0, AT[0]],
        ])
          if (cue('lamp' + i, P.u > at && P.u < at + 0.2))
            fx?.emit('sparks', { on: J[i ? 'lampA' : 'lampB'], at: [0, 2.3, 0], n: 10, speed: 2.4 });
      if ((P.k === 'panic' || P.lamps) && grate) foots(floor((S.time ?? 0) * 8) % 2, 2);
      if (S.move > 0.3 && ph === 'idle') {
        const u = (((way / STRIDE) % 1) + 1) % 1;
        for (const i of [0, 1]) {
          const qq = (u + i * 0.5) % 1;
          if (grate && qq > 0.06 && qq < 0.3) foots(i, 2, 0.2);
        }
      }
      if (cue('die', P.die > 0.3))
        fx?.emit('blast', { on: J.all, at: [0, 2.8, 0], r: 1.7, colors: ['red', 'yellow', 'blue', 'steel'] });
      const b = floor(((S.time ?? 0) + 1.3) / 3.4);
      if (b !== winks) {
        winks = b;
        if (S.phase === 'idle') me.face.blink?.();
      }
      apply();
    }
    me.face?.tick?.(dt);
  }
  pose(S);
  return {
    pose,
    tick,
    punch([x, , z], power = 1) {
      G.rx.v += 1.6 * z * power;
      G.rz.v -= 1.6 * x * power;
      G.y.v -= 1.5 * power;
      G.nx.v += 2 * z * power;
      G.nz.v -= 2 * x * power;
      for (const L of G.a) {
        L[0].v += 1.5 * x * power;
        L[1].v += 2 * power;
      }
    },
  };
}
