// Pounder: a barrel on two short legs, one huge arm with a piston in it and one little arm that does all the work.
// Read first: the clip files (what he does, as tracks of poses), pose.js (what the numbers mean), joints.js (what becomes of them).
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { sadMouth } from '../../kit/sadmouth.js';
import { makeSeam } from '../../kit/seam.js';
import { split } from '../../kit/split.js';
import { run, springOf } from '../../kit/springs.js';
import { pace } from '../../kit/sway.js';
import { weld } from '../../kit/weld.js';
import { makeBent } from './bend.js';
import { recoverbare, strikebare, windbare } from './clips-bare.js';
import { fidgetbare, laughbare, recovershotbare, strikeshotbare, windshotbare } from './clips-bareshot.js';
import { die, disarmed, surrender } from './clips-end.js';
import { helps } from './clips-helps.js';
import { gasp, ouch, panic, panicbare, stun } from './clips-hurt.js';
import { fidget, laugh } from './clips-idle.js';
import { notice, recover, strike } from './clips-meteor.js';
import { noticeshot, recovershot, strikeshot, windshot } from './clips-shot.js';
import { wind, windthin } from './clips-wind.js';
import { hear, puff, rattle } from './cues.js';
import { hullsOf } from './floor.js';
import { apply, look } from './joints.js';
import { HEAD, K } from './model.js';
import { Q, V } from './numbers.js';
import { BASE, FOOT, SOFT, fill, play } from './pose.js';
import { SHAKES_BARE } from './shakes-bare.js';
import { SHAKES } from './shakes.js';
import { D } from './times.js';
import { bareHand, noArm, runOnTheSpot, walk } from './walk.js';
const { PI, floor, hypot, min, sin } = Math;
export const CARD = {
  name: 'Pounder',
  line: 'So proud of his big arm that the little one has to do all the work.',
  weapon: 'Cranks up his piston fist, hauls it overhead and lets it fall: rings run out over the floor',
  tool: 'After the slam the fist sticks in the floor. Punch the brass latch at the elbow and the arm comes off; then the padded glove of the little one',
  helps:
    'Mends a stool, with a little one on it: the giant fist goes up, everybody holds his breath, and one finger goes tick',
  size: [1.9, 3.0, 10.5],
  // Meteor!: stuck in the hole he has made (joint `hole`)
  digs: ['finger tip', 'finger pin', 'finger', 'knuckle plate'],
};
const act = (what) => ['act', D[what], { extra: { act: what } }],
  shot = (phase) => [phase, D[phase + 'shot'], { mode: 'shot' }];
export const REEL = {
  'Meteor!': ['notice', 'wind', 'strike', 'recover'].map((phase) => [phase, D[phase]]),
  'Long shot!': ['notice', 'wind', 'strike', 'recover'].map(shot),
  Walk: [['idle', 2.4, { move: 1 }]],
  Fidget: [['idle', D.fidget, { calm: true }]],
  Laugh: [['laugh', D.laugh]],
  Gasp: [['gasp', D.gasp]],
  Panic: [['panic', D.panic]],
  Punched: [['ouch', D.ouch, { hit: 1 }]],
  Dizzy: [['stun', D.stun, { hit: 1 }]],
  Disarmed: [act('disarmed')],
  Surrender: [act('surrender')],
  Helps: [act('helps'), act('helps')],
  'Knocked out': [['die', D.die]],
};

