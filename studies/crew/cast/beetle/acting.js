// How the beetle moves. He believes he is a grand champion: every fight starts with a bow and the full ceremony.
//   numbers.js, times.js     sizes; when what happens
//   pose.js, clips-*.js      a clip writes the pose of this moment: plain numbers
//   joints.js, door.js       put the pose and the springs onto his joints; his wing cases as two doors
//   loose.js, hulls.js       what broke off flies, exact at any time; the outermost corners of each part, for the floor
//   cues.js                  effects
// Here everything comes together: pose() asks a clip and moves the joints, tick() lets time pass. All that one beetle remembers is in `him`; the files keep nothing themselves, because two of them can live at once.
import * as T from 'three';
import { PI, max, min, sin } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { tween } from '../../kit/fall.js';
import { makeSeam } from '../../kit/seam.js';
import { split } from '../../kit/split.js';
import { run, springOf as spring } from '../../kit/springs.js';
import { clock } from '../../kit/stuff.js';
import { Sway, pace } from '../../kit/sway.js';
import { weld } from '../../kit/weld.js';
import { disarmed, surrender } from './clips-bare.js';
import { brace, clap, rung } from './clips-clap.js';
import { die } from './clips-end.js';
import { helps } from './clips-helps.js';
import { gasp, ouch, panic, stun } from './clips-hurt.js';
import { fidget, laugh, notice, sleep, walk } from './clips-idle.js';
import { over } from './clips-over.js';
import { ceremony, charge } from './clips-sumo.js';
import { jolt, playCues } from './cues.js';
import { hullsOf } from './hulls.js';
import { apply } from './joints.js';
import { V } from './numbers.js';
import { FOOT, fresh, heavy, off } from './pose.js';
import { TOTAL } from './times.js';
const { exp, floor, hypot, round } = Math;

export const CARD = {
  name: 'Bonzo',
  line: 'A grand champion of the ring who bows first, charges second and thinks last.',
  weapon: 'He spreads his horns, scrapes the floor with them, charges and flips you over his back.',
  tool: 'Punch the brass hinge pins of the horns while he bows or lies on his back: first one falls, then the other.',
  helps: 'His horns carry beams and little passengers, very carefully.',
  size: [2.1, 3.7, 11],
};
const act = (what, time) => ['act', time, { extra: { act: what } }];
export const REEL = {
  'Sumo!': [
    ['notice', TOTAL.notice],
    ['wind', TOTAL.wind],
    ['strike', TOTAL.strike],
    ['recover', TOTAL.recover],
  ],
  'Horn clap!': [
    ['notice', TOTAL.notice],
    ['wind', TOTAL.brace, { mode: 'clap' }],
    ['strike', TOTAL.clap, { mode: 'clap' }],
    ['recover', TOTAL.rung, { mode: 'clap' }],
  ],
  Walk: [['idle', 2.4, { move: 1 }]],
  Fidget: [['idle', TOTAL.fidget, { calm: true }]],
  Laugh: [['laugh', TOTAL.laugh]],
  Gasp: [['gasp', TOTAL.gasp]],
  Panic: [['panic', TOTAL.panic]],
  Punched: [['ouch', TOTAL.ouch, { hit: 1 }]],
  Dizzy: [['stun', TOTAL.stun, { hit: 1 }]],
  Disarmed: [act('disarmed', TOTAL.disarmed)],
  Surrender: [act('surrender', TOTAL.surrender)],
  Helps: [act('helps', TOTAL.helps), act('helps', TOTAL.helps)],
  'Knocked out': [['die', TOTAL.die]],
};

// Which clip plays, how many seconds its 0..1 are (or 1, if it counts in parts of itself), and what cues.js calls it.
const CLIPS = {
    notice: [notice, 1],
    wind: [ceremony, TOTAL.wind, 'sumo'],
    strike: [charge, TOTAL.strike, 'charge'],
    recover: [over, TOTAL.recover, 'over'],
    laugh: [laugh, TOTAL.laugh],
    gasp: [gasp, 1],
    panic: [panic, TOTAL.panic],
    ouch: [ouch, 1],
    stun: [stun, TOTAL.stun],
    die: [die, TOTAL.die],
    sleep: [sleep, 1],
  },
  CLAPS = {
    wind: [brace, TOTAL.brace, 'brace'],
    strike: [clap, TOTAL.clap, 'clap'],
    recover: [rung, TOTAL.rung, 'rung'],
  },
  ACTS = {
    disarmed: [disarmed, TOTAL.disarmed, 'disarmed'],
    surrender: [surrender, TOTAL.surrender, 'surrender'],
    helps: [helps, TOTAL.helps, 'helps'],
  };
const clipOf = ({ phase, mode, extra }) =>
  phase === 'act' ? ACTS[extra?.act] : (mode === 'clap' && CLAPS[phase]) || CLIPS[phase];

