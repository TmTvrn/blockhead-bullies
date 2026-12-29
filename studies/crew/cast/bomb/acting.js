// The bomb's old moves are the original's (studies/bullies-v2/bomb/acting.js), untouched. Here is what happens when
// somebody takes the fuse instead of setting it off.
import * as T from 'three';
import { broken } from '../../kit/broken.js';
import { ease } from '../../../../game/src/core/math.js';
import { makeActing as original } from '../../../bullies-v2/bomb/acting.js';
import { REEL as OLD } from '../../../bullies-v2/reel.js';
import { ANKLE, HIP, LEG, MID, PETALS } from './model.js';
import { LONG as CHANGE, ON, flight } from '../../kit/change.js';
import { ASKEW, CROOKED, LATE, change as moment, hauling, sleeping } from './helps.js';
import { lowest } from '../../kit/acting/boots.js';
import { euler, extend, hulls, matrixOf, place, shiver, way } from '../../kit/first.js';
const { PI, abs, cos, exp, max, min, sin } = Math,
  TAU = 2 * PI,
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  Q = () => new T.Quaternion();
const T_OFF = 7.2,
  act = (what, time) => [['act', time, { extra: { act: what } }]];
// Only for his old Knocked out: there the game throws him through the air, and on the bench the floor is where it was.
// In all other clips nothing of him goes under it.
const DIGS = [
  'socket of the fuse',
  'hinge',
  'lid ring',
  'lid',
  'lid seam light',
  'lid core',
  'lining',
  'ribs',
  'star',
  'cap',
  'fuse',
  'collar',
  'rivet',
  'key',
  'face',
  'face plate',
  'screw',
  'grime',
  'screw slot',
  'mount',
  'seam light',
  'plate',
  'gasket',
  'hinge leaf',
  'key stem',
  'coil spring',
  'core',
  'bowl',
  'gland',
  'sole',
  'boot',
];
export const CARD = {
  name: 'Bomb Roller',
  line: 'He is one short thought away from going off, and he wants you to know it.',
  weapon: 'He lights himself, runs at you, and his boots run on without him. Then he goes off.',
  tool: 'Hit the foot of his fuse. The star flies; he looks for it, swells up without it, and only the fuse falls off.',
  helps: 'A lantern. He glows a little, stands very still and lets the small ones sleep at his boots.',
  size: [1.5, 3.2, 10],
  digs: DIGS,
};
export const REEL = {
  ...OLD.bomb,
  Disarmed: act('disarmed', T_OFF),
  Surrender: act('surrender', 4),
  Change: [...act('change', CHANGE), ...act('helps', 4)],
  Helps: act('helps', 4),
  'Knocked out': [['die', 0.9]],
};
const STAR = V(3.9, 0, 2.7),
  FUSE = V(-3.5, 0, 2.9),
  UP = V(0, 1, 0),
  FUSES = [0, 1, 2, 3, 4].map((i) => 'fuse' + i);

