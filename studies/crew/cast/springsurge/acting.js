// Springsurge: a round housing full of spring, wound far too tight. Read first: the clip files (what he does), joints.js (what the numbers mean), band.js (the ribbon).
import * as T from 'three';
import { feel } from '../../../../game/src/actors/kit/feel.js';
import { ease, hop, mix } from '../../../../game/src/core/math.js';
import { Floor } from '../../kit/acting/floor.js';
import { sadMouth } from '../../kit/sadmouth.js';
import { makeSeam } from '../../kit/seam.js';
import { split } from '../../kit/split.js';
import { run, springOf } from '../../kit/springs.js';
import { clock } from '../../kit/stuff.js';
import { Sway } from '../../kit/sway.js';
import { weld } from '../../kit/weld.js';
import { letGo, notice, windUp } from './clips-attack.js';
import { die, surrender } from './clips-end.js';
import { helps } from './clips-helps.js';
import { disarmed, gasp, ouch, panic, stun } from './clips-hurt.js';
import { fidget, laugh, nod, sleep, stand, waddle } from './clips-idle.js';
import { inhale, slap, toots } from './clips-toot.js';
import { happen } from './cues.js';
import { apply, makeShape } from './joints.js';
import { NONE, SPEED, V } from './numbers.js';
import { FOOT, SOLID, fresh } from './pose.js';
import { bare, leave } from './spill.js';
import {
  DIE,
  FIDGET,
  GASP,
  HELPS,
  INHALE,
  LAUGH,
  OFF,
  OUCH,
  RECOVER,
  SLAP,
  STRIKE,
  STUN,
  SUR,
  TOOTS,
  WIND,
} from './times.js';
const { abs, cos, floor, hypot, max, min, sin } = Math;
export const CARD = {
  name: 'Springsurge',
  line: 'Wound far too tight, and he does the winding himself.',
  weapon: 'A roll of spring steel under his chin that shoots out along the floor like a carpet',
  tool: 'Jump the ribbon. While it lies there limp, knock the brass clamp off the left end of the slot: the whole spring runs out of him with a sigh.',
  helps:
    'Lets his ribbon out one click at a time and pushes the cart of a little one out of the mud, holding his breath so that nothing jerks',
  size: [2.0, 2.5, 12],
};
const act = (what, time) => [['act', time, { extra: { act: what } }]];
export const REEL = {
  'Overwound!': [
    ['notice', 0.5],
    ['wind', WIND],
    ['strike', STRIKE],
    ['recover', RECOVER],
  ],
  'Blow-out': [
    ['notice', 0.4],
    ['wind', INHALE, { mode: 'toot' }],
    ['strike', TOOTS, { mode: 'toot' }],
    ['recover', SLAP, { mode: 'toot' }],
  ],
  Walk: [['idle', 2.6, { move: 1 }]],
  Fidget: [['act', FIDGET, { calm: true, extra: { act: 'fidget' } }]],
  Laugh: [['laugh', LAUGH]],
  Gasp: [['gasp', GASP]],
  Panic: [['panic', 1.7]],
  Punched: [['ouch', OUCH, { hit: 1 }]],
  Dizzy: [['stun', STUN, { hit: 1 }]],
  Disarmed: act('disarmed', OFF),
  Surrender: act('surrender', SUR),
  Helps: act('helps', HELPS),
  'Knocked out': [['die', DIE]],
};

const START = { time: 0, phase: 'idle', p: 0 };
// A small sad mouth: the open one of 'shock' upside down and pressed flat.
function small(y, low, high) {
  const middle = (low + high) / 2;
  return middle - 0.5 * (y - middle);
}