// Everything one beetle is and remembers.
function makeHim(me) {
  const J = me.joints,
    pal = J.pal.children.find((m) => m.isMesh);
  return {
    me,
    J,
    live: (me.live = { dizzy: 0 }),
    hull: hullsOf(J), // see hulls.js
    home: Object.fromEntries(Object.entries(J).map(([n, j]) => [n, j.position.clone()])),
    placed: Object.fromEntries(Object.keys(J).map((n) => [n, new T.Matrix4()])), // how each joint stands, seen from the floor
    palMesh: pal, // the friend he carries, and his corners as he was built
    palBase: pal.geometry.attributes.position.array.slice(),
    asked: { time: 0, phase: 'idle', p: 0 }, // what pose() was asked for last
    P: fresh(), // the pose, see pose.js
    springs: {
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
    },
    clip: { id: '', at: -9, since: -9, from: null, fade: 0.14, downed: false }, // which clip played last and when, since when it plays, the pose it came from and how long that fades
    started: {}, // from where each loose part flies, see loose.js
    restedAt: 0, // when he began to stand still, his gags count from there
    lost: { L: false, R: false }, // which horns are gone, and which was the last: +1 = left
    lastOff: 1,
    played: { clip: '', at: 0 }, // how far the cues are
    speed: null, // how fast he really goes
    root: V(),
    rootWas: V(),
    sway: new Sway(220),
    fanAt: 0,
    winks: 0,
    // Hit while he lies, sits or hangs in the opening: `downed`. He gets from there into what follows joint by joint (kit/seam.js), so his own fade is off then.
    seam: makeSeam(me, 'body>beam body>thighF*>shinF*>footF* body>thighB*>shinB*>footB*'),
  };
}

// ---- the pose of this moment
// Resting: he breathes with his shoulders, the horns drift.
function breathe({ P }) {
  const { t, calm } = P,
    br = sin(2.1 * t);
  P.y = -0.03 + 0.05 * br * calm;
  P.k = 0.1 + 0.025 * sin(2.1 * t - 0.7) * calm;
  P.qL = 0.02 + 0.03 * br * calm;
  P.qR = 0.02 + 0.03 * sin(2.1 * t - 0.3) * calm;
  P.hrx = 0.02 * sin(2.1 * t - 1);
  P.hood = 0.02 + 0.02 * br;
  P.rz = 0.012 * sin(1.3 * t) * calm;
}
// One heavy horn pulls him over to its side; how much it may in this clip.
function pull({ P, asked: { phase = 'idle', mode = '' } }) {
  if (phase === 'idle' || phase === 'notice' || phase === 'wind') return 1;
  if (phase === 'strike' && !mode) return 1 - tween(P.ct, 0.7, 0.8);
  if (phase === 'recover') return mode ? 1 : tween(P.ct, 3.6, 3.95);
  return 0;
}
function aim(him) {
  const { time: t = 0, phase = 'idle', p = 0, move = 0, flash = 0, reduce = false, extra } = him.asked,
    P = (him.P = fresh()),
    clip = clipOf(him.asked);
  P.t = t;
  P.calm = reduce ? 0.35 : 1;
  P.gone = 0; // how many horns fly or lie; 3 = he has come apart
  P.clip = clip?.[2] ?? phase;
  P.ct = 0; // seconds into the clip
  breathe(him);
  walk(him, move);
  if (clip) clip[0](him, (P.ct = p * clip[1]));
  else if (phase === 'idle' && extra?.calm && move < 0.01) {
    P.clip = 'fidget';
    P.ct = p > 0 ? p * TOTAL.fidget : max(0, ((t - him.restedAt) % 12) - 3);
    fidget(him, P.ct);
  }
  const h = heavy(him);
  if (h) {
    const w = pull(him);
    P.rz -= 0.1 * h * w;
    P.x += 0.16 * h * w;
    P.hrz += 0.05 * h * w;
  }
  if ((phase === 'idle' || phase === 'recover') && flash > 0) {
    P.rx -= 0.14 * clamp01(flash);
    P.hood += 0.2 * clamp01(flash);
    if (flash > 0.42) P.F.mood = 'stun';
  }
}
const SOLID = new Set(['t', 'ct', 'calm', 'gone', 'fork', 'slide', 'up']);
// Out of the pose he was in into the new one. A foot that has to go somewhere else is lifted on the way.
function blend({ P, asked, clip }, t) {
  const { from } = clip,
    left = from ? 1 - ease((t - clip.since) / clip.fade) : 0;
  if (!(left > 0)) return;
  from.rz -= 2 * PI * round((from.rz - P.rz) / (2 * PI));
  for (const n in P) if (typeof P[n] === 'number' && !SOLID.has(n)) P[n] = mix(P[n], from[n] ?? P[n], left);
  if (asked.move > 0.01) return;
  for (const f of FOOT) {
    const d = left * hypot(from[f.x] - P[f.x], from[f.z] - P[f.z]);
    if (d > 0.004 && P[f.a] === 0) P[f.y] = max(P[f.y], 0.05 + 0.3 * min(1, d) * hop(left));
  }
}
function show(him) {
  him.seam.free();
  apply(him);
  him.seam.mend(him.asked.time ?? 0);
}
const idOf = ({ phase = 'idle', mode, extra, move, p }) => {
  const how = phase !== 'idle' ? '' : move > 0.01 ? 'go' : extra?.calm && p > 0 ? 'gag' : '';
  return phase + (mode ?? '') + (extra?.act ?? '') + how;
};
function pose(him, s) {
  const { clip, lost, seam, P: old } = him,
    { time: t = 0, phase = 'idle', mode, move, p } = s,
    id = idOf(s);
  for (const n of ['L', 'R']) {
    const gone = off(him, n);
    if (gone && !lost[n]) him.lastOff = n === 'L' ? 1 : -1;
    lost[n] = gone;
  }
  him.asked = s;
  clock.value = t;
  const goesOn = t >= clip.at && t - clip.at < 0.12;
  if (!goesOn || phase !== 'idle' || move > 0.01 || p > 0) him.restedAt = t;
  aim(him);
  if (id !== clip.id || t < clip.at) {
    clip.downed = seam.next(s, clip.id, clip.at);
    const { gone } = him.P,
      whole = gone < 3 && ((old.gone ?? 0) === gone || off(him, 'L') || off(him, 'R')),
      ownStart = phase === 'ouch' || (!mode && (phase === 'recover' || phase === 'strike')); // these begin where the one before ends
    clip.from = goesOn && whole && !clip.downed && !ownStart ? old : null;
    clip.fade = old.clip === 'fidget' || clip.id === 'idlego' ? 0.24 : 0.14;
    clip.since = t;
    him.started = {};
  }
  clip.id = id;
  clip.at = t;
  blend(him, t);
  show(him);
}

