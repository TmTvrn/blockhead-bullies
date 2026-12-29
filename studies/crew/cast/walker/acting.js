// The walker's old moves are the original's (studies/bullies-v2/walker/acting.js), untouched. Here is what happens when
// somebody takes his rocket racks instead of breaking him.
// One thing is new in his old clips: after the salvo he is spent. His recover takes SPENT seconds instead of 1.9 and
// stops where he hangs lowest: down on his belly between his boots, lamps out, racks drooping where a fist gets at
// them. Then he goes on exactly as before. In the game too his `recover` should last that long.
// Hips and boots are handles, exactly as in the original; its own legs.js puts the legs between.
import * as T from 'three';
import { broken } from '../../kit/broken.js';
import { ease } from '../../../../game/src/core/math.js';
import { makeActing as original } from '../../../bullies-v2/walker/acting.js';
import { solve } from '../../../bullies-v2/walker/legs.js';
import { REEL as OLD } from '../../../bullies-v2/reel.js';
import { ANKLE, HIP, HIPS, LEGS, MOUTH, NECK, POD, RACK, REACH, STAND, toes } from './model.js';
import { LONG as CHANGE, ON, flight } from '../../kit/change.js';
import { CROOKED, change as moment, changing, hang, hauls, helping } from './helps.js';
import { lowest } from '../../kit/acting/boots.js';
import { euler, extend, hulls, matrixOf, place, way } from '../../kit/first.js';
const { PI, abs, cos, exp, max, min, sin } = Math,
  TAU = 2 * PI,
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  Q = () => new T.Quaternion();
const T_OFF = 7.8,
  act = (what, time) => [['act', time, { extra: { act: what } }]];
export const CARD = {
  name: 'Salvo Walker',
  line: 'Four boots, four rockets, and never once a look at what he steps on.',
  weapon: 'He stamps his four boots down one after the other, and every stamp loads a rocket.',
  tool: 'Hit the axles of his racks. With one rack he is lopsided; the first shot from it turns him round and throws the other one off.',
  helps: 'He stands very still for once. Out of his racks hang two swings.',
  size: [2.1, 4.6, 16],
  giant: true,
};
const SPENT = 4.65;
const SALVO = 'Stomp and rockets!',
  DOWN_AT = 0.42;
export const REEL = {
  ...OLD.walker,
  [SALVO]: OLD.walker[SALVO].map((x) => (x[0] === 'recover' ? ['recover', SPENT] : x)),
  Disarmed: act('disarmed', T_OFF),
  Surrender: act('surrender', 4),
  Change: [...act('change', CHANGE), ...act('helps', 4)],
  Helps: act('helps', 4),
};
const FALL = 0.76,
  N = ['R', 'L'],
  LIE = [V(-5.1, 0, 1.3), V(5.1, 0, 0.7)],
  X = V(1, 0, 0);

