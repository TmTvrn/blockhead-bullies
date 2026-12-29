// How Orbiter goes to pieces. A way with a fifth entry names the axis of the piece that points up in the end.
import * as T from 'three';
import { ease } from '../../../../game/src/core/math.js';
import { lowest, scatter, tumble } from '../../kit/acting/boots.js';
const UP = new T.Vector3(0, 1, 0);
// Every piece flies from where it is now, turns, bounces and lies on the floor.
// pieces: { node: [vx, vy, vz, turns, up] }
export function burst(J, pieces, a, hull) {
  scatter(J, pieces, (n, [vx, vy, vz, turn = 5, up], i, p, q) => {
    let y = p.y,
      speed = vy,
      turned = 0,
      lies = 0;
    for (let left = a; left > 0; left -= 1 / 60) {
      const h = Math.min(left, 1 / 60);
      speed -= 26 * h;
      y += speed * h;
      if (lies) lies += h;
      if (y < 0.3) {
        lies ||= h;
        y = 0.3;
        speed = speed < -3 ? -0.34 * speed : 0;
      }
      if (speed !== 0) turned += h;
    }
    tumble(q.clone(), turn, turned, i, q);
    if (up && lies) {
      const upright = new T.Quaternion().setFromUnitVectors(new T.Vector3(...up).applyQuaternion(q), UP);
      q.premultiply(new T.Quaternion().slerp(upright, ease(lies / 0.5)));
    }
    const slow = (1 - Math.exp(-a * 2.2)) / 1.5;
    p.set(p.x + vx * slow, y, p.z + vz * slow);
    p.y -= Math.min(0, p.y + lowest(hull(n), q));
  });
}
