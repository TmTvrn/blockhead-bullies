// How Sweeper moves. He is clockwork, and he cannot bear a speck on his floor.
//   numbers.js, times.js               places and sizes; when what happens, in seconds of the clip
//   pose.js, nut.js                    what a pose is made of; the speck on his floor
//   clips-*.js                         a clip writes the pose of this moment: plain numbers
//   joints.js, clockwork.js            put the pose onto his joints; his springs, hulls, flights and boots
//   cues.js                            effects
// Here everything comes together: pose() asks a clip and moves the joints, tick() lets time pass. All that one Sweeper remembers is in `him`; the files keep nothing themselves, because two of them can live at once.
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { makeSeam } from '../../kit/seam.js';
import { clock } from '../../kit/stuff.js';
import { weld } from '../../kit/weld.js';
import { disarmed, surrender } from './clips-bare.js';
import { dies } from './clips-end.js';
import { helps } from './clips-helps.js';
import { dizzy, gasp, held, ouch, panic, thrown } from './clips-hurt.js';
import { fidget, laugh, nod, notice, sleep, ticking, walk } from './clips-idle.js';
import { sits } from './clips-sits.js';
import { sweep, wind } from './clips-sweep.js';
import { exact, raiseHand, tickTock } from './clips-tick.js';
import { Q, TAU, V, hulls, run, spring } from './clockwork.js';
import { dustOfLogs, happen, jolt } from './cues.js';
import { PIECES, apply, under } from './joints.js';
import { STAND } from './model.js';
import { LEAN } from './numbers.js';
import { fresh, freshFace } from './pose.js';
import { LEN } from './times.js';
const { floor, hypot, max, min, round } = Math;

export const CARD = {
  name: 'Sweeper',
  line: 'He cannot bear a single speck on his floor.',
  weapon:
    'Two studded logs sweep round him close to the floor, slowly like a clock hand and then much too fast: jump over them',
  tool: 'After the sweep the logs stand straight out: hit the brass pin on each elbow and the log drops off',
  helps: 'Presses planting holes into a garden bed, in perfect rows',
  size: [2.95, 2.5, 15.5],
};
const act = (what, o) => [['act', LEN[what], { ...o, extra: { act: what } }]];
export const REEL = {
  'Clean sweep!': [
    ['notice', LEN.notice],
    ['wind', LEN.wind],
    ['strike', LEN.strike],
    ['recover', LEN.recover],
  ],
  'Tick, tock': [
    ['notice', LEN.notice],
    ['wind', LEN.windtick, { mode: 'tick' }],
    ['strike', LEN.striketick, { mode: 'tick' }],
    ['recover', LEN.recovertick, { mode: 'tick' }],
  ],
  Walk: [['idle', 3.2, { move: 1 }]],
  Fidget: act('fidget', { calm: true }),
  Laugh: [['laugh', 2]],
  Gasp: [['gasp', 0.95]],
  Panic: [['panic', 1.8]],
  Punched: [['ouch', 0.55, { hit: 1 }]],
  Dizzy: [['stun', 2, { hit: 1 }]],
  Disarmed: [...act('disarmed'), ...act('surrender')],
  Surrender: act('surrender'),
  Helps: act('helps'),
  'Knocked out': [['die', LEN.die]],
};

// Which clip plays, and how many seconds its 0..1 are.
const CLIPS = {
    notice: [notice, LEN.notice],
    wind: [wind, LEN.wind],
    strike: [sweep, LEN.strike],
    recover: [sits, LEN.recover],
    laugh: [laugh, 1],
    gasp: [gasp, 1],
    panic: [panic, 1],
    ouch: [ouch, 1],
    stun: [dizzy, 1],
    die: [dies, LEN.die],
    sleep: [sleep, 1],
    held: [held, 1],
    thrown: [thrown, 1],
  },
  TICKS = {
    wind: [raiseHand, LEN.windtick],
    strike: [tickTock, LEN.striketick],
    recover: [exact, LEN.recovertick],
    // Not in his reel, only when somebody leaves the mode standing: then they get no further than their first second.
    notice: [CLIPS.notice[0], 1],
    die: [CLIPS.die[0], 1],
  },
  ACTS = {
    disarmed: [disarmed, LEN.disarmed],
    surrender: [surrender, LEN.surrender],
    helps: [helps, LEN.helps],
    fidget: [fidget, LEN.fidget],
  },
  NOD = [nod, 1];
