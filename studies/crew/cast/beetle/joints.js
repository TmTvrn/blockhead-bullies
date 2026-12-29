// Puts the pose and the springs onto his joints: body, shell and horns, how high he stands, the pistons, the feet and the legs between.
import * as T from 'three';
import { abs, cos, max, min, sin } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { SPOTS, shiver } from './clips-end.js';
import { door } from './door.js';
import { lowest } from './hulls.js';
import { ofLeg, takenFrom, tossAll } from './loose.js';
import { ANKLE, AXLE, BODY, CASE, CYL, HIP, L1, L2, LEGS, LUG, PIN, SIDE, STANCE } from './model.js';
import { guests } from './guests.js';
import { AT, TOUCH, V, place } from './numbers.js';
import { FOOT, fresh } from './pose.js';
import { PLACE, TREE } from './props.js';
import { BURST } from './times.js';
const { sqrt } = Math;

// Only for the length of one call.
const v = V(),
  w = V(),
  u = V(),
  hip = V(),
  ank = V(),
  knee = V(),
  pole = V(),
  nx = V(),
  ny = V(),
  nz = V(),
  q = new T.Quaternion(),
  q2 = new T.Quaternion(),
  M = new T.Matrix4(),
  e = new T.Euler(0, 0, 0, 'YXZ'),
  ONE = V(1, 1, 1);

const AX = { L: CASE.axis(1), R: CASE.axis(-1) },
  UP = V(0, 1, 0);
const OF_BODY = ['head', 'hood', 'caseL', 'caseR'],
  RAISED = ['knot', 'body', 'yoke', 'hornL', 'hornR', ...OF_BODY];

// How his body is turned, and what sits on it.
function bodyAndShell(him) {
  const { P, J, home, springs: X } = him,
    { t } = P,
    sh = P.shake * P.calm;
  e.set(
    P.rx + X.rx.x * (1 - P.over) + 0.012 * sh * sin(t * 97),
    P.ry + 0.008 * sh * sin(t * 71),
    P.rz + X.rz.x * (1 - P.over) + 0.012 * sh * sin(t * 83),
  );
  J.body.quaternion.setFromEuler(e);
  J.head.position.copy(home.head);
  J.head.position.z += P.hx;
  J.head.rotation.set(P.hrx + X.nod.x, P.hry, P.hrz + X.tilt.x);
  J.hood.position.copy(home.hood);
  J.hood.rotation.set(max(-0.12, P.hood + X.hood.x), 0, 0);
  J.yoke.position.copy(home.yoke);
  for (const [n, s] of SIDE) {
    const wing = J['case' + n];
    wing.position.copy(home['case' + n]);
    wing.quaternion.setFromAxisAngle(AX[n], max(0, P['c' + n] + X['c' + n].x));
    door(him, n, s, P['d' + n]);
    fan(him, n, s);
    J['horn' + n].position.copy(home['horn' + n]);
  }
  J.body.position.set(BODY[0] + P.x, 0, BODY[2] + P.z);
  place(him, 'body');
}
// A fan on its post; when it rises, the post leans out of its mount.
function fan({ P, J, home, fanAt }, n, s) {
  const f = J['fan' + n],
    at = home['fan' + n],
    out = -s * 0.5 * P.rise;
  f.quaternion.setFromAxisAngle(w.set(0, 0, 1), out).multiply(q.setFromAxisAngle(UP, s * fanAt));
  f.position.set(at.x, 0.1, at.z).add(v.set(0, at.y - 0.1 + 0.55 * P.rise, 0).applyAxisAngle(w, out));
}
// The horns at this tilt k of the yoke.
function swing(him, k) {
  const { P, J, springs } = him;
  J.yoke.rotation.set(k, 0, 0);
  place(him, 'yoke', 'body');
  for (const [n, s] of SIDE) {
    const open = P['q' + n] + (P.fork ? 0 : springs['h' + n].x);
    J['horn' + n].rotation.set(0, 0, -s * max(TOUCH, min(1.1, open)));
    place(him, 'horn' + n, 'yoke');
  }
}
// How high he is: on his feet, but never with anything through the floor; on his back he lies on what is lowest.
function height(him) {
  const { P, J, placed, springs } = him,
    low = (n) => lowest(him, n, placed[n]);
  let y = low('body');
  if (P.gone < 3) {
    for (const n of OF_BODY) y = min(y, low(n));
    y = min(y, low('knot'));
    if (P.over > 0 || abs(P.rz) > 0.8) {
      y = min(y, low('yoke'));
      if (!P.gone) y = min(y, low('hornL'), low('hornR'));
    }
  }
  const at = J.body.position;
  at.y = max(mix(BODY[1] + P.y + (P.over ? 0 : springs.y.x), -y, P.over) + (P.up ?? 0), -y);
  for (const n of RAISED) placed[n].elements[13] += at.y;
}
const lowestHorn = (him) => {
  const { P, placed } = him,
    r = lowest(him, 'hornR', placed.hornR);
  return P.gone ? r : min(r, lowest(him, 'hornL', placed.hornL));
};
// The horns stop at the floor: the tilt between none and k at which they just touch.
function hornsStop(him, k) {
  if (!(lowestHorn(him) < 0.01)) return;
  let a = min(0.2, k),
    b = k;
  for (let i = 0; i < 12; i++) {
    const m = (a + b) / 2;
    swing(him, m);
    if (lowestHorn(him) < 0.01) b = m;
    else a = m;
  }
  swing(him, a);
}
// Pistons: the foot looks at the eye, the eye looks at the foot. With no horn they hang folded.
function pistons({ P, J, home }) {
  for (const [n, s] of SIDE) {
    const c = J['cyl' + n],
      r = J['rod' + n];
    v.set(CYL[0] * s, CYL[1] - AXLE[1], CYL[2] - AXLE[2]);
    const off = P.loose?.['horn' + n];
    w.set((LUG[0] - PIN[0]) * s, LUG[1] - PIN[1], LUG[2] - PIN[2])
      .applyQuaternion(off ? q.setFromAxisAngle(nz.set(0, 0, 1), -s * P['q' + n]) : J['horn' + n].quaternion)
      .add(home['horn' + n]);
    if (off) w.lerp(u.set(CYL[0] * s + 0.62 * s, CYL[1] - AXLE[1] + 1.22, 0), ease(off.s / 0.2));
    u.subVectors(w, v).normalize();
    q.setFromUnitVectors(UP, u);
    c.position.copy(v);
    c.quaternion.copy(q);
    r.position.copy(w);
    r.quaternion.copy(q);
  }
}

