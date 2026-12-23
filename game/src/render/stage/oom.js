// Old Oom, the mountain on the horizon. Fast asleep, with a fortress for a hat.
import * as T from 'three';

export const hat = { x: 0, y: 0, z: 0, rx: 0, rz: 0 };
// Where the strap runs, from the middle of the fortress (0, 80, -727).
export const chin = [[-26, -18, 6], [-60, -40, 20], [-78, -80, 40], [-60, -122, 62], [0, -142, 74], [60, -122, 62], [78, -80, 40], [60, -40, 20], [26, -18, 6]];

export function makeOom() {
  return { root: new T.Group(), update() {} };
}
