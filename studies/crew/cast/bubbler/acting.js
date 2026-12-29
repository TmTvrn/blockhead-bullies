// How the bubbler moves. He breathes in, holds it as if it were his job (it is), and blows.
//   numbers.js, times.js                       places, and when what happens
//   pose.js, clips-*.js, drops.js              a clip writes the pose of this moment: plain numbers, the big bubble, small ones and drops
//   joints.js, arms.js, cheeks.js, places.js   put the pose onto his joints
//   burst.js, bath.js                          what comes off him, and the bath he gives when he is kind
//   bubble.js, slime.js, film.js               the big bubble and everything else that is wet
//   cues.js                                    effects
// Here everything comes together: pose() asks a clip and moves the joints, tick() lets time pass. All that one of him remembers is in `him`; the files keep nothing themselves, because two of them can live at once.
import * as T from 'three';
import { sides } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { makeSeam } from '../../kit/seam.js';
import { run, springOf as spring } from '../../kit/springs.js';
import { Sway, pace } from '../../kit/sway.js';
import { weld } from '../../kit/weld.js';
import { newSkin, newWobble, wobbleOn } from './bubble.js';
import { hullsOf } from './burst.js';
import { home } from './clips-back.js';
import { fist, pfft } from './clips-bare.js';
import { blow, conduct } from './clips-big.js';
import { die, surrender } from './clips-end.js';
import { helps } from './clips-helps.js';
import { dizzy, gasp, ouch, panic } from './clips-hurt.js';
import { fidget, laugh, notice, sleep, walk } from './clips-idle.js';
import { ashamed, pops, takeAim } from './clips-pops.js';
import { disarmed } from './clips-tool.js';
import { cues } from './cues.js';
import { splash } from './drops.js';
import { apply } from './joints.js';
import { TAU } from './numbers.js';
import { HALF, fade, fresh, ringless } from './pose.js';
import { TOTAL } from './times.js';
const { PI, abs, floor, hypot, min, round, sin } = Math;

export const CARD = {
  name: 'Bubbler',
  line: 'He holds his breath for a living, and he is very proud of his record.',
  weapon:
    'Pumps his cheeks, blows a slime bubble as big as himself out of the ring on his head and conducts it onto you. Up close he bows and pops a row of small ones at you.',
  tool: 'Punch the collar under the brass ring: it unscrews and rolls away, and all he can do is pfft. Then a cheek slips off its flange.',
  helps: 'Blows clear bubbles and gives muddy little ones a bath in them.',
  size: [1.55, 4.3, 12.8],
};

export const REEL = {
  'Big one!': [
    ['notice', TOTAL.notice],
    ['wind', TOTAL.wind],
    ['strike', TOTAL.strike],
    ['recover', TOTAL.recover],
  ],
  'Pop pop pop': [
    ['wind', TOTAL.windspit, { mode: 'spit' }],
    ['strike', TOTAL.strikespit, { mode: 'spit' }],
    ['recover', TOTAL.recoverspit, { mode: 'spit' }],
  ],
  Walk: [['idle', 2.4, { move: 1 }]],
  Fidget: [['idle', 9, { calm: true }]],
  Laugh: [['laugh', TOTAL.laugh]],
  Gasp: [['gasp', TOTAL.gasp]],
  Panic: [['panic', TOTAL.panic]],
  Punched: [['ouch', TOTAL.ouch, { hit: 1 }]],
  Dizzy: [['stun', TOTAL.stun, { hit: 1 }]],
  Disarmed: [['act', TOTAL.disarmed, { hit: 1, extra: { act: 'disarmed' } }]],
  Surrender: [['act', TOTAL.surrender, { extra: { act: 'surrender' } }]],
  Helps: [
    ['act', TOTAL.helps, { extra: { act: 'helps' } }],
    ['act', TOTAL.helps, { extra: { act: 'helps' } }],
  ],
  'Knocked out': [['die', TOTAL.die]],
};

