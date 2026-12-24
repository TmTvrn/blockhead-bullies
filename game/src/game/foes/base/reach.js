// Who is standing in it: the shapes a blow can have on the floor.
const { sin, cos, abs, hypot, max, min } = Math;

// How far `o` is ahead of a point that looks along `yaw`, and how far beside it.
export const ahead = (o, x, z, yaw) => (o.x - x) * sin(yaw) + (o.z - z) * cos(yaw);
export const beside = (o, x, z, yaw) => (o.x - x) * cos(yaw) - (o.z - z) * sin(yaw);

// Seconds until something that travels `speed` m/s from `from` metres down a
// line has got to `o`, or to the line's end at `far`. For the teeth of a mark.
export const flight = (o, x, z, yaw, from, speed, far = 30) => min(far - from, max(0, ahead(o, x, z, yaw) - from)) / speed;

export function inDisc(o, x, y, z, r) {
  return hypot(o.x - x, o.z - z) < r + 0.24 && o.y < y + 0.9 && o.y > y - 1.6;
}

export function inLane(o, x, y, z, yaw, from, to, half, tall = 1.1) {
  const along = ahead(o, x, z, yaw);
  return along > from - 0.2 && along < to + 0.2 && abs(beside(o, x, z, yaw)) < half + 0.24 && o.y < y + tall && o.y > y - 1.6;
}
