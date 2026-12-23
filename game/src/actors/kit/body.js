// Moves of the whole body, for a rig that stands on the floor of its own group.
import * as T from 'three';
import { clamp01 } from '../../core/math.js';
import { PI, abs, beat, cos, sin } from './curves.js';

const e = new T.Euler(),
  q = new T.Quaternion(),
  v = new T.Vector3(),
  m = new T.Matrix4();
const up = new T.Vector3(),
  out = new T.Vector3(),
  side = new T.Vector3();

// Undoes the squash of a hit, for whoever cannot be squashed or shows it in
// his own way.
export function stand(body) {
  body.position.set(0, 0, 0);
  body.rotation.set(0, 0, 0);
  body.scale.set(1, 1, 1);
}

// Puts a feeling on. `foot` is how far the soles reach from the middle,
// so a lean never pushes a heel through the floor.
export function wear(body, f, foot = 0.4) {
  body.position.x = body.position.z = 0;
  body.rotation.x += f.lean;
  body.rotation.z += f.roll;
  body.position.y += f.hop + foot * (abs(sin(f.lean)) + abs(sin(f.roll)));
  const s = f.squash;
  body.scale.x *= 1 + 0.55 * s;
  body.scale.z *= 1 + 0.55 * s;
  body.scale.y *= 1 - s;
}

// Knocked clean off his feet: head over heels round his own middle, away from
// the fist. `spins` full turns by the time he comes apart.
export function tumble(body, p, c, tall, spins = 0.8, twist = 0) {
  const a = c.extra.from || 0,
    go = 1 - (1 - clamp01(p)) ** 1.6;
  const long = beat(p, 0, 0.12, 0.3, 0.8);
  body.scale.set(1 - 0.13 * long, 1 + 0.24 * long, 1 - 0.13 * long);
  // The axis lies across the way he flies.
  q.setFromAxisAngle(v.set(cos(a), 0, -sin(a)), (c.reduce ? 0.12 : spins) * 2 * PI * go);
  body.quaternion.copy(q);
  if (twist) body.quaternion.multiply(q.setFromEuler(e.set(0, twist * 2 * PI * go, 0)));
  const h = tall / 2;
  v.set(0, h * body.scale.y, 0).applyQuaternion(body.quaternion);
  body.position.set(-v.x, h - v.y, -v.z);
}

// In Pip's hands or on his way out of them. `mid` is the height of his middle,
// `deep` half of what is under it when he lies down.
export function aloft(body, k, t, p, c, mid, deep = 0.45) {
  if (k === 'held') {
    // Flat on his back across two fists, face to the camera, feet in the air.
    out.set(-sin(c.yaw) * 0.75, 0.66, cos(c.yaw) * 0.75).normalize();
    up.set(-cos(c.yaw), 0.18, -sin(c.yaw)).normalize();
    side.crossVectors(up, out).normalize();
    up.crossVectors(out, side);
    body.quaternion.setFromRotationMatrix(m.makeBasis(side, up, out));
    body.quaternion.multiply(q.setFromEuler(e.set(0.12 * sin(t * 11), 0.1 * sin(t * 7), 0.12 * sin(t * 13))));
  } else if (k === 'thrown') {
    // Head over heels, long in the way he goes, with the wind in his face.
    body.scale.set(0.9, 0.88, 1.2);
    body.quaternion.setFromAxisAngle(v.set(1, 0, 0), (c.reduce ? 0.2 : 2.2) * 2 * PI * p + 0.5);
    deep = mid;
  } else return false;
  v.set(0, mid * body.scale.y, 0).applyQuaternion(body.quaternion);
  body.position.set(-v.x, deep - v.y, -v.z);
  return true;
}