// ---- which clip. 'bare' = the big forearm is gone, 'thin' = the glove is gone, 'shot' = Long shot!
const CLIPS = {
  notice,
  wind,
  windthin,
  strike,
  recover,
  noticeshot,
  windshot,
  strikeshot,
  recovershot,
  fidget,
  laugh,
  gasp,
  ouch,
  stun,
  disarmed,
  surrender,
  helps,
  die,
  windbare,
  strikebare,
  recoverbare,
  windshotbare,
  strikeshotbare,
  recovershotbare,
  laughbare,
  fidgetbare,
};
const SHAKE = { ...SHAKES, ...SHAKES_BARE };
const START = { time: 0, phase: 'idle', p: 0 };
// Everything about ONE of him: two may be on the stage.
function makeHim(me) {
  const J = me.joints,
    pages = [0, 1, 2].map(() => fill({ ...BASE }, BASE));
  me.live = { dizzy: 0 }; // read by the stage: stars over his head
  return {
    me,
    J,
    live: me.live,
    sad: sadMouth(me),
    // Hit while he lies, sits or hangs in the opening, he gets from there into what follows joint by joint; his own fade is off then.
    seam: makeSeam(me, 'chest>head chest>pelvis>thigh*>shin*>foot* chest>upper>fore chest>arm>wrist>hand wrist>glove'),
    hulls: hullsOf(J),
    pages, // the pose, the one before, and the one a clip starts from
    P: pages[0],
    asked: START,
    clip: { id: '', at: -9, since: -9, fade: 0.14, from: null }, // which one runs, when it was last asked for, since when, how long the old pose fades, the pose before it
    calmAt: 0, // since when nothing has happened
    heard: {}, // cues of this clip that have sounded
    heardAt: 0, // and how far the clip was then
    bent: makeBent(), // which way elbows and knees bend
    shove: { now: V(), next: V() }, // how far the little hand is pushed out of him
    ring: 0, // where round its circle the thin elbow was found
    gripped: Q(), // how the hand held the glove
    cut: true, // this picture does not follow from the last one
    past: 0, // seconds since then
    down: 1.25, // when the fist lands after he has burst
    G: {
      // what swings on after him
      cx: springOf(11, 0.2, 0.3, 0.22),
      cz: springOf(11, 0.2, 0.3, 0.22),
      by: springOf(18, 0.28, 0.2, 0.16),
      hx: springOf(15, 0.18, 0.35, 0.3),
      hy: springOf(14, 0.22, 0.3, 0.3),
      hz: springOf(15, 0.18, 0.35, 0.3),
      key: springOf(42, 0.18, 1, 0.6),
      fan: springOf(30, 0.14, 0, 0.3),
      vx: springOf(12, 0.12, 0.6, 0.9),
      vz: springOf(12, 0.12, 0.6, 0.9),
      sx: springOf(20, 0.16, 0.25, 0.35),
      sy: springOf(20, 0.16, 0.25, 0.35),
      ck: springOf(40, 0.15, 0, 0.6),
    },
    clicks: 0, // the key on his back
    turn: 0,
    winks: 0,
    stood: [0, 0, 0], // fist, left foot, right foot: on the floor?
    speed: null, // how fast he really walks, from where to where
    place: V(),
    placeWas: V(),
  };
}
// Left alone he stands four seconds, then he plays about, again and again.
const gagTime = (him, p, t) => (p > 0 ? p * D.fidget : (t - him.calmAt + 13) % 17);
// A clip that is asked for with a mode it does not know keeps its own length; an unknown act has one second.
const secondsOf = (phase, mode, act) => (phase === 'act' ? D[act] || 1 : (!act && D[phase + mode]) || D[phase]);
function aim(him, s) {
  const { time: t = 0, phase = 'idle', p = 0, move = 0, flash = 0, mode = '', reduce = false, extra } = s,
    P = him.pages.find((x) => x !== him.P && x !== him.clip.from),
    idle = phase === 'idle',
    gone = noArm(him),
    bare = bareHand(him),
    what = phase === 'act' ? extra?.act : phase,
    own = CLIPS[what + mode] ? what + mode : what,
    name = gone && CLIPS[own + 'bare'] ? own + 'bare' : bare && CLIPS[own + 'thin'] ? own + 'thin' : own,
    calm = reduce ? 0.35 : 1;
  him.P = P;
  if (CLIPS[name]) {
    const s = clamp01(p) * secondsOf(phase, mode, extra?.act);
    play(P, CLIPS[name], s);
    SHAKE[name]?.(P, s, t, bare);
    P.s = s;
  } else if (phase === 'panic') {
    play(P, gone ? panicbare : panic, p * D.panic);
    runOnTheSpot(P, p * D.panic);
  } else if (idle && extra?.calm && move < 0.01) {
    if (p > 0) him.calmAt = t;
    const s = gagTime(him, p, t),
      gag = gone ? 'fidgetbare' : 'fidget';
    play(P, CLIPS[gag], min(D.fidget, s));
    SHAKE[gag](P, s);
    P.s = s;
  } else fill(P, BASE);
  P.name = name;
  P.t = t;
  P.calm = calm;
  if (idle && move >= 0.01) walk(him, t, move);
  if (what !== 'die' && what !== 'surrender') breathe(P, t, calm, idle, move);
  if ((idle || phase === 'recover') && flash > 0.02) {
    P.crx -= 0.25 * clamp01(flash);
    if (flash > 0.42) P.mood = 'stun';
  }
  P.shake *= calm;
  // Knocked off in a fight: whatever the clip says, the stump hangs free and the bare hand shows.
  if (gone) P.d = 1;
  if (bare && !P.g) {
    P.g = 1;
    P.dg = clamp01(P.gc);
    P.lx = P.sx;
    P.ly = 0;
    P.lz = P.sz;
  }
}
// The barrel rises and sinks between the braces of his arms.
function breathe(P, t, calm, idle, move) {
  const b = sin(t * 2.6) * calm * (idle ? 1 : 0.4);
  P.ch -= 0.025 * b;
  P.crx -= 0.018 * b;
  P.hx += 0.012 * b;
  if (idle && !move) {
    P.brz += 0.018 * sin(t * 1.3) * calm;
    P.sy += 0.02 * b;
  }
}

