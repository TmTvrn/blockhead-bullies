// The car canyon: the shared camera and layout. The road is not flat: it climbs away from us and
// banks up to the left. That was read off the picture: only so do all the feet and wheels stand on it.
import * as T from 'three';

export const SHOT = { w: 1536, h: 1024, f: 1000, eye: 3.5, pitch: Math.atan(72 / 1000) }; // horizon in row 440
const aim = (px, py) => {
  const x = (px - SHOT.w / 2) / SHOT.f,
    y = -(py - SHOT.h / 2) / SHOT.f,
    c = Math.cos(SHOT.pitch),
    s = Math.sin(SHOT.pitch);
  return new T.Vector3(x, y * c - s, -c - y * s);
};
// The point under a pixel of scene C, `d` into the picture.
export const ray = (px, py, d) => {
  const a = aim(px, py);
  return a.multiplyScalar(-d / a.z).add(new T.Vector3(0, SHOT.eye, 0));
};
// Height of the road surface anywhere. The camera sits at (0, 3.5, 0) and looks to -z.
export const road = (x, z) => {
  const d = Math.min(Math.max(0, -z - 7), 26),
    near = Math.min(1, Math.max(0, (-z + 4) / 10)); // level again behind the camera
  return 0.0035 * d * d + 0.05 * (Math.hypot(x, 1.5) - x - 0.6 > 0 ? Math.min(Math.hypot(x, 1.5) - x - 0.6, 34) : 0) * near;
};
// The point of the road under a pixel.
export const spot = (px, py) => {
  let lo = 2,
    hi = 80;
  for (let i = 0; i < 400; i++) {
    const d = 2 + i * 0.2,
      p = ray(px, py, d);
    if (p.y <= road(p.x, p.z)) {
      hi = d;
      lo = d - 0.2;
      break;
    }
  }
  for (let i = 0; i < 20; i++) {
    const m = (lo + hi) / 2,
      p = ray(px, py, m);
    if (p.y <= road(p.x, p.z)) hi = m;
    else lo = m;
  }
  return ray(px, py, hi);
};
// Inner foot of the left rail and of the right rail, in the picture, from near to far.
export const LEFT = [[250, 1000], [335, 830], [345, 745], [300, 675], [200, 605], [110, 555], [40, 500]].map((p) => spot(...p));
export const RIGHT = [[1536, 835], [1440, 772], [1335, 700]].map((p) => spot(...p));
export const FAR = [[930, 512], [1060, 507], [1200, 511], [1365, 527]].map((p) => spot(...p)); // the rail at the back, where the road turns away
export const SUN = ray(1445, 105, 1).sub(new T.Vector3(0, SHOT.eye, 0)).normalize(); // where the picture has it
// His car: middle of the ground under it, and where it points (turn around y, 0 is towards us).
export const CAR = { at: new T.Vector3(0.35, 0, -7.7), turn: 0.62 };
export const TRUCK = { at: spot(430, 612), turn: 0.42 };
export const HOMES = { saw: spot(165, 497), bomb: TRUCK.at.clone(), walker: spot(1010, 612) };
export const START = CAR.at.clone();
