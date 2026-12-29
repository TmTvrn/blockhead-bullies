// His wing cases as two doors before his face, each on an arm.
import * as T from 'three';
import { PI, cos, min, sin } from '../../../../game/src/actors/kit/curves.js';
import { ease } from '../../../../game/src/core/math.js';
import { DOOR } from './model.js';
import { AT, V } from './numbers.js';
const { atan2, hypot } = Math;

// Only for the length of one call.
const w = V(),
  u = V(),
  e = new T.Euler(0, 0, 0, 'YXZ');

// Door d: 0 = the case lies at home, 1 = it stands before the face. The arm turns once round its pin; the case tips up on its end on the way out and closes like a door on the way in.
const GR = V(...DOOR.grip).sub(w.set(...DOOR.at));
const REACH = hypot(GR.x, GR.z);
const LEAN = atan2(-GR.x, -GR.z);
const SWING = PI + 2 * LEAN;
export function door({ J, home }, n, s, d) {
  const c = J['case' + n],
    a = J['arm' + n],
    al = SWING * (1 - d);
  a.visible = d > 0.03;
  a.position.copy(home['arm' + n]);
  const rise = d < 0.8 ? 0.28 * sin(PI * (d / 0.8) ** 0.75) : 0;
  a.rotation.set(-rise, s * al, 0);
  if (d <= 0) return;
  const yaw = d > 0.5 ? (al / SWING) * PI : (ease(d / 0.45) * PI) / 2,
    tilt = (ease((d - 0.04) / 0.42) * PI) / 2,
    b = al - LEAN;
  c.quaternion.setFromEuler(e.set(tilt, s * min(PI / 2, yaw), 0));
  w.set(DOOR.grip[0] * s, DOOR.grip[1], DOOR.grip[2])
    .sub(AT)
    .sub(home['case' + n])
    .applyQuaternion(c.quaternion);
  c.position
    .copy(a.position)
    .add(u.set(s * sin(b) * REACH * cos(rise), sin(rise) * REACH, cos(b) * REACH * cos(rise)))
    .sub(w);
}