export function makeActing(me) {
  broken(me);
  const J = me.joints,
    hull = hulls(J),
    v = V(),
    w = V(),
    a = V(),
    q = Q(),
    q1 = Q(),
    M = new T.Matrix4(),
    hips = { position: V(), quaternion: Q() },
    boots = LEGS.map(() => ({ position: V(), quaternion: Q() }));
  const pulse = (s, at, up, down) => (s < at ? 0 : s < at + up ? ease((s - at) / up) : 1 - ease((s - at - up) / down));
  const lit = [1, 1, 1, 1],
    barrel = [0, 0, 0, 0];
  // A rack with its two barrels, turned like this: how far its lowest corner is below its middle.
  const deep = (side, turn) => {
    let y = lowest(hull('rack' + N[side]), turn, v);
    for (const { i } of LEGS)
      if (i % 2 === side) {
        const j = J['barrel' + i];
        a.copy(j.position).applyQuaternion(turn);
        y = min(y, a.y + lowest(hull('barrel' + i), turn, v));
      }
    return y;
  };
  // On its outer side, muzzles to the player and a little out.
  const flat = (side) => euler(0, side ? 0.45 : -0.35, 0).multiply(euler(0, 0, side ? -PI / 2 : PI / 2));
  const lying = (side) => {
    const t = flat(side),
      p = LIE[side].clone();
    p.y = 0.005 - deep(side, t);
    place(me, J['rack' + N[side]], p, t);
  };
  // o: hips x y z rx ry rz, head nx ny nz up, boots(i, d, f) -> { x z y pitch yaw } from where they stand
  function stand(o) {
    hips.position.set(o.x ?? 0, HIPS + (o.y ?? 0), o.z ?? 0);
    hips.quaternion.copy(euler(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0));
    for (const { i, d, f } of LEGS) {
      const { x = 0, z = 0, y = 0, pitch = 0, yaw = 0 } = o.boots?.(i, d, f) ?? {};
      boots[i].position.set(d * STAND.x + x, y, f * STAND.z + z);
      boots[i].quaternion.copy(euler(pitch, toes(d, f) + yaw, 0));
    }
    // Sitting, the boots stay and the hips give way: a leg folds only so far, and no boot goes through the floor for
    // it.
    if (o.loose)
      for (let n = 0; n < 8; n++) {
        let up = 0;
        for (const { i, d, f } of LEGS) {
          if (boots[i].position.y > 0.03) continue;
          v.set(d * HIP[0], 0, f * HIP[1])
            .applyQuaternion(hips.quaternion)
            .add(hips.position)
            .sub(boots[i].position);
          const l = Math.hypot(Math.hypot(v.x, v.z) - REACH, v.y - ANKLE);
          if (l < 2.81) up = max(up, ((2.81 - l) * l) / max(1, abs(v.y - ANKLE)));
        }
        if (!up) break;
        hips.position.y += up;
      }
    solve(J, hips, boots, !!o.loose);
    const nx = o.nx ?? 0,
      nz = o.nz ?? 0;
    J.head.quaternion.copy(euler(nx, o.ny ?? 0, nz));
    J.head.position.set(
      0,
      NECK + 1.55 * max(0, abs(sin(nx)) - 0.05) + 1.9 * max(0, abs(sin(nz)) - 0.02) + (o.up ?? 0),
      0,
    );
    if (J.key) J.key.rotation.z = o.key ?? 0;
  }
  const slides = () => {
    for (const { i, d } of LEGS) J['barrel' + i].position.set(d * POD[0], (i < 2 ? 1 : -1) * POD[1], barrel[i]);
  };
  // Last of all: the lamps follow their barrels, wherever those lie.
  function lamps() {
    const { power, beam, smoke } = me.live;
    for (let i = 0; i < 4; i++) {
      me.lamps.power.setX(i, lit[i]);
      power[i] = lit[i];
      beam[i] = smoke[i] = 0;
    }
    me.lamps.place(J);
    me.live.dizzy = 0;
  }
  const STUMP = N.map((n) => J['stump rack' + n]),
    quiet = () => {
      me.kids.visible = me.props.visible = false;
      for (const m of me.lamps.meshes) m.visible = true;
      N.forEach((n, i) => {
        STUMP[i].visible = !!J['rack' + n].userData.off;
      });
      J.rackL.visible = J.rackR.visible = true;
    };
  const look = (mood, x = 0, y = 0, { k = 1, brow = 0, glow = 0 } = {}) => {
    const f = me.face;
    f.express(mood, k);
    f.look?.(max(-1, min(1, x)), max(-1, min(1, y)));
    f.brow = brow;
    f.glow = glow;
    f.flash = 0;
  };
  // A rack that falls: from where it hangs, over onto its outer side, with one bounce.
  function falls(side, u, turns = 0) {
    const j = J['rack' + N[side]];
    matrixOf(me, j, M).decompose(a, q, w);
    const from = a.clone(),
      turn0 = q.clone(),
      T0 = FALL,
      k = min(1, u / T0),
      over = flat(side),
      turn = turn0.slerp(over, ease(k));
    if (turns && k < 1) turn.premultiply(q1.setFromAxisAngle(V(0, 1, 0), turns * sin(k * PI)));
    const at = from.clone().lerp(LIE[side], 1 - (1 - k) ** 1.6);
    at.y = from.y + 1.6 * u - ((from.y + 1.6 * T0 - 0.005 + deep(side, over)) / (T0 * T0)) * u * u;
    if (u > T0) turn.premultiply(q1.setFromAxisAngle(X, 0.09 * sin((u - T0) * 22) * exp(-(u - T0) * 6)));
    const floor = 0.005 - deep(side, turn);
    at.y = u > T0 ? floor + 0.55 * abs(sin((u - T0) * 9)) * exp(-(u - T0) * 5.5) : max(at.y, floor);
    if (u > T0 + 1.2) lying(side);
    else place(me, j, at, turn);
  }

  // ---- one rack gone: the other one pulls him over. He leans against it, loads what he has left, fires. It pushes
  // only on one side: round he goes, and the rack flies off its axle.
  const SHOT = 3.55,
    OFF = 3.72,
    DOWN = OFF + FALL,
    HOP = OFF + 0.02;
  function disarmed(t, p, S) {
    const s = p * T_OFF,
      calm = S.reduce ? 0.35 : 1;
    quiet();
    const tip = way(s, [
        [0.02, 0],
        [0.5, 1],
        [0.72, 1],
        [1.25, -0.12],
        [1.5, 0],
      ]),
      prop = way(s, [
        [0.9, 0],
        [1.5, 1],
        [OFF, 1],
        [OFF + 0.25, 0],
      ]),
      hop1 = pulse(s, 0.12, 0.3, 0.2),
      hop2 = pulse(s, 0.78, 0.18, 0.18),
      load = [2.05, 2.55],
      ram = load.map((c) => pulse(s, c, 0.12, 0.16)),
      kick = pulse(s, SHOT, 0.05, 0.42),
      whirl = way(s, [
        [SHOT, 0],
        [SHOT + 0.24, 1],
        [4.1, 0.75],
        [4.7, 0],
      ]),
      up4 = pulse(s, HOP, 0.17, 0.2),
      light = way(s, [
        [OFF, 0],
        [OFF + 0.3, 1],
        [5.0, 0.35],
        [5.3, 0],
      ]),
      over = way(s, [
        [OFF, 0],
        [OFF + 0.35, 1],
        [4.6, -0.5],
        [5.0, 0.2],
        [5.3, 0],
      ]),
      aim = way(s, [
        [2.9, 0],
        [3.25, 1],
        [SHOT, 1],
        [SHOT + 0.1, 0],
      ]),
      meek = ease((s - 6.75) / 0.4),
      jar = pulse(s, FALL - 0.02, 0.05, 0.3) + pulse(s, DOWN, 0.05, 0.35);
    barrel[0] = -0.75 * ram[0] - 1.02 * kick;
    barrel[2] = -0.75 * ram[1];
    barrel[1] = barrel[3] = -0.2 * ease(s / 0.6);
    const flick = (at) => (s < at ? 1 : max(0, 1 - (s - at) / 0.5) * (sin(s * 90) > -0.2 ? 1 : 0));
    lit[1] = lit[3] = flick(0.3);
    lit[0] = (1 + 0.9 * ram[0] + 1.1 * aim + 1.2 * kick) * flick(DOWN - 0.1);
    lit[2] = (1 + 0.9 * ram[1] + 0.3 * aim) * flick(DOWN);
    stand({
      x: -0.95 * tip + 0.62 * prop + 0.3 * over - 0.05 * (ram[0] + ram[1]),
      y:
        -0.5 * tip * (tip > 0 ? 1 : 0) -
        0.28 * prop +
        0.2 * light +
        0.75 * up4 -
        0.3 * jar -
        0.35 * aim -
        0.75 * meek -
        0.15 * (ram[0] + ram[1]),
      z: -0.25 * aim - 0.75 * kick,
      rx: 0.03 + 0.05 * aim - 0.14 * kick - 0.06 * light,
      ry: -0.42 * whirl,
      rz: 0.21 * tip - 0.075 * prop - 0.13 * over + 0.03 * (ram[0] + ram[1]),
      nx:
        -0.05 +
        0.1 * jar +
        0.09 * aim -
        0.16 * light +
        way(s, [
          [5.1, 0],
          [5.4, 0.1],
          [6.5, 0.1],
          [6.9, 0],
        ]),
      ny: way(s, [
        [0.2, 0],
        [0.55, 0.55],
        [0.95, 0.55],
        [1.3, 0],
        [1.8, 0],
        [2.05, -0.4],
        [2.7, -0.4],
        [2.95, 0],
        [SHOT, 0],
        [SHOT + 0.2, 0.3],
        [4.4, -0.4],
        [4.9, -0.4],
        [5.3, 0.6],
        [5.8, 0.6],
        [6.15, -0.6],
        [6.5, -0.6],
        [6.8, 0],
      ]),
      nz: 0.07 * tip + 0.05 * over + 0.02 * sin(s * 30) * aim * calm,
      key: s * 1.4,
      boots: (i, d, f) =>
        d > 0
          ? {
              y: 0.75 * hop1 * (f > 0 ? 1 : 0.7) + 0.62 * up4,
              x:
                -0.35 *
                way(s, [
                  [0.15, 0],
                  [0.55, 1],
                  [0.8, 1],
                  [1.1, 0],
                ]),
            }
          : { y: 0.6 * hop2 * (f > 0 ? 1 : 0.8) + 0.62 * up4 },
    });
    slides();
    J.rackR.rotation.x = -0.12 * aim + 0.12 * kick + 0.04 * (ram[0] + ram[1]);
    J.rackR.position.x = -RACK[0] - 0.55 * ease((s - SHOT - 0.02) / (OFF - SHOT - 0.02));
    falls(1, s);
    if (s > OFF) falls(0, s - OFF, 0.9);
    lamps();
    me.live.beam[0] = 0.5 * aim;
    me.live.smoke[0] = s > SHOT && s < SHOT + 0.5 ? 0.7 : 0;
    const [mood, x, y, o] =
      s < 0.18
        ? ['stun']
        : s < 1.1
          ? ['shock', 0.8, -0.3]
          : s < 1.7
            ? ['grit', -0.4, 0, { brow: -0.5 }]
            : s < 2.0
              ? ['smug']
              : s < 2.95
                ? ['smug', -0.9, 0.2, { brow: -0.4 }]
                : s < SHOT
                  ? ['manic', 0, 0, { brow: -1, glow: 0.6 * aim }]
                  : s < SHOT + 0.35
                    ? ['stun']
                    : s < 4.75
                      ? [
                          'shock',
                          -0.8,
                          way(s, [
                            [4, 0.4],
                            [4.4, -0.7],
                          ]),
                        ]
                      : s < 5.0
                        ? ['dazed']
                        : s < 5.85
                          ? ['shock', 0.9, 0, { brow: 0.8 }]
                          : s < 6.55
                            ? ['shock', -0.9, 0, { brow: 0.8 }]
                            : ['shock', 0, -0.2, { brow: 1, k: 0.8 }];
    look(mood, x, y, o);
  }

  // ---- he sits down hard, and up come his two front boots, soles out, a wall as wide as his face. Then they part,
  // just a gap. Nobody is hitting him.
  const seat = (rx) => {
    const e = euler(rx, 0, 0);
    return 0.01 - lowest(hull('hips'), e, v);
  };
  function surrender(t, p, S) {
    const s = p * 4,
      calm = S.reduce ? 0.35 : 1;
    quiet();
    const sit = way(s, [
        [0, 0],
        [0.42, 1, 'in'],
        [3.0, 1],
        [3.75, 0.42],
      ]),
      up = way(s, [
        [0.18, 0],
        [0.62, 1],
        [2.95, 1],
        [3.55, 0],
      ]),
      part = way(s, [
        [1.55, 0],
        [1.85, 1],
        [2.3, 1],
        [2.45, 0],
        [2.85, 0],
        [3.2, 1],
      ]),
      dip = pulse(s, 0.42, 0.06, 0.25),
      quake = up * (1 - part * 0.8) * calm * 0.035 * sin(t * 61),
      RX = 0.12,
      low = seat(RX),
      // Behind his soles he pants, his knees knock, and at .95 s he makes himself smaller still.
      heave = up * calm * sin(s * 6.4),
      knock = up * (1 - part) * calm * 0.11 * max(0, sin(s * 11.5)),
      duck =
        up *
        way(s, [
          [0.85, 0],
          [1.05, 1],
          [1.45, 1],
          [1.7, 0],
        ]),
      end = ease((s - 3.55) / 0.4);
    lit.fill(0);
    barrel.fill(-0.2);
    slides();
    stand({
      loose: true,
      y: (low - HIPS) * sit + 0.12 * dip,
      z: -0.5 * sit,
      rx: RX * sit,
      nx: 0.2 * up * (1 - 0.3 * part) + 0.05 * end + 0.05 * heave + 0.1 * duck,
      nz: 0.05 * part * up,
      ny: quake * 0.4,
      up: -0.02 * dip - 0.05 * duck + 0.035 * heave,
      boots: (i, d, f) =>
        f > 0
          ? {
              x: d * ((1.22 - STAND.x) * up + 0.62 * part * up + knock) + quake,
              z: (5.35 - STAND.z) * up + (s > 1 ? 1.5 * sit * (1 - up) : 0),
              y: (1.8 + 0.05 * heave + 0.12 * duck) * up,
              pitch: (-1.5 + 0.05 * heave) * up,
              yaw: (-toes(d, f) + d * 0.5 * part) * up,
            }
          : { x: d * 1.45 * sit, z: 2.6 * sit, yaw: d * -1.7 * sit, y: 1.2 * pulse(s, 0.05, 0.18, 0.2) },
    });
    lying(0);
    lying(1);
    lamps();
    if (s < 0.4) look('shock', 0, 0, { brow: 1 });
    else if (s < 1.6) look('stun');
    else if (s < 2.4)
      look(
        'shock',
        way(s, [
          [1.7, 0],
          [1.9, 0.7],
          [2.1, -0.7],
          [2.3, 0],
        ]),
        0,
        { brow: 1, k: 0.7 },
      );
    else if (s < 2.95) look('stun');
    else look('shock', 0, 0.2, { brow: 1, k: 0.9 });
  }

  // ---- later: a frame with four legs and two hooks. He rocks from his ankles, just enough to keep them going.
  function helps(t, p) {
    quiet();
    const a0 = TAU * p,
      side = way(p, [
        [0, 0],
        [0.12, 1],
        [0.38, 1],
        [0.5, 0],
        [0.62, -1],
        [0.88, -1],
        [1, 0],
      ]),
      swing = [
        [-0.42 * sin(a0), -cos(a0)],
        [0.42 * sin(a0), cos(a0)],
      ];
    lit.fill(0);
    barrel.fill(0);
    stand({
      y: -0.06 + 0.05 * cos(2 * a0),
      z: 0.1 * sin(a0 + 0.9),
      rx: 0.02,
      ry: 0.035 * sin(a0 + 0.9),
      rz: -0.015 * side,
      nx: 0.09,
      ny: 0.13 * side,
      nz: 0.025 * side,
      key: 0.5 * sin(a0),
      boots: (i, d, f) => ({ x: -d * 0.45, z: f * 0.55 }),
    });
    slides();
    crooked();
    lamps();
    dim();
    helping(me.kids, p, hang(me, rackAt, barrelAt, [1, 1], swing), swing);
    look(p > 0.44 && p < 0.54 ? 'blink' : 'haha', 0.9 * side, -0.4, { brow: 1, k: 0.45 });
  }
  // From now on the racks sit as they landed: neither is straight.
  const rackAt = (i) => matrixOf(me, J['rack' + N[i]], new T.Matrix4()),
    barrelAt = (i) => matrixOf(me, J['barrel' + i], new T.Matrix4()),
    dim = () => {
      for (const m of me.lamps.meshes) m.visible = false;
    },
    crooked = (k = [1, 1]) => {
      for (const i of [0, 1])
        J['rack' + N[i]].rotation.set(CROOKED[i][0] * k[i], CROOKED[i][1] * k[i], CROOKED[i][2] * k[i]);
    };

  // ---- four little ones, two to a rack. He sits down on the spot and shuts his eyes. Clonk, clonk: he has them back,
  // and he could. He thinks it over; and out of each comes a beam with a swing.
  const A = new T.Matrix4(),
    B = new T.Matrix4(),
    C = new T.Matrix4(),
    LATE = [0.1, 0];
  function change(t, p, S) {
    const s = p * CHANGE,
      c = moment(s),
      late = [moment(s - LATE[0]), c],
      calm = S.reduce ? 0.35 : 1,
      up = way(s, [
        [2.12, 0],
        [2.55, 1],
      ]),
      duck = c.flinch * (1 - 0.15 * c.peek),
      quake = calm * 0.035 * sin(t * 61) * duck * (1 - c.peek),
      jolt = c.jolt + late[0].jolt,
      out = [0.1, 0].map((l) => ease((s - 2.46 - l) / 0.2)),
      drop = [0.1, 0].map((l) => {
        const x = s - 2.5 - l;
        return x < 0.2 ? -2.5 + 0.9 * max(0, x / 0.2) ** 2 : -1.6 * cos((x - 0.2) * 7.2) * exp(-(x - 0.2) * 4.2);
      }),
      glad = c.proud,
      RX = 0.12,
      low = seat(RX);
    lit.fill(0);
    barrel.fill(-0.2 * (1 - up));
    slides();
    quiet();
    stand({
      loose: up < 1,
      y:
        (low - HIPS) * (0.42 + 0.33 * duck) * (1 - up) -
        0.06 * up -
        0.3 * jolt -
        0.16 * c.shy * (1 - glad) +
        0.12 * pulse(s, 3.04, 0.14, 0.2),
      z: -0.21 * (1 - up),
      rx: RX * 0.42 * (1 - up) + 0.02 * up,
      rz: 0.05 * (c.jolt - late[0].jolt),
      nx: 0.05 + 0.16 * duck - 0.1 * c.peek + 0.08 * jolt + 0.05 * glad,
      ny:
        quake +
        0.16 *
          way(s, [
            [2.02, 0],
            [2.12, 1],
            [2.24, 1],
            [2.36, -1],
            [2.5, -1],
            [2.7, 0],
          ]) +
        0.12 *
          way(s, [
            [3.05, 0],
            [3.2, 1],
            [3.35, 1],
            [3.6, 0],
          ]),
      nz: quake * 0.6,
      up: -0.05 * duck,
      boots: (i, d, f) => {
        const k = way(s, [
            [2.12 + 0.05 * i, 0],
            [2.4 + 0.05 * i, 1],
          ]),
          m = (a_, b_) => a_ + (b_ - a_) * k;
        return f > 0
          ? { x: m(0, -d * 0.45), z: m(0.87, 0.55), y: 0.45 * sin(PI * k) }
          : { x: m(d * 0.61, -d * 0.45), z: m(1.09, -0.55), yaw: m(d * -0.71, 0), y: 0.45 * sin(PI * k) };
      },
    });
    crooked([late[0].hang || 1, c.hang || 1]);
    const h = hauls(s);
    for (const i of [0, 1]) {
      STUMP[i].visible = false;
      if (late[i].on) continue;
      const j = J['rack' + N[i]],
        turn = euler(0, 0.12 * late[i].tug * (i ? -1 : 1), 0).multiply(flat(i));
      matrixOf(me, j, B);
      A.compose(a.set(h[i].x, 0.005 - deep(i, turn), h[i].z), turn, w.set(1, 1, 1));
      if (late[i].fly > 0) flight(A, B, late[i].fly, 2.6, 0, C);
      else C.copy(A);
      C.decompose(a, q, w);
      place(me, j, a.clone(), q.clone());
    }
    lamps();
    dim();
    changing(
      me.kids,
      s,
      h,
      hang(
        me,
        rackAt,
        barrelAt,
        out,
        drop.map((x) => [x, 0]),
        s < ON ? matrixOf(me, J.head, new T.Matrix4()) : null,
      ),
    );
    const [mood, x, y, o] =
      s < 0.32
        ? ['shock', 0.6, -0.5, { brow: 1, k: 0.8 }]
        : c.peek > 0.5 && s < 1.6
          ? ['wink', 0.5, -0.5, { brow: 0.8 }]
          : s < 1.62
            ? ['stun']
            : s < 2.02
              ? ['shock', 0, 0, { brow: 1 }]
              : s < 2.5
                ? [
                    'shock',
                    way(s, [
                      [2.02, 0],
                      [2.12, 0.9],
                      [2.24, 0.9],
                      [2.36, -0.9],
                    ]),
                    0.2,
                    { brow: 0.6, k: 0.7 },
                  ]
                : s < 3.02
                  ? ['blink', 0, -0.4, { brow: 0.9 }]
                  : ['haha', 0.5 * sin(s * 7), -0.4, { brow: 1, k: 0.6 }];
    look(mood, x, y, o);
  }

  // ---- spent. His own recover, slowed down at its lowest point (p .16 to .235 of the old one), and from there lower
  // still.
  const track = [
      [0, 0],
      [0.3, 0.158, 'lin'],
      [3.2, 0.235, 'lin'],
      [SPENT, 1, 'lin'],
    ],
    zero = new T.Matrix4().makeScale(0, 0, 0);
  // A rack that is gone has no lamps, and when he bursts all four go out.
  for (const m of me.lamps.meshes) m.userData.stays = true;
  function dark() {
    for (let i = 0; i < 4; i++)
      if (J['rack' + N[i % 2]].userData.off) {
        me.lamps.power.setX(i, 0);
        for (const m of me.lamps.meshes) m.setMatrixAt(i, zero);
      }
  }
  function tired(rig) {
    const old = original(rig),
      H = old.handles;
    let sank = 9;
    return {
      ...old,
      pose(s = {}) {
        if (s.phase !== 'recover') {
          sank = 9;
          return old.pose(s);
        }
        const u = (s.p ?? 0) * SPENT,
          q0 = way(u, track);
        old.pose({ ...s, p: q0 });
        sank = u;
        const low = ease((u - 0.04) / (DOWN_AT - 0.04)) * (1 - ease((u - 3.2) / 1.2)),
          t = s.time ?? 0,
          breath = sin(t * 5.2) * low * (s.reduce ? 0.4 : 1);
        if (u > 4.55) return;
        let wide = 0;
        for (const { i, d, f } of LEGS) {
          const out = ease(u / DOWN_AT) * (1 - ease((q0 - 0.36 - 0.115 * i) / 0.11)),
            b = H['boot' + i];
          b.position.x += d * 0.7 * out;
          b.position.z += f * 0.7 * out;
          wide = max(wide, out);
        }
        H.hips.position.y -= max(2.05 * low, 0.95 * wide) - 0.13 * breath;
        solve(
          J,
          H.hips,
          LEGS.map(({ i }) => H['boot' + i]),
          true,
        );
        J.head.quaternion.multiply(q1.setFromAxisAngle(X, (0.07 + 0.05 * breath) * low));
        J.rackL.rotation.x += 0.3 * low;
        J.rackR.rotation.x += 0.3 * low;
        me.lamps.place(J);
        if (u > 0.7 && low > 0.4) {
          me.face.express(u < 2.3 || (u > 2.7 && u < 2.85) ? 'dazed' : 'sleepy');
          me.face.look?.(0, -0.5 * low);
        }
      },
      tick(dt, camera) {
        old.tick(dt, camera);
        if (sank < 9 && sank >= DOWN_AT && bump) {
          bump = false;
          emit('puff', { x: 0, y: 0.05, z: 0, n: 14, r: 0.5, speed: 3 });
        }
        if (sank < DOWN_AT) bump = true;
      },
    };
  }
  let bump = false,
    last = 0,
    what = '';
  const emit = (n, o) => me.fx?.emit(n, { on: me.root, ...o }),
    land = (side, r) => {
      emit('slam', { x: LIE[side].x, y: 0.03, z: LIE[side].z, r });
      emit('puff', { x: LIE[side].x, y: 0.05, z: LIE[side].z, n: 12, r: 0.4, speed: 3.4 });
    };
  const EVENTS = {
      disarmed: [
        [
          0.01,
          () => {
            emit('sparks', { x: 2.0, y: 7.7, z: 0.4, n: 24, speed: 5 });
            emit('clink', { x: 2.2, y: 7.7, z: 1.6, r: 1.1, dir: [0, 0, 1] });
          },
        ],
        [0.62, () => emit('puff', { x: 2.7, y: 0.05, z: 2.6, n: 5, r: 0.3 })],
        [FALL, () => land(1, 1.6)],
        [1.14, () => emit('puff', { x: -2.8, y: 0.05, z: 2.6, n: 5, r: 0.3 })],
        ...[
          [2.17, 0],
          [2.67, 2],
        ].map(([c, i]) => [
          c,
          () => me.fx?.emit('sparks', { on: J['barrel' + i], x: 0, y: 0, z: 0.8, n: 6, speed: 2 }),
        ]),
        [
          SHOT,
          () => {
            me.fx?.emit('puff', {
              on: J.barrel0,
              x: 0,
              y: 0,
              z: MOUTH + 0.3,
              dir: [0, 0.2, 1],
              kind: 'steam',
              n: 10,
              r: 0.4,
              speed: 3,
            });
            me.fx?.emit('sparks', { on: J.barrel0, x: 0, y: 0, z: MOUTH, dir: [0, 0.1, 1], n: 16, speed: 6 });
          },
        ],
        [DOWN, () => land(0, 1.6)],
      ],
      surrender: [[0.42, () => emit('puff', { x: 0, y: 0.05, z: 0.6, n: 12, r: 0.45, speed: 2.6 })]],
      change: [
        [0.42, () => emit('puff', { x: 0, y: 0.05, z: 0.4, n: 6, r: 0.35 })],
        [ON, () => emit('clink', { x: 2.6, y: 6.2, z: 1.4, r: 0.8, dir: [0, 0, 1] })],
        [ON + LATE[0], () => emit('clink', { x: -2.6, y: 6.2, z: 1.4, r: 0.8, dir: [0, 0, 1] })],
      ],
    },
    LAST = { disarmed: T_OFF, surrender: 4, change: CHANGE, helps: 4 };
  const acts = {
    disarmed,
    surrender,
    change,
    helps,
    leave: quiet,
    tick(dt, on, S) {
      const now = (S.p ?? 0) * LAST[on];
      if (on !== what || now < last) last = -1;
      what = on;
      for (const [at, f] of EVENTS[on] ?? []) if (now >= at && last < at) f();
      last = now;
    },
  };
  const all = extend(me, tired, acts, { loose: ['rackL', 'rackR'], after: () => me.lamps.place(J) });
  return {
    ...all,
    pose(s = {}) {
      all.pose(s.p > 1 ? { ...s, p: 1 } : s);
      dark();
    },
    tick(dt, camera) {
      all.tick(dt, camera);
      dark();
    },
  };
}
