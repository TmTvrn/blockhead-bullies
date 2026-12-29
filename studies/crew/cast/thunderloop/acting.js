// How the thunder loop moves. A wheel can not roll face first: so he tacks at you like a sailing boat, and does everything else in circles.
//   numbers.js, times.js, rolling.js      places, when what happens, and the paths of a rolling hoop
//   pose.js, clips-*.js, ride.js          a clip writes the pose of this moment: plain numbers
//   joints.js, legs.js, arms.js, pieces.js, boards.js      put the pose onto every part: hoop and block, boots, spring arms, what has come off, the toy he plays for the little ones
//   cues.js                               effects
// Here everything comes together: pose() asks a clip and moves the joints, tick() lets the springs run. All that one of him remembers is in `him`; the files keep nothing themselves, because two can live at once.
// Hit while he lies flat after the main attack (him.fell): Punched keeps him down, and Disarmed begins on the floor: jolt, up over the boot, and the hoop goes off from there.
// `die` is for the WHOLE bully only (showroom, clip by clip): it begins with hoop, cap and pinion on. After Disarmed or Surrender he bursts through kit/burst.js, from the pose he is in; never play `die` there.
import * as T from 'three';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { actOf } from '../../kit/acts.js';
import { makeSeam } from '../../kit/seam.js';
import { free as spring, swing } from '../../kit/springs.js';
import { Sway, pace } from '../../kit/sway.js';
import { weld } from '../../kit/weld.js';
import { disarmed, surrender } from './clips-broken.js';
import { coin } from './clips-coin.js';
import { die, helps } from './clips-end.js';
import { aimFetch, back, fetching } from './clips-fetch.js';
import { fidget } from './clips-fidget.js';
import { dizzy, gasp, ouch, panic } from './clips-hurt.js';
import { laugh, notice, sleep, walk } from './clips-idle.js';
import { strike, wind } from './clips-loop.js';
import { burnPads, playCues, thunder } from './cues.js';
import { apply } from './joints.js';
import { R } from './model.js';
import { TACK, TAU } from './numbers.js';
import { hullsOf } from './pieces.js';
import { SOLID, TURNS, fresh } from './pose.js';
import { TOTAL } from './times.js';
const { PI, abs, floor, hypot, min, round, sin } = Math;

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
const act = (name, seconds, o) => ['act', seconds, { ...o, extra: { act: name } }];
export const REEL = {
  'Loop the loop!': [
    ['notice', TOTAL.notice],
    ['wind', TOTAL.wind],
    ['strike', TOTAL.strike],
    ['recover', TOTAL.recover],
  ],
  'Fetch!': [
    ['wind', TOTAL.fWind, { mode: 'fetch' }],
    ['strike', TOTAL.fetch, { mode: 'fetch' }],
    ['recover', TOTAL.fRec, { mode: 'fetch' }],
  ],
  Walk: [['idle', TACK * 4, { move: 1 }]],
  Fidget: [act('fidget', TOTAL.fidget, { calm: true })],
  Laugh: [['laugh', TOTAL.laugh]],
  Gasp: [['gasp', TOTAL.gasp]],
  Panic: [['panic', TOTAL.panic]],
  Punched: [['ouch', TOTAL.ouch, { hit: 1 }]],
  Dizzy: [['stun', TOTAL.stun, { hit: 1 }]],
  Disarmed: [act('disarmed', TOTAL.disarmed, { hit: 1 })],
  Surrender: [act('surrender', TOTAL.surrender)],
  Helps: [act('helps', TOTAL.helps), act('helps', TOTAL.helps)],
  'Knocked out': [['die', TOTAL.die]],
};

// Which clip plays, and how many seconds its 0..1 are.
const CLIPS = {
    notice: [notice, TOTAL.notice],
    wind: [wind, TOTAL.wind],
    strike: [strike, TOTAL.strike],
    recover: [coin, TOTAL.recover],
    laugh: [laugh, TOTAL.laugh],
    gasp: [gasp, TOTAL.gasp],
    panic: [panic, TOTAL.panic],
    ouch: [ouch, TOTAL.ouch],
    stun: [dizzy, TOTAL.stun],
    sleep: [sleep, 1],
    die: [die, TOTAL.die],
  },
  FETCH = {
    ...CLIPS,
    wind: [aimFetch, TOTAL.fWind],
    strike: [fetching, TOTAL.fetch],
    recover: [back, TOTAL.fRec],
  },
  ACTS = {
    fidget: [fidget, TOTAL.fidget],
    disarmed: [disarmed, TOTAL.disarmed],
    surrender: [surrender, TOTAL.surrender],
    helps: [helps, TOTAL.helps],
  };