// Everything about ONE of him: two may be on the stage.
function makeHim(me) {
  const J = me.joints;
  me.live = { dizzy: 0, sigh: 0 }; // read by the stage: stars and a sigh over his head
  return {
    me,
    J,
    live: me.live,
    band: me.ribbon.band,
    floor: new Floor(me),
    sway: new Sway(120),
    seam: makeSeam(me, 'body>rod*>leg*>boot*'),
    sad: sadMouth(me, 25, small),
    rest: Object.fromEntries(Object.keys(J).map((n) => [n, [J[n].position.clone(), J[n].quaternion.clone()]])),
    keyRest: J.key.rotation.clone(),
    shape: makeShape(),
    asked: START,
    P: fresh(),
    clip: { id: '', at: -9, since: -9, from: null, downed: false }, // which one runs, when it was last asked for, since when, the pose before it, was he on the floor
    G: {
      // what swings on after him
      y: springOf(17, 0.15, 0.1, 0.22),
      rx: springOf(13, 0.13, 0.12, 0.13),
      rz: springOf(13, 0.13, 0.12, 0.13),
      fr: springOf(30, 0.12, 0, 0.07),
      key: springOf(22, 0.09, 0, 0.5),
      q: springOf(15, 0.11, 0.1, 0.35),
      wave: springOf(9, 0.16, 0.5, 0.5),
    },
    lost: false, // the clamp is gone, knocked off in a fight
    spilled: { age: -1, at: 0, before: 99 }, // seconds since then, the clock of that, and what it was when he gave up
    heap: [0, 0, 0], // how far his spring lies from him: [x, z, yaw] in his own space, and what it was when he gave up
    heapWas: [0, 0, 0],
    heard: new Set(), // what is happening and has been heard
    way: 0, // how far he has walked, from where, and which way he looked
    placeWas: V(),
    seen: false,
    yawWas: 0,
    winks: 0,
  };
}

// ---- which clip: clip(him, p, seconds, extra)
const TOOT = { wind: (him, p) => inhale(him, p * INHALE, 1), strike: toots, recover: slap },
  ACT = { disarmed, surrender, helps, fidget },
  CLIP = {
    notice,
    wind: windUp,
    strike: (him, p) => letGo(him, p * STRIKE),
    recover: (him, p) => letGo(him, STRIKE + p * RECOVER),
    laugh,
    gasp,
    panic,
    ouch,
    stun,
    die,
    sleep,
    act: nod,
  },
  clipOf = (phase, mode, act) => (mode === 'toot' && TOOT[phase]) || (phase === 'act' && ACT[act]) || CLIP[phase];
const whole = (t, long) => (((t % long) + long) % long) / long;
function aim(him, s) {
  const { time: t = 0, phase = 'idle', p = 0, move = 0, flash = 0, reduce = false } = s,
    extra = s.extra ?? NONE,
    P = (him.P = fresh()),
    idle = phase === 'idle',
    clip = clipOf(phase, s.mode, extra.act);
  P.t = t;
  P.calm = reduce ? 0.35 : 1;
  P.k = phase;
  stand(P, t, phase, move);
  if (move > 0.01) waddle(him, move);
  const f = feel(t, phase, p, { extra, reduce }, 9.4);
  if (f.mood && !idle) {
    P.F.mood = f.mood;
    P.F.look = f.look;
  }
  if (clip) clip(him, p, t, extra);
  else if (idle && extra.calm && move < 0.01) fidget(him, whole(t, FIDGET));
  if (idle && flash > 0.42) P.F.mood = 'stun';
}

// ---- one picture
// Is the clamp still on, and if not, since when.
function look(him, t) {
  const { spilled, heap } = him;
  him.lost = !!him.J.clamp.userData.off;
  if (!him.lost) {
    spilled.age = -1;
    heap.fill(0);
  } else if (spilled.age < 0) spilled.age = 0;
  else spilled.age += max(0, min(0.25, t - spilled.at));
  spilled.at = t;
}
// A new clip begins: may it start from the pose he was in?
function begin(him, s, old) {
  const { P, clip } = him,
    { time: t = 0, phase = 'idle' } = s,
    act = phase === 'act' ? s.extra?.act : '',
    downed = him.seam.next(s, clip.id, clip.at),
    follows = t >= clip.at && t - clip.at < 0.12 && !old.die,
    abrupt =
      phase === 'strike' ||
      (phase === 'recover' && s.mode !== 'toot') ||
      (!downed && (phase === 'ouch' || act === 'surrender')),
    sameSpring = (him.lost && act !== 'disarmed') || old.free === P.free;
  clip.downed = downed;
  clip.from = !abrupt && follows && sameSpring ? old : null;
  clip.since = t;
}
const LIMB = /\d$/;
// Out of the pose he was in into the new one. A boot that has to go somewhere is lifted.
function blend({ P, clip, seam }, t, phase) {
  const { from, downed } = clip;
  if (!from) return;
  const left = downed ? seam.k(t) : 1 - ease((t - clip.since) / (phase === 'die' ? 0.09 : 0.2)),
    lag = downed ? seam.lag(t) : left;
  if (!(left > 0)) return;
  const stride = abs(from.away - P.away);
  for (const n in P)
    if (typeof P[n] === 'number' && !SOLID.has(n)) P[n] = mix(P[n], from[n], LIMB.test(n) ? lag : left);
  for (const { x, w, z, y } of FOOT)
    if (abs(from[x] - P[x]) + abs(from[w] - P[w]) + abs(from[z] - P[z]) + stride > 0.02) P[y] += 0.12 * hop(left);
}
function show(him) {
  him.seam.free();
  apply(him);
  him.seam.mend(him.asked.time ?? 0);
}
const OWN_SPRING = new Set(['surrender', 'disarmed', 'helps']); // these say themselves what the spring does without the clamp
function pose(him, s) {
  const { clip, spilled } = him,
    { time: t = 0, phase = 'idle', mode = '', move = 0, extra } = s,
    old = him.P,
    act = phase === 'act' ? extra?.act : '',
    id = phase + (extra?.act ?? '') + mode + (move > 0.5 ? 'walk' : '');
  him.asked = s;
  clock.value = s.time ?? 0;
  look(him, t);
  if (act === 'surrender' && id !== clip.id) {
    spilled.before = him.lost ? spilled.age : 99;
    him.heapWas = [...him.heap];
  }
  aim(him, s);
  if (id !== clip.id || t < clip.at) begin(him, s, old);
  clip.id = id;
  clip.at = t;
  blend(him, t, phase);
  if (him.lost && !OWN_SPRING.has(act)) bare(him);
  show(him);
}

