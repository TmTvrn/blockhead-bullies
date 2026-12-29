// Saw's old moves are the original's (studies/bullies-v2/saw/acting.js), untouched. Here is what happens when somebody
// takes his blades instead of breaking him.
// Hull, legs and arms keep to the lengths of the model: a stub can only reach as far as his arms ever could, and that
// is not far.
import * as T from 'three';
import { ease } from '../../../../game/src/core/math.js';
import { makeActing as original } from '../../../bullies-v2/saw/acting.js';
import { REEL as OLD } from '../../../bullies-v2/reel.js';
import { ARM, BLADE, HULL, LEG, NECK, SLEEVE } from './model.js';
import { lowest } from '../../kit/acting/boots.js';
import { euler, extend, hulls, matrixOf, place, shiver, way } from '../../kit/first.js';
const { PI, abs, acos, cos, exp, max, min, sin, sqrt } = Math,
  TAU = 2 * PI,
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  Q = () => new T.Quaternion();
// Only for his old Knocked out: there the game throws him through the air, and on the bench the floor is where it was.
// In all other clips nothing of him goes under it.
const DIGS = [
  'edges',
  'rim',
  'head',
  'rivet',
  'ring',
  'plate',
  'fin',
  'lid',
  'screw',
  'screw slot',
  'grime',
  'face',
  'deep',
  'hub',
  'sole',
  'boot',
];
export const CARD = {
  name: 'Saw Dasher',
  line: 'Two wheels with teeth and a race that nobody else is running.',
  weapon: 'He drops onto his two blades and rolls you down like a cart without a driver.',
  tool: 'Hit the hubs. One blade rolls away; he shows off with the other until it unscrews itself and flies off.',
  helps:
    'His blades hang safely off the floor as two little Ferris wheels. He turns them very slowly, and looks after every guest.',
  size: [1.5, 2.9, 9],
  digs: DIGS,
};
const T_OFF = 7.6,
  act = (what, time) => [['act', time, { extra: { act: what } }]];
export const REEL = {
  ...OLD.saw,
  Disarmed: act('disarmed', T_OFF),
  Surrender: act('surrender', 4),
  Helps: act('helps', 4),
};
// Where the blades lie in the end, left and right.
const LIE = [V(-3.5, 0, 3.3), V(4.5, 0, 2.0)],
  X = V(1, 0, 0),
  DOWN = V(0, -1, 0);