// ---- time passes
const top = V(), // only for the length of one tick
  turned = new T.Quaternion();
const forget = (...list) => {
  for (const s of list) s.was = null;
};
// How his head is thrown about, seen from his body.
function thrownAbout(him, dt) {
  const { me, J, root } = him,
    { position, quaternion } = J.body;
  root.copy(me.root.position).divideScalar(me.root.scale.x || 1);
  top.set(0, 1.5, 1.5).applyQuaternion(quaternion).add(position).add(root);
  him.speed = pace(him.speed, root, him.rootWas, dt);
  return him.sway.follow(top, dt).applyQuaternion(turned.copy(quaternion).invert()).multiplyScalar(him.P.calm);
}
const quiet = (s, k) => {
  s.x *= k;
  s.v = 0;
  s.was = null;
};
function swing(him, a, dt) {
  const { P, springs: X } = him,
    lies = P.over > 0.02;
  if (lies) forget(X.rx, X.rz, X.y);
  run(X.rx, dt, lies ? 0 : P.rx, -a.z * 0.03);
  run(X.rz, dt, lies ? 0 : P.rz, a.x * 0.03);
  run(X.y, dt, lies || P.gone === 3 ? 0 : P.y, 0);
  if (lies) forget(X.rx, X.rz, X.y);
  if (P.clip === 'clap' && P.ct > 0.06 && P.ct < 0.2) {
    // the tips meet when the pose says so
    quiet(X.hL, exp(-dt * 40));
    quiet(X.hR, exp(-dt * 40));
  }
  run(X.hL, dt, P.qL, -a.y * 0.1 + a.x * 0.16);
  run(X.hR, dt, P.qR, -a.y * 0.1 - a.x * 0.16);
  run(X.k, dt, P.k, -a.z * 0.14 - a.y * 0.05);
  run(X.nod, dt, P.hrx, a.y * 0.1);
  run(X.tilt, dt, P.hrz, a.x * 0.1);
  run(X.hood, dt, P.hood, -a.y * 0.35);
  shutter(X.cL, P.cL, P, a, dt);
  shutter(X.cR, P.cR, P, a, dt);
}
// A wing case knocks against his body when it shuts; on his back they are held.
function shutter(s, open, { over }, a, dt) {
  if (over >= 1) {
    quiet(s, exp(-dt * 30));
    return;
  }
  run(s, dt, open, -a.y * 0.35);
  if (!(open + s.x < 0)) return;
  s.x = -open;
  if (s.v < 0) s.v *= -0.36;
}
function tick(him, dt) {
  const { P, me, asked } = him;
  if (dt > 0) {
    dt = min(dt, 0.1);
    swing(him, thrownAbout(him, dt), dt);
    him.fanAt = (him.fanAt + dt * min(P.fan, 60)) % (2 * PI);
    if (!Number.isFinite(him.fanAt)) him.fanAt = 0;
    playCues(him);
    const winks = floor(((asked.time ?? 0) + 1.1) / 3.1);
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
  split(me, 'yoke', 2, (v) => (v.x > 0 ? 0 : 1)); // two hinges with nothing between them
  const him = makeHim(me),
    { springs } = him;
  pose(him, him.asked);
  return {
    pose: (s) => pose(him, s),
    tick: (dt) => tick(him, dt),
    punch([x, , z], power = 1) {
      springs.rx.v += 2 * z * power;
      springs.rz.v -= 2 * x * power;
      jolt(him, 4 * power);
    },
  };
}