// Which clip plays, and how many seconds its 0..1 are.
const CLIPS = {
  notice: [notice, TOTAL.notice],
  wind: [breatheIn, TOTAL.wind],
  strike: [conduct, TOTAL.strike],
  recover: [home, TOTAL.recover],
  strikebare: [pfft, TOTAL.strike],
  recoverbare: [(him, u) => pfft(him, TOTAL.strike + u), TOTAL.recover],
  windspit: [takeAim, TOTAL.windspit],
  strikespit: [pops, TOTAL.strikespit],
  recoverspit: [ashamed, TOTAL.recoverspit],
  laugh: [laugh, TOTAL.laugh],
  panic: [panic, TOTAL.panic],
  gasp: [gasp, TOTAL.gasp],
  ouch: [ouch, 1],
  stun: [dizzy, TOTAL.stun],
  disarmed: [disarmed, TOTAL.disarmed],
  surrender: [surrender, TOTAL.surrender],
  helps: [helps, TOTAL.helps],
  die: [die, TOTAL.die],
  sleep: [sleep, 1],
};
function breatheIn(him, u) {
  blow(him, u);
  if (ringless(him)) fist(him, u);
}

// Everything one of him is and remembers.
function makeHim(me) {
  const J = me.joints,
    names = Object.keys(J).filter((n) => !['all', 'slime', 'box', 'post'].includes(n) && !n.startsWith('spare'));
  return {
    me,
    J,
    live: (me.live = { dizzy: 0, steam: 0, leak: 0 }),
    names, // the joints he moves himself
    standing: names.filter((n) => !n.startsWith('cap')), // those that hang on nothing
    hulls: hullsOf(J),
    asked: { time: 0, phase: 'idle', p: 0 }, // what pose() was asked for last
    P: fresh(), // the pose, see pose.js
    // Springs: how far each part is off the pose right now.
    springs: {
      rx: spring(9, 0.24, 0.3, 0.25),
      rz: spring(9, 0.24, 0.3, 0.25),
      y: spring(17, 0.3, 0.2, 0.12),
      s1: spring(23, 0.2, 0.45, 0.22),
      s2: spring(28, 0.17, 0.55, 0.16),
      c0: spring(20, 0.13, 0.5, 0.5),
      c1: spring(18, 0.13, 0.5, 0.5),
      g0: spring(15, 0.14, 0.4, 0.5),
      g1: spring(14, 0.14, 0.4, 0.5),
      goo: spring(17, 0.1, 0.6, 0.4),
      tip: spring(31, 0.13, 0.6, 0.14),
      hx0: spring(15, 0.3, 0.2, 0.4),
      hy0: spring(15, 0.3, 0.2, 0.4),
      hx1: spring(14, 0.3, 0.2, 0.4),
      hy1: spring(14, 0.3, 0.2, 0.4),
      hz0: spring(15, 0.3, 0.2, 0.4),
      hz1: spring(14, 0.3, 0.2, 0.4),
    },
    // The skin of the big bubble, see bubble.js.
    wobble: newWobble(),
    skin: newSkin(),
    // Where things are right now, worked out by joints.js: each joint, how the tub is turned and where, his mouthpiece.
    at: Object.fromEntries(names.map((n) => [n, new T.Matrix4()])),
    turn: new T.Quaternion(),
    middle: new T.Vector3(),
    mouth: new T.Vector3(),
    upwards: new T.Vector3(),
    soft: false, // he wears the tired face
    clip: { id: '', at: -9, p: 0, since: -9, from: null }, // which clip played last and when, since when it plays, the pose it came from
    cue: { name: '', at: 0 }, // how far cues.js has come
    rest: { on: false, since: 0, until: -9 }, // while nobody fights
    held: null, // where the bubble on his finger is
    lost: null, // when and where it burst because somebody came
    bathing: false, // see bath.js
    // Hit while he lies, sits or hangs in the opening he gets from there into what follows joint by joint (kit/seam.js), so his own fade is off then.
    seam: makeSeam(
      me,
      'body>hood>crown>nozzle hood>cheek* hood>slime body>arm*>fore*>rod*>hand*>fA* hand*>fB* body>thigh*>shin*>foot*',
    ),
    sway: new Sway(220),
    speed: null, // how fast he really gets on
    place: new T.Vector3(),
    placeWas: new T.Vector3(),
    winks: 0,
  };
}

