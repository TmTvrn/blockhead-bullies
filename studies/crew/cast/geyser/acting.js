// How geyser moves. ONE number runs him: the angle of his flywheel. crank -> rod -> beam -> link -> bellows is solved from it (`solve`),
// so he cannot look, laugh or be afraid without his wheel turning. Only when the wheel is gone does the beam hang free.
// `aim()` turns a state into plain numbers, `apply()` turns numbers and springs into joints, `tick()` lets the springs run.
import * as T from 'three';
import { ease, clamp01 } from '../../../../game/src/core/math.js';
import { PI, sin, cos, max, min, abs, beat, now, span } from '../../../../game/src/actors/kit/curves.js';
import { feel } from '../../../../game/src/actors/kit/feel.js';
import { ANKLE, AXLE, BED, CRANK, FEET, FLOOR, LINK, PIN, PIVOT, ROD, SOCKET, TAIL, WHEEL } from './model.js';
import { V, mix, flight, slide, inAll, putInAll, pieces } from '../../kit/acting/pieces.js';
import { springOf as spring, run } from '../../kit/springs.js';
import { weld } from '../../kit/weld.js';
const { floor, hypot, atan2, sqrt, round } = Math,
  TAU = 2 * PI,
  NONE = Object.freeze({}),
  hash = (n) => {
    const v = sin(n * 91.7 + 3.1) * 43758.5;
    return v - floor(v);
  },
  sm = (a, b, x) => ease((x - a) / (b - a));
const GAIT = 0.5,
  SPEED = 1.9,
  UP = PI / 2,
  DOWN = -PI / 2,
  SUNK = 0.72,
  OFF = 2.75; // OFF: when the wheel leaves him in 'disarmed'

export const CARD = {
  name: 'Geyser',
  line: 'A hot-tempered old beam engine who nods at everything until he boils over.',
  weapon: 'Pumps himself up, holds his breath, then blasts steam along the floor and shoots into the air',
  tool: 'Knock the brass relief valve off his side so he leaks and sinks; then the hub bolts, and his flywheel rolls away',
  helps: 'His rocking beam is a see-saw for the little ones, with a soft toot at the top',
  size: [1.15, 3.2, 13],
};
const ACT = (what, s) => [['act', s, { extra: { act: what } }]];
const SIT = 0.16,
  FLAT = 1.05,
  SPENT = 2.8 + SIT + FLAT; // FLAT: how long he sits there with no wind left in him
// SIT: seconds he stays squashed where he came down. SPENT: the whole way home.
export const REEL = {
  'Boil over': [
    ['notice', 0.6],
    ['wind', 3.4],
    ['strike', 1.0],
    ['recover', SPENT],
  ],
  'Wheel ram': [
    ['wind', 1.1, { mode: 'ram' }],
    ['strike', 0.55, { mode: 'ram' }],
    ['recover', 1.6, { mode: 'ram' }],
  ],
  Walk: [['idle', 4, { move: 1 }]],
  Fidget: [['idle', 8, { calm: true }]],
  Laugh: [['laugh', 2.2]],
  Gasp: [['gasp', 0.8]],
  Panic: [['panic', 1.6]],
  Punched: [['ouch', 0.4, { hit: 1 }]],
  Dizzy: [['stun', 2.4, { hit: 1 }]],
  Disarmed: ACT('disarmed', 5.6),
  Surrender: ACT('surrender', 4),
  Helps: ACT('helps', 4),
  'Knocked out': [['die', 1.9]],
};
// The linkage. Wheel angle -> beam angle: the tail pin lies on the beam's circle and one rod away from the crank pin.
const TY = TAIL[1] - PIVOT[1],
  TZ = TAIL[2] - PIVOT[2],
  ARM = hypot(TY, TZ),
  REST = atan2(TZ, TY);
export function solve(th) {
  const cy = AXLE[1] - CRANK * sin(th) - PIVOT[1],
    cz = AXLE[2] + CRANK * cos(th) - PIVOT[2],
    d = hypot(cy, cz),
    a = Math.acos(max(-1, min(1, (ARM * ARM + d * d - ROD * ROD) / (2 * ARM * d))));
  let b = atan2(cz, cy) - a - REST;
  if (abs(b) > 1) b = atan2(cz, cy) + a - REST;
  b -= TAU * round(b / TAU);
  return abs(b) > 1 ? b + 2 * a : b;
}

