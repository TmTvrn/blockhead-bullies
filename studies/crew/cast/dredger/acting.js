// What the dredger does. aim() turns a state into plain numbers (P), apply() turns numbers and springs into joints: body, three legs on planted
// feet, turntable, jib and ram, the rope from drum to pulley to hook, and the pail, a true pendulum on whatever rope is out (tick()).
// Everything he does goes round `P.turn`, in whole steps of his feet: a foot that stands, stands.
import * as T from 'three';
import { ease, clamp01 } from '../../../../game/src/core/math.js';
import { PI, sin, cos, max, min, abs, beat, now, span } from '../../../../game/src/actors/kit/curves.js';
import { feel } from '../../../../game/src/actors/kit/feel.js';
import { SCALE } from '../../../bullies-v2/rig.js';
import { clock } from '../../kit/stuff.js';
import { weld } from '../../kit/weld.js';
import { V, mix, keys, ring, leg, world, burst, rehang } from '../../kit/acting/limbs.js';
import { springOf as spring, settle as run } from '../../kit/springs.js';
import {
  MID,
  HIPS,
  THIGH,
  SHIN,
  ANKLE,
  FEET,
  SLEW,
  PIVOT,
  JIB,
  WHEEL,
  WIRE,
  LUFF,
  SIDE,
  RAM,
  LUG,
  DRUM,
  HANG,
  EYE,
  DEEP,
  TUB,
} from './model.js';
const { exp, floor, hypot, atan2, sqrt } = Math,
  NONE = Object.freeze({}),
  TAU = 2 * PI,
  N = [0, 1, 2];
export const CARD = {
  name: 'Dredger',
  line: 'A tall, nervous waiter who carries everything with the greatest care and spills it all.',
  weapon:
    'Scoops a pail of slime, winds up in growing circles and lets it fly twice all the way round him. Then he bows, and only then he looks into the pail.',
  tool: 'Punch the eye off the hook while the pail is down: it drops. He fishes for it with the bare hook, catches it, and pulls until the rope tears.',
  helps: 'Whatever he carries he spills, so now he waters the flowers, and they stand up for him.',
  needs: ['slime'],
  size: [3.4, 3.2, 15],
};
export const WIND = 3.4,
  SWEEP = 2.3,
  SERVE = [1.7, 1.3],
  GONE = 8.0;
const act = (what, time) => [['act', time, { extra: { act: what } }]];
export const REEL = {
  'Round it goes!': [
    ['notice', 0.6],
    ['wind', WIND],
    ['strike', SWEEP],
    ['recover', 3.3],
  ],
  Serve: [
    ['wind', SERVE[0], { mode: 'serve' }],
    ['strike', SERVE[1], { mode: 'serve' }],
    ['recover', 2, { mode: 'serve' }],
  ],
  Walk: [['idle', 3, { move: 1 }]],
  Fidget: [['idle', 8.6, { calm: true }]],
  Laugh: [['laugh', 2]],
  Gasp: [['gasp', 0.8]],
  Panic: [['panic', 1.5]],
  Fume: [['fume', 1]],
  Punched: [['ouch', 0.45, { hit: 1 }]],
  Dizzy: [['stun', 2, { hit: 1 }]],
  Disarmed: act('disarmed', GONE),
  Surrender: act('surrender', 4),
  Helps: [...act('helps', 5), ...act('helps', 5)],
  'Knocked out': [['die', 2.6]],
};
// `sx` and `sz` of the pose count in the space of the boom: sz away from him, sx to its left. ROPE: from the wheel at the tip to the hook.
const ROPE = 1.0,
  FULL = 3.6,
  LEVEL = 0.74,
  CYCLE = 1.05,
  DUTY = 0.7,
  PACE = 0.85 / SCALE,
  G0 = 62,
  LONG = 7.5,
  SIZE = HANG + EYE + DEEP - 0.06,
  FLOOR = 0.05,
  OUT = PIVOT[2] + JIB * cos(LUFF),
  TIPX = sin(SIDE) * OUT,
  TIPZ = cos(SIDE) * OUT;
const PAILOFF = [TIPX + 1.15, 0, TIPZ + 0.35],
  HOOKOFF = [0.7, 0.29, 3.0],
  EYEAT = [PAILOFF[0], 0.38, PAILOFF[2] + 0.5]; // EYEAT: where the eye of the pail ends
const clicks = (u, n) => {
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  const i = floor(u * n),
    s = u * n - i,
    k = min(1, s / 0.45);
  return (i + k * k * (3 - 2 * k)) / n;
};

