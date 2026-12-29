// The pose onto the joints: numbers and springs in, places and angles out. Called twice a picture, once with the new pose and once more when the springs have moved.
import * as T from 'three';
import { clamp01, ease } from '../../../../game/src/core/math.js';
import { matrixIn } from '../../kit/joints.js';
import { bone, placeArm } from './arm.js';
import { fly } from './flying.js';
import { placeKids } from './kids.js';
import { ANKLE, BALL, BODY, HIP, N, TREAD, side } from './model.js';
import { TAU } from './numbers.js';
import { broad, lifted } from './steps.js';
import { placeTube } from './tube.js';
const { abs, cos, hypot, max, min, sin, sqrt } = Math,
  V = () => new T.Vector3();
// Only for the length of one call.
const e = new T.Euler(),
  M = new T.Matrix4(),
  q = new T.Quaternion(),
  hip = V(),
  ankle = V(),
  v = V(),
  UP = new T.Vector3(0, 1, 0),
  ONE = new T.Vector3(1, 1, 1);

export function apply(him) {
  const { P, J, me, homes } = him,
    wob = P.shake * P.calm;
  for (const n in homes) {
    J[n].position.copy(homes[n]);
    if (n !== 'tube') J[n].quaternion.identity();
  }
  J.all.position.y = P.hop;
  J.all.rotation.y = P.turn;
  placeBody(him, wob);
  J.crank.rotation.x = P.turns * TAU;
  placeTube(him, wob);
  placeLeg(him, 0);
  placeLeg(him, 1);
  placeArm(him);
  me.cracks.visible = P.crack > 0.02;
  if (me.cracks.visible)
    me.cracks.material.color.setRGB(2.1 * P.crack, 0.7 * P.crack * (0.8 + 0.3 * sin(P.t * 51)), 0.05);
  for (const f of P.fl) fly(him, f);
  if (P.off || P.fl.length) matrixIn(J.all, J.tube, him.tubeM);
  placeBalls(him);
  placeKids(him);
  showFace(him);
}
function placeBody({ P, G, J: { body, crown }, bodyM }, wob) {
  const { t } = P;
  body.rotation.set(
    P.rx + G.rx.x + 0.014 * wob * sin(t * 97),
    P.ry + 0.012 * wob * sin(t * 71),
    P.rz + G.rz.x + 0.016 * wob * sin(t * 83),
  );
  body.position.set(P.x, BODY[1] + max(-0.62, P.y + G.y.x), P.z);
  body.updateMatrix();
  crown.position.y = max(0, G.crown.x) + 0.02 * wob * abs(sin(t * 61));
  bodyM.copy(body.matrix).multiply(M.makeTranslation(0, crown.position.y, 0));
}
// Treads stand on their lowest wheel; legs reach from ball to ball.
const LEG = 1.27, // as far as one reaches
  BROAD = 0.3, // so much further out he stands when he stands broad
  LIFT = 0.2; // so high a tread steps
function placeLeg({ P, J, me, rolled, steps }, i) {
  const n = 'RL'[i],
    tread = J['tread' + n],
    { matrix } = J.body,
    step = steps[i],
    high = lifted(step),
    pitch = P['p' + i] - 0.1 * high,
    y = P['y' + i] + LIFT * high,
    z = P['z' + i];
  tread.rotation.set(pitch, P['w' + i], 0, 'YXZ');
  const low = min(0.6 * cos(pitch) - 1.12 * sin(pitch) - 0.6, 0.6 * cos(pitch) + 1.12 * sin(pitch) - 0.6);
  // Where his chin comes low the treads give way to the side; `stance` 1: they stand like that all the time. How they get there: steps.js.
  v.set(side[i] * 1.42, 2.36 - BODY[1], 1.5).applyMatrix4(matrix);
  step.wants = max(P.stance, ease((2.12 - v.y + P['y' + i] * 0.5) / 0.32) * ease((2.3 - abs(v.z - z)) / 0.5));
  tread.position.set(side[i] * (TREAD + BROAD * broad(step)) + P['x' + i], y - low, z);
  for (const k of [0, 1]) J['wheel' + n + k].rotation.x = rolled[i] / 0.52;
  me.belts[n].roll(rolled[i]);
  ankle
    .set(side[i] * (ANKLE[0] - TREAD), ANKLE[1], 0)
    .applyQuaternion(tread.quaternion)
    .add(tread.position);
  hip.set(side[i] * HIP[0], HIP[1] - BODY[1], 0).applyMatrix4(matrix);
  // A leg at its end takes its tread along.
  const across = hypot(ankle.x - hip.x, ankle.z - hip.z),
    up = hip.y - ankle.y - sqrt(max(0, LEG * LEG - across * across));
  if (up > 0) {
    ankle.y += up;
    tread.position.y += up;
  }
  const shank = J['shank' + n],
    slide = J['slide' + n];
  v.subVectors(hip, ankle).normalize();
  bone(shank, ankle, hip, v.set(v.y, -v.x, 0));
  slide.position.copy(hip);
  slide.quaternion.copy(shank.quaternion);
}
const TILT = new T.Quaternion().setFromEuler(e.set(1.1, 0, 0.3, 'XYZ'));
function placeBalls({ P, me, balls, seam }) {
  const late = 1 - ease((P.t - seam.at) / max(0.01, seam.long));
  for (let i = 0; i < N; i++) {
    const at = balls.at[i];
    P.balls(i, at);
    if (late > 0 && seam.at > -5) at.addScaledVector(balls.off[i], late);
    at.y = max(at.y, BALL - P.hop);
    const turn = P.spin && !i ? q.setFromAxisAngle(UP, P.spin).multiply(TILT) : balls.turn[i];
    me.balls.setMatrixAt(i, M.compose(at, turn, ONE));
  }
  me.balls.instanceMatrix.needsUpdate = true;
}
function showFace({ me, P, live, asked }) {
  const { face } = me,
    { F } = P,
    flash = clamp01(asked.flash ?? 0),
    lit = me.paint?.shared?.uFlash;
  live.dizzy = P.dizzy;
  face.express(F.mood);
  face.look?.(max(-1, min(1, F.look)), max(-1, min(1, F.up)));
  face.brow = F.brow;
  face.glow = F.glow;
  face.flash = flash;
  face.reduce = !!asked.reduce;
  if (lit) lit.value = flash * (asked.reduce ? 0.02 : 0.1);
}