export function makeActing(me) {
  // no sparks without a blade, see kit/burst.js
  for (const n of 'RL') me.joints['bite' + n].userData.follows = 'blade' + n;
  const J = me.joints,
    hull = hulls(J),
    N = ['R', 'L'],
    sides = [-1, 1],
    hullQ = Q(),
    hullP = V(),
    v = V(),
    w = V(),
    a = V(),
    d3 = V(),
    q = Q(),
    q1 = Q(),
    M = new T.Matrix4();
  const floor = (n, p, turn) => {
    p.y = max(p.y, 0.005 - lowest(hull(n), turn, v));
    return p;
  };
  // o: hull x y z rx ry rz, neck nx ny nz up, boots [x, z, y, pitch] beside where they stand
  function stand(o) {
    hullP.set(o.x ?? 0, HULL[1] + (o.y ?? 0), o.z ?? 0);
    hullQ.copy(euler(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0));
    const boots = sides.map((d, i) => {
      const [x = 0, z = 0, y = 0, pitch = 0, yaw = 0] = o.boots?.[i] ?? [];
      const turn = euler(pitch, yaw),
        at = V(d * LEG.ankle[0] + x, 0, 0.27 * d + z);
      at.y = y - lowest(hull('boot' + N[i]), turn, v);
      return { at, turn };
    });
    // Legs as long as they are: he sinks or rises until both reach.
    for (let n = 0; n < 6; n++)
      for (const [i, d] of sides.entries()) {
        v.set(d * LEG.from[0], LEG.from[1], 0)
          .applyQuaternion(hullQ)
          .add(hullP)
          .sub(boots[i].at);
        const side = v.x * v.x + v.z * v.z,
          up = v.y;
        if (up > sqrt(max(0.02, 1.24 ** 2 - side))) {
          if ((o.boots?.[i]?.[2] ?? 0) < 0.02) hullP.y -= up - sqrt(max(0.02, 1.24 ** 2 - side));
          else boots[i].at.y += up - sqrt(max(0.02, 1.24 ** 2 - side));
        } else if (up < sqrt(max(0.02, 0.68 ** 2 - side))) hullP.y += sqrt(max(0.02, 0.68 ** 2 - side)) - up;
      }
    J.body.position.set(0, 0, 0);
    J.body.quaternion.identity();
    J.body.scale.set(1, 1, 1);
    J.hull.position.copy(hullP);
    J.hull.quaternion.copy(hullQ);
    q1.copy(hullQ).invert();
    for (const [i, d] of sides.entries()) {
      w.copy(boots[i].at)
        .sub(hullP)
        .applyQuaternion(q1)
        .sub(v.set(d * LEG.from[0], LEG.from[1], LEG.from[2]));
      const L = max(0.64, min(1.25, w.length()));
      J['thigh' + N[i]].quaternion.setFromUnitVectors(DOWN, w.normalize());
      J['shin' + N[i]].position.set(0, -L, 0);
      J['shin' + N[i]].quaternion.identity();
      J['boot' + N[i]].quaternion
        .copy(
          q
            .copy(hullQ)
            .multiply(J['thigh' + N[i]].quaternion)
            .invert(),
        )
        .multiply(boots[i].turn);
    }
    J.neck.quaternion.copy(euler(o.nx ?? 0, o.ny ?? 0, o.nz ?? 0));
    {
      v.set(0, 1, 0).applyQuaternion(J.neck.quaternion);
      const x = abs(v.x),
        z = abs(v.z);
      J.neck.position.set(
        NECK[0],
        NECK[1] +
          max(0, 1.11 * x + 0.78 * z - 0.17, 0.9 * x + 0.68 * z - 0.075, 0.6 * Math.hypot(x, z) - 0.035) +
          (o.up ?? 0),
        NECK[2],
      );
    }
    J.key.rotation.z = o.key ?? 0;
  }
  // An arm: el up and fw forward (radians from straight out), long, and how much further the wrist bends the same two
  // ways.
  const aim = (d, el, fw, out) => out.set(d * cos(el) * cos(fw), sin(el), cos(el) * sin(fw));
  function arm(i, { el = 0, fw = 0, long = ARM.rest, bel = 0, bfw = 0 }) {
    const d = sides[i],
      D = d3.set(d, 0, 0);
    aim(d, el, fw, w);
    const lift = acos(max(-1, min(1, w.dot(D)))),
      si = sin(lift),
      co = cos(lift);
    let near = max(SLEEVE.near, (SLEEVE.rim + SLEEVE.r0 * si) / co, (SLEEVE.rim + SLEEVE.r * si) / co - SLEEVE.slope);
    near = min(near, 0.52);
    const l = max(ARM.min, near + SLEEVE.long + 0.12, min(ARM.max, long));
    // bent further than he should, the barrel stays on its stem
    near = min(near + max(0, min(0.25, (l - near - SLEEVE.long - 0.16) * 0.5)), 0.52);
    J['shoulder' + N[i]].quaternion.setFromUnitVectors(D, w);
    J['rod' + N[i]].position.set(d * l, 0, 0);
    J['sleeve' + N[i]].position.set(d * near, 0, 0);
    aim(d, el + bel, fw + bfw, a);
    J['wrist' + N[i]].quaternion
      .copy(J['shoulder' + N[i]].quaternion)
      .invert()
      .multiply(q.setFromUnitVectors(D, a));
  }
  const onAxle = (i, turn, off = 0) => {
    const b = J['blade' + N[i]];
    b.position.set(sides[i] * (ARM.out + off), 0, 0);
    b.rotation.set(turn, 0, 0);
  };
  const flat = (i, turn) =>
    euler(0, i ? 0.4 : -0.7, 0)
      .multiply(euler(0, 0, i ? PI / 2 : -PI / 2))
      .multiply(q1.setFromAxisAngle(X, turn));
  const lying = (i, turn = 0) => {
    const t = flat(i, turn),
      p = LIE[i].clone();
    place(me, J['blade' + N[i]], floor('blade' + N[i], p, t), t);
  };
  const quiet = () => {
    me.live.spin[0] = me.live.spin[1] = me.live.grind[0] = me.live.grind[1] = me.live.dash = me.live.dizzy = 0;
    me.riders.visible = false;
    for (const n of N) J['bite' + n].position.set(0, 0.01, 0);
  };
  const look = (mood, x = 0, y = 0, { k = 1, brow = 0, glow = 0 } = {}) => {
    const f = me.face;
    f.express(mood, k);
    f.look?.(max(-1, min(1, x)), max(-1, min(1, y)));
    f.brow = brow;
    f.glow = glow;
    f.flash = 0;
  };
  const pulse = (s, at, up, down) => (s < at ? 0 : s < at + up ? ease((s - at) / up) : 1 - ease((s - at - up) / down));

  // ---- the left one is hit off its axle: it rolls away, he tips to the heavy side. "I have another one!" He lets it
  // dance on the end of his arm, faster and faster. It was a left-hand thread.
  const FREE = 4.3,
    LAND = 6.0;
  const faster = (s) => {
    const A = 2.3,
      B = 4.0,
      W0 = 1.8,
      W1 = 27;
    if (s < A) return [W0, W0 * s];
    if (s < B) {
      const u = s - A,
        k = (W1 - W0) / (B - A);
      return [W0 + k * u, W0 * A + W0 * u + (k * u * u) / 2];
    }
    const at = W0 * A + ((W0 + W1) / 2) * (B - A);
    if (s < LAND) return [W1, at + W1 * (s - B)];
    const u = s - LAND;
    return [W1 * exp(-u * 4), at + W1 * (LAND - B) + (W1 / 4) * (1 - exp(-u * 4))];
  };
  function disarmed(t, p, S) {
    const s = p * T_OFF,
      calm = S.reduce ? 0.35 : 1;
    quiet();
    const tip = pulse(s, 0, 0.16, 0.7),
      sway = sin(min(1, s / 1.6) * 9) * exp(-s * 2.4) * calm,
      up = way(s, [
        [2.2, 0],
        [2.75, 1],
        [4.85, 1],
        [5.4, 0],
      ]),
      [spin, turn] = faster(s),
      buzz = up * min(1, spin / 27) * calm,
      freed = s > FREE ? ease((s - FREE) / 0.5) : 0,
      bang = pulse(s, LAND, 0.05, 0.35),
      end = ease((s - 6.2) / 0.35),
      fear = (late) =>
        calm *
        shiver(s - late, [
          [6.42, 6.74, 0.7],
          [6.86, 7.14],
          [7.2, 7.6, 1.4],
        ]),
      left = way(s, [
        [6.38, 0],
        [6.58, 1],
        [6.8, 1],
        [7.0, 0],
      ]),
      right2 = way(s, [
        [6.82, 0],
        [7.02, 1],
        [7.2, 1],
        [7.36, 0],
      ]),
      sag = way(s, [
        [7.12, 0],
        [7.4, 1],
      ]),
      bob = up * (1 - freed) * 0.07 * sin(s * 13);
    // The first is gone: the other one pulls him over; one boot comes off the floor, stamps down again.
    const step = pulse(s, 0.05, 0.22, 0.22),
      pop = pulse(s, FREE + 0.02, 0.1, 0.4);
    stand({
      x: -0.16 * tip + 0.22 * up - 0.12 * pop,
      y: -0.12 * tip + bob + 0.1 * pop - 0.22 * bang - 0.14 * end - 0.1 * sag,
      z: -0.12 * end,
      rx: way(s, [
        [0, 0.06],
        [0.12, -0.12],
        [0.6, 0.08],
        [2.2, 0.06],
        [2.7, -0.06],
        [4.4, -0.1],
        [5.6, -0.16],
        [LAND, 0],
        [LAND + 0.1, 0.16],
        [6.7, 0.05],
      ]),
      rz:
        0.2 * tip +
        0.1 * sway -
        0.24 * up * (1 - freed) -
        0.08 * freed * up +
        0.008 * buzz * sin(t * 83) +
        0.022 * fear(0) -
        0.05 * left +
        0.05 * right2,
      ry: way(s, [
        [0.3, 0],
        [0.8, 0.22],
        [1.6, 0.22],
        [2.1, 0],
        [2.6, -0.12],
        [5, -0.12],
        [6.0, 0],
      ]),
      nx:
        way(s, [
          [0, 0],
          [0.1, -0.22],
          [0.5, 0.12],
          [1.5, 0.16],
          [1.9, -0.06],
          [2.7, -0.1],
          [4.3, -0.16],
          [4.75, -0.42],
          [5.35, -0.4],
          [LAND, 0.12],
          [6.2, 0.14],
          [6.8, 0.2],
          [6.95, 0.08],
          [7.2, 0.2],
          [7.36, -0.05],
        ]) +
        0.02 * fear(0.05),
      ny: way(s, [
        [0.15, 0],
        [0.45, 0.72],
        [1.55, 0.72],
        [1.95, 0],
        [2.5, -0.1],
        [2.8, -0.42],
        [3.3, -0.05],
        [3.7, -0.05],
        [4.1, -0.45],
        [5.2, -0.4],
        [LAND, -0.35],
        [6.35, -0.35],
        [6.55, 0.5],
        [6.82, 0.62],
        [7.02, -0.55],
        [7.2, -0.62],
        [7.36, 0],
      ]),
      nz: -0.1 * tip - 0.2 * up * (1 - freed) + 0.05 * sin(s * 13 + 1) * up * (1 - freed),
      up: 0.12 * pop,
      boots: [
        [0, 0, 0.16 * pop, 0],
        [0.16 * step, 0, 0.34 * step, -0.15 * step],
      ],
      key: turn * 0.25 + 0.2 * fear(0.05),
    });
    // Left stub: up into his sight, down, on the hip; at the end both come up together.
    const see = way(s, [
        [0.2, 0],
        [0.5, 1],
        [1.5, 1],
        [1.9, 0],
      ]),
      shake = sin(s * 26) * pulse(s, 0.85, 0.1, 0.35) * calm;
    arm(1, {
      el:
        way(s, [
          [0, 0],
          [0.05, 0.3],
          [0.2, 0],
        ]) +
        0.5 * see +
        0.12 * shake -
        0.35 * up +
        0.42 * end +
        0.34 * left +
        0.05 * fear(0.04) -
        0.1 * sag,
      fw: 0.3 * see + 0.4 * end,
      long: ARM.rest + 0.45 * see - 0.1 * up + 0.4 * end,
      bel: 0.3 * see - 0.45 * up,
      bfw: 0.55 * see + 0.5 * end + 0.25 * left,
    });
    const right = (more) =>
      arm(0, {
        el: more + 0.58 * up + 0.42 * end - 0.1 * tip + 0.34 * right2 - 0.05 * fear(0.04) - 0.1 * sag,
        fw: 0.1 * up + 0.4 * end,
        long: ARM.rest + 0.72 * up + 0.4 * end,
        bel: 0.42 * up,
        bfw: 0.5 * end + 0.25 * right2,
      });
    right(0);
    onAxle(0, turn);
    if (s < 2.6)
      for (let n = 0, more = 0; n < 3; n++) {
        matrixOf(me, J.bladeR, M).decompose(a, q, w);
        const deep = 0.02 - a.y - lowest(hull('bladeR'), q, v);
        if (deep <= 0) break;
        right((more += deep / 1.9));
      } // the wheel that is left stands on the floor when he tips
    {
      // the left blade: off, down, away on its teeth, and over
      const b = J.bladeL;
      matrixOf(me, J.wristL, M);
      const u = min(1, s / 1.3),
        go = 1 - (1 - u) ** 2,
        fall = ease((s - 0.75) / 0.55) ** 1.5,
        ring = exp(-max(0, s - 1.3) * 5) * (s > 1.25 ? 1 : 0) * 0.1,
        g = s * 13,
        at = V(2.96 + (LIE[1].x - 2.96) * go, max(BLADE.r - 0.05, 2.88 + 1.2 * s - 12 * s * s), LIE[1].z * go),
        bounce = 0.35 * abs(sin(max(0, s - 0.24) * 11)) * exp(-max(0, s - 0.24) * 6) * (s > 0.24 ? 1 : 0);
      const roll = (LIE[1].z * go * 1.5) / BLADE.r,
        turnQ = q
          .setFromAxisAngle(v.set(cos(g), 0, sin(g)), ring)
          .clone()
          .multiply(euler(0, 0.4 * go, 0))
          .multiply(euler(0, 0, (PI / 2) * fall))
          .multiply(euler(roll, 0, 0));
      at.y = at.y * (1 - fall) + bounce * (1 - fall);
      floor('bladeL', at, turnQ);
      if (fall >= 1) at.y = 0.005 - lowest(hull('bladeL'), turnQ, v);
      place(me, b, at, turnQ);
    }
    onAxle(0, turn, 0.42 * ease((s - 3.85) / (FREE - 3.85)));
    me.live.spin[0] = s > 2.3 && s < LAND + 0.3 ? spin : 0;
    if (s > FREE) {
      // straight up, over his head's height, a slow curve, down in front of him
      const b = J.bladeR;
      matrixOf(me, b, M).decompose(a, q, w);
      const u = (s - FREE) / (LAND - FREE),
        t0 = s - LAND,
        hang = V(-3.6 + 0.5 * sin(u * PI), 0, 0.2 + 3.1 * ease((u - 0.3) / 0.6)),
        high = way(u, [
          [0, a.y + 0.3],
          [0.45, 8.1, 'out'],
          [0.62, 8.0],
          [1, 0, 'in'],
        ]),
        k = ease(u / 0.28),
        at = a.clone().lerp(hang, k);
      if (u > 0) at.y = u < 1 ? a.y * (1 - k) + high * k : 0;
      if (u >= 1) at.copy(LIE[0]);
      else at.lerp(V(LIE[0].x, at.y, LIE[0].z), ease((u - 0.6) / 0.4));
      const ring = u >= 1 ? 0.13 * exp(-t0 * 5) : 0.1 * sin(u * 9) * k,
        g = u < 1 ? s * 4 : t0 * 17,
        level = flat(0, turn),
        turnQ = Q()
          .setFromAxisAngle(v.set(cos(g), 0, sin(g)), ring)
          .multiply(q.clone().slerp(level, k));
      floor('bladeR', at, turnQ);
      place(me, b, at, turnQ);
    }
    const [mood, x, y, o] =
      s < 0.14
        ? ['stun']
        : s < 1.05
          ? ['shock', 0.6, -0.2]
          : s < 1.55
            ? ['sniff', 0.6, -0.2, { brow: 0.6 }]
            : s < 2.3
              ? [
                  'smug',
                  way(s, [
                    [1.6, 0],
                    [1.9, -0.9],
                    [2.2, -0.9],
                  ]),
                ]
              : s < 3.0
                ? ['smug', -0.7, 0.6]
                : s < 3.95
                  ? ['haha', 0, 0.1]
                  : s < FREE + 0.05
                    ? ['smug', -0.8, 0.7]
                    : s < 5.3
                      ? ['shock', -0.6, 1]
                      : s < LAND
                        ? [
                            'shock',
                            -0.6,
                            way(s, [
                              [5.3, 1],
                              [5.95, -0.9],
                            ]),
                          ]
                        : s < LAND + 0.2
                          ? ['stun']
                          : s < 6.45
                            ? ['dazed', -0.7, -0.4]
                            : s < 6.86
                              ? ['shock', 0.7, -0.4, { brow: 0.8 }]
                              : s < 7.24
                                ? ['shock', -0.7, -0.4, { brow: 1 }]
                                : ['shock', 0, 0, { brow: 1, k: 0.8 }];
    look(mood, x, y, o);
  }

  // ---- two stubs, one face, and they do not reach. Whatever he tries, one eye stays out; so he may as well look. Then
  // down they come.
  function surrender(t, p, S) {
    const s = p * 4,
      calm = S.reduce ? 0.35 : 1;
    quiet();
    const hide = way(s, [
        [0, 0.5],
        [0.3, 1],
        [2.85, 1],
        [3.7, 0],
      ]),
      left = way(s, [
        [0.8, 0],
        [1.05, 1],
        [1.35, 1],
        [1.6, 0],
      ]),
      right = way(s, [
        [1.35, 0],
        [1.6, 1],
        [1.8, 1],
        [2.05, 0],
      ]),
      peek = way(s, [
        [1.85, 0],
        [2.1, 1],
        [2.4, 1],
        [2.55, 0],
      ]),
      duck = way(s, [
        [2.4, 0],
        [2.58, 1],
        [2.85, 1],
        [3.5, 0],
      ]),
      quake = hide * (1 - 0.8 * peek) * calm * 0.012 * sin(t * 71),
      end = 1 - hide;
    stand({
      y: -0.3 * hide - 0.06 * duck - 0.08 * end,
      z: -0.2 * hide,
      rx: 0.3 * hide + 0.06 * duck + 0.05 * end,
      rz: quake + 0.05 * (left - right),
      nx: 0.34 * hide + 0.14 * duck - 0.12 * peek + 0.05 * end,
      ny: 0.2 * (right - left) + quake * 2,
      nz: 0.1 * (left - right),
      boots: [
        [0.12 * hide, -0.05, 0, 0, 0.12 * hide],
        [-0.12 * hide, -0.35, 0, 0, -0.12 * hide],
      ],
    });
    const both = (i, k) =>
      arm(i, {
        el: 0.72 * hide + 0.1 * k - 0.05 * duck - 0.1 * end,
        fw: 1.05 * hide + 0.12 * k * hide + 0.12 * end,
        long: ARM.max * hide + ARM.rest * end,
        bel: -0.5 * hide - 0.15 * end,
        bfw: 1.75 * hide,
      });
    both(1, left - 0.6 * right - 0.9 * peek);
    both(0, right - 0.6 * left - 0.1 * peek);
    lyingBoth();
    if (s < 0.85) look('stun');
    else if (s < 1.85)
      look(
        'shock',
        way(s, [
          [0.85, 0],
          [1.05, 0.9],
          [1.35, 0.9],
          [1.6, -0.9],
          [1.8, -0.9],
        ]),
        -0.3,
        { brow: 1, k: 0.7 },
      );
    else if (s < 2.45) look('shock', 0, 0.35, { brow: 1, k: 0.55 });
    else if (s < 2.95) look('stun');
    else
      look(
        'shock',
        way(s, [
          [3.0, 0],
          [3.2, -0.6],
          [3.4, 0.6],
          [3.6, 0],
        ]),
        0.2,
        { brow: 1, k: 0.9 },
      );
  }
  const lyingBoth = () => {
    lying(0, 0);
    lying(1, 0.6);
  };

  // ---- later: nothing touches the floor, nothing is in a hurry. Each wheel carries two guests who always sit upright.
  const m4 = new T.Matrix4(),
    swing = Q();
  function helps(t, p) {
    quiet();
    const a0 = TAU * p,
      mind = sin(a0),
      turn = PI * p;
    stand({
      y: 0.05 + 0.03 * sin(2 * a0),
      rx: 0.05,
      rz: 0.03 * mind,
      nx: 0.1 + 0.06 * abs(mind),
      ny:
        0.5 *
        way(p, [
          [0, 0],
          [0.12, 1],
          [0.38, 1],
          [0.5, 0],
          [0.62, -1],
          [0.88, -1],
          [1, 0],
        ]),
      nz: 0.05 * mind,
      key: turn,
    });
    for (const [i, d] of sides.entries()) {
      arm(i, { long: ARM.rest + 0.1, el: 0.05 - 0.03 * mind * d, bel: -0.05 });
      onAxle(i, turn);
      matrixOf(me, J['blade' + N[i]], M);
      a.setFromMatrixPosition(M);
      for (let k = 0; k < 2; k++) {
        const g = turn + k * PI + 0.5 + i * 0.9;
        v.set(a.x + d * 0.62, a.y + cos(g) * 1.62, a.z + sin(g) * 1.62);
        swing.copy(euler(0, d * 0.35, 0)).multiply(euler(0.16 * sin(a0 * 2 + k * 2 + i), 0, 0));
        me.riders.setMatrixAt(i * 2 + k, m4.compose(v, swing, w.set(1, 1, 1)));
      }
    }
    me.riders.instanceMatrix.needsUpdate = true;
    me.riders.visible = true;
    look(
      p > 0.4 && p < 0.52 ? 'wink' : 'haha',
      0.8 *
        way(p, [
          [0, 0],
          [0.12, 1],
          [0.38, 1],
          [0.5, 0],
          [0.62, -1],
          [0.88, -1],
          [1, 0],
        ]),
      -0.2,
      { brow: 1, k: 0.45 },
    );
  }

  // ---- once, on its moment
  let last = 0,
    what = '';
  const emit = (n, o) => me.fx?.emit(n, { on: me.root, ...o });
  const EVENTS = {
    disarmed: [
      [
        0.01,
        () => {
          emit('sparks', { x: 2.6, y: 2.9, z: 0.3, n: 20, speed: 5 });
          emit('clink', { x: 2.7, y: 2.9, z: 1, r: 0.9, dir: [0, 0, 1] });
        },
      ],
      [0.27, () => emit('puff', { x: 2.9, y: 0.05, z: 0.3, n: 4, r: 0.2 })],
      [0.49, () => emit('puff', { x: 0.9, y: 0.05, z: 0.5, n: 3, r: 0.16 })],
      [1.3, () => emit('puff', { x: LIE[1].x, y: 0.05, z: LIE[1].z, n: 8, r: 0.26, speed: 3 })],
      [
        FREE,
        () => {
          emit('sparks', { x: -3.2, y: 4.8, z: 0, n: 16, speed: 4 });
        },
      ],
      [
        LAND,
        () => {
          emit('slam', { x: LIE[0].x, y: 0.03, z: LIE[0].z, r: 1.3 });
          emit('puff', { x: LIE[0].x, y: 0.05, z: LIE[0].z, n: 10, r: 0.28, speed: 3.4 });
        },
      ],
    ],
  };
  const acts = {
    disarmed,
    surrender,
    helps,
    leave() {
      me.riders.visible = false;
    },
    tick(dt, on, S) {
      const now = (S.p ?? 0) * T_OFF;
      if (on !== what || now < last) last = -1;
      what = on;
      for (const [at, f] of EVENTS[on] ?? []) if (now >= at && last < at) f();
      last = now;
    },
  };
  return extend(me, original, acts, { loose: ['bladeL', 'bladeR'] });
}
