// The pose onto the joints: numbers and springs in, places and angles out. Called twice a picture, once with the new pose and once more when the springs have moved.
// Nothing is faked with the logs: they hang on their elbow, turn on their length (RL, RR), and the ring is lifted by as much as the lowest stud would be under the floor.
import * as T from 'three';
import { clamp01, ease } from '../../../../game/src/core/math.js';
import { Q, V, boots, burst, lowest } from './clockwork.js';
import { ELBOW, FACE, HIGH, LONG, OUTER, ROWS, SHOE, STAND, STUD, TOP } from './model.js';
const { max, min, sin, sqrt } = Math;

// where each piece goes: speed x, y, z (it ends .82 of x and z away) and whole turns in the air
export const PIECES = {
  body: [4.6, 6, -4.6, 1],
  back: [-5.2, 7, -5.2, 1],
  plate: [-1.9, 9, 5.2, 1],
  lid: [6.6, 9, 1.4, 1],
  key: [0.2, 9, 0.2, 2],
  ring: [0, 9, 0.4, 1],
  race: [-0.4, 9, -7.4, 1],
  armL: [4.4, 7, 4.4, 1],
  armR: [-4.6, 6, 1.6, 1],
  latchL: [3.2, 10, 1.7, 2],
  latchR: [1.6, 10, -1.2, 2],
  bootL: [2.8, 5, 6.4, 1],
  bootR: [-5.4, 7, 6.2, 1],
  legL: [0.6, 9, 4.4, 1],
  legR: [-7.2, 8, 4.4, 1],
  thighL: [7.6, 9, 3.8, 1],
  thighR: [-3.6, 9, 3.4, 1],
};
// Only for the length of one call. lean = how his post leans, turn = how the ring stands.
const lean = Q(),
  turn = Q(),
  q = Q(),
  v = V(),
  w = V(),
  e = new T.Euler(),
  X = V(1, 0, 0),
  UP = V(0, 1, 0),
  Z = V(0, 0, 1);
// How low his post reaches in this turn.
export const under = (hull, q) => min(lowest(hull('body'), q), lowest(hull('back'), q));
const place = (joint, { at, q }) => {
  joint.position.copy(at);
  joint.quaternion.copy(q);
};

export function apply(him) {
  const { P, G, F, J, me } = him,
    boom = P.boom >= 0;
  if (boom) for (const n in G) G[n].x = G[n].v = 0;
  if (boom !== him.apart) {
    him.apart = boom;
    boom ? me.unweld() : me.reweld();
  }
  placeBody(him, boom);
  let low = placeRing(him);
  low = placeArm(him, 'L', 1, low);
  low = placeArm(him, 'R', -1, low);
  if (low < 0.004) lift(him, 0.004 - low);
  // The track rides on the rails and turns with him, a hand below the ring's upper edge.
  const { body, race, ring } = J;
  race.quaternion.copy(body.quaternion);
  w.copy(UP).applyQuaternion(lean);
  race.position
    .copy(body.position)
    .addScaledVector(w, max(0.18, min(3.02, v.copy(ring.position).sub(body.position).dot(w) + SHOE)));
  boots(J, P, lean);
  J.nut.visible = !!F.nut;
  if (F.nut) place(J.nut, F.nut);
  J.pal.visible = !!F.pal;
  if (F.pal) place(J.pal, F.pal);
  for (const m of me.bed.meshes) m.visible = !!F.bed;
  if (F.bed) me.bed.set(F.bed.open, F.bed.tall, F.bed.fall);
  if (boom) burst(J, PIECES, P.boom, him.hull);
  him.live.dizzy = P.dizzy;
  showFace(him);
}

