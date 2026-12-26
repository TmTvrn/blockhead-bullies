// Three pictures of her, no more, until the owner has said yes: standing, one laugh, and the pose of the posters. Times and beats of the laugh are the game's (LAUGH in game/src/game/beats.js).
// Every pose is a list of wishes in the space of her waist: where the hands go, how the head hangs, how far the storeys of hair are off each other. The arms reach for it.
import * as T from 'three';
import { ease } from '../../../../game/src/core/math.js';
import { LAUGH } from '../../../../game/src/game/beats.js';
import { weld } from '../../kit/weld.js';
import { BLADES, FORE, NECK, SHOE, SHOULDER, SKIRT, STEP, TIERS, UPPER } from './model.js';
const { sin, cos, abs, min, max, exp, PI, acos } = Math,
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  Q = () => new T.Quaternion();
export const CARD = {
  name: 'Queen Bully',
  line: 'She has the plans, the fan and the laugh. Everything else has to wait.',
  weapon: 'Her fan: the front smiles for her, the back is the plan.',
  tool: 'The brass pin of her fan.',
  helps: 'Not decided: the owner has the last word on her.',
  size: [2.4, 6.4, 19],
  giant: true,
};
export const REEL = {
  Laugh: [['act', LAUGH.time, { extra: { act: 'laugh' } }]],
  Stand: [['idle', 6, { calm: true }]],
  Poster: [['act', 3, { extra: { act: 'poster' } }]],
};
const REST = {
  lean: 0,
  tilt: -0.03,
  nod: 0.1,
  roll: 0.05,
  sway: -0.06,
  turn: -0.1,
  skirt: -0.025,
  squash: 0,
  tower: 0,
  pop: [0, 0, 0],
  crownUp: 0,
  crownRoll: -0.16,
  tip: 0,
  open: 1,
  fan: [-2.75, 0.62, 1.35],
  fanRot: [-0.08, 0.3, 0.36],
  fanPole: [-0.75, -0.9, -0.25],
  hand: [1.95, 0.3, 0.8],
  handRot: [0.35, 0.5, 2.95],
  pole: [1, 0.05, -0.45],
  mood: 'idle',
  glow: 0,
  brow: 0,
};
const mixed = (a, b, k) => {
  const o = {};
  for (const n in a)
    o[n] =
      typeof a[n] === 'number'
        ? a[n] + (b[n] - a[n]) * k
        : Array.isArray(a[n])
          ? a[n].map((v, i) => v + (b[n][i] - v) * k)
          : k < 0.5
            ? a[n]
            : b[n];
  return o;
};
const UP = { fan: [-2.6, 1.0, 1.5], fanRot: [-0.05, 0.25, 0.3] },
  CHEEK = { hand: [2.35, 1.95, 1.35], handRot: [0.1, -0.35, 0.45], pole: [1, -0.6, -0.2] };