// Everything one of him is and remembers.
function makeHim(me) {
  const J = me.joints,
    PROPS = ['all', 'star', 'mud'],
    names = Object.keys(J).filter((n) => !PROPS.includes(n) && !n.startsWith('stump')),
    { hull, middle } = hullsOf(J, names);
  return {
    me,
    J,
    live: (me.live = { dizzy: 0 }),
    asked: { time: 0, phase: 'idle', p: 0 }, // what pose() was asked for last
    P: fresh(), // the pose, see pose.js
    // Springs: the hub in the hoop, the hoop's lean, each boot outwards and upwards, the hub on its own legs.
    G: {
      r: spring(7.5, 0.14, 0.4),
      a: spring(11, 0.16, 0.12),
      s0: spring(12, 0.14, 0.4),
      s1: spring(10.5, 0.14, 0.4),
      k0: spring(13, 0.14, 0.4),
      k1: spring(11.5, 0.14, 0.4),
      rx: spring(11, 0.2, 0.2),
      rz: spring(10, 0.2, 0.2),
    },
    names, // his parts
    hull, // of each part, see pieces.js
    middle,
    at: Object.fromEntries(names.map((n) => [n, new T.Matrix4()])), // where each part is, in the space of `all`
    centre: new T.Vector3(), // the hoop: its middle, how it stands, and how it has turned
    disk: new T.Matrix4(),
    ring: new T.Matrix4(),
    fell: false, // he was hit while he lay flat
    capWas: new T.Matrix4(), // where his cap was then
    gag: -1, // how many seconds of the two gags have gone while he only stands there; below 0: none
    isSoft: false, // his eyes are shut in a fright
    clip: { id: '', at: -9, move: 0, since: -9, from: null }, // which clip played last and when, since when it plays, the pose it came from
    cue: { clip: '', at: 0, pad: 0, nextPuff: 0, nextSpark: 0 }, // see cues.js
    winks: 0,
    speed: null,
    // Hit while he lies flat or still rings down in the opening, he gets from there into what follows joint by joint (kit/seam.js).
    seam: makeSeam(me, 'hub>ring0>ring1 ring0>ring2 hub>cap hub>pin hub>arm*>fork*>wheel* hub>thigh*>shin*>foot*'),
    sway: new Sway(160),
    here: new T.Vector3(),
    hereWas: new T.Vector3(),
  };
}

// ---- the pose of this moment
function idle(him, t, move, isCalm, flash) {
  const { P } = him;
  walk(him, t, move);
  if (isCalm && move < 0.01) {
    // Calm for seven seconds, then the two gags, never one that has already begun.
    const u = (t % 16) - 7;
    if (t - him.clip.since >= u - (u < 4.6 ? 0.25 : 4.7)) {
      fidget(him, u);
      him.gag = u;
    }
  }
  if (flash > 0.42) P.F.mood = 'stun';
  P.r += 0.2 * clamp01(flash);
}
function aim(him) {
  const { time: t = 0, phase = 'idle', move = 0, flash = 0, mode, reduce = false, extra } = him.asked,
    p = clamp01(him.asked.p ?? 0),
    P = (him.P = fresh()),
    b = sin(1.5 * t);
  him.gag = -1;
  P.t = t;
  P.calm = reduce ? 0.35 : 1;
  // At rest he is a cyclist at a crossing: weight on the front boot, the hoop rocks to and fro under him, the face stays dead level.
  P.x = (0.16 + 0.21 * b) * P.calm;
  P.f = -P.x / R;
  P.a = 0.02 * sin(1.1 * t) * P.calm;
  P.F.look = 0.25 * sin(1.5 * t - 0.6) * (phase === 'idle' ? 1 : 0);
  if (phase === 'idle') idle(him, t, move, extra?.calm, flash);
  else {
    const clip = phase === 'act' ? actOf('thunderloop', ACTS, extra?.act) : (mode === 'fetch' ? FETCH : CLIPS)[phase];
    if (clip) clip[0](him, p * clip[1]);
  }
}
function show(him) {
  const { seam, asked } = him;
  seam.free();
  apply(him);
  seam.mend(asked.time ?? 0);
}
const nearest = (x, to) => x - TAU * round((x - to) / TAU);
// What was cut short fades into what comes next. Not a blow, unless he lay there, and nothing that flies.
function comesFrom(him, t, before) {
  const { asked, clip, fell, P } = him,
    follows = t >= clip.at && t - clip.at < 0.12,
    isBlow = asked.phase === 'ouch' || asked.phase === 'die';
  if ((isBlow && !fell) || !follows || before.burst >= 0 || before.free !== P.free) return null;
  if (before.help >= 0 || P.help >= 0) return null;
  if (!fell) return before;
  // Caught while he still rings down: what counts is how hoop and block lie (w with r, w with f), and each goes the short way.
  const w = nearest(before.w, P.w);
  return {
    ...before,
    w,
    r: nearest(before.w + before.r, P.w + P.r) - w,
    f: nearest(before.w + before.f, P.w + P.f) - w,
  };
}
// left = how much of the old pose still counts. The hoop takes the short way round, but always to where its scars belong.
function fade({ P, fell }, from, left) {
  const way = (i) =>
      hypot(P['fx' + i] - from['fx' + i], P['fz' + i] - from['fz' + i]) +
      0.6 * abs(sin((P['fw' + i] - from['fw' + i]) / 2)) +
      abs(P['t' + i] - from['t' + i]),
    ways = [way(0), way(1)];
  for (const n in P) {
    if (SOLID.has(n)) continue;
    const isShort = fell && (n === 'f' || n === 'w' || n === 'r');
    P[n] = mix(P[n], TURNS.has(n) && !isShort ? nearest(from[n], P[n]) : from[n], left);
  }
  // A boot that has to go somewhere else takes a step.
  if (left < 1)
    ways.forEach((far, i) => {
      if (far > 0.02) P['fy' + i] += min(0.34, 0.06 + far * 0.5) * sin(PI * left);
    });
}
// A blow that finds him flat on the floor.
const isDown = ({ phase, extra }, t, { at }, before) =>
  (phase === 'ouch' || (phase === 'act' && extra?.act === 'disarmed')) &&
  t >= at &&
  t - at < 0.3 &&
  before.a > 0.8 &&
  !before.free &&
  before.burst < 0;
