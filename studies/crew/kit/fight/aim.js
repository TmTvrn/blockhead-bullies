// What was touched? The place of the fist alone decides. Plain sums in the world, metres; no three.js.
//   const aim = makeAim(parts, face)       parts = mounts and face = core of fight.js, each with its `joint`
const { abs, hypot, max, min } = Math;
const FRONT = 0.3; // the plate is hit from the front: at most 72 degrees from the side

/** {x, y, z} or [x, y, z] into the list `o`. */
export function readPoint(o, p) {
  if (Array.isArray(p)) {
    o[0] = p[0];
    o[1] = p[1];
    o[2] = p[2];
  } else {
    o[0] = p.x;
    o[1] = p.y;
    o[2] = p.z;
  }
  return o;
}

export function makeAim(parts, face) {
  const fist = [0, 0, 0],
    way = [0, 0, 0], // of the fist, one long, or 0
    middle = [0, 0, 0]; // of the part that was asked for last

  /** The middle of a part, into `o`. Returns its radius. */
  function spot(part, o) {
    part.joint.updateWorldMatrix?.(true, false);
    const e = part.joint.matrixWorld.elements,
      [x, y, z] = part.at;
    for (let k = 0; k < 3; k++) o[k] = e[k] * x + e[4 + k] * y + e[8 + k] * z + e[12 + k];
    return part.r * hypot(e[0], e[1], e[2]);
  }
  /** How far the fist is from a part: below 0 it is in it (-1 = dead center), above 0 the gap in metres. It is as thick as it is, and moves on by that much. */
  function gap(part, r) {
    const R = spot(part, middle),
      x = middle[0] - fist[0],
      y = middle[1] - fist[1],
      z = middle[2] - fist[2],
      s = max(0, min(r, x * way[0] + y * way[1] + z * way[2])),
      d = hypot(x - way[0] * s, y - way[1] * s, z - way[2] * s);
    return d <= R ? d / R - 1 : d - R;
  }
  return {
    spot,
    /** The part that was touched by the blow `b`. What it hit squarely beats what is merely near; nothing farther away than the fist is thick is ever hit. `counts(part)`: it still hangs on him. */
    struck({ point, dir }, r, counts) {
      readPoint(fist, point);
      if (dir) readPoint(way, dir);
      const l = dir ? hypot(...way) : 0;
      for (let k = 0; k < 3; k++) way[k] = l ? way[k] / l : 0;
      let best = null,
        least = r;
      if (face) {
        const g = gap(face, r);
        if (g <= least) {
          best = face;
          least = g;
        }
      }
      for (const part of parts) {
        if (!part.joint || !counts(part)) continue;
        const g = gap(part, r);
        if (!(g < least)) continue;
        best = part;
        least = g;
      }
      return best;
    },
    /** After struck(): is it the plate itself, from the front? A quarter of the fist may stick out over its edge, no more. */
    onPlate(r) {
      spot(face, middle);
      const e = face.joint.matrixWorld.elements,
        s = hypot(e[0], e[1], e[2]),
        [w, h] = face.half ?? [face.r * 0.92, face.r * 0.92],
        along = (k) =>
          (fist[0] - middle[0]) * e[k] + (fist[1] - middle[1]) * e[k + 1] + (fist[2] - middle[2]) * e[k + 2];
      return (
        abs(along(0)) / s <= w * s + r / 4 &&
        abs(along(4)) / s <= h * s + r / 4 &&
        along(8) / s >= -r / 4 &&
        (!hypot(...way) || -(way[0] * e[8] + way[1] * e[9] + way[2] * e[10]) / s >= FRONT)
      );
    },
  };
}
