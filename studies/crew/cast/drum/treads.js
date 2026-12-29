// His two treads: they tilt on their front or back wheel, and all that turns in them turns together.
import * as T from 'three';
import { CRANK, HUB, TREAD, WHEELS, WR } from './model.js';
import { side } from './numbers.js';
const { cos, sin } = Math;
const hub = new T.Vector3(),
  v = new T.Vector3(); // only for the length of one call

export function placeTreads(him) {
  const { P, J } = him;
  for (const [i, n, a] of [
    [1, 'L', P.tl],
    [0, 'R', P.tr],
  ]) {
    const tread = J['tread' + n];
    tread.rotation.set(-a, 0, 0);
    hub.set(0, HUB, a >= 0 ? WHEELS[2] : WHEELS[0]);
    v.copy(hub).applyQuaternion(tread.quaternion);
    tread.position.set(side[i] * TREAD, HUB - v.y, hub.z - v.z);
    rollTread(him, i, him.rolled + P.z + P.drive - P.yaw * side[i] * TREAD);
  }
}
// Belt, wheels and coupling rod of one tread, when it has gone so `far`.
export function rollTread({ me, J }, i, far) {
  const n = i ? 'L' : 'R',
    turn = far / WR;
  me.belts[n].roll(far);
  for (let j = 0; j < 3; j++) J[`wheel${n}${j}`].rotation.x = turn;
  J['rod' + n].position.set(side[i] * 0.2, HUB - sin(turn) * CRANK, cos(turn) * CRANK);
}
