// How the hopper moves. aim(): state -> plain numbers (P). apply(): numbers and springs -> every part, solved from positions:
// thigh and shin close the triangle hip-knee-ankle, and the rod slides in its cylinder by whatever the wished length of the shin (L) says.
// The body hangs on one axle between the legs: P.rx may go all the way round. tick(): springs, sounds and dust.
import * as T from 'three';
import { makeSeam } from '../gravitydrop/seam.js';
import { ease, clamp01, hop } from '../../../../game/src/core/math.js';
import { PI, sin, cos, max, min, abs, sides, beat, now, span } from '../../../../game/src/actors/kit/curves.js';
import { SCALE } from '../../../bullies-v2/rig.js';
import { weld } from '../../kit/weld.js';
import { HIGH, HIP, OUT, THIGH, SHIN, ANKLE, FOOT, SOLE, LAMP, PAD } from './model.js';
const { exp, floor, hypot, sqrt, round } = Math,
  U = 1 / SCALE,
  TAU = 2 * PI,
  NONE = Object.freeze({}),
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  mix = (a, b, k) => a + (b - a) * k,
  tw = (u, a, b) => ease((u - a) / (b - a)),
  frac = (x) => x - floor(x);
const PACE = 1.45,
  STAND = 0.5,
  WALK = 1.9 * U,
  G = 46,
  MORE = 0.2,
  [SHORT, REST, LONG] = SHIN.map((x) => x - MORE),
  BELLY = 1.4; // MORE: the clips count the shin without its knee
const D = {
  notice: 0.5,
  wind: 2.6,
  strike: 1.95,
  rec: 7.0,
  kw: 1.6,
  ks: 0.5,
  kr: 2.05,
  laugh: 2.2,
  gasp: 1.0,
  panic: 1.4,
  ouch: 0.6,
  stun: 2.6,
  off: 6.8,
  give: 4.4,
  help: 6.2,
  fid: 9.55,
  die: 3.2,
};
const KW = 0.95,
  GO = 1.36; // the kick was drawn for a wind of KW: the boot is back at .75, then it only trembles; at GO it begins to hiss
export const SOLES = ['footL', 'footR'];
export const CARD = {
  name: 'Hopper',
  line: 'Jumps first and thinks on the way down.',
  weapon:
    'Rams his piston legs together notch by notch and shoots out of the picture. Watch the shadow: where it stops, he lands. Up close one leg fires like a cannon.',
  tool: 'Knock the brass pin out of his knee while he crouches: the leg stays standing without him. He hops on the other one until that pin jumps out too.',
  helps:
    'A very careful lift, with a dent in one leg and an odd bolt for a knee pin: he raises a little one up to the lamp that nobody can reach.',
  size: [2.6, 3.0, 10.5],
};
export const REEL = {
  'Boing!': [
    ['notice', D.notice],
    ['wind', D.wind],
    ['strike', D.strike],
    ['recover', D.rec],
  ],
  'Kick!': [
    ['wind', D.kw, { mode: 'kick' }],
    ['strike', D.ks, { mode: 'kick' }],
    ['recover', D.kr, { mode: 'kick' }],
  ],
  Walk: [['idle', 2.4, { move: 1 }]],
  Fidget: [['act', D.fid, { calm: true, extra: { act: 'fidget' } }]],
  Laugh: [['laugh', D.laugh]],
  Gasp: [['gasp', D.gasp]],
  Panic: [['panic', D.panic]],
  Punched: [['ouch', D.ouch, { hit: 1 }]],
  Dizzy: [['stun', D.stun, { hit: 1 }]],
  Disarmed: [['act', D.off, { hit: 1, extra: { act: 'disarmed' } }]],
  Surrender: [['act', D.give, { extra: { act: 'surrender' } }]],
  Helps: [
    ['act', D.help, { extra: { act: 'helps' } }],
    ['act', D.help, { extra: { act: 'helps' } }],
  ],
  'Knocked out': [['die', D.die, { hit: 1 }]],
};
// One loose thing: how far it is behind where the pose wants it. `lag` = how much of a sudden move it misses.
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
// A thing thrown up with `up` from height `h`: [height, how far along 0..1, number of landings].
function thrown(t, h, up, g = 55) {
  const t1 = (up + sqrt(up * up + 2 * g * h)) / g;
  if (t <= 0) return [h, 0, 0];
  if (t < t1) return [max(0, h + up * t - (g * t * t) / 2), (0.82 * t) / t1, 0];
  let v = (g * t1 - up) * 0.36,
    s = t - t1,
    n = 1;
  const far = 0.82 + 0.18 * (1 - exp(-s * 4));
  while (n < 4) {
    const d = (2 * v) / g;
    if (s < d) return [max(0, v * s - (g * s * s) / 2), far, n];
    s -= d;
    v *= 0.38;
    n++;
  }
  return [0, far, n];
}