// ---- the pose of this moment
// What it is called in CLIPS and in cues.js. A mode left standing counts only where it has a clip of its own.
function nameOf(him, plain) {
  const { mode, phase } = him.asked;
  if (mode === 'spit' && CLIPS[plain + 'spit']) return plain + 'spit';
  return ringless(him) && (phase === 'strike' || phase === 'recover') ? plain + 'bare' : plain;
}
function breathe(P) {
  const { t, calm } = P,
    b = sin(1.9 * t);
  P.y = -0.05 + 0.03 * b * calm;
  P.s1 = (0.035 + 0.035 * b) * calm;
  P.s2 = 0.02 + 0.02 * sin(1.9 * t - 0.6);
  P.rz = 0.03 * sin(1.1 * t) * calm;
  P.x = -0.08 * sin(1.1 * t) * calm;
  P.hy0 += 0.05 * b;
  P.hy1 += 0.05 * b;
}
function aim(him) {
  const { time = 0, phase = 'idle', p = 0, move = 0, flash = 0, reduce = false, extra } = him.asked,
    P = (him.P = fresh()),
    plain = phase === 'act' ? extra?.act : phase;
  P.t = time;
  P.calm = reduce ? 0.35 : 1;
  breathe(P);
  if (phase === 'idle' || phase === 'wind') walk(him, move);
  if (phase === 'idle') {
    if (extra?.calm && move < 0.01) fidget(him, time - him.rest.since);
    if (flash > 0.42) P.F.mood = 'stun';
    P.rx -= 0.2 * clamp01(flash);
    return;
  }
  const [play, long] = CLIPS[nameOf(him, plain)] ?? [];
  play?.(him, clamp01(p) * long);
}
// The bubble on his finger does not vanish when somebody comes: it bursts.
function burstHeld(him, t, phase, comes) {
  const { P, clip, held, me } = him;
  if (comes && clip.id === 'idle' && held && !P.ball && t - clip.at < 0.12) him.lost = { t, at: held };
  const { lost } = him;
  if (lost && (t < lost.t || t - lost.t > 0.8)) him.lost = null;
  if (him.lost) splash(P, t - lost.t, ...lost.at, 0.5, 9, 0.8);
  him.held = P.ball && !P.ball.up && phase === 'idle' ? me.skin.mesh.position.toArray() : null;
}
// What was cut short fades into what comes next; a boot that has to go somewhere is lifted on its way.
function blend({ P, clip, rest }, t) {
  const { from, since } = clip;
  if (!from) return;
  if (t - since > 0.32) {
    clip.from = null;
    return;
  }
  const left = 1 - ease((t - since) / 0.14),
    { dome, spin } = P,
    way = HALF.map(({ fx, fz, fw }) => hypot(P[fx] - from[fx], P[fz] - from[fz]) + 0.6 * abs(P[fw] - from[fw]));
  if (left > 0) {
    fade(P, from, left);
    P.spin = mix(spin, from.spin - TAU * round((from.spin - spin) / TAU), left); // whole turns do not count
  }
  if (clip.id.startsWith('idle') || abs(since - rest.until) < 0.05)
    P.dome = mix(dome, from.dome, 1 - ease((t - since) / 0.32));
  if (left > 0 && left < 1 && !P.lift && !from.lift)
    HALF.forEach(({ fy }, i) => {
      if (way[i] > 0.02) P[fy] += min(0.34, 0.06 + way[i] * 0.5) * sin(PI * left);
    });
}
function show(him) {
  him.seam.free();
  apply(him);
  him.seam.mend(him.asked.time ?? 0);
}
function pose(him, s) {
  const { clip, rest, P: old } = him,
    { time: t = 0, phase = 'idle', mode = '', p = 0, extra } = s,
    walks = phase === 'idle' && s.move > 0.01,
    id = phase + (mode ?? '') + (extra?.act ?? '') + (walks ? 'go' : ''),
    rests = phase === 'idle' && !!extra?.calm && !walks,
    goesOn = t >= clip.at && t - clip.at < 0.12;
  if (!rests && rest.on) rest.until = t;
  if (rests && (!rest.on || t < rest.since || t - clip.at > 1)) rest.since = t;
  rest.on = rests;
  him.asked = s;
  aim(him);
  burstHeld(him, t, phase, id !== clip.id);
  if (id !== clip.id || t < clip.at) {
    const downed = him.seam.next(s, clip.id, clip.at);
    // Blows land on their first picture.
    clip.from = !downed && phase !== 'ouch' && phase !== 'die' && goesOn && old.burst < 0 ? old : null;
    clip.since = t;
  }
  clip.id = id;
  clip.at = t;
  clip.p = p;
  blend(him, t);
  show(him);
}