export function makeActing(me) {
  broken(me);
  const J = me.joints,
    L = me.lights,
    hull = hulls(J),
    sides = [-1, 1],
    N = ['R', 'L'],
    v = V(),
    w = V(),
    a = V(),
    q = Q(),
    q1 = Q(),
    q2 = Q(),
    M = new T.Matrix4(),
    M2 = new T.Matrix4(),
    ONE = V(1, 1, 1),
    hip = V();
  const pulse = (s, at, up, down) => (s < at ? 0 : s < at + up ? ease((s - at) / up) : 1 - ease((s - at - up) / down));
  // How deep the ball with its plates and lid would hang below its middle, turned like this.
  const shell = ['body', 'lid', 'petal0', 'petal1', 'petal2', 'petal3', 'petal4', 'petal5', 'petal6', 'petal7', 'key'],
    home = Object.fromEntries(
      shell.map((n) => [n, matrixOf(me, J[n]).premultiply(new T.Matrix4().makeTranslation(0, -MID, 0))]),
    );
  const depth = (turn, size = 1) => {
    let y = 0;
    for (const n of shell) {
      q1.setFromRotationMatrix(home[n]);
      a.setFromMatrixPosition(home[n]).applyQuaternion(turn);
      y = min(y, a.y + lowest(hull(n), q1.premultiply(turn), v));
    }
    return -y * size;
  };
  // o: x y z rx ry rz size of the ball; tuck 1 = the boots sit close under him and turn with him; roll 1 = he lies on
  // whatever is lowest; boots [z, y, pitch, x] each
  function stand(o) {
    const body = J.body,
      size = o.size ?? 1,
      tuck = o.tuck ?? 0,
      turn = euler(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0);
    J.all.position.set(0, 0, 0);
    J.all.quaternion.identity();
    body.quaternion.copy(turn);
    body.scale.setScalar(size);
    const free = MID + (o.y ?? 0),
      lie = o.roll ? depth(turn, size) : 0;
    body.position.set(o.x ?? 0, free + (max(lie + 0.004, 0) - free) * (o.roll ?? 0), o.z ?? 0);
    if (o.roll) body.position.y = max(body.position.y, lie + 0.004);
    body.updateMatrix();
    for (const [i, d] of sides.entries()) {
      const boot = J['boot' + N[i]],
        leg = J['leg' + N[i]],
        [z = 0, y = 0, pitch = 0, x = 0] = o.boots?.[i] ?? [];
      q.copy(euler(pitch, d * 0.13, 0));
      a.set(d * (HIP[0] + x) + (o.bx ?? 0), y - lowest(hull('boot' + N[i]), q, v), (o.bz ?? 0) + z);
      if (tuck > 0) {
        q2.copy(turn);
        w.set(d * HIP[0], -MID + 0.07, 0)
          .multiplyScalar(size)
          .applyQuaternion(turn)
          .add(body.position);
        const low = w.y + lowest(hull('boot' + N[i]), q2, v);
        if (low < 0) w.y -= low;
        a.lerp(w, tuck);
        q.slerp(q2, tuck);
        a.y = max(a.y, -lowest(hull('boot' + N[i]), q, v));
      }
      boot.position.copy(a);
      boot.quaternion.copy(q);
      leg.position.set(0, ANKLE, 0).applyQuaternion(q).add(a);
      hip.set(d * HIP[0], HIP[1] - MID, 0).applyMatrix4(body.matrix);
      v.subVectors(hip, leg.position);
      leg.scale.y = min(1, (v.length() + 0.12) / LEG);
      leg.quaternion.setFromUnitVectors(UP, v.normalize());
    }
    J.key.rotation.z = PI / 2 + (o.key ?? 0);
    J.gear.rotation.y = -1.7 * (o.key ?? 0);
    J.gear2.rotation.y = 2.125 * (o.key ?? 0);
    const lid = o.lid ?? 0,
      open = o.open ?? 0;
    J.lid.rotation.x = -lid;
    J.spring.scale.set(1, 1 + 0.55 * min(0.8, lid), 1);
    J.spring.rotation.x = -0.12 * lid;
    PETALS.forEach(({ out, q: g }, i) => {
      const j = J['petal' + i],
        k = open * 0.2 + (o.rattle ?? 0) * 0.03 * max(0, sin(i * 2.4 + (o.t ?? 0) * 70));
      j.position.set(out[0] * (1.8 + k), 2.19 - MID + k * 0.35, out[2] * (1.8 + k));
      j.quaternion.setFromAxisAngle(v.set(cos(g), 0, -sin(g)), k * 0.42);
    });
    // The fuse bends joint by joint: `bend` forward, `side` to his left.
    FUSES.forEach((n, i) =>
      J[n].rotation.set((o.bend ?? 0) * [0.5, 1, 1.2, 1.2, 1.1][i], 0, (o.side ?? 0) * (0.1 + 0.05 * i)),
    );
  }
  const warm = (m, k) => m.material.color.setRGB(2.1 * k, 0.62 * k * (0.6 + 0.6 * min(1, k)), 0.03 * k);
  function light(heat, lid, star = 0) {
    warm(L.core, 0.004 + min(1.15, 1.6 * heat));
    warm(L.lidCore, 0.004 + min(1.15, 1.6 * heat));
    warm(L.bowl, lid > 0.02 ? 0.22 + heat : heat);
    warm(L.mouth, 0.4 + heat);
    warm(L.lining, lid > 0.02 ? 0.02 + 0.5 * heat : 0.004);
    warm(L.haze, 0.13 * heat);
    L.haze.visible = lid > 0.02 && heat > 0.01;
    L.lines.visible = L.lidLines.visible = heat > 0.03;
    warm(L.star, star);
    L.star.visible = star > 0;
    if (L.lines.visible) {
      warm(L.lines, min(0.8, 1.5 * heat));
      warm(L.lidLines, min(0.8, 1.5 * heat));
      const at = L.lines.geometry.attributes.position;
      PETALS.forEach((_, i) => J['petal' + i].updateMatrix());
      L.lines.userData.rest.forEach(({ i, p }, k) => {
        v.copy(p).applyMatrix4(J['petal' + i].matrix);
        at.setXYZ(k, v.x, v.y, v.z);
      });
      at.needsUpdate = true;
    }
    Object.assign(me.live, { burn: 0, dizzy: 0, lid: min(1, lid / 0.72), seam: 0, open: 0 });
  }
  const STUMP = J['stump fuse0'],
    quiet = () => {
      me.kids.visible = me.pool.visible = false;
      STUMP.visible = !!J.fuse0.userData.off;
    };
  // Somebody has put them back who cannot reach up there: the fuse leans, the star sits on one point.
  const crooked = (k) => {
    J.fuse0.rotation.x += CROOKED[0] * k;
    J.fuse0.rotation.z += CROOKED[2] * k;
    J.star.rotation.z += ASKEW * k;
  };
  const shine = (k) => {
    me.pool.visible = k > 0.001;
    me.pool.position.set(0, 0.02, 0.4);
    me.pool.scale.set(4.9, 1, 4.9);
    me.pool.material.color.setRGB(k, 0.5 * k, 0.08 * k);
  };
  const look = (mood, x = 0, y = 0, { k = 1, brow = 0, glow = 0 } = {}) => {
    const f = me.face;
    f.express(mood, k);
    f.look?.(max(-1, min(1, x)), max(-1, min(1, y)));
    f.brow = brow;
    f.glow = glow;
    f.flash = 0;
  };
  // The star flies, bounces on its points and falls over. The fuse drops like a dead branch.
  const starFlat = (u) =>
    euler(0, 0.5, 0)
      .multiply(euler(-PI / 2, 0, 0))
      .multiply(euler(0, 0, u));
  const starLies = () => {
    const t = starFlat(0.4),
      p = STAR.clone();
    p.y = 0.005 - lowest(hull('star'), t, v);
    place(me, J.star, p, t);
  };
  const chain = () => {
      let y = 0;
      M2.identity();
      return (turn) => {
        y = 9;
        M2.identity();
        FUSES.forEach((n, i) => {
          if (i) {
            J[n].updateMatrix();
            M2.multiply(J[n].matrix);
          }
          M2.decompose(a, q1, w);
          y = min(y, a.applyQuaternion(turn).y + lowest(hull(n), q1.premultiply(turn), v));
        });
        return y;
      };
    },
    low = chain();
  const DEAD = euler(0, 0.9, 0).multiply(euler(0, 0, 1.42)),
    fuseLies = () => {
      const p = FUSE.clone();
      p.y = 0.005 - low(DEAD);
      place(me, J.fuse0, p, DEAD);
    };

  // ---- the star is gone. He looks for it: bends his fuse down before his nose, and squints at the bare end. Well,
  // then without. He swells, he rattles, he glows: pff. And that was the fuse.
  const PFF = 4.45,
    DROP = 5.05;
  function disarmed(t, p, S) {
    const s = p * T_OFF,
      calm = S.reduce ? 0.35 : 1;
    quiet();
    const hit = pulse(s, 0, 0.09, 0.45),
      seek = way(s, [
        [0.55, 0],
        [1.15, 1],
        [2.25, 1],
        [2.6, 0],
      ]),
      brave = way(s, [
        [2.6, 0],
        [3.1, 0.35],
        [3.5, 0.5],
        [4.3, 1],
        [PFF, 1],
        [PFF + 0.12, 0],
      ]),
      shake = brave * calm,
      pop = pulse(s, PFF, 0.07, 0.3),
      sag = way(s, [
        [PFF + 0.1, 0],
        [PFF + 0.5, 1],
      ]),
      sad = way(s, [
        [5.2, 0],
        [5.6, 1],
      ]),
      stamp = [2.75, 3.15, 3.55].reduce((m, c, i) => m + (i % 2 ? -1 : 1) * pulse(s, c, 0.13, 0.12), 0),
      wob = sin(s * 10) * exp(-s * 2.6) * calm;
    const size = 1 + 0.09 * brave - 0.03 * sag * (1 - ease((s - 5.4) / 0.6)) - 0.02 * sad,
      lid = 0.4 * hit + 0.09 * brave * abs(sin(t * 38)) + 0.75 * pulse(s, PFF, 0.06, 0.5),
      bump = pulse(s, DROP + 0.33, 0.04, 0.3);
    stand({
      t,
      size,
      y: 0.14 * brave + 0.25 * pop - 0.1 * hit - 0.12 * sag * (1 - sad) - 0.16 * sad,
      x: 0.03 * shake * sin(t * 57),
      rx:
        -0.05 -
        0.22 * hit +
        0.08 * seek +
        0.1 * brave -
        0.12 * pop +
        way(s, [
          [4.8, 0],
          [5.05, 0.14],
          [5.3, 0.14],
          [5.9, 0.12],
          [6.4, 0.02],
        ]),
      rz:
        0.12 * wob -
        0.05 * stamp +
        0.05 * sin(s * 5) * seek * (1 - seek * 0.3) +
        0.02 * shake * sin(t * 83) +
        way(s, [
          [5.3, 0],
          [5.6, 0.06],
          [6.1, 0.06],
          [6.5, 0],
        ]),
      ry:
        way(s, [
          [0.2, 0],
          [0.5, 0.28],
          [0.9, 0.28],
          [1.2, 0],
          [5.3, 0],
          [5.6, -0.3],
          [6.1, -0.3],
          [6.45, 0],
        ]) +
        0.015 * shake * sin(t * 71),
      boots: [
        [0, 0.5 * max(0, stamp), -0.3 * max(0, stamp)],
        [0, 0.5 * max(0, -stamp), -0.3 * max(0, -stamp)],
      ],
      lid,
      open: 0.25 * brave + 0.5 * pop,
      rattle: shake,
      key:
        0.6 * s +
        3 *
          way(s, [
            [2.6, 0],
            [4.4, 1, 'in'],
          ]),
      bend: 0.62 * seek + 0.03 * seek * sin(s * 9) - 0.2 * hit + 0.25 * brave * sin(t * 41) * 0.12 + 0.24 * sag,
      side: 0.5 * wob + (s < DROP ? 1.4 * sag : 1.4),
    });
    light((0.3 * brave + 0.03 * shake * sin(t * 43)) * (s < PFF ? 1 : 0) + 0.35 * pop, lid);
    if (s < 0.02) me.live.dizzy = 0;
    me.live.dizzy = 0;
    if (s > DROP) {
      // the fuse tips over the rim and falls
      matrixOf(me, J.fuse0, M).decompose(a, q2, w);
      const y0 = a.y,
        from = a.clone(),
        turn0 = q2.clone(),
        u = s - DROP,
        fall = min(1, u / 0.42),
        at = from.lerp(FUSE, fall);
      at.y = (1 - fall * fall) * y0 + 1.2 * fall * (1 - fall);
      const turn = euler(0, 0, TAU * fall).multiply(turn0.slerp(DEAD, ease(fall)));
      const y = 0.005 - low(turn);
      at.y = u < 0.42 ? max(at.y, y) : y + 0.45 * abs(sin((u - 0.42) * 9)) * exp(-(u - 0.42) * 6);
      if (u > 1.4) fuseLies();
      else place(me, J.fuse0, at, turn);
    }
    {
      // the star
      const fly = min(1, s / 0.75),
        u = max(0, s - 0.75),
        at = V(-0.3 + (3.0 + 0.3) * fly, 6.2 * (1 - fly) + 9.5 * fly * (1 - fly), 0.1 + 2.1 * fly),
        more = 1 - exp(-u * 2.6);
      at.x += (STAR.x - 3.0) * more;
      at.z += (STAR.z - 2.2) * more;
      const over = ease((u - 0.5) / 0.45),
        spin = 16 * min(s, 0.75) + 9 * more,
        turn = euler(0, 0.5 * fly, 0)
          .multiply(euler(0, 0, -spin))
          .slerp(starFlat(0.4), over);
      at.y = max(at.y, 0) + (u > 0 ? 1.1 * abs(sin(u * 7)) * exp(-u * 3.4) * (1 - over) : 0);
      const floor = 0.005 - lowest(hull('star'), turn, v);
      at.y = u > 0 ? floor + at.y : max(at.y, floor);
      if (over >= 1) starLies();
      else place(me, J.star, at, turn);
    }
    const [mood, x, y, o] =
      s < 0.16
        ? ['stun']
        : s < 0.95
          ? [
              'shock',
              0.8,
              way(s, [
                [0.15, 1],
                [0.7, 0.2],
                [0.95, -0.4],
              ]),
            ]
          : s < 1.2
            ? ['sniff', 0, 1]
            : s < 2.3
              ? ['dazed', 0.12 * sin(s * 9), 0.9]
              : s < 2.65
                ? ['smug']
                : s < 3.6
                  ? ['angry', 0, 0, { brow: -1, glow: 0.2 }]
                  : s < PFF
                    ? ['rage', 0, 0, { brow: -1, glow: 0.25 + 0.5 * brave }]
                    : s < DROP
                      ? [
                          'sniff',
                          0,
                          way(s, [
                            [PFF, 0],
                            [4.8, 1],
                          ]),
                          { brow: 0.7 },
                        ]
                      : s < DROP + 0.45
                        ? [
                            'shock',
                            -0.6,
                            way(s, [
                              [DROP, 1],
                              [DROP + 0.4, -0.9],
                            ]),
                          ]
                        : s < 6.15
                          ? ['dazed', -0.8, -0.8, { brow: 1 }]
                          : ['shock', 0, 0, { brow: 1, k: 0.75 }];
    look(mood, x, y, o);
    if (bump) J.lid.rotation.x -= 0.06 * bump;
  }

  // ---- no hands, no cloak, but he is round. In come the boots; he rolls onto his own face. It is dark and safe in
  // there. After a while he rolls back an inch.
  function surrender(t, p, S) {
    const s = p * 4,
      calm = S.reduce ? 0.35 : 1;
    quiet();
    const DOWN = 1.66,
      tuck = way(s, [
        [0.05, 0],
        [0.4, 1],
        [3.05, 1],
        [3.6, 0],
      ]),
      roll = way(s, [
        [0.3, 0],
        [0.9, 1.06],
        [1.1, 1],
        [1.75, 1],
        [2.05, 0.55],
        [2.4, 0.5],
        [2.56, 1.02],
        [2.72, 1],
        [2.85, 1],
        [3.5, 0],
        [3.65, -0.03],
        [3.8, 0],
      ]),
      lie = way(s, [
        [0.2, 0],
        [0.42, 1],
        [3.3, 1],
        [3.65, 0],
      ]),
      back = way(s, [
        [0, 0],
        [0.4, -1.7],
        [2.85, -1.7],
        [3.55, 0],
      ]),
      hopUp = pulse(s, 0.03, 0.16, 0.2),
      rx = DOWN * roll,
      BOUTS = [
        [0.88, 1.24],
        [1.38, 1.76, 1.25],
        [2.58, 2.9, 1.3],
        [3.0, 3.2, 0.5],
      ],
      fear = (late) => calm * shiver(s - late, BOUTS),
      quake = 0.024 * fear(0),
      breath = lie * calm * 0.03 * (pulse(s, 1.2, 0.08, 0.14) + pulse(s, 1.74, 0.08, 0.16) + pulse(s, 2.88, 0.06, 0.1)),
      meek = ease((s - 3.5) / 0.4);
    stand({
      rx: rx - 0.05 * (1 - lie) + 0.06 * meek,
      rz: quake,
      ry: 0.6 * quake,
      y: 0.5 * hopUp - 0.18 * meek + breath,
      z: back + 1.95 * rx,
      bz: back + 1.95 * rx,
      key: 0.16 * fear(0.05) + 0.5 * breath,
      tuck,
      roll: lie,
      lid: 0,
      boots: [
        [0, 0.5 * hopUp],
        [0, 0.5 * hopUp],
      ],
    });
    light(0, 0);
    fuseLies();
    starLies();
    if (s < 0.3) look('shock', 0, 0, { brow: 1 });
    else if (s < 1.85) look('stun');
    else if (s < 2.45)
      look(
        'shock',
        way(s, [
          [2.05, 0],
          [2.15, 0.7],
          [2.28, -0.7],
          [2.4, 0],
        ]),
        1,
        { brow: 1, k: 0.7 },
      );
    else if (s < 2.95) look('stun');
    else
      look(
        'shock',
        0,
        way(s, [
          [3, 1],
          [3.6, 0.35],
        ]),
        { brow: 1, k: 0.9 },
      );
  }

  // ---- they bring him his fuse, and the smallest one his star. He makes himself round and small. Nothing goes off. It
  // lands, it leans. Then he tries it, very low: a light. Oh. That is what it is good for.
  const A = new T.Matrix4(),
    B = new T.Matrix4(),
    C = new T.Matrix4(),
    put = (j, m) => {
      m.decompose(a, q2, w);
      place(me, j, a.clone(), q2.clone());
    };
  function change(t, p, S) {
    const s = p * CHANGE,
      c = moment(s),
      late = moment(s - LATE),
      calm = S.reduce ? 0.35 : 1,
      small = c.flinch * (1 - 0.25 * c.peek),
      fear =
        calm *
        shiver(s, [
          [0.36, 0.72, 1.2],
          [0.8, 1.12],
        ]) *
        0.03,
      warm_ = c.shy * 0.55,
      glad = c.proud,
      breath = 0.5 - 0.5 * cos(TAU * (s - 3) * 1.4),
      lit = max(warm_ * (0.85 + 0.15 * sin(s * 41)), glad),
      hopUp = pulse(s, 3.04, 0.13, 0.15);
    quiet();
    stand({
      y: -0.18 * (1 - c.on) - 0.62 * small - 0.3 * c.jolt - 0.12 * late.jolt + 0.34 * hopUp + 0.05 * glad * breath,
      rx: 0.01 + 0.16 * small - 0.1 * c.peek - 0.1 * c.amazed - 0.03 * glad,
      rz: fear + 0.09 * c.jolt * sin(s * 30),
      ry: 0.5 * fear - 0.18 * soft_(0.1, 0.3, s) * (1 - soft_(1.75, 1.95, s)),
      lid: 0.3 * c.jolt + 0.12 * c.shy + 0.3 * glad,
      open: 0.55 * glad,
      key: 0.6 * c.jolt + 0.5 * glad,
      side: 0.35 * c.jolt * sin(s * 26),
      bend: 0.25 * c.jolt + 0.1 * c.amazed,
      boots: [
        [0, 0.3 * hopUp],
        [0, 0.3 * hopUp],
      ],
    });
    light(0.17 * lit, 0.12 * c.shy + 0.3 * glad, 0.14 * max(c.shy * 0.6, glad));
    shine(0.21 * lit);
    crooked(1);
    if (s >= ON) {
      J.fuse0.rotation.z += CROOKED[2] * (c.hang - 1);
    }
    const h = hauling(me.kids, s);
    STUMP.visible = s < ON;
    if (s < ON) {
      // On the floor as it fell, its foot ahead; up over his brim with one somersault.
      const { x, z } = h.fuse,
        turn = euler(0, 0.9 + 0.35 * soft_(0.1, 0.9, s), 0).multiply(euler(0, 0, 1.42 - 0.1 * c.tug)),
        y = 0.005 - low(turn);
      matrixOf(me, J.fuse0, B);
      A.compose(a.set(x - 0.75, y, z + 0.1), turn, ONE);
      put(J.fuse0, c.fly > 0 ? flight(A, B, c.fly, 2.1, 0, C) : A);
    }
    if (s < ON + LATE) {
      const { x, y, z } = h.star,
        turn = euler(-PI / 2 + 0.12 * sin(s * 13) * c.tug, 0, 0);
      matrixOf(me, J.star, B);
      A.compose(a.set(x, y - lowest(hull('star'), turn, v), z), turn, ONE);
      put(J.star, late.fly > 0 ? flight(A, B, late.fly, 2.6, -1, C) : A);
    }
    const [mood, x, y, o] =
      s < 0.32
        ? ['shock', -0.5, -0.3, { brow: 1, k: 0.8 }]
        : c.peek > 0.5 && s < 1.6
          ? ['wink', -0.4, -0.4, { brow: 0.8 }]
          : s < 1.6
            ? ['stun']
            : s < ON
              ? [
                  'shock',
                  -0.2,
                  way(s, [
                    [1.6, -0.4],
                    [1.9, 1],
                  ]),
                  { brow: 1 },
                ]
              : s < ON + 0.12
                ? ['stun']
                : s < 2.48
                  ? ['shock', 0.1, 1, { brow: 1, k: 0.8 }]
                  : s < 3.02
                    ? ['blink', 0, 0.6, { brow: 0.8, glow: 0.2 }]
                    : [
                        'haha',
                        way(s, [
                          [3.02, 0],
                          [3.2, 0.5],
                          [3.4, -0.5],
                          [3.6, 0],
                        ]),
                        -0.4,
                        { brow: 0.6, glow: 0.35, k: 0.85 },
                      ];
    look(mood, x, y, o);
  }
  const soft_ = (a, b, x) => ease((x - a) / (b - a));

  // ---- the same heat, very low, and nobody is in a hurry. He nearly nods off himself, once in every round.
  function helps(t, p) {
    quiet();
    const a0 = TAU * p,
      nod = way(p, [
        [0.3, 0],
        [0.62, 1],
        [0.67, -0.12],
        [0.76, 0],
      ]),
      breath = 0.5 - 0.5 * cos(a0 * 2),
      lid = 0.3 + 0.07 * breath - 0.16 * max(0, nod),
      glow = 0.17 + 0.05 * breath + 0.01 * sin(a0 * 9);
    stand({
      y: 0.05 * breath - 0.1 * nod,
      rx: -0.03 + 0.15 * nod,
      rz: 0.035 * sin(a0),
      lid,
      open: 0.55 + 0.1 * breath,
      key: 0.25 * sin(a0),
      bend: 0.05 * nod,
      side: 0.12 * sin(a0 - 0.8),
    });
    crooked(1);
    light(glow, lid, 0.13 + 0.05 * breath);
    shine(0.2 + 0.05 * breath);
    sleeping(me.kids, p);
    look(p > 0.62 && p < 0.72 ? 'stun' : p > 0.3 && p <= 0.62 ? 'sleepy' : 'smug', 0.6 * sin(a0), -0.5, {
      brow: 0.6,
      glow: 0.35 + 0.2 * breath,
      k: p > 0.62 && p < 0.72 ? 0.5 : 0.8,
    });
  }

  let last = 0,
    what = '';
  const emit = (n, o) => me.fx?.emit(n, { on: me.root, ...o });
  const EVENTS = {
      disarmed: [
        [
          0.01,
          () => {
            emit('sparks', { x: 0, y: 6.1, z: 0.2, n: 20, speed: 5 });
            emit('clink', { x: 0, y: 6, z: 0.6, r: 0.9, dir: [0, 0, 1] });
          },
        ],
        [0.75, () => emit('puff', { x: 3, y: 0.05, z: 2.2, n: 3, r: 0.16 })],
        ...[3.0, 3.4, 3.8].map((c, i) => [
          c,
          () => emit('puff', { x: i % 2 ? 1.15 : -1.15, y: 0.05, z: 0.6, n: 4, r: 0.2 }),
        ]),
        [
          PFF,
          () => {
            emit('puff', { x: 0, y: 5.4, z: 0.9, n: 9, r: 0.34, speed: 2.4, dir: [0, 1, 0.4], kind: 'steam' });
          },
        ],
        [
          DROP + 0.42,
          () => {
            emit('puff', { x: FUSE.x, y: 0.05, z: FUSE.z, n: 5, r: 0.2 });
            emit('clink', { x: FUSE.x, y: 0.5, z: FUSE.z + 0.6, r: 0.5, dir: [0, 0, 1] });
          },
        ],
      ],
      surrender: [
        [0.42, () => emit('puff', { x: 0, y: 0.05, z: -1.2, n: 6, r: 0.22 })],
        [3.62, () => emit('puff', { x: 0, y: 0.05, z: 0.6, n: 3, r: 0.16 })],
      ],
      change: [
        [0.36, () => emit('puff', { x: 0, y: 0.05, z: 1.2, n: 4, r: 0.18 })],
        [ON, () => emit('clink', { x: 0, y: 5.1, z: 0.7, r: 0.6, dir: [0, 0, 1] })],
        [ON + LATE, () => emit('sparks', { x: 0.7, y: 6.2, z: 0.4, n: 6, speed: 2 })],
      ],
    },
    LONG = { disarmed: T_OFF, surrender: 4, change: CHANGE, helps: 4 };
  const acts = {
    disarmed,
    surrender,
    change,
    helps,
    leave: quiet,
    tick(dt, on, S) {
      const now = (S.p ?? 0) * LONG[on];
      if (on !== what || now < last) last = -1;
      what = on;
      for (const [at, f] of EVENTS[on] ?? []) if (now >= at && last < at) f();
      last = now;
    },
  };
  return extend(me, original, acts, { loose: ['fuse0', 'star'] });
}
