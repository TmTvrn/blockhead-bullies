// Quakehammer: a hip block on two short legs, one long arm, and at its end his head, with a slab of steel under the chin. Read first: the clip files (what he does), pose.js (what the numbers mean), joints.js (what becomes of them).
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { actOf } from '../../kit/acts.js';
import { playNew } from '../../kit/cues.js';
import { cornersOf } from '../../kit/hull.js';
import { sadMouth } from '../../kit/sadmouth.js';
import { makeSeam } from '../../kit/seam.js';
import { run, springOf } from '../../kit/springs.js';
import { pace } from '../../kit/sway.js';
import { weld } from '../../kit/weld.js';
import { recover, strike, wind } from './clips-attack.js';
import { disarmed } from './clips-disarmed.js';
import { die, surrender } from './clips-end.js';
import { helps } from './clips-helps.js';
import { gasp, held, ouch, panic, stun, thrown } from './clips-hurt.js';
import { breathe, fidget, fume, laugh, notice, sleep, walk } from './clips-idle.js';
import { whirl } from './clips-throw.js';
import { hear } from './cues.js';
import { apply } from './joints.js';
import { NONE, Q, V } from './numbers.js';
import { ROUND, SOLID, fresh } from './pose.js';
import { D, DROP, OFF } from './times.js';
const { PI, abs, exp, floor, hypot, min, round } = Math;
export const CARD = {
  name: 'Quakehammer',
  line: 'Headstrong: every problem is a nail, and his whole head is the hammer.',
  weapon:
    'Winds himself over backwards, loses you, finds you again upside down, grins, and whips the steel under his chin into the floor.',
  tool: 'While the slab rings on the floor, knock out the brass wedge on each side of his head: after the first it hangs askew, after the second his head goes up without it.',
  helps:
    'Harvests: one soft pat beside a tuft, and a fat root hops out of the bed to the little ones. The last one needs a real knock.',
  size: [2.3, 3.5, 11],
};
export const REEL = {
  'Headstrong!': [
    ['notice', D.notice],
    ['wind', D.wind],
    ['strike', D.strike],
    ['recover', D.recover],
  ],
  'Hammer throw': [['act', D.throw, { extra: { act: 'throw' } }]],
  Walk: [['idle', 3, { move: 1 }]],
  Fidget: [['act', D.fidget, { calm: true, extra: { act: 'fidget' } }]],
  Laugh: [['laugh', D.laugh]],
  Gasp: [['gasp', D.gasp]],
  Panic: [['panic', 1.3]],
  Punched: [['ouch', D.ouch, { hit: 1 }]],
  Dizzy: [['stun', D.stun, { hit: 1 }]],
  Disarmed: [['act', D.disarmed, { extra: { act: 'disarmed' }, hit: 1 }]],
  Surrender: [['act', D.surrender, { extra: { act: 'surrender' } }]],
  Helps: [
    ['act', D.helps, { extra: { act: 'helps' } }],
    ['act', D.helps, { extra: { act: 'helps' } }],
  ],
  'Knocked out': [['die', D.die, { hit: 1 }]],
};

const START = { time: 0, phase: 'idle', p: 0 };
// The parts that can fly off.
const LOOSE = [
    'body',
    'mast',
    'arm1',
    'arm2',
    'neck',
    'head',
    'slab',
    'wedgeL',
    'wedgeR',
    'thighL',
    'thighR',
    'shinL',
    'shinR',
    'footL',
    'footR',
  ],
  SKIP = new Set(['afterimage', 'bed', 'roots', 'tops', 'basket', 'little ones', 'face']);
