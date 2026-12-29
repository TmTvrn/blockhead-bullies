// How Gravity Drop moves. One number rules him: `d`, how far the chain has gone to his left. d > 0: left tray low, right tray high; the wheels turn by d / radius.
// No knees: his height follows from how far his boots are apart, only the steel rods in the stilts give a little.
//   numbers.js, times.js, tools.js     places, when what happens, small mathematics
//   pose.js, clips-*.js                a clip writes the pose of this moment: plain numbers
//   joints.js, legs.js, trays.js, chain.js, burst.js, extras.js      put the pose onto his joints
//   mouth.js                           the faces the kit does not have
//   cues.js                            effects
// Here everything comes together: pose() asks a clip and moves the joints, tick() lets time pass. All that one of him remembers is in `him`; the files keep nothing themselves, because two of them can live at once.
import { clamp01, ease } from '../../../../game/src/core/math.js';
import { sides, span } from '../../../../game/src/actors/kit/curves.js';
import { makeSeam } from '../../kit/seam.js';
import { split } from '../../kit/split.js';
import { run, springOf as spring } from '../../kit/springs.js';
import { Sway, pace } from '../../kit/sway.js';
import { weld } from '../../kit/weld.js';
import { turnOf } from './chain.js';
import { after, facingYou, wind } from './clips-drop.js';
import { die, surrender } from './clips-end.js';
import { helps } from './clips-helps.js';
import { disarmed } from './clips-hooks.js';
import { dizzy, gasp, held, ouch, panic, thrown } from './clips-hurt.js';
import { argue, balance, crest, fidget, fume, laugh, notice, sleep, walk } from './clips-idle.js';
import { swing } from './clips-swing.js';
import { cues } from './cues.js';
import { apply, cornersOfAll } from './joints.js';
import { DROP, HANG, PLAY, R, WHEEL } from './model.js';
import { makeMouth } from './mouth.js';
import { ALL_OUT, near } from './numbers.js';
import { HALF, burden, fade, fresh, hooked, mend, mirror } from './pose.js';
import { GO, TOTAL } from './times.js';
import { Q, V } from './tools.js';
import { makeStrand } from './trays.js';
const { PI, abs, exp, floor, hypot, max, min, sign, sin } = Math;

export const CARD = {
  name: 'Gravity Drop',
  line: 'A judge on stilts whose own two hands cannot agree: when one goes down the other goes up, and it is never his fault.',
  weapon: 'Hauls one tray to the very top, leans over you and lets go.',
  tool: 'While the dropped tray lies there with a slack chain, knock the brass hook off it. Then the other one: the chain runs away over his wheels.',
  helps:
    'Shares out the harvest for two little ones: tips left, tips right, until the odd fruit lands on his own head and both trays hang level.',
  size: [2.0, 3.1, 9.6],
};

export const REEL = {
  'Heavy or not?': [
    ['notice', 0.6],
    ['wind', TOTAL.wind],
    ['strike', TOTAL.strike],
    ['recover', TOTAL.recover],
  ],
  'Round you go!': [['act', TOTAL.swing, { extra: { act: 'swing' } }]],
  Walk: [['idle', 2.4, { move: 1 }]],
  Fidget: [['act', TOTAL.fidget, { calm: true, extra: { act: 'fidget' } }]],
  Laugh: [['laugh', 2.4]],
  Gasp: [['gasp', 0.8]],
  Panic: [['panic', 1.3]],
  Punched: [['ouch', 0.5, { hit: 1 }]],
  Dizzy: [['stun', 2, { hit: 1 }]],
  Disarmed: [['act', TOTAL.disarmed, { extra: { act: 'disarmed' }, hit: 1 }]],
  Surrender: [['act', TOTAL.surrender, { extra: { act: 'surrender' } }]],
  Helps: [
    ['act', TOTAL.helps, { extra: { act: 'helps' } }],
    ['act', TOTAL.helps, { extra: { act: 'helps' } }],
  ],
  'Knocked out': [['die', TOTAL.die, { hit: 1 }]],
};