export function makeActing(me) {
  weld(me);
  me.reel = REEL;
  const J = me.joints,
    all = J.all,
    live = (me.live = { jet: 0, toot: 0, leak: 0, dizzy: 0 }),
    KEEP = ['t', 'calm', 'p', 'th', 'burst', 'vt', 'wt', 'beta', 'chums', 'roll'];
  const fresh = () => ({
    x: 0,
    y: 0,
    z: 0,
    rx: 0,
    ry: 0,
    rz: 0,
    th: 0,
    beta: 0,
    nod: 0,
    turn: 0,
    tip: 0,
    swell: 1,
    dense: 0.35,
    heat: 0,
    sag: 0,
    wob: 0,
    lid: 0,
    shake: 0,
    hang: 0,
    tuck: 0,
    roll: 0,
    jet: 0,
    toot: 0,
    leak: 0,
    dizzy: 0,
    rock: 0,
    x0: 0,
    y0: 0,
    z0: 0,
    a0: 0,
    x1: 0,
    y1: 0,
    z1: 0,
    a1: 0,
    x2: 0,
    y2: 0,
    z2: 0,
    a2: 0,
    x3: 0,
    y3: 0,
    z3: 0,
    a3: 0,
    h0: 0,
    h1: 0,
    h2: 0,
    h3: 0,
    vt: -1,
    wt: -1,
    burst: -1,
    chums: 0,
  });
  let P = fresh(),
    S = { time: 0, phase: 'idle', p: 0 },
    from = null,
    start = -9,
    wasK = '',
    wasT = -9,
    speed = null,
    winks = 0,
    thWas = 0,
    vtWas = -1,
    wtWas = -1,
    burstWas = -1,
    jetWas = 0,
    yWas = 0,
    lidWas = 0,
    whirl = 0;
  const G = {
    rx: spring(9, 0.25, 0.3, 0.2),
    rz: spring(9, 0.22, 0.3, 0.2),
    nod: spring(15, 0.16, 0.35, 0.35),
    turn: spring(13, 0.2, 0.3, 0.3),
    lid: spring(27, 0.14, 0.5, 0.5),
    swell: spring(17, 0.12, 0.45, 0.4),
    sag: spring(10, 0.1, 0, 0.35),
    rod: spring(5.5, 0.09, 0.0, 0.8),
    y: spring(15, 0.25, 0, 0.25),
  };
  const feet = (o) => {
    for (let i = 0; i < 4; i++)
      for (const n in o) P[n + i] = typeof o[n] === 'function' ? o[n](i % 2 ? -1 : 1, i < 2 ? 1 : -1, i) : o[n];
  }; // (side, front or back, number)

  // Four quick stubby steps for every nod. Diagonal feet go together; a standing foot goes back exactly as fast as he goes forward.
  function walk(t, m) {
    if (m < 0.01) return;
    const v = speed ?? m * SPEED,
      k = min(1, v / 1.2),
      A = min(0.34, (v * GAIT * 0.55) / 2);
    P.y = 0.17 * k + 0.05 * k * abs(sin((t / GAIT) * TAU));
    P.th = (t / GAIT) * PI;
    P.rz = 0.05 * k * sin((t / GAIT) * TAU);
    P.rx = 0.03 * k;
    P.dense = 0.45;
    P.lid = 0.12 * k * max(0, sin((t / GAIT) * PI));
    feet({
      z: (s, f) => {
        const u = (((t / GAIT + (s * f > 0 ? 0 : 0.5)) % 1) + 1) % 1;
        return u < 0.55 ? A * (1 - (2 * u) / 0.55) : mix(-A, A, ease((u - 0.55) / 0.45));
      },
      y: (s, f) => {
        const u = (((t / GAIT + (s * f > 0 ? 0 : 0.5)) % 1) + 1) % 1;
        return u < 0.55 ? 0 : 0.34 * k * sin((PI * (u - 0.55)) / 0.45);
      },
    });
  }

  const idle = (t) => t * 1.7 + 0.3 * sin(t * 1.7);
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
    P.th = idle(t);
    P.rz = 0.008 * sin(t * 1.1) * calm;
    P.lid = 0.05 * max(0, sin(P.th - 1)); // ticking over: he nods at everything
    walk(t, m);
    const f = feel(t, k, p, { extra, reduce, yaw }, 10);
    if (f.mood) {
      F.mood = f.mood;
      P.rx -= f.lean * 0.3;
      P.rz += f.roll * 0.4;
      P.turn += f.look * 0.4;
      F.look = f.look;
    }
    if (k === 'notice') {
      P.th = mix(DOWN, UP, sm(0.05, 0.3, p));
      P.lid = 0.7 * beat(p, 0.2, 0.28, 0.35, 0.55);
      P.toot = 0.6 * beat(p, 0.2, 0.28, 0.4, 0.7);
      P.y = 0.12 * beat(p, 0.1, 0.28, 0.4, 0.8);
      F.mood = p < 0.45 ? 'shock' : 'angry';
    } else if (k === 'laugh') laugh(t, p, F, calm);
    else if (k === 'gasp') {
      const a = beat(p, 0.02, 0.18, 0.6, 1);
      P.th = mix(0, UP, a);
      P.swell = 1 - 0.14 * a;
      P.nod = -0.12 * a;
      P.y = 0.22 * a;
      P.rx = -0.05 * a;
      P.lid = 0.75 * beat(p, 0.08, 0.16, 0.3, 0.5);
      P.toot = 0.5 * beat(p, 0.08, 0.16, 0.3, 0.5);
      F.mood = 'shock';
      F.brow = 0.8;
    } else if (k === 'panic') panic(t, p, F, calm);
    else if (k === 'fume') {
      P.th = t * 9;
      P.lid = 0.3 + 0.3 * sin(t * 31);
      P.shake = 0.6;
      P.heat = 0.4;
      P.dense = 0.8;
      P.toot = 0.5;
      F.mood = 'angry';
    } else if (k === 'wind') (mode === 'ram' ? burnout : pump)(t, p, F, calm);
    else if (k === 'strike') (mode === 'ram' ? ram : blast)(t, p, F, calm);
    else if (k === 'recover') (mode === 'ram' ? brake : carried)(t, p, F, calm);
    else if (k === 'ouch') {
      const h = beat(p, -0.02, 0.06, 0.24, 1),
        a = extra.from || 0;
      P.th = 1.3 * h;
      P.nod = -0.3 * h * cos(a);
      P.turn = 0.35 * h * sin(a);
      P.rx = -0.05 * h;
      P.rz = -0.06 * h * sin(a);
      P.lid = 0.5 * h;
      P.wob = 0.12 * h;
      F.mood = 'stun';
    } else if (k === 'stun') dizzy(t, p, F, calm);
    else if (k === 'act') (({ disarmed, surrender, helps })[extra.act] ?? (() => {}))(t, p, F, calm);
    else if (k === 'die') die(t, p, F, calm);
    else if (k === 'sleep') {
      P.th = DOWN + 0.25 * sin(t * 1.3);
      P.nod = 0.15;
      P.dense = 0.15;
      P.lid = 0.3 * max(0, sin(t * 1.3));
      F.mood = 'sleepy';
    } else if (k === 'held' || k === 'thrown') {
      P.y = 0.6;
      P.hang = 1;
      P.th = t * 13;
      feet({ h: (s, f, i) => 0.25 * sin(t * 17 + i * 1.6) });
      P.lid = 0.4;
      P.toot = 0.4;
      F.mood = f.mood || 'shock';
    } else if (k === 'idle' && extra.calm && m < 0.01) fidget(t, F, calm);
    if (k === 'idle') {
      P.nod -= 0.14 * clamp01(flash);
      if (flash > 0.42) F.mood = 'stun';
    }
  }

  // ---- boil over. 1 he nods faster and faster, every nod is a stroke of the pump. 2 the wheel stops dead: he holds his breath, and swells in three jerks, the lid chattering, the feet dancing. 3 all quiet. 4 down he goes.
  const PUMP = 1.9;
  function pump(t, p, F, calm) {
    const s = p * 3.4,
      u = clamp01(s / PUMP),
      held = sm(PUMP, PUMP + 0.06, s),
      jerk = [2.08, 2.48, 2.86].map((a) => sm(a, a + 0.07, s) + 0.5 * beat(s, a, a + 0.06, a + 0.07, a + 0.2)),
      boil = sm(PUMP, 2.96, s) * held * (1 - sm(2.96, 3.0, s)),
      rate = (() => {
        const x = clamp01((s - PUMP) / 1.06);
        return 1.06 * TAU * (4 * x + 5 * x * x);
      })(),
      duck = sm(3.08, 3.3, s),
      step2 = sm(2.6, 2.7, s) * (1 - sm(2.94, 3.0, s));
    P.th = UP - (4 * u * PUMP + 11.25 * u ** 2.5) - SQUAT * duck;
    const stroke = 0.5 - 0.5 * sin(P.th);
    P.swell =
      1 +
      0.32 * u ** 1.6 +
      0.22 * held +
      0.02 * boil * sin(t * 24) +
      0.05 * jerk[0] +
      0.08 * jerk[1] +
      0.1 * jerk[2] +
      0.1 * duck;
    P.dense = mix(0.35, 0.95, u);
    P.heat = 0.55 * u * u + 0.45 * held;
    P.lid =
      (0.32 * u * stroke + 0.16 * u * abs(sin(t * 29))) * (1 - held) +
      (0.2 + 0.4 * sm(PUMP, 2.96, s)) * abs(sin(rate / 2)) * boil +
      0.5 * ((jerk[0] % 1) + (jerk[1] % 1) + (jerk[2] % 1)) * boil;
    P.toot = 0.45 * u * u * stroke * (1 - held) + 0.35 * boil * abs(sin(rate / 2));
    P.jet = 0.16 * u * u * stroke * (1 - held);
    P.y = 0.12 * u * (1 - stroke) * (1 - held) + 0.16 * held - 0.38 * duck;
    P.shake = 0.5 * u * (1 - held) + 2.2 * boil + 1.2 * duck;
    P.rx = -0.035 * held;
    P.nod = -0.1 * held + 0.25 * duck;
    P.rz =
      0.03 * sin(P.th * 0.5) * u * (1 - held) * calm +
      (0.017 * sin(t * 58) * boil + 0.025 * sin(t * 26) * step2) * calm;
    feet({
      x: (sd) => sd * 0.1 * held,
      y: (sd, f, i) =>
        0.3 * u * max(0, sin(P.th * 1 + (sd * f > 0 ? 0 : PI))) * (u > 0.45 ? 1 : 0) * (1 - held) +
        0.13 * max(0, sin(t * 26 + (sd > 0 ? 0 : PI))) * step2,
    });
    F.mood =
      s < 0.5
        ? 'angry'
        : s < 1.2
          ? 'grit'
          : s < PUMP
            ? 'manic'
            : s < 2.48
              ? 'grit'
              : s < 2.96
                ? 'chatter'
                : s < 3.1
                  ? 'shock'
                  : 'grit';
    F.up = s > 2.86 && s < 3.08 ? 1 : 0;
    F.glow = 0.4 * u * u + 0.6 * held;
    F.brow = held ? -0.8 : 0;
  }
  // Head down: all four nozzles blow along the floor and he goes up, feet kicking, wheel free.
  const AIR = 14,
    SQUAT = 2.1; // SQUAT: how far the wheel turns while he ducks, which takes the beam and the bellows down
  function blast(t, p, F, calm) {
    const slam = sm(0, 0.08, p),
      up = sm(0.07, 0.36, p),
      fall = clamp01((p - 0.66) / 0.34);
    P.th = UP - mix(SQUAT, PI, slam) - AIR * max(0, p - 0.08);
    P.y =
      p < 0.07 ? -0.38 : -0.38 * (1 - up) + 3.0 * up * (1 - fall * fall) + 0.14 * sin(t * 13) * up * (1 - fall) * calm;
    P.hang = sm(0.07, 0.13, p);
    P.jet = sm(0.03, 0.07, p) * (1 - sm(0.62, 0.8, p));
    P.swell = mix(1.87, 0.86, sm(0.03, 0.6, p));
    P.dense = 0.95 - 0.8 * sm(0.1, 0.8, p);
    P.heat = 1 - sm(0.05, 0.5, p);
    P.shake = 1.6 * P.jet;
    P.wob = 0.05 * P.jet * sin(t * 33);
    P.lid = 2.9 * sm(0.06, 0.4, p);
    P.toot = P.jet;
    P.rx = (0.1 * sin(p * 9) - 0.12 * fall) * up * calm;
    P.rz = 0.13 * sin(p * 11 + 0.4) * up * (1 - fall) * calm;
    P.ry = 0.16 * sin(p * 6) * up * (1 - fall) * calm;
    const rise = sm(0.08, 0.2, p) * (1 - sm(0.5, 0.72, p)),
      wide = sm(0.6, 0.9, p);
    feet({
      h: (s, f, i) => 0.12 * sin(t * 21 + i * 1.7) * rise,
      a: (s, f, i) => (0.44 + 0.12 * sin(t * 21 + i * 1.7 + 1)) * rise - 0.12 * f * wide,
      x: (s) => 0.28 * s * wide,
      z: (s, f) => 0.2 * f * wide,
    });
    F.mood = p < 0.62 ? 'bellow' : 'shock';
    F.glow = 1 - fall;
    F.up = p > 0.62 ? -1 : 0;
    F.brow = p > 0.62 ? 1 : -1;
  }
  // The surprise: nobody told the flywheel. It bites the floor and runs off backwards with him, heels dragging; bump; and he pumps himself home.
  function carried(t, p, F, calm) {
    const raw = p * SPENT,
      s0 = max(0, raw - SIT),
      s = s0 < 1.3 ? s0 : max(1.3, s0 - FLAT),
      empty = ease((s0 - 1.06) / 0.2) * (1 - ease((s0 - 1.24 - FLAT) / 0.2)),
      flat = beat(raw, -0.02, 0.05, 0.05 + SIT, 0.36 + SIT),
      swing = beat(raw, 0.2 + SIT, 0.38 + SIT, 0.4 + SIT, 0.58 + SIT),
      home2 = 1 - ease((raw - 0.45) / 0.35),
      bite = 0.24,
      out = sm(bite, 1.0, s),
      home = sm(1.42, 2.2, s),
      z = -3.0 * out * (1 - home),
      th0 = UP - PI - AIR * 0.92,
      on = sm(bite - 0.08, bite + 0.08, s) * (1 - sm(2.18, 2.34, s)),
      bump = beat(s, 0.98, 1.03, 1.06, 1.35),
      first = beat(s, -0.02, 0.05, 0.08, 0.26);
    P.th = th0 - AIR * min(s, bite) - 2.6 * (1 - Math.exp(-7 * max(0, s - bite))) + z / WHEEL;
    P.z = z;
    P.roll = on;
    P.rx = -0.11 * on - 0.07 * on * beat(s, 0.24, 0.42, 0.8, 1.0) + 0.09 * bump * 0.5;
    P.y = -0.38 * flat + 0.12 * swing;
    P.swell = 0.86 + 0.14 * sm(1.4, 2.4, s) + 0.5 * flat - 0.1 * swing;
    P.dense = 0.12 + 0.2 * sm(1.4, 2.6, s);
    P.lid =
      2.9 * (1 - clamp01(raw / 0.12) ** 2) +
      0.5 * beat(raw, 0.12, 0.17, 0.18, 0.27) +
      0.5 * bump +
      0.45 * beat(s, 2.38, 2.44, 2.5, 2.62);
    P.toot = 0.7 * beat(s, 2.38, 2.44, 2.5, 2.66) + 0.3 * bump;
    P.nod = 0.42 * flat - 0.12 * swing + 0.25 * bump - 0.1 * out * (1 - sm(1.0, 1.1, s));
    P.wob = 0.08 * first * (raw > 0.1 ? 1 : 0);
    feet({
      x: (sd) => 0.28 * sd * home2,
      z: (sd, f) => z + 0.2 * f * home2 + (f > 0 ? 0.24 * beat(s, 0.24, 0.4, 0.95, 1.1) : 0),
      a: (sd, f) => (f > 0 ? -0.32 * beat(s, 0.24, 0.4, 0.95, 1.1) : 0),
      h: (sd, f) => 0,
      y: (sd, f, i) =>
        f < 0
          ? 0.1 * on
          : 0.17 * span(clamp01((s - 1.36) / 0.9), 0, 1, 0.12) +
            0.05 * sin(s * 21 + sd) * span(clamp01((s - 1.36) / 0.9), 0, 1, 0.12),
    });
    // All his steam is spent and he sits: bellows limp, head on them, lid hanging, stars. Come and get him.
    if (empty > 0) {
      const q0 = th0 - AIR * bite - 2.6 * (1 - Math.exp(-7 * 1.06)) - 3.0 / WHEEL,
        d = ((((DOWN - q0) % TAU) + TAU * 1.5) % TAU) - PI;
      P.th += d * empty;
      P.swell = mix(P.swell, 1.28, empty);
      P.sag += (0.3 + 0.05 * sin(t * 3)) * empty;
      P.nod += (0.4 + 0.05 * sin(t * 3 - 0.8)) * empty;
      P.tip += 0.3 * empty;
      P.lid += 1.1 * empty;
      P.y -= 0.38 * empty;
      P.dizzy = empty;
      feet({ x: (sd) => 0.28 * sd * max(home2, empty), z: (sd, f) => z + 0.24 * f * max(home2, empty) });
    }
    F.mood =
      empty > 0.5
        ? 'dazed'
        : raw < 0.24
          ? 'stun'
          : s < 0.2
            ? 'dazed'
            : s < 1.0
              ? 'shock'
              : s < 1.4
                ? 'stun'
                : s < 2.2
                  ? 'grit'
                  : 'smug';
    F.look = s > 0.3 && s < 1 ? 0.8 * sin(s * 14) : s > 2.3 ? 0.8 * sin((s - 2.3) * 7) : 0;
    F.brow = s > 0.2 && s < 1.0 ? 1 : 0;
    P.shake = 0.7 * on * (1 - sm(0.8, 1.1, s));
    void calm;
  }

  // ---- wheel ram: back on the flywheel, rubber smoking, then the hammer comes with the whole engine behind it.
  const TILT = -0.3;
  function burnout(t, p, F, calm) {
    const a = sm(0, 0.35, p),
      z = -1.1 * sm(0.05, 0.5, p);
    P.z = z;
    P.rx = TILT * a - 0.04 * a * sin(t * 11) * p * calm;
    P.roll = a;
    P.th = UP + 26 * p * p;
    feet({ h: (s, f, i) => (f > 0 ? 0.2 * sin(t * 14 + i * PI) * a * p : 0), z });
    P.hang = a;
    P.tuck = 0.75 * a;
    P.shake = p;
    P.dense = 0.4 + 0.4 * p;
    P.lid = 0.25 * p * abs(sin(t * 27));
    P.toot = 0.4 * p;
    F.mood = p < 0.3 ? 'angry' : 'manic';
    F.glow = 0.7 * p;
  }
  function ram(t, p, F) {
    const go = sm(0, 0.62, p),
      hit = sm(0.52, 0.66, p),
      z = mix(-1.1, 2.6, go);
    P.z = z;
    P.rx = mix(TILT, 0.05, hit);
    P.roll = 1 - sm(0.56, 0.68, p);
    P.hang = 1 - sm(0.54, 0.66, p);
    P.tuck = 0.75 * (1 - hit);
    feet({ z });
    const th1 = UP + 26 + 3.7 / WHEEL;
    P.th = mix(th1 - (1 - go) * (3.7 / WHEEL), DOWN + TAU * 5, hit);
    P.nod = 0.35 * hit;
    P.y = -0.2 * hit * (1 - sm(0.7, 1, p));
    P.dense = 0.8;
    P.toot = 1 - hit;
    P.lid = 0.5;
    F.mood = 'bellow';
    F.glow = 1 - 0.5 * p;
    F.brow = -1;
  }
  function brake(t, p, F, calm) {
    // he hit nothing but air: looks left, looks right, and patters home
    const s = p * 1.6,
      k = sm(0.62, 1.45, s),
      z = 2.6 * (1 - k),
      on = span(clamp01((s - 0.62) / 0.83), 0, 1, 0.12);
    P.z = z;
    P.th = DOWN + 1.6 * sm(0.1, 0.5, s) - (2.6 * k) / 0.62;
    P.nod = 0.35 * (1 - sm(0.05, 0.3, s));
    P.turn = 0.45 * (beat(s, 0.12, 0.25, 0.34, 0.42) - beat(s, 0.36, 0.48, 0.56, 0.7));
    P.y = 0.1 * on;
    feet({
      z: (sd, f) => {
        const n = 3.5,
          a = clamp01((s - 0.62) / 0.83) * n + (sd * f > 0 ? 0 : 0.5),
          step = (q) => floor(q) + ease((q - floor(q) - 0.45) / 0.55);
        return (
          2.6 *
          (1 -
            clamp01(
              (step(a) - step(sd * f > 0 ? 0 : 0.5)) / (step(n + (sd * f > 0 ? 0 : 0.5)) - step(sd * f > 0 ? 0 : 0.5)),
            ))
        );
      },
      y: (sd, f) => {
        const a = clamp01((s - 0.62) / 0.83) * 3.5 + (sd * f > 0 ? 0 : 0.5),
          q = a - floor(a);
        return 0.2 * on * max(0, sin((PI * (q - 0.45)) / 0.55)) * (q > 0.45 ? 1 : 0);
      },
    });
    F.mood = s < 0.2 ? 'grit' : s < 0.66 ? 'stun' : 'angry';
    F.look = P.turn * 2;
    void calm;
  }

  // He laughs with the pump: the wheel only jogs to and fro, the bellows wheeze, the lid says "ha".
  function laugh(t, p, F, calm) {
    const on = sm(0, 0.08, p) * (1 - sm(0.92, 1, p)),
      a = t * 11,
      ha = max(0, sin(a));
    P.th = 0.95 * sin(a) * on + 0.2;
    P.nod = (-0.2 + 0.08 * sin(a - 0.6)) * on;
    P.lid = 0.75 * ha * on;
    P.toot = 0.55 * ha * on;
    P.swell = 1 + 0.1 * sin(a + PI) * on;
    P.wob = 0.06 * sin(a * 0.5) * on;
    P.y = 0.12 * ha * on;
    P.rz = 0.045 * sin(a / 2) * on * calm;
    P.turn = 0.12 * sin(a / 4) * on;
    P.dense = 0.5 + 0.3 * ha;
    feet({
      y: (s, f) => (f > 0 ? 0.4 * max(0, s * sin(a / 2)) * on : 0),
      a: (s, f) => (f > 0 ? -0.35 * max(0, s * sin(a / 2)) * on : 0),
    });
    F.mood = sin(a * 2) > -0.2 ? 'haha' : 'chuckle';
    F.up = 0.4;
  }
  // Fear: feet and wheel want to go different ways, and the whistle will not stop.
  function panic(t, p, F, calm) {
    const on = span(p, 0.04, 0.95, 0.08),
      a = t * 24;
    P.th = -t * 15;
    P.y = 0.15 * on;
    P.lid = on * (0.5 + 0.35 * sin(t * 41));
    P.toot = 0.9 * on;
    P.shake = 0.8 * on;
    P.turn = 0.42 * sin(t * 9) * on;
    P.nod = -0.1 * on;
    P.dense = 0.75;
    P.swell = 1.1;
    P.z = 0.08 * sin(a / 2) * on;
    feet({
      y: (s, f) => 0.28 * max(0, sin(a + (s * f > 0 ? 0 : PI))) * on * calm,
      z: (s, f) => 0.18 * cos(a + (s * f > 0 ? 0 : PI)) * on * calm,
    });
    F.mood = 'shock';
    F.look = sin(t * 9);
    F.brow = 1;
  }
  // Struck: the bellows slump to and fro and the hammer rolls after them.
  function dizzy(t, p, F, calm) {
    const on = sm(0, 0.08, p) * (1 - sm(0.86, 1, p)),
      a = t * 5.2;
    P.th = 0.7 * sin(a * 0.5) - 0.4;
    P.sag = 0.34 * sin(a) * on;
    P.swell = 0.95;
    P.tip = 0.26 * sin(a - 0.7) * on;
    P.turn = 0.3 * cos(a - 0.7) * on;
    P.nod = (0.12 + 0.1 * cos(a * 2)) * on;
    P.rz = 0.045 * sin(a - 0.3) * on * calm;
    P.rx = 0.03 * cos(a) * on;
    P.dizzy = on;
    P.dense = 0.3;
    P.lid = 0.25 * max(0, sin(a * 2));
    F.mood = p < 0.2 ? 'stun' : 'dazed';
    F.look = 0.8 * cos(a) * on;
    F.up = 0.8 * sin(a) * on;
  }

  // The valve goes; he leaks, whistling, and is pushed aside by it. He tries to look tough on an empty tank; the wheel races, jumps its bearings, rolls once round him
  // and comes to stand right in front of him. Without it nothing holds his head up.
  const spent = (s) => (s < 1.8 ? 5 * s : 9 + 5 * (s - 1.8) + 13 * max(0, s - 2.05) ** 2);
  function disarmed(t, p, F, calm) {
    const s = p * 5.6,
      pop = beat(s, 0.28, 0.33, 0.4, 0.75),
      leak = sm(0.3, 0.36, s) * (1 - sm(1.3, 2.1, s)),
      tough = sm(1.85, 2.05, s) * (1 - sm(OFF, OFF + 0.08, s)),
      gone = s - OFF;
    P.vt = s < 0.3 ? -1 : s - 0.3;
    P.wt = gone;
    P.leak = leak + 0.35 * tough * abs(sin(s * 13));
    P.dense = mix(0.55, 0.06, sm(0.5, 2.0, s));
    P.swell = mix(1.08, 0.88, sm(0.35, 1.6, s));
    P.wob = 0.05 * leak * sin(t * 39);
    P.th = spent(min(s, OFF));
    P.x = -0.16 * leak;
    P.rz = (0.075 * leak + 0.04 * pop) * calm;
    P.shake = 0.9 * leak + 1.2 * tough * sm(2.3, OFF, s);
    P.toot = 0.4 * leak;
    P.lid = 0.5 * pop + 0.3 * leak * abs(sin(t * 23));
    P.y =
      0.12 * pop + 0.14 * tough - 0.16 * sm(OFF + 0.4, 4.4, s) + 0.2 * beat(s, OFF, OFF + 0.06, OFF + 0.1, OFF + 0.3);
    feet({ x: (sd) => 0, y: (sd, f) => (f > 0 ? 0.35 * max(0, sin((s - 1.9) * 13) * sd) * tough : 0.0) });
    if (gone >= 0) {
      const b0 = solve(spent(OFF)),
        fall = sm(0.05, 1.7, gone);
      P.beta = mix(b0, SUNK, fall) - 0.05 * beat(gone, 1.7, 1.8, 1.82, 2.1);
      P.toot = 0.5 * span(gone / 1.75, 0.05, 1, 0.1);
      P.lid = 0.25 * P.toot;
      P.swell = 0.88 + 0.14 * fall;
      P.rx = 0.03 * fall;
      const [x, , , q] = track(gone);
      P.turn = 0.75 * sm(0.5, 0.9, gone) * (1 - q);
      F.look = q < 1 ? clamp01(gone * 1.6) : 0;
      void x;
      P.nod = 0.1 * sm(1.6, 2.2, gone);
    }
    F.mood =
      s < 0.3 ? 'smug' : s < 1.3 ? 'shock' : s < 1.85 ? 'stun' : s < OFF ? 'angry' : gone < 1.9 ? 'shock' : 'dazed';
    if (gone > 2.1) F.mood = 'sniff';
    F.brow = s > 0.3 && s < 1.3 ? 1 : gone > 0 ? 0.8 : 0;
    F.look = s > 0.4 && s < 1.5 ? 1 : F.look;
    if (s > 0.4 && s < 1.5) P.turn = 0.38 * sm(0.4, 0.6, s) * (1 - sm(1.3, 1.6, s));
    F.up = s > 0.4 && s < 1.5 ? -0.7 : gone > 1.8 ? -0.6 : 0;
    F.glow = 0.4 * tough;
  }
  // His wheel stands before him. He ducks behind its rim. Nothing comes. One look over the edge, down again; then slowly up, and he stays.
  function surrender(t, p, F, calm) {
    const s = p * 4,
      on = sm(0, 0.4, s),
      one = sm(1.5, 1.9, s) * (1 - sm(2.12, 2.24, s)) + sm(2.6, 3.0, s),
      low = sm(3.0, 3.8, s),
      tremble =
        0.12 * on * (1 - low) +
        beat(s, 0.36, 0.44, 0.78, 0.88) +
        beat(s, 1.04, 1.12, 1.4, 1.5) +
        0.8 * beat(s, 2.14, 2.22, 2.4, 2.54),
      hide = on * (1 - 0.62 * one) * (1 - low * 0.75);
    P.vt = P.wt = 9;
    P.dense = 0.05;
    P.beta = mix(0.66, 0.84, hide) - 0.36 * on * max(one, low) * (0.55 + 0.45 * low);
    P.y = -0.08 - 0.1 * hide;
    P.rx = 0.03 + 0.06 * hide - 0.04 * low;
    P.nod = 0.03 + 0.52 * hide - 0.1 * low;
    P.tip = -0.16 * one * (1 - low);
    P.swell = 1.02;
    P.z = 0.05 * on;
    P.rz = 0.022 * sin(t * 62) * tremble * calm;
    P.turn = 0.03 * sin(t * 62 - 1) * tremble * calm;
    P.rock = (0.052 * sin(t * 5.4) * on * (1 - 0.6 * low) + 0.012 * sin((t - 0.04) * 62) * tremble) * calm;
    P.lid =
      0.3 * abs(sin(t * 31)) * tremble +
      0.6 * (beat(s, 0.88, 0.94, 0.97, 1.08) + beat(s, 1.5, 1.56, 1.59, 1.7)) +
      0.1 * low * beat(s, 3.5, 3.6, 3.7, 3.9);
    feet({ x: (sd) => -sd * 0.12 * on * (1 - low) });
    F.mood = s < 0.12 ? 'shock' : s < 1.5 || (s > 2.1 && s < 2.6) ? 'blink' : s < 3.25 ? 'shock' : 'sniff';
    F.brow = 1;
    F.up = one ? 0.15 : -0.2;
    F.look = s > 2.75 && s < 3.4 ? 0.5 * sin((s - 2.75) * 6) : 0;
  }
  // Later: wheel back, no valve, tank half full. Two little ones ride his beam; at the top of every swing a soft toot.
  function helps(t, p, F, calm) {
    const a = p * 2 * TAU;
    P.th = a + 0.35 * sin(a);
    P.chums = 1;
    P.vt = 9;
    P.dense = 0.3;
    P.lid = 0.45 * max(0, sin(a - 0.3)) ** 6;
    P.toot = 0.4 * max(0, sin(a - 0.3)) ** 6;
    P.rx = 0.022 * -sin(a) * calm;
    P.y = 0.03 * sin(a * 2);
    P.rz = 0.012 * sin(a / 2);
    const look = beat(p, 0.5, 0.56, 0.74, 0.82);
    P.turn = 0.28 * look;
    F.look = 0.4 * sin(a / 2) + 0.4 * look;
    F.up = 0.9 * max(0, sin(a / 2)) + 0.5 * look;
    F.mood = look > 0.4 ? 'chuckle' : p > 0.88 && p < 0.92 ? 'blink' : 'smug';
    F.brow = 0.8;
    feet({ a: (s, f, i) => (i === 0 ? -0.3 * max(0, sin(a * 2)) : 0), y: (s, f, i) => (i === 0 ? 0.0 : 0) });
  }
  function die(t, p, F, calm) {
    const s = p * 1.9,
      c = sm(0, 0.52, s);
    P.th = -s * s * 22;
    P.swell = 1 + 0.5 * c;
    P.heat = c;
    P.dense = 1;
    P.shake = 2.4 * c;
    P.wob = 0.09 * c * sin(t * 50);
    P.lid = 0.9 * c;
    P.toot = c;
    P.jet = 0.5 * c;
    P.leak = c;
    P.y = 0.24 * c;
    P.rz = 0.05 * sin(s * 24) * c * calm;
    P.sag = 0.1 * sin(s * 31) * c;
    F.mood = s < 0.55 ? 'shock' : 'ko';
    if (s < 0.55) {
      F.up = -1;
      F.brow = 1;
      P.nod = 0.16 * c;
    }
    F.glow = c;
    if (s > 0.55) {
      P.burst = s - 0.55;
      P.jet = P.toot = P.leak = 0;
      P.th = -0.55 * 0.55 * 22;
    }
  }

  // Two small stories: he nods, nods, nods off, until his own snore blows his lid. And his own bellows, which gurgle until he stamps.
  function fidget(t, F, calm) {
    const a = now(t, 8, 3.2, 0.8),
      g = now(t, 8, 2.5, 4.9),
      own = P.th,
      into = (s, all) => {
        const k = min(sm(0, 0.4, s), 1 - sm(all - 0.4, all, s));
        const early = s < all / 2,
          ref = early ? t - s : t - s + all,
          end = early || all < 3 ? 0 : UP - 1.4;
        P.th = mix(own, P.th + TAU * round((idle(ref) - end) / TAU), k);
      };
    if (a >= 0) {
      const s = a * 3.2,
        down = sm(0.1, 1.3, s),
        snore = beat(s, 1.5, 1.85, 1.95, 2.15),
        up = sm(2.25, 2.33, s),
        after = sm(2.6, 3.1, s);
      P.th =
        s < 2.25
          ? mix(0, DOWN, down) + 0.5 * sin(s * 6.5) * (1 - down) - 0.25 * snore
          : mix(DOWN, UP, up) - 1.4 * after;
      into(s, 3.2);
      P.nod = 0.3 * down * (1 - up) - 0.12 * up * (1 - after);
      P.swell = 1 + 0.14 * snore;
      P.lid = 0.25 * snore * abs(sin(t * 33)) + 1.0 * beat(s, 2.2, 2.26, 2.34, 2.6);
      P.toot = 0.3 * snore + 0.9 * beat(s, 2.2, 2.26, 2.36, 2.6);
      P.y = -0.06 * down * (1 - up) + 0.22 * beat(s, 2.24, 2.32, 2.36, 2.52) * calm;
      feet({ y: 0.12 * beat(s, 2.28, 2.33, 2.38, 2.5) * calm });
      P.dense = 0.35 - 0.2 * down + 0.3 * snore;
      F.mood = s < 0.9 ? 'smug' : s < 2.22 ? 'sleepy' : s < 2.75 ? 'shock' : 'smug';
      F.look = s > 2.75 ? 0.8 * sin((s - 2.75) * 10) : 0;
      F.up = -0.4 * down * (1 - up);
    } else if (g >= 0) {
      const s = g * 2.5,
        lean = sm(0.05, 0.45, s) * (1 - sm(1.95, 2.3, s)),
        st = beat(s, 0.85, 0.98, 1.0, 1.06) + beat(s, 1.15, 1.28, 1.3, 1.36),
        ok = sm(1.36, 1.44, s);
      P.th = mix(0, DOWN, lean);
      into(s, 2.5);
      P.nod = 0.62 * lean;
      P.tip = 0.14 * lean * sin(s * 3);
      P.rx = 0.02 * lean;
      P.y = 0.05 * st;
      P.y0 = 0.42 * st;
      P.a0 = -0.3 * st;
      P.wob = 0.09 * sin(t * 17) * lean * (1 - ok);
      P.sag = 0.12 * sin(t * 8) * lean * (1 - ok);
      P.dense = 0.35 + 0.45 * lean * (1 - ok);
      F.mood = s < 0.8 ? 'stun' : s < 1.4 ? 'angry' : 'smug';
      F.up = -1 * lean;
      P.lid = 0.3 * beat(s, 1.38, 1.44, 1.5, 1.7);
      P.toot = 0.4 * beat(s, 1.38, 1.44, 1.5, 1.8);
    }
  }

  // ---- numbers into joints
  const e = new T.Euler(),
    v = V(),
    w = V(),
    u = V(),
    M = new T.Matrix4(),
    M2 = new T.Matrix4(),
    Q = new T.Quaternion(),
    one = V(1, 1, 1),
    axis = V(),
    at0 = V(),
    rot0 = new T.Quaternion(),
    sc = V(),
    Y = V(0, 1, 0),
    rest = Object.fromEntries(Object.entries(J).map(([n, j]) => [n, j.position.clone()])),
    sock = V(),
    ank = V(),
    hung = V();
  // The way of the loose wheel: out at the back, once round his left side, to a stand in front of him.
  const ROUTE = new T.CatmullRomCurve3([
      V(0, 0, AXLE[2]),
      V(0, 0, -4.3),
      V(2.4, 0, -5.6),
      V(5.0, 0, -3.4),
      V(5.3, 0, 0.6),
      V(3.4, 0, 3.55),
      V(0, 0, 3.6),
    ]),
    LONG = ROUTE.getLength(),
    route = V(),
    way = V();
  function track(s) {
    const q = clamp01(s / 1.95),
      k = 1 - (1 - q) ** 1.7;
    ROUTE.getPointAt(k, route);
    ROUTE.getTangentAt(min(0.9999, k), way);
    return [route.x, route.z, k * LONG, q];
  }
  function apply() {
    const t = P.t,
      base = J.base,
      wob = P.shake * P.calm,
      burst = P.burst >= 0;
    for (const n in J) {
      if (rest[n]) J[n].position.copy(rest[n]);
      J[n].quaternion.identity();
      J[n].scale.setScalar(1);
    }
    const rx = P.rx + G.rx.x * 0.4 * (1 - P.roll) + 0.004 * wob * sin(t * 91),
      rz = P.rz + G.rz.x * 0.4 + 0.005 * wob * sin(t * 83);
    base.quaternion.setFromEuler(e.set(rx, P.ry, rz));
    const stand = BED + max(-0.19, P.y + (P.hang > 0.5 ? 0 : max(-0.24, G.y.x))),
      sits = WHEEL + 0.01 - ((AXLE[1] - BED) * cos(rx) + -AXLE[2] * sin(rx));
    base.position.set(P.x, mix(stand, sits + max(0, P.y), P.roll), P.z);
    // The engine.
    const off = P.wt >= 0,
      th = P.th,
      b = off ? P.beta : solve(th);
    J.beam.rotation.x = b;
    J.head.rotation.set(-b * 0.9 + P.nod + G.nod.x * 0.6, P.turn + G.turn.x * 0.5, P.tip);
    const c = cos(b),
      n = sin(b),
      py = (PIN[1] - PIVOT[1]) * c - (PIN[2] - PIVOT[2]) * n,
      pz = (PIN[1] - PIVOT[1]) * n + (PIN[2] - PIVOT[2]) * c,
      pinY = PIVOT[1] + py - BED,
      pinZ = PIVOT[2] + pz,
      dz = pinZ - PIN[2],
      drop = sqrt(max(0.01, LINK * LINK - dz * dz));
    J.link.position.set(0, pinY, pinZ);
    J.link.rotation.x = atan2(dz, drop);
    J.cap.position.set(0, pinY - drop, PIN[2]);
    const ty = TY * c - TZ * n,
      tz = TY * n + TZ * c;
    J.rod.position.set(0, PIVOT[1] + ty - BED, PIVOT[2] + tz);
    if (off) J.rod.rotation.x = -rx + G.rod.x;
    else {
      const cy = AXLE[1] - CRANK * sin(th),
        cz = AXLE[2] + CRANK * cos(th);
      J.rod.rotation.x = atan2(-(cz - (PIVOT[2] + tz)), -(cy - (PIVOT[1] + ty)));
      J.wheel.rotation.x = th;
    }
    const h = max(0.12, pinY - drop - 0.56 - (FLOOR - BED));
    me.bell.set(h, P.swell + G.swell.x * 0.5 + 0.1 * (1.2 - h), P.sag + G.sag.x, P.wob);
    me.bell.dense.value = clamp01(P.dense + 0.1 * (1.2 - h));
    me.bell.heat.value = P.heat * (0.85 + 0.15 * sin(t * 23));
    for (const m of [me.bell.glass, me.bell.cloud, me.bell.hoops]) m.visible = !burst;
    const lid = max(0, P.lid + G.lid.x * 0.6);
    J.pop.position.y += 0.3 * lid;
    J.pop.rotation.set(0.2 * lid * sin(t * 19), 0, 0.3 * lid * sin(t * 13 + 1));
    // Feet: where they are told to stand, or hanging from him; and the legs from their sockets down into the boots.
    base.updateMatrix();
    Q.setFromEuler(e.set(0, P.ry, 0));
    const len = mix(0.5, 0.12, P.tuck);
    for (let i = 0; i < 4; i++) {
      const [fx, fz] = FEET[i],
        foot = J['foot' + i],
        leg = J['leg' + i];
      sock.set(fx, SOCKET - BED, fz).applyMatrix4(base.matrix);
      foot.position.set(fx + P['x' + i], P['y' + i], fz + P['z' + i]);
      v.set(0, -1, 0).applyQuaternion(base.quaternion);
      hung.copy(sock).addScaledVector(v, len + P['h' + i]);
      w.copy(hung).addScaledVector(v, ANKLE);
      w.x += P['x' + i];
      foot.position.lerp(w, P.hang);
      foot.quaternion.identity().slerp(base.quaternion, P.hang);
      foot.quaternion.multiply(rot0.setFromAxisAngle(axis.set(1, 0, 0), P['a' + i]));
      if (P['a' + i]) {
        const a = P['a' + i];
        foot.position.y += max(0, a < 0 ? -0.63 * sin(a) * (1 - P.hang) : 0.96 * sin(a) * (1 - P.hang));
      }
      ank.copy(Y).applyQuaternion(foot.quaternion).multiplyScalar(ANKLE).add(foot.position);
      u.subVectors(ank, sock);
      let l = u.length();
      const far = 0.6;
      if (l > far) {
        u.multiplyScalar(far / l);
        foot.position.add(v.copy(sock).add(u).sub(ank));
        ank.copy(sock).add(u);
      }
      if (P.hang > 0) {
        let lo = 0;
        for (const [x, z] of [
          [0.68, 0.97],
          [-0.68, 0.97],
          [0.68, -0.63],
          [-0.68, -0.63],
        ])
          lo = min(lo, v.set(x, 0.01, z).applyQuaternion(foot.quaternion).y + foot.position.y);
        foot.position.y -= lo;
        ank.y -= lo;
      }
      w.copy(Y).applyQuaternion(foot.quaternion).multiplyScalar(-0.35).add(ank).sub(sock).normalize().negate();
      leg.quaternion.copy(base.quaternion).invert().multiply(rot0.setFromUnitVectors(Y, w));
    }
    // What has come off.
    J.valve.visible = P.chums < 0.5;
    if (P.vt >= 0) lie(J.valve, P.vt, [3.5, 0.7], [0, 0.5, PI / 2], 7, 0.02);
    if (off) {
      const g = P.wt;
      inAll(J.wheel, all, M).decompose(at0, rot0, sc);
      const [x, z, l] = track(g),
        fly = flight(at0.y, 3.4, g, WHEEL)[0],
        q = clamp01(g / 1.95);
      axis.set(-way.x, 0, -way.z).normalize();
      v.crossVectors(Y, axis);
      M.makeBasis(v, Y, axis);
      rot0.setFromRotationMatrix(M);
      const bank =
        0.3 * sin(PI * clamp01((q - 0.12) / 0.88)) ** 2 +
        0.16 * Math.exp(-3.2 * max(0, g - 1.7)) * sin(max(0, g - 1.7) * 15) +
        P.rock;
      rot0
        .premultiply(Q.setFromAxisAngle(axis, bank))
        .multiply(Q.setFromAxisAngle(w.set(1, 0, 0), solveTurn - l / WHEEL));
      M.compose(at0.set(x, max(fly, WHEEL * abs(cos(bank)) + 0.25 * abs(sin(bank))), z), rot0, one);
      putInAll(J.wheel, all, M);
    }
    me.chums.forEach((m, i) => {
      const j = J['chum' + i];
      j.visible = P.chums > 0;
      if (!j.visible) return;
      const a = P.p * 2 * TAU + 0.35 * sin(P.p * 2 * TAU),
        fly = 0.42 * max(0, (i ? -1 : 1) * sin(a - 0.5)) ** 3;
      j.position.y += fly;
      j.rotation.set(i ? -b * 0.5 : 0, i ? 0.9 : 0.3, 0.12 * sin(a * 2 + i));
      const q = 0.06 * cos(a - 0.5 + (i ? PI : 0));
      j.scale.set(1 - q, 1 + q, 1 - q);
    });
    me.clock.value = t;
    live.jet = P.jet;
    live.toot = P.toot;
    live.leak = P.leak;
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
  const solveTurn = spent(OFF);
  function lie(j, s, end, turn, vy, low) {
    inAll(j, all, M).decompose(at0, rot0, sc);
    const y = flight(at0.y, vy, s, low)[0],
      far = slide(at0.y, vy, 9, low),
      k = min(1, slide(at0.y, vy, s, low) / far);
    at0.set(mix(at0.x, end[0], k), y, mix(at0.z, end[1], k));
    rot0.slerp(Q.setFromEuler(e.set(...turn)), ease(k * 1.15));
    putInAll(j, all, M2.compose(at0, rot0, one));
  }
  const fly = pieces(J, all, [
    ['base', [0, 0, 0.6], 0.5, [0, 3.5, 0.3], [0.1, 0.4, 0.05]],
    ['frame', [0, 1.7, 0], 0.5, [-0.6, 7, -3.4], [-1.5, 0.3, 0.2]],
    ['beam', [0, 0, 0], 0.45, [2.6, 8.5, -1.6], [0.2, 1.2, 1.5]],
    ['head', [0, 0, 0.7], 1.1, [-0.7, 10, 2.4], [0.12, 0.2, 0.05]],
    ['pop', [0, 0.1, 0], 0.2, [1.6, 15, 1.5], [3, 0, 5]],
    ['rod', [0, -1.4, 0], 0.2, [-3.4, 9, -2.6], [1.2, 0.4, 2]],
    ['link', [0, -0.5, 0], 0.2, [3.2, 9, 2.6], [1.6, 0, 2]],
    ['cap', [0, -0.4, 0], 0.4, [-2.8, 8, 3.2], [0.3, 0, PI]],
    ['wheel', [0, 0, 0], 0.5, [1.6, 7, -4.4], [0.2, 0.5, 1.57]],
    ['valve', [0.3, 0, 0], 0.4, [5.4, 8, 1.4], [0.4, 0.5, 1.57]],
    ...FEET.map(([x, z], i) => [
      'foot' + i,
      [0, 0.3, 0],
      0.3,
      [Math.sign(x) * (3 + 0.4 * i), 6 + i * 0.8, z * 1.3],
      [0.5 * i, 1, Math.sign(-x) * (i % 2 ? PI : 0.2)],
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
        k !== 'strike' && k !== 'die' && !(k === 'recover') && t >= wasT && t - wasT < 0.12 && old.burst < 0
          ? old
          : null;
      start = t;
    }
    wasK = tag;
    wasT = t;
    const left = from ? 1 - ease((t - start) / 0.14) : 0;
    if (left > 0)
      for (const n in P) if (typeof P[n] === 'number' && !KEEP.includes(n)) P[n] = mix(P[n], from[n] ?? P[n], left);
    const slow = from && from.wt < 0 && P.wt < 0 ? 1 - ease((t - start) / 0.34) : 0;
    if (slow > 0) {
      let d = from.th - P.th;
      d -= TAU * round(d / TAU);
      P.th += d * slow;
    } // the wheel takes the short way round
    apply();
  }

  // ---- time passes
  const was = V(),
    vel = V(),
    acc = V(),
    here = V(),
    turned = new T.Quaternion(),
    root = V(),
    rootWas = V();
  let seen = 0;
  function tick(dt, camera) {
    void camera;
    if (dt > 0) {
      dt = min(dt, 0.1);
      const size = me.root.scale.x || 1,
        fx = me.fx;
      J.head.updateWorldMatrix(true, false);
      here.setFromMatrixPosition(J.head.matrixWorld).divideScalar(size);
      J.base.getWorldQuaternion(turned).invert();
      acc.set(0, 0, 0);
      if (seen && here.distanceTo(was) < 40 * dt + 0.3) {
        acc.copy(here).sub(was).divideScalar(dt);
        v.copy(acc);
        acc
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
      was.copy(here);
      acc.applyQuaternion(turned);
      root.copy(me.root.position).divideScalar(size);
      const go = hypot(root.x - rootWas.x, root.z - rootWas.z) / dt;
      speed = go > 0.4 && go < 12 ? mix(speed ?? go, go, 0.35) : null;
      rootWas.copy(root);
      const a = acc.multiplyScalar(P.calm);
      run(G.rx, dt, P.rx, -a.z * 0.02);
      run(G.rz, dt, P.rz, a.x * 0.03);
      run(G.nod, dt, P.nod, -a.z * 0.05 + a.y * 0.09);
      run(G.turn, dt, P.turn, -a.x * 0.06);
      run(G.lid, dt, P.lid, -a.y * 0.3);
      if (P.lid + G.lid.x * 0.6 < 0 && G.lid.v < 0) G.lid.v *= -0.4;
      run(G.swell, dt, P.swell, a.y * 0.12);
      run(G.sag, dt, 0, -a.x * 0.1);
      run(G.rod, dt, 0, -a.z * 0.05 + (P.wt >= 0 && wtWas < 0 ? -60 : 0));
      run(G.y, dt, 0, 0);
      const mid = [0, 0.1, 0],
        spin = (P.th - thWas) / dt;
      // Every full stroke of a fast pump thumps through his feet.
      if (
        S.phase === 'wind' &&
        !S.mode &&
        abs(spin) > 6 &&
        abs(spin) < 40 &&
        floor((P.th - UP) / TAU) !== floor((thWas - UP) / TAU)
      ) {
        G.y.v -= 1.6;
        fx?.emit('puff', { on: all, at: mid, n: 3, r: 0.2, speed: 1.2 });
      }
      if (S.phase === 'wind' && !S.mode && abs(spin) < 1 && abs(whirl) > 8 && abs(whirl) < 40) {
        G.nod.v -= 2;
        G.swell.v += 3;
        fx?.emit('sparks', { on: J.base, at: [0.7, 0.72, AXLE[2]], dir: [0.3, 0.6, -1], n: 14, speed: 4 });
      }
      whirl = spin;
      thWas = P.th;
      if (P.jet > 0.5 && jetWas <= 0.5 && P.burst < 0) {
        for (const n of me.nozzles)
          fx?.emit('puff', {
            on: J.base,
            at: n.at,
            dir: [n.dir[0], 0.02, n.dir[2]],
            kind: 'steam',
            n: 9,
            r: 0.5,
            speed: 6,
          });
        G.nod.v += 3;
      }
      jetWas = P.jet;
      if (S.phase === 'recover' && !S.mode && yWas > 0.25) {
        G.y.v -= 3;
        fx?.emit('slam', { on: all, at: [0, 0.02, 0], r: 1.6 });
      }
      yWas = S.phase === 'strike' && !S.mode ? P.y + 0.3 : 0;
      if (P.roll > 0.6 && P.burst < 0 && abs(spin) > 2 && hash(floor(P.t * 24)) > 0.5)
        fx?.emit('puff', {
          on: all,
          at: [0, 0.08, P.z + AXLE[2]],
          dir: [0, 0.3, spin > 0 ? -1 : 1],
          n: 1,
          r: 0.28,
          speed: 2,
        });
      if (P.lid > 0.4 && lidWas <= 0.4 && P.burst < 0) {
        G.lid.v += 5;
        fx?.emit('puff', { on: J.pop, at: [0, 0, 0], dir: [0, 1, 0], kind: 'steam', n: 2, r: 0.17, speed: 2 });
      }
      if (S.phase === 'recover' && !S.mode && lidWas > 0.8 && P.lid < 0.8 && P.lid < lidWas && S.p < 0.1) {
        G.lid.v += 7;
        fx?.emit('clink', { on: J.pop, at: [0, 0.1, 0], r: 0.6 });
      }
      lidWas = P.lid;
      if (P.vt >= 0 && P.vt < 0.5 && vtWas < 0) {
        G.rz.v += 1.5;
        fx?.emit('clink', { on: J.base, at: [1.7, 0, 0.05], dir: [1, 0, 0], r: 0.5 });
        fx?.emit('sparks', { on: J.base, at: [1.6, 0, 0], dir: [1, 0.5, 0], n: 14, speed: 5 });
      }
      vtWas = P.vt;
      if (P.wt >= 0 && P.wt < 0.5 && wtWas < 0)
        for (const s of [-1, 1])
          fx?.emit('sparks', { on: J.base, at: [s, 0.8, AXLE[2]], dir: [s, 0.8, 0], n: 12, speed: 4 });
      wtWas = P.wt;
      if (P.burst >= 0 && burstWas < 0) {
        fx?.emit('blast', { on: J.base, at: [0, 1.2, 0.8], r: 1.5, colors: ['red', 'blue', 'brass', 'yellow'] });
        fx?.emit('chips', { on: J.base, at: [0, 1.2, 1.2], n: 14, speed: 6, colors: ['#dff2ff'], size: 0.09 });
        fx?.emit('puff', { on: J.base, at: [0, 1, 1.2], kind: 'steam', n: 9, r: 0.5, speed: 3 });
      }
      burstWas = P.burst;
      const k = floor(((S.time ?? 0) + 0.7) / 3.5);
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
      G.nod.v -= 3 * z * power;
      G.turn.v += 3 * x * power;
      G.lid.v += 6 * power;
      G.sag.v += 2 * x * power;
      G.swell.v += 2 * power;
    },
  };
}