// ---- one picture
const idOf = ({ phase = 'idle', mode = '', move = 0, extra }) =>
  phase + mode + (extra?.act ?? '') + (phase !== 'idle' ? '' : move >= 0.01 ? 'go' : extra?.calm ? 'calm' : '');
// A new clip begins: may it start from the pose he was in?
function begin(him, s, old) {
  const { P, clip } = him,
    { time: t = 0, phase = 'idle' } = s,
    downed = him.seam.next(s, clip.id, clip.at),
    follows = t >= clip.at && t - clip.at < 0.12 && phase !== 'strike',
    alike = old.br < 0 && old.d === P.d && old.g === P.g;
  clip.fade = clip.id === 'idlego' ? 0.3 : 0.14;
  clip.from = !downed && follows && alike ? old : null;
  clip.since = t;
  him.heard = {};
}
function blend({ P, clip }, t) {
  const { from } = clip,
    left = from ? 1 - ease((t - clip.since) / clip.fade) : 0;
  if (!(left > 0)) return;
  // A foot that has to go somewhere is lifted.
  const lift = FOOT.map(({ x, y, z }) =>
    P[y] < 0.01 && hypot(P[x] - from[x], P[z] - from[z]) > 0.04 ? 0.2 * sin(PI * left) : 0,
  );
  for (const n of SOFT) P[n] = mix(P[n], from[n], left);
  P.y0 += lift[0];
  P.y1 += lift[1];
}
// His clock was set back: a new life. Springs, key and face stand as on the first day, or he would never look quite the same again.
function again(him) {
  const { P, G } = him,
    { face } = him.me;
  for (const n in G) {
    G[n].x = G[n].v = 0;
    G[n].was = null;
  }
  him.clicks = him.turn = him.winks = 0;
  him.speed = null;
  him.stood.fill(0);
  him.sad.reset(P.sad);
  if (!face?.settle) return;
  face.express(P.mood, 1, true);
  look(face, P);
  face.flash = 0;
  face.settle();
}
function show(him, dt) {
  him.seam.free();
  apply(him, dt);
  him.seam.mend(him.asked.time ?? 0);
}
function pose(him, s) {
  const { clip } = him,
    { time: t = 0 } = s,
    old = him.P,
    id = idOf(s),
    back = t < clip.at,
    fresh = id !== clip.id || back;
  him.asked = s;
  him.cut ||= back || t - clip.at > 0.12;
  if (fresh) him.calmAt = t;
  aim(him, s);
  if (fresh) begin(him, s, old);
  if (back) again(him);
  clip.id = id;
  clip.at = t;
  blend(him, t);
  show(him);
}