const {
  breath,
  ho: [one, two, three],
  hold,
  snap,
  land,
} = LAUGH;
// The laugh. Breath, two politely behind the hand, and the third one gets away: the head goes back, the hair takes the lift, the crown leaves the house. Then she sees that you saw.
const KEYS = [
  [0, {}],
  [0.07, { open: 1, mood: 'sly', tilt: 0.05, roll: 0.07 }],
  [
    breath,
    {
      mood: 'gasp',
      lean: 0.24,
      tilt: 0.2,
      squash: 0.5,
      ...UP,
      open: 0.55,
      hand: [1.9, 1.0, 1.3],
      handRot: [0.1, 0, 1.2],
      pole: CHEEK.pole,
    },
  ],
  [one - 0.035, { mood: 'gasp', lean: 0, tilt: -0.06, squash: -0.15, tower: 0.05, ...CHEEK, ...UP }],
  [one, { mood: 'ho', lean: -0.14, tilt: -0.2, squash: 0.2, pop: [0.42, 0.08, 0.03], ...CHEEK, ...UP, glow: 0.5 }],
  [
    one + (two - one) * 0.55,
    { mood: 'hoo', lean: -0.07, tilt: -0.12, squash: -0.1, pop: [0, 0.2, 0.08], ...CHEEK, ...UP, glow: 0.35 },
  ],
  [
    two,
    {
      mood: 'ho',
      lean: -0.19,
      tilt: -0.27,
      squash: 0.24,
      pop: [0.2, 0.62, 0.2],
      crownUp: 0.15,
      ...CHEEK,
      ...UP,
      glow: 0.6,
    },
  ],
  [
    two + (three - two) * 0.55,
    {
      mood: 'hoo',
      lean: -0.1,
      tilt: -0.17,
      squash: -0.14,
      pop: [0, 0.05, 0.3],
      crownUp: 0.2,
      ...CHEEK,
      ...UP,
      glow: 0.4,
    },
  ],
  [
    three,
    {
      mood: 'ho',
      lean: -0.26,
      tilt: -0.36,
      squash: -0.2,
      pop: [0.55, 0.75, 0.95],
      crownUp: 1.0,
      tip: -0.1,
      skirt: 0,
      open: 1,
      fan: [-3.5, 1.75, 0.3],
      fanRot: [-0.2, 0.15, 0.75],
      hand: [3.1, 1.75, 0.9],
      handRot: [-0.1, 0, -0.85],
      pole: [0.5, -1, 0],
      glow: 1,
    },
  ],
  [
    three + 0.06,
    {
      mood: 'ho',
      lean: -0.29,
      tilt: -0.41,
      squash: -0.2,
      pop: [0.46, 0.64, 0.8],
      crownUp: 2.3,
      tip: -0.15,
      skirt: 0,
      open: 1,
      fan: [-3.55, 1.8, 0.2],
      fanRot: [-0.2, 0.1, 0.85],
      hand: [3.15, 1.85, 0.8],
      handRot: [-0.1, 0, -0.95],
      pole: [0.5, -1, 0],
      glow: 1,
    },
  ],
  [
    hold - 0.03,
    {
      mood: 'ho',
      lean: -0.3,
      tilt: -0.42,
      squash: -0.2,
      pop: [0.42, 0.6, 0.76],
      crownUp: 2.7,
      tip: -0.17,
      skirt: 0,
      open: 1,
      fan: [-3.55, 1.8, 0.2],
      fanRot: [-0.2, 0.1, 0.9],
      hand: [3.15, 1.85, 0.8],
      handRot: [-0.1, 0, -1.0],
      pole: [0.5, -1, 0],
      glow: 1,
    },
  ],
  [
    hold,
    {
      mood: 'shock',
      lean: -0.22,
      tilt: -0.2,
      squash: -0.1,
      pop: [0.2, 0.25, 0.3],
      crownUp: 2.7,
      tip: -0.12,
      fan: [-3.4, 1.3, 0.8],
      hand: [3.0, 1.3, 1.1],
      handRot: [0, 0, -0.8],
      pole: [0.5, -1, 0],
      brow: 0.8,
    },
  ],
  [snap, { mood: 'pout', lean: 0.13, tilt: 0.12, squash: 0.45, crownUp: 2.2, open: 0.08 }],
  [land, { mood: 'pout', lean: 0.06, tilt: 0.06, squash: 0.28, open: 0.2 }],
  [land + 0.05, { squash: -0.06, crownUp: 0.12 }],
  [1, {}],
].map(([t, o]) => [t, { ...REST, ...o }]);
const laugh = (p) => {
  let i = 1;
  while (i < KEYS.length - 1 && p > KEYS[i][0]) i++;
  const [a, A] = KEYS[i - 1],
    [b, B] = KEYS[i],
    k = min(1, max(0, (p - a) / (b - a))),
    o = mixed(A, B, ease(k));
  o.mood = k < 0.3 ? A.mood : B.mood;
  return o;
};
// Over the recycling bins, and over the intake: chin up, all teeth, the fan spread behind her cheek like a sunrise, the free hand open: come in, bring it all.
const POSTER = {
  ...REST,
  lean: -0.07,
  tilt: -0.08,
  nod: 0.08,
  roll: 0.08,
  sway: -0.14,
  turn: -0.12,
  tower: -0.02,
  fan: [-2.55, 1.55, 0.5],
  fanRot: [0.02, 0.1, 0.5],
  fanPole: [-0.6, -1, -0.2],
  hand: [3.5, 1.5, 1.5],
  handRot: [-0.55, -0.25, -0.95],
  pole: [0.4, -1, -0.1],
  mood: 'beam',
  glow: 0.45,
  brow: 0.35,
  crownRoll: -0.13,
};

