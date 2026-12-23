// How high the valley floor lies under any place. Everything that stands on it
// (hills, cranes, scaffolds, a sleeping giant) asks here. No heavy imports.
const { abs, hypot, max, min } = Math;
// How far it lies below a path at height 0, and how much of a climb it joins
// in with. The rest of the climb is a longer way down.
const DEEP = 45;
const RISE = 0.3;

// The spots a course is made of, and the act each belongs to: the running line,
// or the zones of a place without one.
export function waysOf(course) {
  const { route, roam, acts } = course;
  if (route.length) return route.map((p, i) => ({ x: p.x, y: p.y, z: p.z, act: max(0, acts.findLastIndex((a) => i >= a.at)) }));
  const zones = roam?.zones || [];
  return zones.length ? zones.map((p, i) => ({ x: p.x, y: p.y || 0, z: p.z, act: min(i, acts.length - 1) })) : [{ x: 0, y: 0, z: 0, act: 0 }];
}

// The biggest hill of all sleeps in a hollow of his own. 1 where he lies, 0 out
// on the open floor.
const BED = { from: 300, to: 165 };
export function bedOf({ oom }) {
  if (!oom) return () => 0;
  return (x, z) => {
    const u = min(1, max(0, (BED.from - hypot(x - oom.x, z - oom.z)) / (BED.from - BED.to)));
    return u * u * (3 - 2 * u);
  };
}
// The ground he has to himself, and the view of his face from the south.
export function hisRoom({ oom }) {
  if (!oom) return () => false;
  return (x, z, r) => hypot(x - oom.x, z - oom.z) < BED.from + r * 0.5
    || (abs(x - oom.x) < 130 + r && z - r < oom.z + 410 && z + r > oom.z);
}

export function lieOfLand(course) {
  const bed = bedOf(course);
  const line = waysOf(course);
  const zs = line.map((p) => p.z);
  const south = max(...zs);
  const north = min(...zs);
  return (x, z) => {
    let sum = 0;
    let all = 0;
    for (const p of line) {
      const w = 1 / ((p.x - x) ** 2 + (p.z - z) ** 2 + 8100) ** 1.5;
      sum += p.y * w;
      all += w;
    }
    // Past either end it sinks a little, then stays level.
    const y = sum / all * RISE - DEEP - 10 * min(1, max(0, z - south, north - z) / 200);
    const b = bed(x, z);
    return b ? y + (course.oom.y - y) * b : y;
  };
}