export function makeActing(me) {
  weld(me);
  const J = me.joints,
    live = (me.live = { dizzy: 0, jetL: 0, jetR: 0 }),
    L = me.lights,
    NAMES = Object.keys(J).filter((n) => n !== 'all' && n !== 'key' && !n.startsWith('spare'));
  // i = 0 his right, 1 his left; x is outwards. fx.. = boot; fk = a boot in the air goes over in one arc, although heel and tip change places. po = 1: the boot hangs `re` from the axle at angle `al` (0 down, PI/2 forward, PI up).
  // kn = knees turned outwards. off = seconds since the leg came off (-1: on), ft = seconds since it began to topple, bx/bz where it stands; a.. = where the stump points.
  const fresh = () => ({
    x: 0,
    h: HIGH,
    z: 0,
    rx: 0,
    ry: 0,
    rz: 0,
    gx: 0,
    gy: 0,
    gz: 0,
    gw: 0,
    shake: 0,
    pad: 0,
    seam: 0,
    dizzy: 0,
    rat: 0,
    swell: 0,
    sx: 0,
    sz: 0,
    sr: 0,
    sk: 0,
    kn: 0,
    tz: 0,
    ...Object.fromEntries(
      [0, 1].flatMap((i) =>
        [
          ['fx', 0],
          ['fy', 0],
          ['fz', 0],
          ['fp', 0],
          ['fw', 0.12],
          ['fr', 0],
          ['fk', 0],
          ['L', REST],
          ['po', 0],
          ['al', 0],
          ['re', 3],
          ['aw', 0],
          ['ax', 0.3],
          ['ay', 0.7],
          ['az', 0.6],
          ['sl', 0],
          ['jet', 0],
        ].map(([k, v]) => [k + i, v]),
      ),
    ),
  });
  let P = Object.assign(fresh(), { F: {}, off: [-1, -1], ft: [-1, -1], fl: [], pin: [0, 0], help: 0 }),
    from = null,
    start = -9,
    wasK = '',
    wasT = -9,
    wasM = 0,
    S = { time: 0, phase: 'idle', p: 0 },
    speed = null,
    winks = 0,
    cueKey = '',
    cueAt = 0;
  const N = {
    rx: spring(7.5, 0.13, 0.22, 0.5),
    rz: spring(9, 0.2, 0.25, 0.2),
    h: spring(17, 0.24, 0.2, 0.35),
    pad: spring(26, 0.14, 0.3, 0.35),
    L0: spring(24, 0.18, 0.25, 0.3),
    L1: spring(22, 0.18, 0.25, 0.3),
    rat: spring(38, 0.12, 0.3, 0.12),
  };

  // ---- corners of each piece, for floors and falls: the outermost points in many directions
  const dirs = [];
  for (let x = -6; x < 7; x++)
    for (let y = -6; y < 7; y++)
      for (let z = -6; z < 7; z++) if (max(abs(x), abs(y), abs(z)) === 6) dirs.push(V(x, y, z).normalize());
  const SKIP = new Set(['seam light', 'face', 'coming shadow']),
    v = V(),
    w = V(),
    q = new T.Quaternion(),
    e = new T.Euler(),
    m4 = new T.Matrix4(),
    one = V(1, 1, 1);
  const PTS = {},
    corners = (n) => {
      const best = dirs.map(() => [-1e9, null]),
        seen = new Map();
      for (const m of J[n].children) {
        if (!m.isMesh || SKIP.has(m.name)) continue;
        const A = m.geometry.attributes.position;
        for (let i = 0; i < A.count; i++) {
          v.fromBufferAttribute(A, i);
          const id = `${v.x.toFixed(2)},${v.y.toFixed(2)},${v.z.toFixed(2)}`;
          if (!seen.has(id)) seen.set(id, v.clone());
        }
      }
      for (const p of seen.values())
        dirs.forEach((d, k) => {
          const s = d.dot(p);
          if (s > best[k][0]) best[k] = [s, p];
        });
      return [...new Set(best.map((x) => x[1]).filter(Boolean))];
    };
  for (const n of [
    'body',
    'plate',
    'pad',
    'thighL',
    'thighR',
    'shinL',
    'shinR',
    'rodL',
    'rodR',
    'pinL',
    'pinR',
    'footL',
    'footR',
  ])
    PTS[n] = corners(n);
  const lowQ = (n, q) => {
      let y = 1e9;
      for (const p of PTS[n]) y = min(y, v.copy(p).applyQuaternion(q).y);
      return y;
    },
    lowM = (n, m) => {
      let y = 1e9;
      const a = m.elements;
      for (const p of PTS[n]) y = min(y, a[1] * p.x + a[5] * p.y + a[9] * p.z + a[13]);
      return y;
    };

  // ---- words for the poses
  const put = (i, o) => {
      for (const k in o) P[(k === 'L' || k.length > 1 ? k : 'f' + k) + i] = o[k];
    },
    both = (o) => {
      put(0, o);
      put(1, o);
    },
    jets = (k) => {
      P.jet0 = P.jet1 = k;
    };
  const arm = (i, k, ax, ay, az, sl = 0) => {
    P['aw' + i] = 1;
    for (const [n, x] of [
      ['ax', ax],
      ['ay', ay],
      ['az', az],
      ['sl', sl],
    ])
      P[n + i] = mix(P[n + i], x, k);
  };
  const fling = (n, t, to, lie, up = 12, spin = [1, 0, 0], turns = 1) => {
    if (t > 0) P.fl.push({ n, t, to, lie, up, spin, turns });
  };
  const buzz = (u, late = 0, f = 10) => sin((u - late) * f * TAU); // the shiver of the whole family: ten a second, what hangs on him a little later
  const soft = (k, by) => k - (by * sin(TAU * k)) / TAU; // 0..1 that starts and stops gently: a boot leaves the floor and comes back without a jerk of the knee
  const step = (i, u, a, b, f, t, up = 0.35) => {
    const k = clamp01((u - a) / (b - a));
    P['fx' + i] = mix(f[0], t[0], ease(k));
    P['fz' + i] = mix(f[1], t[1], ease(k));
    const j = soft(k, 0.6);
    P['fy' + i] = up * sin(PI * j);
    P['fk' + i] = 1.2 * P['fy' + i];
    P['fp' + i] = 0.3 * sin(TAU * j);
  };

  // He does not walk, he hops: down on the rods, up, and the body swings on its axle against it.
  function walk(t, m) {
    if (m < 0.01) return;
    const a = min(0.95, ((speed ?? m * WALK) * STAND) / PACE / 2),
      up = min(1, m * 1.4),
      c = t * PACE;
    for (const i of [0, 1]) {
      const u = frac(c + 0.07 * i);
      if (u < STAND) put(i, { z: a * (1 - (2 * u) / STAND) });
      else {
        const s = (u - STAND) / (1 - STAND),
          j = soft(s, 0.7);
        put(i, {
          z: -a * cos(PI * s),
          y: 0.75 * up * sin(PI * j),
          k: 0.9 * up * sin(PI * j),
          p: 0.75 * up * sin(TAU * j) * (s < 0.5 ? 1 : 0.7),
        });
      }
    }
    const u = frac(c + 0.035),
      st = u < STAND ? sin((PI * u) / STAND) : 0,
      air = u < STAND ? 0 : sin((PI * (u - STAND)) / (1 - STAND));
    P.h = HIGH + up * (0.12 - 0.72 * st + 0.72 * air);
    P.L0 = P.L1 = REST + up * (0.45 * air - 0.5 * st);
    P.rx = up * (0.12 + 0.3 * sin(TAU * u - 0.5));
    P.rz = 0.03 * up * sin(PI * c);
    P.pad = 0.25 * st * up;
    P.F.up = 0.3 * air;
  }

  // At rest the knees stand outwards, like a frog's; every other clip starts from there and comes back to it. KNEES = how far each leg turns about
  // its line from hip to ankle, SINK = how much shorter the rods are, so that the knee has somewhere to go. The boots do not notice.
  const KNEES = 0.64,
    SINK = 0.42;
  function rest(k, u, m, act, kick_) {
    const back = (a, b) => 1 - tw(u, a, b),
      again = (a, b) => tw(u, a, b);
    if (k === 'idle') return 1 - min(1, 2 * m);
    if (k === 'notice' || k === 'ouch' || k === 'laugh') return 1;
    if (k === 'wind') return back(0, 0.24);
    if (k === 'recover') return kick_ ? again(1.74, 2.02) : again(OVER + 0.5, OVER + 0.86);
    if (k === 'gasp') return max(back(0, 0.1), again(0.78, 0.98));
    if (k === 'panic') return max(back(0, 0.12), again(1.2, 1.4));
    if (k === 'stun') return max(back(0, 0.3), again(2.2, 2.58));
    if (k === 'act' && act === 'fidget') return max(back(0, 0.3), again(9.0, 9.5));
    if (k === 'die' || (k === 'act' && act === 'disarmed')) return back(0, 0.14);
    return 0;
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
    const F = (P.F = { mood: 'idle', look: 0, up: 0, brow: 0, glow: 0 });
    P.off = [-1, -1];
    P.ft = [-1, -1];
    P.pin = [0, 0];
    P.nudge = [0, 0];
    P.fl = [];
    P.help = 0;
    P.lit = 0;
    P.sad = 0;
    const c = (P.calm = reduce ? 0.35 : 1);
    P.t = t;
    p = clamp01(p);
    const kick_ = mode === 'kick',
      act = extra.act;
    if (k === 'idle' || k === 'notice') {
      const w = 1 - min(1, 2 * m);
      P.h += 0.06 * sin(2.3 * t) * w * c;
      P.x = 0.12 * sin(1.15 * t) * w * c;
      P.rz = -0.025 * sin(1.15 * t) * w * c;
      P.rx = 0.05 * sin(2.3 * t - 0.8) * w * c;
      const tap = now(t, 5.2, 1.1, 1.4);
      if (tap >= 0 && w > 0.9) P.fp0 = -0.3 * abs(sin(tap * PI * 4)) * c;
    }
    if (k === 'idle') {
      walk(t, m);
      if (extra.calm && m < 0.01) {
        const u = (t % 17) - 7;
        if (u > 0 && u < D.fid) fidget(u, t, F);
      }
      if (flash > 0.42) F.mood = 'stun';
      P.rx -= 0.35 * clamp01(flash);
    } else if (k === 'notice') {
      const u = p * D.notice,
        j = beat(u, 0.02, 0.1, 0.16, 0.36);
      P.h += 1.1 * j;
      P.L0 = P.L1 = REST + 0.8 * j;
      P.rx = -0.12 * j + 0.12 * tw(u, 0.3, 0.45);
      P.pad = 0.3 * beat(u, 0.3, 0.36, 0.38, 0.5);
      F.mood = u < 0.27 ? 'shock' : 'angry';
      F.brow = u < 0.27 ? 0.6 : -0.7;
    } else if (k === 'wind')
      kick_
        ? lame() < 0
          ? (kick(min(p * D.kw, 0.75) + 0.2 * clamp01((p * D.kw - 0.75) / (D.kw - 0.75)), F, t), hold(p * D.kw))
          : flop(p * D.kw, F, t)
        : wind(p * D.wind, F, t);
    else if (k === 'strike')
      kick_ ? (lame() < 0 ? kick(KW + p * D.ks, F, t) : flop(D.kw + p * D.ks, F, t)) : strike(p * D.strike, F, t);
    else if (k === 'recover')
      kick_
        ? lame() < 0
          ? kick(KW + D.ks + p * D.kr, F, t)
          : flop(D.kw + D.ks + p * D.kr, F, t)
        : recover(p * D.rec, F, t);
    else if (k === 'laugh') laugh(p * D.laugh, F);
    else if (k === 'gasp') gasp(p * D.gasp, F, t);
    else if (k === 'panic') panic(p * D.panic, F, t);
    else if (k === 'ouch') {
      const u = p * D.ouch,
        r = beat(u, -0.01, 0.06, 0.12, 0.42),
        a = extra.from ?? 0;
      P.rx = -1.15 * r + 0.3 * beat(u, 0.3, 0.42, 0.45, 0.6);
      P.ry = -0.3 * sin(a) * r;
      P.h -= 0.35 * r;
      P.L0 = P.L1 = REST - 0.3 * r;
      P.z = -0.35 * r;
      P.rat = 0.8 * r;
      both({ p: -0.22 * beat(u, 0, 0.07, 0.12, 0.3) });
      F.mood = u < 0.34 ? 'stun' : 'dazed';
    } else if (k === 'stun') dizzy(p * D.stun, F, t);
    else if (k === 'die') die(p * D.die, F, t);
    else if (k === 'sleep') {
      const b = 0.5 + 0.5 * sin(1.5 * t);
      both({ x: WIDE });
      P.h = BELLY + 0.1 + 0.25 * b;
      P.L0 = P.L1 = SHORT + 0.2 * b;
      P.rx = 0.12;
      F.mood = 'sleepy';
    } else if (k === 'fume') {
      const q = p * 5;
      put(floor(q) % 2, { y: 0.8 * sin(PI * frac(q)) });
      P.h = 2.2;
      P.L0 = P.L1 = 3.8;
      P.rx = 0.15;
      jets(0.7);
      P.seam = 0.7;
      F.mood = 'rage';
    } else if (k === 'held' || k === 'thrown') {
      P.h = 3.4;
      for (const i of [0, 1]) {
        const s = sin(t * 13 + i * PI);
        put(i, { y: 1.0 + 0.4 * s, z: 0.7 * s, p: 0.5 * s, L: REST + 0.5 * s });
      }
      P.rx = 0.4 * sin(t * 7);
      if (k === 'thrown') P.rx = -p * TAU;
      F.mood = 'shock';
    } else if (k === 'act')
      (({ disarmed, surrender, helps, fidget })[act] ?? (() => {}))(
        p * ({ disarmed: D.off, surrender: D.give, helps: D.help, fidget: D.fid }[act] ?? 1),
        act === 'fidget' ? t : F,
        act === 'fidget' ? F : t,
      );
    const gag = k === 'idle' && extra.calm && m < 0.01 ? (t % 17) - 7 : -1,
      fid = gag > 0 && gag < D.fid,
      len =
        {
          notice: D.notice,
          wind: kick_ ? D.kw : D.wind,
          recover: kick_ ? D.kr : D.rec,
          gasp: D.gasp,
          panic: D.panic,
          stun: D.stun,
          die: D.die,
          act: act === 'fidget' ? D.fid : act === 'disarmed' ? D.off : 1,
        }[k] ?? 1;
    const r = fid ? rest('act', gag, 0, 'fidget') : rest(k, p * len, m, act, kick_);
    P.kn += KNEES * r;
    P.L0 -= SINK * r;
    P.L1 -= SINK * r;
    if (k !== 'act' && k !== 'die' && k !== 'sleep')
      limp(
        k === 'recover' && !kick_ ? tw(p * D.rec, HS - 0.4, HS - 0.05) * (1 - tw(p * D.rec, OVER, OVER + 0.5)) : 0,
        kick_ && (k === 'wind' || k === 'strike' || k === 'recover'),
        t,
      );
  }
  // ---- one leg is gone: he stands over the other one, leans on it and waves the stump. Everything he does he does on that one.
  const lame = () => (J.shinL.userData.off ? (J.shinR.userData.off ? -1 : 1) : J.shinR.userData.off ? 0 : -1);
  function limp(head, kicks, t) {
    const i = lame();
    if (i < 0) return;
    const o = 1 - i,
      s = sides[o],
      g = 1 - head;
    P.off[i] = P.ft[i] = 9;
    P.x += 0.95 * s * g;
    P['fx' + o] -= 0.6 * g;
    if (!kicks) {
      P.rz -= s * (0.13 + 0.05 * sin(t * 3.1) * P.calm) * g;
      P['L' + o] += 0.12 * g;
      arm(i, 1, mix(0.8, 0.4, head), mix(0.42, 0.9, head) + 0.14 * sin(t * 6.3) * P.calm, 0.3);
    }
  }
  // The kick needs two: one to stand on, one to kick with. The stump kicks, nothing is on it, and down he sits.
  const SIT = 0.36;
  function flop(u, F, t) {
    const i = lame(),
      o = 1 - i,
      s = u - D.kw,
      c = tw(u, 0.12, 0.45),
      tr = tw(u, 0.5, 0.8) * (1 - tw(s, -0.02, 0.02)),
      f = tw(s, 0, 0.09),
      sit = clamp01((s - 0.1) / (SIT - 0.1)) ** 1.7,
      a = s - SIT,
      r = a > 0 ? exp(-a * 7) : 0,
      up = tw(s, 2.0, 2.36),
      low = sit * (1 - up),
      pat = beat(s, 1.0, 1.08, 1.12, 1.24) + beat(s, 1.34, 1.42, 1.46, 1.58),
      hopp = sin(PI * clamp01((s - 1.98) / 0.36));
    P.h = mix(mix(HIGH, 2.5, c), HIGH, up) + 0.25 * f * (1 - sit);
    P.h = mix(P.h, BELLY, low) + 0.4 * abs(sin(a * 12)) * r * (a > 0 ? 1 : 0);
    P['L' + o] = mix(REST, SHORT + 0.2, 0.5 * c * (1 - up) + 0.5 * low);
    P.rx = 0.2 * c * (1 - f) + 0.05 * tr * buzz(u) - 0.5 * f * (1 - 0.6 * sit) * (1 - up) + 0.2 * low * tw(s, 0.8, 1.0);
    P.rz = sides[o] * (-0.1 * c * (1 - low) + 0.12 * low * r);
    P.z = -0.3 * tr - 0.55 * low;
    put(o, { z: 1.3 * low, x: 0.95 * low, p: -0.45 * low * (1 - 0.3 * r), y: 0.3 * hopp });
    P.pad = 0.6 * beat(a, 0, 0.05, 0.1, 0.3);
    P.shake = 0.7 * tr;
    P.rat = 0.5 * tr + r * (a > 0 ? 1 : 0);
    arm(i, 1, 0.5, 0.3, 0.4);
    arm(i, c, 0.22, 0.12 + 0.03 * tr * buzz(u), -0.95);
    arm(i, f, 0.2, 0.35 + 0.12 * sin(a * 22) * r, 0.95);
    arm(i, tw(s, 0.75, 0.95), 0.35, 0.5 + 0.35 * pat, 0.8);
    arm(i, up, 0.8, 0.42, 0.3);
    F.mood =
      u < 0.42
        ? 'angry'
        : s < 0
          ? 'rage'
          : s < 0.2
            ? 'bellow'
            : a < 0.35
              ? 'stun'
              : s < 1.6
                ? 'shock'
                : s < 2.0
                  ? 'dazed'
                  : 'grit';
    F.look = s > 0.75 && s < 1.9 ? -0.8 * sides[o] : 0;
    F.up = s > 0.75 && s < 1.9 ? 0.1 : 0;
    F.brow = s < 0.2 ? -1 : 0.8;
  }
  // Boot pulled back, and it trembles more and more until it hisses.
  function hold(u) {
    const k = tw(u, 0.7, 0.9),
      n = clamp01((u - 0.75) / (D.kw - 0.75)),
      go = tw(u, GO, GO + 0.08);
    P.al0 += k * (0.03 + 0.05 * n) * buzz(u, 0, 11);
    P.re0 -= 0.1 * go;
    P.jet0 = 0.12 * k + 0.9 * go;
    P.rx -= 0.1 * go;
    P.pad = 0.12 * k * buzz(u, 0.05);
  }

  // ---- Boing! Wiggles like something about to pounce, goes down notch by notch, hangs, trembles.
  const WIDE = 0.32,
    NOTCH = [0.92, 1.2, 1.46, 1.68];
  function wind(u, F, t) {
    const wig = span(u, 0.12, 0.8, 0.14),
      a = u * 23;
    let n = 0,
      jolt = 0;
    for (const at of NOTCH) {
      n += tw(u, at, at + 0.07) / 4;
      jolt += beat(u, at, at + 0.04, at + 0.06, at + 0.18);
    }
    const hang = tw(u, 1.74, 1.86),
      full = clamp01((u - 1.8) / 0.8) ** 1.5 * P.calm,
      last = tw(u, 2.44, 2.56);
    P.h = mix(HIGH, 2.2, tw(u, 0, 0.2)) - 0.48 * n + 0.2 * full * (1 - last) - 0.2 * last + 0.12 * jolt * (1 - n);
    P.L0 = P.L1 = mix(REST, 3.78, tw(u, 0, 0.2)) - (3.78 - SHORT) * n;
    P.ry = 0.34 * sin(a) * wig;
    P.x = 0.22 * sin(a) * wig;
    P.rz = -0.1 * sin(a) * wig;
    P.rx = 0.2 * tw(u, 0, 0.2) * (1 - n) - 0.42 * n - 0.06 * jolt - 0.3 * last;
    P.z = -0.12 * n;
    for (const i of [0, 1]) step(i, u, 0.1 + 0.28 * i, 0.34 + 0.28 * i, [0, 0], [WIDE, 0], 0.22);
    P.shake = 0.9 * hang + 0.8 * last;
    jets(0.25 * jolt + 0.3 * hang + 0.9 * full);
    // Full, and it only gets worse: the body first, knees and pad after it, in the end the boots chatter.
    P.rx += 0.055 * full * buzz(u);
    P.tz = 0.035 * full * buzz(u, 0.02, 8.3);
    P.kn += 0.13 * full * (1 + buzz(u, 0.04));
    P.seam = 0.25 * n + 0.75 * hang;
    P.pad = 0.25 * jolt + 0.22 * full * buzz(u, 0.05) + 0.3 * last;
    P.rat = 0.4 * jolt + 0.9 * full;
    for (const i of [0, 1]) {
      const c = tw(full, 0.25, 0.8) * (1 - last) * max(0, sides[i] * buzz(u, 0.03, 7));
      if (c > 0) put(i, { y: 0.05 * c, p: -0.09 * c });
    }
    F.mood = u < 0.84 ? 'smug' : n < 0.95 ? 'grit' : u < 2.42 ? 'rage' : 'manic';
    F.up = u < 0.84 ? 0 : hang;
    F.brow = u < 0.84 ? -0.6 : -1;
    F.look = -0.5 * sin(a) * wig;
    F.glow = P.seam * 0.8;
  }
  // Out of the picture; his shadow walks about and makes up its mind; down he comes with stiff legs.
  const LAND = [0, 2.7],
    GONE = 0.34,
    DOWN = 1.48,
    HIT = 1.6;
  const SHADOW = [
    [0.36, 0, 0.3],
    [0.62, -2.3, 1.4],
    [0.9, 1.9, 2.4],
    [1.12, 0.6, 1.2],
    [1.34, 0, 2.7],
  ];
  function strike(u, F, t) {
    const go = tw(u, 0.02, 0.12);
    both({ x: WIDE });
    P.L0 = P.L1 = mix(SHORT, 5.35, go);
    P.h = mix(1.52, 8.1, go);
    P.rx = -0.72 * (1 - go);
    P.seam = 1 - go;
    F.mood = 'bellow';
    F.up = 1;
    jets(0.8 * go * (1 - tw(u, 0.3, 0.5)));
    if (u > 0.1 && u < HIT) {
      const k = (u - 0.1) / (GONE - 0.1);
      P.gy = min(40, 16 * k, 200 * (HIT - u));
      both({ p: 0.9 * min(1, k * 2) * (1 - tw(u, 1.3, 1.44)) });
      const o = tw(u, 0.75, 1.3);
      P.gx = LAND[0] * o;
      P.gz = LAND[1] * o;
    }
    if (u > 0.36 && u < HIT + 0.05) {
      let i = 0;
      while (i < 3 && u > SHADOW[i + 1][0]) i++;
      const [a, b] = [SHADOW[i], SHADOW[i + 1]],
        k = tw(u, a[0], b[0]);
      P.sx = mix(a[1], b[1], k);
      P.sz = mix(a[2], b[2], k);
      P.sk = 0.75 * tw(u, 0.36, 0.6);
      P.sr = mix(0.5, 2.6, tw(u, 0.4, DOWN) ** 1.4);
    }
    if (u >= HIT) {
      const s = u - HIT,
        d = tw(s, 0, 0.1);
      P.gx = LAND[0];
      P.gz = LAND[1];
      P.h = mix(8.1, 1.4, d) + 0.25 * sin(s * 40) * exp(-s * 14);
      P.L0 = P.L1 = mix(5.35, SHORT, d);
      P.rx = 0.2 * d;
      P.pad = 0.8 * d * (1 - tw(s, 0.14, 0.3));
      P.rat = 1 - tw(s, 0.1, 0.35);
      F.up = 0;
      F.mood = s < 0.14 ? 'bellow' : 'haha';
    }
    if (u > DOWN - 0.05 && u < HIT) {
      F.mood = 'manic';
      F.up = -1;
      P.rx = 0.25;
    }
  }
  // ... and the rods are full of air. Three more, none of them his idea.
  const BO = [
      { t: 0.3, d: 0.9, H: 4.6, x: 2.1, z: 1.5, w: 2.2 },
      { t: 1.42, d: 0.76, H: 3.2, x: -2.0, z: 1.0, w: 4.3 },
      { t: 2.4, d: 0.84, H: 3.4, x: 0, z: 0, w: 3 * PI },
    ],
    HS = 3.24,
    CLAP = [4.88, 5.22],
    OVER = 5.86;
  function recover(u, F, t) {
    if (u < HS) {
      both({ x: WIDE });
      let at = { x: LAND[0], z: LAND[1], w: 0 },
        i = 0;
      while (i < 3 && u >= BO[i].t + BO[i].d) at = BO[i++];
      const b = BO[min(i, 2)],
        k = clamp01((u - b.t) / b.d);
      if (u < b.t) {
        // on the floor: the rods go in and come out again
        const first = i === 0,
          s = first ? tw(u, 0.16, 0.3) : u - BO[i - 1].t - BO[i - 1].d,
          in_ = first ? 1 - s : ease(s / 0.08) * (1 - ease((u - b.t + 0.09) / 0.09));
        P.gx = at.x;
        P.gz = at.z;
        P.gw = at.w;
        P.h = mix(5.2, 1.5, in_);
        P.L0 = P.L1 = mix(5.0, SHORT, in_);
        P.pad = 0.75 * in_;
        P.rat = 0.7 * in_;
        P.rx = first ? 0.2 * (1 - s) : 0.35 * in_;
        F.mood = first ? (u < 0.12 ? 'haha' : 'shock') : 'stun';
        if (first) P.shake = 1.2 * (1 - s);
        jets(0.4 * in_);
        if (first) F.up = -0.6;
        return;
      }
      const out = 0.5 + 0.5 * cos(TAU * k),
        kk = mix(k, ease(k), 0.4);
      P.gx = mix(at.x, b.x, k);
      P.gz = mix(at.z, b.z, k);
      P.gw = mix(at.w, b.w, kk);
      P.gy = b.H * hop(k);
      P.h = 3.1 + 2.1 * out;
      P.L0 = P.L1 = 4.0 + 1.0 * out;
      F.mood = i === 1 ? 'bellow' : 'shock';
      F.up = 0.5;
      F.brow = 1;
      for (const j of [0, 1])
        put(j, {
          z: 0.9 * sin(k * 15 + j * PI) * sin(PI * k),
          p: 0.5 * sin(PI * k) + 0.4 * sin(k * 15 + j * PI) * sin(PI * k),
          x: WIDE * (1 - sin(PI * k)),
        });
      P.rx = [-0.45, 0.5, 0][i] * sin(PI * k);
      P.rz = [0.15, -0.15, 0][i] * sin(PI * k);
      if (i === 2) {
        const f = tw(k, 0.12, 0.94);
        P.rx = PI * f;
        P.h = mix(5.2, 1.0, ease(k));
        for (const j of [0, 1])
          put(j, {
            po: tw(k, 0.05, 0.3),
            al: -PI * f + 0.2 * sides[j] * sin(PI * k),
            re: mix(4.3, 7.4, tw(k, 0.1, 0.8)),
            L: 5.0,
          });
        F.mood = 'shock';
      }
      return;
    }
    // On his head, both legs in the air. The air goes out of the rods; the boots come down left and right of his face.
    const s = u - HS,
      r = exp(-s * 1.7),
      up = tw(u, OVER, OVER + 0.42);
    P.h = 0;
    P.gw = 3 * PI;
    P.rx = PI + 0.13 * sin(s * 10) * r;
    P.pad = 0.9 * beat(s, -0.02, 0.03, 0.09, 0.3) + 0.3;
    let clap = 0;
    for (const j of [0, 1]) {
      const c = CLAP[j],
        sag = tw(u, 4.0 + 0.1 * j, c - 0.22),
        d = clamp01((u - c + 0.3) / 0.3) ** 1.8,
        wob = 0.2 * tw(s, 0, 0.2) * sin(s * 10 + 1.4 * j) * r + 0.06 * sin(u * 16 + j * 2) * sag * (1 - d);
      clap += beat(u, c - 0.01, c + 0.03, c + 0.06, c + 0.24);
      put(j, {
        po: 1 - tw(d, 0.3, 0.95),
        y: 1.3 * (1 - tw(d, 0.62, 1)),
        al: (wob - PI) * (1 - d) - 0.45 * d,
        re: mix(7.4, 3.3, sag),
        L: mix(5.0, 3.5, sag),
        z: -1.05,
        x: 0.12,
        jet: 0.7 * span(u, 4.0, c - 0.25, 0.1),
      });
    }
    P.rz =
      0.09 *
      (beat(u, CLAP[0], CLAP[0] + 0.05, CLAP[0] + 0.08, CLAP[0] + 0.3) -
        beat(u, CLAP[1], CLAP[1] + 0.05, CLAP[1] + 0.08, CLAP[1] + 0.3));
    P.rat = clap;
    P.pad += 0.3 * clap;
    P.dizzy = beat(s, 0.05, 0.3, 1.0, 1.5);
    F.mood =
      s < 0.7
        ? 'stun'
        : u < CLAP[0] - 0.25
          ? 'dazed'
          : u < CLAP[0] + 0.12
            ? 'shock'
            : u < CLAP[1] - 0.02
              ? 'idle'
              : u < CLAP[1] + 0.14
                ? 'shock'
                : 'idle';
    F.look = beat(u, 4.94, 5.0, 5.1, 5.16) - beat(u, 5.4, 5.46, 5.6, 5.66);
    F.up = u > 4.2 && u < CLAP[0] - 0.2 ? -1 : 0;
    F.brow = 0.7;
    // A push: up he goes, half a turn, and swings round on his axle on the way, as if it had been the plan.
    if (u > OVER) {
      const HOP = 0.56,
        k = clamp01((u - OVER - 0.1) / HOP),
        l = u - OVER - 0.1 - HOP,
        go = ease(k),
        dip = beat(u, OVER, OVER + 0.08, OVER + 0.1, OVER + 0.2),
        sq = beat(l, -0.02, 0.07, 0.1, 0.32);
      P.gw = 3 * PI + PI * go;
      P.gy = 1.7 * hop(k);
      P.rx = PI + PI * tw(k, 0.05, 0.9) + (l > 0 ? 0.45 * sin(l * 9) * exp(-l * 4) : 0);
      P.h = mix(1.9, HIGH, tw(k, 0, 0.35)) + 0.5 * hop(k) - 0.5 * sq;
      P.pad = 0.3 * (1 - go) + 0.5 * dip + 0.4 * sq;
      P.L0 = P.L1 = mix(3.5, REST, tw(k, 0, 0.3)) + 0.5 * hop(k) - 0.4 * sq;
      for (const j of [0, 1])
        put(j, { po: 0, x: 0.12 * (1 - go), z: -1.05 * (1 - go), p: 0.6 * hop(k) * (1 - k), jet: 0 });
      F.mood = k < 0.7 ? 'grit' : 'smug';
      F.brow = -0.3;
      F.look = 0;
      P.rat = 0.6 * sq;
      const tic = beat(u, 6.74, 6.78, 6.8, 6.94);
      if (u > 6.72) {
        P.h += 0.7 * tic;
        both({ y: 0.4 * tic });
        F.mood = 'shock';
        F.up = -0.8;
      }
    }
  }

  // ---- Kick! One leg fires like a cannon; the body goes round once with it; then the leg will not come back in.
  const TUGS = [0.5, 0.82],
    YANK = 1.24,
    CLACK = 1.48;
  function kick(u, F, t, late = u - KW - 0.62) {
    if (late >= 0 && late < 0.16) {
      const now_ = P;
      P = { ...P };
      kick(u, {}, t, -1);
      const old = P;
      P = now_;
      kick(u, F, t, 9);
      for (const n of ['fx0', 'fy0', 'fz0', 'fp0']) old[n] = P[n];
      fade(old, 1 - ease(late / 0.16));
      if (P.po0 < 1) P.fy0 -= (0.55 * sin(PI * P.po0)) / (1 - P.po0);
      return;
    }
    const w = tw(u, 0, 0.3) * (1 - tw(u, 3.04, 3.38)),
      c = tw(u, 0.12, 0.42),
      f = ease((u - KW + 0.01) / 0.04),
      s = u - KW,
      tr = tw(u, 0.5, 0.75) * (1 - f);
    P.x = 0.85 * w;
    P.rz = -0.07 * w;
    P.L1 = mix(REST, 3.9, w);
    if (late < 0) {
      put(0, {
        po: c,
        al: mix(mix(0, 0.95, c), 1.6, min(1, 2.5 * f)) + 0.05 * sin(s * 40) * f * exp(-s * 6),
        re: mix(mix(1.7, 1.25, tr), 7.3, f * f),
        L: mix(mix(REST, SHORT, c), SHORT + 0.1, f),
        jet: 0.6 * tr + 0.8 * f * (1 - tw(s, 0.1, 0.4)),
      });
      P.rx = 0.16 * c - 0.42 * tr - 0.6 * tw(s, 0, 0.05) * f - (TAU - 0.6) * tw(s, 0.17, 0.62) * f;
      P.z = -0.35 * tr + 0.3 * f * (1 - tw(s, 0.05, 0.2)) - 0.5 * tw(s, 0.05, 0.25);
      P.shake = 0.8 * tr;
      P.seam = tr;
      P.h = 2.45 + 0.6 * tr + 0.7 * f - 1.1 * tw(s, 0.2, 0.5);
      F.mood = u < 0.42 ? 'angry' : f < 0.5 ? 'rage' : s < 0.2 ? 'bellow' : 'shock';
      F.brow = s < 0.2 ? -1 : 0.6;
      F.glow = 0.7 * tr;
    } else {
      // It lies there, long and stiff. A look; two pulls that only stretch the rod; a look; and one with everything he has: home it comes, with a clack.
      const a = u - KW - 0.62,
        drop = clamp01(a / 0.14) ** 2,
        z0 = 6.72,
        [A, B_] = TUGS,
        bow = [A, B_, YANK].reduce((k, x) => k + beat(a, x - 0.13, x - 0.03, x - 0.02, x + 0.05), 0),
        one = beat(a, A, A + 0.06, A + 0.12, A + 0.22),
        two = beat(a, B_, B_ + 0.06, B_ + 0.12, B_ + 0.22),
        tug = one + two,
        big = beat(a, YANK, YANK + 0.09, CLACK - 0.02, CLACK + 0.12),
        n = soft(clamp01((a - YANK - 0.03) / (CLACK - YANK - 0.03)), 0.5),
        clack = beat(a, CLACK - 0.01, CLACK + 0.04, CLACK + 0.07, CLACK + 0.3),
        after = beat(a, CLACK + 0.04, CLACK + 0.09, CLACK + 0.12, CLACK + 0.34),
        end = tw(a, CLACK + 0.06, CLACK + 0.32);
      P.rx =
        0.4 * sin(a * 8) * exp(-a * 5) +
        0.2 * span(a, 0.2, A - 0.1, 0.08) +
        0.24 * bow -
        0.62 * one -
        0.4 * two -
        0.3 * big -
        0.42 * clack +
        0.2 * span(a, B_ + 0.2, YANK - 0.1, 0.08);
      P.z = (-0.5 + 0.2 * bow - 0.7 * tug - 0.55 * big) * (1 - end) - 0.15 * clack;
      P.h = 2.65 - 0.2 * bow + 0.25 * tug + 0.75 * big - 0.2 * end - 0.3 * after;
      P.pad = 0.45 * after + 0.15 * bow;
      P.L1 -= 0.3 * after;
      P.rat = clack;
      put(0, {
        z: (z0 - 0.4 * two) * (1 - n),
        y:
          mix(1.85, 0.05, drop) * (1 - tw(a, YANK, YANK + 0.1)) +
          0.95 * sin(PI * n) +
          0.12 * sin(a * 30) * exp(-a * 12) * drop,
        p: mix(-1.5, -0.12, drop) * (1 - n),
        L: mix(SHORT + 0.1 + 1.1 * tug, REST, tw(n, 0.4, 1)),
        jet: 0.6 * tug + 0.9 * big,
        al: 1.6,
        re: 7.3,
      });
      F.mood =
        a < 0.2
          ? 'stun'
          : a < A - 0.12
            ? 'shock'
            : a < B_ + 0.2
              ? 'grit'
              : a < YANK - 0.1
                ? 'dazed'
                : a < CLACK
                  ? 'rage'
                  : a < CLACK + 0.16
                    ? 'stun'
                    : 'smug';
      F.up = a < CLACK - 0.1 ? -0.8 : 0;
      F.look = a < CLACK - 0.1 ? -0.5 : 0;
      F.brow = a < A - 0.12 || (a > B_ + 0.2 && a < YANK - 0.1) ? 0.8 : -0.6;
    }
  }

  // ---- two gags while nobody fights: the knee that needs a test, and a look over the edge of the world
  const LATE = 0.35,
    WIG = [0.62, 0.86],
    PUMP = [1.2, 1.5];
  function fidget(u, t, F, early = false) {
    const v = u,
      late = u - LATE - 4.4;
    if (early === false && late >= 0 && late < 0.25) {
      const now_ = P;
      P = { ...P };
      fidget(u, t, {}, true);
      const old = P;
      P = now_;
      fidget(u, t, F, null);
      fade(old, 1 - ease(late / 0.25));
      return;
    }
    u = max(min(u, 1.9), u - LATE);
    const A = u < 4.4 || early === true,
      c = P.calm;
    if (v < 1.95 + LATE) {
      // Out with the leg. Down goes the look, along the boot; it waggles left and right; click, click, the rod goes in; chest out: what a leg.
      const w = tw(v, 0.1, 0.4),
        l = tw(v, 0.1, 0.4),
        wig = WIG.reduce((k, a) => k + beat(v, a, a + 0.07, a + 0.1, a + 0.2), 0),
        n = PUMP.reduce((k, a) => k + 0.5 * tw(v, a, a + 0.06), 0),
        click = PUMP.reduce((k, a) => k + beat(v, a, a + 0.05, a + 0.07, a + 0.2), 0),
        look = tw(v, 0.36, 0.52) * (1 - tw(v, 1.68, 1.8)),
        proud = tw(v, 1.72, 1.84),
        tell = tw(v, 2.0, 2.28),
        ohoh = tw(v, 2.04, 2.16);
      P.x = -0.95 * w + 0.2 * n * (1 - proud);
      P.rz = 0.06 * w - 0.08 * look + 0.05 * proud - 0.05 * wig;
      P.L0 = mix(REST, 3.95, w);
      P.h = 2.5 + 0.6 * sin(PI * l) + 0.42 * w - 0.12 * look - 0.14 * click + 0.3 * proud - 0.4 * ohoh;
      P.ry = 0.3 * look + 0.15 * ohoh * (1 - tell) + 0.05 * wig;
      P.rx = 0.42 * look + 0.12 * click - 0.32 * proud + 0.42 * ohoh + 0.03 * tell * buzz(v, 0.03, 12);
      put(1, {
        po: l,
        x: 0.85 * l,
        al: 0.68 + 0.2 * wig - 0.06 * click + 0.09 * tell * buzz(v, 0, 12),
        re: mix(1.3, 0.75, n) + 0.12 * tell,
        L: mix(4.0, SHORT + 0.35, n),
        z: 0,
        jet: 0.45 * click + 1.1 * tell,
      });
      P.rat = 0.6 * tell;
      P.rat += 0.4 * click;
      P.pad = 0.25 * click;
      F.mood =
        v < 0.4
          ? 'idle'
          : wig > 0.3
            ? 'chuckle'
            : v < 1.15
              ? 'smug'
              : v < 1.7
                ? 'grit'
                : v < 2.04
                  ? 'smug'
                  : v < 2.14
                    ? 'idle'
                    : 'shock';
      F.look = 0.8 * (look + ohoh);
      F.up = -0.9 * look + 0.7 * proud - 1.6 * ohoh;
      F.brow = v > 1.15 && v < 1.7 ? -0.8 : 0.2;
      return;
    }
    if (A) {
      const w = tw(u, 0.1, 0.4) * (1 - tw(u, 3.0, 3.3)),
        l = beat(u, 0.1, 0.4, 2.5, 2.72),
        tick = 0,
        FIRE = 1.95,
        f = ease((u - FIRE) / 0.06) * (1 - tw(u, 2.5, 2.72)),
        k = clamp01((u - FIRE - 0.03) / 0.66),
        spin = TAU * (1 - (1 - k) ** 1.8);
      P.x = -0.95 * w;
      P.rz = 0.06 * w - 0.16 * f;
      P.L0 = mix(REST, 3.8, w);
      P.h =
        2.45 +
        0.5 * beat(u, FIRE, FIRE + 0.04, FIRE + 0.1, FIRE + 0.3) -
        0.25 * beat(u, FIRE + 0.1, FIRE + 0.3, 2.3, 2.45) +
        0.65 * beat(u, 2.35, 2.48, 2.6, 2.74);
      put(1, {
        po: l,
        x: 0.85 * (1 - f) * l,
        al: mix(0.68, 1.66, min(1, 2.5 * f)),
        re: mix(0.75, 6.2, f),
        L: mix(SHORT + 0.35, SHORT + 0.1, f),
        z: 0,
        jet: 0.7 * f,
      });
      P.rx = 0.1 * (1 - tw(u, 1.95, 2.0)) - 0.7 * f + 0.25 * span(u, 2.95, 3.9, 0.2);
      // The leg pushes like a rocket and carries him once round on his other boot.
      P.gw = u < 2.75 ? spin : 0;
      const px = -FOOT;
      P.gx = px - px * cos(P.gw);
      P.gz = px * sin(P.gw);
      P.rat = 0.6 * f;
      const thud = beat(u, 2.7, 2.75, 2.8, 3.0),
        tw1 = beat(u, 3.62, 3.65, 3.68, 3.8);
      P.h -= 0.4 * thud;
      P.pad = 0.4 * thud;
      if (u > 3.3) {
        put(0, { y: 0.35 * tw1 });
        P.rz += 0.08 * tw1;
      }
      F.mood =
        u < 0.5
          ? 'idle'
          : u < FIRE
            ? 'smug'
            : u < 2.6
              ? 'shock'
              : u < 3.0
                ? 'dazed'
                : u < 3.6
                  ? 'angry'
                  : u < 3.85
                    ? 'shock'
                    : 'grit';
      F.look = u < FIRE || (u > 2.9 && u < 3.55) ? 0.7 : u > 3.55 ? -0.8 : 0;
      F.up = u < FIRE || u > 2.9 ? -0.8 : 0;
      F.brow = u > 3 && u < 3.6 ? -1 : 0.2;
    } else {
      // Up, notch by notch, higher than is good for him.
      const s = u - 4.6,
        UP = [0.15, 0.5, 0.85, 1.15],
        FALL = 3.3;
      let n = 0,
        j = 0;
      UP.forEach((a, i) => {
        n += tw(s, a, a + 0.2) * [0.2, 0.25, 0.3, 0.25][i];
        j += beat(s, a, a + 0.12, a + 0.2, a + 0.32);
      });
      const down =
          tw(s, FALL, FALL + 0.1) * 0.28 +
          tw(s, FALL + 0.24, FALL + 0.34) * 0.27 +
          tw(s, FALL + 0.44, FALL + 0.6) * 0.45,
        k = n * (1 - down),
        top = span(s, 1.4, FALL, 0.2),
        sq = beat(s, FALL + 0.52, FALL + 0.62, FALL + 0.66, FALL + 0.95),
        seen = tw(s, 2.5, 2.62);
      P.h = mix(HIGH, 7.0, k) - 0.75 * sq;
      P.L0 = P.L1 = mix(REST, 5.2, k) - 0.8 * sq;
      P.pad = 0.7 * sq + 0.2 * j;
      const L_ = beat(s, 1.45, 1.6, 1.85, 2.0),
        R_ = beat(s, 1.95, 2.1, 2.35, 2.5);
      P.ry = 0.42 * L_ - 0.42 * R_;
      P.rx = -0.12 * j - 0.1 * top * (1 - seen) + 0.55 * seen * (1 - tw(s, FALL, FALL + 0.2));
      P.x = 0.24 * sin(s * 2.8) * top * c;
      P.kn = 0.6 * tw(s, 0.5, 1.3) * (1 - tw(s, FALL, FALL + 0.4));
      P.rz = -0.05 * sin(s * 2.8) * top;
      P.shake = 1.5 * seen * (1 - tw(s, FALL, FALL + 0.1));
      P.rat = 0.8 * sq;
      jets(0.7 * span(s, FALL, FALL + 0.6, 0.1));
      F.mood = s < 1.35 ? 'smug' : seen < 0.3 ? 'idle' : s < FALL + 0.7 ? 'shock' : s < FALL + 1.0 ? 'stun' : 'idle';
      F.look = 0.9 * (L_ - R_);
      F.up = seen > 0.5 && s < FALL + 0.5 ? -1 : s < 1.3 ? 0.8 : 0.1;
      F.brow = seen;
      if (s > FALL + 1) F.look = 0.8 * sin((s - FALL) * 9);
    }
  }

  // Laughs himself warm: two chuckles, one that throws him right back and leaves him no breath, then it shakes him until he runs down.
  const ROAR = 1.1,
    ringing = (u) => {
      const env = tw(u, ROAR, ROAR + 0.08) * (1 - tw(u, 1.45, 2.1)),
        one = beat(u, 0.08, 0.17, 0.2, 0.33),
        two = beat(u, 0.35, 0.44, 0.47, 0.62),
        big = beat(u, 0.66, 0.84, 1.0, ROAR + 0.03);
      return {
        env,
        one,
        two,
        big,
        all: -0.17 * one - 0.25 * two - 0.66 * big + env * (0.05 + 0.3 * sin((u - ROAR) * TAU * 5)),
      };
    };
  function laugh(u, F) {
    const { env, one, two, big, all } = ringing(u),
      late = ringing(u - 0.05),
      a = (u - ROAR) * TAU * 5,
      held = span(u, 0.86, 1.0, 0.04);
    P.rx = all;
    P.h = HIGH - 0.14 * (one + two) + 0.45 * big - 0.12 * env + 0.12 * env * abs(sin(a));
    P.L0 = P.L1 = REST + 0.35 * big - 0.12 * env;
    P.rz = 0.05 * env * sin(a / 2) + 0.012 * held * buzz(u);
    P.kn = 0.2 * late.all;
    P.pad = 0.3 * (late.one + late.two) - 0.2 * late.big + 0.35 * late.env * max(0, sin(a - 1.5));
    P.rat = 0.3 * (one + two) + 0.5 * env + 0.3 * held;
    for (const i of [0, 1]) {
      const s = max(0, sides[i] * sin(a / 2 + 0.6));
      put(i, { y: 0.15 * s * env, p: -0.12 * s * env - 0.24 * beat(u, 0.72, 0.86, 1.0, ROAR) });
    }
    F.mood = u < 0.08 || u > 2.05 ? 'smug' : u < 0.62 || u > 1.75 ? 'chuckle' : 'haha';
    F.up = 0.7 * big;
    F.brow = 0.4;
  }
  // The fright shoots his legs out: he is suddenly twice as tall, and that is worse.
  function gasp(u, F, t) {
    const g = tw(u, 0.03, 0.12) * (1 - tw(u, 0.66, 0.84)),
      r = exp(-max(0, u - 0.12) * 7);
    P.h = HIGH + 3.3 * g + 0.5 * sin((u - 0.12) * 32) * r * g - 0.6 * beat(u, 0.76, 0.86, 0.88, 1.0);
    P.L0 = P.L1 = REST + 0.75 * g;
    P.rx = 0.42 * tw(u, 0.3, 0.42) * g;
    P.pad = -0.25 * beat(u, 0.03, 0.12, 0.16, 0.3) + 0.4 * beat(u, 0.76, 0.86, 0.88, 1.0);
    P.shake = g;
    F.mood = 'shock';
    F.up = u > 0.3 && u < 0.7 ? -1 : 0.4;
    F.brow = 0.9;
    if (u > 0.9) F.mood = 'stun';
  }
  // Panic: every rod for itself.
  function panic(u, F, t) {
    const on = min(1, u * 8) * (1 - tw(u, 1.25, 1.4)),
      a = u * 24;
    P.h = HIGH + 0.05 * on + 0.3 * abs(sin(a / 2)) * on;
    P.rz = 0.09 * sin(a / 2) * on;
    P.x = 0.4 * sin(u * 9) * on;
    P.ry = 0.3 * sin(u * 9) * on;
    P.rx = 0.2 * sin(a) * on;
    for (const i of [0, 1]) {
      const s = max(0, sides[i] * sin(a)) ** 1.6;
      put(i, {
        y: 0.42 * s * on,
        z: 0.2 * s * on,
        p: 0.4 * s * on,
        L: REST + 0.45 * sides[i] * sin(a) * on,
        jet: 0.5 * s,
      });
    }
    F.mood = 'shock';
    F.look = sin(u * 9);
    F.brow = 1;
  }
  // Dizzy: once over the top, then he swings between legs that cannot agree how long they are.
  function dizzy(u, F, t) {
    const over = tw(u, 0, 0.5),
      k = tw(u, 0.35, 0.6) * (1 - tw(u, 2.1, 2.5)),
      a = (u - 0.5) * 5.6;
    P.rx = -TAU * over + 0.75 * sin(a + 0.4) * k * (1 - 0.25 * u);
    P.h = HIGH - 0.35 * k + 0.12 * sin(2 * a) * k;
    P.x = 0.4 * sin(a / 2) * k;
    P.rz = 0.13 * sin(a / 2 + 0.5) * k;
    P.ry = 0.22 * sin(a * 0.75) * k;
    P.L0 = REST + 0.45 * sin(a / 2) * k;
    P.L1 = REST - 0.45 * sin(a / 2) * k;
    P.dizzy = tw(u, 0.3, 0.55) * (1 - tw(u, 2.1, 2.45));
    P.rat = beat(u, 0, 0.05, 0.1, 0.3);
    for (const i of [0, 1])
      put(i, { y: 0.22 * max(0, sides[i] * sin(a / 2)) * k, r: -0.1 * max(0, sides[i] * sin(a / 2)) * k });
    F.mood = u < 0.5 ? 'stun' : u < 2.3 ? 'dazed' : 'blink';
    F.look = 0.8 * sin(a);
    F.up = 0.5 * cos(a);
  }

  // ---- the pins. One leg stays standing without him. He shows what he can do with the other one. It does not wait to be knocked off.
  const SEAT = 0.38,
    BUMP = 1.17,
    TOP1 = 1.4,
    HOPT = 2.72,
    HOPD = 0.62,
    PIN2 = 3.42,
    DROP = 4.14,
    TOP2 = 3.5;
  const lost = (i, off, ft) => {
    P.off[i] = off;
    P.ft[i] = ft;
  };
  function disarmed(u, F, t) {
    lost(1, u > 0.1 ? u - 0.1 : -1, u - TOP1);
    P.pin[1] = u > 0.02 ? 1 : 0;
    fling('pinL', u - 0.02, [4.6, 2.9], [0, 0.4, 0], 13, [0.3, 0.2, 1], 2);
    const hit = beat(u, -0.01, 0.05, 0.1, 0.4);
    if (u < DROP) {
      // He has one leg to stand on and leans over it.
      P.nudge[1] =
        0.17 * beat(u, BUMP - 0.01, BUMP + 0.06, BUMP + 0.08, BUMP + 0.2) + 0.07 * tw(u, BUMP + 0.14, TOP1 + 0.02);
      const w = tw(u, 0.18, 0.44),
        j = clamp01((u - HOPT) / HOPD),
        cr = beat(u, 2.3, 2.56, HOPT - 0.05, HOPT + 0.03),
        land = beat(u, HOPT + HOPD, HOPT + HOPD + 0.06, HOPT + HOPD + 0.1, HOPT + HOPD + 0.3),
        flinch = beat(u, 1.83, 1.89, 1.93, 2.08),
        wob = sin(u * 8) * w * (1 - tw(u, 1.95, 2.2)),
        tough = tw(u, 2.05, 2.26),
        stoop = beat(u, 0.98, 1.1, 1.2, 1.42),
        shove = beat(u, BUMP - 0.08, BUMP, BUMP + 0.03, BUMP + 0.2);
      P.x = -1.25 * w + 0.3 * shove;
      P.rz = 0.09 * w + 0.07 * wob * (1 - stoop) - 0.1 * shove;
      P.rx = -0.4 * hit + 0.04 * wob - 0.2 * cr + 0.12 * tough - 0.15 * land;
      P.h =
        HIGH -
        0.4 * hit +
        0.05 * wob -
        0.75 * cr -
        0.8 * land -
        0.55 * stoop +
        0.35 * flinch +
        0.4 * tough * (1 - cr) +
        1.1 * hop(j);
      P.L0 = REST - 0.55 * cr - 0.5 * land + 0.4 * tough + 0.4 * hop(j);
      put(0, { x: -0.75 * w, y: 1.5 * hop(j) + 0.3 * sin(PI * clamp01((u - 0.2) / 0.24)), p: 0.35 * sin(TAU * j) });
      P.gy = 0;
      P.pad = 0.5 * land;
      // The stump that is left: it swings down before the standing leg, he looks at it; on the way up it gives the leg a push. Oh. Then he shakes it at you.
      arm(1, 1, 0.24, 0.9, 0.2);
      arm(1, tw(u, 0.45, 0.56), 0.05, 0.62, 0.8);
      arm(1, tw(u, 0.54, 0.68), 0.42, 0.18, 0.9);
      P.ry = 0.34 * span(u, 0.5, 1.0, 0.12);
      arm(1, tw(u, 0.96, 1.08), -0.05, 0.75, 0.6);
      arm(1, tw(u, BUMP - 0.08, BUMP), 0.33, 0.92, 0.08);
      arm(1, beat(u, BUMP + 0.02, BUMP + 0.08, BUMP + 0.3, BUMP + 0.42), 0.12, 0.92, 0.2);
      arm(1, tw(u, 1.64, 1.8), 0.75, 0.62, 0.1);
      arm(1, tough, 0.3, 0.72 + 0.25 * sin(u * 26) * tough * (u < 2.4 ? 1 : 0), 0.62);
      arm(1, cr, 0.7, -0.2, -0.5);
      arm(1, tw(u, HOPT, HOPT + 0.1), 0.6, 0.85, 0.2);
      P.ay1 += 0.12 * wob;
      F.mood =
        u < 0.35
          ? 'stun'
          : u < 1.02
            ? 'shock'
            : u < BUMP
              ? 'angry'
              : u < 1.95
                ? 'shock'
                : u < 2.06
                  ? 'dazed'
                  : u < HOPT
                    ? 'rage'
                    : u < 3.34
                      ? 'bellow'
                      : 'shock';
      F.look = u < 0.4 ? 0 : u < 2.02 ? 0.9 : u > 3.34 && u < 3.86 ? -0.8 : 0;
      F.up = u > 0.4 && u < 1.0 ? -0.2 : u > 3.4 && u < 3.86 ? -1 : 0;
      F.brow = (u > 2.05 && u < 3.3) || (u > 1.02 && u < BUMP) ? -1 : 0.9;
      if (u > PIN2) {
        // the second pin. For a moment he hangs there on nothing but good faith.
        const s = u - PIN2,
          dn = clamp01((u - DROP + 0.14) / 0.14) ** 2;
        const go = tw(s, 0, 0.13);
        lost(0, s, u - TOP2);
        P.pin[0] = 1;
        P.h = mix(mix(P.h, HIGH + 0.45, go), 1.5, dn) + 0.04 * sin(s * 40);
        P.rx = mix(P.rx, 0.28 * tw(s, 0.05, 0.14) * (1 - tw(s, 0.42, 0.5)), go);
        P.x = mix(-1.25, SEAT, tw(u, DROP - 0.3, DROP));
        P.rz *= 1 - go;
        arm(0, 1, 0.55, 0.72, 0.1);
        arm(0, tw(s, 0.02, 0.14), 0.95, 0.25 + 0.3 * sin(s * 40), 0.2);
        arm(1, tw(s, 0.02, 0.14), 0.95, 0.25 - 0.3 * sin(s * 40), 0.2);
        P.aw0 = go;
      }
      P.aw1 = tw(u, 0.1, 0.26);
    } else {
      const s = u - DROP,
        r = exp(-s * 6),
        tryA = beat(u, 4.92, 5.03, 5.07, 5.19),
        thud = beat(u, 5.17, 5.21, 5.24, 5.4),
        tryB = beat(u, 5.55, 5.63, 5.66, 5.8),
        slip = beat(u, 5.58, 5.7, 5.88, 6.25),
        press = beat(u, 4.66, 4.8, 4.9, 4.96) + 0.7 * beat(u, 5.38, 5.48, 5.53, 5.58),
        sink = tw(u, 6.0, 6.5);
      P.x = SEAT;
      lost(0, u - PIN2, u - TOP2);
      P.pin[0] = 1;
      P.h = BELLY - 0.03 + 0.7 * abs(sin(s * 11)) * r + 1.15 * tryA + 0.3 * tryB;
      P.rx = 0.12 * sin(s * 11) * r + 0.16 * press - 0.22 * tryA + 0.08 * thud + 0.05 * sink;
      P.rz = 0.09 * sin(s * 9) * r - 0.34 * slip;
      P.x += 0.15 * slip;
      P.pad = 0.6 * beat(s, 0, 0.04, 0.08, 0.3) + 0.35 * press + 0.7 * thud + 0.3 * beat(u, 5.7, 5.76, 5.8, 6.0);
      P.rat = r;
      for (const i of [0, 1]) {
        arm(i, 1, 0.95, 0.25 + (i ? -0.3 : 0.3) * sin((DROP - PIN2) * 40), 0.2);
        arm(i, ease(s / 0.07), 0.8, 0.75 - 0.9 * (1 - r), 0.35);
        arm(i, tw(s, 0.2, 0.5), 0.55, -0.29, 0.8);
        arm(i, press, 0.75, 0.55, 0.1);
        arm(i, tryA, 0.75, -0.55, 0.3);
      }
      // Once with all he has: up, and down again. The second time one stump slips away under him.
      arm(0, tryB, 0.6, -0.7, 0.2);
      arm(1, tw(u, 5.55, 5.68), 1, -0.12, 0.12);
      arm(0, tw(u, 5.8, 6.1), 0.4, -0.29, 0.85);
      arm(1, tw(u, 6.05, 6.4), 0.4, -0.29, 0.85);
      F.mood =
        s < 0.3
          ? 'stun'
          : u < 4.7
            ? 'shock'
            : u < 5.62
              ? tryA + tryB > 0.2
                ? 'bellow'
                : thud > 0.3
                  ? 'stun'
                  : 'grit'
              : u < 5.85
                ? 'shock'
                : 'dazed';
      P.sad = u > 5.85 ? 1 : 0;
      F.look = u > 4.3 && u < 4.75 ? -0.9 : 0;
      F.up = sink ? -0.5 : 0;
      F.brow = u > 5.6 ? 1 : 0.2;
    }
    if (u > PIN2) fling('pinR', u - PIN2, [-4.9, 2.4], [0, 1.2, 0], 12, [0.3, 0.2, 1], 2);
  }
  // What is left of him, on his belly between his legs.
  function sat() {
    P.x = SEAT;
    P.h = BELLY - 0.03;
    for (const i of [0, 1]) {
      lost(i, 9, 9);
      P.pin[i] = 1;
      arm(i, 1, 0.4, -0.29, 0.85);
    }
    fling('pinL', 9, [4.6, 2.9], [0, 0.4, 0], 0, [1, 0, 0], 0);
    fling('pinR', 9, [-4.9, 2.4], [0, 1.2, 0], 0, [1, 0, 0], 0);
  }
  // Both fists before the face, like shutters. He shivers and holds his breath by turns; a gap, no; a longer look; then one fist goes down, and because nothing happens, the other.
  const BOUTS = [
      [0.32, 0.62],
      [0.88, 1.18],
      [1.38, 1.52],
      [1.98, 2.26],
    ],
    bout = (u) => BOUTS.reduce((k, [a, b]) => k + span(u, a, b, 0.07), 0);
  function surrender(u, F, t) {
    sat();
    P.sad = u > 0.1 ? 1 : 0;
    const c = tw(u, 0.02, 0.2),
      gap = beat(u, 1.6, 1.7, 1.8, 1.88),
      duck = beat(u, 1.83, 1.92, 1.98, 2.36),
      look = tw(u, 2.38, 2.62),
      turn = tw(u, 2.6, 2.94),
      one = tw(u, 3.0, 3.26),
      two = tw(u, 3.52, 4.02),
      sh = bout(u) * buzz(u) * P.calm,
      sl = bout(u - 0.04) * buzz(u, 0.04) * P.calm,
      y = -0.36 + 0.035 * sl;
    for (const i of [0, 1]) arm(i, c, -0.7, y, 0.9, 0.62);
    arm(1, (0.6 * gap + look) * (1 - one), -0.2, y + 0.06, 0.96, 0.5);
    arm(1, one, 0.36, -0.29, 0.87, 0);
    arm(0, two, 0.36, -0.29, 0.87, 0);
    const down = 0.5 * tw(u, 3.1, 3.42) + 0.5 * tw(u, 3.66, 4.18);
    P.rx = (c * (1 - 0.22 * gap - 0.8 * look) + 0.14 * duck) * (1 - down) + 0.024 * sh;
    P.rz = 0.05 * look * (1 - down) + 0.02 * sh;
    P.ry = (0.12 * gap + 0.34 * look * (1 - turn)) * (1 - down);
    P.pad =
      0.25 * c * (1 - down) +
      0.2 * duck +
      0.1 * sl +
      0.22 * beat(u, 3.1, 3.3, 3.34, 3.6) +
      0.34 * beat(u, 3.66, 4.0, 4.06, 4.4);
    P.rat = 0.35 * bout(u);
    F.mood = u < 0.1 ? 'shock' : u < 1.6 || (u > 1.84 && u < 2.36) ? 'blink' : u < 3.0 ? 'shock' : 'idle';
    F.look = 0.4 * gap + 0.55 * look * (1 - turn);
    F.up = u > 3.8 ? -0.2 : 0.15;
    F.brow = 1;
    if ((u > 2.74 && u < 2.82) || (u > 3.36 && u < 3.44) || (u > 4.16 && u < 4.24)) F.mood = 'blink';
  }
  // The lift. Slowly. SLOWLY. The lamp burns, they are proud, and down below it goes out again. So: once more.
  const LIGHT = 2.05,
    OUTAGE = 4.35;
  function helps(u, F, t) {
    const up = tw(u, 0.25, 1.7),
      down = tw(u, 2.85, 4.1),
      k = up * (1 - down),
      near = tw(u, 1.35, 1.8) * (1 - tw(u, 2.6, 3.0)),
      joy = span(u, LIGHT, 2.7, 0.1),
      oh = tw(u, OUTAGE + 0.05, OUTAGE + 0.2) * (1 - tw(u, 4.8, 5.0));
    P.help = 1;
    P.h = mix(1.95, 4.75, k) + 0.03 * sin(u * 21) * span(u, 0.3, 1.6, 0.2);
    P.L0 = P.L1 = mix(3.6, 4.75, k);
    P.x = -0.55 * near;
    P.rz = 0.05 * near;
    const gloom = tw(u, 4.62, 4.85) * (1 - tw(u, 5.4, 5.56)),
      sigh = beat(u, 4.98, 5.22, 5.28, 5.5),
      nod = beat(u, 5.4, 5.48, 5.51, 5.62),
      heel = [5.62, 5.84].map((a) => sin(PI * soft(clamp01((u - a) / 0.2), 0.6))),
      set = beat(u, 5.8, 5.84, 5.86, 5.98) + beat(u, 6.02, 6.06, 6.08, 6.2);
    P.rx = -0.1 * k - 0.16 * oh - 0.12 * gloom * (1 - sigh) + 0.12 * sigh + 0.26 * nod;
    P.h -= 0.32 * sigh + 0.12 * set;
    for (const i of [0, 1]) put(i, { y: 0.42 * heel[i], p: -0.2 * heel[i] });
    P.x += 0.22 * (heel[0] - heel[1]);
    P.rz += 0.05 * (heel[1] - heel[0]);
    P.pad = 0.2 * sigh + 0.15 * set + 0.3 + 0.12 * beat(u, 0.2, 0.3, 0.35, 0.5);
    jets(0.16 * span(u, 0.3, 1.6, 0.2) + 0.25 * span(u, 2.9, 4.0, 0.2));
    P.lit =
      tw(u, LIGHT, LIGHT + 0.12) *
      (1 + 0.5 * beat(u, LIGHT, LIGHT + 0.08, LIGHT + 0.1, LIGHT + 0.35)) *
      (1 - tw(u, OUTAGE - 0.1, OUTAGE)) *
      (u > 3.6 ? 0.75 + 0.25 * sin(u * 31) : 1);
    P.py = 0.42 * abs(sin((u - LIGHT) * 12)) * joy;
    P.pt = -0.2 * tw(u, 1.7, 1.95) * (1 - tw(u, LIGHT, 2.2)) - 0.62 * gloom + 0.3 * nod;
    P.pd = 0.04 * sin(u * 30) * span(u, 0.4, 1.7, 0.2) * k;
    F.mood =
      u < 0.25
        ? 'grit'
        : u < LIGHT
          ? 'sniff'
          : u < 2.85
            ? 'haha'
            : u < OUTAGE
              ? 'chuckle'
              : u < 4.75
                ? 'shock'
                : u < 5.4
                  ? 'dazed'
                  : u < 5.6
                    ? 'chuckle'
                    : 'grit';
    if (u > 0.3 && u < 1.6) F.mood = 'idle';
    F.up = u < 2.9 || u > OUTAGE ? 0.9 - 1.2 * sigh : 0.1;
    F.look = -0.35;
    F.brow = u < LIGHT || u > OUTAGE ? 0.8 : 0.3;
  }

  // ---- the end: the rods pump on their own, the body whirls round its axle faster and faster, jams face to the front, swells, and flies to pieces
  const BANG = 1.2,
    JAM = 0.93;
  function die(u, F, t) {
    const k = min(u, BANG),
      a = min(1, k / JAM),
      j = tw(k, JAM - 0.03, JAM + 0.03),
      s0 = max(0, k - JAM),
      g = tw(k, JAM, BANG),
      w = 1 - j;
    P.rx = -TAU * 3 * a ** 2.2 - 0.4 * sin(s0 * 30) * exp(-s0 * 16) + 0.06 * g * buzz(k, 0, 12);
    P.h = 3.0 + 0.8 * a + 0.4 * sin(k * 21) * (1 - a * 0.5) * w + 0.25 * g;
    P.rz = 0.16 * sin(k * 19) * w + 0.17 * j + 0.05 * g * buzz(k, 0.02, 10);
    P.L0 = 4.2 + 0.6 * sin(k * 26) * w + 0.85 * j;
    P.L1 = 4.2 - 0.6 * sin(k * 26) * w - 0.75 * j;
    P.x = 0.3 * sin(k * 13) * w;
    P.kn = 0.2 * g * (1 + buzz(k, 0.04, 12));
    P.swell = 0.45 * g + 0.06 * g * buzz(k, 0.05, 12);
    for (const i of [0, 1]) put(i, { y: 0.5 * max(0, sin(k * 26 + i * PI)) * w, p: 0.3 * sin(k * 26 + i * PI) * w });
    P.shake = 2 * a;
    P.seam = a * 0.7 + 0.9 * g;
    P.rat = a;
    jets(u < BANG ? 0.5 + 0.5 * a : 0);
    F.mood = u < 0.3 ? 'stun' : 'shock';
    F.glow = a;
    if (u < BANG) return;
    const s = u - BANG + 0.001;
    F.mood = 'ko';
    F.glow = 0;
    P.seam = 0;
    P.shake = 0;
    P.swell = 0;
    P.fly = 1;
    P.pin = [1, 1];
    fling('body', s, [0.3, -0.9], [0.25 - 0.25, 0.5, 0], 13, [1, 0, 0.3], 1);
    fling('plate', s, [0.4, 3.2], [-PI / 2, 0, 0.25], 20, [1, 0.2, 0], 2);
    fling('pad', s, [2.6, 2.5], [0, 0, 0], 24, [1, 0, 0.4], 2);
    fling('thighL', s, [2.3, -2.6], [0.1, 0.3, 1.5708], 15, [0, 0.3, 1], 1);
    fling('thighR', s, [-3.4, 0.4], [0, -0.7, -1.5708], 17, [0, 0.3, 1], 1);
    fling('shinL', s, [5.0, 0.6], [1.5708, 0, 0.5], 16, [1, 0, 0.4], 1);
    fling('shinR', s, [-2.0, 3.6], [1.5708, 0, -1.1], 15, [1, 0, 0.3], 1);
    fling('rodL', s, [3.3, 3.9], [1.5708, 0, 1.0], 13, [1, 0, 0], 2);
    fling('rodR', s, [-5.2, 1.2], [1.5708, 0, 0.3], 14, [1, 0, 0], 2);
    fling('footL', s, [3.1, 0.7], [0, 0.9, 0], 12, [1, 0, 0.2], 1);
    fling('footR', s, [-4.9, -1.6], [0, -0.6, 1.5708], 13, [0.2, 0, 1], 1);
    fling('pinL', s, [1.4, 4.3], [0, 0.4, 0], 18, [0.3, 0.2, 1], 3);
    fling('pinR', s, [-0.9, 4.9], [0, 2, 0], 16, [0.3, 0.2, 1], 3);
  }

  // ---- numbers to parts
  const M = Object.fromEntries(NAMES.map((n) => [n, new T.Matrix4()])),
    FM = new T.Matrix4(),
    qy = new T.Quaternion(),
    qz = new T.Quaternion(),
    qx = new T.Quaternion(),
    qh = new T.Quaternion(),
    qb = new T.Quaternion(),
    EX = V(1, 0, 0),
    EY = V(0, 1, 0),
    EZ = V(0, 0, 1),
    B = V(),
    X0 = V(),
    hip = V(),
    ank = V(),
    A1 = V(),
    dir = V(),
    X = V(),
    Yv = V(),
    Zv = V(),
    knee = V(),
    pole = V(),
    fpos = V(),
    fq = new T.Quaternion(),
    pa = V(),
    qa = new T.Quaternion(),
    sa = V(),
    qs = new T.Quaternion(),
    FMi = new T.Matrix4();
  const UNDER = (([a, b, c, d]) => [
      [-a, b],
      [a, b],
      [a, c],
      [-a, c],
      [a * 0.8, d],
      [-a * 0.8, d],
    ])(SOLE).map(([x, z]) => V(x, 0, z)),
    Xv = V(),
    basis = (m, o, x, y) => {
      Xv.copy(x).addScaledVector(y, -x.dot(y)).normalize();
      Zv.crossVectors(Xv, y);
      return m.makeBasis(Xv, y, Zv).setPosition(o);
    };
  const hipOf = (i, out = hip) =>
    out
      .set(sides[i] * (HIP + P['sl' + i]), 0, 0)
      .applyQuaternion(qh)
      .add(B);
  function boot(i) {
    const s = sides[i],
      po = P['po' + i],
      pitch = P['fp' + i];
    fq.setFromEuler(e.set(pitch, s * P['fw' + i], s * P['fr' + i], 'YXZ'));
    let low = 9;
    for (const p of UNDER) low = min(low, v.copy(p).applyQuaternion(fq).y);
    const c = pitch > 0 ? SOLE[3] : SOLE[1];
    fpos.set(s * (FOOT + P['fx' + i]), P['fy' + i] + hypot(low, P['fk' + i]), P['fz' + i] + c * (1 - cos(pitch)));
    if (po > 0) {
      const a = P['al' + i],
        r = max(P['re' + i] + 0.25, 0.9);
      hipOf(i);
      v.set(s * (FOOT - HIP + P['fx' + i]), -r * cos(a), r * sin(a)).add(hip);
      qs.setFromAxisAngle(EX, -a);
      w.set(0, ANKLE, 0).applyQuaternion(qs);
      v.sub(w);
      fpos.lerp(v, po);
      fpos.y += 0.75 * sin(PI * po);
      fq.slerp(qs, po);
    }
    // Never under the floor, however it hangs.
    let y = 9;
    for (const p of PTS[i ? 'footL' : 'footR']) y = min(y, v.copy(p).applyQuaternion(fq).y);
    fpos.y = max(fpos.y, -y - P.gy);
  }
  // Is the knee under the floor, or its knuckle inside the block of body and face? (Its middle sits a quarter unit inwards.)
  // How far along the line hip-ankle the knee stands (a) and how far beside it (h), as cosine c of the angle at the hip. Straight or folded flat a real
  // knee whips round; the rod gives way a little before that, so c only creeps towards 1 and -1.
  const tri = { a: 0, h: 0 },
    bend = (d, l) => {
      let c = (THIGH * THIGH - l * l + d * d) / (2 * d * THIGH);
      if (c < -0.8) c = -1 + 0.2 * exp((c + 0.8) / 0.2);
      else if (c > 0.98) c = 1 - 0.02 * exp((0.98 - c) / 0.02);
      tri.a = THIGH * c;
      tri.h = THIGH * sqrt(max(0, 1 - c * c));
      return tri;
    };
  const kn = V(),
    inside = (s) => {
      if (knee.y < 0.88 - P.gy) return true;
      if (P.fly) return false;
      kn.copy(knee)
        .addScaledVector(X, -s * 0.24)
        .sub(B)
        .applyQuaternion(q.copy(qb).invert());
      return abs(kn.x) < 1.5 + 0.58 && abs(kn.y) < 1.36 + 0.66 && kn.z < 1.5 + 0.66 && kn.z > -1.22 - 0.6;
    };
  // The plane of the triangle holds the axle's far side (X points out of it, dir from hip to ankle lies in it, OUT beside the boot). It may lean only so far:
  // when the boot comes close under the hip the shin leans by itself, or the whole leg would fall over sideways.
  const E = V(),
    flat = V();
  function reach(i) {
    const s = sides[i];
    hipOf(i);
    ank.set(0, ANKLE, 0).applyQuaternion(fq).add(fpos);
    E.subVectors(ank, hip);
    const side = E.dot(X0);
    flat.copy(E).addScaledVector(X0, -side);
    const f = flat.length() || 1e-4;
    flat.divideScalar(f);
    let g = Math.atan2(side, f) - Math.atan2(s * OUT, sqrt(max(0, E.lengthSq() - OUT * OUT)));
    if (abs(g) > 0.3) g = Math.sign(g) * (0.3 + 0.15 * Math.tanh((abs(g) - 0.3) / 0.15));
    X.copy(X0).multiplyScalar(cos(g)).addScaledVector(flat, -sin(g));
    dir.copy(flat).multiplyScalar(cos(g)).addScaledVector(X0, sin(g));
    A1.copy(ank).addScaledVector(X, -s * OUT);
    return max(0.3, E.dot(dir));
  }
  const turned = { a: 0, v: 0 };
  const pre = { f: V(), q: new T.Quaternion(), k: V(), x: V() }; // the leg as it stood when its pin went
  // He trembles between his hips, which stay calm: a folded leg would make a big thrash of it.
  function apply() {
    const t = P.t,
      k = P.calm,
      wob = P.shake * k,
      on = P.fly ? 0 : 1,
      nx = N.rx.x * on,
      nh = P.fly ? 0 : N.h.x;
    qy.setFromAxisAngle(EY, P.ry);
    qz.setFromAxisAngle(EZ, P.rz + N.rz.x * on);
    qh.copy(qy).multiply(qz);
    qx.setFromEuler(
      e.set(P.rx + nx + 0.018 * wob * sin(t * 97), 0.01 * wob * sin(t * 71), P.tz + 0.014 * wob * sin(t * 83), 'YXZ'),
    );
    qb.copy(qh).multiply(qx);
    X0.set(1, 0, 0).applyQuaternion(qh);
    const pad = max(-0.3, min(0.95, P.pad + N.pad.x)),
      py = 1 - 0.5 * max(0, pad) + 0.3 * max(0, -pad) + 1.6 * P.swell,
      pw = 1 + 0.12 * pad + 0.5 * P.swell;
    FM.makeRotationY(P.gw).setPosition(P.gx, P.gy, P.gz);
    B.set(P.x, P.h + nh, P.z);
    // The floor holds up belly, face and pad.
    let low = 9;
    for (const p of PTS.body) low = min(low, v.copy(p).applyQuaternion(qb).y);
    for (const p of PTS.plate)
      low = min(
        low,
        v
          .copy(p)
          .add(w.set(0, 0, 1.22))
          .applyQuaternion(qb).y,
      );
    for (const p of PTS.pad) low = min(low, v.set(p.x * pw, 1.44 + p.y * py, p.z * pw).applyQuaternion(qb).y);
    B.y = max(B.y, -low - P.gy);
    // Legs too short for the wish? A standing boot pulls him down to it.
    for (const i of [0, 1])
      if (P.off[i] < 0 && P['po' + i] < 0.5 && P['fy' + i] < 0.001) {
        boot(i);
        const d = reach(i),
          most = THIGH + LONG + MORE - 0.03;
        if (d > most) B.addScaledVector(dir, d - most);
      }
    M.body.compose(B, qb, one).premultiply(FM);
    const rat = P.rat * k;
    m4.compose(
      v.set(0, 0, 1.22 + 0.05 * abs(sin(t * 61)) * rat + max(0, N.rat.x)),
      q.setFromEuler(e.set(0.03 * sin(t * 53) * rat, 0.03 * sin(t * 67) * rat, 0.02 * sin(t * 47) * rat)),
      one,
    );
    M.plate.multiplyMatrices(M.body, m4);
    m4.makeScale(pw, py, pw).setPosition(0, 1.44, 0);
    M.pad.multiplyMatrices(M.body, m4);
    M.halo.makeTranslation(B.x, B.y + (cos(P.rx) < 0 ? 1.75 : 2.25), B.z).premultiply(FM);
    for (const i of [0, 1]) {
      const n = i ? 'L' : 'R',
        s = sides[i];
      boot(i);
      let d = reach(i),
        l = MORE + max(SHORT, min(LONG, P['L' + i] + N['L' + i].x));
      const most = THIGH + LONG + MORE - 0.01;
      if (d > most) {
        const over = d - most;
        fpos.addScaledVector(dir, -over);
        ank.addScaledVector(dir, -over);
        A1.addScaledVector(dir, -over);
        d = most;
      }
      const { a, h } = bend(d, l);
      pole.crossVectors(X, dir).normalize();
      knee.copy(hip).addScaledVector(dir, a).addScaledVector(pole, h);
      // A knee that would dig into the floor swings outwards, all of the leg turning about the line from hip to ankle.
      // The same way out for a knuckle that would go into the body or across the face.
      if (P.off[i] < 0 && (P.kn > 0 || inside(s))) {
        const K0 = X.clone(),
          K1 = knee.clone().sub(hip),
          D0 = E.subVectors(ank, hip).normalize(),
          turn = (g) => {
            X.copy(K0).applyAxisAngle(D0, s * g);
            knee
              .copy(K1)
              .applyAxisAngle(D0, s * g)
              .add(hip);
          };
        let g = P.kn || 0.02;
        if (P.kn) turn(g);
        for (; g < 1.3 && inside(s); g += 0.02) turn(g);
        if (g >= 1.3) turn(P.kn);
      }
      pre.k.copy(knee).addScaledVector(X, s * OUT);
      pre.x.copy(X);
      if (P['aw' + i] > 0) {
        v.set(s * P['ax' + i], P['ay' + i], P['az' + i])
          .normalize()
          .applyQuaternion(qh);
        w.subVectors(knee, hip)
          .normalize()
          .lerp(v, P['aw' + i])
          .normalize();
        const y = (0.86 - hip.y) / THIGH;
        if (w.y < y) {
          const f = sqrt((1 - y * y) / max(1e-6, w.x * w.x + w.z * w.z));
          w.set(w.x * f, y, w.z * f);
        }
        knee.copy(hip).addScaledVector(w, THIGH);
      }
      Yv.subVectors(knee, hip).normalize();
      w.copy(P.off[i] < 0 ? X : X0);
      w.addScaledVector(Yv, -Yv.dot(w)).normalize();
      basis(M['thigh' + n], hip, w, Yv).premultiply(FM);
      if (P.off[i] >= 0) {
        pre.f.copy(fpos);
        pre.q.copy(fq);
      }
      if (P.off[i] < 0) {
        M['foot' + n].compose(fpos, fq, one).premultiply(FM);
        w.copy(knee).addScaledVector(X, s * OUT);
        Yv.subVectors(w, ank).normalize();
        basis(M['shin' + n], w, X, Yv).premultiply(FM);
        basis(M['rod' + n], ank, X, Yv).premultiply(FM);
        M['pin' + n].copy(M['shin' + n]);
      } else alone(i, n, s);
    }
    for (const i of [0, 1])
      M['axle' + (i ? 'L' : 'R')]
        .compose(
          v
            .set(sides[i] * (HIP + (P.fly ? 0 : P['sl' + i])), 0, 0)
            .applyQuaternion(qh)
            .add(B),
          qh,
          one,
        )
        .premultiply(FM);
    for (const f of P.fl) flung(f);
    if (P.fly)
      for (const i of [0, 1])
        M['axle' + (i ? 'L' : 'R')].copy(M.body).multiply(m4.makeTranslation(sides[i] * HIP, 0, 0));
    // Props of Helps, and the shadow that comes first.
    const help = P.help > 0.5;
    J.pip.visible = J.post.visible = J.lamp.visible = J.mend.visible = J.peg.visible = help;
    J.shinR.visible = J.pinR.visible = !help;
    if (help) {
      M.mend.copy(M.shinR);
      M.peg.copy(M.shinR).multiply(m4.makeRotationZ(-0.2));
    }
    J.spark.visible = false;
    if (help) {
      v.set(0, 1.44 + PAD * py - 0.01, 0).applyMatrix4(M.body);
      M.pip.makeRotationZ((P.pd ?? 0) + (P.pt ?? 0) * -0.6).setPosition(v.x, v.y + (P.py ?? 0), v.z);
      m4.makeTranslation(...HOME.post);
      M.post.copy(m4);
      M.lamp
        .makeRotationZ(0.05 * sin(t * 2.2) + 0.12 * (P.lit > 0 ? sin(t * 9) * 0.3 : 0))
        .setPosition(LAMP[0], LAMP[1] + 0.6, LAMP[2]);
      m4.makeTranslation(0, -0.6, 0);
      M.lamp.multiply(m4);
    }
    if (J.key) J.key.rotation.z = 0.35 * sin(t * 1.1) * k + turned.a;
    J.spot.visible = P.sk > 0.01;
    M.spot.makeScale(P.sr, 1, P.sr).setPosition(P.sx, 0.025, P.sz);
    L.spot.material.uniforms.k.value = P.sk;
    L.spot.visible = P.sk > 0.01;
    for (const x of NAMES) M[x].decompose(J[x].position, J[x].quaternion, J[x].scale);
    const c = (m, g, f = 1) => m.material.color.setRGB(2.2 * g, 0.85 * g * f, 0.12 * g * f);
    c(L.seam, P.seam * (0.85 + 0.15 * sin(t * 43)));
    c(L.lamp, 0.03 + 1.6 * (P.lit || 0), 1.3);
    c(L.wick, 0.75 + 0.25 * sin(t * 23));
    me.root.updateMatrixWorld(true);
    live.dizzy = P.dizzy;
    live.lamp = 0.8 * (P.lit || 0);
    live.jetL = P.jet1;
    live.jetR = P.jet0;
    const F = P.F,
      face = me.face;
    face.express(F.mood);
    face.look?.(max(-1, min(1, F.look)), max(-1, min(1, F.up)));
    face.brow = F.brow;
    face.glow = F.glow;
    face.flash = clamp01(S.flash ?? 0);
    face.reduce = !!S.reduce;
    const flash = me.paint?.shared?.uFlash;
    if (flash) flash.value = clamp01(S.flash ?? 0) * (S.reduce ? 0.02 : 0.1);
  }
  // A leg without him: it stands, thinks, and topples over the outer edge of its boot.
  const ALONE = [
    [FOOT - 0.75, 0],
    [FOOT, 0],
  ];
  function alone(i, n, s) {
    const o = P.off[i],
      f = P.ft[i],
      turn = s * mix(0.12, 0.75, tw(f, 0.1, 0.5)),
      wob = 0.09 * sin(o * 9) * tw(o, 0, 0.2) * (f < 0 ? 1 : exp(-f * 9)),
      T1 = 0.5,
      a = max(
        P.nudge?.[i] ?? 0,
        f <= 0 ? 0 : f < T1 ? (PI / 2) * (f / T1) ** 2.4 : PI / 2 - 0.13 * abs(sin((f - T1) * 13)) * exp(-(f - T1) * 6),
      ),
      l = mix(SHORT + 0.55, SHORT + 0.12, tw(o, 0.2, 1.4)) + MORE,
      edge = s * SOLE[0],
      tip = wob * 0.35;
    qs.setFromAxisAngle(EZ, -s * (a + (f < 0 ? 0 : 0)));
    fq.setFromAxisAngle(EY, turn).multiply(qs);
    w.set(edge, 0, 0).applyQuaternion(qs).negate();
    w.x += edge;
    w.applyAxisAngle(EY, turn);
    fpos.set(s * (ALONE[i][0] + 0.45 * tw(f, 0.25, 0.75)), 0, ALONE[i][1]).add(w);
    M['foot' + n].compose(fpos, fq, one);
    const y = lowM('foot' + n, M['foot' + n]);
    fpos.y -= y;
    M['foot' + n].setPosition(fpos);
    ank.set(0, ANKLE, 0).applyQuaternion(fq).add(fpos);
    const lean = tip * 2 + mix(i ? 0 : 0.5, 0.085, clamp01(a / (PI / 2)));
    qs.setFromAxisAngle(EZ, -s * lean);
    q.setFromAxisAngle(EX, -0.4 * (1 - tw(o, 0, 0.3)));
    qs.premultiply(q).premultiply(fq);
    Yv.set(0, 1, 0).applyQuaternion(qs);
    X.set(1, 0, 0).applyQuaternion(qs);
    knee.copy(ank).addScaledVector(Yv, l);
    if (o < 0.16) {
      const g = 1 - tw(o, 0, 0.16);
      fpos.lerp(pre.f, g);
      fq.slerp(pre.q, g);
      knee.lerp(pre.k, g);
      X.lerp(pre.x, g).normalize();
      ank.set(0, ANKLE, 0).applyQuaternion(fq).add(fpos);
      Yv.subVectors(knee, ank).normalize();
      M['foot' + n].compose(fpos, fq, one);
    }
    basis(M['shin' + n], knee, X, Yv);
    basis(M['rod' + n], ank, X, Yv);
    const sunk = min(0, lowM('shin' + n, M['shin' + n]), lowM('rod' + n, M['rod' + n]));
    if (sunk < 0) for (const x of ['foot', 'shin', 'rod']) M[x + n].elements[13] -= sunk;
    if (!P.pin[i]) M['pin' + n].copy(M['shin' + n]);
  }
  function flung({ n, t, to, lie, up, spin, turns }) {
    if (n.startsWith('pin') && !P.fly)
      M[n].copy(M['thigh' + n.at(-1)]).multiply(m4.makeTranslation(sides[n.at(-1) === 'L' ? 1 : 0] * OUT, THIGH, 0));
    M[n].decompose(pa, qa, sa);
    const [h, k] = thrown(t, max(0, pa.y + lowQ(n, qa)), up),
      g = ease(k);
    q.setFromEuler(e.set(...lie, 'YXZ'));
    qs.copy(qa).slerp(q, g);
    q.setFromAxisAngle(w.set(...spin).normalize(), TAU * turns * k);
    qs.premultiply(q);
    const y = lowQ(n, qs);
    M[n].compose(v.set(mix(pa.x, to[0], k), h - y, mix(pa.z, to[1], k)), qs, one);
  }
  const HOME = Object.fromEntries(NAMES.map((n) => [n, J[n].position.toArray()]));

  const BLEND = Object.keys(fresh()).filter(
      (n) => !['sx', 'sz', 'sr', 'sk', 'dizzy'].includes(n) && !/^a[wxyz]/.test(n),
    ),
    WRAP = new Set(['rx', 'gw', 'al0', 'al1']);
  function fade(from, left) {
    for (const n of BLEND) {
      let f = from[n];
      if (WRAP.has(n)) f -= TAU * round((f - P[n]) / TAU);
      P[n] = mix(P[n], f, left);
    }
  }
  // Hit while he lies, sits or hangs in the opening: `downed`. He gets from there into what follows joint by joint (gravitydrop/seam.js), so his own fade is off then.
  let downed = false;
  const seam = makeSeam(me, 'body>plate body>pad body>axle*>thigh*>shin*>rod*>foot* shin*>pin*');
  function pose(s) {
    S = s;
    const { time: t = 0, phase: k = 'idle' } = s,
      old = P,
      key = k + (s.mode ?? '') + (s.extra?.act ?? '');
    aim(s);
    // What was cut short fades into what comes next; a full turn more or less does not matter.
    if (key !== wasK || t < wasT || abs((s.move ?? 0) - wasM) > 0.3) {
      downed = seam.next(s, wasK, wasT);
      from =
        !downed &&
        !['ouch', 'die'].includes(k) &&
        t >= wasT &&
        t - wasT < 0.12 &&
        !old.fly &&
        !old.fl.length &&
        !P.fl.length &&
        old.help === P.help
          ? old
          : null;
      start = t;
    }
    wasK = key;
    wasT = t;
    wasM = s.move ?? 0;
    const left = from ? 1 - ease((t - start) / 0.14) : 0;
    if (left > 0) {
      const way = [0, 1].map((i) => hypot(P['fx' + i] - from['fx' + i], P['fz' + i] - from['fz' + i]));
      fade(from, left);
      if (left < 1)
        for (const i of [0, 1]) if (way[i] > 0.02) P['fy' + i] += min(0.34, 0.06 + way[i] * 0.4) * sin(PI * left);
    }
    seam.free();
    apply();
    seam.mend(S.time ?? 0);
  }

  // ---- things that happen once: [second, what]
  const emit = (n, o) => me.fx?.emit(n, o),
    dust = (x, z, n = 4, r = 0.2, speed = 1.4) => emit('puff', { on: me.root, x, y: 0.05, z, n, r, speed }),
    hiss = (n = 3, r = 0.14, speed = 2) => {
      for (const [j, s] of [
        ['shinL', 1],
        ['shinR', -1],
      ])
        emit('puff', { on: J[j], x: 0, y: -2.85, z: -0.3, dir: [s * 0.6, 0.1, -1], kind: 'steam', n, r, speed });
    },
    slam = (x, z, r, cracks = false, star = false) => emit('slam', { on: me.root, x, y: 0.02, z, r, cracks, star }),
    spark = (n, x, y, z, d, k = 10) => emit('sparks', { on: J[n], x, y, z, dir: d, n: k, speed: 5 });
  const one_ = () => lame() >= 0,
    landAt = () => (one_() ? sides[1 - lame()] * (FOOT - 0.4) : 0),
    feet = (n = 4, r = 0.2) => {
      for (const j of ['footL', 'footR']) if (!J[j].userData.off) dust(J[j].position.x, J[j].position.z + 0.3, n, r);
    },
    arc = (axis, r, d = [0, 0, 1], sweep = 4.6) =>
      emit('slash', {
        on: me.root,
        x: B.x,
        y: B.y,
        z: B.z,
        axis,
        dir: d,
        r,
        sweep,
        wide: 0.07,
        life: 0.26,
        color: 'cream',
      });
  const CUES = {
    notice: [[0.34, () => feet(2, 0.12)]],
    wind: [
      [0.2, () => dust(-FOOT, 0, 2, 0.12)],
      [0.45, () => dust(FOOT, 0, 2, 0.12)],
      [0.7, () => dust(-FOOT, 0, 2, 0.12)],
      ...NOTCH.map((a, i) => [
        a + 0.05,
        () => {
          hiss(3 + i, 0.12 + 0.03 * i);
          N.rat.v += 2;
          N.pad.v += 2;
        },
      ]),
      ...[1.86, 1.99, 2.11, 2.22, 2.32, 2.41, 2.49].map((a, i) => [
        a,
        () => {
          hiss(2 + i, 0.12 + 0.025 * i, 2 + 0.35 * i);
          if (i > 3) feet(1, 0.1);
        },
      ]),
    ],
    strike: [
      [
        0.04,
        () => {
          feet(9, 0.32);
          hiss(7, 0.26, 4);
          slam(landAt(), 0, one_() ? 0.7 : 1.3, false, false);
        },
      ],
      [
        0.14,
        () => {
          dust(0, 0, 8, 0.4, 2.4);
        },
      ],
      [
        HIT,
        () => {
          one_() ? slam(LAND[0] + landAt(), LAND[1], 1.2, false, true) : slam(LAND[0], LAND[1], 2.4, true, true);
          feet(8, 0.34);
          spark('footL', 0, 0.2, 1.5, [0.5, 0.6, 1], 9);
          spark('footR', 0, 0.2, 1.5, [-0.5, 0.6, 1], 9);
        },
      ],
    ],
    recover: [
      ...BO.map((b) => [
        b.t - 0.02,
        () => {
          feet(5, 0.24);
          hiss(4, 0.2, 3);
        },
      ]),
      ...[0, 1].map((i) => [
        BO[i].t + BO[i].d,
        () => {
          slam(BO[i].x, BO[i].z, 1.4 - 0.2 * i);
          feet(4, 0.22);
          N.rat.v += 3;
        },
      ]),
      [
        HS,
        () => {
          slam(0, 0.1, 1.2, false, true);
          dust(0, 0.4, 7, 0.26);
          N.rx.v += 2;
        },
      ],
      ...CLAP.map((a, i) => [
        a,
        () => {
          dust(sides[i] * FOOT, 1.4, 5, 0.22);
          N.rat.v += 4;
          N.pad.v += 3;
        },
      ]),
      [
        OVER + 0.1,
        () => {
          feet(4, 0.2);
          arc([0.3, 1, 0], 2.3);
        },
      ],
      [
        OVER + 0.68,
        () => {
          feet(5, 0.22);
          N.rat.v += 4;
        },
      ],
      [6.92, () => feet(2, 0.12)],
    ],
    windkick: [
      [0.55, () => dust(-FOOT, -1, 2, 0.12)],
      [GO, () => emit('puff', { on: J.shinR, x: 0, y: -2.85, z: 0, kind: 'steam', n: 5, r: 0.2, speed: 3 })],
    ],
    windlame: [[0.55, () => feet(2, 0.12)]],
    strikelame: [
      [
        SIT,
        () => {
          dust(0.9 * sides[1 - lame()], -0.6, 9, 0.28);
          N.rat.v += 4;
          N.pad.v += 4;
        },
      ],
    ],
    recoverlame: [[2.36 - D.ks, () => feet(4, 0.2)]],
    strikekick: [
      [
        0.0,
        () => {
          emit('puff', { on: J.shinR, x: 0, y: -2.85, z: 0, kind: 'steam', n: 7, r: 0.26, speed: 4 });
          emit('slash', {
            on: J.footR,
            x: 0,
            y: 0,
            z: 0,
            axis: [0, 1, 0],
            dir: [0, -1, 0.2],
            r: 1.2,
            sweep: 2.2,
            wide: 0.12,
            life: 0.2,
          });
        },
      ],
      [0.26, () => arc([-1, 0, 0], 2.05)],
      [0.42, () => arc([-1, 0, 0], 2.05, [0, 0, -1])],
    ],
    recoverkick: [
      [
        0.26,
        () => {
          dust(-FOOT, 6.6, 6, 0.24);
          slam(-FOOT, 6.6, 0.8);
        },
      ],
      ...[...TUGS, YANK].map((a, i) => [
        a + 0.12,
        () =>
          emit('puff', {
            on: J.shinR,
            x: 0,
            y: -2.85,
            z: 0,
            kind: 'steam',
            n: 3 + 2 * i,
            r: 0.16 + 0.03 * i,
            speed: 2,
          }),
      ]),
      [TUGS[1] + 0.17, () => dust(-FOOT, 6.2, 3, 0.15)],
      [
        CLACK + 0.12,
        () => {
          dust(-FOOT, 0.2, 6, 0.22);
          spark('shinR', 0, -2.7, 0.3, [-0.4, 0.4, 1], 8);
        },
      ],
    ],
    laugh: [1.15, 1.25, 1.35, 1.45, 1.55, 1.65].map((a, i) => [a, () => dust(sides[i % 2] * FOOT, 0.4, 2, 0.13)]),
    gasp: [
      [
        0.06,
        () => {
          feet(4, 0.2);
          hiss(5, 0.2, 3);
        },
      ],
      [0.8, () => hiss(4, 0.18)],
    ],
    panic: [0.15, 0.4, 0.65, 0.9, 1.15].map((a, i) => [a, () => dust(sides[i % 2] * FOOT, 0.3, 2, 0.15)]),
    ouch: [
      [
        0,
        () => {
          N.rat.v += 5;
          N.pad.v += 4;
        },
      ],
    ],
    stun: [
      [0.05, () => arc([-1, 0, 0], 2.05)],
      [0.25, () => arc([-1, 0, 0], 2.05, [0, 0, -1], 3)],
    ],
    actfidget: [
      ...[2.03, 2.11, 2.18, 2.24].map((a, i) => [
        a,
        () =>
          emit('puff', {
            on: J.shinL,
            x: 0,
            y: -2.85,
            z: 0,
            kind: 'steam',
            n: 2 + i,
            r: 0.1 + 0.04 * i,
            speed: 1.5 + i * 0.6,
          }),
      ]),
      [PUMP[0] + 0.03, () => emit('puff', { on: J.shinL, x: 0, y: -2.85, z: 0, kind: 'steam', n: 2, r: 0.12 })],
      [PUMP[1] + 0.03, () => emit('puff', { on: J.shinL, x: 0, y: -2.85, z: 0, kind: 'steam', n: 2, r: 0.12 })],
      ...[1.96, 2.1, 2.24, 2.38].map((a) => [
        a + LATE,
        () => {
          emit('puff', { on: J.footL, x: 0, y: 0, z: 0, kind: 'steam', n: 3, r: 0.24, speed: 2 });
          dust(-FOOT, 0, 2, 0.13);
        },
      ]),
      [
        2.74 + LATE,
        () => {
          dust(FOOT, 0.4, 6, 0.24);
          N.rat.v += 4;
        },
      ],
      ...[4.78, 5.13, 5.48, 5.78].map((a) => [a + LATE, () => hiss(2, 0.12)]),
      [7.95 + LATE, () => hiss(4, 0.18)],
      [8.18 + LATE, () => hiss(4, 0.18)],
      [
        8.45 + LATE,
        () => {
          feet(5, 0.22);
          N.rat.v += 4;
        },
      ],
    ],
    actdisarmed: [
      [
        0.0,
        () => {
          emit('clink', { on: J.shinL, x: 0.7, y: 0, z: 0, dir: [1, 0.3, 0.6], r: 0.6 });
          spark('shinL', 0.6, 0, 0, [1, 0.6, 0.4], 14);
          N.rat.v += 4;
        },
      ],
      [0.42, () => dust(-FOOT + 0.75, 0.2, 3, 0.16)],
      [
        BUMP,
        () => {
          emit('clink', { on: J.thighL, x: 0.25, y: THIGH, z: 0, dir: [1, 0.3, 0.3], r: 0.45 });
          N.rat.v += 2;
        },
      ],
      [
        TOP1 + 0.5,
        () => {
          dust(4.6, -1.8, 8, 0.28);
          slam(4.4, -1.6, 0.9);
          N.h.v += 5;
        },
      ],
      [
        HOPT,
        () => {
          dust(-FOOT + 0.75, 0, 5, 0.22);
          hiss(3);
        },
      ],
      [
        HOPT + HOPD,
        () => {
          slam(-FOOT + 0.75, 0.2, 1.2);
          N.rat.v += 4;
        },
      ],
      [
        PIN2,
        () => {
          spark('thighR', -0.6, THIGH, 0, [-1, 0.7, 0.3], 14);
          emit('clink', { on: J.thighR, x: -0.8, y: THIGH, z: 0, dir: [-1, 0.3, 0.6], r: 0.5 });
        },
      ],
      [
        DROP,
        () => {
          slam(SEAT, 0, 1.3, false, true);
          dust(SEAT, 0.8, 8, 0.28);
          N.rat.v += 5;
          N.pad.v += 5;
        },
      ],
      [
        TOP2 + 0.5,
        () => {
          dust(-4.3, -1.8, 8, 0.28);
          slam(-4.1, -1.6, 0.9);
        },
      ],
      [
        5.2,
        () => {
          slam(SEAT, 0, 1.0);
          dust(SEAT, 0.8, 7, 0.24);
          N.rat.v += 4;
        },
      ],
      [5.6, () => dust(SEAT + 2.8, 0.6, 3, 0.16)],
      [5.74, () => dust(SEAT + 1, 0.8, 4, 0.18)],
    ],
    acthelps: [
      [
        LIGHT,
        () => emit('sparks', { on: me.root, x: LAMP[0], y: LAMP[1], z: LAMP[2], dir: [0, 1, 0], n: 12, speed: 2.4 }),
      ],
      [
        OUTAGE,
        () =>
          emit('puff', {
            on: me.root,
            x: LAMP[0],
            y: LAMP[1] + 0.3,
            z: LAMP[2],
            kind: 'soot',
            n: 3,
            r: 0.14,
            speed: 0.8,
            dir: [0, 1, 0],
          }),
      ],
      [5.05, () => hiss(3, 0.14, 1.4)],
      [5.82, () => dust(-FOOT, 0.4, 3, 0.15)],
      [6.04, () => dust(FOOT, 0.4, 3, 0.15)],
    ],
    die: [
      [0.02, () => hiss(5, 0.2, 3)],
      ...[0.24, 0.44, 0.6, 0.72, 0.84].map((a) => [
        a,
        () => {
          arc([-1, 0, 0], 2.05);
          hiss(3, 0.18, 3);
          spark('body', 1.4, 0, 0, [1, 0.4, 0.3], 6);
        },
      ]),
      [
        JAM,
        () => {
          emit('clink', { on: J.body, x: 1.5, y: 0, z: 0.6, dir: [1, 0.4, 0.8], r: 0.6 });
          feet(3, 0.18);
          N.rat.v += 4;
        },
      ],
      ...[0.99, 1.06, 1.13].map((a, i) => [a, () => hiss(4 + 2 * i, 0.18 + 0.05 * i, 3 + i)]),
      [
        BANG,
        () => {
          emit('blast', { on: me.root, x: 0, y: 3.8, z: 0, r: 1.4, colors: ['red', 'blue', 'yellow', 'brass'] });
          emit('puff', { on: me.root, x: 0, y: 3.8, z: 0, kind: 'steam', n: 12, r: 0.5, speed: 4 });
          emit('chips', { on: me.root, x: 0, y: 3.8, z: 0.6, n: 18, speed: 5, colors: ['red', 'blue', 'yellow'] });
        },
      ],
      [
        BANG + 0.75,
        () => {
          dust(3, 1, 5, 0.2);
          dust(-3, 1, 5, 0.2);
        },
      ],
    ],
  };
  const LAST = {
    notice: D.notice,
    wind: D.wind,
    strike: D.strike,
    recover: D.rec,
    windkick: D.kw,
    strikekick: D.ks,
    recoverkick: D.kr,
    windlame: D.kw,
    strikelame: D.ks,
    recoverlame: D.kr,
    laugh: D.laugh,
    gasp: D.gasp,
    panic: D.panic,
    ouch: D.ouch,
    stun: D.stun,
    actdisarmed: D.off,
    acthelps: D.help,
    actfidget: D.fid,
    die: D.die,
  };
  function cues() {
    const key =
        S.phase +
        (S.mode === 'kick' ? (one_() ? 'lame' : 'kick') : '') +
        (S.phase === 'act' ? (S.extra?.act ?? '') : ''),
      u = clamp01(S.p ?? 0) * (LAST[key] ?? 1);
    if (key !== cueKey || u < cueAt) {
      cueAt = -1e-6;
      cueKey = key;
    }
    for (const [at, what] of CUES[key] ?? []) if (at > cueAt && at <= u && u - at < 0.2) what();
    cueAt = u;
  }

  // The mouth turned down: the outline upside down in its own height.
  const MOUTH = 68,
    mine = [],
    raw = [];
  let frown = 0;
  function mouth(dt) {
    const f = me.face?.uniforms,
      A = f?.uP?.value;
    if (!A) return;
    frown += ((P.sad ?? 0) - frown) * (1 - exp(-dt * 30));
    if (abs((P.sad ?? 0) - frown) < 0.01) frown = P.sad ?? 0;
    const n = f.uL.value[2].y,
      box = f.uB.value[2];
    let lo = 1e9,
      hi = -1e9;
    if (mine.n !== n || mine.some((y, i) => y !== A[MOUTH + i].y)) {
      raw.length = 0;
      for (let i = 0; i < n; i++) raw.push(A[MOUTH + i].y);
    }
    for (const y of raw) {
      lo = min(lo, y);
      hi = max(hi, y);
    }
    mine.length = 0;
    mine.n = n;
    raw.forEach((y, i) => mine.push((A[MOUTH + i].y = mix(y, lo + hi - y, frown))));
    if (frown) {
      box.y = lo;
      box.w = hi;
    }
  }

  // The key on his back: every hard landing gives it a push, and it runs down again.
  // ---- time passes
  const top = V(),
    was = V(),
    vel = V(),
    acc = V(),
    root = V(),
    rootWas = V();
  let seen = 0,
    hops = 0;
  function tick(dt) {
    if (dt > 0) {
      dt = min(dt, 0.1);
      const size = me.root.scale.x || 1;
      cues();
      root.copy(me.root.position).divideScalar(size);
      const go = hypot(root.x - rootWas.x, root.z - rootWas.z) / dt;
      speed = go > 0.4 && go < 14 ? mix(speed ?? go, go, 0.35) : null;
      rootWas.copy(root);
      top.setFromMatrixPosition(M.body).add(root);
      acc.set(0, 0, 0);
      if (seen && top.distanceTo(was) < 40 * dt + 0.3) {
        v.copy(top).sub(was).divideScalar(dt);
        acc
          .copy(v)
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
      was.copy(top);
      acc.applyAxisAngle(EY, -P.gw).multiplyScalar(P.calm);
      if (N.rx.was !== null) N.rx.was += TAU * round((P.rx - N.rx.was) / TAU); // a whole turn is no move
      run(N.rx, dt, P.rx, acc.z * 0.12);
      run(N.rz, dt, P.rz, acc.x * 0.05);
      run(N.h, dt, P.h, 0);
      run(N.pad, dt, P.pad, acc.y * 0.1);
      run(N.rat, dt, P.rat * 0.1, 0);
      run(N.L0, dt, P.L0);
      run(N.L1, dt, P.L1);
      turned.v += (abs(N.rat.v) * 1.2 + acc.length() * 0.06) * dt * 4;
      turned.v *= exp(-dt * 1.6);
      turned.a = (turned.a + turned.v * dt) % TAU;
      if (N.rat.x < 0) {
        N.rat.x = 0;
        N.rat.v *= -0.3;
      }
      if (S.phase === 'idle' && (S.move ?? 0) > 0.5) {
        const n = floor((S.time ?? 0) * PACE + 0.035);
        if (n !== hops) {
          hops = n;
          feet(1, 0.13);
        }
      }
      const n = floor(((S.time ?? 0) + 1.3) / 3.1);
      if (n !== winks) {
        winks = n;
        if (S.phase === 'idle') me.face?.blink?.();
      }
      seam.free();
      apply();
      seam.mend(S.time ?? 0);
    }
    me.face?.tick?.(dt);
    mouth(dt);
  }
  pose(S);
  return {
    pose,
    tick,
    punch([x, , z], power = 1) {
      N.rx.v += 4 * z * power;
      N.rz.v -= 2.5 * x * power;
      N.h.v -= 3 * power;
      N.rat.v += 4 * power;
      N.pad.v += 4 * power;
    },
  };
}
