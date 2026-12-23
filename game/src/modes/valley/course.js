// Spring Valley, from Home to the King's crown. x is east, z is south, and
// everything is written where it stands in the world. One file for each act:
// the ground, and how the pilot gets over it.
import { courseKit, S } from '../../game/course/kit.js';
import * as meadow from './acts/meadow.js';
import * as cranes from './acts/cranes.js';
import * as works from './acts/works.js';
import * as haul from './acts/haul.js';
import * as overhang from './acts/overhang.js';
import * as crown from './acts/crown.js';
import { FORT, KEEP } from './keep.js';

const ACTS = [meadow, cranes, works, haul, overhang, crown];

export function buildValley() {
  const kit = courseKit();
  const { course } = kit;
  course.fort = FORT;
  course.keep = { x: KEEP.x, y: KEEP.y, z: KEEP.z, s: 1.75 };
  // A hill that is not a hill. The fortress sits on his head.
  course.oom = { x: 0, y: -70, z: -790, yaw: S, s: 1, brow: 40 };
  course.floor = -70;
  for (const { ground } of ACTS) ground(kit);
  course.legs = ACTS.flatMap(({ tour }) => tour);
  course.clear = [course.route.map((p) => [p.x, p.y, p.z])];
  return course;
}