// Which clip plays, how many seconds its 0..1 are, and whether one lost tray weighs on it: the attack and his own acts know themselves what is left.
const CLIPS = {
    notice: [notice, TOTAL.notice, true],
    wind: [wind, TOTAL.wind],
    strike: [(him, u) => after(him, u - GO), TOTAL.strike],
    recover: [(him, u) => after(him, u + TOTAL.strike - GO), TOTAL.recover],
    laugh: [laugh, TOTAL.laugh, true],
    gasp: [gasp, TOTAL.gasp, true],
    panic: [panic, TOTAL.panic, true],
    ouch: [ouch, TOTAL.ouch, true],
    stun: [dizzy, TOTAL.stun, true],
    sleep: [sleep, 1, true],
    fume: [fume, TOTAL.fume, true],
    held: [held, 1, true],
    thrown: [thrown, 1, true],
    die: [die, TOTAL.die, true],
  },
  ACTS = {
    swing: [swing, TOTAL.swing],
    fidget: [fidget, TOTAL.fidget],
    disarmed: [disarmed, TOTAL.disarmed],
    surrender: [surrender, TOTAL.surrender],
    helps: [helps, TOTAL.helps],
  },
  NOTHING = [() => {}, 1],
  // No tray, no attack: he only hangs his head. kit/fight.js never lets him start one either.
  NEEDS_TRAY = new Set(['notice', 'wind', 'strike', 'recover', 'sleep', 'fume']),
  MIRRORED = new Set(['wind', 'strike', 'recover']);

// Everything one of him is and remembers.
function makeHim(me) {
  return {
    me,
    J: me.joints,
    live: (me.live = { dizzy: 0 }),
    corners: cornersOfAll(me.joints),
    asked: { time: 0, phase: 'idle', p: 0 }, // what pose() was asked for last
    P: fresh(), // the pose, see pose.js
    // Springs: how far each part is off the pose right now.
    springs: {
      a0: spring(5.2, 0.13, 0.25, 0.9),
      a1: spring(5.6, 0.13, 0.25, 0.9),
      f0: spring(5.4, 0.13, 0.25, 0.8),
      f1: spring(5, 0.13, 0.25, 0.8),
      y: spring(15, 0.28, 0.2, 0.22),
      rx: spring(9, 0.25, 0.2, 0.16),
      rz: spring(9, 0.22, 0.2, 0.16),
      d: spring(17, 0.14, 0.12, 0.28),
      g0: spring(24, 0.2, 0, 0.7),
      g1: spring(22, 0.2, 0, 0.7),
    },
    strands: [makeStrand(), makeStrand()], // the chain below each wheel, see trays.js
    // What blows have taken, looked at when a clip starts and kept to its end.
    lone: 0, // 1: only the left tray is left, -1: only the right one
    none: false, // both are gone
    spilled: false, // the chain lies on its heap already
    runs: false, // it runs off now
    other: false, // he hauls the left tray: the attack in a mirror
    hung: { p: V(), q: Q() }, // where the right tray hung when it was knocked off
    clip: { id: '', at: -9, p: 0, move: 0, since: -9, from: null }, // which clip played last, when and how far; since when it plays, and the pose it came from
    heard: {}, // what cues.js has played of it
    // Hit while he lies, sits or hangs in the opening he gets from there into what follows: first the weight, a moment later boots and hands.
    downed: false,
    seam: makeSeam(me, 'body>hips>leg*>rod*>boot* body>arm*>wheel*>hook*>tray*>gem*'),
    sway: new Sway(160),
    speed: null, // how fast he really gets on
    place: V(),
    placeWas: V(),
    winks: 0,
  };
}

// ---- the pose of this moment
const EVERY = 17, // while nobody fights: every so many seconds, after so many
  WAITS = 7;