// Where foot i is: on the floor, or hanging on his body.
function setFoot(him, i, ft, name) {
  const { P, J } = him,
    B = J.body,
    s = LEGS[i][1],
    f = FOOT[i],
    a = P[f.a];
  v.set(STANCE[0] * s + P[f.x], P[f.y], STANCE[1][i < 2 ? 0 : 1] + P[f.z]);
  e.set(P[f.p], P[f.w], 0);
  q.setFromEuler(e);
  if (a < 1) {
    ft.quaternion.copy(q);
    ft.position.copy(v);
    if (P[f.p]) ft.position.y = v.y - lowest(him, name, M.compose(w.set(0, 0, 0), q, ONE));
  }
  if (a > 0) {
    v.sub(AT).applyQuaternion(B.quaternion).add(B.position);
    q2.copy(B.quaternion).multiply(q);
    if (a >= 1) {
      ft.position.copy(v);
      ft.quaternion.copy(q2);
    } else {
      ft.position.lerp(v, a);
      ft.quaternion.slerp(q2, a);
    }
  }
}
// A bone from a to b; nz, the axis of the knee, is already known.
function bone(j, a, b) {
  ny.subVectors(b, a).normalize();
  nx.crossVectors(ny, nz).normalize();
  w.crossVectors(nx, ny);
  j.quaternion.setFromRotationMatrix(M.makeBasis(nx, ny, w));
  j.position.copy(a);
}
// Knee and ankle by the law of cosines; the knee looks up and out.
function leg(him, i) {
  const { P, J } = him,
    [n, s] = LEGS[i],
    B = J.body,
    name = 'foot' + n,
    ft = J[name],
    a = P[FOOT[i].a];
  setFoot(him, i, ft, name);
  hip
    .set(HIP[0] * s, HIP[1], HIP[2][i < 2 ? 0 : 1])
    .sub(AT)
    .applyQuaternion(B.quaternion)
    .add(B.position);
  let clear = a > 0 && a < 1 ? 0.05 : 0;
  for (let n2 = 0; n2 < 2; n2++) {
    ank.set(0, ANKLE, 0).applyQuaternion(ft.quaternion).add(ft.position);
    u.subVectors(ank, hip);
    const far = u.length(),
      top = L1 + L2 - 0.015,
      lowr = 0.5;
    if (far > top) {
      ft.position.addScaledVector(u, (top - far) / far);
      clear = 0.05;
    } else if (far < lowr) ft.position.addScaledVector(u, (lowr - far) / max(far, 0.01));
  }
  ank.set(0, ANKLE, 0).applyQuaternion(ft.quaternion).add(ft.position);
  const y = lowest(him, name, M.compose(ft.position, ft.quaternion, ONE));
  if (y < clear) {
    ft.position.y += clear - y;
    ank.y += clear - y;
  } // a foot that is pulled along never drags
  u.subVectors(ank, hip);
  const d = min(L1 + L2 - 0.002, u.length()),
    along = (L1 * L1 - L2 * L2 + d * d) / (2 * d),
    up = sqrt(max(0, L1 * L1 - along * along));
  u.normalize();
  pole.set(0.75 * s, 1, 0).applyQuaternion(B.quaternion);
  pole.y += 0.9 * (1 - a);
  pole.addScaledVector(u, -pole.dot(u)).normalize();
  knee.copy(hip).addScaledVector(u, along).addScaledVector(pole, up);
  nz.crossVectors(pole, u).multiplyScalar(s).normalize();
  bone(J['thigh' + n], hip, knee);
  bone(J['shin' + n], knee, ank);
}

