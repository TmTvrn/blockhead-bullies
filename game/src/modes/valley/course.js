// Spring Valley, from Home to the King's crown. x is east, z is south, and
// everything is written where it stands in the world. One file for each act.
import { courseKit, S } from '../../game/course/kit.js';
import { legs } from './tour.js';
import { meadow } from './act1Meadow.js';
import { cranes } from './act2Cranes.js';
import { works } from './act3Works.js';
import { haul } from './act4Haul.js';
import { climb, crown, FORT, KEEP } from './act5Overhang.js';

export function buildValley() {
  const kit = courseKit();
  const acts = [meadow, cranes, works, haul, climb, crown];
  kit.course.fort = FORT;
  kit.course.keep = { x: KEEP.x, y: KEEP.y, z: KEEP.z, s: 1.75 };
  // A hill that is not a hill. The fortress sits on his head.
  kit.course.oom = { x: 0, y: -70, z: -790, yaw: S, s: 1, brow: 40 };
  kit.course.floor = -70;
  kit.course.legs = legs;
  for (const build of acts) build(kit);
  const { course } = kit;
  // Bells by name, and where the good pictures are.
  course.bells.forEach((b, i) => {
    course.marks[b.name] = { ...b.spawn, bell: i };
  });
  course.clear = [course.route.map((p) => [p.x, p.y, p.z])];
  return course;
}
