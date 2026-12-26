// The walker's bones: where his joints sit, in rig units. The model hangs his parts on these, the acting solves his legs with them.
// Legs count as the GAME counts them (foes/walker.js FEET): 0 and 1 are the BACK pair, 2 and 3 the front pair; 0 and 2 stand on his right (-x).
// The pods count in the same order from above: 0, 1 the upper pair, 2, 3 the lower one, again -x first.
const { hypot, atan2, acos, max, min, PI } = Math;
// Head, pods and barrels are drawn at size 1 and made `BIG` times as large when they are taken off the board.
export const BIG = 1.07,
  HIPS = 5.24,
  HIP = [1.2, 0.95],
  REACH = 0.38,
  THIGH = 2.3,
  SHIN = 2.74,
  ANKLE = 1.2,
  NECK = 0.72,
  FRONT_Z = 1.9;
export const RACK = [1.68 * BIG, 1.6 * BIG],
  POD = [0.93 * BIG, 0.835 * BIG],
  MOUTH = FRONT_Z * BIG;
// Closest and farthest an ankle may be from its hip hinge: the thigh never runs into the shin, the knee never snaps straight.
export const NEAR = 2.8,
  FAR = 4.8;
export const LEGS = [0, 1, 2, 3].map((i) => ({ i, d: i % 2 ? 1 : -1, f: i < 2 ? -1 : 1 }));
export const STAND = { x: 2.75, z: 2.53, splay: 0.42 }; // where the soles rest, and how far the toes point outwards
export const toes = (d, f, splay = STAND.splay) => (f > 0 ? d * splay : d * (PI - splay));
// Two bones in their plane: `r` out from the hinge, `y` up. Gives the angles of thigh and shin; the knee always points up and out.
export function bend(r, y) {
  const long = min(FAR, max(NEAR, hypot(r, y))),
    down = atan2(-y, r),
    a = acos((THIGH ** 2 + long ** 2 - SHIN ** 2) / (2 * THIGH * long)),
    k = acos((THIGH ** 2 + SHIN ** 2 - long ** 2) / (2 * THIGH * SHIN));
  return { thigh: down - a, shin: PI / 2 - k, long };
}
export const REST = LEGS.map(({ d, f }) => {
  const x = d * (STAND.x - HIP[0]),
    z = f * (STAND.z - HIP[1]),
    yaw = atan2(x, z),
    b = bend(hypot(x, z) - REACH, ANKLE - HIPS);
  return { yaw, ...b, foot: toes(d, f) - yaw };
});
