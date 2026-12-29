// How the thunder loop moves. A wheel can not roll face first: so he tacks at you like a sailing boat, and does everything else in circles.
// aim(): state -> plain numbers (P). apply(): numbers and springs -> every part, solved from positions: the hoop stands on its pads whatever its
// lean (and drops a finger's width between two of them: that is the clack), the pinion turns as the teeth tell it, legs and spring arms reach by two bones.
// The rides come from motion.js.
// Hit while he lies flat after the main attack (`fell`): Punched keeps him down, and Disarmed begins on the floor: jolt, up over the boot, and the hoop goes off from there.
// `die` is for the WHOLE bully only (showroom, clip by clip): it begins with hoop, cap and pinion on. After Disarmed or Surrender he bursts through kit/burst.js, from the pose he is in; never play `die` there.
// The hoop:  x, z middle, w heading, a lean (+ = onto his back), lift, f its own turn, slip = pushed off backwards.   r = the hub's turn inside it,
// slide = how far the block has slid forward out of it, prop = 1: it leans against the hoop that lies on the floor.
// sag = how deep the block hangs in its springs, nod and tilt = it rolls about on the edge of its back, quiver = shivers in bouts, wheels a moment later.
// free = 1:  the hub is out of the hoop and has a place of its own (bx, by, bz, brx, bry, brz).
// Feet: planted (f.., in the space of `all`) or carried by the hub (t..), tN mixes. t.. are seen from the leg's own side: x outwards, z away from the hoop, toe outwards.
// Arms: fold 0 = wheel holds the hoop, 1 = stands out, 2 = wheel over the eye.
import * as T from 'three';
import { makeSeam } from '../gravitydrop/seam.js';
import { ease, clamp01 } from '../../../../game/src/core/math.js';
import { PI, sin, cos, max, min, abs, sides, beat, now, span } from '../../../../game/src/actors/kit/curves.js';
import { SCALE } from '../../../bullies-v2/rig.js';
import { clock } from '../../kit/stuff.js';
import { weld } from '../../kit/weld.js';
import {
  R,
  MID,
  PIN,
  NR,
  NP,
  BEAD,
  PADS,
  PAD0,
  PADH,
  HIP,
  ANKLE,
  THIGH,
  SHIN,
  SOLE,
  ARM,
  AL,
  BL,
  WHEEL,
  REST,
  BACK,
  KEYS,
  WIDE,
} from './model.js';
import {
  height,
  look,
  loop,
  flatTurn,
  RINGS,
  LOOP,
  SPIN,
  COIN,
  FROM,
  away,
  AWAYRINGS,
  FREE,
  DROP,
  HOME,
  SLIP,
  thrown,
  sink,
} from './motion.js';
const { exp, floor, hypot, sqrt, round, atan2 } = Math,
  U = 1 / SCALE,
  TAU = 2 * PI,
  NONE = Object.freeze({}),
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  mix = (a, b, k) => a + (b - a) * k,
  frac = (x) => x - floor(x),
  rnd = (i, k = 0) => frac(sin(i * 127.1 + k * 311.7 + 7.7) * 43758.5453),
  RAD = PI / 180;
const WALK = 1.25 * U,
  TACK = 0.92,
  REACH = 1.5,
  SIDE = 1.7,
  FLUSH = 0.7; // SIDE: where he ends up sitting beside his fallen hoop; FLUSH: slid so far forward that his back is level with the hoop
const D = {
  notice: 0.5,
  wind: 2.75,
  strike: LOOP + SPIN,
  rec: 8.2,
  fWind: 1.6,
  fetch: 2.3,
  fRec: 1.6,
  laugh: 2.1,
  panic: 1.7,
  gasp: 0.75,
  ouch: 0.5,
  stun: 2.6,
  off: 7.75,
  give: 5.5,
  help: 6.6,
  die: 4.3,
};
export const SOLES = ['footL', 'footR'];
export const CARD = {
  name: 'Thunderloop',
  line: 'He has never met anything as interesting as his own spin.',
  weapon:
    'Burns his steel pads on the floor until they thunder, then loops round you leaning in like a racer. He always adds a pirouette, and always runs out like a dropped coin.',
  tool: 'Punch the one brass cap under his chin: the hoop rolls off without him. Easiest while he lies flat and dizzy.',
  helps:
    'Rolls over a row of springy boards, and the little ones on them hop up one after the other. The one who flew too far rides home on his hoop.',
  size: [1.5, 2.7, 12.5],
};
const act = (a, s, o) => ['act', s, { ...o, extra: { act: a } }];
export const REEL = {
  'Loop the loop!': [
    ['notice', D.notice],
    ['wind', D.wind],
    ['strike', D.strike],
    ['recover', D.rec],
  ],
  'Fetch!': [
    ['wind', D.fWind, { mode: 'fetch' }],
    ['strike', D.fetch, { mode: 'fetch' }],
    ['recover', D.fRec, { mode: 'fetch' }],
  ],
  Walk: [['idle', TACK * 4, { move: 1 }]],
  Fidget: [act('fidget', 9, { calm: true })],
  Laugh: [['laugh', D.laugh]],
  Gasp: [['gasp', D.gasp]],
  Panic: [['panic', D.panic]],
  Punched: [['ouch', D.ouch, { hit: 1 }]],
  Dizzy: [['stun', D.stun, { hit: 1 }]],
  Disarmed: [act('disarmed', D.off, { hit: 1 })],
  Surrender: [act('surrender', D.give)],
  Helps: [act('helps', D.help), act('helps', D.help)],
  'Knocked out': [['die', D.die]],
};
const spring = (w, damp, limit) => ({ x: 0, v: 0, w, damp, limit });
function run(s, dt, push = 0) {
  if (!Number.isFinite(s.x + s.v + push)) {
    s.x = s.v = 0;
    return;
  }
  for (let left = dt; left > 1e-6; left -= 1 / 240) {
    const h = min(left, 1 / 240);
    s.v += (push - s.w * s.w * s.x - 2 * s.damp * s.w * s.v) * h;
    s.x += s.v * h;
  }
  if (abs(s.x) > s.limit) {
    s.x = max(-s.limit, min(s.limit, s.x));
    s.v *= 0.4;
  }
}
const F0 = TAU * round((-15.5 + flatTurn) / TAU) - flatTurn,
  FETCH = 0.95,
  BURST = 0.98; // how far the hoop has spun when he bolts; how far he turns to throw it; when he goes to pieces
const STAND = [1.9, 1.1],
  CARRY = [2.2, -2.1, 1.15, -0.25]; // a boot on the floor (x, z); a boot in the air (x, y, z, pitch)

