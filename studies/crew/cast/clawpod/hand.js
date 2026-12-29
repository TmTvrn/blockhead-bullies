// The hand of Clawpod: sizes and reach of his four fingers. Finger i: 0 front right, 1 front left, 2 back right, 3 back left (his own right is -x).
// A finger lies in one upright plane that turns on a post at the corner of the body (yaw, 0 = straight out over the corner).
// In that plane every bone has one angle: 0 hangs down, PI / 2 points out, PI points up; negative curls in under the belly.
export const SX = [-1, 1, -1, 1],
  SZ = [1, 1, -1, -1],
  ROOT = [1.6, 3.0, 1.37],
  OFF = 0.42,
  L1 = 1.32,
  L2 = 1.7,
  TIP = 1.28,
  FOOT = [2.36, 2.1],
  DEG = Math.PI / 180;
const { sin, cos, atan2, hypot, acos, max, min, abs, PI } = Math,
  wrap = (a) => atan2(sin(a), cos(a));
export const OUT = SX.map((s, i) => atan2(s, SZ[i])); // the way over the corner, as a turn about y
// Angles [yaw, bone 1, bone 2] that bring the wrist to x, y, z as seen from the post. `bend` 1: knuckle up and out, -1: the other way.
export function solve(i, x, y, z, bend = 1) {
  let yaw = wrap(atan2(x, z) - OUT[i]),
    r = hypot(x, z);
  if (abs(yaw) > 100 * DEG) {
    yaw = wrap(yaw + PI);
    r = -r;
  }
  r -= OFF;
  const d = max(abs(L1 - L2) + 0.01, min(L1 + L2 - 0.002, hypot(r, y))),
    way = atan2(r, -y),
    a = way + bend * acos(max(-1, min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d))));
  const px = d * sin(way) - L1 * sin(a),
    py = -d * cos(way) + L1 * cos(a);
  let b = atan2(px, -py);
  while (b - a > PI) b -= 2 * PI;
  while (b - a < -PI) b += 2 * PI;
  return [yaw, a, b];
}
// Where he stands at rest: angles of finger i with its pad flat on the floor.
export const stand = (i) => solve(i, SX[i] * (FOOT[0] - ROOT[0]), TIP - ROOT[1], SZ[i] * (FOOT[1] - ROOT[2]));
