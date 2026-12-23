// The King's body in one piece of furniture. Routines start from his normal
// stance and pull the hands and toes towards marks in body space, so a weight
// of zero always hands back to the stance without a pop.
import * as T from 'three';
import { mix } from '../../../core/math.js';
import { min, sin, cos } from '../../kit/curves.js';
import { WRIST } from './hands.js';
import { windSpring } from './spring.js';

// The lane each spring glove travels down, in rig units at scale 1.
export const LANE = { x: 1.05, y: 0.95 };

// `parts` is what the model is made of: chest, head, crown, cape, wings, limbs.
export function makeRig(parts) {
  const { body, chest, limbs } = parts;
  const center = new T.Vector3(),
    wrist = new T.Vector3(),
    goal = new T.Vector3();
  const frame = new T.Matrix4(),
    inverse = new T.Matrix4();
  const aim = new T.Quaternion(),
    hold = new T.Quaternion(),
    turn = new T.Euler(0, 0, 0, 'YXZ');
  const p0 = new T.Vector3(),
    p1 = new T.Vector3(),
    p2 = new T.Vector3(),
    p3 = new T.Vector3(),
    dir = new T.Vector3();
  const spring = { turns: 6, radius: 0.33, gauge: 0.2, ripple: 0, phase: 0 };

  function settle() {
    chest.updateMatrix();
    frame.copy(chest.matrix);
    inverse.copy(frame).invert();
  }
  // Where the middle of a fist is.
  const middle = ({ shoulder, fist }) => center.copy(fist.position).applyQuaternion(shoulder.quaternion).add(shoulder.position).applyMatrix4(frame);
  // Send a hand to a mark. The shoulder and the wrist solve themselves around
  // it, unless the hand has come off and has nothing left to pull on.
  function send(limb, x, y, z, yaw, pitch, roll, weight) {
    if (weight <= 0) return;
    const { d, shoulder, fist } = limb;
    hold.copy(chest.quaternion).multiply(shoulder.quaternion);
    middle(limb).lerp(goal.set(x, y, z), weight);
    aim.setFromEuler(turn.set(pitch, yaw, roll, 'YXZ'));
    hold.multiply(fist.quaternion).slerp(aim, weight);
    wrist
      .set(0, 0, -WRIST * fist.scale.z)
      .applyQuaternion(hold)
      .add(center)
      .applyMatrix4(inverse)
      .sub(shoulder.position);
    if (!limb.off) shoulder.rotation.set(0, Math.atan2(-d * wrist.z, d * wrist.x), Math.atan2(d * wrist.y, Math.hypot(wrist.x, wrist.z)));
    center.applyMatrix4(inverse).sub(shoulder.position);
    fist.position.copy(center).applyQuaternion(aim.copy(shoulder.quaternion).invert());
    fist.quaternion.copy(chest.quaternion).multiply(shoulder.quaternion).invert().multiply(hold);
  }
  // Keep a toe on its mark while the pyramid heaves about above it.
  function plant({ d, foot }, x, y, z, splay, pitch, weight = 1) {
    if (weight <= 0) return;
    aim.setFromEuler(turn.set(pitch, 0, d * splay, 'XYZ'));
    goal.set(0, 0.87, 0).applyQuaternion(aim);
    goal.x += x;
    goal.y += y;
    goal.z += z;
    goal.applyMatrix4(inverse);
    foot.position.lerp(goal, weight);
    aim.premultiply(hold.copy(chest.quaternion).invert());
    foot.quaternion.slerp(aim, weight);
  }
  const stand = (weight, wide = 0.72, z = 0, splay = 0.45) => {
    for (const limb of limbs) plant(limb, limb.d * wide, 0, z, splay, 0, weight);
  };

  // Rig units per metre: the sim speaks metres, the root may be scaled.
  const metres = (v) => (v || 0) / (body.parent?.scale.z || 1);

  // The stems, and the springs wherever an arm has come out of its sleeve.
  function arms(t) {
    settle();
    limbs.forEach((limb, i) => {
      const { d, shoulder, stem, fist, coil } = limb;
      if (limb.shape) fist.geometry = limb.shape;
      limb.spring.visible = coil > 0.02;
      wrist.set(0, 0, -WRIST).multiply(fist.scale).applyQuaternion(fist.quaternion).add(fist.position);
      const reach = limb.off ? 0.5 : wrist.length();
      const stub = mix(reach, min(reach, 0.2), coil);
      stem.scale.x = stub;
      if (!coil) return;
      dir.set(d, 0, 0).applyQuaternion(shoulder.quaternion);
      p0.copy(dir).multiplyScalar(stub).add(shoulder.position).applyMatrix4(frame);
      dir.transformDirection(frame);
      if (limb.off) {
        // A bare end. It lags, droops and never quite stops.
        const w = limb.whip,
          a = t * 21 + i * 1.7;
        p1.copy(p0).addScaledVector(dir, 0.25);
        p2.copy(p0).addScaledVector(dir, 0.48);
        p2.y += 0.12 * w * sin(a);
        p3.copy(p0).addScaledVector(dir, 0.66);
        p3.y += -0.07 + 0.24 * w * sin(a - 0.8);
        p3.z += 0.2 * w * cos(a - 0.8);
        spring.turns = 3.5;
      } else {
        p3.copy(wrist).applyQuaternion(shoulder.quaternion).add(shoulder.position).applyMatrix4(frame);
        const pull = 0.36 * p0.distanceTo(p3);
        p1.copy(p0).addScaledVector(dir, pull);
        dir.set(0, 0, 1).applyQuaternion(fist.quaternion).applyQuaternion(shoulder.quaternion).transformDirection(frame);
        p2.copy(p3).addScaledVector(dir, -pull);
        spring.turns = 6;
      }
      spring.radius = limb.radius;
      spring.ripple = limb.ripple;
      spring.phase = t * 30;
      windSpring(limb.spring.geometry, p0, p1, p2, p3, spring);
    });
  }

  return { ...parts, settle, middle, send, plant, stand, metres, arms };
}
