// The numbers of the pose and what the springs add, put onto his joints: the box, everything on it, and what lies about.
// The floor holds everything: a body that rests, a fist that lies under it, a finger that would dip in.
import * as T from 'three';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { clickKey } from '../../../bullies-v2/kit/hardware.js';
import { bones, placeFinger, placeTips, pullOf, under, wishes } from './fingers.js';
import { BALL, BODY, HUT } from './model.js';
import { placeGuests } from './guests.js';
import { ALL, FAR, LOW, ROOMY } from './numbers.js';
import { hasPin } from './pose.js';
import { fly } from './pieces.js';
const { abs, max, min, sin, tanh } = Math;
const lean = new T.Quaternion(),
  v = new T.Vector3(),
  w = new T.Vector3(),
  toRoom = new T.Matrix4(),
  toBox = new T.Matrix4(); // only for the length of one call

export function apply(him) {
  const { J, P, home } = him;
  for (const n in home) {
    J[n].position.copy(home[n]);
    J[n].quaternion.identity();
    J[n].scale.set(1, 1, 1);
  }
  J.all.rotation.y = P.turn;
  J.pin.position.y += 0.5 * P.grip;
  J.bent.rotation.x = P.hut ? 0.5 : 0;
  placeBody(him);
  toBox.copy(toRoom).invert();
  for (const i of ALL) placeFinger(him, i, lean, toRoom, toBox);
  placeRest(him);
  for (const piece of P.fl) fly(him, piece);
  warn(him);
  placeBall(him);
  placeHut(him);
  him.live.spin = P.spin > 9 && !P.dead ? P.spin : 0;
  him.live.dizzy = P.dizzy;
  showFace(him);
}

// The box: turned, laid down or set on its legs, pulled by tips that stand too far away. Leaves `lean` and `toRoom` as he is then.
function placeBody(him) {
  const { J, P, G, corners } = him,
    { body } = J,
    { t } = P,
    wob = P.shake * P.calm;
  body.rotation.set(
    P.rx + G.rx.x + 0.014 * wob * sin(t * 97),
    P.ry + 0.012 * wob * sin(t * 71),
    P.rz + G.rz.x + 0.018 * wob * sin(t * 83),
  );
  lean.setFromEuler(body.rotation);
  body.position.set(0, 0, 0);
  body.updateMatrix();
  toRoom.copy(body.matrix);
  wishes(him);
  // What he rests on: the tray and the pin, or also the closed hand.
  const m = toRoom.elements,
    pin = J.pin.position;
  let low = 1e9;
  for (const p of corners.body) low = min(low, m[1] * p.x + m[5] * p.y + m[9] * p.z);
  if (hasPin(P))
    for (const p of corners.pin) low = min(low, m[1] * (p.x + pin.x) + m[5] * (p.y + pin.y) + m[9] * (p.z + pin.z));
  let hand = low;
  if (P.hand && P.rest > 0)
    for (const i of ALL) {
      bones(J, i);
      hand = min(hand, mix(low, under(him, i, toRoom), ease(P['u' + i] * 3) * P.hand));
    }
  const ground = -hand + 0.03,
    y = BODY[1] + P.y + P.level + G.y.x * (1 - P.rest);
  body.position.set(P.x, max(mix(y, ground + max(0, P.y), P.rest), -low + 0.005), BODY[2] + P.z);
  placeTips(him);
  for (let n = 0; n < 4; n++) for (const i of ALL) pullOf(P, i, lean, body.position);
  // A squeezed box keeps its belly where it was: the lid comes down (or up), not the floor.
  const sq = 1.15 * tanh(P.sq / 1.15);
  if (abs(sq) > 0.01) {
    body.scale.set(1 + 0.025 * sq, 1 - 0.05 * sq, 1 + 0.025 * sq);
    body.position.y += 0.05 * sq * low * P.rest;
  }
  body.updateMatrix();
  toRoom.copy(body.matrix);
}

// Mast, wheel, key, and the light in his cracks.
function placeRest({ me, J, P, G, wheel }) {
  const { t } = P,
    wob = P.shake * P.calm;
  J.mast.rotation.set(0, 0, max(-0.62, min(0.62, P.nod + G.nod.x + 0.02 * wob * sin(t * 77))));
  J.rotor.rotation.y = P.rot + wheel;
  J.key.rotation.z = clickKey(t, { every: 1.4 }) + P.key;
  me.cracks.visible = P.crack > 0.02;
  if (P.crack > 0.02) {
    const k = P.crack * (0.8 + 0.3 * sin(t * 51));
    me.cracks.material.color.setRGB(2.1 * k, 1.2 * k, 0.05 * k);
  }
}
// The ring on the floor where he is going to drop.
function warn({ me: { mark }, P }) {
  mark.visible = P.ring > 0.01;
  mark.position.set(P.x * 0.3, 0.02, FAR);
  mark.userData.u.uK.value = P.ringK;
  mark.userData.u.uA.value = P.ring;
}
// Held, it goes with the box.
function placeBall({ J: { ball }, P }) {
  ball.visible = !!P.ball;
  ball.position.set(P.bx, BALL + P.by, P.bz);
  if (P.bhold > 0) {
    v.copy(ball.position)
      .sub(w.set(...BODY))
      .applyMatrix4(toRoom);
    ball.position.lerp(v, P.bhold);
  }
  ball.rotation.set(P.br, 0, 0.5);
}
function placeHut(him) {
  const { me, J, P, G } = him;
  const wide = P.hut ? ROOMY : 1,
    low = P.hut ? LOW : 1;
  J.hut.visible = J.roof.visible = me.hut.visible = me.roof.visible = !!P.hut;
  J.baby.visible = false; // lives here no more, see guests.js; still on the sheet with the paint
  J.roof.position.set(
    P.rox,
    HUT[1] * low + 0.03 + P.ry1 - HUT[1] * 0.07 * P.hsq + max(-0.02, P.held * G.y.x),
    0.7 * P.rox,
  );
  J.hut.scale.set(wide * (1 + 0.05 * P.hsq), low * (1 - 0.07 * P.hsq), wide * (1 + 0.05 * P.hsq));
  J.roof.rotation.set(P.rx1, P.rt, P.rz1);
  J.roof.scale.set(wide, 1, wide);
  placeGuests(him);
}
function showFace({ me, P: { F }, asked }) {
  const { face } = me,
    flash = clamp01(asked.flash ?? 0),
    glare = me.paint?.shared?.uFlash;
  face.express(F.mood);
  face.look?.(max(-1, min(1, F.look)), max(-1, min(1, F.up)));
  face.brow = F.brow;
  face.glow = F.glow;
  face.flash = flash;
  face.reduce = !!asked.reduce;
  if (glare) glare.value = flash * (asked.reduce ? 0.02 : 0.1);
}