export function makeActing(me) {
  weld(me);
  const J = me.joints,
    e = new T.Euler(),
    q = Q(),
    q1 = Q(),
    v = V(),
    m = new T.Matrix4(),
    X = V(),
    Y = V(),
    Z = V(),
    loose = Object.fromEntries(['tier', 'ring', 'crown', 'tail', 'side'].map((n) => [n, { x: 0, v: 0 }])),
    was = { tilt: null, roll: 0, v: 0, r: 0 };
  let now = REST;
  // Shoulder to wrist: two bones, the elbow towards the pole. A wish out of reach is brought into reach.
  function reach(n, s, to, pole, rot) {
    const S = V(s * SHOULDER[0], SHOULDER[1], SHOULDER[2]),
      W = V(...to),
      D = W.clone().sub(S),
      l = min(UPPER + FORE - 0.04, max(0.9, D.length()));
    D.normalize();
    const P = V(...pole);
    P.addScaledVector(D, -P.dot(D)).normalize();
    const a = acos(min(1, max(-1, (UPPER * UPPER + l * l - FORE * FORE) / (2 * UPPER * l)))),
      E = S.clone()
        .addScaledVector(D, UPPER * cos(a))
        .addScaledVector(P, UPPER * sin(a)),
      H = S.clone().addScaledVector(D, l),
      side = V().crossVectors(D, P).normalize();
    const bone = (from, to2, out) => {
      Y.subVectors(from, to2).normalize();
      X.copy(side);
      Z.crossVectors(X, Y);
      return out.setFromRotationMatrix(m.makeBasis(X, Y, Z));
    };
    const U = bone(S, E, Q()),
      F = bone(E, H, Q());
    J['upper' + n].quaternion.copy(U);
    J['fore' + n].quaternion.copy(U).invert().multiply(F);
    J['hand' + n].quaternion
      .copy(F)
      .invert()
      .multiply(q1.setFromEuler(e.set(...rot, 'YXZ')));
  }
  function put(o) {
    const high = abs(sin(o.tip)) * 2.55,
      k = o.squash;
    J.skirt.position.set(0, SKIRT + high * 0.55, -0.1 * high);
    J.skirt.rotation.set(o.tip, 0, o.skirt);
    J.skirt.scale.set(1 + 0.03 * k, 1 - 0.045 * k, 1 + 0.03 * k);
    J.waist.rotation.set(o.lean, o.turn, o.roll);
    J.neck.position.y = NECK;
    J.neck.rotation.set(o.tilt, o.nod, o.sway);
    const c = loose;
    TIERS.forEach(([, , h], i) => {
      const j = J['tier' + i];
      j.position.y = (i ? TIERS[i - 1][2] : 3.25) + o.pop[i];
      j.rotation.set(
        o.tower * (i + 1) * 0.5 + c.tier.x * (0.4 + 0.3 * i),
        0,
        -o.sway * 0.3 - o.roll * 0.15 + c.side.x * (0.4 + 0.3 * i),
      );
    });
    J.crown.position.y = TIERS[2][2] + o.crownUp + max(0, c.crown.x);
    J.crown.rotation.set(-0.1 * o.crownUp, 0.25 * o.crownUp, o.crownRoll + c.side.x * 0.4);
    reach('R', -1, o.fan, o.fanPole, o.fanRot);
    reach('L', 1, o.hand, o.pole, o.handRot);
    for (let i = 0; i < BLADES; i++) J['blade' + i].rotation.z = -(i - (BLADES - 1) / 2) * STEP * o.open;
    for (const [n, s] of [
      ['L', 1],
      ['R', -1],
    ]) {
      J['ring' + n].rotation.set(
        -o.tilt - o.lean - o.tip + c.ring.x,
        0,
        s * (0.05 + 0.25 * (o.pop[0] + o.pop[2])) - o.sway - o.roll + c.side.x,
      );
      J['tail' + n].rotation.set(0.42 - o.tip + 0.6 * c.tail.x, 0, s * 0.05 + c.side.x * 0.5);
      J['shoe' + n].position.set(s * SHOE[0], 0, SHOE[2] + 0.25 * high);
      J['shoe' + n].rotation.set(0, s * 0.12, 0);
    }
  }
  function pose(s) {
    const t = s.time ?? 0,
      act = s.phase === 'act' ? s.extra?.act : '',
      calm = s.reduce ? 0.3 : 1;
    let o;
    if (act === 'laugh') {
      o = laugh(s.p);
      const shake = calm * ease((s.p - three) / 0.02) * (1 - ease((s.p - hold + 0.02) / 0.02));
      o = {
        ...o,
        tilt: o.tilt + 0.02 * shake * sin(t * 44),
        pop: o.pop.map((h, i) => h + 0.07 * shake * sin(t * 44 - i * 0.9)),
      };
      J.key.rotation.z = 4 * PI * ease((s.p - three) / 0.3);
    } else {
      const flap = calm * 0.07 * sin(t * 3.4),
        br = calm * sin(t * 1.7),
        P = act === 'poster' ? POSTER : REST;
      o = {
        ...P,
        squash: P.squash + 0.1 * br,
        sway: P.sway + 0.012 * sin(t * 1.7 - 0.6),
        roll: P.roll + 0.008 * br,
        fanRot: [P.fanRot[0], P.fanRot[1] + flap, P.fanRot[2] + 0.4 * flap],
        mood: P === REST && t % 3.7 < 0.1 ? 'blink' : P.mood,
      };
      J.key.rotation.z =
        (((t * 0.35) | 0) + ease(((t * 0.35) % 1) / 0.16)) *
        PI; /* half a turn at a time: it always comes to rest as a bow */
    }
    now = o;
    put(o);
    const f = me.face;
    f.express(o.mood);
    f.brow = o.brow;
    f.glow = o.glow;
    f.look(0, act === 'poster' ? 0.1 : 0);
    f.flash = s.flash ?? 0;
    f.reduce = !!s.reduce;
  }
  const swing = (l, dt, w, d, push, lim) => {
    for (let left = dt; left > 1e-6; left -= 1 / 240) {
      const h = min(left, 1 / 240);
      l.v += (push - w * w * l.x - 2 * d * w * l.v) * h;
      l.x += l.v * h;
    }
    if (abs(l.x) > lim) {
      l.x = max(-lim, min(lim, l.x));
      l.v *= 0.3;
    }
  };
  // What hangs and what is stacked comes after: the storeys, the crown, the earrings, the ribbon.
  function tick(dt) {
    const a = now.tilt + now.lean + now.tip,
      r = now.sway + now.roll;
    if (was.tilt === null || dt <= 0) {
      was.tilt = a;
      was.r = r;
      me.face.tick(dt);
      return;
    }
    const d = min(dt, 0.1),
      va = max(-9, min(9, (a - was.tilt) / d)),
      vr = max(-9, min(9, (r - was.r) / d));
    was.tilt = a;
    was.r = r;
    swing(loose.tier, d, 15, 0.28, -8 * va, 0.09);
    swing(loose.side, d, 13, 0.25, -8 * vr, 0.09);
    swing(loose.ring, d, 8, 0.12, -14 * va, 0.6);
    swing(loose.tail, d, 7, 0.15, -10 * va, 0.4);
    swing(loose.crown, d, 20, 0.3, 30 * max(0, -va), 0.14);
    put(now);
    me.face.tick(dt);
  }
  return { pose, tick, punch() {} };
}