// Everything about ONE of him: two may be on the stage.
function makeHim(me) {
  const J = me.joints;
  me.live = { dizzy: 0 }; // read by the stage: stars over his head
  me.root.updateMatrixWorld(true);
  return {
    me,
    J,
    live: me.live,
    sad: sadMouth(me),
    // Hit while he lies, sits or hangs in the opening, he gets from there into what follows joint by joint; his own fade is off then.
    seam: makeSeam(me, 'body>mast>arm1>arm2>neck>head>slab head>wedge* body>thigh*>shin*>foot*', 'head'),
    corners: Object.fromEntries(LOOSE.map((n) => [n, cornersOf(J, [n], SKIP)])), // the outermost points of each part, for floors and falls
    rest: {}, // where each part is when he stands
    last: { slab: V(0, 0.45, 4.15), q: Q(), wrist: V(0, 3, 2.1) }, // how head and slab stand when the second wedge is out, see remember()
    asked: START,
    P: fresh(),
    clip: { id: '', at: -9, since: -9, fade: 0.14, move: 0, from: null }, // which one runs, when it was last asked for, since when, how long the old pose fades, the pose before it
    G: {
      // what swings on after him
      rx: springOf(11, 0.25, 0.22, 0.2),
      rz: springOf(11, 0.22, 0.25, 0.2),
      y: springOf(18, 0.3, 0.2, 0.14),
      hp: springOf(13, 0.24, 0.13, 0.2),
      hr: springOf(12, 0.2, 0.25, 0.2),
      wy: springOf(15, 0.25, 0.1, 0.2),
      slab: springOf(60, 0.07, 0, 0.05),
      skew: springOf(13, 0.1, 0.5, 0.35),
      wedge: springOf(40, 0.12, 0, 0.06),
    },
    heard: {}, // what is happening and has been heard
    speed: null, // how fast he really walks, from where to where
    place: V(),
    placeWas: V(),
    winks: 0,
  };
}

// ---- which clip: clip(him, seconds, time, extra)
const CLIPS = {
    notice: [notice, D.notice],
    wind: [wind, D.wind],
    strike: [strike, D.strike],
    recover: [recover, D.recover],
    laugh: [laugh, D.laugh],
    gasp: [gasp, D.gasp],
    panic: [panic, 0],
    ouch: [ouch, D.ouch],
    stun: [stun, D.stun],
    sleep: [sleep, 0],
    fume: [fume, D.fume],
    held: [held, 0],
    thrown: [thrown, 6], // not seconds: how far he turns over
    die: [die, D.die],
  },
  ACTS = {
    throw: [whirl, D.throw],
    fidget: [fidget, D.fidget],
    disarmed: [disarmed, D.disarmed],
    surrender: [surrender, D.surrender],
    helps: [helps, D.helps],
  };
function aim(him, s) {
  const { time: t = 0, phase = 'idle', move = 0, flash = 0, reduce = false } = s,
    extra = s.extra ?? NONE,
    p = clamp01(s.p ?? 0),
    idle = phase === 'idle',
    P = (him.P = fresh()),
    [clip, long] = (phase === 'act' ? actOf('quakehammer', ACTS, extra.act) : CLIPS[phase]) ?? [],
    gag = idle && extra.calm && move < 0.01 ? (t % 27) - 15 : 0; // left alone, he does one now and then
  P.t = t;
  P.calm = reduce ? 0.35 : 1;
  // Walking, he does not hang about; and when he has noticed you he pulls himself together.
  const slack = 1 - min(1, move * 2);
  if (gag > 0 && gag < D.fidget) fidget(him, gag);
  else if (idle) {
    breathe(him, t, slack);
    walk(him, t, move);
  } else if (phase === 'notice') breathe(him, t, slack * (1 - p));
  if (clip) clip(him, p * long, t, extra);
  if (idle && flash > 0.42) P.F.mood = 'stun';
  if (idle || phase === 'recover') P.rx -= 0.14 * clamp01(flash);
}

