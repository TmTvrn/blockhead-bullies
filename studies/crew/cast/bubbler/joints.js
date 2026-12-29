// Puts the pose onto his joints. Everything is solved from positions: the boots stand where the pose wants them, the tub as high as both legs allow,
// legs by two bones, the head up through its sliding plates. All places are worked out in `him.at` first: what a clip has torn off flies from there.
import * as T from 'three';
import { sides } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, mix } from '../../../../game/src/core/math.js';
import { clock } from '../../kit/stuff.js';
import { bend, bone } from '../../kit/joints.js';
import { lowPoint, soleCorners } from '../../kit/hull.js';
import { reachOut } from './arms.js';
import { layBath } from './bath.js';
import { layBubble } from './bubble.js';
import { fallsApart, ringRolls, runaway } from './burst.js';
import { putCheeks } from './cheeks.js';
import { bathe } from './clips-helps.js';
import { ANKLE, BODY, CROWN, HIP, HOOD, MOUTH, NOZZLE, SHIN, SOLE, THIGH } from './model.js';
import { inOf, loose } from './places.js';
import { HALF, ringless } from './pose.js';
import { laySlime, throat } from './slime.js';
const { max, min, sin, sqrt } = Math;

// Only for the length of one call.
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  e = new T.Euler(0, 0, 0, 'YXZ'),
  q = new T.Quaternion(),
  v = V(),
  hip = V(),
  knee = V(),
  ankle = V(),
  upper = V(),
  lower = V(),
  hinge = V(),
  across = V(),
  pole = V(),
  pivot = V(),
  turned = new T.Matrix4();
const ONE = V(1, 1, 1);

const UNDER = soleCorners(SOLE),
  fourOf = (x, y, z) => [V(x, y, z), V(-x, y, z), V(x, y, -z), V(-x, y, -z)],
  KEEL = [
    ...fourOf(0.78, -0.48, 0.8),
    ...fourOf(1.12, -0.48, 0.46),
    V(0.8, -0.77, 0),
    V(-0.8, -0.77, 0),
    ...fourOf(1.17, -0.54, 0.5),
    ...fourOf(1.2, 0.1, 1.15),
  ],
  REACH = THIGH + SHIN - 0.015;

const hipOf = (i, tub) => hip.set(sides[i] * HIP[0], HIP[1], 0).applyMatrix4(tub),
  ankleOf = (boot) => ankle.set(0, ANKLE, 0).applyMatrix4(boot);