// ---- time passes
const top = new T.Vector3(),
  back = new T.Quaternion(); // only for the length of one call
// Rubber and plates that hit the bottom jump back, and shake what sits on them.
function bounce({ P, springs: { s1, s2 } }) {
  if (P.s1 + s1.x < 0) {
    s1.x = -P.s1;
    if (s1.v < 0) {
      if (s1.v < -2.5) s2.v += 1.5;
      s1.v *= -0.3;
    }
  }
  if (P.s2 + s2.x < 0) {
    s2.x = -P.s2;
    if (s2.v < 0) s2.v *= -0.3;
  }
}
// push = how his head is thrown about, in his own frame: everything loose lags behind it.
function swing(him, dt, push) {
  const { P, springs: N } = him;
  run(N.rx, dt, P.rx, -push.z * 0.05);
  run(N.rz, dt, P.rz, push.x * 0.05);
  run(N.y, dt, P.sit ? 0 : P.y);
  run(N.s1, dt, P.s1, -push.y * 0.1);
  run(N.s2, dt, P.s2, -push.y * 0.14);
  run(N.c0, dt, P.c0, push.x * 0.35);
  run(N.c1, dt, P.c1, -push.x * 0.35);
  run(N.g0, dt, P.g0, push.y * 0.25);
  run(N.g1, dt, P.g1, push.y * 0.25);
  run(N.goo, dt, P.goo, -push.y * 0.22);
  run(N.tip, dt, P.tip, push.x * 0.1 - push.z * 0.1);
  HALF.forEach(({ hx, hy, hz }, i) => {
    run(N[hx], dt, P[hx], -push.x * sides[i] * 0.1);
    run(N[hy], dt, P[hy], -push.y * 0.12);
    run(N[hz], dt, P[hz], -push.z * 0.1);
  });
  bounce(him);
}
function wink(him) {
  const { time = 0, phase } = him.asked,
    winks = floor((time + 1.3) / 3.1);
  if (winks === him.winks) return;
  him.winks = winks;
  if (phase === 'idle') him.me.face?.blink?.();
}
function tick(him, dt) {
  const { me, P, at, place, turn } = him;
  if (dt > 0) {
    dt = min(dt, 0.1);
    const { phase, p = 0, extra } = him.asked,
      plain = phase === 'act' ? extra?.act : phase,
      name = nameOf(him, plain);
    cues(him, name, clamp01(p) * (CLIPS[name]?.[1] ?? 1));
    place.copy(me.root.position).divideScalar(me.root.scale.x || 1);
    him.speed = pace(him.speed, place, him.placeWas, dt);
    top.set(0, 1.6, 0).applyMatrix4(at.body).add(place);
    const push = him.sway.follow(top, dt).applyQuaternion(back.copy(turn).invert()).multiplyScalar(P.calm);
    if (P.burst < 0) swing(him, dt, push);
    wobbleOn(him, dt, place);
    wink(him);
    show(him);
  }
  me.face?.tick?.(dt);
}

export function makeActing(me) {
  weld(me);
  // The pot and the shelf of his first Helps are still in the model, but nobody uses them.
  me.joints.box.visible = me.joints.post.visible = false;
  const him = makeHim(me),
    N = him.springs;
  pose(him, him.asked);
  return {
    pose: (s) => pose(him, s),
    tick: (dt) => tick(him, dt),
    punch([x, , z], power = 1) {
      N.rx.v += 3 * z * power;
      N.rz.v -= 3 * x * power;
      N.s1.v += 3 * power;
      N.s2.v += 3 * power;
      N.c0.v -= 6 * power;
      N.c1.v += 6 * power;
    },
  };
}
