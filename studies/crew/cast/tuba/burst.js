// How Tuba goes to pieces: one throw, one bounce, and every piece ends flat.
import * as T from 'three';
import { lowest, scatter, tumble } from '../../kit/acting/boots.js';
const G = 28,
  UP = new T.Vector3(0, 1, 0),
  size = new T.Vector3(),
  thin = new T.Vector3(),
  box = new T.Box3(),
  end = new T.Quaternion(),
  fix = new T.Quaternion();
// Every piece flies from where it is now, turns, bounces once and ends flat on the floor.
// pieces: { node: [vx, vy, vz, turns] }
export function burst(J, pieces, a, hull) {
  scatter(J, pieces, (n, [vx, vy, vz, turn = 5], i, p, q) => {
    const pts = hull(n),
      r0 = q.clone(),
      h0 = Math.max(0, p.y + lowest(pts, r0)),
      land = (vy + Math.sqrt(vy * vy + 2 * G * h0)) / G,
      hop = (0.44 * (G * land - vy)) / G,
      all = land + hop,
      t = Math.min(a, all),
      h = t < land ? h0 + vy * t - (G * t * t) / 2 : ((t - land) * (all - t) * G) / 2;
    tumble(r0, turn, all, i, end);
    box.setFromPoints(pts).getSize(size);
    thin
      .set(0, 0, 0)
      .setComponent(size.x <= size.y && size.x <= size.z ? 0 : size.y <= size.z ? 1 : 2, 1)
      .applyQuaternion(end);
    if (thin.y < 0) thin.negate();
    fix.identity().slerp(end.setFromUnitVectors(thin, UP), (t / all) ** 2 * (3 - (2 * t) / all));
    tumble(r0, turn, t, i, q).premultiply(fix);
    const slow = (1 - Math.exp(-t * 2.2)) / 1.5;
    p.set(p.x + vx * slow, h - lowest(pts, q), p.z + vz * slow);
  });
}