// Feet first, then as high as both legs allow, and never through the floor.
function stand(him) {
  const { P, at, turn, middle } = him,
    k = P.shake * P.calm;
  turn.setFromEuler(
    e.set(
      P.rx + loose(him, 'rx') + 0.013 * k * sin(P.t * 97),
      P.ry + 0.012 * k * sin(P.t * 71),
      P.rz + loose(him, 'rz') + 0.016 * k * sin(P.t * 83),
    ),
  );
  let y = BODY + P.y + (P.sit ? 0 : loose(him, 'y'));
  for (let i = 0; i < 2; i++) {
    const { foot, fx, fy, fz, fp, fw, fr } = HALF[i];
    q.setFromEuler(e.set(P[fp], P[fw], P[fr]));
    at[foot].compose(v.set(P[fx], P[fy] - lowPoint(UNDER, q, 9), P[fz]), q, ONE);
    ankleOf(at[foot]);
    hip.set(sides[i] * HIP[0], HIP[1], 0).applyQuaternion(turn);
    const dx = P.x + hip.x - ankle.x,
      dz = P.z + hip.z - ankle.z,
      far = min(dx * dx + dz * dz, REACH * REACH - 0.04);
    y = min(y, ankle.y + sqrt(REACH * REACH - far) - hip.y);
  }
  middle.set(P.x, max(y, -lowPoint(KEEL, turn, 0) + 0.005), P.z);
  at.body.compose(middle, turn, ONE);
}
function putLeg({ P, at, turn }, i) {
  const { foot, thigh, shin } = HALF[i];
  hipOf(i, at.body);
  ankleOf(at[foot]);
  // If he hangs in the air or is pulled away, the foot comes along.
  const d = hip.distanceTo(ankle);
  if (d > REACH) {
    v.setFromMatrixPosition(at[foot]).add(lower.subVectors(hip, ankle).multiplyScalar((d - REACH) / d));
    v.y = max(0, v.y);
    ankleOf(at[foot].setPosition(v));
  }
  pole.set(sides[i] * mix(0.35, 0.25, P.sit), mix(0.05, 1, P.sit), mix(1, 0.1, P.sit)).applyQuaternion(turn);
  bend(knee, hip, ankle, THIGH, SHIN, pole);
  across.set(1, 0, 0).applyQuaternion(turn);
  hinge.crossVectors(lower.subVectors(ankle, knee), upper.subVectors(knee, hip));
  if (hinge.lengthSq() < 1e-5) hinge.copy(across);
  if (hinge.dot(across) < 0) hinge.negate();
  bone(at[thigh], hip, knee, hinge);
  bone(at[shin], knee, ankle, hinge);
}
// Up through the sliding plates.
function putHead(him) {
  const { P, at } = him,
    k = P.shake * P.calm,
    s1 = max(-0.02, P.s1 + loose(him, 's1')),
    s2 = max(-0.02, P.s2 + loose(him, 's2')),
    tip = loose(him, 'tip');
  inOf(at.hood, at.body, 0, HOOD + s1, 0, 0.012 * k * sin(P.t * 61), 0, 0.012 * k * sin(P.t * 77));
  inOf(at.crown, at.hood, 0, CROWN + s2, 0);
  inOf(at.nozzle, at.crown, 0, NOZZLE + P.rise, 0, P.nod + P.tip + 0.6 * tip, P.spin, P.tip * 0.6 + 0.5 * tip);
}
// Head over heels in the bubble: everything turns round the middle of it.
function turnOver({ P, at, names }) {
  if (!P.flip) return;
  pivot.set(0, 1.2, 0.1).applyMatrix4(at.body);
  turned.makeRotationZ(P.flip);
  v.copy(pivot).applyMatrix4(turned);
  turned.setPosition(pivot.sub(v));
  for (const n of names) at[n].premultiply(turned);
}
// Where he blows from. If a blow took the ring that is the bare thread.
function findMouth(him) {
  const { P, at, mouth, upwards } = him;
  upwards.set(0, 1, 0).transformDirection(at.nozzle);
  if (ringless(him) && !(P.ringOff > 0)) mouth.set(0, 0.98, 0).applyMatrix4(at.crown);
  else mouth.set(0, MOUTH, 0).applyMatrix4(at.nozzle);
}

// Light behind the gaps.
function glow({ P, me }) {
  const k = P.light * (0.8 + 0.2 * sin(P.t * 53));
  for (const m of me.lights) {
    m.visible = k > 0.02;
    m.material.color.setRGB(0.35 * k, 2.2 * k, 0.06 * k);
  }
}
// The face, and the flash of a blow. 'soft': tired eyes over a small round mouth.
function wear(him) {
  const { me, asked } = him,
    { F } = him.P,
    { face } = me,
    flash = clamp01(asked.flash ?? 0),
    shine = me.paint?.shared?.uFlash,
    soft = F.mood === 'soft';
  if (soft) {
    if (!him.soft) face.express('shock');
    face.express('blink', F.k);
  } else face.express(F.mood, F.k);
  him.soft = soft;
  face.look(max(-1, min(1, F.look)), max(-1, min(1, F.up)));
  face.brow = F.brow;
  face.glow = F.glow;
  face.flash = flash;
  face.reduce = !!asked.reduce;
  if (shine) shine.value = flash * (asked.reduce ? 0.02 : 0.1);
}

export function apply(him) {
  const { P, J, at, live } = him;
  clock.value = P.t;
  stand(him);
  putLeg(him, 0);
  putLeg(him, 1);
  putHead(him);
  putCheeks(him);
  reachOut(him, 0);
  reachOut(him, 1);
  turnOver(him);
  findMouth(him);
  // What has come off, and at last everything.
  if (P.ringOff > 0) ringRolls(him);
  if (P.cheekOff > 0) runaway(him);
  if (P.burst >= 0) fallsApart(him);
  for (const n of him.standing) at[n].decompose(J[n].position, J[n].quaternion, J[n].scale);
  if (P.puffed && P.burst < 0) {
    J.body.scale.setScalar(1 + P.puffed);
    J.hood.scale.setScalar(1 + P.puffed);
  }
  throat(him);
  glow(him);
  bathe(him);
  layBath(him);
  layBubble(him);
  laySlime(him);
  live.dizzy = P.dizzy;
  live.steam = P.steam;
  live.leak = P.leak;
  wear(him);
}