export function makeActing(me) {
  weld(me);
  const J = me.joints,
    root = me.root,
    live = (me.live = { dizzy: 0 });
  const fresh = () => {
    const o = {
      x: 0,
      y: 0,
      z: 0,
      rx: 0,
      ry: 0,
      rz: 0,
      turn: 0,
      slew: SIDE,
      luff: LUFF,
      L: ROPE,
      sx: 0,
      sz: 0,
      tip: 0,
      twist: 0,
      level: LEVEL,
      bend: 0,
      hide: 0,
      sink: 0,
      fall: 0,
      loose: 1,
      squeeze: 0,
      grab: 0,
      missed: 0,
      tug: 0,
      pour: 0,
      q: 0,
      luff0: 0,
    };
    for (const i of N) o['x' + i] = o['y' + i] = o['z' + i] = o['p' + i] = o['q' + i] = 0;
    return o;
  };
  // `spot`: where slime lies, `blob` at `at`. `under`: both are counted from the point under the tip of the boom, `at` from the tip itself.
  const calmStuff = () => ({
    blob: 0,
    at: [0, 0, 0],
    long: 1,
    splat: 0,
    spot: [0, 0, 0],
    under: true,
    pail: 0,
    hook: 0,
    garden: false,
    stream: 0,
    boom: -1,
  });
  let slack = 0,
    P = fresh(),
    L = calmStuff(),
    F = {},
    from = null,
    start = -9,
    wasK = '',
    wasT = -9,
    S = { time: 0, phase: 'idle', p: 0 },
    prev = { what: '', p: 0 },
    speed = null,
    winks = 0,
    since = 0; // since: when what he does now began
  const G = {
      rx: spring(9, 0.2, 0.3, 0.14),
      rz: spring(9, 0.2, 0.3, 0.14),
      y: spring(14, 0.2, 0, 0.2),
      jib: spring(21, 0.13, 0.25, 0.12),
      key: spring(40, 0.16, 0.6, 0.5),
      juiceX: spring(11, 0.12, 0, 0.36),
      juiceZ: spring(11, 0.12, 0, 0.36),
    },
    swing = { x: 0, z: 0, vx: 0, vz: 0, L: ROPE };
  const foot = (i, x, y, z, pitch = 0) => {
    P['x' + i] = x;
    P['y' + i] = max(0, y);
    P['z' + i] = z;
    P['p' + i] = pitch;
  };
  // A foot that goes somewhere goes there through the air: 0..1 from time a on, for d seconds.
  const step = (i, q, a, d, high) => {
    const u = clamp01((q - a) / d);
    P['y' + i] = max(P['y' + i], high * sin(PI * u));
    return ease(u);
  };

  // One leg at a time, like something that has been told not to wake anybody.
  function walk(t, m) {
    if (m < 0.01) return;
    const v = speed ?? m * PACE,
      reach = min(0.8, (v * DUTY * CYCLE) / 2),
      up = min(1, m * 1.3),
      c = t / CYCLE;
    for (const i of N) {
      const u = (((c + [0, 0.667, 0.333][i]) % 1) + 1) % 1;
      if (u < DUTY) foot(i, 0, 0, reach * (1 - (2 * u) / DUTY), 0.34 * ease((u / DUTY - 0.8) / 0.2) * up);
      else {
        const s = (u - DUTY) / (1 - DUTY);
        foot(
          i,
          0,
          0.72 * sin(PI * s) ** 0.8 * up,
          reach * (-1 + 2 * ease(s)),
          (0.34 * (1 - ease(s / 0.4)) - 0.3 * sin(PI * s)) * up,
        );
      }
    }
    const q = c * TAU;
    P.x = 0.14 * up * sin(q + 0.5);
    P.rz = -0.05 * up * sin(q + 0.2);
    P.y -= 0.06 * up + 0.06 * up * cos(3 * q);
    P.rx += 0.03 * up;
    P.ry = 0.07 * up * sin(q);
    P.luff += 0.03 * up * sin(3 * q);
    P.L -= 0.12 * up;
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
    L = calmStuff();
    extra = extra ?? NONE;
    F = { mood: 'idle', look: 0, up: 0, brow: 0.25, glow: 0 };
    live.dizzy = 0;
    const calm = reduce ? 0.35 : 1,
      b = sin(t * 2.1) * calm;
    P.y = 0.04 * b;
    P.x = 0.05 * sin(t * 1.05) * calm;
    P.rz = -0.016 * sin(t * 1.05) * calm;
    P.rx = 0.02 + 0.012 * sin(t * 2.1 - 0.7) * calm;
    P.luff += 0.012 * sin(t * 2.1 - 1) * calm;
    if (extra.broken) lost();
    walk(t, m);
    const f = feel(t, k, p, { extra, reduce, yaw }, 8),
      serve = mode === 'serve';
    if (k === 'wind') serve ? draw(p * SERVE[0], t, calm) : scoop(p * WIND, t, calm);
    else if (k === 'strike') serve ? dish(p * SERVE[1], t, calm) : sweep(p * SWEEP, t, calm);
    else if (k === 'recover') again(p, serve, t, calm);
    else if (k === 'act')
      (extra.act === 'surrender'
        ? surrender
        : extra.act === 'helps'
          ? helps
          : extra.act === 'disarmed'
            ? disarmed
            : strut)(p, t, calm);
    else if (k === 'die') fold(p, t, calm);
    else if (k === 'stun') dizzy(p, t, calm);
    else if (f.mood) emote(k, p, t, f, calm);
    else if (k === 'idle' && extra.calm && !extra.broken && m < 0.05) fidget(t, calm);
    if (k === 'idle' && flash > 0.42) F.mood = 'stun';
    if (k === 'idle' || k === 'recover') P.rx -= 0.14 * clamp01(flash);
    P.t = t;
    P.calm = calm;
  }
  const lost = () => {
    L.pail = L.hook = 9;
    P.L = 0.3;
    P.level = 0;
    P.loose = 0;
  };
  // Weight on the legs that stand while one is in the air.
  const lean = (dx, dz) => {
    P.x += dx;
    P.z += dz;
  };
  // He leans away from the pail (k > 0) or hangs after it.
  const against = (k, far) => {
    const c = cos(P.slew),
      s = sin(P.slew),
      x = P.sz * s + P.sx * c,
      z = P.sz * c - P.sx * s,
      l = hypot(x, z) || 1;
    P.rx -= (k * z) / l;
    P.rz += (k * x) / l;
    lean((-far * x) / l, (-far * z) / l);
    return atan2(x, z);
  };

  // ---- down into the puddle, tip, fill, up again without a drop, and then round and round and wider
  function scoop(q, t, calm) {
    const low = keys(q, [
        [0, 0],
        [0.42, 1],
        [0.86, 1],
        [1.34, 0],
      ]),
      dip = beat(q, 0.4, 0.56, 0.7, 0.92),
      up = clicks((q - 0.86) / 0.58, 5),
      u = clamp01((q - 1.5) / 1.9),
      big = u * u;
    P.L =
      q < 0.86
        ? keys(q, [
            [0, ROPE],
            [0.4, FULL, 'i'],
            [0.86, FULL],
          ])
        : mix(3.05, ROPE - 0.15, up) + 0.35 * big;
    P.y += -0.42 * low - 0.35 * big;
    P.luff =
      LUFF -
      0.12 * low +
      0.04 * big +
      0.03 * beat((((q - 0.86) * 5) / 0.58) % 1, 0, 0.2, 0.3, 0.9) * (q > 0.86 && q < 1.44);
    P.tip = 0.85 * dip;
    P.level = q < 0.5 ? mix(LEVEL, 0.18, ease(q / 0.4)) : mix(0.18, 0.95, ease((q - 0.5) / 0.3));
    P.slew = SIDE + 0.25 * low;
    P.ry = 0.22 * low;
    P.rz -= 0.1 * low;
    P.rx += 0.1 * low - 0.04 * up * (1 - u);
    L.splat =
      0.95 *
      keys(q, [
        [0.1, 0],
        [0.4, 1],
        [0.7, 1],
        [1.2, 0],
      ]);
    // Nothing spilled. He cannot believe it himself.
    const az = TAU * 2 * u ** 1.35,
      wide = 0.08 * ease(u / 0.15) + 0.44 * big;
    P.sx = wide * sin(az);
    P.sz = wide * cos(az) * (cos(az) < 0 ? 0.12 : 1);
    P.slew += 0.26 * sin(az) * u;
    // He leans against it, and one foot after the other gets light.
    const w = u > 0 ? against(0.02 * ease(u / 0.1) + 0.13 * u, 0.3 * u) : 0;
    for (const i of N) {
      const at = atan2(FEET[i][0], FEET[i][1]),
        light = max(0, cos(w - at - PI)) ** 3 * u;
      P['y' + i] = 0.26 * light;
      P['p' + i] = 0.2 * light;
    }
    F.mood = q < 0.4 ? 'idle' : q < 0.9 ? 'grit' : q < 1.4 ? 'shock' : q < 1.66 ? 'smug' : u < 0.55 ? 'grit' : 'manic';
    F.up = q < 0.9 ? -0.7 * low : -0.3 * (1 - u);
    F.look = 0.9 * low + 0.7 * (0.5 + 0.5 * sin(az)) * ease(u / 0.1);
    F.brow = 0.5 * (1 - u) - 0.6 * u;
    F.glow = 0.7 * u;
  }
  // The pail goes round him twice. He stays where he is, as a waiter must: his eyes go round with it, he ducks when it comes past his nose, and the leg on the far side gets light.
  function sweep(s, t, calm) {
    const all = keys(s, [
        [0, 0],
        [1.72, 1, 'o'],
        [2.3, 1],
      ]),
      out = keys(s, [
        [0, 0.52],
        [0.16, 0.66],
        [0.95, 0.62],
        [1.9, 0.1],
      ]),
      lag = 0.34 * (1 - all),
      low = keys(s, [
        [0, 1],
        [0.12, 1.3],
        [0.9, 1.1],
        [1.8, 0],
      ]),
      stop = ring(s - 1.7, 1.3, 3);
    P.slew = SIDE + 2 * TAU * all;
    P.sx = -out * sin(lag) + 0.22 * stop;
    P.sz = out * cos(lag);
    P.L = keys(s, [
      [0, ROPE + 0.2],
      [0.18, ROPE + 0.5],
      [1.0, ROPE + 0.4],
      [2.0, ROPE],
    ]);
    P.luff = LUFF + 0.04;
    P.level = keys(s, [
      [0, 0.95],
      [0.12, 0.85],
      [1.3, 0.22],
    ]);
    L.stream = beat(s, 0.03, 0.12, 0.95, 1.5);
    const hold = keys(s, [
        [0, 1],
        [0.3, 1.25],
        [1.3, 1],
        [1.9, 0],
      ]),
      w = against(0.17 * hold, 0.42 * hold),
      nose = max(0, cos(P.slew)) ** 5 * (all < 0.97),
      duck = nose * ease(s / 0.1) * (1 - ease((s - 1.5) / 0.3));
    P.y += -0.35 * low - 0.3 * duck;
    P.rx -= 0.1 * duck;
    P.fix = 1;
    P.ry = 0.34 * sin(P.slew - 0.5) * (1 - ease((s - 1.6) / 0.5));
    for (const i of N) {
      const light = max(0, cos(w - atan2(FEET[i][0], FEET[i][1]) - PI)) ** 2 * min(1, hold);
      P['y' + i] = 0.5 * light;
      P['p' + i] = 0.3 * light;
    }
    F.mood = s < 0.35 ? 'manic' : s < 1.75 ? (duck > 0.35 ? 'stun' : 'shock') : 'smug';
    F.glow = 0.7 * (1 - ease(s / 0.6));
    F.brow = 0.6 * ease((s - 0.4) / 0.2);
    F.look = 0.95 * sin(P.slew);
    F.up = 0.4 * cos(P.slew);
  }
  function again(p, serve, t, calm) {
    // Served. He bows, eyes shut. Then the pail comes round before his nose: empty. One drop is left.
    const bow = serve ? 0 : beat(p, 0.03, 0.12, 0.17, 0.26),
      proud = serve ? 0 : beat(p, 0, 0.04, 0.24, 0.32),
      look = beat(p, 0.26, 0.42, 0.72, 0.92),
      shake = beat(p, 0.46, 0.49, 0.56, 0.6);
    P.sx = 0.25 * ring(p, 2.2, 5);
    P.y += 0.12 * proud - 0.42 * bow;
    P.rx += 0.3 * bow - 0.08 * proud;
    P.z -= 0.35 * bow;
    P.L -= 0.5 * proud;
    P.luff += 0.1 * proud;
    P.y2 = 0.45 * bow;
    P.p2 = 0.5 * bow;
    P.slew = SIDE - 0.62 * look;
    P.L -= 0.35 * look;
    P.luff += 0.12 * look;
    P.ry = 0.34 * look;
    P.tip = 1.6 * beat(p, 0.44, 0.52, 0.62, 0.74) + 0.18 * shake * sin(p * 190);
    P.level = keys(p, [
      [0, 0.22],
      [0.44, 0.2],
      [0.48, 0.05],
      [0.72, 0.06],
      [1, LEVEL],
    ]);
    P.rx += 0.08 * look;
    P.y -= 0.1 * look;
    // He goes right down to it, knees apart, and hangs his face over the empty pail: a bully half as high as before, who sees nothing but the bottom of it.
    if (!serve) {
      const deep = beat(p, 0.28, 0.4, 0.78, 0.94);
      P.y -= 0.62 * deep;
      P.rx += 0.34 * deep;
      P.bend = 1.0 * deep;
      P.slew -= 0.2 * deep;
      P.L -= 0.25 * deep;
      P.x0 = -0.4 * step(0, p, 0.27, 0.07, 0.3) * (1 - step(0, p, 0.88, 0.05, 0.3));
      P.x1 = 0.4 * step(1, p, 0.31, 0.07, 0.3) * (1 - step(1, p, 0.93, 0.05, 0.3));
      P.ry += 0.12 * deep;
      P.rz += 0.05 * sin(p * 60) * deep * calm;
    }
    if (p > 0.6 && p < 0.74) {
      const u = (p - 0.6) / 0.13;
      L.blob = u < 1 ? 0.36 : 0;
      L.at = [0, -3.4 - 3.3 * min(1, u) ** 2, 0.7];
      L.long = 1.4;
    }
    L.splat = 0.3 * beat(p, 0.72, 0.75, 0.86, 0.98);
    L.spot = [0, 0, 0.7];
    F.mood =
      p < 0.27
        ? serve
          ? 'dazed'
          : bow > 0.4
            ? 'blink'
            : 'smug'
        : p < 0.42
          ? 'idle'
          : p < 0.72
            ? 'shock'
            : p < 0.9
              ? 'dazed'
              : 'idle';
    F.up = -0.3 * look;
    F.look = 0.7 * look;
    F.brow = 0.9 * look + 0.25;
  }
  // ---- the short way, underarm: back beside him, and into your face
  const BESIDE = 1.57;
  function draw(q, t, calm) {
    const back = keys(q, [
        [0, 0],
        [0.4, 0.45],
        [0.72, -0.25],
        [1.15, 1],
        [1.7, 1],
      ]),
      on = ease(q / 0.4),
      hold = ease((q - 1.15) / 0.2);
    P.slew = mix(SIDE, BESIDE, on) + 0.18 * back;
    P.sx = 0.52 * back;
    P.sz = 0.06 * on;
    P.L = ROPE + 0.25 * on;
    P.z = -0.28 * back;
    P.rx += -0.1 * back;
    P.ry = 0.3 * back;
    P.luff = LUFF + 0.05 * on;
    P.level = mix(LEVEL, 0.8, on);
    P.p0 = 0.25 * max(0, back);
    P.rz += 0.012 * hold * sin(t * 42) * calm;
    F.mood = q < 0.4 ? 'idle' : q < 1.15 ? 'grit' : 'wink';
    F.brow = -0.4 * on;
    F.glow = 0.6 * max(0, back);
  }
  const BLOB = [1.0, 0.2, 5.9];
  function dish(s, t, calm) {
    P.sx = keys(s, [
      [0, 0.52],
      [0.26, -0.66, 'i'],
      [0.36, -0.76, 'o'],
      [0.86, 0.26],
      [1.3, -0.06],
    ]);
    P.sz = 0.06;
    P.L = keys(s, [
      [0, ROPE + 0.25],
      [0.3, ROPE + 0.3],
      [1.1, ROPE],
    ]);
    const go = beat(s, 0.03, 0.24, 0.36, 0.8),
      wound = 1 - ease(s / 0.18),
      late = ease((s - 0.7) / 0.5);
    P.slew = mix(BESIDE + 0.18 * wound - 0.2 * go, SIDE, late);
    P.z = -0.28 * wound + 0.4 * go;
    P.rx += -0.1 * wound + 0.16 * go;
    P.ry = 0.3 * wound - 0.22 * go;
    P.y += -0.22 * go;
    P.luff = LUFF + 0.05 - 0.05 * late;
    P.p2 = 0.4 * go;
    P.y2 = 0.3 * go;
    P.p0 = 0.25 * wound;
    P.level = keys(s, [
      [0, 0.8],
      [0.22, 0.72],
      [0.34, 0.2],
    ]);
    L.stream = beat(s, 0.12, 0.2, 0.3, 0.55);
    const u = s - 0.27,
      T0 = 0.62;
    if (u > 0) {
      const a = [3.5, 2.9, 3.6],
        b = BLOB,
        k = min(1, u / T0);
      L.under = false;
      L.blob = u < T0 ? 1.25 * min(1, 0.4 + u * 6) : 0;
      L.at = [mix(a[0], b[0], k), max(0.5, a[1] + (b[1] - a[1]) * k + 4 * k * (1 - k) * 1.7), mix(a[2], b[2], k)];
      L.long = 1.2;
      L.spot = [b[0], 0, b[2]];
      L.splat = 0.95 * ease((u - T0) / 0.1) * (1 - ease((s - 1.12) / 0.18));
    }
    F.mood = s < 0.1 ? 'grit' : s < 0.9 ? 'manic' : 'smug';
    F.glow = 0.7 * (1 - ease(s));
    F.up = 0.3 * go;
  }

  // ---- feelings
  function emote(k, p, t, f, calm) {
    F.mood = f.mood;
    P.rx += f.lean * 0.55;
    P.rz += f.roll * 0.7;
    P.ry += f.look;
    F.look = f.look;
    P.y -= f.squash * 1.4;
    if (k === 'laugh') {
      // The pail goes up and down like a yo-yo and he knocks his knees.
      const on = ease(p / 0.1) * (1 - ease((p - 0.9) / 0.1)),
        h = abs(sin(t * 8));
      P.L = ROPE + (0.25 - 0.8 * h) * on;
      P.y += (-0.28 + 0.26 * h * calm) * on;
      P.bend = (1.15 - 0.55 * h) * on;
      for (const i of [0, 1])
        P['x' + i] =
          (i ? -0.42 : 0.42) * step(i, p, 0.0 + i * 0.07, 0.08, 0.3) * (1 - step(i, p, 0.84 + i * 0.07, 0.08, 0.3));
      P.tip = 0.12 * sin(t * 16) * on;
      F.up = 0.4 * f.back;
      if (p > 0.55 && p < 0.75) {
        const u = (p - 0.55) / 0.2;
        L.blob = 0.28;
        L.at = [0.4, -2.4 - 3.8 * u * u, 0.9];
      }
      L.splat = 0.28 * beat(p, 0.74, 0.77, 0.9, 1);
      L.spot = [0.4, 0, 0.9];
    } else if (k === 'notice') {
      const up = beat(p, 0.03, 0.2, 0.55, 0.95);
      P.y += 0.3 * up;
      P.L = ROPE - 0.4 * up;
      for (const i of N) P['p' + i] = 0.4 * up;
      P.luff += 0.16 * up;
    } else if (k === 'gasp') {
      const up = beat(p, 0, 0.12, 0.6, 1),
        h = clamp01((p - 0.06) / 0.62);
      P.y += 0.28 * up;
      P.L = ROPE + 0.35 * up + 0.12 * ring(p - 0.12, 4, 6);
      P.luff += 0.1 * up;
      for (const i of N) P['p' + i] = 0.5 * up;
      P.loose = 0.25;
      P.level = LEVEL - 0.3 * (h > 0 && h < 1);
      if (h > 0 && h < 1) {
        L.blob = 1.05;
        L.at = [0, -P.L - 2.2 + 4 * h * (1 - h) * 2.1, 1.0 * sin(PI * h) * 0.6];
        L.long = 1.15;
      }
      F.up = 0.8 * up;
    } else if (k === 'panic') {
      const on = beat(p, 0, 0.08, 0.9, 1);
      P.L = ROPE - 0.65 * on;
      for (const i of N) {
        const s = sin(t * 27 + i * 2.1);
        foot(i, 0, 0.42 * max(0, s) * on * calm, 0, 0.3 * max(0, s) * on);
      }
      P.y += 0.08 * on;
      P.slew = SIDE + 0.35 * sin(t * 6) * on;
      P.sx = 0.14 * sin(t * 13) * on;
    } else if (k === 'fume') {
      const up = max(0, f.hop) * 1.8;
      P.y += up * 0.5;
      P.y0 = up * 1.4;
      P.p0 = 0.2 * up;
      P.x += 0.2 * min(1, up * 2);
      P.L = ROPE - 0.4 * up;
      F.brow = -1;
      F.glow = 0.3;
    } else if (k === 'ouch') {
      P.bend = 0.4 * f.squash;
      P.x -= f.roll * 0.9;
      P.z += f.lean * 0.6;
      P.slew = SIDE - f.roll * 0.8;
      P.y1 = 0.4 * beat(p, 0, 0.15, 0.3, 0.7) * (f.roll > 0);
      P.y0 = 0.4 * beat(p, 0, 0.15, 0.3, 0.7) * (f.roll <= 0);
    }
  }
  // Knees like noodles, and the crane goes looking for the way home.
  function dizzy(p, t, calm) {
    const on = ease(p / 0.08) * (1 - ease((p - 0.84) / 0.15)),
      u = p * 2,
      a = u * 5.4,
      hit = beat(p, 0, 0.03, 0.05, 0.2);
    P.x = 0.5 * sin(a) * on;
    P.z = 0.32 * cos(a) * on;
    P.y += (-0.32 - 0.14 * sin(2 * a)) * on;
    P.rz = -0.17 * sin(a + 0.5) * on * calm;
    P.rx = 0.13 * cos(a + 0.5) * on * calm - 0.22 * hit;
    P.slew = SIDE + TAU * ease(p / 0.92);
    P.L = ROPE - 0.35 * on;
    P.luff = LUFF + 0.1 * on;
    P.sz = 0.36 * on;
    P.bend = 0.9 * sin(a * 2) * on;
    F.mood = p < 0.32 ? 'stun' : 'dazed';
    F.look = sin(a) * on;
    F.up = cos(a) * on;
    live.dizzy = on;
  }
  function fidget(t, calm) {
    const taste = now(t - since, 8.6, 3.2, 0.7),
      stork = now(t - since, 8.6, 3, 4.9);
    if (taste >= 0) {
      // Under his nose with it. Is it warm, is it green, is it full? It is. He bows.
      const on = span(taste, 0.16, 0.66, 0.14),
        sniff = on * max(0, sin(taste * 60)) ** 2 * (taste > 0.26 && taste < 0.52),
        bow = beat(taste, 0.7, 0.8, 0.86, 0.98);
      P.slew = SIDE - 0.62 * on;
      P.L = ROPE - 0.45 * clicks((taste - 0.06) / 0.18, 4) * (1 - ease((taste - 0.6) / 0.14));
      P.luff = LUFF + 0.1 * on;
      P.ry = 0.42 * on;
      P.rx += 0.1 * on - 0.03 * sniff + 0.24 * bow;
      P.z += -0.2 * bow;
      P.y += -0.08 * on - 0.2 * bow;
      P.rz += -0.05 * on;
      F.mood = taste < 0.3 ? 'idle' : taste < 0.54 ? (sniff > 0.3 ? 'sniff' : 'sleepy') : 'smug';
      F.look = 0.5 * on;
      F.up = -0.5 * on - 0.5 * bow;
      F.brow = 0.6 * on;
    } else if (stork >= 0) {
      // Something on his shoe. He lifts it, he shakes it, and he should not have.
      const on = span(stork, 0.12, 0.74, 0.12),
        shake = beat(stork, 0.26, 0.3, 0.42, 0.46),
        tilt = beat(stork, 0.44, 0.56, 0.62, 0.76);
      foot(
        0,
        -0.2 * on - 0.25 * tilt,
        0.95 * on + 0.25 * tilt,
        0.55 * on + 0.12 * shake * sin(stork * 150),
        -0.35 * on + 0.35 * shake * sin(stork * 150),
      );
      lean(0.5 * on - 0.25 * tilt, -0.25 * on);
      P.rz += -0.05 * on + 0.2 * tilt - 0.05 * tilt * sin(stork * 60);
      P.rx += 0.1 * on - 0.1 * tilt;
      P.slew = SIDE + 0.55 * tilt;
      P.L -= 0.3 * on;
      P.luff += 0.1 * tilt;
      F.look = -0.8 * on + 0.8 * tilt;
      F.up = -0.9 * on * (1 - tilt);
      F.mood = tilt > 0.25 ? 'shock' : stork > 0.76 ? 'smug' : shake > 0.1 ? 'grit' : 'idle';
      F.brow = 0.5;
    }
  }
  function strut(p) {
    const s = p * TAU;
    for (const i of N) {
      const u = max(0, sin(s + (i * TAU) / 3));
      foot(i, 0, 0.6 * u, 0, -0.2 * u);
    }
    P.rz = 0.05 * sin(s);
    P.x = 0.12 * sin(s + 0.5);
    F.mood = 'smug';
  }

  // ---- the pail falls. A good waiter picks up what he drops: he fishes for it with the bare hook, misses, catches it, and pulls until the rope has had enough.
  const TEAR = 6.15;
  function disarmed(p, t, calm) {
    const q = p * GONE,
      jolt = beat(q, 0, 0.06, 0.1, 0.6),
      see = beat(q, 0.35, 0.6, 1.2, 1.5),
      tall = beat(q, 1.45, 1.7, 1.85, 2.1),
      miss = keys(q, [
        [2.0, 0],
        [2.6, 1],
        [2.85, 1],
        [3.15, 0],
      ]),
      got =
        q < TEAR
          ? keys(q, [
              [3.45, 0],
              [3.95, 1, 'o'],
            ])
          : 0,
      check = beat(q, 2.95, 3.12, 3.3, 3.5),
      last = q < TEAR ? ease((q - 5.45) / 0.35) : 0,
      down = max(miss, got);
    const tug = 0.45 * beat(q, 4.2, 4.34, 4.42, 4.7) + 0.7 * beat(q, 4.8, 4.94, 5.04, 5.35) + last;
    L.pail = max(0.001, q);
    P.level = keys(q, [
      [0, LEVEL],
      [0.34, 0.45],
      [0.6, 0.02],
    ]);
    P.y += 0.32 * jolt + 0.2 * tall - 0.15 * see;
    P.luff = LUFF + 0.22 * jolt - 0.06 * see + 0.1 * tall;
    P.L =
      keys(q, [
        [0, ROPE],
        [0.12, ROPE - 0.6, 'o'],
        [0.5, ROPE],
        [2.0, ROPE],
      ]) -
      0.5 * check;
    P.rx += 0.1 * see - 0.1 * tall;
    P.rz += -0.12 * jolt - 0.06 * see;
    P.ry = 0.5 * see;
    P.sz = 0.4 * ring(q, 1.5, 2.6);
    P.grab = down;
    P.missed = q < 3.3 ? 1 : 0;
    P.tug = tug;
    // Careful on the way down; then his whole weight goes into it, one step deeper each time, heels in the ground, and the boom bends.
    P.slew = SIDE + 0.12 * down - 0.5 * check;
    P.luff += 0.12 * check - 0.05 * down - 0.26 * tug;
    P.ry += 0.32 * down + 0.2 * check;
    P.rx += 0.12 * down * (1 - min(1, tug)) - 0.24 * tug + 0.012 * last * sin(t * 57) * calm;
    P.rz += 0.16 * tug + 0.014 * last * sin(t * 63) * calm;
    P.y += -0.12 * down - 0.42 * tug;
    lean(-0.4 * tug, -0.45 * tug);
    for (const i of [0, 1]) P['p' + i] = -0.3 * min(1, tug);
    P.loose = 1 - down;
    // The rope tears, the drum swallows it, the hook stays where it falls, and he sits down.
    if (q > TEAR) {
      const w = q - TEAR;
      L.hook = w;
      P.L = keys(w, [
        [0, 2.2],
        [0.4, 0.3, 'i'],
      ]);
      const sit = ease((w - 0.1) / 0.25),
        back = beat(w, -0.01, 0.12, 0.3, 0.75);
      P.y += -0.75 * sit - 0.16 * ring(w - 0.38, 2, 4);
      P.bend = 0.5 * sit;
      P.rx += 0.1 * sit - 0.34 * back;
      P.z -= 0.55 * back;
      P.y0 = 0.5 * beat(w, 0, 0.12, 0.2, 0.42);
      P.y1 = 0.7 * beat(w, 0.02, 0.16, 0.24, 0.5);
      P.p0 = -0.3 * back;
      P.p1 = -0.4 * back;
      P.luff += 0.3 * beat(w, 0, 0.08, 0.14, 0.5) - 0.2 * ease((w - 0.35) / 0.8) + 0.1 * ring(w - 0.4, 3, 4);
      F.up = -0.6 * sit;
      P.loose = 0;
    }
    L.under = false;
    L.spot = [PAILOFF[0] + 0.2, 0, PAILOFF[2] + 1.3];
    L.splat = 1.0 * ease((q - 0.4) / 0.35);
    F.mood =
      q < 0.25
        ? 'stun'
        : q < 1.4
          ? 'shock'
          : q < 2.05
            ? 'smug'
            : q < 2.6
              ? 'grit'
              : q < 2.95
                ? 'stun'
                : q < 3.5
                  ? 'dazed'
                  : q < 3.95
                    ? 'grit'
                    : q < 4.2
                      ? 'haha'
                      : q < TEAR
                        ? tug > 0.25
                          ? 'grit'
                          : 'dazed'
                        : q < TEAR + 0.5
                          ? 'shock'
                          : 'dazed';
    F.look = 0.8 * max(see, down) + 0.5 * check;
    if (q < TEAR) F.up = -0.6 * max(see, down);
    F.brow = q > 3.95 && q < TEAR ? -0.7 * tug : 0.8 * max(see, check, q > TEAR);
    F.glow = 0.3 * last;
  }
  // Three legs have one to spare: he crouches on two and holds the third boot across his eyes.
  function surrender(p, t, calm) {
    const q = p * 4;
    lost();
    const small = keys(q, [
        [0, 0.4],
        [0.3, 1, 'o'],
        [3.0, 1],
        [3.9, 0.35],
      ]),
      held = keys(q, [
        [0, 0],
        [0.34, 1, 'o'],
        [3.05, 1],
        [3.75, 0],
      ]),
      peek = beat(q, 1.5, 1.8, 2.0, 2.1),
      open = ease((q - 2.5) / 0.45),
      low = ease((q - 3.1) / 0.7),
      bouts = (x) =>
        (beat(x, 0.45, 0.52, 0.8, 0.88) + beat(x, 1.06, 1.12, 1.3, 1.38) + 0.7 * beat(x, 2.15, 2.2, 2.34, 2.42)) * calm,
      bout = bouts(q),
      late = bouts(q - 0.04);
    P.y = -1.0 * small;
    P.z = -0.25 * small;
    P.x = -0.55 * held;
    P.rx = 0.02 - 0.05 * small;
    P.rz = 0.04 * held + 0.022 * sin(t * 63) * bout;
    P.luff0 = 0.02 * sin(t * 63 + 1) * late;
    P.luff = LUFF - 0.3 + 0.12 * low + P.luff0;
    P.slew = SIDE + 0.25 * small;
    P.hide = held;
    P.sink = 0.62 * peek + 0.8 * open - 0.2 + 0.04 * sin(t * 63) * late;
    P.ry = 0.1 * peek + open * (1 - low) * 0.14 * sin((q - 2.5) * 5);
    P.bend = -0.3 * small;
    F.mood = q < 1.45 ? 'blink' : 'shock';
    F.look = 0.6 * peek + open * (1 - low) * sin((q - 2.5) * 5);
    F.up = 0.1 + 0.2 * open;
    F.brow = 1;
  }
  // Everything he carries he spills. So he waters the flowers. One is beside him, one before him, one on the far side, and each stands up for him.
  const BEDS = [1.42, 0.72, -1.12],
    POUR = [0.62, 1.75, 3.2];
  function helps(p, t, calm) {
    const q = p * 5,
      at = keys(q, [
        [0.1, 0],
        [0.5, 1],
        [1.3, 1],
        [1.65, 2],
        [2.4, 2],
        [3.05, 3],
        [3.95, 3],
        [4.8, 0],
      ]),
      a = at <= 1 ? mix(SIDE, BEDS[0], at) : at <= 2 ? mix(BEDS[0], BEDS[1], at - 1) : mix(BEDS[1], BEDS[2], at - 2),
      back = ease((q - 3.95) / 0.85),
      pour = POUR.reduce((s, x) => s + beat(q, x - 0.08, x + 0.14, x + 0.5, x + 0.72), 0),
      bow = beat(q, 4.15, 4.35, 4.45, 4.7),
      pass = beat(q, 2.45, 2.65, 2.9, 3.05);
    L.garden = true;
    P.q = q;
    P.pour = pour;
    P.level = 0;
    P.fix = 0.7;
    P.slew = mix(a, SIDE, back);
    P.sx = -0.1 * sin(PI * (at % 1)) * (at < 2 ? 1 : -1);
    P.L = ROPE - 0.25 + 0.35 * pour - 0.55 * pass;
    P.tip = 1.25 * pour + 0.03 * sin(t * 9) * pour;
    P.ry = 0.42 * sin(P.slew) * (0.5 + 0.5 * pour);
    P.luff = LUFF + 0.08 * pass - 0.05 * pour;
    // He bends his knees for it, leans after the pail, and one leg goes out behind him to keep the balance.
    against(-0.14 * pour, -0.22 * pour);
    P.y += -0.38 * pour + 0.12 * pass - 0.3 * bow;
    P.rx += 0.26 * bow;
    P.y2 = 0.55 * pour + 0.3 * bow;
    P.p2 = 0.45 * pour + 0.3 * bow;
    P.z2 = -0.3 * pour;
    const up = max(...POUR.map((x) => beat(q, x + 0.5, x + 0.62, x + 0.8, x + 0.95)));
    F.mood = bow > 0.4 ? 'blink' : up > 0.3 ? 'haha' : pour > 0.3 ? 'chuckle' : 'smug';
    F.look = 0.95 * sin(P.slew);
    F.up = -0.8 * pour;
    F.brow = 0.7;
  }
  // A tripod is put away: legs together, straight up, and over it goes.
  function fold(p, t, calm) {
    const q = p * 2.6,
      shut = ease((q - 0.1) / 0.3),
      tip = clamp01((q - 0.52) / 0.62),
      snap = 0.1 * ring(q - 0.4, 6, 9);
    P.squeeze = 0.6 * shut;
    P.y += 0.62 * shut + snap - 0.2 * beat(q, 0, 0.08, 0.1, 0.25);
    for (const i of N) P['y' + i] = 0.3 * sin(PI * shut);
    P.L = ROPE - 0.6 * shut;
    P.luff = LUFF + 0.45 * shut;
    P.slew = SIDE * (1 - shut);
    P.fall = 1.38 * tip * tip * (0.35 + 0.65 * tip);
    P.rz = 0.03 * sin(q * 40) * (1 - shut) * calm;
    P.fix = 0.6;
    F.mood = q < 0.5 ? 'shock' : q < 0.8 ? 'dazed' : 'ko';
    F.glow = 0.8 * tip;
    F.brow = 0.6;
    if (q > 1.14) L.boom = q - 1.14;
    P.level = 0.5 * (1 - tip);
    L.under = false;
    L.spot = [-4.0, 0, 2.6];
    L.splat = 0.9 * ease((q - 1.2) / 0.15);
  }

  // ---- numbers into joints
  const v = V(),
    w = V(),
    pole = V(),
    piv = V(),
    dir = V(),
    hookAt = V(),
    a0 = V(),
    b0 = V(),
    e = new T.Euler(),
    q = new T.Quaternion(),
    q1 = new T.Quaternion(),
    qs = new T.Quaternion(),
    m = new T.Matrix4(),
    hips = N.map(() => V()),
    ankles = N.map(() => V()),
    turned = N.map(() => new T.Quaternion()),
    knees = N.map(() => V());
  // Moves with the turn of the whole of him.
  function apply() {
    const c = P.calm ?? 1,
      body = J.body,
      turn = P.turn,
      fall = P.fall;
    rehang(J, me.nodes);
    e.set(P.rx + G.rx.x * c, turn + P.ry, P.rz + G.rz.x * c, 'YXZ');
    if (P.fix) {
      q1.setFromEuler(e.set(P.rx + G.rx.x * c, 0, P.rz + G.rz.x * c, 'XYZ'));
      body.quaternion.copy(q1).multiply(q.setFromAxisAngle(UP, turn + P.ry));
    } else body.quaternion.setFromEuler(e);
    body.position.set(P.x, MID + P.y + G.y.x * c, P.z);
    for (const i of N) {
      const A = ankles[i],
        Q = turned[i],
        pitch = P['p' + i],
        k = 1 - P.squeeze,
        a = P['q' + i];
      Q.setFromAxisAngle(X, pitch);
      q.setFromAxisAngle(UP, a);
      Q.premultiply(q);
      // On the front edge of the ring with the heel up, on the back edge with the toe up.
      const s = pitch >= 0 ? 0.7 : -0.66;
      A.set(0, ANKLE, -s).applyQuaternion(Q);
      A.x += (FEET[i][0] * k + P['x' + i]) * cos(a) + (FEET[i][1] * k + P['z' + i] + s) * sin(a);
      A.z += -(FEET[i][0] * k + P['x' + i]) * sin(a) + (FEET[i][1] * k + P['z' + i] + s) * cos(a);
      A.y += P['y' + i];
      if (i === 1 && P.hide) {
        Q.slerp(ACROSS, P.hide);
        v.set(0.12, 0.08 - P.sink, 2.42)
          .applyQuaternion(body.quaternion)
          .add(body.position);
        const up = 0.5 * sin(PI * P.hide);
        A.lerp(v, P.hide);
        A.z += up;
        A.y += 0.4 * up;
      }
    }
    if (fall) {
      q.setFromAxisAngle(Z, fall);
      body.position.applyQuaternion(q);
      body.quaternion.premultiply(q);
      for (const i of N) {
        ankles[i].applyQuaternion(q);
        turned[i].premultiply(q);
      }
      const up = 1.36 * sin(fall);
      body.position.y += up;
      for (const i of N) ankles[i].y += up;
    }
    // The longest leg decides how high he can stand.
    for (let n = 0; n < 7; n++) {
      let over = 0;
      for (const i of N) {
        hips[i]
          .set(...HIPS[i])
          .applyQuaternion(body.quaternion)
          .add(body.position);
        if (i !== 1 || P.hide < 0.4) over = max(over, hips[i].distanceTo(ankles[i]) - (THIGH + SHIN - 0.02));
      }
      if (over <= 0) break;
      if (fall) {
        v.set(0, 1, 0).applyQuaternion(body.quaternion);
        body.position.addScaledVector(v, -over * 1.1);
      } else body.position.y -= over * 1.1;
    }
    slack = 0;
    for (const i of N) {
      hips[i]
        .set(...HIPS[i])
        .applyQuaternion(body.quaternion)
        .add(body.position);
      const s = i === 1 ? 1 : i === 0 ? -1 : 0;
      // Knees point away from him; `bend` turns them to each other, `hide`: his left boot comes up before his eyes, sole up, `sink` lower.
      pole.set(s * 0.5, 0.1, s ? 1 : -1);
      if (s && P.bend) pole.x -= s * P.bend;
      if (i === 1 && P.hide) pole.lerp(v.set(1.6, 0.2, 0.6), P.hide);
      pole.applyQuaternion(q.setFromAxisAngle(UP, mix(turn, P['q' + i], 0.5)));
      if (fall) pole.applyQuaternion(q.setFromAxisAngle(Z, fall));
      slack = max(
        slack,
        leg(J['thigh' + i], J['shin' + i], J['foot' + i], body, hips[i], ankles[i], pole, turned[i], THIGH, SHIN),
      );
      knees[i].set(0, -THIGH, 0).applyMatrix4(world(J['thigh' + i], root));
    }
    // The crane.
    const luff = P.luff + G.jib.x * c;
    J.slew.rotation.y = P.slew - turn - P.ry * (P.fix ? 1 : 0);
    J.jib.rotation.x = -luff;
    a0.set(...LUG)
      .applyAxisAngle(X, -luff)
      .add(v.set(...PIVOT));
    b0.set(...RAM);
    v.subVectors(a0, b0);
    const push = atan2(-v.y, v.z);
    J.ram.rotation.x = push;
    J.rod.rotation.x = push + PI + luff;
    const tipY = PIVOT[1] + JIB * sin(luff),
      tipZ = PIVOT[2] + JIB * cos(luff),
      phi = atan2(tipY - PIVOT[1], tipZ - DRUM[2]),
      up = phi + PI / 2,
      W = WHEEL + WIRE - 0.02;
    // The pendulum: where the pose wants it, plus what the rope makes of it.
    const yb = turn * 1 + J.slew.rotation.y + (P.fix ? 0 : 0),
      cb = cos(yb),
      sb = sin(yb),
      sx = P.sz * sb + P.sx * cb + swing.x * c * P.loose,
      sz = P.sz * cb - P.sx * sb + swing.z * c * P.loose,
      th = min(1.35, hypot(sx, sz)),
      kth = th > 1e-5 ? sin(th) / hypot(sx, sz) : 1;
    dir.set(sx * kth, -cos(th), sz * kth);
    qs.copy(body.quaternion).multiply(q.setFromAxisAngle(UP, J.slew.rotation.y));
    w.copy(dir).applyQuaternion(q.copy(qs).invert());
    const off = atan2(w.z, -w.y),
      exit = max(-1.2, min(1.5, off));
    m.copy(world(J.slew, root));
    piv.set(0, tipY + sin(exit) * W, tipZ + cos(exit) * W).applyMatrix4(m);
    // Falling over: the pail reaches the floor before he does and slides ahead.
    if (fall) {
      const all = P.L + HANG + EYE,
        down = (piv.y - 1.35) / all;
      if (down < -dir.y) {
        const k = max(-0.2, down),
          h = sqrt(1 - k * k);
        dir.set(-0.5 * h, -k, 0.866 * h);
      }
    }
    let long = P.L;
    if (!L.pail && !fall) {
      const room = (piv.y - FLOOR + dir.y * SIZE - 0.95 * hypot(dir.x, dir.z)) / -dir.y;
      long = min(long, max(0.2, room));
    }
    hookAt.copy(piv).addScaledVector(dir, long);
    // The hook goes to the eye of the pail that lies there.
    if (P.grab > 0) {
      w.set(
        EYEAT[0] - 0.36 * P.tug + 0.75 * P.missed,
        EYEAT[1] + 0.12 * P.tug + 0.55 * P.missed,
        EYEAT[2] - 0.36 * P.tug + 0.3 * P.missed,
      );
      v.subVectors(w, piv).normalize();
      w.addScaledVector(v, -HANG + 0.08);
      hookAt.lerp(w, P.grab);
      dir.subVectors(hookAt, piv);
      long = dir.length();
      dir.divideScalar(long);
    }
    P.long = long;
    me.winch.long = LONG - long;
    J.drum.rotation.x = me.winch.set(v.set(0, tipY + sin(up) * W, tipZ + cos(up) * W));
    J.pulley.rotation.x = ((long / W) % TAU) + luff;
    // Over the wheel and down.
    me.line.set((u, o) => {
      if (u < 0.2) {
        const a = mix(up, exit, u / 0.2);
        o.set(0, tipY + sin(a) * W, tipZ + cos(a) * W).applyMatrix4(m);
      } else o.lerpVectors(piv, hookAt, (u - 0.2) / 0.8);
    });
    const yaw = P.twist + (P.fix ? P.slew : turn + J.slew.rotation.y + P.ry);
    q1.setFromUnitVectors(DOWN, dir).multiply(q.setFromAxisAngle(UP, yaw));
    J.hook.position.copy(hookAt);
    J.hook.quaternion.copy(q1);
    J.pail.position.set(0, -HANG, 0).applyQuaternion(q1).add(hookAt);
    J.pail.quaternion.copy(q1);
    J.tub.rotation.set(P.tip, 0, 0);
    drop();
    const show = L.boom < 0;
    me.line.mesh.visible = me.winch.mesh.visible = show;
    J.key.rotation.z = -0.8 * P.L + 0.7 * floor((P.t ?? 0) / 0.8) + G.key.x * c;
    if (L.boom >= 0) {
      burst(J, root, PIECES, L.boom);
      J.tub.rotation.set(LAID * ease(L.boom / 0.8), 0, 0);
    }
    // Slime: the surface stands square to the rope, as in any pail that is swung. It leaves over the rim.
    me.runs.visible = !L.garden;
    me.juice.visible = P.level > 0.03 && !L.garden;
    garden();
    const n = L.pail ? 0 : 1;
    me.juice.set(
      clamp01(P.level) * 0.92,
      -atan2(-dir.x, max(0.2, -dir.y)) * -n + G.juiceX.x * c,
      atan2(dir.z, max(0.2, -dir.y)) * n + G.juiceZ.x * c,
      1 + 6 * hypot(G.juiceX.x, G.juiceZ.x),
    );
    if (J.pail.userData.off) L.blob = L.splat = 0; // no pail, no slime
    J.blob.visible = L.blob > 0.01;
    J.blob.position.set(...L.at);
    if (L.under) {
      const s = J.slew.rotation.y + turn,
        [ox, , oz] = L.at;
      J.blob.position.set(
        piv.x + ox * cos(s) + oz * sin(s),
        max(0.38 * L.blob, piv.y + L.at[1]),
        piv.z + oz * cos(s) - ox * sin(s),
      );
    }
    J.blob.scale.set(L.blob * (1 + 0.1 * sin(P.t * 23)), L.blob * L.long, L.blob * (1 - 0.1 * sin(P.t * 23)));
    J.splat.visible = L.splat > 0.01;
    J.splat.position.set(L.spot[0], 0.01, L.spot[2]);
    if (L.under) {
      const s = J.slew.rotation.y + turn,
        [ox, , oz] = L.spot;
      J.splat.position.set(piv.x + ox * cos(s) + oz * sin(s), 0.01, piv.z + oz * cos(s) - ox * sin(s));
    }
    J.splat.scale.set(1.75 * L.splat, 1.2, 1.75 * L.splat);
    trail();
    const f = me.face;
    f.express(F.mood);
    f.look?.(max(-1, min(1, F.look)), max(-1, min(1, F.up)));
    f.brow = F.brow;
    f.glow = max(F.glow, S.enraged ? 0.35 : 0);
    f.flash = clamp01(S.flash ?? 0) * 0.6;
    f.reduce = !!S.reduce;
    if (me.paint) me.paint.shared.uFlash.value = clamp01(S.flash ?? 0) * 0.12;
  }
  // Flowers hang their heads until the water reaches them; then they stand up, a little too far, and open.
  const gm = new T.Matrix4(),
    gq = new T.Quaternion(),
    ge = new T.Euler(),
    gs = V(),
    gp = V(),
    rimAt = V(),
    hash = (n) => {
      const x = sin(n * 127.1) * 43758.5453;
      return x - floor(x);
    };
  function garden() {
    const { stems, heads, water } = me.garden,
      on = L.garden;
    stems.visible = heads.visible = on;
    water.visible = on && P.pour > 0.02;
    if (!on) return;
    BEDS.forEach((a, i) => {
      const s = P.q - POUR[i] - 0.3,
        k = ease(s / 0.45),
        d = 1 - k - 0.22 * ring(s - 0.3, 1.7, 3),
        wave = 0.05 * sin((P.t ?? 0) * 2.4 + i * 2),
        r = OUT + (i === 2 ? 1.35 : 1.75);
      gp.set(sin(a) * r, 0.12 * max(0, d), cos(a) * r);
      gq.setFromEuler(ge.set(0, a - 0.6 + i, 0.62 * d + wave, 'YXZ'));
      gs.set(1, 0.8 + 0.4 * k, 1);
      stems.setMatrixAt(i, gm.compose(gp, gq, gs));
      rimAt.set(0, 1.22, 0).applyMatrix4(gm);
      gq.setFromEuler(ge.set(0.35 * k, a - 0.6 + i + (0.6 - i) * k, 1.9 * d + wave, 'YXZ'));
      gs.set(0.62 + 0.5 * k, 1.1, 0.62 + 0.5 * k);
      heads.setMatrixAt(i, gm.compose(rimAt, gq, gs));
    });
    if (water.visible) {
      world(J.tub, root);
      gm.copy(world(J.tub, root));
      const turn = J.slew.rotation.y;
      for (let i = 0; i < water.count; i++) {
        const u = ((P.t ?? 0) * 2.1 + hash(i + 1)) % 1;
        gp.set((hash(i + 9) - 0.5) * 0.9, 0.2, TUB + 0.05).applyMatrix4(gm);
        const y0 = gp.y;
        gp.x += sin(turn) * 0.45 * u;
        gp.z += cos(turn) * 0.45 * u;
        gp.y = max(0.2, y0 * (1 - u * u));
        gs.set(1, 1.5, 1).multiplyScalar((0.06 + 0.07 * hash(i + 20)) * min(1, P.pour * 1.5));
        water.setMatrixAt(i, gm2.compose(gp, gq.identity(), gs));
      }
      water.instanceMatrix.needsUpdate = true;
    }
    stems.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = true;
  }
  const gm2 = new T.Matrix4();
  // What has come off lies where it fell.
  const OVER = 2.26,
    LAID = -0.74,
    lieH = new T.Quaternion().setFromEuler(new T.Euler(0, 0.6, PI / 2));
  function drop() {
    // The pail lands, tips over on its rim and the straps fold down to the floor.
    if (L.pail) {
      const t = L.pail,
        k = min(1, t / 0.34),
        s = clamp01((t - 0.34) / 0.5),
        r = s * s,
        rock = 0.12 * ring(t - 0.92, 1.8, 3),
        high = mix(DEEP - 0.08, 1.24, r) + 0.35 * sin(PI * clamp01((t - 0.42) / 0.3));
      J.pail.position.set(
        mix(TIPX, PAILOFF[0], k),
        mix(PIVOT[1] + MID + SLEW + JIB * sin(LUFF) - ROPE - HANG, high + EYE * cos(OVER * r), k * k),
        mix(TIPZ, PAILOFF[2], k) + 0.5 * r,
      );
      J.pail.position.x -= 0.36 * P.tug;
      J.pail.position.y += 0.12 * P.tug;
      J.pail.position.z -= 0.36 * P.tug;
      J.pail.quaternion.setFromAxisAngle(UP, 0.45 * k).multiply(q.setFromAxisAngle(X, OVER * r));
      J.tub.rotation.set(LAID * r + rock, 0, 0);
    }
    if (L.hook) {
      const t = L.hook,
        k = min(1, t / 0.42);
      J.hook.position.set(
        mix(EYEAT[0], HOOKOFF[0], k),
        mix(EYEAT[1] + 0.7, HOOKOFF[1], k * k) +
          0.9 * sin(PI * k) +
          0.35 * max(0, sin(PI * clamp01((t - 0.42) / 0.26))),
        mix(EYEAT[2] - 0.3, HOOKOFF[2], k),
      );
      J.hook.quaternion.setFromAxisAngle(X, 5 * (1 - k)).slerp(lieH, k);
    }
  }
  // ---- the ribbon of slime behind the swing: where the rim was, fallen since
  const past = [];
  let lastTrail = -9;
  function trail() {
    const on = !J.pail.userData.off && L.stream > 0.02 && past.length > 4;
    me.ribbon.mesh.visible = on;
    if (!on) return;
    me.ribbon.set(
      (u, o) => {
        const i = u * (past.length - 1),
          j = floor(i),
          a = past[j],
          b = past[min(j + 1, past.length - 1)];
        o.lerpVectors(a.p, b.p, i - j);
        const age = mix(a.age, b.age, i - j);
        o.addScaledVector(a.v, age * 0.08);
        o.y = max(0.06, o.y - 9 * age * age);
      },
      (u) =>
        max(0.02, L.stream * (0.35 + 1.1 * sin(PI * min(1, u * 1.15 + 0.12))) * (0.8 + 0.35 * sin(u * 26 + P.t * 9))),
    );
  }
  const PIECES = [
    ['body', { v: [-0.3, 7, -0.4], lie: [0.0, 0.4, 0], r: 1.72, spin: 1 }],
    ['slew', { v: [-2.0, 9, -2.2], lie: [0.5, 0.8, 0.1], r: 0.95, spin: 1 }],
    ['jib', { v: [0.6, 11, 0.8], lie: [0, 1.2, PI / 2], r: 0.5, spin: 0 }],
    ...[
      [1.2, 6, 2.0],
      [0.8, 8, -2.0],
      [1.8, 7, 0.4],
    ].flatMap((v, i) => [
      ['thigh' + i, { v, lie: [PI / 2, 0, 0.7 + i * 1.3], r: 0.5, spin: 0 }],
      ['shin' + i, { v: [v[0] + 0.6, 7, v[2] * 1.25], lie: [PI / 2, 0, i * 2.2 - 0.9], r: 0.5, spin: 0 }],
      [
        'foot' + i,
        {
          v: [v[0] + 0.3, 6 + i, v[2] * 0.6 + 0.5],
          lie: [
            [0, 0.5, 0],
            [PI, 0, 0],
            [0, 2, 0],
          ][i],
          r: i === 1 ? 0.06 : ANKLE,
          spin: 1,
        },
      ],
    ]),
    ['pail', { v: [-0.4, 5, 0.3], lie: [OVER, 0, 0], r: 0.4, spin: 0 }],
    ['hook', { v: [0.8, 6, 1.0], lie: [0, 0.6, PI / 2], r: 0.3, spin: 1 }],
  ];

  const CYCLIC = new Set(['slew', 'turn', 'q0', 'q1', 'q2', 'twist']);
  function pose(s) {
    S = s;
    clock.value = s.time ?? 0;
    const { time: t = 0, phase: k = 'idle' } = s,
      name = k + (s.extra?.act ?? '') + (s.mode ?? '') + (k === 'idle' && s.move > 0.05 ? 'walk' : ''),
      old = P;
    if (name !== wasK || t < wasT) since = t;
    aim(s);
    if (name !== wasK || t < wasT) {
      from = k !== 'strike' && !(k === 'recover') && t >= wasT && t - wasT < 0.12 ? old : null;
      if (k === 'recover' && t - wasT < 0.12 && t >= wasT) from = old;
      start = t;
    }
    wasK = name;
    wasT = t;
    const left = from ? 1 - ease((t - start) / 0.2) : 0;
    if (left > 0)
      for (const n in P)
        if (
          typeof P[n] === 'number' &&
          !['t', 'calm', 'az', 'fix', 'long', 'fall', 'grab', 'missed', 'tug', 'pour', 'q'].includes(n) &&
          !(L.pail && (n === 'L' || n === 'level'))
        ) {
          let o = from[n] ?? P[n];
          if (CYCLIC.has(n)) o -= TAU * Math.round((o - P[n]) / TAU);
          P[n] = mix(P[n], o, left);
        }
    apply();
  }
  // ---- time passes
  const top = V(),
    was = V(),
    vel = V(),
    acc = V(),
    rootWas = V(),
    rim = V(),
    rimWas = V();
  let seen = 0;
  const emit = (n, on, o) => me.fx?.emit?.(n, { on: J[on], ...o }),
    slime = (on, at, n = 8, speed = 3, d = [0, 1, 0]) =>
      emit('chips', on, { at, n, speed, dir: d, colors: ['#7be314', '#4fb50c'], size: 0.065 });
  function tick(dt) {
    if (dt > 0) {
      dt = min(dt, 0.1);
      const c = P.calm;
      // The tip of the jib drags the pail behind it. When the rope gets shorter the swing gets faster, as it must.
      top.copy(piv);
      acc.set(0, 0, 0);
      if (seen) {
        v.copy(top).sub(was).divideScalar(dt);
        if (seen > 1)
          acc
            .copy(v)
            .sub(vel)
            .divideScalar(max(dt, 1 / 60))
            .clampLength(0, 130);
        vel.copy(v);
      }
      seen = min(2, seen + 1);
      was.copy(top);
      const l = max(0.4, P.long ?? ROPE) + 1.9,
        dl = (l - swing.L) / dt;
      swing.L = l;
      const quiet = P.loose && !L.pail ? (P.fix ? 0.25 : 1) : 0;
      for (let left = dt; left > 1e-6; left -= 1 / 120) {
        const h = min(left, 1 / 120);
        for (const [n, s] of [
          ['x', acc.x],
          ['z', acc.z],
        ]) {
          const V0 = 'v' + n;
          swing[V0] +=
            (-(G0 / l) * swing[n] -
              0.75 * swing[V0] -
              ((2 * max(-6, min(6, dl))) / l) * swing[V0] -
              (0.55 * quiet * s) / l) *
            h;
          swing[n] += swing[V0] * h;
          if (abs(swing[n]) > 0.5) {
            swing[n] = max(-0.5, min(0.5, swing[n]));
            swing[V0] *= 0.5;
          }
        }
        if (!Number.isFinite(swing.x + swing.z + swing.vx + swing.vz)) swing.x = swing.z = swing.vx = swing.vz = 0;
        if (!quiet) {
          swing.vx *= 0.96;
          swing.vz *= 0.96;
          swing.x *= 0.96;
          swing.z *= 0.96;
        }
      }
      v.copy(root.position).divideScalar(root.scale.x || 1);
      const go = hypot(v.x - rootWas.x, v.z - rootWas.z) / dt;
      speed = go > 0.4 && go < 12 ? mix(speed ?? go, go, 0.35) : null;
      rootWas.copy(v);
      if ((S.flash ?? 0) > 0.7 && (prev.flash ?? 0) < 0.5) {
        const a = S.extra?.from ?? 0;
        G.rx.v += 1.6 * cos(a);
        G.rz.v -= 1.6 * sin(a);
        G.jib.v += 1.8;
        swing.vx += 2.4 * sin(a);
        swing.vz += 2.4 * cos(a);
        G.y.v -= 2;
      }
      // The pail pulls at him wherever it swings.
      run(G.rx, dt, 0, swing.z * 6 - acc.z * 0.02);
      run(G.rz, dt, 0, -(swing.x * 6 - acc.x * 0.02));
      run(G.y, dt, 0, -abs(swing.vx * swing.vx + swing.vz * swing.vz) * 0.4);
      run(G.jib, dt, 0, -acc.y * 0.12 + (abs(dl) > 1 ? -dl * 0.6 : 0));
      run(G.key, dt, floor((P.t ?? 0) / 0.8) * 0.7);
      run(G.juiceX, dt, 0, -swing.vx * 5 - acc.x * 0.12);
      run(G.juiceZ, dt, 0, -swing.vz * 5 - acc.z * 0.12);
      const b = floor(((S.time ?? 0) + 1.1) / 2.7);
      if (b !== winks) {
        winks = b;
        if (S.phase === 'idle') me.face.blink?.();
      }
      // Where the rim has been.
      if (S.time < lastTrail || S.time - lastTrail > 0.2) past.length = 0;
      lastTrail = S.time;
      rim.set(0, -EYE + 0.1, 0.9).applyMatrix4(world(J.pail, root));
      v.copy(rim).sub(rimWas).divideScalar(dt);
      rimWas.copy(rim);
      for (const o of past) o.age += dt;
      if (v.length() < 90) past.unshift({ p: rim.clone(), v: v.clone(), age: 0 });
      while (past.length && (past.at(-1).age > 0.34 || past.length > 40)) past.pop();
      events();
      apply();
    }
    me.face.tick?.(dt);
  }
  const mem = {};
  function events() {
    const k = S.phase,
      p = S.p ?? 0,
      what = k + (S.extra?.act ?? '') + (S.mode ?? ''),
      old = prev.what === what && p >= prev.p ? prev.p : 0,
      over = (x) => p >= x && old < x;
    prev = { what, p, flash: S.flash ?? 0 };
    const spill = (n, sp = 3) => slime('tub', [0, 0.2, 0.7], n, sp, [0, 0.6, 1]);
    if (k === 'wind' && S.mode !== 'serve') {
      if (over(0.45 / WIND) && !J.pail.userData.off) slime('all', [TIPX, 0.3, TIPZ], 16, 3);
      for (let i = 0; i < 5; i++)
        if (over((0.9 + 0.116 * i) / WIND)) {
          emit('sparks', 'slew', { at: [0.5, 0.6, -0.6], n: 3, speed: 1.5 });
          G.jib.v -= 0.5;
        }
      if (p > 0.6 && floor(p * 26) !== mem.w) {
        mem.w = floor(p * 26);
        spill(3, 2.4);
      }
    } else if (k === 'strike' && S.mode !== 'serve') {
      if (over(0.04))
        emit('slash', 'all', {
          at: [0, 2.4, 0],
          axis: [0, 1, 0],
          dir: [1, 0, -0.6],
          r: 3.6,
          sweep: 3.0,
          color: 'cream',
          wide: 0.13,
        });
      if (over(0.2))
        emit('slash', 'all', {
          at: [0, 2.5, 0],
          axis: [0, 1, 0],
          dir: [-1, 0, 0.6],
          r: 3.6,
          sweep: 3.0,
          color: 'cream',
          wide: 0.11,
        });
      if (p < 0.55 && floor(p * 34) !== mem.s) {
        mem.s = floor(p * 34);
        spill(5, 4);
        emit('puff', 'foot' + (mem.s % 3), { at: [0, -ANKLE, 0], n: 1, r: 0.2 });
      }
    } else if (k === 'strike') {
      if (over(0.27 / SERVE[1])) {
        spill(18, 5);
        emit('slash', 'all', {
          at: [TIPX, 5.6, 0.6],
          axis: [1, 0, 0],
          dir: [0, -0.8, 0.6],
          r: 2.6,
          sweep: -1.7,
          color: 'cream',
          wide: 0.1,
        });
      }
      if (over(0.89 / SERVE[1]) && !J.pail.userData.off) {
        slime('all', BLOB, 26, 4);
      }
    } else if (k === 'laugh') {
      const a = floor(((S.time ?? 0) * 8) / PI);
      if (a !== mem.ha) {
        mem.ha = a;
        spill(4, 2.2);
        emit('sparks', 'all', { at: [0, 1.6, 2.0], n: 3, speed: 1.5 });
      }
    } else if (k === 'gasp' && over(0.68)) spill(12, 2.6);
    else if (k === 'fume')
      [0.31, 0.61, 0.89].forEach((x) => over(x) && (emit('puff', 'foot0', { at: [0, -ANKLE, 0], n: 5 }), spill(3, 2)));
    else if (k === 'die') {
      if (over(1.14 / 2.6)) {
        emit('clink', 'body', { at: [0, 0, 1.4], dir: [0, 0, 1], r: 1.3 });
        emit('chips', 'body', {
          at: [0, 0, 0],
          n: 32,
          speed: 6,
          colors: ['red', 'blue', 'yellow', 'brass'],
          size: 0.09,
        });
        emit('sparks', 'body', { at: [0, 0, 0], n: 26, speed: 6, spread: 1 });
        emit('puff', 'all', { at: [-3.4, 0.1, 0], n: 14, r: 0.42, speed: 3 });
        slime('all', [-4, 0.6, 2.6], 24, 5);
      }
      if (over(0.4 / 2.6)) {
        emit('clink', 'all', { at: [0, 0.5, 0.8], dir: [0, 0, 1], r: 0.4 });
        emit('puff', 'all', { at: [0, 0.05, 0], n: 5 });
      }
    } else if (what === 'actdisarmed') {
      const g = (x) => over(x / GONE);
      if (g(0.02)) {
        emit('clink', 'hook', { at: [0, -0.7, 0.3], dir: [0, 0, 1], r: 0.6 });
        emit('sparks', 'hook', { at: [0, -0.7, 0], n: 16 });
      }
      if (g(0.34) && !J.pail.userData.off) {
        slime('all', [TIPX + 0.3, 0.8, TIPZ + 0.6], 26, 4);
        emit('puff', 'all', { at: [TIPX + 0.3, 0.05, TIPZ + 0.3], n: 7 });
      }
      if (g(2.6)) emit('clink', 'pail', { at: [0.7, -0.5, 0.3], dir: [0, 1, 0], r: 0.4 });
      if (g(3.95)) emit('clink', 'pail', { at: [0, 0, 0], dir: [0, 1, 0.4], r: 0.5 });
      for (const x of [4.32, 4.92, 5.6])
        if (g(x)) {
          emit('sparks', 'pulley', { at: [0, 0.3, 0], n: 5, speed: 2 });
          slime('tub', [0, 0.2, 0], 5, 2.5);
          for (const i of [0, 1]) emit('puff', 'foot' + i, { at: [0, -ANKLE, 0.5], n: 3, r: 0.18 });
        }
      if (g(TEAR + 0.01)) {
        emit('sparks', 'pulley', { at: [0, -0.6, 0], n: 18, speed: 4 });
        G.jib.v += 2.5;
      }
      if (g(TEAR + 0.38)) emit('puff', 'all', { at: [0, 0.05, -0.8], n: 8, r: 0.3 });
      if (g(TEAR + 0.42)) emit('clink', 'hook', { at: [0, 0, 0], dir: [0, 1, 0], r: 0.25 });
    } else if (what === 'acthelps')
      POUR.forEach((x, i) => {
        if (over((x + 0.72) / 5))
          emit('sparks', 'all', {
            at: [sin(BEDS[i]) * (OUT + 1.75), 1.5, cos(BEDS[i]) * (OUT + 1.75)],
            n: 4,
            speed: 1.5,
          });
      });
    if (S.move > 0.4) {
      const u = floor(((S.time ?? 0) / CYCLE) * 3);
      if (u !== mem.step) {
        mem.step = u;
        spill(2, 1.4);
      }
    }
  }
  pose(S);
  const mouth = (me.mouth = (target = new T.Vector3()) => {
    J.tub.updateWorldMatrix(true, false);
    return target.set(0, 0, 0).applyMatrix4(J.tub.matrixWorld);
  });
  return {
    pose,
    tick,
    mouth,
    springs: G,
    reel: REEL,
    get slack() {
      return slack;
    },
  };
}
const ACROSS = new T.Quaternion().setFromRotationMatrix(
  new T.Matrix4().makeBasis(new T.Vector3(0, 0, -1), new T.Vector3(0, -1, 0), new T.Vector3(-1, 0, 0)),
);
const UP = new T.Vector3(0, 1, 0),
  DOWN = new T.Vector3(0, -1, 0),
  X = new T.Vector3(1, 0, 0),
  Z = new T.Vector3(0, 0, 1);
void SLEW;
void exp;
