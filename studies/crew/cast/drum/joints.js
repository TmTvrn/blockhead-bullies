// The pose onto the joints: numbers and springs in, places and angles out. Called twice a picture, once with the new pose and once more when the springs have moved.
import * as T from 'three';
import { clamp01 } from '../../../../game/src/core/math.js';
import { onSkin, placeArms } from './arms.js';
import { FEET, FLOOR, HUB, LIDS, PIVOT, SHOULDER, SKIN, SPRINGS, TOY, TREAD, WHEELS } from './model.js';
import { PARK, TAU, side } from './numbers.js';
import { placeNuts } from './nuts.js';
import { shatter } from './shatter.js';
import { placeTreads } from './treads.js';
const { PI, cos, max, min, sign, sin } = Math,
  V = () => new T.Vector3();
// Only for the length of one call.
const e = new T.Euler(),
  q = new T.Quaternion(),
  M = new T.Matrix4(),
  hub = V(),
  v = V(),
  w = V();

export function apply(him) {
  const { P, J, skin } = him,
    whole = !(P.burst >= 0);
  placeAll(him, whole);
  placeBody(him, whole);
  placeTreads(him);
  placeHood(him);
  him.fromDrum
    .copy(J.all.matrix)
    .multiply(J.body.matrix)
    .multiply(M.makeTranslation(-PIVOT[0], -PIVOT[1], -PIVOT[2]));
  him.toDrum.copy(him.fromDrum).invert();
  placeSprings(him, whole);
  skin.press.length = 0;
  placeArms(him);
  if (!whole) shatter(him, P.burst);
  placeToy(him);
  placeNuts(him);
  him.live.dizzy = P.dizzy;
  showFace(him);
}

// All of him rocks on the round of his front or back wheels, or stands up on one tread.
function placeAll({ P, J: { all } }, whole) {
  const tip = whole ? P.tip : 0;
  all.quaternion.setFromEuler(e.set(tip, whole ? P.yaw : 0, 0, 'YXZ'));
  hub.set(0, HUB, tip >= 0 ? WHEELS[0] : WHEELS[2]);
  v.copy(hub);
  q.setFromEuler(e.set(tip, 0, 0));
  v.sub(w.copy(hub).applyQuaternion(q));
  q.setFromEuler(e.set(0, P.yaw, 0));
  v.applyQuaternion(q);
  all.position.set(P.x + v.x, P.hop + v.y, P.z + v.z);
  if (!whole) all.position.set(0, 0, 0);
  else if (P.heel) {
    v.set(-sign(P.heel) * (TREAD + 0.4), 0, 0);
    w.copy(v).applyQuaternion(q.setFromAxisAngle(hub.set(0, 0, 1), P.heel));
    all.position.add(v.sub(w).applyQuaternion(all.quaternion));
    all.quaternion.multiply(q);
  }
  all.updateMatrix();
}
// The drum on its four springs: never into the saddles.
function placeBody({ P, G, J: { body } }, whole) {
  const t = P.t,
    wob = P.shake * P.calm;
  if (whole) {
    body.rotation.set(
      P.rx + G.rx.x + 0.01 * wob * sin(t * 91),
      P.ry + 0.008 * wob * sin(t * 71),
      P.rz + G.rz.x + 0.012 * wob * sin(t * 83),
    );
    let y = P.y + G.y.x;
    for (const s of side)
      for (const z of [-1.75, 1.75]) {
        v.set(s * 1.45, 0, z).applyEuler(body.rotation);
        y = max(y, 1.72 - (FLOOR - 0.16) - v.y - 0.12);
      }
    body.position.set(0, FLOOR + min(0.62, y), 0);
  } else {
    body.position.set(...PIVOT);
    body.rotation.set(0, 0, 0);
  }
  body.updateMatrix();
}
// The hood with its shutters, the head hoop, both keys, and the halves of the shell when they gape.
function placeHood({ me, P, G, J, turned }) {
  const vis = max(-1.3, min(1.12, P.vis + G.vis.x));
  J.lidA.position.y = -LIDS[0] * P.lidA;
  J.lidB.position.y = J.lidA.position.y - LIDS[1] * P.lidB;
  J.lidC.position.y = J.lidB.position.y - LIDS[2] * P.lidC;
  J.visor.rotation.set(min(0, PARK + (vis > 0 ? 0.42 + 0.07 * vis : 0.085) * vis), 0, (P.visz ?? 0) + G.visz.x);
  J.visor.position.set(0, SHOULDER[1] - FLOOR, 0.2 * P.part);
  J.hoop.position.set(0, SKIN - FLOOR + G.rim.x, 0);
  J.hoop.rotation.set(0, 0, 0);
  J.key.rotation.z = PI / 2 + turned + G.key.x;
  J.tuner.rotation.y = P.tuner;
  J.front.position.set(0, 0, 0.3 * P.part);
  J.front.quaternion.identity();
  J.back.position.set(0, 0, -0.3 * P.part);
  J.back.quaternion.identity();
  J.low.position.set(0, 0, 0);
  J.low.quaternion.identity();
  me.glow.visible = P.part > 0.01 && !(P.burst >= 0);
  me.glow.material.color.setRGB(1.6, 0.62, 0.1).multiplyScalar(0.4 + P.part);
}