function placeBody({ P, G, J, me, hull, keyAt, keyTurn }, boom) {
  const { t } = P,
    { body, plate, back, lid, key } = J,
    wob = P.shake * P.calm,
    open = P.lid > 0.01 ? 1 : 0;
  lean.setFromEuler(
    e.set(P.rx + G.rx.x + 0.012 * wob * sin(t * 97), 0, P.rz + G.rz.x + 0.012 * wob * sin(t * 83), 'XZY'),
  );
  body.quaternion.copy(lean).multiply(q.setFromAxisAngle(UP, P.ry + 0.012 * wob * sin(t * 71)));
  body.position.set(P.x, max(STAND + P.y + G.y.x, 0.008 - under(hull, body.quaternion)), P.z);
  plate.position.set(FACE[0], FACE[1], FACE[2] + max(0, G.plate.x) + P.plate);
  plate.rotation.set(-0.5 * G.plate.x + P.plate, 0, 0.5 * P.plate);
  back.position.set(0, 0, -P.split);
  back.quaternion.identity();
  me.glow.visible = P.split > 0.01 && !boom;
  me.glow.scale.set(1, 1, 1 + P.split * 1.2);
  lid.position.set(0, TOP + max(0, P.lid + G.lid.x), 0);
  lid.rotation.set(P.lt * 0.7 * open, 0, (P.lt + G.lt.x * 0.5) * open);
  key.position.copy(keyAt);
  key.quaternion.copy(keyTurn).multiply(q.setFromAxisAngle(Z, P.key + G.key.x));
  body.updateMatrix();
}
// The ring hangs loose on its rails: it leans less than he does. The answer is how low it reaches.
function placeRing({ P, G, J: { ring, body } }) {
  turn
    .setFromEuler(e.set((P.rx + G.rx.x) * P.lv + P.tx + G.tx.x, 0, (P.rz + G.rz.x) * P.lv + P.tz + G.tz.x, 'XZY'))
    .multiply(q.setFromAxisAngle(UP, P.Y));
  ring.quaternion.copy(turn);
  const high = P.s + G.s.x + P.y * 0.6 * (1 - P.sit),
    steep = v.copy(UP).applyQuaternion(lean).y;
  ring.position
    .set(P.ox, steep > 0.7 ? (high - body.position.y) / steep : P.s + G.s.x - STAND, P.oz)
    .applyQuaternion(lean)
    .add(body.position);
  ring.position.y = high;
  const n = v.copy(UP).applyQuaternion(turn).y;
  return high - HIGH * n - OUTER * sqrt(max(0, 1 - n * n));
}
// The elbow of a side: where the log hangs and the pin sits, `up` above the ring.
const elbow = (out, { ring }, s, up = 0) =>
  out
    .set(s * ELBOW, up, 0)
    .applyQuaternion(turn)
    .add(ring.position);
// What of a log can touch the floor first: [how far out, how thick].
const THICK = [
  [ROWS[0], STUD],
  [ROWS[2], STUD],
  [LONG, 0.5],
];
// One log with its pin. The answer is how low it reaches; one that has come off does not count.
function placeArm({ P, G, F, J }, side, s, low) {
  const arm = J['arm' + side],
    latch = J['latch' + side],
    roll = J['roll' + side],
    loose = F[side],
    pin = F['pin' + side];
  arm.visible = latch.visible = !loose?.gone;
  if (loose?.gone) return low;
  if (P['off' + side] && loose) {
    place(arm, loose);
    roll.rotation.set(loose.spin, 0, 0);
    const k = 1 - ease(loose.d / 0.15);
    if (k > 0) {
      arm.position.lerp(elbow(v, J, s), k);
      arm.quaternion.slerp(turn, k);
    }
  } else {
    elbow(arm.position, J, s);
    arm.quaternion
      .copy(turn)
      .multiply(q.setFromAxisAngle(UP, s * P['A' + side] + G['e' + side].x))
      .multiply(q.setFromAxisAngle(Z, -s * P['d' + side]));
    roll.rotation.set(P['R' + side], 0, 0);
    w.set(s, 0, 0).applyQuaternion(arm.quaternion);
    const k = sqrt(max(0, 1 - w.y * w.y));
    if (!arm.userData.off) for (const [x, r] of THICK) low = min(low, arm.position.y + w.y * x - r * k);
  }
  if (pin?.at) {
    place(latch, pin);
    const k = 1 - ease(pin.d / 0.12);
    if (k > 0) {
      latch.position.lerp(elbow(v, J, s), k);
      latch.quaternion.slerp(turn, k);
    }
  } else {
    const out = P['u' + side];
    latch.quaternion.copy(turn).multiply(q.setFromAxisAngle(X, 0.3 * out));
    elbow(latch.position, J, s, out);
  }
  return low;
}
function lift({ P, F, J }, up) {
  J.ring.position.y += up;
  for (const side of ['L', 'R']) {
    if (!P['off' + side]) J['arm' + side].position.y += up;
    if (!F['pin' + side]?.at) J['latch' + side].position.y += up;
  }
}
function showFace({ F, asked, me }) {
  const { face } = me,
    flash = clamp01(asked.flash ?? 0),
    light = me.paint?.shared?.uFlash;
  face.express(F.mood, F.k);
  face.look(max(-1, min(1, F.look)), max(-1, min(1, F.up)));
  face.brow = F.brow;
  face.glow = max(0, F.glow);
  face.flinch = F.flinch;
  face.flash = flash;
  face.reduce = !!asked.reduce;
  if (light) light.value = flash * (asked.reduce ? 0.02 : 0.1);
}