function stand(him, phase, move, extra) {
  const { P, none, lone } = him,
    w = 1 - min(1, move * 2);
  argue(P, w);
  if (none) return crest(him);
  if (!lone) return;
  if (phase === 'idle')
    balance(him, w * (extra.calm ? 1 - span((P.t % EVERY) - WAITS, 4.7, TOTAL.fidget + 0.3, 0.5) : 1));
  else P.d = P.rz = P.x = 0;
}
function idle(him, move, extra) {
  const { P, none, lone } = him;
  walk(him, move);
  if (!extra.calm || move >= 0.01 || none) return;
  const u = (P.t % EVERY) - WAITS;
  if (u <= (lone ? 5.05 : 0) || u >= TOTAL.fidget) return;
  P.d = P.rz = P.x = 0;
  fidget(him, u);
}
function flinch(P, phase, flash) {
  if (phase === 'idle' && flash > 0.42) P.F.mood = 'stun';
  if (phase !== 'idle' && phase !== 'recover') return;
  P.rx -= 0.16 * clamp01(flash);
  P.z -= 0.1 * clamp01(flash);
}
const finite = (x) => (Number.isFinite(x) ? x : 0);
function aim(him) {
  const { time = 0, phase = 'idle', p = 0, move: asked = 0, flash = 0, reduce = false } = him.asked,
    extra = him.asked.extra ?? {},
    move = finite(asked),
    P = (him.P = fresh()),
    [play, long, weighs] = (phase === 'act' ? ACTS[extra.act] : CLIPS[phase]) ?? NOTHING;
  P.t = finite(time);
  P.calm = reduce ? 0.35 : 1;
  if (phase === 'idle' || phase === 'notice') stand(him, phase, move, extra);
  if (phase === 'idle') idle(him, move, extra);
  else if (him.none && NEEDS_TRAY.has(phase)) crest(him);
  else play(him, clamp01(finite(p)) * long);
  if (weighs) burden(him);
  if (him.none && him.spilled && !P.S.off0 && phase !== 'die') {
    P.S.off0 = P.S.off1 = P.S.bare = true;
    P.d = ALL_OUT;
    P.fold0 = P.fold1 = max(P.fold0, 0.14);
  }
  flinch(P, phase, flash);
}

// ---- a clip starts
// What has he got? A tray that a blow knocks off now falls from where it hung.
function takeStock(him, s, id) {
  const { P: old, clip, hung, J } = him,
    { time: t = 0, p = 0, phase, extra } = s,
    [right, left] = [hooked(him, 0), hooked(him, 1)];
  him.none = !right && !left;
  him.lone = right === left ? 0 : left ? 1 : -1;
  him.other = him.lone > 0 && (MIRRORED.has(phase) || extra?.act === 'swing');
  him.spilled = him.none && (him.spilled || (old.S.off0 && old.S.off1 && old.d < -17));
  him.runs = him.none && !him.spilled;
  if (extra?.act !== 'disarmed' || (id === clip.id && t >= clip.at && p >= clip.p)) return;
  if (clip.id !== id && t >= clip.at && t - clip.at < 0.12 && !old.S.off0) {
    hung.p.copy(J.trayR.position);
    hung.q.copy(J.trayR.quaternion);
  } else {
    hung.p.set(-WHEEL[0] - R, WHEEL[1] - HANG - DROP, WHEEL[2]);
    hung.q.identity();
  }
}
// Both hooks lie on the floor.
const settled = ({ S, fl }) => S.off0 && S.off1 && !S.scatter && fl.every((f) => f.t > 2);
// May the last pose fade into this one?
const follows = (old, P) =>
  (!old.fl.length && !P.fl.length) || (settled(old) && settled(P) && old.fl.length === P.fl.length);
function blend(him, t) {
  const { P, clip, downed, seam } = him,
    { from } = clip;
  if (!from) return;
  const left = downed ? seam.k(t) : 1 - ease((t - clip.since) / 0.16);
  if (!(left > 0)) return;
  P.turn += near(from.turn - P.turn) * left;
  const spin = [P.wr0, P.wr1];
  for (const { hold, hx, hz, hw } of HALF) if (from[hold] > 0 && !P[hold]) for (const n of [hx, hz, hw]) P[n] = from[n]; // a tray that lay somewhere is picked up there
  fade(P, from, left, downed ? seam.lag(t) : left);
  const h = 0.16 * sin(PI * left);
  for (const { x, y, z } of HALF) if (hypot(P[x] - from[x], P[z] - from[z]) > 0.03 && P[y] < h) P[y] = h;
  // wheels go the short way round
  HALF.forEach(({ wr }, i) => {
    const old = from[wr] + (P.S.bare && !from.S.bare ? turnOf(sides[i], from.d) : 0);
    P[wr] = spin[i] + near(old - spin[i]) * left;
  });
}
function show(him) {
  him.seam.free();
  apply(him);
  him.seam.mend(him.asked.time ?? 0);
}
function pose(him, s) {
  const { clip, P: old } = him,
    { time: t = 0, phase = 'idle', p = 0, move = 0, extra } = s,
    taken = phase === 'idle' ? HALF.map((_, i) => +!hooked(him, i)).join('') : '',
    id = phase + (extra?.act ?? '') + taken,
    goesOn = (phase === 'recover' && clip.id === 'strike') || (phase === 'strike' && clip.id === 'wind');
  him.asked = s;
  if (phase === 'idle' || (!goesOn && (id !== clip.id || t < clip.at || p < clip.p - 0.3))) takeStock(him, s, id);
  aim(him);
  const { P } = him;
  if (him.other) {
    mirror(P);
    P.turn += facingYou(phase, p);
  }
  mend(P);
  if (id !== clip.id || t < clip.at || abs(move - clip.move) > 0.4) {
    him.downed = him.seam.next(s, clip.id, clip.at);
    clip.from = !goesOn && t >= clip.at && t - clip.at < 0.12 && follows(old, P) ? old : null;
    clip.since = t;
    if (!goesOn) him.heard = {};
  }
  clip.id = id;
  clip.at = t;
  clip.p = p;
  clip.move = move;
  blend(him, t);
  show(him);
}