// ---- one picture
// A new clip begins, or he stops or sets off all at once: may it start from the pose he was in?
function begin(him, s, old, halt) {
  const { J, P, clip } = him,
    { time: t = 0 } = s,
    downed = him.seam.next(s, clip.id, clip.at),
    // Parts in the air cannot be blended; those he has really lost do not matter, unless the seam carries him already.
    whole = !old.fl.length || (him.seam.k(t) === 0 && old.fl.every((f) => J[f.n].userData.off)),
    follows = t >= clip.at && t - clip.at < 0.12;
  clip.fade = halt ? 0.36 : 0.14; // the head needs a moment for the way
  clip.from = !downed && follows && whole && P.fl.length < 2 ? old : null;
  clip.since = t;
  him.heard = {};
}
function blend({ P, clip }, t) {
  const { from } = clip,
    left = from ? 1 - ease((t - clip.since) / clip.fade) : 0;
  if (!(left > 0)) return;
  // A boot that has to go somewhere is lifted.
  for (const i of [0, 1]) {
    const far = hypot(P['x' + i] - from['x' + i], P['z' + i] - from['z' + i]);
    P['y' + i] += 0.5 * left * (1 - left) * 4 * min(0.3, far);
  }
  for (const n in from) {
    if (typeof P[n] !== 'number' || SOLID.has(n)) continue;
    let a = from[n];
    if (ROUND.has(n)) a -= 2 * PI * round((a - P[n]) / (2 * PI));
    P[n] = mix(P[n], a, left);
  }
}
function show(him) {
  him.seam.free();
  apply(him);
  him.seam.mend(him.asked.time ?? 0);
}
function pose(him, s) {
  const { clip } = him,
    { time: t = 0, phase = 'idle', move = 0, extra } = s,
    old = him.P,
    id = phase + (extra?.act ?? ''),
    halt = id === clip.id && phase === 'idle' && abs(move - clip.move) > 0.3;
  him.asked = s;
  aim(him, s);
  if (id !== clip.id || t < clip.at || halt) begin(him, s, old, halt);
  clip.id = id;
  clip.at = t;
  clip.move = move;
  blend(him, t);
  show(him);
}
// How head and slab stand when the second wedge is out, and all of him at rest: later falls start from there.
function remember(him) {
  const { J, last, rest } = him;
  pose(him, { time: 0, phase: 'act', p: (OFF + DROP - 1e-5) / D.disarmed, extra: { act: 'disarmed' } });
  last.wrist.copy(J.neck.position);
  last.slab.copy(J.slab.position);
  last.q.copy(J.slab.quaternion);
  pose(him, START);
  for (const n of LOOSE) rest[n] = J[n].position.clone();
}

// ---- time passes
function swing(him, dt) {
  const { P, G } = him;
  run(G.rx, dt, P.rx);
  run(G.rz, dt, P.rz);
  run(G.y, dt, P.sit > 0.5 ? 0 : P.y);
  // With the head on the floor, over his back or on the way nothing of it may lag.
  if (P.touch > 0.5 || P.dead || abs(P.hp) > 1 || him.asked.move > 0.05 || P.props)
    for (const g of [G.hp, G.hr, G.wy]) {
      g.was = null;
      g.x *= exp(-dt * 30);
      g.v *= exp(-dt * 30);
    }
  else {
    run(G.hp, dt, P.hp);
    run(G.hr, dt, P.hr);
    run(G.wy, dt, P.wy);
  }
  run(G.slab, dt, 0);
  run(G.wedge, dt, 0);
  run(G.skew, dt, P.hr);
}
function tick(him, dt) {
  const { me, asked, P, place } = him;
  if (dt > 0) {
    dt = min(dt, 0.1);
    place.copy(me.root.position).divideScalar(me.root.scale.x || 1);
    him.speed = pace(him.speed, place, him.placeWas, dt);
    swing(him, dt);
    const winks = floor(((asked.time ?? 0) + 1.1) / 2.96);
    if (winks !== him.winks) {
      him.winks = winks;
      if (asked.phase === 'idle') me.face?.blink?.();
    }
    playNew(P.on, him.heard, him.asked, (name) => hear(him, name));
    show(him);
  }
  me.face?.tick?.(dt);
  him.sad.tick(dt, P.sad);
}

export function makeActing(me) {
  weld(me);
  const him = makeHim(me),
    { G } = him;
  remember(him);
  return {
    pose: (s) => pose(him, s),
    tick: (dt) => tick(him, dt),
    // A blow knocks at everything loose, whatever he is doing. The direction is in his own space.
    punch([x, , z], power = 1) {
      G.rx.v += 2.2 * z * power;
      G.rz.v -= 2.2 * x * power;
      G.hp.v += 3 * z * power;
      G.hr.v -= 3 * x * power;
      G.slab.v += 1.5 * power;
      G.wedge.v += 1.5 * power;
    },
  };
}