export function makeActing(me) {
  weld(me);
  const J = me.joints,
    live = (me.live = { dizzy: 0 }),
    PROPS = ['all', 'star', 'mud'],
    names = Object.keys(J).filter((n) => !PROPS.includes(n) && !n.startsWith('stump')),
    ray = {};
  const fresh = () => ({
    x: 0,
    z: 0,
    w: 0,
    a: 0,
    lift: 0,
    f: 0,
    r: 0,
    slip: 0,
    slide: 0,
    prop: 0,
    bx: 0,
    by: MID,
    bz: 0,
    brx: 0,
    bry: 0,
    brz: 0,
    whirr: 0,
    cover: 0,
    sag: 0,
    nod: 0,
    tilt: 0,
    quiver: 0,
    shake: 0,
    kn: 0,
    gape: 0,
    ...Object.fromEntries(
      [0, 1].flatMap((i) =>
        [
          ['t', 0],
          ['fx', sides[i] * STAND[0]],
          ['fy', 0],
          ['fz', sides[i] * STAND[1]],
          ['fp', 0],
          ['fw', (sides[i] * PI) / 2],
          ['fr', 0],
          ['tx', CARRY[0]],
          ['ty', CARRY[1]],
          ['tz', CARRY[2]],
          ['tp', CARRY[3]],
          ['tw', 0],
          ['tr', 0],
          ['un', 0],
          ['down', 0],
          ['fold', 0],
          ['aside', 0],
        ].map(([k, v]) => [k + i, v]),
      ),
    ),
  });
  let P = fresh(),
    wasM = 0,
    from = null,
    start = -9,
    wasK = '',
    wasT = -9,
    S = { time: 0, phase: 'idle', p: 0 },
    speed = null,
    winks = 0,
    cueKey = '',
    cueAt = 0,
    fell = false,
    zapAt = 0,
    padWas = 0,
    padAt = 0;
  const N = {
    r: spring(7.5, 0.14, 0.4),
    a: spring(11, 0.16, 0.12),
    s0: spring(12, 0.14, 0.4),
    s1: spring(10.5, 0.14, 0.4),
    k0: spring(13, 0.14, 0.4),
    k1: spring(11.5, 0.14, 0.4),
    rx: spring(11, 0.2, 0.2),
    rz: spring(10, 0.2, 0.2),
  };

  // ---- words for the poses. i = 0 his right boot (behind the hoop), 1 his left (before it).
  const put = (i, x, z = 0, y = 0, pitch = 0, yaw = 0, roll = 0) => {
    P['fx' + i] = sides[i] * (STAND[0] + x);
    P['fz' + i] = sides[i] * (STAND[1] + z);
    P['fy' + i] = max(0, y);
    P['fp' + i] = pitch;
    P['fw' + i] = (sides[i] * PI) / 2 - yaw;
    P['fr' + i] = roll;
  };
  const place_ = (i, x, y, z, pitch = 0, w = 0, roll = 0) => {
    P['fx' + i] = x;
    P['fy' + i] = y;
    P['fz' + i] = z;
    P['fp' + i] = pitch;
    P['fw' + i] = w;
    P['fr' + i] = roll;
  };
  const tuck = (i, k, x = CARRY[0], y = CARRY[1], z = CARRY[2], pitch = CARRY[3], yaw = 0, roll = 0) => {
      P['t' + i] = k;
      P['tx' + i] = x;
      P['ty' + i] = y;
      P['tz' + i] = z;
      P['tp' + i] = pitch;
      P['tw' + i] = yaw;
      P['tr' + i] = roll;
    },
    both = (...v) => {
      tuck(0, ...v);
      tuck(1, ...v);
    };
  const tw = (u, a, b) => ease((u - a) / (b - a)),
    out = (u, a, b) => 1 - tw(u, a, b);
  const BEHIND = [0.7, -0.5, 2.5, -PI / 2, PI / 2],
    UNDER_ = [2.1, -0.45, 0.76, -PI / 2, 0]; // the right boot folded up behind his back, sole backwards: the hoop can pass; and beside the block, inside the hoop: he can lie flat
  const between = (a, b, k) => a.map((v, i) => mix(v, b[i] ?? 0, k)),
    AIR = [...CARRY, 0];
  // The feet stand where they stood before he turned by w round the point (x, z).
  const round_ = (w, x = 0, z = 0, one_ = -1) => {
    for (const i of one_ < 0 ? [0, 1] : [one_]) {
      const X = P['fx' + i],
        Z = P['fz' + i];
      P['fx' + i] = x + X * cos(w) + Z * sin(w);
      P['fz' + i] = z + Z * cos(w) - X * sin(w);
      P['fw' + i] += w;
    }
  };
  // A hop on both boots that lasts T: his left one leaves first and lands first, each turns with him while it is in the air. k = where the body is on its way.
  const hops = (u, a, T, h, w0 = 0, w1 = 0, out_ = 0) => {
    const s = clamp01((u - a - 0.03) / (T - 0.05));
    P.w = mix(w0, w1, ease((s - 0.1) / 0.8));
    P.lift = h * sin(PI * s);
    P.sag =
      0.15 * beat(u, a - 0.1, a - 0.02, a, a + 0.07) +
      0.15 * beat(u, a + T - 0.05, a + T + 0.02, a + T + 0.03, a + T + 0.24) -
      0.05 * beat(u, a + T + 0.1, a + T + 0.24, a + T + 0.26, a + T + 0.42);
    for (const i of [0, 1]) {
      const q = clamp01((u - a - (i ? 0 : 0.055)) / (T - 0.055)),
        y = h * sin(PI * q);
      put(i, out_, 0, y, i ? 0.5 * y * cos(PI * q) - 0.3 * y : -0.6 * y);
      round_(mix(w0, w1, ease((q - 0.1) / 0.8)), 0, 0, i);
    }
    return s;
  };
  // A boot that dangles: it trails behind the hub's turn (`lag`), drops towards the floor, and always stays outside the face.
  const hang = (i, k, r, lag, far = 2.75) => {
    const s = sides[i],
      a0 = atan2(-2.1, s * 2.2);
    let a = a0 + r - lag;
    a -= 0.42 * sin(a + PI / 2);
    const l = a - r;
    tuck(i, k, s * cos(l) * far, sin(l) * far, CARRY[2], -s * (l - a0) - 0.15);
  };
  const ride = (t, u) => {
    look(t, u, ray);
    for (const n of ['x', 'z', 'w', 'a', 'f', 'r']) P[n] = ray[n];
  };
  const spotOf = (a) => [0, -(R * sin(a) - WIDE * Math.tanh(a * 8) * cos(a))]; // middle of the hoop when it leans by `a` on the spot where he stands

  // Tacking: he rolls across, hops, rolls back, and gets nearer all the time.
  function walk(t, m) {
    if (m < 0.01) return;
    const v = speed ?? m * WALK,
      up = min(1, m * 1.4),
      q = t / TACK,
      i = floor(q),
      u = q - i,
      s = i % 2 ? 1 : -1,
      AIR_ = 0.19,
      e = u > 0.5 ? u - 1 : u,
      k = clamp01((u - AIR_) / (1 - AIR_)),
      x = -REACH * cos(PI * k),
      vx = (REACH * PI * sin(PI * k)) / ((1 - AIR_) * TACK),
      skew = min(0.52, atan2(v, max(0.01, vx))),
      turn = -s * mix(skew, 0.52, 1 - tw(vx, 0.5, 2)),
      old = ease(u / AIR_);
    P.x = s * x * up;
    P.w = mix(s * 0.52, turn, old) * up;
    P.f = (-s * x * 1.1 * up) / R;
    P.lift = 0.4 * up * sin(PI * clamp01(u / AIR_));
    // The change: he brakes and sinks into his springs, throws the hoop round, it lands, and the block comes down in it a moment later.
    P.sag =
      up *
      (0.17 * beat(e, -0.13, -0.02, 0.01, 0.09) -
        0.07 * beat(e, 0.05, 0.12, 0.14, 0.21) +
        0.2 * beat(e, AIR_, AIR_ + 0.07, AIR_ + 0.09, AIR_ + 0.24) -
        0.05 * beat(e, AIR_ + 0.17, AIR_ + 0.27, AIR_ + 0.28, AIR_ + 0.4));
    P.a = -0.1 * up - 0.1 * up * sin(PI * k);
    P.r = -0.26 * up * s * cos(PI * k) * (1 - 0.7 * beat(u, 0, 0.07, 0.09, 0.26));
    both(up);
    // The boot on the outer side kicks out for each turn, the other one pulls in.
    const kick = beat(u, 0, 0.06, 0.1, 0.3) + beat(u, 0.82, 0.92, 0.94, 1),
      o = s > 0 ? 0 : 1,
      j = u > 0.5 ? 1 - o : o;
    tuck(j, up, 2.2 + 0.4 * kick, -2.1 + 0.15 * kick, 1.15, -0.25 - 0.35 * kick);
    tuck(1 - j, up, 2.2 - 0.15 * kick, -2.1 - 0.2 * kick, 1.15, -0.25 + 0.4 * kick);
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
    P.t = t;
    const c = (P.calm = reduce ? 0.35 : 1),
      F = (P.F = { mood: 'idle', k: 1, look: 0, up: 0, brow: 0, glow: 0 });
    P.free = 0;
    P.press = P.dizzy = P.grind = P.dust = P.back = 0;
    P.burst = P.pop = P.capoff = P.help = P.mud = -1;
    p = clamp01(p);
    const fetch = mode === 'fetch';
    // At rest he is a cyclist at a crossing: weight on the front boot, the hoop rocks to and fro under him, the face stays dead level.
    const b = sin(1.5 * t);
    P.x = (0.16 + 0.21 * b) * c;
    P.f = -P.x / R;
    P.a = 0.02 * sin(1.1 * t) * c;
    F.look = 0.25 * sin(1.5 * t - 0.6) * (k === 'idle' ? 1 : 0);
    if (k === 'idle') {
      walk(t, m);
      if (extra.calm && m < 0.01) {
        const q = (t % 16) - 7;
        if (t - start >= q - (q < 4.6 ? 0.25 : 4.7)) fidget(q, F, c);
      } // calm for seven seconds, then the two gags, never one that has already begun
      if (flash > 0.42) F.mood = 'stun';
      P.r += 0.2 * clamp01(flash);
    } else if (k === 'notice') {
      const u = p * D.notice,
        j = beat(u, 0, 0.1, 0.16, 0.34);
      hops(u, 0.05, 0.3, 0.45);
      F.mood = u < 0.22 ? 'shock' : 'angry';
      P.r = 0.15 * j;
      P.slide = 0.3 * j;
    } else if (k === 'wind') fetch ? aimFetch(p * D.fWind, F) : wind(p * D.wind, F);
    else if (k === 'strike') fetch ? fetching(p * D.fetch, F) : strike(p * D.strike, F);
    else if (k === 'recover') fetch ? back(p * D.fRec, F) : coin(p * D.rec, F);
    else if (k === 'laugh') laugh(p * D.laugh, F);
    else if (k === 'panic') panic(p * D.panic, F);
    else if (k === 'gasp') gasp(p * D.gasp, F);
    else if (k === 'ouch') ouch(p * D.ouch, F, extra.from ?? 0);
    else if (k === 'stun') dizzy(p * D.stun, F);
    else if (k === 'act' && extra.act === 'fidget') fidget(p * 9, F, c);
    else if (k === 'act' && extra.act === 'disarmed') disarmed(p * D.off, F);
    else if (k === 'act' && extra.act === 'surrender') surrender(p * D.give, F);
    else if (k === 'act' && extra.act === 'helps') helps(p * D.help, F);
    else if (k === 'die') die(p * D.die, F);
    else if (k === 'sleep') {
      const w = 0.5 + 0.5 * sin(t * 1.4);
      F.mood = 'sleepy';
      P.r = 0.25;
      P.a = 0.03 * w;
    }
  }

  // ---- "Loop the loop!"
  const GO = 0.62,
    STOP = 2.2;
  function wind(u, F) {
    // One boot up, the other boot up, a balance; then he burns his pads on the floor where he stands, creeping backwards, and stops dead: that is your warning.
    const u0 = tw(u, 0.12, 0.36),
      u1 = tw(u, 0.36, 0.6),
      q = clamp01((u - GO) / (STOP - GO)),
      stop = tw(u, STOP, STOP + 0.07),
      bal = beat(u, 0.3, 0.55, 0.6, 1.0);
    both(0, 2.2 + 0.25 * bal, -2.1 + 0.45 * bal - 0.1 * q, 1.15, mix(-0.25 - 0.3 * bal, 0.25, q) - 0.5 * stop);
    P.t1 = u0;
    P.t0 = u1;
    put(1, 0, 0, 0.4 * u0);
    put(0, 0, 0, 0.4 * u1);
    P.x = -0.24 * beat(u, 0.05, 0.25, 0.32, 0.55) + 0.12 * bal * sin(u * 17) + FROM * q ** 1.4;
    P.a = 0.07 * bal * sin(u * 23) - 0.26 * q ** 1.5 + 0.08 * stop;
    P.f = F0 * q ** 3 - (P.x * (1 - q)) / R;
    P.r = 0.14 * bal * sin(u * 15) + 0.3 * q + 0.16 * stop;
    P.shake = 2 * q * q * (1 - stop) + 0.25 * stop;
    P.slide = 0.12 * q;
    P.grind = q > 0.12 && q < 1 ? q * 1.3 : 0;
    F.mood = u < 0.12 ? 'idle' : u < GO ? 'grit' : u < 1.5 ? 'angry' : u < STOP ? 'rage' : 'manic';
    F.brow = bal > 0.3 ? 0.8 : -0.6 * q;
    F.glow = 0.7 * q;
    F.look = bal > 0.3 ? sin(u * 12) : 0.5 * q;
  }
  function strike(u, F) {
    ride(loop, u);
    P.f += F0;
    const k = u / LOOP,
      s = u - LOOP;
    P.r += 0.46 * out(u, 0, 0.12) - 0.36 * beat(u, 0.06, 0.2, 0.3, 0.8) + 0.25 * beat(k, 0.75, 0.95, 1, 1.15);
    both(1, 2.2, -2.0, 1.15, -0.45);
    P.shake = 0.35;
    P.slide = 0.12 * out(u, 0, 0.3);
    if (s < 0) {
      F.mood = u < 0.3 ? 'rage' : 'manic';
      F.glow = 0.7;
      P.grind = u < 0.3 ? 1.3 : 0.5;
    } else {
      // The pirouette: boots in, then one long leg out. Look at me. By the end the block has slid flush and the right boot has folded in: he knows how this goes on.
      const j = s / SPIN,
        pose_ = tw(j, 0.3, 0.55) * out(j, 0.85, 1);
      P.lift = 0.5 * beat(j, 0.02, 0.2, 0.28, 0.45);
      tuck(1, 1, 2.2 + 0.55 * pose_, -2.0 + 1.0 * pose_, 1.15 + 0.15 * pose_, -0.45 - 0.45 * pose_);
      tuck(0, 1, ...between([2.2, -2.0, 1.15, -0.45, 0], UNDER_, tw(j, 0.6, 0.9)));
      P.un0 = tw(j, 0.6, 0.9);
      P.slide = FLUSH * tw(j, 0.55, 0.95);
      F.mood = j < 0.25 ? 'manic' : j < 0.86 ? 'smug' : 'shock';
      F.look = 0.7 * pose_;
      F.up = 0.3 * pose_;
    }
  }
  // Aftermath: the coin. It rings down, the block bumps up and comes to rest leaning on the hoop's rim, face and cap open to you. Up he gets, at the second try, and nobody has seen anything.
  const FLAT = COIN,
    TRY = 4.3,
    UPS = 5.85,
    FEET = 6.62,
    LEG = [2.85, 1.42, -2.05, -0.55, 0.95, -0.25];
  function coin(u, F, short = false) {
    if (u < FLAT) {
      ride(loop, LOOP + SPIN + u);
      P.f += F0;
      const k = u / FLAT,
        flail = tw(k, 0, 0.12);
      tuck(
        1,
        1,
        2.45 + 0.15 * sin(u * 9),
        -1.55 + 0.35 * sin(u * 13) * flail * (1 - 0.6 * k),
        1.2,
        -0.45 + 0.4 * sin(u * 13 + 1) * flail,
      );
      tuck(0, 1, ...UNDER_);
      P.un0 = 1;
      P.slide = FLUSH;
      P.prop = 0.3 * tw(k, 0.55, 0.95) + 0.05 * k ** 4 * sin(u * 60);
      F.mood = k < 0.4 ? 'shock' : k < 0.8 ? 'dazed' : 'stun';
      F.brow = 1;
      F.look = sin(P.w * 0.5) * 0.9;
      F.up = cos(P.w * 0.5) * 0.9;
      P.shake = 0.6 * k ** 4;
      P.dizzy = tw(k, 0.7, 0.9);
      return;
    }
    // Up: he draws his legs in and presses his back on the rim, then sits up and throws both legs over it; that lifts the far edge. The first time no boot reaches the floor.
    const s = u - FLAT,
      load = beat(u, TRY, TRY + 0.3, TRY + 0.36, TRY + 0.46) + beat(u, UPS - 0.42, UPS - 0.08, UPS, UPS + 0.1),
      throw1 = beat(u, TRY + 0.37, TRY + 0.52, TRY + 0.7, TRY + 1.2),
      throw2 = tw(u, UPS + 0.01, UPS + 0.17),
      n = u - FEET,
      H0 = UPS + 0.1,
      HIT = UPS + 0.34,
      DOWN = u - HIT,
      still = tw(s, 0.3, 0.6) * out(u, TRY - 0.4, TRY - 0.22);
    P.a =
      PI / 2 -
      (0.98 + 0.05 * sin(u * 24)) * tw(u, TRY + 0.46, TRY + 0.76) * (1 - clamp01((u - TRY - 1.08) / 0.24) ** 2);
    if (u > H0)
      P.a =
        DOWN < 0
          ? PI / 2 - 0.62 * ((u - H0) / (HIT - H0)) ** 1.5
          : mix(PI / 2 - 0.62, 0, 1 - (1 - clamp01((DOWN - 0.03) / 0.52)) ** 2.4) -
            0.07 * exp(-max(0, DOWN - 0.5) * 5) * sin(max(0, DOWN - 0.4) * 13);
    const [x, z] = spotOf(P.a);
    P.x = x;
    P.z = z;
    P.f = F0 + flatTurn;
    const flop = tw(s, 0.04, 0.32),
      lies = flop * out(u, TRY, TRY + 0.25),
      sits = throw1 * out(u, TRY + 0.75, TRY + 1.1) + throw2 * out(u, HIT + 0.1, HIT + 0.42);
    P.prop =
      mix(0.3 * (1 - flop), 1, lies) +
      0.07 * lies * exp(-max(0, s - 0.3) * 5) * cos((s - 0.3) * 22) +
      (short ? 0 : 0.25 * beat(u, TRY + 1.32, TRY + 1.42, TRY + 1.42, TRY + 1.62));
    P.bump = 0.55 * beat(s, 0.02, 0.15, 0.17, 0.32);
    P.slide = FLUSH * (1 - tw(u, HIT + 0.25, HIT + 0.55));
    // Dizzy, his block rolls round on the rim, the left boot a moment behind it, and now and then a spring arm twitches. Then he goes quiet: now.
    const g = (TAU * s) / 1.2,
      round2 = (v) => [0.075 * cos(v) * still, 0.085 * sin(v) * still];
    [P.nod, P.tilt] = round2(g);
    P.nod += 0.5 * sits - 0.1 * load;
    P.fold1 = 0.34 * still * (beat(u, 3.2, 3.24, 3.25, 3.42) + 0.7 * beat(u, 3.47, 3.5, 3.51, 3.68));
    P.fold0 = 0.34 * still * beat(u, 3.75, 3.79, 3.8, 3.98);
    // His left leg flops out over the rim, the right one lies in the hoop with its knee up.
    const [, lag] = round2(g - 0.55),
      [lag0] = round2(g - 0.55);
    place_(
      1,
      LEG[0] + 1.2 * lag,
      LEG[1] + 1.6 * lag0 - 0.8 * lag,
      LEG[2],
      LEG[3] + 1.7 * lag0,
      LEG[4] + 1.2 * lag,
      LEG[5] - lag,
    );
    place_(0, -1.3, 0.5 * (1 - lies) ** 0.6, -2.35, 0, -0.1 + 0.1 * sin(u * 2));
    // The left boot strikes the floor first, half way up, and pushes him the rest; the right one goes through behind him and lands last.
    const foot1 = tw(u, HIT - 0.12, HIT),
      foot0 = tw(u, FEET - 0.18, FEET);
    if (u > HIT - 0.13) {
      const q = tw(u, FEET - 0.06, FEET + 0.12);
      put(1, -0.12 * (1 - q), 0.12 * (1 - q), 0.12 * sin(PI * q), 0);
    }
    if (foot0 > 0) put(0, 0, 0, 0.3 * (1 - foot0));
    {
      const k1 = throw1 + throw2,
        paddle = throw1 * sin(u * 24);
      tuck(
        1,
        1 - max(lies, foot1),
        2.45 - 0.45 * load - 0.25 * k1,
        -1.6 + 1.0 * load - 0.6 * k1 + 0.2 * paddle,
        1.2 + 0.5 * load - 0.2 * k1,
        -0.45 - 0.8 * load + 0.55 * k1 + 0.3 * paddle,
      );
      const R0 = between(
        between(UNDER_, [2.05, 0.05, 0.2, -PI / 2, 0], load),
        [2.0, -1.5, 0.3, -1.1, 0],
        max(throw1, throw2 * out(u, HIT, HIT + 0.2)),
      );
      tuck(0, 1 - max(lies, foot0), ...between(R0, AIR, tw(u, HIT + 0.1, HIT + 0.36)));
      P.un0 = out(u, HIT + 0.1, HIT + 0.36);
    }
    P.r = 0.12 * sin(n * 9) * exp(-max(0, n) * 3) * tw(n, 0, 0.1);
    P.dizzy = out(u, TRY - 0.35, TRY - 0.1);
    P.shake = 0.6 * exp(-s * 9) + 0.5 * load;
    P.sag = 0.14 * beat(u, HIT + 0.45, HIT + 0.58, HIT + 0.6, HIT + 0.85);
    const proud = tw(u, FEET + 0.5, FEET + 0.75);
    if (proud) {
      const q = sin((u - FEET - 0.5) * 5) * proud * out(u, D.rec - 0.4, D.rec - 0.05);
      P.x += 0.3 * q;
      P.f -= (0.3 * q) / R;
      P.r += 0.06 * q;
    }
    F.mood =
      u < TRY - 0.35
        ? 'dazed'
        : u < TRY
          ? 'stun'
          : u < TRY + 0.42
            ? 'grit'
            : u < TRY + 0.8
              ? 'manic'
              : u < UPS - 0.36
                ? 'shock'
                : u < HIT + 0.45
                  ? 'grit'
                  : u < FEET + 0.5
                    ? 'dazed'
                    : u < FEET + 1.2
                      ? 'smug'
                      : 'wink';
    F.look = u < TRY - 0.3 ? 0.8 * sin(u * 5) : u > FEET - 0.05 && u < FEET + 0.45 ? (u < FEET + 0.2 ? -1 : 1) : 0;
    F.up = u < TRY - 0.3 ? 0.8 * cos(u * 5) : 0;
    F.brow = u < UPS ? 0.8 : 0;
  }

  // Hit on the floor: the blow drives the block into the rim, it bounces, his left boot flies up. t = seconds since the blow.
  function jolted(t, F) {
    const j = exp(-t * 7),
      b = j * sin(min(t, 0.6) * 30);
    coin(TRY, F, true);
    P.nod -= 0.2 * b;
    P.bump = 0.3 * j * abs(sin(t * 15));
    P.tilt = 0.07 * j * sin(t * 24);
    P.fy1 += 0.5 * j * abs(sin(t * 15));
    P.fp1 -= 0.4 * j * sin(t * 15);
    P.fold0 = 0.5 * j * abs(sin(t * 15));
    P.fold1 = 0.7 * P.fold0;
    P.shake = 1.3 * j;
    P.dizzy = 1;
    F.mood = 'stun';
    F.look = F.up = 0;
  }
  // Disarmed on the floor: jolt, legs in, over the boot, and up; the hoop comes up after him and keeps going, off his back.
  const KICK = 0.14,
    HEAVE = 0.36,
    RATE = 1.35,
    AWAY = 0.95,
    GONE = 1.34,
    floorTime = (t) =>
      t < AWAY
        ? (0.24 * t) / AWAY
        : t < GONE
          ? mix(0.24, 0.66, (t - AWAY) / (GONE - AWAY))
          : mix(0.66, D.off, (t - GONE) / (D.off - GONE));
  function fromFloor(t, W, F) {
    if (t < KICK) jolted(t, F);
    else {
      const c = t < HEAVE ? TRY + 0.36 * ((t - KICK) / (HEAVE - KICK)) : UPS + (t - HEAVE) * RATE,
        j = exp(-t * 7);
      coin(c, F, true);
      P.nod -= 0.2 * j * sin(min(t, 0.6) * 30) * out(t, 0.3, 0.45);
      P.shake += 1.3 * j;
      const H = UPS + 0.34,
        pull = tw(c, H, H + 0.45),
        slip = tw(W, 0.24, 0.54);
      P.slide = FLUSH * out(c, H + 0.08, H + 0.42);
      if (c > H) {
        tuck(0, 1, ...between(between(UNDER_, [2.0, -1.5, 0.3, -1.1, 0], out(c, H, H + 0.2)), BEHIND, pull));
        P.un0 = 1 - pull;
        {
          const o = 4 * pull * (1 - pull);
          P.tx0 += 0.3 * o;
          P.ty0 += -0.9 * o;
          P.tz0 += 0 * o;
        }
        /* round the hip, not through it */ put(0, 0);
      }
      if (W > 0.24) {
        P.free = 1;
        P.bx = P.x;
        P.bz = P.z + P.slide;
        P.by = height(P.a) - P.sag - 0.3 * tw(W, 0.24, 0.5);
        P.brx = -P.a;
        P.slip = -SLIP * slip;
        P.f -= 0.06 * slip;
        const back0 = out(W, 0.48, 0.72);
        tuck(0, back0, ...BEHIND);
      }
      P.dizzy = out(t, 0.1, 0.35);
      F.mood = t < 0.22 ? 'stun' : t < 0.92 ? 'grit' : 'angry';
      F.brow = -0.5;
      F.look = F.up = 0;
    }
  }

  // ---- "Fetch!" He turns his side to you, spins the hoop backwards, hops out of it. It goes a long way. He is so proud. It does not come back. It does not come back?
  const FAR = 6.6,
    CATCH = 2.3,
    HOPS = 0.1,
    away_ = (t) =>
      t < 0.72
        ? FAR * (1 - (1 - max(0, t - HOPS) / (0.72 - HOPS)) ** 2)
        : t < 1.6
          ? FAR + 0.1 * sin((t - 0.72) * 9) * out(t, 1.4, 1.6)
          : FAR * (1 - ((t - 1.6) / (CATCH - 1.6)) ** 1.8),
    backspin = (t) =>
      F1 - 17 * min(t, 1.6) + 2 * min(t, 1.6) ** 2 + (t > 1.6 ? HOMESPIN * (t - 1.6) + (away_(t) - FAR) / R : 0),
    F1 = -13,
    HOMESPIN = (-7 * TAU - F1 + 17 * 1.6 - 2 * 1.6 ** 2 + FAR / R) / (CATCH - 1.6),
    OUT = 2.15; // OUT: how far before the hoop he stands; HOPS: it burns on the spot until he is out of it
  function side(s, z = 0) {
    P.x = s * cos(P.w) + z * sin(P.w);
    P.z = -s * sin(P.w) + z * cos(P.w);
  }
  function aimFetch(u, F) {
    hops(u, 0.15, 0.32, 0.55, 0, FETCH, 0.05);
    const q = clamp01((u - 0.55) / 0.72),
      hold = tw(u, 1.27, 1.34),
      squat = tw(u, 1.37, 1.5) * out(u, 1.55, 1.6);
    side(0.3 * q);
    P.sag += 0.17 * squat;
    P.slide = -0.36 * squat + 0.2 * tw(u, 1.55, 1.6);
    P.f = F1 * q ** 2.6;
    P.grind = q > 0.15 && q < 1 ? q : 0;
    P.back = 1;
    P.r = -0.12 * beat(u, 0, 0.1, 0.14, 0.3) - 0.3 * q + 0.1 * hold;
    P.a = 0.12 * hold - 0.08 * q + 0.16 * squat;
    P.nod = 0.16 * squat;
    P.shake = q * (1 - hold);
    {
      const [, dz] = spotOf(P.a);
      P.x += dz * sin(P.w) * squat;
      P.z += dz * cos(P.w) * squat;
    }
    tuck(0, tw(u, 1.18, 1.38), ...BEHIND);
    F.mood = u < 0.5 ? 'angry' : squat ? 'grit' : hold ? 'manic' : 'grit';
    F.look = -0.9 * tw(u, 0.4, 0.6);
    F.glow = 0.4 * q;
  }
  function fetching(u, F) {
    P.free = 1;
    P.w = FETCH;
    const s = away_(u),
      far = span(u, 0.72, 1.6, 0.1);
    side(0.3 * out(u, 0, 0.2) - s);
    P.f = backspin(u);
    P.a =
      0.12 * out(u, 0, 0.2) +
      0.2 * beat(u, -0.01, 0.05, 0.07, 0.24) -
      0.3 * beat(u, 0.12, 0.35, 0.5, 0.8) +
      0.2 * far * sin(u * 13) -
      0.3 * tw(u, 1.62, 1.74) * out(u, 1.76, 1.96);
    P.grind = u < 1.65 ? 1 - 0.3 * u : 0;
    P.back = 1;
    {
      const [, dz] = spotOf(P.a);
      const kick = dz - 0.55 * beat(u, -0.01, 0.07, 0.1, 0.5);
      P.x += kick * sin(FETCH);
      P.z += kick * cos(FETCH);
    }
    // Out of the hoop and, much later, back into it: he jumps to meet it and it takes him along.
    const o = clamp01(u / 0.26),
      j = clamp01((u - 1.92) / 0.27),
      join = tw(u, 2.17, 2.29),
      z = (OUT * (1 - (1 - clamp01(u / 0.22)) ** 2) + 0.4 * sin(PI * clamp01((u - 1.92) / 0.33))) * (1 - join),
      sx = u < 2.18 ? -1.9 * ease(j) + 0.3 * out(u, 0, 0.2) : -min(away_(2.18), s),
      h = 0.55 * sin(PI * o) + 0.75 * sin(PI * j),
      worry = tw(u, 0.98, 1.1),
      call = span(u, 1.2, 1.62, 0.08),
      glad = tw(u, 1.66, 1.76),
      land = beat(u, 0.24, 0.32, 0.36, 0.55),
      sq = beat(u, 1.76, 1.86, 1.9, 1.97),
      swagger = tw(u, 0.42, 0.55) * out(u, 0.94, 1.02);
    P.bx = z * sin(FETCH) + sx * cos(FETCH);
    P.bz = z * cos(FETCH) - sx * sin(FETCH);
    P.by = MID + h - 0.4 * land - 0.45 * sq - 0.55 * worry * (1 - glad) + 0.16 * call * abs(sin(u * 20));
    P.bry = FETCH - 0.4 * tw(u, 0.3, 0.45) * out(u, 1.9, 2.1);
    P.brx = 0.16 * land - 0.12 * o * (1 - tw(u, 0.26, 0.4)) - 0.1 * swagger + 0.2 * worry * (1 - glad);
    P.brz = -0.2 * swagger + 0.2 * worry * (1 - tw(u, 1.86, 1.95)) - 0.08 * call * sin(u * 20) - 0.35 * join;
    for (const i of [0, 1]) put(i, 0.05, 0, j > 0 ? h : 0.55 * sqrt(max(0, sin(PI * o))), -0.4 * h);
    const tap = call * abs(sin(u * 20));
    P.fp1 = -0.5 * tap - 0.4 * h;
    {
      const s0 = 0.3 * out(u, 0, 0.2);
      round_(FETCH, P.bx - s0 * cos(FETCH), P.bz + s0 * sin(FETCH));
    }
    tuck(0, out(u, 0.08, 0.24), ...BEHIND);
    if (j > 0) tuck(1, tw(j, 0, 0.4), 2.3, -1.9, 1.2, -0.6);
    if (j > 0) tuck(0, max(tw(j, 0.1, 0.6), join), ...between([2.1, -1.9, 0.8, -0.3, 0], BEHIND, tw(u, 2.1, 2.2))); // his boot goes in through the hoop first, the block after it
    P.fold0 = P.fold1 =
      (0.55 + 0.3 * worry * (1 - glad) + 0.25 * call * sin(u * 40)) *
      tw(u, 0.18, 0.3) *
      out(u, 2.02, 2.14) *
      (1 + 0.35 * exp(-max(0, u - 0.26) * 5) * cos((u - 0.26) * 26));
    P.whirr = -14 * (1 - exp(-u * 2));
    F.mood = u < 0.26 ? 'bellow' : u < 0.98 ? 'smug' : u < 1.68 ? 'shock' : 'haha';
    F.look = -1;
    F.up = 0.2 * swagger;
    F.brow = worry * (1 - glad);
  }
  function back(u, F) {
    // It comes home with a bump that sends both of them flying; he rides it out backwards, boots in the air, and has meant it that way.
    const t = u,
      q = t * 4.2,
      way = 2.5 * sin(min(PI, q)) * exp(-t * 0.9),
      hop = hops(u, 0.95, 0.32, 0.5, FETCH, 0, 0.05);
    side(way * (1 - ease(hop)));
    P.lift += 0.5 * beat(t, 0, 0.1, 0.12, 0.28);
    P.f = backspin(CATCH) - way / R;
    P.r = -0.35 * exp(-t * 6) + 0.95 * beat(t, 0.02, 0.22, 0.28, 0.75) - 0.18 * beat(t, 0.6, 0.8, 0.85, 1.05);
    P.a = 0.25 * beat(t, 0, 0.15, 0.25, 0.6);
    const c = out(u, 0.77, 0.9),
      fly = beat(t, 0, 0.15, 0.35, 0.7);
    if (c > 0)
      for (const i of [0, 1]) {
        const off = way;
        P['fx' + i] += off * cos(P.w) * (1 - ease(hop));
        P['fz' + i] -= off * sin(P.w) * (1 - ease(hop));
      }
    both(c, 2.2 + 0.4 * fly, -2.1 + 0.6 * fly, 1.2, -0.25 - 0.5 * fly);
    {
      const b0 = out(t, 0, 0.14);
      if (b0 > 0) tuck(0, c, ...between([2.6, -1.5, 1.2, -0.75, 0], BEHIND, b0));
    }
    F.mood = u < 0.5 ? 'shock' : u < 0.8 ? 'dazed' : u < 1.15 ? 'chuckle' : u < 1.4 ? 'smug' : 'wink';
    F.look = -0.5 * out(u, 0.6, 0.8);
    F.brow = out(u, 0.4, 0.6);
  }

  // ---- the small acts
  // He turns his hoop on by one pad at a time and admires each. One is dirty! He rubs it clean with his sole. Then he gives the hoop a kick to see it whirl, and his head goes round with it until he tips over.
  const PADAT = -22 * RAD,
    MUD = 2; // where he looks at a pad, and which one is dirty
  function fidget(t, F, c) {
    const h = t < 0 ? -1 : now(t, 9, 4.2, 0.25),
      j = t < 0 ? -1 : now(t, 9, 4.2, 4.7);
    if (h < 0 && j < 0) return;
    const u = (h >= 0 ? h : j) * 4.2,
      wide = tw(u, 0, 0.2) * out(u, 3.95, 4.2);
    P.x *= 1 - wide;
    P.f *= 1 - wide;
    P.a *= 1 - wide;
    F.look *= 1 - wide;
    if (h >= 0) {
      const T1 = [0.35, 0.8, 1.25],
        click = (a) => tw(u, a, a + 0.13),
        foot = tw(u, 1.95, 2.2) * out(u, 3.05, 3.3),
        rub = span(u, 2.25, 3.0, 0.1),
        glad = tw(u, 3.1, 3.2),
        whirl = tw(u, 3.3, 3.85),
        nod = T1.reduce((s, a) => s + beat(u, a + 0.05, a + 0.17, a + 0.24, a + 0.42), 0),
        stare = beat(u, 1.38, 1.5, 1.8, 2.05);
      const up = tw(u, 0.12, 0.3) * out(u, 1.9, 2.1) + tw(u, 3.22, 3.34) * out(u, 3.85, 4.0);
      P.lift = 0.16 * up + 0.05 * nod;
      P.f +=
        (-4 * tw(u, 0.12, 0.3) - 36 * (click(T1[0]) + click(T1[1]) + click(T1[2])) - 248 * whirl) * RAD -
        0.03 * rub * sin(u * 30);
      const lean_ = max(nod, stare, 0.75 * foot);
      P.r = -0.2 * lean_ + 0.12 * beat(u, 3.1, 3.3, 3.6, 3.95);
      P.slide = 0.34 * lean_;
      P.a = -0.05 * lean_;
      P.x += 0.12 * nod - 0.3 * foot + 0.15 * stare;
      P.shake = 0.6 * beat(u, 1.4, 1.44, 1.48, 1.62);
      for (const i of [0, 1]) put(i, 0);
      if (foot > 0)
        tuck(
          1,
          foot,
          2.6 + 0.1 * rub * sin(u * 15),
          -1.3 + 0.32 * rub * sin(u * 30),
          0.72 - P.slide + 0.5 * sin(PI * foot),
          -PI / 2 + 0.25 * (1 - foot),
          -PI / 2,
        );
      P.mud = u < 3.0 ? tw(u, 0, 0.2) - 0.95 * tw(u, 2.3, 2.95) : -1;
      F.mood =
        u < 0.3 ? 'idle' : u < 1.42 ? 'smug' : u < 1.85 ? 'shock' : u < 3.08 ? 'grit' : u < 3.75 ? 'haha' : 'smug';
      const on = tw(u, 0.15, 0.3) * out(u, 3.75, 4.0);
      F.look = on;
      F.up = -0.55 * on;
      F.brow = u > 1.42 && u < 2 ? 1 : 0;
    } else {
      const K = 0.5,
        wd = beat(u, 0.08, 0.36, 0.4, K),
        hit = beat(u, K - 0.06, K, K + 0.05, K + 0.3),
        q = clamp01((u - K) / 2.3),
        turn = -5 * TAU * (1 - (1 - q) ** 1.7),
        at_ = PI / 2 + turn * 0.62,
        drunk = tw(u, 1.0, 2.5),
        tip = tw(u, 2.5, 2.82) * out(u, 3.3, 3.62),
        hold = span(u, 2.85, 3.3, 0.06);
      P.lift = 0.16 * tw(u, 0.05, 0.25) * out(u, 2.5, 2.65);
      P.f += turn - (1.55 * tip) / R;
      P.x += 1.55 * tip + 0.2 * drunk * cos(at_) * out(u, 2.4, 2.55) - 0.2 * wd;
      const r1 = 0.6 * drunk * sin(at_ + 0.6) * out(u, 2.45, 2.6);
      P.r = r1 - 1.02 * tip + 0.04 * hold * sin(u * 40) + 0.14 * beat(u, 3.5, 3.65, 3.68, 3.9) + 0.16 * wd;
      P.a = 0.12 * drunk * cos(at_) * out(u, 2.4, 2.6);
      P.slide = 0.3 * drunk * out(u, 2.5, 2.9);
      put(0, 0);
      {
        const k = clamp01((u - 2.6) / 0.22),
          b = clamp01((u - 3.62) / 0.2);
        put(
          1,
          0.55 * (ease(k) - ease(b)),
          0.1 * (ease(k) - ease(b)),
          0.5 * sin(PI * k) + 0.25 * sin(PI * b),
          -0.5 * sin(PI * k),
        );
      }
      tuck(0, tw(u, 2.5, 2.68) * out(u, 3.35, 3.6), 2.5, -1.7, 1.2, -0.7);
      if (u < 1)
        tuck(1, max(wd, hit), 2.35 + 0.1 * wd, mix(-1.9, -0.75, wd) - 0.25 * hit, 1.2, -0.3 - 0.75 * wd + 0.75 * hit);
      const go = tw(u, 0.45, 0.6) * out(u, 2.5, 2.7);
      F.look = cos(at_) * go;
      F.up = sin(at_) * go;
      F.mood =
        u < 0.45
          ? 'manic'
          : u < 1.2
            ? 'haha'
            : u < 1.75
              ? 'smug'
              : u < 2.55
                ? 'dazed'
                : u < 3.35
                  ? 'shock'
                  : u < 3.65
                    ? 'dazed'
                    : 'smug';
      P.dizzy = 0.6 * drunk * out(u, 3.3, 3.6);
      F.brow = hold;
    }
    void c;
  }
  // Rocks to and fro on his pads: the first rock is the biggest, at each end he hangs a moment and his boots drum in the air; each one is smaller, and when it is over there is one more hiccup.
  const ROCKS = [
      [0.04, 0.26, 1.5],
      [0.4, 0.28, -1.3],
      [0.79, 0.26, 1.0],
      [1.15, 0.23, -0.7],
      [1.46, 0.2, 0.36],
      [1.7, 0.2, 0],
    ],
    rock = (u) => {
      let x = 0;
      for (const [a, l, to] of ROCKS) x = mix(x, to * (1 + 0.5 * max(0, min(0.14, u - a - l))), ease((u - a) / l));
      return x;
    };
  function laugh(u, F) {
    const on = tw(u, 0, 0.2) * out(u, D.laugh - 0.22, D.laugh),
      ha = abs(sin(u * 12.8)),
      hang_ = ROCKS.slice(0, 5).reduce((s, [a, l]) => s + beat(u, a + l - 0.07, a + l, a + l + 0.08, a + l + 0.16), 0),
      hic = beat(u, 1.76, 1.82, 1.84, 2.0),
      big = clamp01(1.25 - u / 2.4);
    P.x = P.x * (1 - on) + rock(u);
    P.f = -P.x / R;
    P.r = -0.33 * rock(u + 0.06) * on + 0.1 * hic;
    P.a = (0.16 + 0.07 * ha) * on * big + 0.08 * hic;
    const [, z] = spotOf(P.a);
    P.z = z;
    P.shake = 0.3 * on;
    P.slide = 0.22 * ha * on * big + 0.38 * hic;
    P.sag = -0.1 * hic;
    for (const i of [0, 1]) {
      const k = max(0, sin(u * 34 + i * PI)) * (0.35 + 0.85 * hang_);
      tuck(i, on, 2.3 + 0.15 * k, -2.05 + 0.6 * k + 0.3 * hic, 1.2, -0.3 - 0.5 * k);
      put(i, 0.05, 0, 0.25 * sin(PI * on));
    }
    F.mood = u < 0.14 ? 'chuckle' : u < 1.6 ? 'haha' : u < 1.76 ? 'chuckle' : u < 1.92 ? 'shock' : 'chuckle';
    F.up = 0.4;
  }
  // The hoop runs away with him, first this way, then that, and his boots run after it in the air.
  function panic(u, F) {
    const on = tw(u, 0, 0.12) * out(u, D.panic - 0.15, D.panic),
      q = u * 9.2,
      c = P.calm;
    P.x = P.x * (1 - on) + 1.35 * sin(q) * on * c;
    P.f = -P.x / R;
    P.r = 0.6 * cos(q + 0.4) * on * c;
    P.a = 0.08 * sin(q * 2) * on;
    P.shake = 0.8 * on;
    for (const i of [0, 1]) {
      const a = u * 34 + i * PI;
      tuck(i, on, 2.4 + 0.3 * cos(a), -2.0 + 0.4 * sin(a), 1.2, 0.6 * cos(a + 0.6) - 0.2);
      put(i, 0.05, 0, 0.25 * sin(PI * on));
    }
    F.mood = 'shock';
    F.look = cos(q);
    F.brow = 1;
    P.slide = 0.2 * on;
    if (on > 0.5) P.dust = 1;
  }
  // He is so startled that the block pops half out of the hoop, like a drawer.
  function gasp(u, F) {
    const k = beat(u, 0, 0.1, 0.36, 0.6),
      hop = beat(u, 0, 0.12, 0.2, 0.34);
    P.lift = 0.6 * hop;
    P.slide = 0.75 * beat(u, 0, 0.07, 0.4, 0.66) * (1 + 0.12 * sin(u * 50) * exp(-u * 7));
    both(beat(u, 0, 0.08, 0.2, 0.36), 2.7, -1.45, 1.15, -0.8);
    for (const i of [0, 1]) put(i, 0);
    P.a = 0.12 * k;
    P.z = spotOf(P.a)[1];
    F.mood = 'shock';
    F.brow = 1;
    F.up = 0.2;
    P.shake = 0.5 * k;
  }
  // A blow drives the block back through the hoop and turns it; the hoop rolls away from under it.
  function ouch(u, F, from_) {
    if (fell) return jolted(u, F);
    const k = u / D.ouch,
      s = sin(from_) < 0 ? -1 : 1,
      r = beat(k, 0, 0.12, 0.2, 0.75);
    P.r = s * (0.7 * r - 0.22 * beat(k, 0.5, 0.75, 0.8, 1));
    P.slide = -0.42 * beat(k, 0, 0.1, 0.18, 0.6) + 0.16 * beat(k, 0.5, 0.7, 0.75, 1);
    P.a = 0.2 * beat(k, 0, 0.14, 0.25, 0.8);
    P.z = spotOf(P.a)[1];
    P.x = s * 0.55 * beat(k, 0, 0.25, 0.35, 1);
    P.f = -P.x / R;
    both(beat(k, 0, 0.1, 0.55, 0.92), 2.6, -1.7, 1.15, -0.7);
    for (const i of [0, 1]) put(i, 0.02, 0, 0.12 * sin(PI * clamp01((k - 0.6) / 0.4)));
    F.mood = 'stun';
  }
  // He, who always stays upright, goes slowly head over heels inside his own hoop; his boots trail after him and flop over last.
  function dizzy(u, F) {
    const e = out(u, D.stun - 0.4, D.stun),
      on = tw(u, 0, 0.22) * e,
      turnAt = (v) => {
        const q = clamp01((v - 0.12) / (D.stun - 0.5));
        return TAU * (q < 1 ? q + 0.055 * sin(q * TAU * 2) : 1);
      },
      turn = turnAt(u),
      c = P.calm;
    P.r = -turn;
    P.x = (0.75 * sin(turn) + 0.25 * sin(u * 4.6)) * on * c;
    P.f = -P.x / R;
    P.a = 0.15 * cos(u * 4.6) * on * c;
    P.z = spotOf(P.a)[1];
    for (const i of [0, 1]) {
      hang(i, on, -turn, -(turn - turnAt(u - 0.16 - 0.07 * i)) + 0.12 * sin(u * 9 + i * 2), 2.7);
      put(i, 0.02, 0, 0.22 * sin(PI * on));
    }
    F.mood = u < 0.5 ? 'stun' : u < D.stun - 0.3 ? 'dazed' : 'grit';
    F.look = sin(u * 5);
    F.up = cos(u * 5);
    P.dizzy = on;
  }

  // ---- break the tool
  const LATE = 0.24,
    LOOSE = 0.66,
    SPUN = 3.6,
    LOST = 4.75,
    SITS = 5.1,
    SEAT = -0.3,
    LEGL = [SIDE + 1.95, 0, 2.15, -0.95, 0.45],
    LEGR = [SIDE - 2.3, 0, 0.45, -0.95, -0.55];
  const parked = (u) => {
    ride(away, u);
    if (u > FREE + DROP) {
      P.x = HOME[0];
      P.z = HOME[1];
    }
    P.f -= 0.06;
  };
  // Sitting: on his bottom at SIDE, tilted back on the stump of his chin, boots before him with their toes up.
  const sit = (k, rx = SEAT) => {
    P.by = mix(P.by, 0, k);
    P.brx = mix(P.brx, rx, k);
    for (const [i, l] of [
      [1, LEGL],
      [0, LEGR],
    ]) {
      P['fx' + i] = mix(P['fx' + i], l[0], k);
      P['fz' + i] = mix(P['fz' + i], l[2], k);
      P['fp' + i] = mix(P['fp' + i], l[3], k);
      let d = l[4] - P['fw' + i];
      d -= TAU * round(d / TAU);
      P['fw' + i] += d * k;
      P['fy' + i] += 0.3 * sqrt(max(0, sin(PI * k)));
    }
    P.kn = mix(P.kn, 1, k);
  };
  function disarmed(t, F) {
    // W: his clock. u: the same, but it runs slower before the pirouette, which leaves him LATE seconds to wind up for it.
    const W = fell ? floorTime(t) : t,
      u = W < 3 ? W : W < SPUN + LATE ? mix(3, SPUN, (W - 3) / (SPUN + LATE - 3)) : W - LATE;
    if (fell && W < LOOSE) fromFloor(t, W, F);
    P.capoff = t;
    const spr = tw(u, 0.44, 0.56);
    P.fold0 = P.fold1 = 0.5 * spr * (1 + 0.5 * exp(-max(0, u - 0.56) * 5) * cos((u - 0.56) * 24));
    if (fell && W < LOOSE) return;
    const foot = beat(u, 0.06, 0.24, 0.48, 0.72);
    tuck(0, foot, ...BEHIND);
    P.slip = -SLIP * tw(u, 0.24, 0.54);
    if (u < LOOSE) {
      const j = exp(-u * 5);
      P.x = 0;
      P.free = u > 0.2 ? 1 : 0;
      const r = -0.3 * j * sin(u * 21 + 0.9);
      P.r = r;
      P.brz = r;
      P.f = 0.12 * sin(u * 34) * j - 0.06;
      P.shake = 1.2 * j;
      P.a = 0;
      P.by = MID - 0.3 * tw(u, 0.24, 0.5);
      F.mood = u < 0.3 ? 'stun' : 'angry';
      F.brow = -0.5;
      if (P.free && u < LOOSE) {
        P.bx = 0;
      }
      return;
    }
    P.free = 1;
    const v = W - LOOSE;
    parked(v);
    P.slip = 0;
    P.by = MID - 0.3;
    // The hoop runs by: eyes, head, and only then the face understands.
    const see = tw(u, 1.0, 1.15),
      follow = atan2(P.x, P.z + 0.01),
      g = see * out(u, 2.0, 2.25),
      yaw = max(-0.55, min(0.65, follow * 0.45));
    P.bry = yaw * g;
    F.look = max(-1, min(1, follow * 0.7)) * g;
    const down = span(u, 2.05, 2.35, 0.12);
    P.by -= 0.12 * see * out(u, 2.3, 2.5);
    P.brx = -0.08 * g + 0.22 * down;
    F.up = -0.8 * down;
    // Steps aside with a stiff back. Who needs a hoop? He can turn without one.
    const go = tw(u, 2.3, 2.95),
      LX = SIDE + 1.75,
      LZ = 0.95;
    const step = (i, a, b, X, Z) => {
      const k = clamp01((u - a) / (b - a));
      if (k <= 0) return;
      P['fx' + i] = mix(P['fx' + i], X, ease((k - 0.12) / 0.76));
      P['fz' + i] = mix(P['fz' + i], Z, ease((k - 0.12) / 0.76));
      if (k < 1) {
        P['fy' + i] = 0.35 * sin(PI * k);
        P['fp' + i] = -0.3 * sin(TAU * k);
      }
    };
    step(1, 2.22, 2.45, LX, LZ);
    step(0, 2.45, 2.72, SIDE - 1.8, -0.95);
    P.bx = mix(0, SIDE, go);
    P.bz = 0;
    P.by += 0.16 * go * out(u, LOST - 0.1, LOST) + 0.12 * abs(sin(u * 20)) * tw(u, 3.0, 3.1) * out(u, 3.4, 3.5);
    P.brz = 0;
    // The hoop lies still. Now, all eyes on him: down into his knees, turned the other way, arms in.
    const load = beat(W, 3.5, 3.72, 3.79, 3.9);
    P.by -= 0.42 * load;
    P.bry -= 0.33 * load;
    P.brx += 0.1 * load;
    P.brz += 0.07 * load;
    P.fold0 -= 0.38 * load;
    P.fold1 -= 0.38 * load;
    P.whirr = 26 * tw(u, 2.95, 4.75) ** 1.3;
    const sp = clamp01((u - SPUN) / (LOST - SPUN)),
      on = tw(u, SPUN, SPUN + 0.16) * out(u, LOST, LOST + 0.16),
      over = 15 * max(0, u - LOST) * exp(-12 * max(0, u - LOST)) * out(u, LOST + 0.1, SITS),
      turn = 2 * TAU * (sp * sp * (1.6 - 0.6 * sp)) + over,
      wob = tw(sp, 0.5, 1) * on;
    if (u > SPUN && u < LOST + 0.18) {
      // On one toe, the other boot kicked out as high as it goes, spring arms flung wide; all of him goes round over the sole that stands.
      P.bry = turn - 0.33 * load;
      const ox = -1.25,
        oz = -0.7;
      P.bx = mix(SIDE, LX + ox * cos(turn) + oz * sin(turn), on);
      P.bz = mix(0, LZ + oz * cos(turn) - ox * sin(turn), on);
      P.fw1 = PI / 2 + turn;
      P.fp1 = 0.45 * on;
      P.fy1 = 0;
      tuck(0, on, 2.55, -0.75, 1.1, -0.95);
      P.brz = -0.2 * on + 0.28 * wob * sin(u * 19);
      P.brx = 0.16 * wob * cos(u * 19);
      P.fold0 = P.fold1 = 0.5 + 0.5 * on - 0.38 * load;
    }
    if (u > LOST) {
      P.pop = u - LOST;
      const k = tw(u, LOST + 0.02, SITS),
        b = u - SITS;
      if (u > LOST + 0.18) {
        P.bx = SIDE;
        P.bz = 0;
        P.bry = over * (1 - k);
      } else {
        P.bx = mix(P.bx, SIDE, k);
        P.bry = mix(P.bry, 2 * TAU, k);
      }
      sit(k);
      P.brz = 0.26 * beat(u, LOST, LOST + 0.12, LOST + 0.2, SITS + 0.1);
      P.brx += b > 0 ? 0.14 * exp(-b * 5) * sin(b * 16) : 0;
      const hoop = tw(u, 5.62, 5.74) * out(u, 6.08, 6.2),
        pinion = tw(u, 6.1, 6.22) * out(u, 6.95, 7.3),
        turn_ = tw(u, 6.5, 6.8),
        sinks = tw(u, 6.92, 7.35); // both toys are gone: there the hoop, here the pinion, one turn of a wheel that carries nothing, and all of him sinks
      P.bry += -0.42 * hoop - 0.16 * pinion;
      P.brx += 0.05 * hoop + 0.24 * pinion - 0.12 * beat(u, 6.88, 6.98, 7.0, 7.2) + 0.2 * sinks;
      P.brz += 0.05 * beat(u, 6.46, 6.6, 6.75, 6.9) - 0.06 * sinks;
      P.whirr += 15.9 * turn_;
      if (b > 0)
        for (const i of [0, 1]) {
          P['fp' + i] += 0.35 * sinks;
          P['fw' + i] += (i ? 0.14 : -0.14) * sinks;
        }
      P.dizzy = out(u, 5.5, 5.9) * tw(u, LOST + 0.2, SITS);
      F.look = u < 5.6 ? sin(u * 7) : -0.95 * hoop - 0.5 * pinion;
      F.up = u < 5.6 ? cos(u * 7) : -0.35 * hoop - 1 * pinion - 0.8 * sinks;
      P.fold0 = P.fold1 =
        mix(max(P.fold0, 0.5), 0.35, k) +
        0.25 * beat(u, 6.38, 6.5, 6.84, 7.1) -
        0.25 * sinks +
        (b > 0 ? 0.25 * exp(-b * 4) * cos(b * 20) : 0);
    }
    F.mood =
      u < 1.0
        ? 'angry'
        : u < 2.05
          ? 'shock'
          : u < 2.4
            ? 'stun'
            : u < SPUN
              ? 'grit'
              : u < SPUN + 0.75
                ? 'smug'
                : u < SITS
                  ? 'shock'
                  : u < 5.6
                    ? 'dazed'
                    : u > 6.38 && u < 6.84
                      ? 'grit'
                      : 'shock';
    F.brow = u > 1.0 && u < 2.4 ? 0.8 : u > 5.6 ? 1 : u > 2.4 && u < SPUN ? -0.8 : 0;
  }
  // The quiet one. He sinks back, pulls his legs in and folds the two spring arms before his face, one blue wheel over each eye. One rolls a little aside. Nobody hits him. Then both go back, slowly.
  function surrender(u, F) {
    P.free = P.cover = 1;
    parked(99);
    P.pop = P.capoff = 99;
    P.bx = SIDE;
    P.bz = 0;
    sit(1);
    const c = P.calm,
      hide = tw(u, 0.02, 0.26),
      peek = tw(u, 1.5, 1.8) * out(u, 2.15, 2.25),
      again = tw(u, 2.15, 2.27),
      low = tw(u, 3.1, 4.0),
      sigh = tw(u, 4.15, 5.25),
      on = hide * (1 - tw(u, 3.35, 4.4));
    // The peek: the free eye looks out to one side, then at you; the wheel creeps on, his head comes round after the eye. He sees you: a start, and shut.
    const creep = tw(u, 1.78, 2.08) * peek,
      after = tw(u, 1.95, 2.08) * peek,
      start_ = beat(u, 2.08, 2.12, 2.14, 2.24);
    // The left wheel sinks a little and stops: he looks. Nothing happens. It goes on down past his face, and the other one follows.
    const down1 = 0.3 * tw(u, 3.0, 3.24) + 0.7 * tw(u, 3.46, 4.2),
      down0 = tw(u, 3.62, 4.5),
      droop = tw(u, 4.55, 5.05),
      breath = sin(P.t * 2.3) * tw(u, 4.6, 5.2) * c;
    // He shivers in short bouts; between them he holds his breath and gets a little smaller. After the peek he presses harder than before.
    const bout = (a, l, k) => k * tw(u, a, a + 0.06) * out(u, a + l - 0.1, a + l),
      shiver =
        (bout(0.3, 0.32, 0.8) +
          bout(0.92, 0.36, 1) +
          bout(2.3, 0.4, 1.25) +
          bout(2.86, 0.22, 0.7) +
          bout(3.24, 0.24, 0.35)) *
        c,
      small =
        (0.35 * tw(u, 0.6, 0.86) + 0.65 * tw(u, 1.24, 1.46)) * out(u, 1.5, 1.8) +
        again * (0.8 + 0.5 * tw(u, 2.66, 2.84)),
      press = small * on,
      trem = (v) => sin(TAU * 10 * v);
    P.brx =
      SEAT +
      0.08 -
      0.3 * on -
      0.17 * press -
      0.07 * start_ -
      0.05 * beat(u, 4.15, 4.4, 4.45, 4.8) +
      0.3 * sigh +
      0.02 * shiver * trem(u) +
      0.03 * breath;
    P.brz = -0.1 * on + 0.1 * peek - 0.05 * press - 0.05 * sigh + 0.025 * shiver * trem(u + 0.02);
    P.bry = 0.18 * on - 0.08 * peek - 0.05 * after - 0.2 * sigh + 0.07 * press;
    P.by = 0;
    P.quiver = shiver * trem(u - 0.04);
    P.press = again * on;
    P.shake = 0;
    for (const [i, d] of [
      [1, 0],
      [0, 0.05],
    ]) {
      P['fold' + i] = mix(0.12, 2, clamp01(tw(u - d, 0.0, 0.26)));
      P['aside' + i] = i ? peek + 0.16 * creep : 0;
      const k = i ? down1 : down0;
      P['down' + i] =
        k +
        (0.16 * tw(u, 4.55 + 2 * d, 5.05 + 2 * d) +
          0.03 * exp(-max(0, u - 5.05) * 4) * sin(max(0, u - 5.05) * 16) +
          0.05 * breath) *
          tw(k, 0.9, 1);
    }
    // Knees up, boots close to him, closer each time; the tip of one rattles. At the very end its toe tips over outwards.
    for (const i of [0, 1]) {
      P['fx' + i] += (i ? -0.35 : 0.3) * on;
      P['fz' + i] += (i ? -0.55 : -0.1) * on;
      P['fp' + i] = mix(P['fp' + i], -0.1, on) - 0.12 * press;
      P['fy' + i] = 0.16 * sqrt(max(0, sin(PI * on)));
    }
    P.fp1 -= 0.1 * shiver * (0.5 + 0.5 * trem(u - 0.06));
    P.fw1 += 0.34 * tw(u, 4.85, 5.2);
    P.fp1 += 0.1 * tw(u, 4.85, 5.2);
    P.fw0 -= 0.12 * droop;
    P.whirr = 0;
    F.mood = u > 4.2 && u < 4.95 ? 'soft' : 'shock';
    F.look =
      peek > 0.2
        ? u < 1.92
          ? -0.95 * tw(u, 1.66, 1.78)
          : mix(-0.95, 0.55, tw(u, 1.92, 1.99))
        : u > 4.9
          ? -0.25
          : u > 3.2
            ? mix(-0.5, 0.35, tw(u, 3.32, 3.4))
            : 0;
    F.up = 0.35 * peek + (u > 4.9 ? 0.45 : u > 4.1 ? -0.3 * sigh : 0.15 * low);
    F.brow = 1;
  }
  // Later. The hoop is back on. Four springy boards lie in a row, a little one on the end of each: he rolls over the other ends and they hop up one after the other. That is a thing only a wheel can play.
  // For the last board he adds a hop of his own, naturally. That one flies too far. Where is it? On top of his hoop. So he rolls back, softly, and the turning hoop carries it down and sets it on the floor.
  const PITCH = (TAU * R) / PADS,
    KX = [-1, 0, 1, 2].map((i) => i * PITCH),
    X0 = KX[0] - 2.42,
    X1 = KX[3],
    PUSH = 0.48,
    SLAM = 1.8,
    PLOP = 2.62,
    HOMEW = 3.42,
    SET = 5.6,
    trap = (q, a, b_) => {
      q = clamp01(q);
      const n = 1 - a / 2 - b_ / 2;
      return (q < a ? (q * q) / (2 * a) : q < 1 - b_ ? q - a / 2 : n - (1 - q) ** 2 / (2 * b_)) / n;
    };
  const alongX = (u) =>
    u < PUSH
      ? X0 - 0.36 * tw(u, 0.12, 0.42)
      : u < SLAM
        ? mix(X0 - 0.36, X1, trap((u - PUSH) / (SLAM - PUSH), 0.22, 1e-6))
        : u < HOMEW
          ? X1 + 0.5 * sin((u - SLAM) * 11) * exp(-(u - SLAM) * 5) + 0.3 * tw(u, 3.08, 3.36)
          : u < SET
            ? mix(X1 + 0.3, X0, trap((u - HOMEW) / (SET - HOMEW), 0.12, 0.42))
            : X0 - 0.12 * sin((u - SET) * 9) * exp(-(u - SET) * 5) * (1 - tw(u, 6.1, 6.5));
  const rim = (d) => (d >= R ? 9 : R - sqrt(R * R - d * d)),
    when = (x, a, b_) => {
      for (let u = a; u < b_; u += 1 / 240) if ((alongX(u) - x) * (alongX(u + 1 / 240) - x) <= 0) return u;
      return b_;
    },
    THERE = KX.map((x) => when(x, PUSH, SLAM)),
    HOMEWARD = KX.map((x) => when(x, HOMEW, SET));
  const boards = (x) => {
    let y = 0;
    for (const k of KX) y = max(y, KEYS.top - rim(max(0, abs(x - k) - KEYS.w)));
    return y;
  };
  function helps(u, F) {
    P.help = u;
    const x = alongX(u),
      swagger = clamp01((u - SLAM + 0.26) / 0.26),
      up = 0.75 * 4 * swagger * (1 - swagger),
      back1 = beat(u, 0.08, 0.4, 0.44, 0.56),
      shove = beat(u, PUSH - 0.03, 0.6, 0.66, 1.1),
      v = u - SLAM,
      slam = v > 0 ? exp(-v * 7) : 0,
      w = u - PLOP,
      plop = w > 0 ? exp(-w * 8) * cos(w * 22) : 0,
      home_ = tw(u, HOMEW, HOMEW + 0.3) * out(u, SET - 0.5, SET),
      get = beat(u, 3.02, 3.34, 3.38, 3.52),
      brake = beat(u, SET - 0.25, SET - 0.02, SET, SET + 0.35);
    P.x = x;
    P.f = -x / R;
    P.lift = boards(x) + up + 0.16 * abs(sin(v * 14)) * slam * (v > 0 ? 1 : 0);
    P.a = -0.07 * shove - 0.04 * home_ + 0.05 * slam + 0.05 * w * (w > 0 ? exp(-w * 6) * 3 : 0);
    // His weight does it: back into the springs, then forward over the boot that pushes.
    P.r =
      0.3 * back1 -
      0.42 * shove -
      0.1 * tw(u, 0.7, 1) * out(u, SLAM - 0.1, SLAM) +
      0.35 * up +
      (v > 0 ? 0.3 * exp(-v * 4.5) * sin(v * 13) : 0) -
      0.24 * get +
      0.3 * beat(u, HOMEW, HOMEW + 0.14, HOMEW + 0.2, HOMEW + 0.6) +
      0.07 * home_ -
      0.2 * brake;
    P.sag =
      0.13 * back1 +
      0.16 * slam * cos(v * 16) +
      0.17 * plop +
      0.12 * get +
      0.1 * brake +
      (u > SET ? 0.07 * (beat(u, 5.98, 6.06, 6.08, 6.2) + beat(u, 6.22, 6.3, 6.32, 6.46)) : 0);
    P.shake = 0.8 * slam;
    place_(0, X0 - 1.95, 0, -1.1, 0, -PI / 2);
    place_(1, X1 + 1.95, 0, 1.1, 0, PI / 2);
    const kick = 0.35 * (beat(u, PUSH + 0.1, 0.7, 0.75, 1.0) + up) + 0.2 * back1;
    tuck(
      1,
      max(out(u, SLAM - 0.1, SLAM + 0.05), tw(u, HOMEW + 0.05, HOMEW + 0.22)),
      2.25 + 0.3 * kick,
      -2.05 + 0.5 * kick + 0.06 * sin(u * 5),
      1.15,
      -0.3 - 0.8 * kick + 0.12 * sin(u * 5 + 1),
    );
    tuck(
      0,
      min(tw(u, PUSH + 0.06, PUSH + 0.24), out(u, SET - 0.3, SET - 0.12)),
      2.25 + 0.3 * kick,
      -2.05 + 0.5 * kick,
      1.15,
      -0.3 - 0.8 * kick,
    );
    P.fp0 = 0.5 * tw(u, PUSH - 0.02, PUSH + 0.12) * out(u, 1, 1.2);
    P.fp1 = u > 3 ? 0.5 * tw(u, HOMEW, HOMEW + 0.14) : 0;
    const A = PI / 2 + (X1 + 0.3 - x) / R;
    F.mood =
      u < 0.3
        ? 'smug'
        : u < 0.62
          ? 'grit'
          : u < SLAM
            ? 'haha'
            : u < 2.14
              ? 'smug'
              : u < PLOP
                ? 'shock'
                : u < PLOP + 0.12
                  ? 'stun'
                  : u < 3.0
                    ? 'shock'
                    : u < SET
                      ? 'chuckle'
                      : 'smug';
    F.brow = u > 2.14 && u < 3 ? 1 : 0.3;
    if (u < 2.14) {
      F.look = 0.3 * sin(u * 3);
      F.up = -0.75;
    } else if (u < PLOP) {
      F.look = u < 2.4 ? 0.1 : -0.9;
      F.up = u < 2.4 ? -1 : -0.2;
    } else if (u < 3) F.up = 1;
    else {
      F.look = cos(A) * out(u, 6.2, 6.5);
      F.up = mix(sin(A), -0.75, tw(u, 6.1, 6.5));
    }
  }
  const HOPS_ = [
      [0.13, 0.36, 0.2],
      [0.39, 0.6, 0.42],
      [0.62, 0.81, 0.62],
      [0.83, 1.13, 0.95],
    ],
    KNOCKS = [0.36, 0.6, 0.81]; // the hoop does not run true any more and throws him up, higher and sooner each time; out of the last hop he goes to pieces
  function die(u, F) {
    const w = min(u, BURST),
      k = tw(w, 0.05, BURST),
      jolt = beat(w, 0, 0.05, 0.1, 0.3);
    P.f = -4.5 * PI * k * k * (w / BURST);
    P.r = 0.3 * jolt;
    P.a = 0.12 * jolt;
    P.gape = 0;
    P.shake = 0.6 + 2.4 * k;
    P.slide = -0.3 * jolt + 0.2 * k;
    let kick = 0;
    HOPS_.forEach(([a, b, h], i) => {
      const q = clamp01((w - a) / (b - a)),
        s = i % 2 ? 1 : -1;
      P.lift += 4 * h * q * (1 - q);
      if (q > 0 && q < 1) P.a += 0.1 * s * sin(PI * q);
      P.sag += 0.12 * beat(w, a - 0.05, a, a + 0.01, a + 0.06);
    });
    KNOCKS.forEach((a, i) => {
      const s = i % 2 ? 1 : -1,
        v = w - a;
      if (v < 0) return;
      const e_ = exp(-v * 9);
      P.r += s * (0.3 + 0.08 * i) * e_ * sin(min(PI, v * 22));
      P.sag += 0.17 * e_;
      P.gape += 0.24 * tw(v, 0, 0.03);
      kick += e_;
    });
    P.gape += 0.28 * tw(w, 0.9, BURST);
    for (const i of [0, 1]) {
      tuck(
        i,
        tw(w, 0.05, 0.2),
        2.4 + 0.2 * k,
        -1.95 + 0.25 * sin(w * 40 + i * PI) + 0.4 * P.lift,
        1.2,
        -0.5 + 0.4 * sin(w * 40 + i * PI + 1) - 0.3 * kick,
      );
      put(i, 0.05, 0, 0.2);
    }
    F.mood = w < 0.12 ? 'stun' : u < BURST ? 'shock' : 'ko';
    F.brow = 1;
    F.glow = 0.5 * k;
    if (u > BURST) {
      P.burst = u - BURST;
      P.shake = 0;
    }
  }

  // ---- numbers into parts
  const M = Object.fromEntries(names.map((n) => [n, new T.Matrix4()])),
    e = new T.Euler(),
    q = new T.Quaternion(),
    q2 = new T.Quaternion(),
    ONE = V(1, 1, 1),
    v = V(),
    w = V(),
    X = V(),
    Y = V(),
    Z = V(),
    a3 = V(),
    b3 = V(),
    m4 = new T.Matrix4(),
    tmp = new T.Matrix4(),
    DISK = new T.Matrix4(),
    RING = new T.Matrix4(),
    CAP0 = new T.Matrix4(),
    one = new T.Vector3(),
    centre = V(),
    ZERO = V();
  const inOf = (o, base, x, y, z, rx = 0, ry = 0, rz = 0) =>
    o.multiplyMatrices(base, tmp.compose(v.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz, 'YXZ')), ONE));
  const bone = (m, a, b, hinge) => {
    Y.subVectors(a, b).normalize();
    X.copy(hinge).addScaledVector(Y, -hinge.dot(Y)).normalize();
    Z.crossVectors(X, Y);
    m.makeBasis(X, Y, Z).setPosition(a);
  };
  function bend(o, a, c, l1, l2, pole) {
    const d = max(0.05, abs(l1 - l2) + 0.001, min(l1 + l2 - 0.001, a.distanceTo(c)));
    Y.subVectors(c, a).normalize();
    const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d),
      h = sqrt(max(0, l1 * l1 - x * x));
    Z.copy(pole).addScaledVector(Y, -pole.dot(Y));
    if (Z.lengthSq() < 1e-6) Z.set(0, 0, 1).addScaledVector(Y, -Y.z);
    Z.normalize();
    return o.copy(a).addScaledVector(Y, x).addScaledVector(Z, h);
  }
  const UNDER = (([wd, bk, mid, tip]) => [
    [-wd, bk],
    [wd, bk],
    [wd, mid],
    [-wd, mid],
    [wd * 0.8, tip],
    [-wd * 0.8, tip],
  ])(SOLE).map(([x, z]) => V(x, 0, z));
  // Outermost points of each piece, from its middle, so that anything finds the floor.
  const HULL = {},
    MIDDLE = {};
  for (const n of names) {
    const pts = [];
    for (const c of J[n].children)
      if (c.isMesh && !c.isInstancedMesh && c.name !== 'face') {
        const A = c.geometry.attributes.position;
        for (let i = 0; i < A.count; i++) pts.push(V().fromBufferAttribute(A, i));
      }
    const box = new T.Box3().setFromPoints(pts),
      set = new Set();
    for (let i = 0; i < 420; i++) {
      const h = 1 - (2 * (i + 0.5)) / 420,
        k = sqrt(1 - h * h),
        x = cos(i * 2.4) * k,
        z = sin(i * 2.4) * k;
      let best = -1e9,
        p = null;
      for (const o of pts) {
        const s = o.x * x + o.y * h + o.z * z;
        if (s > best) {
          best = s;
          p = o;
        }
      }
      set.add(p);
    }
    HULL[n] = [...set].filter(Boolean);
    MIDDLE[n] = box.getCenter(V());
  }
  const lowest = (n, turn, c) => {
    let y = 1e9;
    for (const p of HULL[n]) y = min(y, w.copy(p).sub(c).applyQuaternion(turn).y);
    return y;
  };
  // Where each piece comes to lie when he bursts: x, z, turn, and how it lies (rx, rz). The block falls on an edge and settles against a piece of its own hoop.
  const LIE = {
    ring0: [2.75, 0.1, 2.35, -PI / 2, 0],
    ring1: [0.9, -4.6, 0.2, -PI / 2, 0],
    hub: [0.1, 0.7, 0.1, -0.12, 0.42],
    cap: [4.7, 3.1, 0, -PI / 2, 0],
    pin: [-1.6, 3.6, 0, PI / 2, 0],
    thighL: [4.4, -2.9, 1.0, PI / 2, 0],
    thighR: [-2.7, 1.9, -0.7, PI / 2, 0],
    shinL: [2.7, 3.9, 1.6, PI / 2, 0],
    shinR: [-5.4, 2.2, 2.1, PI / 2, 0],
    footL: [4.6, 1.6, 0.7, 0, 0],
    footR: [-3.7, 2.7, 0.7, 0, 0],
    armL: [3.4, 5.2, 0.4, PI / 2, 0],
    armR: [-1.4, -3.9, 1.4, PI / 2, 0],
    forkL: [1.2, 5.0, 2.2, PI / 2, 0],
    forkR: [-3.4, -3.6, 0.3, PI / 2, 0],
    wheelL: [5.6, 0.3, 0, PI / 2, 0],
    wheelR: [-0.6, 5.4, 0, PI / 2, 0],
  };
  const end = new T.Quaternion(),
    spin = new T.Quaternion(),
    p0 = V(),
    r0 = new T.Quaternion(),
    dump = V(),
    axis = V();
  // A piece thrown from where it is now, t seconds ago.
  function toss(n, t, [X1, Z1, ry, rx, rz], vy, turns = 1, rock = 0) {
    const c = MIDDLE[n];
    M[n].decompose(p0, r0, dump);
    p0.add(w.copy(c).applyQuaternion(r0));
    end.setFromEuler(e.set(rx + 0.3 * rock, ry, rz + rock, 'YXZ'));
    const ground = -lowest(n, end, c),
      [y, way] = thrown(t, p0.y, vy, ground),
      [, all] = thrown(60, p0.y, vy, ground),
      k = 1 - (1 - way / all) ** 1.5;
    axis.set(Z1 - p0.z, 0, p0.x - X1);
    if (axis.lengthSq() < 0.01) axis.set(1, 0, 0);
    spin.setFromAxisAngle(axis.normalize(), -turns * TAU * (1 - k));
    q2.copy(spin).multiply(end);
    q2.slerp(r0, 1 - ease(t / 0.22));
    M[n].compose(
      a3.set(mix(p0.x, X1, k), max(y, -lowest(n, q2, c)), mix(p0.z, Z1, k)).sub(w.copy(c).applyQuaternion(q2)),
      q2,
      ONE,
    );
  }
  // The three pieces of the hoop. One slaps down flat beside him (and he will lean on it), one flies over and comes down late behind him: in one arc, then a short rattle.
  function slap(n, t, T0, high, turns, [X1, Z1, ry, rx, rz]) {
    const c = MIDDLE[n],
      s = clamp01(t / T0),
      v_ = t - T0,
      k = 1 - (1 - s) ** 1.35,
      wob = 0.26 * (v_ > 0 ? exp(-v_ * 6) * abs(cos(v_ * 15)) : 1);
    M[n].decompose(p0, r0, dump);
    p0.add(w.copy(c).applyQuaternion(r0));
    end.setFromEuler(e.set(rx + wob, ry, rz + 0.3 * wob, 'YXZ'));
    spin.setFromAxisAngle(axis.set(1, 0, 0), -turns * TAU * (1 - s));
    q2.copy(spin).multiply(end);
    q2.slerp(r0, 1 - ease(s / (turns ? 0.35 : 1)));
    const ground = -lowest(n, q2, c);
    M[n].compose(
      a3
        .set(
          mix(p0.x, X1, k),
          v_ > 0 ? ground : max(ground, mix(p0.y, ground, s) + 4 * high * s * (1 - s)),
          mix(p0.z, Z1, k),
        )
        .sub(w.copy(c).applyQuaternion(q2)),
      q2,
      ONE,
    );
  }
  // The third lands on its round edge, rolls on, rocks like a cradle, and tips over on its back.
  const EDGE = 0.24,
    TIP = 0.8,
    TIPS = 0.44,
    OVER = [-4.85, 0.1, 0.3];
  function cradle(n, t) {
    const s = clamp01(t / EDGE),
      v_ = max(0, t - EDGE),
      rocks = 0.55 * exp(-1.7 * v_) * sin(7 * v_) * out(t, TIP + 0.1, TIP + TIPS),
      y_ = t - TIP - TIPS,
      a = y_ < 0 ? (PI / 2) * clamp01((t - TIP) / TIPS) ** 2.3 : PI / 2 - 0.13 * exp(-7 * y_) * abs(sin(15 * y_)),
      wx = OVER[0] - R * rocks * cos(OVER[2]),
      wz = OVER[1] + R * rocks * sin(OVER[2]),
      d = R * sin(a) - WIDE * Math.tanh(a * 8) * cos(a);
    M[n].decompose(p0, r0, dump);
    a3.set(wx - sin(OVER[2]) * d, height(a), wz - cos(OVER[2]) * d);
    q2.setFromEuler(e.set(-a, OVER[2], 0, 'YXZ')).multiply(
      q.setFromAxisAngle(axis.set(0, 0, 1), -30 * RAD - 2 * TAU + rocks),
    );
    if (s < 1) {
      a3.set(mix(p0.x, a3.x, 1 - (1 - s) ** 1.3), mix(p0.y, a3.y, s) + 2.2 * s * (1 - s), mix(p0.z, a3.z, s));
      q2.slerp(r0, 1 - ease(s));
    }
    M[n].compose(a3, q2, ONE);
  }
  // The block is heavy: straight down on its chin, and over against the piece of hoop beside it.
  const CHIN = 0.2,
    LEANS = 0.52;
  function drop(t) {
    const [X1, Z1, ry, rx, rz] = LIE.hub,
      v_ = t - LEANS,
      k =
        t < CHIN
          ? 0.12 * (t / CHIN)
          : v_ < 0
            ? 0.12 + 0.88 * ((t - CHIN) / (LEANS - CHIN)) ** 2
            : 1 - 0.3 * exp(-5 * v_) * abs(sin(12 * v_));
    M.hub.decompose(p0, r0, dump);
    end.setFromEuler(e.set(rx, ry, rz, 'YXZ'));
    q2.copy(r0).slerp(end, k);
    M.hub.compose(
      a3.set(
        mix(p0.x, X1, ease(t / LEANS)),
        max(p0.y - 40 * t * t, -lowest('hub', q2, ZERO)),
        mix(p0.z, Z1, ease(t / LEANS)),
      ),
      q2,
      ONE,
    );
  }
  // The pinion's own end: it lands on its edge, runs a curve in front of him, rings down like the hoop did, and falls over last of all.
  const PR = 0.572;
  function lastOne(t) {
    const T1 = 0.5,
      T2 = 1.6,
      T3 = 2.55,
      C = [-0.6, 3.4],
      r = 1.75,
      on = clamp01((t - T1) / (T2 - T1)),
      g = 2.9 - 2.75 * (1 - (1 - on) ** 1.7),
      px = C[0] + r * cos(g) * 1.3,
      pz = C[1] + r * sin(g) * 0.75,
      k = clamp01((t - T2) / (T3 - T2)),
      a = 0.32 * tw(on, 0.2, 1) + (PI / 2 - 0.32) * (k > 0 ? 1 - sink(k) : 0),
      head = atan2(-cos(g), -sin(g)) + 9 * k + 10 * k ** 4;
    if (t < T1) {
      M.pin.decompose(p0, r0, dump);
      const s = t / T1;
      a3.set(
        mix(p0.x, C[0] + r * cos(2.9) * 1.3, s),
        mix(p0.y, PR, s) + 4 * 2.6 * s * (1 - s),
        mix(p0.z, C[1] + r * sin(2.9) * 0.75, s),
      );
      q2.setFromEuler(e.set(0, head, 9 * (s - 1), 'YXZ'));
      r0.slerp(q2, ease(s / 0.6));
      M.pin.compose(a3, r0, ONE);
      return;
    }
    const y = PR * cos(a) + 0.31 * sin(a) + 0.35 * abs(sin((t - T1) * 14)) * exp(-(t - T1) * 7);
    M.pin.compose(
      a3.set(px, y, pz),
      q.setFromEuler(e.set(-a, head, (2.75 * (1 - (1 - on) ** 1.7) * r * 1.05) / PR, 'YXZ')),
      ONE,
    );
  }
  let soft = false;
  const pole = V(),
    knee = V(),
    footP = V(),
    footQ = new T.Quaternion(),
    tQ = new T.Quaternion(),
    tP = V();

  function apply() {
    const t = P.t,
      k = P.shake * P.calm,
      burst = P.burst >= 0,
      own = burst ? 0 : 1;
    clock.value = t;
    const flat = ease((abs(P.a) - 0.5) / 0.4),
      steep = flat > 0,
      up_ = own * (1 - flat),
      lean = P.a + up_ * N.a.x * (P.free ? 0.3 : 1);
    // The hoop on its pads, whatever way it leans; the hub inside it, or on its own.
    let d = frac((-PI / 2 - PAD0 - P.f) / (TAU / PADS));
    d = min(d, 1 - d) * (TAU / PADS);
    const gap = R * (1 - cos(min(d, abs(d - PADH)))) * (1 - flat) * cos(lean) ** 4;
    centre.set(P.x, height(lean) - gap * (P.free ? 0 : 1) + P.lift + 0.012 * k * abs(sin(t * 83)), P.z);
    if (P.gape > 0) {
      let g = 0;
      for (let i = 0; i < 3; i++) g = max(g, -sin((60 + 120 * i) * RAD + P.f));
      centre.y += (0.34 * g + 0.05) * P.gape;
    }
    DISK.compose(
      centre,
      q.setFromEuler(e.set(-lean + 0.006 * k * sin(t * 91), P.w + 0.006 * k * sin(t * 71), 0, 'YXZ')),
      ONE,
    );
    const turn = P.f,
      hr = P.r + up_ * N.r.x;
    inOf(RING, DISK, 0, 0, P.slip, 0, 0, turn);
    for (let i = 0; i < 3; i++) {
      const g = (60 + 120 * i) * RAD;
      inOf(
        M['ring' + i],
        RING,
        cos(g) * 0.34 * P.gape,
        sin(g) * 0.34 * P.gape,
        0.12 * P.gape * (i - 1),
        0,
        0,
        0.03 * P.gape * (i - 1),
      );
    }
    if (P.free) {
      q2.setFromEuler(
        e.set(
          P.brx + own * N.rx.x + 0.012 * k * sin(t * 97),
          P.bry + 0.012 * k * sin(t * 71),
          P.brz + own * N.rz.x + 0.016 * k * sin(t * 83),
          'YXZ',
        ),
      );
      let y = P.by;
      if (y < 2.6) y = max(y, -lowest('hub', q2, ZERO) + 0.005);
      a3.set(P.bx, y, P.bz);
      M.hub.compose(a3, q2, ONE);
    } else {
      // Slid forward; and leaning: turned about the lower edge of its back, which moves up to where the upper half of the back rests on the hoop's rim.
      const pr = P.prop,
        g = 0.53 * pr + P.nod,
        qy = -1.45,
        qz = -BACK;
      inOf(m4, DISK, 0, 0, 0, 0, 0, hr + 0.012 * k * sin(t * 83));
      inOf(
        M.hub,
        m4,
        0,
        qy + 1.87 * pr - (qy * cos(g) - qz * sin(g)) - P.sag,
        P.slide + qz - (qy * sin(g) + qz * cos(g)) + (P.bump ?? 0) + 1.2 * abs(P.tilt),
        g,
        P.tilt,
      );
      if (steep) {
        M.hub.decompose(tP, tQ, dump);
        const y = tP.y + lowest('hub', tQ, ZERO);
        if (y < 0.01) M.hub.elements[13] += 0.01 - y;
      }
    }
    // 40 teeth outside, 8 inside: five turns for one. The rubber wheels run on the tips of the teeth.
    const spin_ = turn - hr;
    inOf(M.cap, M.hub, 0, -PIN, 1.02);
    inOf(M.pin, M.hub, 0, -PIN, 0, 0, 0, P.free ? P.whirr : (spin_ * NR) / NP);
    for (let i = 0; i < 2; i++) {
      const s = sides[i],
        n = i ? 'L' : 'R',
        c = clamp01(P['t' + i]);
      footQ.setFromEuler(e.set(P['fp' + i], P['fw' + i], P['fr' + i], 'YXZ'));
      let low = 9;
      for (const p of UNDER) low = min(low, w.copy(p).applyQuaternion(footQ).y);
      footP.set(P['fx' + i], P['fy' + i] - low * (1 - ease((P['fy' + i] - 0.2) / 0.8)), P['fz' + i]);
      if (c > 0) {
        const d_ = up_ * (1 - ease((abs(P['tp' + i]) - 0.9) / 0.4));
        inOf(
          m4,
          M.hub,
          s * P['tx' + i] + d_ * 0.45 * N['s' + i].x,
          P['ty' + i] + d_ * 0.4 * N['k' + i].x,
          s * P['tz' + i],
          P['tp' + i] - d_ * (N['k' + i].x + s * 0.5 * N['s' + i].x),
          (s * PI) / 2 - P['tw' + i],
          P['tr' + i],
        );
        m4.decompose(tP, tQ, dump);
        if (c < 1) {
          footP.lerp(tP, c);
          footQ.slerp(tQ, c);
        } else {
          footP.copy(tP);
          footQ.copy(tQ);
        }
        let g = 9;
        for (const p of UNDER) g = min(g, w.copy(p).applyQuaternion(footQ).y);
        const by = 3.2 * c * (1 - c) * P['un' + i] * flat;
        /* a boot that goes in or out while he lies passes round the hip, not through it */ if (by > 0)
          footP.add(w.set(0, -1, -s).transformDirection(M.hub).multiplyScalar(by));
        footP.y = max(footP.y, 0.04 * min(1, 2 * c) - g);
      }
      M['foot' + n].compose(footP, footQ, ONE);
      a3.set(s * HIP[0], HIP[1], s * HIP[2]).applyMatrix4(M.hub);
      b3.set(0, ANKLE, 0).applyMatrix4(M['foot' + n]);
      const reach = THIGH + SHIN - 0.01,
        far = a3.distanceTo(b3);
      if (far > reach) {
        w.subVectors(a3, b3).multiplyScalar((far - reach) / far);
        footP.add(w);
        M['foot' + n].setPosition(footP);
        b3.add(w);
      }
      // Knees out over the toes; straight up when he sits (kn 1).
      pole.set(mix(0.75, 0.3, P.kn), mix(0.66, 1, P.kn), 0.12 * (1 - P.kn));
      {
        const un = P['un' + i];
        if (un > 0) {
          // Folded in: it bends outwards and down, clear of the floor when he lies. On its way there it swings round behind the hoop, on its way to the floor round the outside: never through the line from hip to ankle.
          w.set(mix(0.25, 0.7, flat), mix(-0.2, -0.36, flat), mix(1, -0.7, flat));
          if (c < 1 && flat > 0.5) {
            const o = 1 - c;
            w.multiplyScalar(c * c)
              .add(X.set(2, 0, 0.5).multiplyScalar(2 * o * c))
              .add(X.set(0.9, 0.34, -0.27).multiplyScalar(o * o));
          }
          const o = 1 - un;
          pole
            .multiplyScalar(o * o)
            .add(X.set(0, 0, 1.2).multiplyScalar(2 * o * un))
            .addScaledVector(w, un * un);
        }
      }
      pole.x *= s;
      pole.z *= s;
      pole.transformDirection(M.hub);
      bend(knee, a3, b3, THIGH, SHIN, pole);
      X.subVectors(b3, a3).normalize();
      w.copy(pole).addScaledVector(X, -pole.dot(X));
      const hinge = Z.clone().crossVectors(w, X).normalize();
      bone(M['thigh' + n], a3, knee, hinge);
      bone(M['shin' + n], knee, b3, hinge);
      // Spring arm: out of the groove first, then forward; round the corner first, then in over the eye.
      const f = max(0, P['fold' + i]),
        f1 = min(1, f),
        f2 = clamp01(f - 1),
        as = P['aside' + i],
        wx =
          mix(mix(REST[0], 2.3, ease(f1 / 0.55)), 0.47 + 0.62 * as - 0.05 * P.press, ease((f2 - 0.25) / 0.75)) +
          0.03 * s * P.quiver * f2,
        wy = mix(mix(REST[1], 0.95, f1), 0.36 + 0.1 * as, ease(f2)) + 0.045 * P.quiver * f2 - 0.05 * P.press * f2,
        wz =
          mix(mix(REST[2], 0.95, ease((f1 - 0.3) / 0.7)), 1.62 + 0.03 * as - 0.06 * P.press, ease(f2 / 0.6)) +
          0.15 * sin(PI * f2),
        dn = P['down' + i],
        dA = (1 - dn) ** 2,
        dB = 2 * dn * (1 - dn),
        dC = dn * dn; // down: from the eye past the mouth to the edge of the chin, and there it hangs
      a3.set(s * ARM[0], ARM[1], ARM[2]);
      b3.set(s * (wx * dA + 0.95 * dB + 1.62 * dC), wy * dA - 0.5 * dB - 0.62 * dC, wz * dA + 1.75 * dB + 1.5 * dC);
      {
        const o = 1 - f2,
          h = 2 * o * f2 * P.cover;
        pole.set(
          s * (0.6 * (1 - h) + 1.2 * h),
          mix(-0.85, -0.1, f1) * (1 - h) - 1.2 * h,
          (f1 * 0.3 + f2) * (1 - h) - 0.5 * h,
        );
      }
      /* the elbow goes down and out on the way, never through the line to the wheel */ bend(
        knee,
        a3,
        b3,
        AL,
        BL,
        pole,
      );
      w.set(0, 0, 1);
      a3.applyMatrix4(M.hub);
      knee.applyMatrix4(M.hub);
      b3.applyMatrix4(M.hub);
      w.transformDirection(M.hub);
      const axle = pole.copy(w);
      bone(M['arm' + n], a3, knee, axle.clone().addScaledVector(X.set(1, 0, 0).transformDirection(M.hub), 0.3 * s));
      bone(M['fork' + n], knee, b3, axle);
      // The wheel sits in the fork: its axle is the fork's x.
      M['wheel' + n].multiplyMatrices(
        M['fork' + n],
        tmp.compose(
          v.set(0, -BL, 0),
          q.setFromAxisAngle(X.set(1, 0, 0), P.free ? 3.2 * as + 0.3 * P.whirr : (spin_ * 2.18) / WHEEL),
          ONE,
        ),
      );
      m4.makeRotationY(PI / 2);
      M['wheel' + n].multiply(m4);
    }
    if (P.capoff >= 0 && fell) M.cap.copy(CAP0);
    if (P.capoff >= 0) toss('cap', P.capoff, [2.1, 4.4, 0, -PI / 2, 0], 12, 3);
    if (P.pop >= 0) toss('pin', P.pop, [-0.1, 3.9, 0, PI / 2, 0], 8, 2);
    if (burst) {
      let i = 0;
      const t_ = P.burst;
      for (const n of names) {
        i++;
        if (n === 'pin') lastOne(t_);
        else if (n === 'hub') drop(t_);
        else if (n === 'ring0') slap(n, t_, 0.3, 0.9, 0, LIE[n]);
        else if (n === 'ring1') slap(n, t_, 0.82, 4.2, 1, LIE[n]);
        else if (n === 'ring2') cradle(n, t_);
        else toss(n, t_, LIE[n], 7 + 5 * rnd(i, 4), 2);
      }
    }
    for (const n of names) M[n].decompose(J[n].position, J[n].quaternion, J[n].scale);
    // The dirt sticks to its pad.
    J.mud.visible = P.mud > 0;
    if (J.mud.visible) {
      const g = PAD0 + (MUD * TAU) / PADS;
      m4.multiplyMatrices(
        RING,
        tmp.compose(
          v.set(cos(g) * 2.8, sin(g) * 2.8, 0.55),
          q.setFromAxisAngle(X.set(0, 0, 1), g),
          one.setScalar(1.15 * sqrt(P.mud)),
        ),
      );
      m4.decompose(J.mud.position, J.mud.quaternion, J.mud.scale);
    }
    props();
    J.star.position.set(
      P.free ? P.bx : M.hub.elements[12],
      M.hub.elements[13] + (P.free ? 2.2 : mix(3.6, 2.1, abs(sin(lean)))),
      P.free ? P.bz : M.hub.elements[14],
    );
    live.dizzy = P.dizzy;
    const F = P.F,
      face = me.face;
    if (F && face) {
      if (F.mood === 'soft') {
        if (!soft) face.express('shock');
        face.express('blink', F.k);
      } else face.express(F.mood, F.k);
      soft = F.mood === 'soft';
      face.look(max(-1, min(1, F.look)), max(-1, min(1, F.up)));
      face.brow = F.brow;
      face.glow = F.glow;
      face.flash = clamp01(S.flash ?? 0);
      face.reduce = !!S.reduce;
    }
    const flash = me.paint?.shared?.uFlash;
    if (flash) flash.value = clamp01(S.flash ?? 0) * (S.reduce ? 0.02 : 0.1);
  }
  // The boards, each as far down as the hoop has pressed it, and the little ones. k = the board a little one begins on.
  const BIG = 1.3,
    G2 = 30,
    SEATZ = 2.5,
    HIGH = [0.95, 1.3, 1.65],
    hopTime = (h) => 2 * sqrt((2 * h) / G2),
    backHop = 0.42,
    SHIFT = [6.16, 6.07, 5.98];
  const tiltOf = (k, u) => {
    const x = abs(alongX(u) - KX[k]),
      free_ = P.lift - 0.03 + rim(max(0, x - KEYS.w)),
      top0 = KEYS.h + KEYS.th;
    let want = 1; // 1 = the little one's end is down, -1 = up
    if (k < 3)
      for (const [a, h] of [
        [THERE[k], HIGH[k]],
        [HOMEWARD[k], backHop],
      ]) {
        const l = a + hopTime(h);
        if (u >= a && u < l + 0.4) want = u < l ? -1 : 1 - 2 * exp(-(u - l) * 16) * cos((u - l) * 14);
      }
    else want = u < SLAM ? 1 : u < 6.26 ? -1 : 1 - 2 * exp(-(u - 6.26) * 16) * cos((u - 6.26) * 14);
    return max(-KEYS.tilt, min(want * KEYS.tilt, Math.asin(max(-1, min(1, (free_ - top0) / KEYS.z)))));
  };
  const endOf = (tilt) => KEYS.h + KEYS.th - (SEATZ - KEYS.z) * sin(tilt);
  function props() {
    const on = P.help >= 0;
    me.keys.visible = me.kid.visible = on;
    me.keys.count = me.kid.count = on ? 4 : 0;
    if (!on) return;
    const u = P.help,
      tilt = KX.map((_, k) => tiltOf(k, u)),
      xc = P.x;
    KX.forEach((x, k) =>
      me.keys.setMatrixAt(k, m4.compose(v.set(x, KEYS.h, KEYS.z), q.setFromEuler(e.set(tilt[k], 0, 0)), ONE)),
    );
    const place = (i, x, y, z, sq = 1, ry = 0, rz = 0) =>
        me.kid.setMatrixAt(
          i,
          m4.compose(
            v.set(x, y, z),
            q.setFromEuler(e.set(0, ry, rz, 'YXZ')),
            one.set(1 / sqrt(sq), sq, 1 / sqrt(sq)).multiplyScalar(BIG),
          ),
        ),
      squash = (a, k = 0.3) => (u > a ? k * exp(-(u - a) * 9) * cos((u - a) * 24) : 0),
      top = endOf(-KEYS.tilt);
    for (let k = 0; k < 3; k++) {
      const a = THERE[k],
        b = HOMEWARD[k],
        near = beat(u, a - 0.75, a - 0.3, a - 0.1, a),
        S0 = SHIFT[k],
        c = clamp01((u - S0) / 0.28);
      let y = endOf(tilt[k]),
        x = KX[k],
        sq = 1 + 0.05 * sin(u * 9 + k * 2) - 0.2 * near,
        ry = 0.35 * sin(k * 2.1 + u);
      for (const [t0, h] of [
        [a, HIGH[k]],
        [b, backHop],
      ]) {
        const s = u - t0,
          T0 = hopTime(h);
        if (s >= 0 && s < T0) {
          y = top + (G2 / 2) * s * (T0 - s);
          sq = 1.18 - 0.2 * (s / T0);
          ry += h > 1 ? TAU * ease(s / T0) : 0;
        }
        sq -= squash(t0 + T0);
      }
      if (c > 0) {
        x = mix(KX[k], KX[k + 1], c);
        y = mix(endOf(tilt[k]), endOf(tilt[k + 1]), c) + 3.2 * c * (1 - c);
        sq = c < 1 ? 1.12 : 1 - squash(S0 + 0.28);
        ry = 0.35 * sin((c < 1 ? k : k + 1) * 2.1 + u) + 0.9 * sin(PI * c);
      }
      place(k, x, y, SEATZ, sq, ry);
    }
    // The one that flies: up past his right side, down on top of his hoop, home on it, off at the bottom, and on to the first board.
    const s = u - SLAM,
      T0 = PLOP - SLAM,
      A = PI / 2 + (X1 + 0.3 - xc) / R - (u < HOMEW ? (X1 + 0.3 - xc) / R : 0),
      ringY = R + P.lift,
      down = tw(A, PI / 2 + 0.15, PI / 2 + 0.9),
      rr = mix(R, 2.35, down),
      px = xc + cos(A) * rr,
      py = ringY + sin(A) * rr - 0.45 * down,
      pz = mix(0.05, 0.98, down),
      OFF = SET + 0.06,
      F1_ = [X0 - 0.7, 2.75];
    if (s < 0) {
      const near = beat(u, SLAM - 0.7, SLAM - 0.35, SLAM - 0.05, SLAM);
      place(3, KX[3], endOf(tilt[3]), SEATZ, 1 + 0.05 * sin(u * 9 + 6) - 0.2 * near, 0.35 * sin(6.3 + u));
    } else if (s < T0) {
      const y1 = ringY + R,
        g = 34,
        v0 = (y1 - top) / T0 + (g / 2) * T0,
        k = s / T0;
      place(
        3,
        KX[3] + 1.9 * sin(PI * k) + (xc - KX[3]) * k,
        top + v0 * s - (g / 2) * s * s,
        mix(SEATZ, 0.05, ease(k)),
        1.2 - 0.15 * k,
        0,
        -2 * TAU * ease(k),
      );
    } else if (u < OFF)
      place(
        3,
        px,
        py,
        pz,
        1 - squash(PLOP, 0.4) + 0.05 * sin(u * 8),
        0.2 * sin(u * 3),
        0.1 * sin(u * 5) + 0.12 * tw(u, HOMEW, HOMEW + 0.3) * out(u, SET - 0.4, SET),
      );
    else {
      const c = clamp01((u - OFF) / 0.26),
        d = clamp01((u - 6.22) / 0.27);
      let x = mix(px, F1_[0], c),
        y = mix(py, 0, c) + 1.6 * c * (1 - c),
        z = mix(pz, F1_[1], c),
        sq = c < 1 ? 1.1 : 1 - squash(OFF + 0.26);
      if (d > 0) {
        x = mix(F1_[0], KX[0], d);
        y = mix(0, endOf(tilt[0]), d) + 3.4 * d * (1 - d);
        z = mix(F1_[1], SEATZ, d);
        sq = d < 1 ? 1.12 : 1 - squash(6.49);
      }
      place(3, x, y, z, sq, mix(0, 0.35 * sin(u), d) + 0.7 * sin(PI * d));
    }
    me.keys.instanceMatrix.needsUpdate = me.kid.instanceMatrix.needsUpdate = true;
  }

  const BLEND = Object.keys(fresh());
  // Hit while he lies flat or still rings down in the opening: he gets from there into what follows, joint by joint (gravitydrop/seam.js).
  const carry = makeSeam(
    me,
    'hub>ring0>ring1 ring0>ring2 hub>cap hub>pin hub>arm*>fork*>wheel* hub>thigh*>shin*>foot*',
  );
  function pose(s) {
    S = s;
    const { time: t = 0, phase: k = 'idle' } = s,
      old = P,
      key = k + (s.mode ?? '') + (s.extra?.act ?? '');
    const m = s.move ?? 0,
      seam = key !== wasK || t < wasT || abs(m - wasM) > 0.4;
    wasM = m;
    if (seam) {
      start = wasK ? t : -1e9;
      fell =
        (k === 'ouch' || (k === 'act' && s.extra?.act === 'disarmed')) &&
        t >= wasT &&
        t - wasT < 0.3 &&
        old.a > 0.8 &&
        !old.free &&
        old.burst < 0;
      if (fell) CAP0.copy(M.cap);
      carry.next(s, wasK, wasT, fell);
    }
    aim(s);
    if (seam) {
      from =
        (fell || !['ouch', 'die'].includes(k)) &&
        t >= wasT &&
        t - wasT < 0.12 &&
        old.burst < 0 &&
        old.free === P.free &&
        old.help < 0 &&
        P.help < 0
          ? old
          : null;
      // Caught while he still rings down: what counts is how hoop and block lie (w with r, w with f), and each goes the short way.
      if (from && fell) {
        const near = (x, to) => x - TAU * round((x - to) / TAU),
          w0 = near(old.w, P.w);
        from = { ...old, w: w0, r: near(old.w + old.r, P.w + P.r) - w0, f: near(old.w + old.f, P.w + P.f) - w0 };
      }
    }
    wasK = key;
    wasT = t;
    // What was cut short fades into what comes next. The hoop takes the short way round, but always to where its scars belong.
    const left = from ? 1 - ease((t - start) / 0.14) : 0,
      goal = left > 0 ? { ...P } : P;
    if (left > 0)
      for (const n of BLEND) {
        let f = from[n];
        if (['f', 'w', 'r', 'bry', 'fw0', 'fw1'].includes(n) && !(fell && 'fwr'.includes(n)))
          f -= TAU * round((f - P[n]) / TAU);
        else if (n === 'whirr') continue;
        P[n] = mix(P[n], f, left);
      }
    if (left > 0 && left < 1)
      for (let i = 0; i < 2; i++) {
        const way =
          hypot(goal['fx' + i] - from['fx' + i], goal['fz' + i] - from['fz' + i]) +
          0.6 * abs(sin((goal['fw' + i] - from['fw' + i]) / 2)) +
          abs(goal['t' + i] - from['t' + i]);
        if (way > 0.02) P['fy' + i] += min(0.34, 0.06 + way * 0.5) * sin(PI * left);
      }
    carry.free();
    apply();
    carry.mend(S.time ?? 0);
  }

  // ---- things that happen once: [second, what]
  const emit = (n, o) => me.fx?.emit(n, o),
    dust = (x, z, n = 4, r = 0.2) => emit('puff', { on: J.all, x, y: 0.05, z, n, r }),
    circle_ = (x, y, z, r, life = 0.26, color = 'cream', wide = 0.05) =>
      emit('slash', { on: J.all, x, y, z, axis: [0, 1, 0], dir: [0, 0, 1], r, sweep: 6, wide, life, color });
  const land = (x, z) => () => {
      dust(x - 1.6, z - 0.6, 3, 0.16);
      dust(x + 1.6, z + 0.6, 3, 0.16);
      N.r.v += 1;
    },
    seams = () => {
      for (let i = 0; i < 3; i++) {
        const a = 120 * i * RAD;
        w.set(cos(a) * BEAD, sin(a) * BEAD, 0.6).applyMatrix4(RING);
        emit('sparks', {
          on: J.all,
          x: w.x,
          y: w.y,
          z: w.z,
          dir: [cos(a), 0.4, 0.8],
          n: 5,
          speed: 3,
          spread: 0.8,
          life: 0.35,
        });
      }
    };
  const shine_ = () => {
      w.set(cos(PADAT) * 2.75, sin(PADAT) * 2.75, 0.75).applyMatrix4(DISK);
      emit('clink', { on: J.all, x: w.x, y: w.y, z: w.z, dir: [0.3, 0.3, 1], r: 0.3 });
    },
    crumbs = () => {
      w.set(cos(PADAT) * 2.7, sin(PADAT) * 2.7, 0.8).applyMatrix4(DISK);
      emit('puff', { on: J.all, x: w.x, y: w.y, z: w.z, dir: [0.4, -0.3, 0.6], n: 2, r: 0.1, speed: 1 });
    },
    tick_ = () => {
      dust(P.x + 0.3, 0.3, 2, 0.1);
      N.r.v -= 0.5;
    };
  const CUES = {
      notice: [
        [
          0.33,
          () => {
            dust(1.9, 1.1, 3, 0.18);
            dust(-1.9, -1.1, 3, 0.18);
            N.r.v -= 1.5;
          },
        ],
      ],
      wind: [
        [
          STOP,
          () => {
            circle_(FROM, 0.15, 0, 1.6, 0.3);
            emit('slam', { on: J.all, x: FROM, y: 0, z: 0, r: 0.9, cracks: false, star: false });
            N.r.v += 2;
          },
        ],
      ],
      strike: [
        [
          0.0,
          () => {
            dust(FROM - 0.4, 0, 10, 0.36);
            emit('slam', { on: J.all, x: FROM, y: 0, z: 0, r: 0.8, cracks: false });
          },
        ],
        ...[0.35, 0.65, 0.95, 1.25, 1.55].map((a) => [
          a,
          () => {
            emit('puff', { on: J.all, x: P.x, y: 0.05, z: P.z, n: 4, r: 0.24 });
            emit('slash', {
              on: J.all,
              x: P.x,
              y: centre.y,
              z: P.z,
              axis: [sin(P.w), 0.4, cos(P.w)],
              dir: [cos(P.w), 0.3, -sin(P.w)],
              r: 1.4,
              sweep: -2.4,
              wide: 0.07,
              life: 0.24,
              color: 'cream',
            });
          },
        ]),
        [
          LOOP,
          () => {
            emit('slam', { on: J.all, x: P.x, y: 0, z: P.z, r: 1.6, cracks: true, star: false });
            dust(P.x, P.z, 8, 0.3);
          },
        ],
        ...[0.25, 0.42, 0.6, 0.8].map((k, i) => [
          LOOP + SPIN * k,
          () => circle_(0, 1.0 + i * 1.3, 0, 1.4, 0.26, 'cream', 0.06),
        ]),
      ],
      // The sound of it: a ring on the floor each time the edge comes round, quicker and quicker, and one great one at the end.
      recover: [
        ...RINGS.map((a, i) => [
          a,
          () => {
            circle_(P.x, 0.12, P.z, 1.4 + 0.02 * i, 0.2, 'cream', 0.045);
            if (i % 2) dust(P.x + sin(P.w) * 2.9, P.z + cos(P.w) * 2.9, 2, 0.14);
          },
        ]),
        [
          FLAT,
          () => {
            emit('slam', { on: J.all, x: 0, y: 0, z: -R, r: 1.7, cracks: false });
            for (let i = 0; i < 6; i++) dust(sin(i) * 3, -R + cos(i) * 3, 3, 0.22);
          },
        ],
        [FLAT + 0.32, () => dust(0, -R - 2, 4, 0.18)],
        [
          UPS + 0.34,
          () => {
            dust(1.8, 1.2, 6, 0.22);
            emit('slam', { on: J.all, x: 1.8, y: 0, z: 1.2, r: 0.6, cracks: false, star: false });
          },
        ],
        [
          TRY + 1.32,
          () => {
            emit('slam', { on: J.all, x: 0, y: 0, z: -R, r: 1.4, cracks: false, star: false });
            dust(0, -2 * R, 6, 0.26);
          },
        ],
        [
          FEET,
          () => {
            land(0, 0)();
            N.r.v += 3;
          },
        ],
      ],
      windfetch: [
        [0.46, land(0, 0)],
        [1.55, () => dust(1.9, 1.0, 3, 0.16)],
      ],
      strikefetch: [
        [
          0.0,
          () => {
            dust(0, 0, 8, 0.3);
            circle_(0, 0.15, 0, 1.4);
          },
        ],
        [0.27, () => dust(1.9, 1.0, 5, 0.18)],
        [0.72, () => dust(P.x, P.z, 6, 0.24)],
        [
          1.62,
          () => {
            dust(P.x, P.z, 8, 0.3);
          },
        ],
        [1.93, () => dust(1.9, 1.0, 4, 0.16)],
      ],
      recoverfetch: [
        [
          0.0,
          () => {
            emit('clink', { on: J.hub, x: 0, y: 1.5, z: 1.3, dir: [0, 0.5, 1], r: 0.6 });
            dust(P.x, P.z, 9, 0.3);
            N.s0.v += 4;
            N.s1.v += 4;
          },
        ],
        [0.75, () => dust(P.x, P.z, 5, 0.22)],
        [1.27, land(0, 0)],
      ],
      gasp: [[0.33, land(0, 0)]],
      panic: [0.17, 0.34, 0.51, 0.68, 0.85, 1.02, 1.2, 1.37].map((a) => [a, () => dust(P.x, 0, 3, 0.18)]),
      laugh: [0.3, 0.68, 1.05, 1.38].map((a) => [a, () => dust(P.x, 0, 2, 0.13)]),
      stun: [
        [0.02, () => emit('chips', { on: J.hub, x: 0, y: 0.4, z: 1.45, dir: [0, 0.4, 1], n: 4, colors: ['yellow'] })],
      ],
      actfidget: [
        ...[0.73, 1.18, 1.63].map((a) => [a, tick_]),
        [2.6, crumbs],
        [2.82, crumbs],
        [3.04, crumbs],
        [3.4, shine_],
        [3.75, shine_],
        [
          5.2,
          () => {
            w.set(2.8, -0.9, 0.6).applyMatrix4(DISK);
            emit('clink', { on: J.all, x: w.x, y: w.y, z: w.z, dir: [1, 0, 0.6], r: 0.35 });
          },
        ],
        [
          7.54,
          () => {
            dust(2.4, 1.2, 6, 0.22);
          },
        ],
      ],
      acthelps: [
        [PUSH + 0.02, () => dust(X0 - 1.9, -1.1, 4, 0.18)],
        ...THERE.slice(0, 3).map((a, k) => [a, () => dust(KX[k], 2.9, 2, 0.11)]),
        [
          SLAM,
          () => {
            emit('slam', { on: J.all, x: X1, y: 0.05, z: 0, r: 1.1, cracks: false, star: false });
            dust(X1, 2.9, 5, 0.2);
            N.a.v += 0.5;
          },
        ],
        [
          PLOP,
          () => {
            emit('puff', { on: J.all, x: P.x, y: 2 * R + 0.2, z: 0.1, n: 3, r: 0.12 });
            N.a.v += 0.7;
          },
        ],
        [HOMEW + 0.04, () => dust(X1 + 1.9, 1.1, 4, 0.18)],
        [SET - 0.12, () => dust(X0 - 1.9, -1.1, 3, 0.16)],
        [SET + 0.32, () => dust(X0 - 0.7, 2.75, 2, 0.1)],
      ],
      actdisarmed: [
        [
          0.0,
          () => {
            emit('clink', { on: J.hub, x: 0, y: -PIN, z: 1.35, dir: [0.2, 0.3, 1], r: 0.55 });
            emit('sparks', { on: J.hub, x: 0, y: -PIN, z: 1.2, dir: [0.3, 0.6, 1], n: 16 });
          },
        ],
        [
          0.155,
          () =>
            fell &&
            (dust(1.8, 1.2, 6, 0.22),
            emit('slam', { on: J.all, x: 1.8, y: 0, z: 1.2, r: 0.6, cracks: false, star: false })),
        ],
        [0.54, () => dust(0, -SLIP, 5, 0.22)],
        [0.72, () => dust(-1.9, -1.1, 3, 0.16)],
        ...[0.4, 0.75, 1.1].map((a) => [LOOSE + a, () => dust(P.x, P.z, 3, 0.18)]),
        ...AWAYRINGS.map((a, i) => [LOOSE + a, () => circle_(HOME[0], 0.12, HOME[1], 1.4, 0.2, 'cream', 0.045)]),
        [LOOSE + FREE + DROP, () => emit('slam', { on: J.all, x: HOME[0], y: 0, z: HOME[1], r: 1.5, cracks: false })],
        [SPUN + 0.4 + LATE, () => circle_(SIDE + 0.8, 2.2, 0.2, 1.1, 0.3)],
        [SPUN + 0.8 + LATE, () => circle_(SIDE + 0.8, 3.4, 0.2, 1.1, 0.3)],
        [LOST + LATE, () => emit('sparks', { on: J.hub, x: 0, y: -PIN, z: 0.5, dir: [0, 0.2, 1], n: 12 })],
        [
          SITS + LATE,
          () => {
            dust(SIDE, 0.4, 9, 0.28);
            N.rx.v += 2;
          },
        ],
      ],
      die: [
        [
          0.0,
          () => emit('chips', { on: J.hub, x: 0, y: 0.4, z: 1.45, dir: [0, 0.3, 1], n: 6, colors: ['yellow', 'red'] }),
        ],
        ...KNOCKS.map((a, i) => [
          a,
          () => {
            seams();
            dust(-1.1, 0.2, 3 + 2 * i, 0.2 + 0.05 * i);
            dust(1.1, 0.2, 3 + 2 * i, 0.2 + 0.05 * i);
            emit('slam', { on: J.all, x: P.x, y: 0, z: 0, r: 0.55 + 0.25 * i, cracks: false, star: false });
          },
        ]),
        [
          BURST,
          () => {
            emit('slam', { on: J.all, x: 0, y: 0, z: 0, r: 2.1 });
            emit('puff', { on: J.all, x: 0, y: 3.4, z: 0, kind: 'steam', n: 12, r: 0.4, speed: 3 });
            emit('chips', {
              on: J.all,
              x: 0,
              y: 3.6,
              z: 0,
              n: 20,
              speed: 5,
              colors: ['red', 'yellow', 'blue', 'steel'],
            });
            circle_(0, 3, 0, 1.7, 0.3, 'cream', 0.08);
          },
        ],
        [BURST + CHIN, () => dust(0.1, 0.7, 7, 0.26)],
        [BURST + 0.3, () => dust(3.2, 0.3, 4, 0.2)],
        [BURST + LEANS, () => dust(1.4, 0.8, 4, 0.18)],
        [
          BURST + 0.82,
          () => {
            dust(-0.8, -4.4, 4, 0.22);
            dust(2.6, -4.4, 4, 0.22);
          },
        ],
        [BURST + EDGE, () => dust(OVER[0], OVER[1], 4, 0.2)],
        [
          BURST + TIP + TIPS,
          () => {
            dust(-6.4, -1, 3, 0.2);
            dust(-3, -1.4, 3, 0.2);
          },
        ],
        [BURST + 2.5, () => dust(P0[0], P0[1], 3, 0.12)],
      ],
    },
    P0 = [1.6, 3.7];
  const LAST = {
    notice: D.notice,
    wind: D.wind,
    strike: D.strike,
    recover: D.rec,
    windfetch: D.fWind,
    strikefetch: D.fetch,
    recoverfetch: D.fRec,
    gasp: D.gasp,
    panic: D.panic,
    laugh: D.laugh,
    stun: D.stun,
    actfidget: 9,
    acthelps: D.help,
    actdisarmed: D.off,
    die: D.die,
  };
  function cues() {
    const key = S.phase + (S.mode === 'fetch' ? 'fetch' : '') + (S.phase === 'act' ? (S.extra?.act ?? '') : ''),
      u0 = clamp01(S.p ?? 0) * (LAST[key] ?? 1),
      u = fell && key === 'actdisarmed' ? floorTime(u0) : u0;
    if (key !== cueKey || u < cueAt) {
      cueAt = -1e-6;
      cueKey = key;
    }
    for (const [at, what] of CUES[key] ?? []) if (at > cueAt && at <= u && u - at < 0.2) what();
    cueAt = u;
  }

  // ---- time passes
  const root = V(),
    rootWas = V(),
    spot = V(),
    was = V(),
    vel = V(),
    acc = V(),
    back_ = new T.Quaternion();
  let seen = 0;
  function tick(dt) {
    if (dt > 0) {
      dt = min(dt, 0.1);
      const size = me.root.scale.x || 1;
      cues();
      root.copy(me.root.position).divideScalar(size);
      const go = hypot(root.x - rootWas.x, root.z - rootWas.z) / dt;
      speed = go > 0.4 && go < 14 ? mix(speed ?? go, go, 0.35) : null;
      rootWas.copy(root);
      // Everything loose lags behind the hub: his own hang in the hoop, the boots when they dangle.
      spot.setFromMatrixPosition(M.hub).add(root);
      acc.set(0, 0, 0);
      if (seen && spot.distanceTo(was) < 40 * dt + 0.3) {
        v.copy(spot).sub(was).divideScalar(dt);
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
      was.copy(spot);
      back_.setFromRotationMatrix(M.hub).invert();
      acc.applyQuaternion(back_).multiplyScalar(P.calm);
      if (P.burst < 0) {
        run(N.r, dt, acc.x * 0.06);
        run(N.a, dt, acc.z * 0.012);
        run(N.rx, dt, -acc.z * 0.04 + acc.y * 0.01);
        run(N.rz, dt, acc.x * 0.04);
        for (const i of [0, 1]) {
          run(N['s' + i], dt, -acc.x * 0.14);
          run(N['k' + i], dt, -acc.y * 0.12);
        }
      }
      // Thunder: each pad that comes down claps up dust, more of it the harder he drives.
      const pad = floor((-PI / 2 - PAD0 - P.f) / (TAU / PADS));
      padAt -= dt;
      if (pad !== padWas && padAt <= 0 && P.burst < 0 && !P.free && P.lift < 0.1 && abs(P.a) < 0.9) {
        padAt = 0.055;
        if (S.phase !== 'idle' || S.move > 0) {
          const g = P.grind;
          emit('puff', {
            on: J.all,
            x: P.x + (g > 0 ? 0.9 : 0),
            y: 0.04,
            z: P.z + 0.5 * cos(P.w),
            n: 1 + round(2 * g),
            r: 0.09 + 0.12 * g,
            speed: 1 + g,
          });
        }
      }
      padWas = pad;
      // Steel on the floor: sparks and dust while the hoop spins faster than it rolls.
      zapAt -= dt;
      if (P.grind > 0 && zapAt <= 0 && P.burst < 0) {
        zapAt = 0.045;
        const s = P.back ? 1 : -1,
          cx = cos(P.w),
          cz = -sin(P.w);
        emit('sparks', {
          on: J.all,
          x: P.x,
          y: 0.08,
          z: P.z + 0.5 * cos(P.w),
          dir: [s * cx, 0.35, s * cz],
          n: 2 + round(5 * P.grind),
          speed: 3 + 5 * P.grind,
          spread: 0.35,
          life: 0.45,
        });
        if (rnd(floor(P.t * 60)) < 0.3 + 0.4 * P.grind)
          emit('puff', {
            on: J.all,
            x: P.x + s * cx * 0.8,
            y: 0.1,
            z: P.z + s * cz * 0.8,
            dir: [s * cx, 0.4, s * cz],
            n: 1,
            r: 0.16 + 0.2 * P.grind,
            speed: 2,
          });
      }
      const n = floor(((S.time ?? 0) + 1.3) / 3.1);
      if (n !== winks) {
        winks = n;
        if (S.phase === 'idle') me.face?.blink?.();
      }
      carry.free();
      apply();
      carry.mend(S.time ?? 0);
    }
    me.face?.tick?.(dt);
  }
  pose(S);
  return {
    pose,
    tick,
    punch([x, , z], power = 1) {
      N.r.v -= 4 * x * power;
      N.a.v += 1.2 * z * power;
      N.rx.v += 2 * z * power;
      N.rz.v -= 2 * x * power;
      for (const i of [0, 1]) N['k' + i].v += 3 * power;
    },
  };
}