// Helps: the tree lies in the saddles on his horns, or across the way on root and crown; P.held says how much of the one and the other.
function carry(him) {
  const { J, placed, me, P } = him,
    { tree, flower, kids } = me.guests;
  v.fromArray(me.seat).applyMatrix4(placed.yoke);
  w.set(0, TREE.y, TREE.z);
  tree.position.lerpVectors(w, v, P.held);
  tree.position.y = max(tree.position.y, TREE.y);
  tree.rotation.set(P.roll, 0, P.rz * P.held);
  tree.visible = flower.visible = true;
  flower.rotation.set(P.bob, 0, 0);
  kids.show(...guests(P.ct));
  // While he steps back the tree and the way stay where they are.
  const left = PLACE.away - P.away;
  J.scene.position.set(-sin(P.aside) * left, 0, cos(P.aside) * left);
  J.scene.rotation.y = PLACE.aside - P.aside;
}

function helpers(him) {
  const { me, P } = him,
    on = P.fork > 0;
  if (on !== me.guests.mends.visible) for (const n in me.guests) me.guests[n].visible = on;
  if (on) carry(him);
}

function showFace({ P, me, asked }) {
  const { F } = P,
    { face } = me,
    flash = clamp01(asked.flash ?? 0),
    shine = me.paint?.shared?.uFlash;
  if (face) {
    face.express(F.mood);
    face.look?.(max(-1, min(1, F.look)), max(-1, min(1, F.up)));
    face.brow = F.brow;
    face.glow = F.glow;
    face.flash = flash;
    face.reduce = !!asked.reduce;
  }
  if (shine) shine.value = flash * (asked.reduce ? 0.02 : 0.1);
}

function putOn(him) {
  const { P, J, home, springs } = him,
    tilt = P.k + (P.fork ? 0 : springs.k.x);
  // In Helps he steps back and turns, see PLACE.
  J.all.position.z = P.away;
  J.all.rotation.y = P.aside;
  bodyAndShell(him);
  swing(him, tilt);
  for (const n of OF_BODY) place(him, n, 'body');
  J.knot.scale.set(1.3 - 0.3 * P.knot, P.knot, 1.3 - 0.3 * P.knot);
  J.knot.position.y = home.knot.y - 0.17 * clamp01(1 - P.knot);
  place(him, 'knot', 'hood');
  height(him);
  if (!(P.over > 0) && P.gone < 2) hornsStop(him, tilt);
  if (P.loose) tossAll(him);
  pistons(him);
  if (P.gone !== 3) for (let i = 0; i < 4; i++) leg(him, i);
  helpers(him);
  him.live.dizzy = P.dizzy ?? 0;
  showFace(him);
}
// He bursts: each part starts from where it is at that very moment, without what his springs add.
function takeApart(him) {
  const { P, springs } = him,
    were = Object.values(springs).map((s) => [s, s.x]);
  him.P = Object.assign(fresh(), { t: 0, calm: P.calm, gone: 0, clip: 'x' });
  shiver(him.P, BURST, 0, 1);
  him.P.fan = 0;
  him.P.F = P.F;
  for (const [s] of were) s.x = 0;
  putOn(him);
  him.started = { key: 'die' };
  for (const n in SPOTS) {
    if (ofLeg(n)) place(him, n);
    him.started[n] = takenFrom(him, n);
  }
  for (const [s, x] of were) s.x = x;
  him.P = P;
}
export function apply(him) {
  if (him.P.gone === 3 && him.started.key !== 'die') takeApart(him);
  putOn(him);
}