function pose(him, asked) {
  const { time: t = 0, phase = 'idle' } = asked,
    { clip, seam } = him,
    before = him.P,
    id = phase + (asked.mode ?? '') + (asked.extra?.act ?? ''),
    move = asked.move ?? 0,
    isNew = id !== clip.id || t < clip.at || abs(move - clip.move) > 0.4;
  him.asked = asked;
  if (isNew) {
    clip.since = clip.id ? t : -1e9;
    him.fell = isDown(asked, t, clip, before);
    if (him.fell) him.capWas.copy(him.at.cap);
    seam.next(asked, clip.id, clip.at, him.fell);
  }
  aim(him);
  if (isNew) clip.from = comesFrom(him, t, before);
  clip.id = id;
  clip.at = t;
  clip.move = move;
  const left = clip.from ? 1 - ease((t - clip.since) / 0.14) : 0;
  if (left > 0) fade(him, clip.from, left);
  show(him);
}

// ---- time passes
const spot = new T.Vector3(),
  turned = new T.Quaternion(); // only for the length of one call
// push = how the hub is thrown about. Everything loose lags behind it: his own hang in the hoop, the boots when they dangle.
function rattle(G, dt, push) {
  swing(G.r, dt, push.x * 0.06);
  swing(G.a, dt, push.z * 0.012);
  swing(G.rx, dt, -push.z * 0.04 + push.y * 0.01);
  swing(G.rz, dt, push.x * 0.04);
  for (const i of [0, 1]) {
    swing(G['s' + i], dt, -push.x * 0.14);
    swing(G['k' + i], dt, -push.y * 0.12);
  }
}
function tick(him, dt) {
  const { me, P, asked, at, here, sway } = him;
  if (dt > 0) {
    dt = min(dt, 0.1);
    playCues(him);
    here.copy(me.root.position).divideScalar(me.root.scale.x || 1);
    him.speed = pace(him.speed, here, him.hereWas, dt);
    spot.setFromMatrixPosition(at.hub).add(here);
    turned.setFromRotationMatrix(at.hub).invert();
    const push = sway.follow(spot, dt).applyQuaternion(turned).multiplyScalar(P.calm);
    if (P.burst < 0) rattle(him.G, dt, push);
    thunder(him, dt);
    burnPads(him, dt);
    const winks = floor(((asked.time ?? 0) + 1.3) / 3.1);
    if (winks !== him.winks) {
      him.winks = winks;
      if (asked.phase === 'idle') me.face?.blink?.();
    }
    show(him);
  }
  me.face?.tick?.(dt);
}

export function makeActing(me) {
  weld(me);
  const him = makeHim(me),
    { G } = him;
  pose(him, him.asked);
  return {
    pose: (s) => pose(him, s),
    tick: (dt) => tick(him, dt),
    // A blow knocks at everything loose, whatever he is doing. The direction in his own space.
    punch([x, , z], power = 1) {
      G.r.v -= 4 * x * power;
      G.a.v += 1.2 * z * power;
      G.rx.v += 2 * z * power;
      G.rz.v -= 2 * x * power;
      G.k0.v += 3 * power;
      G.k1.v += 3 * power;
    },
  };
}