// ---- time passes
// Only for the length of one call.
const at = V(),
  top = V(),
  turned = new T.Quaternion();
function walk(him, dt, size) {
  const { root } = him.me,
    { placeWas, asked, P } = him,
    yaw = root.rotation.y;
  at.copy(root.position).divideScalar(size);
  if (him.seen) {
    const dx = at.x - placeWas.x,
      dz = at.z - placeWas.z,
      go = hypot(dx, dz);
    him.way += go > 1e-4 && go < 2 ? dx * sin(yaw) + dz * cos(yaw) : SPEED * (asked.move ?? 0) * dt;
  }
  if (him.lost && P.free === 1) leave(him, at, dt);
  placeWas.copy(at);
  him.seen = true;
  him.yawWas = yaw;
}
function swing(him, dt, size) {
  const { J, G, P, sway } = him;
  J.body.updateWorldMatrix(true, false);
  top.setFromMatrixPosition(J.body.matrixWorld).divideScalar(size);
  J.body.getWorldQuaternion(turned).invert();
  if (P.die) sway.forget();
  const push = sway.follow(top, dt).applyQuaternion(turned).multiplyScalar(P.calm);
  run(G.y, dt, P.y);
  run(G.rx, dt, P.rx, -push.z * 0.04);
  run(G.rz, dt, P.rz, push.x * 0.04);
  run(G.fr, dt, 0, -push.z * 0.05);
  run(G.key, dt, 0, push.y * 0.12);
  run(G.q, dt, 0, -push.y * 0.16 - push.z * 0.08);
  run(G.wave, dt, 0);
}
function tick(him, dt) {
  const { me, asked, P } = him;
  if (dt > 0) {
    dt = min(dt, 0.1);
    const size = me.root.scale.x || 1;
    walk(him, dt, size);
    swing(him, dt, size);
    if (P.die > 0) P.on.boom = true;
    happen(him);
    const winks = floor(((asked.time ?? 0) + 1.3) / 3.4);
    if (winks !== him.winks) {
      him.winks = winks;
      if (asked.phase === 'idle') me.face.blink?.();
    }
    show(him);
  }
  me.face?.tick?.(dt);
  him.sad.tick(dt, P.sad);
}

export function makeActing(me) {
  weld(me);
  split(me, me.ribbon.mesh, 6, null, me.ribbon.breaks); // he bursts: the band breaks in front of its roll and in front of its coil
  const him = makeHim(me),
    { G } = him;
  pose(him, START);
  return {
    pose: (s) => pose(him, s),
    tick: (dt) => tick(him, dt),
    punch([x, , z], power = 1) {
      G.rx.v += 1.6 * z * power;
      G.rz.v -= 1.6 * x * power;
      G.y.v -= 1.4 * power;
      G.q.v += 3 * power;
      G.key.v += 5 * x * power;
      G.fr.v -= 1.2 * power;
    },
  };
}