const clipOf = (phase, mode, act) =>
  phase === 'act' ? (ACTS[act] ?? NOD) : (mode === 'tick' && TICKS[phase]) || CLIPS[phase];

// Everything one Sweeper is and remembers.
function makeHim(me) {
  const J = me.joints,
    hull = hulls(J, new Set([...Object.keys(PIECES), 'nut']));
  return {
    me,
    J,
    live: (me.live = { dizzy: 0 }),
    hull, // the outermost corners of a joint
    seat: 0.008 - under(hull, Q(-LEAN)) - STAND, // how much lower he is when he sits
    asked: { time: 0, phase: 'idle', p: 0 }, // what pose() was asked for last
    P: fresh(), // the pose and the face, see pose.js
    F: freshFace(),
    G: {
      rx: spring(12, 0.2, 0.25, 0.2),
      rz: spring(12, 0.2, 0.25, 0.2),
      y: spring(19, 0.26, 0.2, 0.2),
      s: spring(24, 0.2, 0.12, 0.16),
      tx: spring(15, 0.13, 0.3, 0.13),
      tz: spring(16, 0.13, 0.3, 0.13),
      eL: spring(13, 0.2, 0.1, 0.2),
      eR: spring(14, 0.2, 0.1, 0.2),
      lid: spring(30, 0.16, 0, 0.12),
      lt: spring(26, 0.12, 0, 0.12),
      plate: spring(70, 0.1, 0, 0.06),
      key: spring(40, 0.14, 0.5, 0.6),
    },
    // Which log he has lost already. `lost` is looked at when a clip begins, `late` until he folds up after the sweep: a story never changes in the middle of a beat.
    lost: { L: false, R: false },
    late: { L: false, R: false },
    clip: { id: '', phase: '', at: -9, since: -9, from: null, downed: false }, // which clip played last and when, since when it plays, the pose it came from
    told: { id: '', p: 0 }, // how far cues.js has come
    speed: null, // how fast he really goes
    seen: 0, // for how many pictures (up to 2) his way over the floor is known
    place: V(),
    pace: V(),
    turned: 0, // how far the logs have flown since the last dust, and where the ring was
    ring: 0,
    winks: 0,
    apart: false,
    keyAt: J.key.position.clone(),
    keyTurn: J.key.quaternion.clone(),
    // Hit while he lies, sits or hangs in the opening: `downed`. He gets from there into what follows joint by joint (kit/seam.js), so his own fade is off then.
    seam: makeSeam(me, 'body>thigh*>leg*>boot* body>ring>race ring>arm*>latch*'),
  };
}

// ---- the pose of this moment
function aim(him) {
  const { time: t = 0, phase = 'idle', move = 0, flash = 0, mode = '', reduce = false, extra } = him.asked,
    P = (him.P = fresh()),
    F = (him.F = freshFace());
  P.t = t;
  P.calm = reduce ? 0.35 : 1;
  ticking(him);
  if (phase === 'idle') {
    walk(him, move);
    if (flash > 0.42) F.mood = 'stun';
    P.rx -= 0.12 * clamp01(flash);
    return;
  }
  const clip = clipOf(phase, mode, extra?.act);
  if (clip) clip[0](him, clip[1] * clamp01(him.asked.p ?? 0));
}
const look = ({ J }, o) => {
  for (const n of ['L', 'R']) o[n] = !!J['arm' + n].userData.off;
};
const SOLID = new Set(['t', 'calm', 'boom', 'offL', 'offR', 'dizzy', 'sit', 'RL', 'RR']),
  ROUND = ['ry', 'fy', 'Y', 'key']; // turns: they take the short way
// Out of the pose he was in into the new one.
function blend({ P, clip }, t) {
  const left = clip.from ? 1 - ease((t - clip.since) / 0.16) : 0;
  if (!(left > 0)) return;
  const from = { ...clip.from, fx: clip.from.fx ?? clip.from.x, fz: clip.from.fz ?? clip.from.z };
  P.fx ??= P.x;
  P.fz ??= P.z;
  for (const n of ROUND) from[n] -= TAU * round((from[n] - P[n]) / TAU);
  for (const n in P) if (!SOLID.has(n)) P[n] = mix(P[n], from[n], left);
}
const fades = ({ P, lost }, old, phase, mode) =>
  phase !== 'strike' &&
  phase !== 'die' &&
  !(phase === 'recover' && lost.L && !mode) &&
  old.boom < 0 &&
  old.offL === P.offL &&
  old.offR === P.offR;
