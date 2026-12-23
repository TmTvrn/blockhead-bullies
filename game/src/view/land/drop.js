// The valley far below: a quilt of printed fields, a river on its way to the
// castle, hills like stacked plates and square holes where land was torn out.
// None of it is lit and none of it casts, so it stays behind the toys.
import { Atlas } from './batch.js';
import { layCloth, layFields } from './drop/fields.js';
import { findHills, stackHills } from './drop/hills.js';
import { lookAt, mixer } from './drop/ink.js';
import { plantOrchards } from './drop/orchards.js';
import { cutSteps, digPits } from './drop/pits.js';
import { flow, sewRiver } from './drop/river.js';
import { buildTown } from './drop/town.js';
import { bedOf, hisRoom, lieOfLand, waysOf } from './lie.js';
import { inkFor } from './script.js';
import { Sheet, chance, moved, paint, reach, sized } from './shape.js';

const { min, max } = Math;
const REACH = 270;

export function makeDrop({ course, seed = 7 }) {
  const line = waysOf(course);
  const xs = line.map((p) => p.x);
  const zs = line.map((p) => p.z);
  const [west, east, north, south] = [min(...xs), max(...xs), min(...zs), max(...zs)];
  const lie = lieOfLand(course);
  const look = lookAt(course, lie);
  const inkOf = mixer(inkFor(course));
  const his = hisRoom(course);
  // Flat pieces cut corners where the floor bends, so there the layers lie
  // farther apart.
  const bed = bedOf(course);
  const bend = (x, z) => 4 * bed(x, z) * (1 - bed(x, z));
  const d = {
    course, seed, lie, look, his, bend, books: new Atlas(90), roll: chance(seed),
    box: [west - REACH, east + REACH, north - REACH, south + 130],
    mid: [(west + east) / 2, (north + south) / 2],
    inkAt: (x, z) => inkOf(look(x, z)),
    ground: (lift, sag = 0) => (x, z) => lie(x, z) + lift - sag * bend(x, z),
    ...digPits(course, his),
    ...flow(line, north, south),
  };
  // Every layer lies on the one before and draws from the same lots, so their
  // order is part of the valley.
  layCloth(d);
  layFields(d);
  sewRiver(d);
  cutSteps(d);
  d.hills = findHills(d);
  stackHills(d);
  plantOrchards(d);
  if (course.decor?.some((o) => o.kind === 'tower')) buildTown(d);
  return d;
}

// Printed shadows: every big piece of land leaves its shape on the quilt.
export function dropShadows(course, { lie, look }) {
  const sheet = new Sheet();
  const inkOf = inkFor(course);
  for (const s of course.solids) {
    if (reach(s.poly) < 4 || s.path || s.skin === 'none') continue;
    const at = [s.x + 7, s.z - 9];
    sheet.flat(moved(sized(s.poly, 1.15), ...at), (x, z) => lie(x, z) + 1.9, paint(inkOf(look(...at).look).bank));
  }
  return sheet;
}