// ---- time passes
function swing({ P, G }, dt) {
  run(G.cx, dt, P.crx + P.brx);
  run(G.cz, dt, P.crz + P.brz);
  run(G.by, dt, 0);
  run(G.hx, dt, P.hx + 0.5 * P.brx);
  run(G.hy, dt, P.hy);
  run(G.hz, dt, P.hz + 0.4 * P.brz);
  run(G.fan, dt, 0);
  run(G.ck, dt, 0);
  run(G.sx, dt, P.sx);
  run(G.sy, dt, P.sy);
  run(G.vx, dt, P.bx + P.brz * -2);
  run(G.vz, dt, P.bz + P.brx);
}
// The key goes round in eighths, faster when he is excited.
const HASTE = { wind: 3.2, strike: 4, panic: 5 };
function windUp(him, dt) {
  him.clicks += dt * him.P.calm * (HASTE[him.asked.phase] ?? 1.3);
  if (!Number.isFinite(him.clicks)) him.clicks = 0;
  him.turn = floor(him.clicks) * (PI / 4);
  run(him.G.key, dt, him.turn);
}
// Fist and feet come down: dust under each.
const TREAD = [
  { y: 'wy', dust: { x: -2.7, z: 2.4, n: 6, r: 0.22 }, sinks: 0.9 },
  { y: 'y0', dust: { x: 1, z: 0.3, n: 3, r: 0.14 }, sinks: 0.4 },
  { y: 'y1', dust: { x: -0.9, z: 0.3, n: 3, r: 0.14 }, sinks: 0.4 },
];
function tread(him) {
  const { P, G, stood } = him;
  TREAD.forEach(({ y, dust, sinks }, i) => {
    const fist = !i;
    if (fist && noArm(him)) return;
    const down = P[y] < 0.005;
    if (down && !stood[i]) {
      puff(him, dust);
      if (fist) rattle(him, 0.9);
      G.by.v -= sinks;
    }
    stood[i] = down ? 1 : 0;
  });
}
function tick(him, dt) {
  const { me, asked, place } = him,
    idle = asked.phase === 'idle';
  if (dt > 0) {
    dt = min(dt, 0.1);
    place.copy(me.root.position).divideScalar(me.root.scale.x || 1);
    him.speed = pace(him.speed, place, him.placeWas, dt, 12);
    swing(him, dt);
    windUp(him, dt);
    hear(him);
    if (asked.move > 0.1 && idle) tread(him);
    const winks = floor(((asked.time ?? 0) + 0.7) / 3.1);
    if (winks !== him.winks) {
      him.winks = winks;
      if (idle) me.face?.blink?.();
    }
    show(him, dt);
  }
  me.face?.tick?.(dt);
  him.sad.tick(dt, him.P.sad);
}

export function makeActing(me) {
  weld(me);
  for (const n of ['finger1', 'tip1']) split(me, n, 2, (v) => (v.x > 0 ? 0 : 1)); // two fingers on one joint
  const him = makeHim(me),
    { J, G } = him;
  J.upper.scale.setScalar(K);
  J.head.scale.setScalar(HEAD);
  J.fore.scale.setScalar(K);
  pose(him, START);
  return {
    pose: (s) => pose(him, s),
    tick: (dt) => tick(him, dt),
    // A blow knocks at everything loose. The direction is in his own space.
    punch([x, , z], power = 1) {
      G.cx.v += 2.5 * z * power;
      G.cz.v -= 2.5 * x * power;
      G.hx.v += 3 * z * power;
      G.hz.v -= 3 * x * power;
      rattle(him, 1.5 * power);
    },
  };
}