// ---- time passes
const UP = V(0, 1, 0),
  top = V(),
  turned = Q(),
  q = Q(); // only for the length of one call
// How he is thrown about, seen from his own block, and how fast he gets on.
function pushOn(him, dt) {
  const { me, J, P, place } = him,
    size = me.root.scale.x || 1;
  J.body.updateWorldMatrix(true, false);
  top.set(0, 2.3, 0).applyMatrix4(J.body.matrixWorld).divideScalar(size);
  J.all.getWorldQuaternion(turned).multiply(q.setFromAxisAngle(UP, P.ry)).invert();
  const push = him.sway.follow(top, dt);
  push.applyQuaternion(turned);
  place.copy(me.root.position).divideScalar(size);
  him.speed = pace(him.speed, place, him.placeWas, dt);
  if (P.S.scatter) push.set(0, 0, 0);
  return push.multiplyScalar(P.calm * 0.2);
}
function still(s, dt) {
  s.x *= exp(-dt * 14);
  s.v = 0;
  s.was = null;
}
// Everything loose lags behind the pose, and the push throws it the other way.
function swingOn({ P, springs: N, strands }, dt, push) {
  const { S } = P,
    loose = S.tight ? 0 : 1; // while he spins the chains stand out by themselves
  for (const i of [0, 1]) {
    const { a, f, g, hold } = HALF[i],
      gem = N[g];
    if (strands[i].down || P[hold] > 0.5 || S.whirl || S.off0 || P[a] > 2) {
      still(N[a], dt);
      still(N[f], dt);
    } else {
      run(N[a], dt, P[a], -sides[i] * push.x * loose);
      run(N[f], dt, P[f], -push.z * loose);
    }
    run(gem, dt, 0);
    if (gem.x < 0) {
      gem.x = 0;
      if (gem.v < 0) gem.v *= -0.35;
    }
  }
  run(N.y, dt, P.y);
  run(N.rx, dt, P.rx, -push.z * 0.12);
  run(N.rz, dt, P.rz, push.x * 0.12);
  if (S.off0 || S.off1) {
    N.d.x = N.d.v = 0;
    N.d.was = null;
  } else run(N.d, dt, P.d);
  if (abs(P.d + N.d.x) > PLAY + 0.05) N.d.x = sign(P.d) * max(0, PLAY + 0.05 - abs(P.d));
}
function wink(him) {
  const { time = 0, phase } = him.asked,
    winks = floor((time + 1.1) / 3.1);
  if (winks === him.winks) return;
  him.winks = winks;
  if (phase === 'idle') him.me.face?.blink?.();
}

export function makeActing(me) {
  me.root.updateMatrixWorld(true);
  const him = makeHim(me),
    mouth = makeMouth(me),
    { springs } = him;
  weld(me);
  split(me, me.chain, 12, (i) => floor(i / 3)); // he bursts: the chain breaks up
  pose(him, him.asked);
  return {
    pose: (s) => pose(him, s),
    tick(dt) {
      if (dt > 0) {
        dt = min(dt, 0.1);
        swingOn(him, dt, pushOn(him, dt));
        wink(him);
        cues(him);
        show(him);
      }
      me.face?.tick?.(dt);
      mouth(dt, him.P);
    },
    // A blow knocks at everything loose. The direction is in his own space.
    punch([x, , z], power = 1) {
      springs.rx.v += 2.2 * z * power;
      springs.rz.v -= 2.2 * x * power;
      HALF.forEach(({ a, f, g }, i) => {
        springs[f].v += 2.5 * z * power;
        springs[a].v += 2.5 * sides[i] * x * power;
        springs[g].v += 3 * power;
      });
    },
  };
}
