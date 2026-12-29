// What the jugglers do. aim() turns a state into plain numbers (P: a set for each half, one for the ball), apply() into joints: two halves on
// one leg each, the ball, and one cord from drum to drum that runs through the collar of the hook. Halves travel in hops (hops()): a foot is
// either in the air or it stands. The cord takes its way from where the ends are: straight, hanging, or wound round both of them.
import * as T from 'three';
import { ease, clamp01 } from '../../../../game/src/core/math.js';
import { PI, sin, cos, max, min, abs, beat, now, span } from '../../../../game/src/actors/kit/curves.js';
import { feel } from '../../../../game/src/actors/kit/feel.js';
import { SCALE } from '../../../bullies-v2/rig.js';
import { clock } from '../../kit/stuff.js';
import { weld } from '../../kit/weld.js';
import { V, mix, keys, ring, leg, rehang } from '../../kit/acting/limbs.js';
import { springOf as spring, settle as run } from '../../kit/springs.js';
import { MID, CX, HIP, THIGH, SHIN, ANKLE, BALL, SEAT, ANCHOR, HOOK, CORD } from './model.js';
const { floor, hypot, atan2, sqrt } = Math,
  NONE = Object.freeze({}),
  TAU = 2 * PI,
  TWO = ['L', 'R'],
  SIGN = { L: 1, R: -1 };
export const CARD = {
  name: 'Jugglers',
  line: 'One blockhead sawn down the middle. Two halves who need each other and cannot stand it.',
  weapon:
    'They stretch their cord into a slingshot and shoot the steel ball between them. It comes back faster than they thought and ties them up.',
  tool: 'Punch the snap hook under their chin while they are tied up: the ball rolls off and the cord slams them together the wrong way round.',
  helps:
    'They turn their cord as a skipping rope, and for the first time they keep the same time, because a little one is jumping.',
  size: [3.4, 2.8, 16],
};
export const WIND = 3.3,
  SHOT = 2.1,
  TIED = 4.4,
  CLAP = [1.7, 1.3],
  GONE = 6.6;
const act = (what, time) => [['act', time, { extra: { act: what } }]];
export const REEL = {
  Slingshot: [
    ['notice', 0.6],
    ['wind', WIND],
    ['strike', SHOT],
    ['recover', TIED],
  ],
  Clap: [
    ['wind', CLAP[0], { mode: 'clap' }],
    ['strike', CLAP[1], { mode: 'clap' }],
    ['recover', 2, { mode: 'clap' }],
  ],
  Walk: [['idle', 3, { move: 1 }]],
  Fidget: [['idle', 8.6, { calm: true }]],
  Laugh: [['laugh', 2]],
  Gasp: [['gasp', 0.8]],
  Panic: [['panic', 1.6]],
  Fume: [['fume', 1]],
  Punched: [['ouch', 0.45, { hit: 1 }]],
  Dizzy: [['stun', 2, { hit: 1 }]],
  Disarmed: act('disarmed', GONE),
  Surrender: act('surrender', 4),
  Helps: [...act('helps', 4), ...act('helps', 4)],
  'Knocked out': [['die', 2.6]],
};
const CYCLE = 1.0,
  DUTY = 0.6,
  PACE = 1.3 / SCALE,
  TOP = MID + SEAT[1],
  HALF = ['x', 'y', 'z', 'rx', 'ry', 'rz', 'fx', 'fy', 'fz', 'fp', 'fr', 'tuck', 'o', 'u', 'kn'],
  WOUND = [0, 0.98, 2.12];
// A half goes its way in hops: [[start, seconds, x, z, height, yaw], ...] after `from` [x, z, yaw]. It crouches before and gives after.
function hops(q, from, list) {
  let [x, z, a] = from,
    y = 0,
    low = 0,
    air = 0,
    lean = 0;
  for (const [t, d, X, Z, high, A = a] of list) {
    const u = clamp01((q - t) / d);
    low = max(
      low,
      0.75 * beat(q, t - 0.16, t - 0.03, t - 0.02, t + 0.06),
      min(1, 0.5 + high * 0.35) * beat(q, t + d - 0.02, t + d + 0.05, t + d + 0.07, t + d + 0.3),
    );
    if (u > 0 && u < 1) {
      y = 4 * u * (1 - u) * high;
      air = sin(PI * u);
      lean = 0.16 * (Z - z) * sin(TAU * u) * 0.35;
    }
    x = mix(x, X, u);
    z = mix(z, Z, u);
    a = mix(a, A, ease(u));
  }
  return { x, z, a, y, low, air, lean };
}