// The four springs, from saddle to cup: three turns of steel wire each, the ends lie flat, it stays round and leans with the cup.
// Per point of the wire: how far round (x, z) and how much of the way up. Always the same.
const TURNS = 27,
  WIRE = Array.from({ length: TURNS + 1 }, (_, i) => {
    const u = i / TURNS,
      k = clamp01((u * 3 - 0.6) / 1.8);
    return [cos(u * 3 * TAU) * 0.28, sin(u * 3 * TAU) * 0.28, k, k * k * (3 - 2 * k)];
  }),
  bottom = V(),
  cup = V();
const wire = (u, out, i) => {
  const [x, z, k, s] = WIRE[i];
  out.set(
    bottom.x + (cup.x - bottom.x) * s + x,
    bottom.y + 0.062 + k * (max(0.17, cup.y - bottom.y) - 0.124),
    bottom.z + (cup.z - bottom.z) * s + z,
  );
};
function placeSprings({ me, J }, whole) {
  me.springs.visible = whole;
  if (!whole) return;
  me.coils.forEach((coil, k) => {
    const s = side[k >> 1],
      tread = s > 0 ? J.treadL : J.treadR;
    tread.updateMatrix();
    bottom.set(0, 1.7, SPRINGS[k & 1]).applyMatrix4(tread.matrix);
    cup
      .set(s * TREAD, 1.96, SPRINGS[k & 1])
      .sub(v.set(...PIVOT))
      .applyMatrix4(J.body.matrix);
    coil.set(wire);
  });
  const { position, normal } = me.springs.geometry.attributes;
  position.needsUpdate = normal.needsUpdate = true;
}
// The little one, on his skin or over it.
function placeToy(him) {
  const { P, J } = him,
    toy = P.toy;
  J.toy.visible = !!toy;
  if (!toy) return;
  J.toy.position.copy(v.set(0, toy.y, toy.z - P.z).applyMatrix4(him.fromDrum));
  J.toy.rotation.set(toy.rx, 0, toy.rz);
  w.set(0, TOY - FEET, 0)
    .applyEuler(J.toy.rotation)
    .add(J.toy.position);
  onSkin(him, w, TOY);
}
function showFace({ me, P: { F }, asked }) {
  const { face } = me,
    flash = clamp01(asked.flash ?? 0),
    lit = me.paint?.shared?.uFlash;
  if (face) {
    face.express(F.mood, F.k ?? 1);
    face.look(max(-1, min(1, F.look)), max(-1, min(1, F.up)));
    face.brow = F.brow;
    face.glow = min(1, F.glow);
    face.flash = flash;
    face.reduce = !!asked.reduce;
  }
  if (lit) lit.value = flash * (asked.reduce ? 0.02 : 0.1);
}