function show(him) {
  him.seam.free();
  apply(him);
  him.seam.mend(him.asked.time ?? 0);
}
function pose(him, s) {
  const { clip, seam } = him,
    { time: t = 0, phase = 'idle' } = s,
    id = phase + (s.mode ?? '') + (s.extra?.act ?? '') + (phase === 'idle' && s.move > 0.01 ? 'walk' : ''),
    other = id !== clip.id,
    begins = other || t < clip.at,
    old = him.P;
  him.asked = s;
  clock.value = s.time ?? 0;
  if (begins && !(phase === 'recover' && clip.phase === 'strike')) look(him, him.lost);
  if (phase !== 'recover' || (s.p ?? 0) * LEN.recover < 3.5 || other) look(him, him.late);
  aim(him);
  if (begins) {
    clip.downed = seam.next(s, clip.id, clip.at);
    const follows = !clip.downed && t >= clip.at && t - clip.at < 0.12;
    clip.from = follows && fades(him, old, phase, s.mode) ? old : null;
    clip.since = t;
  }
  clip.id = id;
  clip.at = t;
  clip.phase = phase;
  blend(him, t);
  show(him);
}

// ---- time passes
const push = V(), // only for the length of one call
  went = V(),
  UP = V(0, 1, 0),
  HEAVY = ['rx', 'rz', 'y', 's'];
// How he is thrown about: his change of speed over the floor, seen from him.
function thrownAbout(him, dt) {
  const { root } = him.me,
    { place, pace } = him;
  went.copy(place);
  place.copy(root.position).divideScalar(root.scale.x || 1);
  went.subVectors(place, went).divideScalar(dt);
  const fast = hypot(went.x, went.z);
  him.speed = him.seen && fast > 0.4 && fast < 14 ? mix(him.speed ?? fast, fast, 0.35) : null;
  push.set(0, 0, 0);
  if (him.seen > 1 && fast < 14)
    push
      .copy(went)
      .sub(pace)
      .divideScalar(max(dt, 1 / 60))
      .clampLength(0, 60)
      .applyAxisAngle(UP, -root.rotation.y);
  pace.copy(went);
  him.seen = min(2, him.seen + 1);
}
function swing({ P, G, asked }, dt) {
  const ax = push.x * P.calm,
    az = push.z * P.calm;
  if (asked.phase === 'strike' || asked.phase === 'die')
    for (const n of HEAVY) if (G[n].was !== null) G[n].was = mix(P[n], G[n].was, 0.3);
  run(G.rx, dt, P.rx, -az * 0.05);
  run(G.rz, dt, P.rz, ax * 0.05);
  run(G.y, dt, P.y);
  run(G.s, dt, P.s);
  run(G.tx, dt, P.rx + P.tx, -az * 0.04);
  run(G.tz, dt, P.rz + P.tz, ax * 0.04);
  run(G.eL, dt, P.Y + P.AL);
  run(G.eR, dt, P.Y - P.AR);
  run(G.lid, dt, 0);
  run(G.lt, dt, 0);
  run(G.plate, dt, 0);
  run(G.key, dt, P.key);
}
function tick(him, dt) {
  const { face } = him.me;
  if (dt > 0) {
    dt = min(dt, 0.1);
    thrownAbout(him, dt);
    swing(him, dt);
    dustOfLogs(him, dt);
    happen(him);
    const winks = floor(((him.asked.time ?? 0) + 0.4) / 2.9);
    if (winks !== him.winks) {
      him.winks = winks;
      if (him.asked.phase === 'idle') face.blink();
    }
    show(him);
  }
  face.tick(dt);
}

export function makeActing(me) {
  weld(me);
  me.tip = me.joints.lid;
  const him = makeHim(me),
    { G } = him;
  pose(him, him.asked);
  return {
    pose: (s) => pose(him, s),
    tick: (dt) => tick(him, dt),
    punch([x, , z], power = 1) {
      G.rx.v += 4 * z * power;
      G.rz.v -= 4 * x * power;
      jolt(him, 2 * power);
    },
  };
}