export function makeActing(me) {
  weld(me);
  const J = me.joints,
    live = (me.live = { dizzy: 0 });
  const fresh = () => {
    const o = {
      nod: 0,
      tilt: 0,
      yaw: 0,
      sit: 1,
      jx: 0,
      jy: 0,
      jz: 0,
      roll: 0,
      bx: 0,
      by: 2,
      bz: 0,
      sag: 0.3,
      turn: 0,
      hang: 0.5,
      back: 0.4,
      swing: 0,
      up: 0,
      loose: 1,
      jump: 0,
    };
    for (const n of TWO) for (const k of HALF) o[k + n] = 0;
    return o;
  };
  const plain = () => ({ mood: 'idle', look: 0, up: 0, brow: 0, glow: 0 });
  let P = fresh(),
    F = { L: plain(), R: plain() },
    K = { wrap: 0, open: 0, off: false, gone: false },
    from = null,
    start = -9,
    wasK = '',
    wasT = -9,
    S = { time: 0, phase: 'idle', p: 0 },
    prev = { what: '', p: 0 },
    speed = null,
    winks = 0,
    slack = 0,
    since = 0;
  const G = {
    nod: spring(12, 0.2, 0.3, 0.12),
    tilt: spring(12, 0.2, 0.3, 0.12),
    bob: spring(16, 0.2, 0, 0.2),
    ball: spring(17, 0.14, 0, 0.35),
    key: spring(40, 0.16, 0.6, 0.5),
    cord: spring(22, 0.09, 0, 0.5),
  };
  const both = (f) => TWO.forEach((n) => f(n, SIGN[n], F[n]));
  const put = (n, h) => {
    P['x' + n] = P['fx' + n] = h.x;
    P['z' + n] = P['fz' + n] = h.z;
    P['y' + n] = h.y - 0.55 * h.low;
    P['fy' + n] = h.y;
    P['ry' + n] += h.a;
    P['fr' + n] = h.a;
    P['rx' + n] += h.lean + 0.07 * h.low;
    P['fp' + n] = 0.4 * h.air;
    return h;
  };
  // Both eyes on the other one; both eyes on the ball.
  const glare = (k = 1) =>
      both((n, s, f) => {
        f.look = -s * k;
      }),
    ball = (x, y, z) => {
      P.bx = x;
      P.by = y;
      P.bz = z;
    },
    moods = (a, b) => {
      F.L.mood = a;
      F.R.mood = b;
    };

  // Leapfrog, always one ahead of the other, and he lets him know.
  function walk(t, m) {
    if (m < 0.01) return;
    const v = speed ?? m * PACE,
      up = min(1, m * 1.3),
      r = min(1.05, (v * DUTY * CYCLE) / 2);
    both((n, s, f) => {
      const u = (((t / CYCLE + (s > 0 ? 0 : 0.5)) % 1) + 1) % 1,
        w = clamp01((u - DUTY) / (1 - DUTY)),
        z = u < DUTY ? r * (1 - (2 * u) / DUTY) : r * (-1 + 2 * w),
        y = 4 * w * (1 - w) * 0.62 * up,
        land = beat(u, 0, 0.06, 0.08, 0.3) + beat(u, 0.94, 0.999, 1.05, 1.1),
        load = beat(u, DUTY - 0.16, DUTY - 0.03, DUTY - 0.02, DUTY + 0.05);
      P['z' + n] = 0.82 * z;
      P['fz' + n] = z;
      P['fy' + n] = y;
      P['y' + n] = y * 0.9 - 0.36 * up * max(land, load);
      P['fp' + n] =
        up *
        (0.36 * ease((u / DUTY - 0.75) / 0.25) * (u < DUTY) +
          0.36 * (1 - ease(w / 0.4)) * (u >= DUTY) -
          0.25 * sin(PI * w));
      P['rx' + n] = up * (0.05 + 0.1 * (w - 0.5) * (w > 0));
      f.look = -s;
      f.mood = z > 0.2 ? 'smug' : 'grit';
      f.brow = z > 0.2 ? 0.3 : -0.6;
    });
    const q = (t / CYCLE) * TAU * 2;
    P.jy = 0.12 * up * max(0, sin(q - 0.6));
    P.jz = 0.1 * up * sin(q / 2);
    P.roll = 0.3 * up * sin(q / 2);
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
    F = { L: plain(), R: plain() };
    K = { wrap: 0, open: 0, off: false, gone: false };
    live.dizzy = 0;
    const calm = reduce ? 0.35 : 1;
    // At rest: he pushes, the other pushes back.
    const push = sin(t * 1.25) + 0.3 * sin(t * 3.1);
    both((n, s) => {
      P['x' + n] = 0.075 * push * calm;
      P['y' + n] = 0.035 * sin(t * 2.2 + (s > 0 ? 0 : 1.3)) * calm - 0.03;
      P['kn' + n] = 0.5;
    });
    P.tilt = -0.025 * push * calm;
    P.jx = 0.06 * push * calm;
    P.roll = 0.1 * push * calm;
    glare(0.85);
    F.L.brow = -0.25 * push;
    F.R.brow = 0.25 * push;
    if (extra.broken) lost();
    walk(t, m);
    const f = feel(t, k, p, { extra, reduce, yaw }, 8),
      clap = mode === 'clap';
    if (k === 'wind') clap ? spread(p * CLAP[0], t, calm) : draw(p * WIND, t, calm);
    else if (k === 'strike') clap ? slam(p * CLAP[1], t, calm) : shoot(p * SHOT, t, calm);
    else if (k === 'recover') clap ? homeward(p * 2, t, calm) : tied(p * TIED, t, calm);
    else if (k === 'act')
      (extra.act === 'surrender'
        ? surrender
        : extra.act === 'helps'
          ? helps
          : extra.act === 'disarmed'
            ? disarmed
            : strut)(p, t, calm);
    else if (k === 'die') split(p * 2.6, t, calm);
    else if (k === 'stun') dizzy(p, t, calm);
    else if (f.mood) emote(k, p, t, f, calm, extra);
    else if (k === 'idle' && extra.calm && !extra.broken && m < 0.05) fidget(t, calm);
    // Standing about, they lean away from each other: a gap one can look through, and his left half on his toes, because he is the taller one, he says.
    if (k === 'idle') {
      const own = t - since,
        env = (u) => (u < 0 ? 0 : ease(min(u, 1 - u) / 0.05)),
        w =
          (1 - ease(m / 0.05)) *
          (extra.calm && !extra.broken ? 1 - max(env(now(own, 8.6, 3.2, 0.6)), env(now(own, 8.6, 3.6, 4.6))) : 1);
      both((n, s) => {
        P['rz' + n] -= s * 0.042 * w;
        P['x' + n] += s * 0.066 * w;
        P['y' + n] += (s > 0 ? 0.13 : -0.18) * w;
      });
      P.fpL += 0.3 * w;
      P.jx -= 0.14 * w;
      P.jy += 0.03 * w;
    }
    if (k === 'idle' && flash > 0.42) moods('stun', 'stun');
    if (k === 'idle' || k === 'recover') P.nod -= 0.13 * clamp01(flash);
    P.t = t;
    P.calm = calm;
  }
  // No ball: the hook hangs on the cord behind them, open.
  const lost = () => {
    K.open = 1;
    K.off = true;
    K.gone = true;
    P.hang = 0.75;
    P.back = 0.55;
    P.sag = 0.5;
  };

  // ---- they part, they bicker, they pull together for once
  const L1 = [
      [0.42, 0.34, 1.5, 0, 0.7],
      [1.98, 0.3, 1.45, 1.1, 0.5],
      [2.4, 0.3, 1.4, 2.0, 0.45],
    ],
    R1 = [
      [0.76, 0.32, -1.5, 0, 0.55],
      [2.12, 0.3, -1.45, 1.1, 0.5],
      [2.52, 0.28, -1.4, 2.0, 0.4],
    ];
  function draw(q, t, calm) {
    const l = hops(q, [0, 0, 0], L1),
      r = hops(q, [0, 0, 0], R1);
    put('L', l);
    put('R', r);
    const gap = max(0, q - 0.62),
      fallen = clamp01(gap / 0.3),
      pull = ease((q - 2.0) / 0.85),
      hold = ease((q - 2.8) / 0.15),
      row = beat(q, 1.05, 1.2, 1.75, 1.95);
    P.sit = q < 0.62 ? 1 : 0;
    P.jx = 0.15 * beat(q, 0.05, 0.25, 0.35, 0.6);
    // Out of the notch, a jerk at the end of the cord, then it swings: he wants it left, the other wants it right.
    const y0 = mix(TOP, 1.75, fallen ** 2) + 0.45 * ring(gap - 0.3, 2.4, 4) * (gap > 0.3),
      sw = 0.75 * sin((q - 1.0) * 7.5) * row;
    ball(
      mix(0, 0, 0) + sw + 0.35 * (l.x + r.x) * 0.5,
      mix(y0, 0.95, pull),
      mix(0.2 * (1 - fallen), -2.7, pull) - 0.35 * hold,
    );
    P.sag = 0.35 * (1 - pull);
    both((n, s) => {
      P['rz' + n] += s * (-0.1 * fallen - 0.05 * row * sin((q - 1.0) * 7.5 + (s > 0 ? 0 : 2)));
      P['ry' + n] += -s * 0.32 * row;
      P['rx' + n] += 0.3 * pull + 0.06 * hold;
      P['z' + n] += 0.42 * pull + 0.08 * hold;
      P['y' + n] -= 0.28 * pull;
      P['x' + n] += 0.012 * hold * sin(t * 47 + s) * calm;
    });
    if (q < 0.42) {
      moods(q < 0.2 ? 'grit' : 'smug', 'idle');
      glare(1);
    } else if (q < 1.0) moods('smug', 'shock');
    else if (q < 1.95) {
      const who = sin((q - 1.0) * 12) > 0;
      moods(who ? 'bellow' : 'grit', who ? 'grit' : 'bellow');
      glare(1);
    } else moods(q > 2.75 ? 'manic' : 'grit', q > 2.85 ? 'manic' : 'grit');
    both((n, s, f) => {
      if (q > 1.95) {
        f.look = 0;
        f.brow = -0.7;
      }
      f.glow = 0.7 * pull;
    });
  }
  // Through the middle and out as far as the cord goes. What goes out must come back.
  const orbit = (w) => {
    const a = PI / 2 + w * 3 * PI,
      r = [
        keys(w, [
          [0, 3.4],
          [0.35, 3.3],
          [0.7, 2.7],
          [1, WOUND[2]],
        ]),
        keys(w, [
          [0, 2.6],
          [0.4, 2.8],
          [0.75, 2.4],
          [1, WOUND[2]],
        ]),
      ];
    return [
      cos(a) * r[0],
      keys(w, [
        [0, 1.9],
        [0.25, 3.4],
        [0.6, 2.2],
        [1, WOUND[1]],
      ]),
      -sin(a) * r[1],
    ];
  };
  function shoot(q, t, calm) {
    const out = clamp01(q / 0.22),
      hit = q - 0.24,
      home = clamp01((q - 0.52) / 0.42),
      w = clamp01((q - 0.94) / 0.92),
      wrap = w;
    const near = ease((q - 0.86) / 0.3);
    const L2 = [
        [0.12, 0.26, 1.35, 2.35, 0.35],
        [0.8, 0.3, 0, 0.9, 0.5],
        [1.3, 0.25, 0, 0.4, 0.35],
        [1.62, 0.22, 0, 0, 0.3],
      ],
      R2 = [
        [0.14, 0.26, -1.35, 2.35, 0.35],
        [0.82, 0.3, 0, 0.9, 0.5],
        [1.36, 0.24, 0, 0.4, 0.35],
        [1.66, 0.2, 0, 0, 0.3],
      ];
    const l = put('L', hops(q, [1.4, 2.0, 0], L2)),
      r = put('R', hops(q, [-1.4, 2.0, 0], R2));
    P.sit = 0;
    P.sag = 0;
    if (q < 0.52)
      ball(
        0,
        max(BALL + 0.02, mix(0.95, 1.7, sin(PI * out)) + (hit > 0 ? 0.5 * abs(sin(hit * 11)) * (1 - hit * 3) : 0)),
        mix(-3.05, 6.85, out) - 0.35 * max(0, hit),
      );
    else if (w <= 0) {
      const o = orbit(0);
      ball(0, mix(BALL + 0.1, o[1], home) + 1.5 * sin(PI * home), mix(6.75, o[2] + ((l.z + r.z) / 2) * 0, home ** 1.3));
    } else ball(...orbit(w));
    K.wrap = wrap;
    const tug = beat(q, 0.18, 0.26, 0.4, 0.62),
      duck = beat(q, 0.62, 0.74, 0.82, 0.96);
    both((n, s, f) => {
      const rest = 1 - ease(q / 0.12);
      P['rx' + n] += 0.36 * rest + 0.22 * tug - 0.1 * duck;
      P['z' + n] += 0.5 * rest + 0.3 * tug;
      P['y' + n] += -0.28 * rest - 0.2 * duck;
      P['ry' + n] += -s * 0.5 * duck;
      P['rz' + n] += s * 0.1 * duck;
      f.glow = 0.6 * (1 - ease(q / 0.5));
    });
    const sq = beat(q, 1.08, 1.13, 1.16, 1.34);
    both((n, s) => {
      P['x' + n] += -s * 0 * sq;
      P['y' + n] -= 0.15 * sq;
    });
    P.nod = 0.1 * sin(w * 9) * sin(PI * w);
    P.tilt = 0.09 * cos(w * 9) * sin(PI * w);
    P.up = 0.12 * ease((w - 0.8) / 0.2);
    if (q < 0.45) moods('manic', 'manic');
    else if (q < 0.95) moods('shock', 'shock');
    else if (q < 1.15) moods('stun', 'stun');
    else moods('shock', 'shock');
    both((n, s, f) => {
      f.brow = q > 0.45 ? 0.8 : -0.6;
      f.look = w > 0 ? -cos(PI / 2 + w * 3 * PI) * -1 : 0;
      f.up = w > 0 && w < 1 ? 0 : -0.3 * near;
    });
  }
  // Tied up: whose fault is it? 1.8 seconds of that, then the cord has had enough.
  function tied(q, t, calm) {
    const free = clamp01((q - 2.15) / 0.75),
      w = 1 - ease(free),
      shoveL = beat(q, 0.35, 0.45, 0.5, 0.75),
      shoveR = beat(q, 0.95, 1.05, 1.1, 1.35),
      wriggle = beat(q, 1.4, 1.5, 1.75, 1.85),
      swell = beat(q, 1.85, 2.08, 2.12, 2.24),
      toss = clamp01((q - 2.9) / 0.62),
      sat = q - 3.52;
    K.wrap = w > 0.002 ? w : 0;
    P.up = 0.12 * w;
    P.tilt =
      -0.2 * shoveL +
      0.2 * shoveR +
      0.05 * ring(q - 0.75, 1.8, 3) -
      0.05 * ring(q - 1.35, 1.8, 4) +
      0.09 * wriggle * sin(q * 44) * calm;
    P.nod = 0.1 * beat(q, 1.85, 2.05, 2.1, 2.2);
    both((n, s) => {
      const j = s > 0 ? shoveL : shoveR;
      P['x' + n] = 0.4 * (shoveR - shoveL);
      P['y' + n] = 0.12 * w + 0.1 * j - 0.12 * swell + 0.1 * wriggle * abs(sin(q * 22));
      P['fp' + n] = 0.22 * w;
      P['fy' + n] = 0.42 * j * w + 0.22 * wriggle * max(0, s * sin(q * 22));
      P['fx' + n] = 0.2 * (shoveR - shoveL);
    });
    if (free < 1) {
      const o = orbit(w),
        k = ease((q - 0) / 0.2);
      ball(
        o[0] +
          (0.85 * (shoveR - shoveL) + 0.42 * ring(q - 0.62, 1.5, 1.6) * (1 - shoveR) - 0.42 * ring(q - 1.22, 1.5, 2)) *
            w *
            k,
        o[1] + 0.22 * max(shoveL, shoveR) * w,
        o[2] + 0.14 * wriggle * sin(q * 30) + 0.1 * max(shoveL, shoveR),
      );
    }
    if (free > 0) {
      // They spin with it, all the way round and back again on their own feet: hop, hop, hop.
      const list = (s) => [
        [2.2 + (s > 0 ? 0 : 0.1), 0.24, 0, 0, 0.45],
        [2.55 + (s > 0 ? 0 : 0.1), 0.24, 0, 0, 0.35],
      ];
      both((n, s) => {
        const h = hops(q, [0, 0, 0], list(s));
        P['y' + n] += h.y - 0.5 * h.low;
        P['fy' + n] = h.y;
        P['ry' + n] = 0;
      });
      P.tilt += 0.12 * sin(free * 14) * sin(PI * free);
      P.nod += 0.1 * cos(free * 14) * sin(PI * free);
    }
    P.sit = toss >= 1 ? 1 : 0;
    if (free >= 1 && toss < 1) {
      const o = orbit(0);
      ball(0, mix(o[1], TOP, toss) + 4 * toss * (1 - toss) * 2.6, mix(o[2], SEAT[2], toss));
      P.sag = 0.2;
    }
    if (sat > 0) {
      const give = beat(sat, -0.01, 0.06, 0.1, 0.4);
      both((n) => {
        P['y' + n] -= 0.75 * give;
      });
      P.jy = 0.3 * abs(sin(sat * 9)) * max(0, 1 - sat * 2.4);
      P.tilt = 0.05 * ring(sat, 3, 5);
    }
    if (q < 0.3) moods('dazed', 'dazed');
    else if (q < 1.4) {
      const l = q < 0.9;
      moods(l ? 'bellow' : 'grit', l ? 'grit' : 'bellow');
      glare(1);
    } else if (q < 1.85) {
      moods('grit', 'grit');
    } else if (q < 2.2) moods('shock', 'shock');
    else if (q < 2.95) moods('stun', 'stun');
    else if (sat < 0) {
      moods('shock', 'shock');
      both((n, s, f) => {
        f.up = 0.9;
        f.look = 0;
      });
    } else if (sat < 0.3) moods('stun', 'stun');
    else {
      moods('smug', 'angry');
      glare(1);
    }
    both((n, s, f) => {
      if (q < 1.85) f.brow = -0.8;
      else f.brow = 0.6;
      if (sat > 0.3) f.brow = 0;
    });
    live.dizzy = 0.9 * beat(q, 2.7, 2.9, 3.3, 3.5);
  }
  // ---- like two pot lids: apart, and together on whatever is between
  const Z1 = 3.1;
  function spread(q, t, calm) {
    const l = put(
        'L',
        hops(
          q,
          [0, 0, 0],
          [
            [0.12, 0.3, 1.2, 0.2, 0.6],
            [0.58, 0.28, 1.95, 0.4, 0.45],
          ],
        ),
      ),
      r = put(
        'R',
        hops(
          q,
          [0, 0, 0],
          [
            [0.12, 0.3, -1.2, 0.2, 0.6],
            [0.58, 0.28, -1.95, 0.4, 0.45],
          ],
        ),
      );
    const g = max(0, q - 0.22),
      down = clamp01(g / 0.32),
      taut = ease((q - 0.85) / 0.5),
      hold = ease((q - 1.3) / 0.15);
    P.sit = g > 0 ? 0 : 1;
    ball(
      (l.x + r.x) / 2,
      mix(TOP, 1.9, down ** 2) +
        0.4 * ring(g - 0.32, 2.4, 4) * (g > 0.32) * (1 - taut) +
        1.55 * taut +
        0.04 * hold * sin(t * 50) * calm,
      0.3,
    );
    P.sag = 0.3 * (1 - taut);
    both((n, s, f) => {
      P['rz' + n] += -s * 0.26 * taut;
      P['x' + n] += s * 0.3 * taut + 0.012 * hold * sin(t * 45 + s) * calm;
      P['y' + n] -= 0.12 * taut;
      P['ry' + n] += -s * 0.1 * taut;
      f.look = taut > 0.3 ? -s * 0.4 : -s;
      f.brow = -0.7 * taut;
      f.glow = 0.6 * taut;
    });
    moods(q < 0.5 ? 'smug' : q < 1.2 ? 'grit' : 'manic', q < 0.5 ? 'smug' : q < 1.2 ? 'grit' : 'manic');
  }
  function slam(q, t, calm) {
    const HIT = 0.3,
      w = q - HIT,
      k = beat(w, -0.005, 0.03, 0.06, 0.28);
    both((n, s, f) => {
      const h = put(n, hops(q, [s * 1.95, 0.4, 0], [[0.02, 0.28, 0, Z1, 0.75]]));
      P['rz' + n] += -s * 0.26 * (1 - ease(q / 0.1)) + s * 0.1 * h.air;
      P['ry' + n] += -s * 0.35 * h.air;
      P['x' + n] += s * 0.1 * max(0, ring(w, 7, 9));
      P['y' + n] -= 0.15 * k;
      f.look = -s * 0.6;
      f.glow = 0.5 * (1 - ease(q / 0.6));
      f.brow = -0.8;
    });
    // The ball had been in the way. Up it goes, and they have time to think about it.
    const T1 = 1.0,
      u = clamp01(w / (T1 - HIT)),
      sat = q - T1;
    P.sit = sat > 0 ? 1 : 0;
    ball(
      0,
      w < 0 ? mix(3.45, 3.9, clamp01(q / HIT)) : mix(3.9, TOP, u) + 4 * u * (1 - u) * 3.6,
      w < 0 ? mix(0.3, Z1 - 0.1, clamp01(q / HIT)) : Z1 + 0.2 * u,
    );
    P.sag = 0.15;
    if (sat > 0) {
      const give = beat(sat, -0.01, 0.05, 0.08, 0.34);
      both((n) => {
        P['y' + n] -= 0.85 * give;
      });
      P.jy = 0.3 * abs(sin(sat * 10)) * max(0, 1 - sat * 3);
    }
    if (w < 0) moods('rage', 'rage');
    else if (w < 0.18) moods('manic', 'manic');
    else if (sat < 0) {
      moods('shock', 'shock');
      both((n, s, f) => {
        f.up = 0.9;
        f.look = 0;
        f.brow = 0.8;
      });
    } else moods('stun', 'stun');
  }
  function homeward(q, t, calm) {
    both((n, s, f) => {
      const d = s > 0 ? 0 : 0.14;
      put(
        n,
        hops(
          q,
          [0, Z1, 0],
          [
            [0.45 + d, 0.28, 0, 2.0, 0.5],
            [0.85 + d, 0.28, 0, 1.0, 0.5],
            [1.25 + d, 0.28, 0, 0, 0.5],
          ],
        ),
      );
      f.brow = 0;
    });
    P.jy = 0.22 * abs(sin((q - 0.45) * 7.8)) * span(clamp01(q / 2), 0.22, 0.85, 0.05);
    P.tilt = 0.04 * sin(q * 9) * (1 - ease((q - 1.5) / 0.4));
    P.jz = 0.12 * span(clamp01(q / 2), 0.2, 0.8, 0.1);
    moods(q < 0.35 ? 'dazed' : q < 1.6 ? 'grit' : 'smug', q < 0.35 ? 'dazed' : 'grit');
    glare(1);
    live.dizzy = 0.7 * (1 - ease(q / 0.5));
  }

  // ---- feelings: never the same one for both, or never at the same moment
  function emote(k, p, t, f, calm, extra) {
    moods(f.mood, f.mood);
    if (k === 'laugh') {
      // One laughs at the other. The other does not see what is funny. Then it is the other way round.
      const on = ease(p / 0.1) * (1 - ease((p - 0.9) / 0.1)),
        turn = ease((p - 0.42) / 0.12),
        h = abs(sin(t * 9));
      both((n, s, e) => {
        const k1 = on * (s > 0 ? 1 - turn : turn);
        P['y' + n] += (0.26 * h - 0.3) * k1 * calm;
        P['rz' + n] += -s * 0.03 * k1;
        e.mood = k1 > 0.5 ? (sin(t * 18) > -0.2 ? 'haha' : 'chuckle') : on > 0.5 ? 'grit' : 'idle';
        e.look = -s;
        e.brow = k1 > 0.5 ? 0.4 : -0.8;
        e.up = 0.3 * k1;
      });
      P.jy = 0.16 * h * on;
      P.tilt = (0.09 - 0.18 * turn) * on;
      P.roll = 0.4 * sin(t * 9) * on;
      P.jx = 0.12 * sin(t * 9) * on;
    } else if (k === 'notice') {
      const u = beat(p, 0.02, 0.2, 0.5, 0.95);
      both((n, s) => {
        P['y' + n] += 0.12 * u;
        P['fp' + n] = 0.2 * u;
        F[n].look = p < 0.5 ? 0 : -s;
      });
      P.jy = 0.35 * beat(p, 0.02, 0.2, 0.25, 0.5);
      moods(p < 0.5 ? 'shock' : 'smug', p < 0.62 ? 'shock' : 'smug');
    } else if (k === 'gasp') {
      // They jump apart, and the ball sees no reason to stay up there. Back, quickly.
      both((n, s, e) => {
        put(
          n,
          hops(
            p * 0.8,
            [0, 0, 0],
            [
              [0.03, 0.2, s * 0.42, 0, 0.45],
              [0.42, 0.2, 0, 0, 0.4],
            ],
          ),
        );
        P['rz' + n] += -s * 0.1 * beat(p, 0.05, 0.25, 0.5, 0.8);
        e.look = 0;
        e.brow = 1;
      });
      P.jy = -0.62 * beat(p, 0.16, 0.36, 0.52, 0.76) + 0.35 * beat(p, 0, 0.1, 0.12, 0.3);
    } else if (k === 'panic') {
      // Every man for himself, as far as the cord goes.
      const q = p * 1.6;
      both((n, s, e) => {
        const d = s > 0 ? 0 : 0.05;
        put(
          n,
          hops(
            q,
            [0, 0, 0],
            [
              [0.1 + d, 0.2, s * 0.9, -0.2, 0.5],
              [0.34 + d, 0.2, s * 1.9, -0.3, 0.45],
              [0.86, 0.26, 0, 0, 0.7],
            ],
          ),
        );
        const run = beat(q, 0.55, 0.62, 0.8, 0.88);
        P['rz' + n] += -s * 0.24 * run;
        P['fp' + n] += 0.25 * max(0, sin(t * 40 + s)) * run;
        P['ry' + n] += s * 0.5 * span(p, 0.06, 0.52, 0.05);
        e.look = q < 0.85 ? s : -s;
        e.mood = q > 1.12 ? (q < 1.35 ? 'stun' : 'grit') : 'shock';
        e.brow = 0.9;
      });
      const u = clamp01((q - 0.86) / 0.36);
      P.sit = q < 0.2 || u >= 1 ? 1 : 0;
      const d = clamp01((q - 0.2) / 0.3);
      ball(
        0,
        u > 0 ? mix(3.0, TOP, u) + 4 * u * (1 - u) * 1.8 : mix(TOP, 2.2, d * d) + 0.8 * ease((q - 0.55) / 0.2),
        0.2 * (1 - d),
      );
      if (u >= 1) P.jy = 0.2 * abs(sin((q - 1.22) * 12)) * max(0, 1 - (q - 1.22) * 4);
    } else if (k === 'fume') {
      both((n, s, e) => {
        const h = max(
          0,
          s > 0 ? beat(p, 0.08, 0.2, 0.22, 0.32) + beat(p, 0.62, 0.74, 0.76, 0.86) : beat(p, 0.35, 0.47, 0.49, 0.59),
        );
        P['fy' + n] = 0.55 * h;
        P['y' + n] += 0.45 * h - 0.2 * (s > 0 ? beat(p, 0.3, 0.34, 0.36, 0.46) : beat(p, 0.57, 0.61, 0.63, 0.73));
        e.mood = h > 0.3 ? 'grit' : 'angry';
        e.brow = -1;
        e.look = p > 0.86 ? -s : 0;
      });
      P.jy = 0.15 * abs(sin(p * 9));
    } else if (k === 'ouch') {
      const hit = sin(extra.from ?? 0.5) >= 0 ? 'L' : 'R',
        o = beat(p, 0, 0.12, 0.25, 0.8);
      both((n, s, e) => {
        const me2 = n === hit;
        P['x' + n] += s * 0.22 * o;
        P['rz' + n] += -s * 0.09 * o;
        P['rx' + n] -= (me2 ? 0.2 : 0.04) * o;
        P['y' + n] -= 0.12 * o;
        e.mood = me2 ? 'stun' : p < 0.5 ? 'shock' : 'chuckle';
        e.look = -s;
      });
      P.jy = -0.12 * o + 0.3 * beat(p, 0.2, 0.4, 0.42, 0.8);
    } else {
      P.nod += f.lean * 0.6;
      P.tilt += f.roll * 0.5;
      both((n) => {
        P['y' + n] -= f.squash;
      });
    }
  }
  // One looks for the way round the other, and the ball looks for both.
  const stair = (u) => {
    const i = floor(u),
      s = (u - i - 0.5) / 0.5;
    return s <= 0 ? [i, 0] : [i + ease(s), s];
  };
  function dizzy(p, t, calm) {
    const on = ease(p / 0.08) * (1 - ease((p - 0.86) / 0.13)),
      a = TAU * ease(p / 0.95),
      q = p * 20;
    P.turn = 0;
    both((n, s, e) => {
      const [i, u] = stair((a / TAU) * 5 + (s > 0 ? 0.5 : 0)),
        at = ((i - (s > 0 ? 0.5 : 0) + (s > 0 ? 0.5 * clamp01(p * 12) : 0)) / 5) * TAU;
      P['o' + n] = a;
      P['u' + n] = mix(a, clamp01(at / TAU) * TAU, on);
      P['fy' + n] = 0.4 * sin(PI * u) * on;
      P['y' + n] += (-0.18 + 0.16 * sin(PI * u)) * on;
      P['x' + n] = s * 0.1 * on;
      P['rx' + n] = 0.1 * sin(q * 0.8 + s) * on;
      P['fp' + n] = 0.2 * sin(PI * u) * on;
      e.mood = p < 0.3 ? 'stun' : 'dazed';
      e.look = sin(q * 0.6 + s);
      e.up = cos(q * 0.6 + s);
    });
    P.tilt = 0.1 * sin(q * 0.55) * on;
    P.nod = 0.08 * cos(q * 0.55) * on;
    P.jx = 0.24 * sin(q * 0.55 + 0.6) * on;
    P.jz = 0.18 * cos(q * 0.55 + 0.6) * on;
    P.jy = 0.06 * on;
    P.roll = q * 0.4 * on;
    live.dizzy = on;
  }
  function fidget(t, calm) {
    const own = t - since,
      nudge = now(own, 8.6, 3.2, 0.6),
      nap = now(own, 8.6, 3.6, 4.6); // from the moment he has nothing to do, so nobody drops in halfway through
    if (nudge >= 0) {
      // Move over. You move over. The ball rolls; nobody breathes. It rolls back.
      const q = nudge * 3.2,
        a = beat(q, 0.15, 0.27, 0.32, 0.6),
        b = beat(q, 0.62, 0.72, 0.8, 1.15),
        tip = beat(q, 0.72, 1.15, 1.5, 2.1),
        hush = span(clamp01(q / 3.2), 0.27, 0.62, 0.05);
      P.tilt = -0.05 * a + 0.06 * b + 0.1 * tip;
      both((n, s, e) => {
        P['x' + n] = -0.18 * a + 0.24 * b + 0.1 * tip;
        P['y' + n] += (s > 0 ? 0.14 * a : 0.18 * b) - 0.08 * hush;
        e.mood =
          hush > 0.4
            ? 'shock'
            : q < 0.5
              ? s > 0
                ? 'grit'
                : 'idle'
              : q < 0.95
                ? s > 0
                  ? 'shock'
                  : 'grit'
                : q < 2.5
                  ? 'dazed'
                  : s > 0
                    ? 'smug'
                    : 'angry';
        e.look = hush > 0.3 ? 0.7 : -s;
        e.up = hush;
        e.brow = hush > 0.3 ? 0.9 : -0.3;
      });
      P.jx = 0.62 * tip - 0.1 * ring(q - 2.05, 1.8, 3);
      P.jy = 0.2 * tip;
      P.roll = 1.1 * tip;
      P.jz = 0.02;
    } else if (nap >= 0) {
      // One dozes off against the other. The other steps aside. The cord does not find that funny.
      const q = nap * 3.6,
        doze = ease(q / 0.5) * (1 - ease((q - 1.62) / 0.1)),
        tipL = keys(q, [
          [1.05, 0],
          [1.62, 0.42, 'c'],
          [1.95, 0.3, 'o'],
          [2.15, 0],
        ]),
        l = hops(
          q,
          [0, 0, 0],
          [
            [0.72, 0.28, 0.85, 0, 0.35],
            [1.92, 0.24, 0, 0, 0.5],
          ],
        );
      P.kn = 0;
      put('L', l);
      P.rxR = 0.05 * doze;
      P.yR += -0.1 * doze + 0.05 * sin(q * 5) * doze;
      P.rzR = -0.05 * doze * 0 - tipL;
      P.xR = 0.55 * tipL + 0.02;
      P.yR += -0.12 * tipL;
      P.fpR = 0;
      const fall = ease((q - 0.86) / 0.16),
        up = clamp01((q - 1.95) / 0.42),
        sat = q - 2.37;
      P.sit = q < 0.86 || up >= 1 ? 1 : 0;
      ball(
        0.35,
        q < 1.95
          ? mix(TOP, 3.2, fall ** 2) + 0.3 * ring(q - 1.02, 2.6, 4) * (q > 1.02)
          : mix(3.2, TOP, up) + 4 * up * (1 - up) * 1.6,
        0.5 * fall * (1 - up) + 0.2,
      );
      if (sat > 0) {
        P.jy = 0.25 * abs(sin(sat * 10)) * max(0, 1 - sat * 2.6);
        both((n) => {
          P['y' + n] -= 0.5 * beat(sat, -0.01, 0.06, 0.09, 0.35);
        });
        P.tilt = 0.05 * ring(sat, 3, 5);
      }
      F.R.mood = q < 0.28 ? 'yawn' : q < 1.5 ? 'sleepy' : q < 2.4 ? 'shock' : 'angry';
      F.L.mood = q < 0.6 ? 'idle' : q < 1.6 ? 'smug' : q < 2.15 ? 'haha' : q < 2.6 ? 'stun' : 'chuckle';
      F.R.look = q > 2.4 ? 1 : 0;
      F.L.look = -1;
      F.R.up = q < 1.5 ? -0.6 : 0;
      F.R.brow = q > 2.4 ? -1 : 0.3;
    }
  }
  function strut(p) {
    const s = sin(p * TAU);
    P.tilt = 0.05 * s;
    both((n, k, e) => {
      P['y' + n] += 0.1 * k * s;
      e.mood = 'smug';
    });
  }

  // ---- the hook opens: no ball. The cord does what cords do, and there they are: complete, and inside out.
  function disarmed(p, t, calm) {
    const q = p * GONE,
      un = clamp01(q / 0.62),
      SNAP = 1.42;
    lost();
    K.gone = false;
    P.sit = 0;
    K.wrap = max(0, 1 - ease(un));
    const w = K.wrap,
      roll = clamp01((q - 0.12) / 1.3),
      drop = clamp01(q / 0.16);
    ball(mix(0, -3.6, ease(roll) ** 0.9), mix(WOUND[1], BALL + 0.04, drop), mix(WOUND[2], 3.4, 1 - (1 - roll) ** 2));
    P.ballRoll = 5.6 * (1 - (1 - roll) ** 2);
    P.hang = 0.95;
    P.back = 0.1;
    P.sag = 0.5;
    const SEEK = 2.2,
      l = hops(
        q,
        [0, 0, 0],
        [
          [0.06, 0.26, 0.5, 0, 0.5],
          [0.44, 0.28, 1.9, 0, 0.6],
          [1.08, 0.34, -1.53, 0, 0.5],
          [4.05, 0.32, -0.75, 1.75, 0.55],
          [4.46, 0.3, 0.6, 1.5, 0.55],
          [4.85, 0.26, 0, 0, 0.45],
        ],
      ),
      r = hops(
        q,
        [0, 0, 0],
        [
          [0.06, 0.26, -0.5, 0, 0.5],
          [0.46, 0.28, -1.9, 0, 0.6],
          [1.08, 0.34, 1.53, 0, 0.5],
          [4.1, 0.32, 0.75, -1.55, 0.55],
          [4.5, 0.3, -0.6, -1.4, 0.55],
          [4.88, 0.24, 0, 0, 0.45],
        ],
      );
    put('L', l);
    put('R', r);
    // Past each other: one in front, one behind.
    const pass = sin(PI * clamp01((q - 1.08) / 0.34));
    P.zL += 1.35 * pass;
    P.fzL += 1.35 * pass;
    P.zR -= 1.35 * pass;
    P.fzR -= 1.35 * pass;
    const out = beat(q, 0.72, 0.85, 1.0, 1.12),
      clang = ring(q - SNAP, 5, 7);
    both((n, s, e) => {
      P['rz' + n] += -s * 0.22 * out - s * 0.06 * clang;
      P['x' + n] += s * 0.25 * out;
    });
    P.sag = q > 1.1 && q < 4.8 ? -0.75 : 0.45;
    P.hang = q > 1.1 && q < 4.8 ? 0 : 0.8;
    P.back = q > 1.1 && q < 4.8 ? 0 : 0.5;
    // Where is he? He was here a moment ago.
    const seek = span(clamp01((q - 1.95) / 1.75), 0, 1, 0.12) * (q > 1.95 && q < 3.7),
      sh = sin((q - 1.95) * 6.5),
      oh = beat(q, 3.55, 3.68, 3.8, 4.0),
      sad = ease((q - 5.15) / 0.5);
    both((n, s, e) => {
      P['ry' + n] += (-s * 0.34 + 0.16 * s * sh) * seek;
      P['fr' + n] += 0;
      P['rx' + n] += 0.07 * seek * abs(sh);
      P['y' + n] += 0.12 * oh - 0.16 * sad;
      P['rx' + n] += 0.05 * sad;
      e.look = q < SNAP ? 0 : seek > 0.2 ? -s : q < 4 ? s : q < 5.6 ? -s : 0;
      e.up = 0.4 * seek * sh - 0.6 * sad * (q > 5.6);
      e.brow = 0.8;
      e.mood =
        q < 0.7
          ? 'stun'
          : q < SNAP
            ? 'shock'
            : q < 1.95
              ? 'dazed'
              : q < 3.5
                ? sh * s > 0
                  ? 'shock'
                  : 'dazed'
                : q < 5.1
                  ? 'shock'
                  : q < 5.6
                    ? 'grit'
                    : 'shock';
    });
    P.tilt = 0.06 * clang + 0.05 * ring(q - 5.12, 4, 6);
    P.nod = 0.07 * sad;
    live.dizzy = 0.8 * beat(q, 1.42, 1.5, 1.8, 1.95);
  }
  // A book that would like to stay shut.
  function surrender(p, t, calm) {
    const q = p * 4,
      shut = 1.25 - CX + 0.03,
      A = PI / 2,
      open = beat(q, 1.2, 1.5, 3.0, 3.2),
      l = hops(
        q,
        [0, 0, 0],
        [
          [0.05, 0.3, shut, 0, 0.45, -A],
          [3.12, 0.3, 0, 0, 0.45, 0],
        ],
      ),
      r = hops(
        q,
        [0, 0, 0],
        [
          [0.09, 0.3, -shut, 0, 0.45, A],
          [3.2, 0.3, 0, 0, 0.45, 0],
        ],
      );
    lost();
    put('L', l);
    put('R', r);
    P.sag = 0.1;
    P.hang = 0.8;
    P.back = 0.3;
    const mid = beat(q, 0.05, 0.17, 0.25, 0.36) + beat(q, 3.12, 3.24, 3.34, 3.5),
      you = beat(q, 1.95, 2.05, 2.12, 2.32),
      no = beat(q, 2.42, 2.52, 2.6, 2.85),
      bouts = (x) => (beat(x, 0.48, 0.55, 0.78, 0.86) + beat(x, 1.0, 1.05, 1.15, 1.2)) * calm;
    both((n, s, e) => {
      P['x' + n] += s * (0.42 * mid + 0.16 * open + 0.02 * abs(sin(t * 31.5)) * bouts(q - (s > 0 ? 0 : 0.04)));
      P['rz' + n] += 0.022 * sin(t * 63) * bouts(q - (s > 0 ? 0 : 0.04));
      P['ry' + n] += s * 0.52 * open;
      P['y' + n] -= 0.22 * (1 - ease((q - 3.0) / 0.4)) * ease(q / 0.3);
      const pushed = s > 0 ? no : you,
        pushing = s > 0 ? you : no;
      P['z' + n] += 0.55 * pushed - 0.05 * pushing;
      P['rx' + n] += -0.1 * pushed;
      P['x' + n] += -s * 0.1 * pushing;
      e.mood = q < 1.2 ? 'blink' : q < 3.1 ? (pushed > 0.2 ? 'shock' : pushing > 0.2 ? 'grit' : 'dazed') : 'shock';
      e.look = q < 1.2 ? 0 : q < 3.1 ? (pushing > 0.2 ? -s * 0.4 : s) : 0;
      e.brow = 1;
    });
    P.nod = 0.05 * ease((q - 3.4) / 0.4);
  }
  // Skipping rope. One, two. One, two. They both notice it at the same time.
  function helps(p, t, calm) {
    P.jump = 1;
    const a = p * 2 * TAU,
      X = 2.55 - CX,
      b = max(0, cos(a)) ** 3;
    lost();
    K.gone = true;
    K.off = true;
    K.rope = true;
    P.swing = a;
    P.sag = 4.05;
    P.hang = 0;
    P.back = 0;
    both((n, s, e) => {
      P['x' + n] = P['fx' + n] = s * X;
      P['y' + n] = -0.42 + 0.14 * cos(a + PI) * 1;
      P['ry' + n] = -s * 0.3;
      P['fr' + n] = -s * 0.3;
      P['rz' + n] = s * 0.05 + s * 0.05 * cos(a);
      P['rx' + n] = 0.06 * sin(a);
      P['x' + n] += s * 0.1 * b;
      e.mood = p > 0.08 && sin(a * 2) > -0.6 ? 'haha' : 'chuckle';
      e.look = -s * 0.7;
      e.up = 0.5 * cos(a + PI);
      e.brow = 0.6;
    });
  }
  // The ball goes up, comes down, and does what the saw has not finished.
  function split(q, t, calm) {
    const up = clamp01((q - 0.12) / 0.62),
      HIT = 0.74,
      w = q - HIT,
      a =
        (PI / 2) *
        keys(w, [
          [0, 0],
          [0.56, 1, 'c'],
          [0.7, 0.94, 'o'],
          [0.84, 1, 'i'],
        ]),
      k = clamp01(w / 0.56);
    P.sit = q < 0.12 ? 1 : 0;
    const r = clamp01(w / 0.42),
      rest = BALL + 0.0;
    ball(
      0,
      w < 0
        ? TOP + 4 * up * (1 - up) * 2.7 - 0.45 * up ** 6
        : max(rest, mix(TOP - 0.45, rest, r * r)) +
            0.55 * abs(sin((w - 0.42) * 9)) * max(0, 1 - (w - 0.42) * 2) * (w > 0.42),
      mix(0.2, 0.35, r),
    );
    P.sag = 0.5;
    both((n, s, e) => {
      const ca = cos(a),
        sa = sin(a);
      P['rz' + n] = -s * a;
      P['x' + n] = s * (1.5 - 0.735 * ca + MID * sa - CX - 0.75 * sa);
      P['y' + n] = 0.8 * sa + MID * ca - MID;
      P['tuck' + n] = ease(w / 0.15);
      P['fx' + n] = s * 0.2 * ease(w / 0.1);
      P['ry' + n] = 0;
      if (w < 0) {
        P['x' + n] = 0;
        P['y' + n] = -0.5 * beat(q, 0, 0.09, 0.11, 0.2);
      } else if (w < 0.1) P['y' + n] -= 0.1 * sin(PI * w * 10);
      e.mood = q < 0.12 ? 'stun' : w < 0 ? 'shock' : w < 0.25 ? 'stun' : 'ko';
      e.up = w < 0 ? 0.9 : 0;
      e.look = w < 0 ? 0 : s;
      e.brow = 0.8;
      e.glow = 0;
    });
    P.loose = 1 - k;
    P.tilt *= 1 - k;
    P.nod *= 1 - k;
  }

  // ---- numbers into joints
  const v = V(),
    u0 = V(),
    A = { L: V(), R: V() },
    hipAt = V(),
    ankle = V(),
    pole = V(),
    hook = V(),
    eye = V(),
    ax = V(),
    az = V(),
    way = V(),
    e = new T.Euler(),
    q = new T.Quaternion(),
    q1 = new T.Quaternion(),
    all = new T.Quaternion(),
    turned = new T.Quaternion(),
    m = new T.Matrix4(),
    PIVOT = V(0, 1.9, 0),
    about = (p, a) => {
      const c = cos(a),
        s = sin(a),
        x = p.x,
        z = p.z;
      p.x = x * c + z * s;
      p.z = -x * s + z * c;
    };
  function apply() {
    const c = P.calm ?? 1;
    rehang(J, me.nodes);
    all.setFromEuler(e.set(P.nod + G.nod.x * c * P.loose, 0, P.tilt + G.tilt.x * c * P.loose));
    slack = 0;
    let gap = 0;
    for (const n of TWO) {
      const s = SIGN[n],
        b = J['half' + n],
        o = P['o' + n];
      b.position.set(s * CX + P['x' + n], MID + P['y' + n] + G.bob.x * c * P.loose, P['z' + n]);
      b.quaternion.setFromEuler(e.set(P['rx' + n], P['ry' + n], P['rz' + n], 'YXZ'));
      b.position.sub(PIVOT).applyQuaternion(all).add(PIVOT);
      b.quaternion.premultiply(all);
      const f = P['fp' + n],
        back = f >= 0 ? 0.9 : -0.74;
      turned.setFromEuler(e.set(f, P['fr' + n], 0, 'YXZ'));
      ankle.set(0, ANKLE, -back).applyQuaternion(turned);
      v.set(0, 0, back).applyQuaternion(q.setFromAxisAngle(UP, P['fr' + n]));
      ankle.add(v);
      ankle.x += s * CX + P['fx' + n];
      ankle.y += P['fy' + n];
      ankle.z += P['fz' + n];
      if (o) {
        about(b.position, o);
        b.quaternion.premultiply(q.setFromAxisAngle(UP, o));
      }
      if (P['u' + n]) {
        about(ankle, P['u' + n]);
        turned.premultiply(q.setFromAxisAngle(UP, P['u' + n]));
      }
      const k = P['tuck' + n];
      if (k) {
        v.set(0, HIP - 0.98, 0.05)
          .applyQuaternion(b.quaternion)
          .add(b.position);
        ankle.lerp(v, k);
        turned.slerp(b.quaternion, k);
      }
      // One leg cannot reach farther than it is long: he comes down to it.
      for (let i = 0; i < 6; i++) {
        hipAt.set(0, HIP, 0).applyQuaternion(b.quaternion).add(b.position);
        const over = hipAt.distanceTo(ankle) - (THIGH + SHIN - 0.015);
        if (over <= 0 || k > 0.5) break;
        b.position.y -= over * 1.1;
      }
      hipAt.set(0, HIP, 0).applyQuaternion(b.quaternion).add(b.position);
      pole
        .set(s * P['kn' + n], 0, 1)
        .applyQuaternion(k > 0.5 ? b.quaternion : q.setFromAxisAngle(UP, P['fr' + n] + P['u' + n]));
      slack = max(slack, leg(J['thigh' + n], J['shin' + n], J['foot' + n], b, hipAt, ankle, pole, turned, THIGH, SHIN));
      A[n]
        .set(s * ANCHOR[0] - s * CX, ANCHOR[1], ANCHOR[2])
        .applyQuaternion(b.quaternion)
        .add(b.position);
      gap += b.position.y / 2;
      J['key' + n].rotation.z = s * (0.5 * floor((P.t ?? 0) / 0.9 + (s > 0 ? 0 : 0.5)) + G.key.x * c);
      J['drum' + n].rotation.z = 0;
    }
    // The ball: in its seat or on its way.
    const B = J.ball;
    v.copy(J.halfL.position).add(J.halfR.position).multiplyScalar(0.5);
    u0.set(SEAT[0] + P.jx, SEAT[1] + P.jy + G.ball.x * c, SEAT[2] + P.jz)
      .applyQuaternion(all)
      .add(v);
    if (P.oL) (about(u0.sub(v), P.oL), u0.add(v));
    B.position.set(P.bx, P.by, P.bz).lerp(u0, P.sit);
    ax.subVectors(A.L, A.R);
    if (ax.lengthSq() < 1e-6) ax.set(1, 0, 0);
    const wide = ax.length();
    ax.normalize();
    way.copy(A.L).add(A.R).multiplyScalar(0.5);
    eye.subVectors(way, B.position);
    if (K.wrap > 0) {
      const t = K.wrap * 3 * PI + PI / 2;
      coil(t, 0, v);
      eye.subVectors(v, B.position);
      if (K.wrap > 0.9) eye.lerp(u0.set(0, 1.12, -0.72), (K.wrap - 0.9) * 10);
    }
    eye.normalize();
    u0.set(sin(P.roll) * 0.5, 0.2 + 0.3 * P.jy, -1)
      .normalize()
      .applyQuaternion(all);
    if (P.oL) about(u0, P.oL);
    eye.lerp(u0, P.sit).normalize();
    if (K.off) {
      ball2();
      hook.copy(way);
      const bow = K.rope ? 0 : P.hang;
      hook.y -= bow;
      v.set(0, 0, -P.back);
      hook.add(v);
      eye.copy(UP);
      if (K.rope) {
        v.set(0, -cos(P.swing) * (cos(P.swing) < 0 ? 0.72 : 1), sin(P.swing)).multiplyScalar(P.sag);
        hook.add(v);
        eye.copy(v).negate().normalize();
      } else if (P.sag < 0) hook.y += 0.35 - P.sag * 0.6 + 0.25 * G.cord.x * c;
    } else {
      basis(B, eye);
      hook.copy(B.position).addScaledVector(eye, HOOK);
    }
    J.hook.position.copy(hook);
    basis(J.hook, eye);
    J.gate.rotation.x = K.open ? -0.95 : 0;
    J.hook.visible = !K.rope;
    B.visible = !K.gone;
    cord(wide);
    chum();
    both((n, s, f) => {
      const g = me.face[n];
      g.express(f.mood);
      g.look(max(-1, min(1, f.look)), max(-1, min(1, f.up)));
      g.brow = f.brow;
      g.glow = max(f.glow, S.enraged ? 0.35 : 0);
      g.flash = clamp01(S.flash ?? 0) * 0.6;
      g.reduce = !!S.reduce;
    });
    if (me.paint) me.paint.shared.uFlash.value = clamp01(S.flash ?? 0) * 0.12;
  }
  // The little one goes up a moment before the cord comes past his feet, and blinks at whoever is looking.
  function chum() {
    const j = J.chum;
    j.visible = P.jump > 0.5;
    if (!j.visible) return;
    const c = ((P.swing / TAU + 0.5) % 1) - 0.5,
      u = clamp01((c + 0.24) / 0.48),
      n = floor(P.swing / TAU + 0.5) % 2 ? 1 : -1,
      air = u > 0 && u < 1,
      give = beat(c, -0.34, -0.26, -0.25, -0.2) + beat(c, 0.22, 0.26, 0.28, 0.4);
    j.position.set(0, 0.44 + 4 * u * (1 - u) * 1.75 - 0.12 * give, 0.5);
    j.scale.set(1 + 0.14 * give, 1 - 0.24 * give, 1 + 0.14 * give);
    j.rotation.set(air ? -0.25 * sin(TAU * u) : 0, 0.3 * n * (air ? 1 - 2 * u : 0), 0.16 * n * sin(PI * u));
  }
  // A thing on the cord: its y away from the ball, its x along the cord.
  function basis(j, y) {
    az.crossVectors(ax, y);
    if (az.lengthSq() < 1e-4) az.set(0, 0, 1);
    az.normalize();
    u0.crossVectors(y, az).normalize();
    j.quaternion.setFromRotationMatrix(m.makeBasis(u0, y, az));
  }
  // Off the hook it rolls on the floor, its eye to the side.
  function ball2() {
    q.setFromUnitVectors(UP, v.set(-0.34, 0, -0.94)).multiply(q1.setFromAxisAngle(UP, -(P.ballRoll ?? 0)));
    J.ball.quaternion.identity().slerp(q, clamp01((P.ballRoll ?? 0) / 1.6));
  }
  // The way round both halves: angle 90 degrees = behind them, on over his right side to the front. Front above the face, and front below it.
  const HIGH = [
    [PI / 2, 1.46],
    [1.25 * PI, 1.24],
    [1.75 * PI, 1.24],
    [2 * PI, 0.8],
    [2.5 * PI, -0.05],
    [3 * PI, -0.95],
    [3.25 * PI, -1.45],
    [3.5 * PI, -1.42],
  ];
  function coil(a, off, o) {
    const wx = 1.5 + 0.24 + 0.5 * max(0, P.xL - P.xR),
      wz = 1.1 + 0.26,
      cx = cos(a),
      cz = -sin(a),
      r = 1 / ((abs(cx) / wx) ** 6 + (abs(cz) / wz) ** 6) ** (1 / 6);
    let y = HIGH.at(-1)[1];
    for (let i = 1; i < HIGH.length; i++)
      if (a < HIGH[i][0]) {
        const [a0, y0] = HIGH[i - 1],
          [a1, y1] = HIGH[i];
        y = mix(y0, y1, max(0, a - a0) / (a1 - a0));
        break;
      }
    o.set(cx * r, y + off, cz * r).applyQuaternion(all);
    v2.copy(J.halfL.position).add(J.halfR.position).multiplyScalar(0.5);
    return o.add(v2);
  }
  const v2 = V(),
    c1 = V(),
    c2 = V(),
    pt = V();
  function strand(n, k, o) {
    const s = SIGN[n],
      a = A[n];
    if (K.wrap > 0) {
      const end = PI / 2 + K.wrap * 3 * PI,
        l1 = 1.1,
        l2 = K.wrap * 21,
        l3 = 0.6 + 2.5 * (1 - K.wrap),
        l = l1 + l2 + l3,
        d = k * l,
        off = s * 0.19;
      if (d < l1) return o.lerpVectors(a, coil(PI / 2, off, c1), d / l1);
      if (d < l1 + l2)
        return coil(PI / 2 + ((d - l1) / l2) * (end - PI / 2), off * (1 - 0.8 * ease((d - l1 - l2 + 1) / 1)), o);
      return o.lerpVectors(coil(end, off * 0.2, c1), hook, (d - l1 - l2) / l3);
    }
    if (K.rope) {
      const x = (1 - k) * 0.5;
      return o.lerpVectors(way, a, 2 * x).add(c1.subVectors(hook, way).multiplyScalar(1 - 4 * x * x));
    }
    // A bow: out of the drum, and through the collar without a kink.
    const d = a.distanceTo(hook),
      h = 1 - k;
    c1.lerpVectors(a, hook, 0.33);
    c1.y -= P.sag * min(1, d * 0.4) + 0.25 * G.cord.x * (P.calm ?? 1);
    if (P.sit > 0.5 && !K.off) c1.z -= 0.25;
    c2.copy(hook).addScaledVector(ax, s * min(0.75, 0.3 * d));
    c2.y -= 0.3 * max(0, P.sag);
    return o
      .set(0, 0, 0)
      .addScaledVector(a, h * h * h)
      .addScaledVector(c1, 3 * h * h * k)
      .addScaledVector(c2, 3 * h * k * k)
      .addScaledVector(hook, k * k * k);
  }
  function cord(wide) {
    const long = K.wrap > 0 ? 9 : K.rope ? 9 : A.L.distanceTo(hook) + A.R.distanceTo(hook),
      thin = max(0.68, min(1, sqrt(3.4 / long)));
    me.cord.set(
      (u, o) => (u < 0.5 ? strand('L', u * 2, o) : strand('R', 2 - u * 2, o)),
      (u, i) => thin * (i % 2 ? 1.05 : 0.9) * (u < 0.015 || u > 0.985 ? 0.8 : 1),
    );
  }

  const CYCLIC = new Set(['oL', 'oR', 'uL', 'uR', 'swing', 'roll']);
  function pose(s) {
    S = s;
    clock.value = s.time ?? 0;
    const { time: t = 0, phase: k = 'idle' } = s,
      name = k + (s.extra?.act ?? '') + (s.mode ?? '') + (k === 'idle' && s.move > 0.05 ? 'walk' : ''),
      old = P,
      sat = old.sit;
    if (name !== wasK || t < wasT) since = t;
    aim(s);
    if (name !== wasK || t < wasT) {
      from =
        k !== 'strike' && t >= wasT && t - wasT < 0.12 && sat === P.sit && !(s.extra?.act === 'disarmed') ? old : null;
      start = t;
    }
    wasK = name;
    wasT = t;
    const left = from ? 1 - ease((t - start) / 0.2) : 0;
    const aimed = { L: [P.fxL, P.fzL], R: [P.fxR, P.fzR] };
    if (left > 0)
      for (const n in P)
        if (typeof P[n] === 'number' && n !== 't' && n !== 'calm' && n !== 'sit' && n !== 'jump') {
          let o = from[n] ?? P[n];
          if (CYCLIC.has(n)) o -= TAU * Math.round((o - P[n]) / TAU);
          P[n] = mix(P[n], o, left);
        }
    // Whoever has to stand somewhere else goes there through the air.
    if (left > 0)
      for (const n of TWO)
        P['fy' + n] +=
          min(0.5, 0.8 * hypot(aimed[n][0] - from['fx' + n], aimed[n][1] - from['fz' + n])) * sin(PI * left);
    apply();
  }
  // ---- time passes
  const rootWas = V(),
    air = { L: false, R: false },
    mem = {};
  const emit = (n, on, o) => me.fx?.emit?.(n, { on: J[on], ...o });
  function tick(dt) {
    if (dt > 0) {
      dt = min(dt, 0.1);
      v.copy(me.root.position).divideScalar(me.root.scale.x || 1);
      const go = hypot(v.x - rootWas.x, v.z - rootWas.z) / dt;
      speed = go > 0.4 && go < 12 ? mix(speed ?? go, go, 0.35) : null;
      rootWas.copy(v);
      if ((S.flash ?? 0) > 0.7 && (prev.flash ?? 0) < 0.5) {
        const a = S.extra?.from ?? 0;
        G.nod.v += 1.4 * cos(a);
        G.tilt.v -= 1.4 * sin(a);
        G.bob.v -= 1.6;
        G.ball.v += 3;
        G.cord.v += 6;
      }
      for (const n of TWO) {
        const up = P['fy' + n] > 0.12;
        if (air[n] && !up && S.phase !== 'die') {
          emit('puff', 'foot' + n, { at: [0, -ANKLE, 0.2], n: 4, r: 0.2 });
          G.bob.v -= 0.7;
          G.ball.v += P.sit ? 1.6 : 0;
          G.cord.v -= 3;
          G.key.v += 6;
        }
        air[n] = up;
      }
      run(G.nod, dt, P.nod);
      run(G.tilt, dt, P.tilt);
      run(G.bob, dt);
      run(G.ball, dt);
      if (G.ball.x < 0) {
        G.ball.x *= 0.3;
        G.ball.v = abs(G.ball.v) * 0.45;
      }
      run(G.cord, dt);
      run(G.key, dt, floor((P.t ?? 0) / 0.9) * 0.5);
      const b = floor(((S.time ?? 0) + 0.7) / 2.3);
      if (b !== winks) {
        winks = b;
        if (S.phase === 'idle') me.face[b % 2 ? 'L' : 'R'].blink();
      }
      events();
      apply();
    }
    me.face.tick(dt);
  }
  const clang = (y = 0.2, z = 1.3, on = 'all') => {
    emit('clink', on, { at: [0, MID + y, z], dir: [0, 0, 1], r: 0.9 });
    emit('sparks', on, { at: [0, MID + y, z], n: 18, speed: 5 });
    G.cord.v += 8;
    G.ball.v += 2;
  };
  function events() {
    const k = S.phase,
      p = S.p ?? 0,
      what = k + (S.extra?.act ?? '') + (S.mode ?? ''),
      old = prev.what === what && p >= prev.p ? prev.p : 0,
      over = (x) => p >= x && old < x;
    prev = { what, p, flash: S.flash ?? 0 };
    if (what === 'wind') {
      if (over(0.92 / WIND)) {
        G.cord.v -= 8;
        emit('puff', 'all', { at: [0, 0.05, 0], n: 3, r: 0.2 });
      }
      if (p > 0.7 && floor(p * 40) !== mem.w) {
        mem.w = floor(p * 40);
        emit('puff', 'all', { at: [0, 0.05, P.bz], n: 1, r: 0.22 });
      }
    } else if (what === 'strike') {
      if (over(0.03))
        emit('slash', 'all', {
          at: [0, 1.4, 2],
          axis: [1, 0, 0],
          dir: [0, 0.2, 1],
          r: 2.6,
          sweep: 1.2,
          color: 'cream',
          wide: 0.2,
        });
      if (over(0.235 / SHOT)) {
        emit('clink', 'all', { at: [0, 0.8, 6.9], dir: [0, 1, 0], r: 1.3 });
        emit('puff', 'all', { at: [0, 0.1, 6.9], n: 14, r: 0.45, speed: 3.5 });
        emit('chips', 'all', { at: [0, 0.3, 6.9], n: 22, speed: 6, colors: ['steel', 'cream'], size: 0.09 });
      }
      if (over(1.12 / SHOT)) clang();
      for (const x of [1.05, 1.32, 1.6])
        if (over(x / SHOT))
          emit('slash', 'all', {
            at: [0, 2.8, 0],
            axis: [0, 1, 0],
            dir: [cos(x * 9), 0, sin(x * 9)],
            r: 3.0,
            sweep: 2.4,
            color: 'cream',
            wide: 0.1,
          });
      if (over(1.86 / SHOT)) emit('clink', 'hook', { at: [0, 0, 0.2], dir: [0, 0, 1], r: 0.5 });
    } else if (what === 'recover') {
      if (over(2.16 / TIED))
        emit('slash', 'all', {
          at: [0, 2.6, 0],
          axis: [0, 1, 0],
          dir: [1, 0, 0],
          r: 2.9,
          sweep: -5,
          color: 'cream',
          wide: 0.1,
        });
      if (over(3.52 / TIED)) clang(1.4, 0.9);
    } else if (what === 'strikeclap') {
      if (over(0.3 / CLAP[1])) {
        clang(0, Z1 + 1.3);
        emit('puff', 'all', { at: [0, 0.1, Z1 + 1.2], n: 10, r: 0.4, speed: 3 });
        emit('slash', 'all', {
          at: [0, MID, Z1 + 1.4],
          axis: [0, 0, 1],
          dir: [0, 1, 0],
          r: 2.0,
          sweep: 5.5,
          color: 'cream',
          wide: 0.12,
        });
      }
      if (over(1.0 / CLAP[1])) clang(1.4, Z1 + 0.9);
    } else if (k === 'panic' && over(1.12 / 1.6)) clang();
    else if (k === 'gasp' && over(0.78)) clang(1.0);
    else if (k === 'laugh') {
      const a = floor(((S.time ?? 0) * 9) / PI);
      if (a !== mem.h) {
        mem.h = a;
        emit('sparks', 'all', { at: [0, MID + 1.2, 0.8], n: 2, speed: 1.5 });
      }
    } else if (k === 'die') {
      if (over(0.74 / 2.6)) clang(1.2, 0.6);
      if (over(1.3 / 2.6)) {
        for (const s of [-1, 1]) emit('puff', 'all', { at: [s * 3.6, 0.1, 0.4], n: 9, r: 0.36, speed: 3 });
        emit('chips', 'all', {
          at: [0, 0.8, 0.6],
          n: 26,
          speed: 5,
          colors: ['red', 'blue', 'yellow', 'steel'],
          size: 0.09,
        });
      }
    } else if (what === 'actdisarmed') {
      const g = (x) => over(x / GONE);
      if (g(0.02)) {
        emit('clink', 'hook', { at: [0, -0.4, 0.3], dir: [0, 0, 1], r: 0.7 });
        emit('sparks', 'hook', { at: [0, -0.4, 0], n: 18 });
      }
      if (g(0.17)) emit('puff', 'ball', { at: [0, -0.7, 0], n: 7 });
      if (g(1.42) || g(5.12)) clang();
    } else if (what === 'actsurrender' && over(0.36 / 4)) emit('sparks', 'all', { at: [0, MID, 0.9], n: 8 });
    else if (what === 'acthelps' && [0.0, 0.5].some((x) => over(x + 0.005)))
      emit('puff', 'all', { at: [0, 0.05, 0], n: 3, r: 0.18, speed: 1 });
  }
  pose(S);
  const mouth = (me.mouth = (target = new T.Vector3()) => {
    J.hook.updateWorldMatrix(true, false);
    return target.set(0, 0, 0).applyMatrix4(J.hook.matrixWorld);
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
const UP = new T.Vector3(0, 1, 0);
void atan2;
