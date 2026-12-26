// The winding road: where everything stands. Owner: the director. Metres; the top of the road is y = 0; the picture's camera looks to -z.
// All outlines were read off the picture (../archive/valley/place.js) and are finished: use them, do not guess.
import * as T from 'three';
export const M = 0.35; // metres in one unit of the older study; the hero is about 1.2 m tall
export const SHOT = { w: 1536, h: 1024, f: 1500, eye: 7, row: 200 };
export const CAMERA = { eye: [0, 7 * M, 0], pitch: 0, fov: (2 * Math.atan(512 / 1500) * 180) / Math.PI, shift: (512 - 200) / 512, middle: [0, 0.5, -8], far: 22 };
const V = (x, y, z) => new T.Vector3(x, y, z);
// The point under a pixel of the picture (1536 x 1024) `d` units deep, and the one at height `y` (units). Both give metres.
const ray0 = (px, py, d) => V(((px - 768) / 1500) * d, 7 - ((py - 200) / 1500) * d, -d), spot0 = (px, py, y = 0) => ray0(px, py, ((7 - y) * 1500) / (py - 200));
export const ray = (px, py, d) => ray0(px, py, d).multiplyScalar(M).toArray();
export const spot = (px, py, y = 0) => spot0(px, py, y / M).multiplyScalar(M).toArray();
const line = (list, y, n) => new T.CatmullRomCurve3(list.map((p) => (p.isVector3 ? p.clone().setY(y) : spot0(...p, y))), false, 'centripetal').getSpacedPoints(n).map((p) => p.multiplyScalar(M).toArray()), b = (x, z) => V(x, 0, z);
export const HEIGHT = { road: 0, second: 1.1 * M, water: -2.6 * M, shelf: -1.3 * M, far: -1.9 * M, ground: -3.8 * M };
// The road, from behind the camera to its far end: 261 points [x, y, z] on each side. `cut(px, py, line)` finds the point of a line nearest to a pixel.
export const ROAD = {
  left: line([b(-2, 13), b(-6.6, 9), b(-8.6, 3), b(-9, -5), b(-8.4, -10), [-30, 1040], [2, 950], [38, 890], [92, 828], [165, 769], [240, 726], [350, 684], [430, 660], [500, 638], [560, 610], [615, 588], [690, 566], [700, 553], [655, 521], [627, 503], [618, 488], [622, 474], [640, 460], [668, 447], [710, 433], [760, 421], [830, 410], [900, 402], [980, 394], [1090, 385]], 0, 260),
  right: line([b(3, 13), b(7, 9), b(7.6, 3), b(6.6, -5), b(4.9, -10.5), [1238, 1030], [1150, 958], [1098, 908], [1064, 869], [1046, 843], [1035, 818], [1030, 793], [1033, 768], [1043, 744], [1060, 722], [1085, 704], [1135, 676], [1172, 649], [1193, 627], [1201, 603], [1196, 582], [1183, 558], [1158, 531], [1128, 509], [1108, 491], [1101, 474], [1108, 458], [1130, 437], [1160, 421], [1236, 397]], 0, 260),
  // Where one plank ends and the next begins: pixel on the left side, pixel on the right side. Colors of the planks from near to far.
  seams: [[[-25, 1008], [1106, 916]], [[110, 818], [1064, 869]], [[430, 660], [1085, 704]], [[600, 592], [1183, 596]], [[690, 550], [1103, 492]], [[640, 460], [1160, 421]]],
  planks: ['rose', 'plank', 'rose', 'plank', 'plank', 'plank', 'rose'], thick: 1.35 * M,
};
export const cut = (px, py, l, y = 0) => { const p = spot(px, py, y); return l.reduce((k, q, i) => (Math.hypot(q[0] - p[0], q[2] - p[2]) < Math.hypot(l[k][0] - p[0], l[k][2] - p[2]) ? i : k), 0); };
// The raised second piece, and the landing on Walker's hill as corners [left, right] from near to far.
export const HIGH = {
  left: line([[1108, 362], [1185, 350], [1217, 344], [1222, 339], [1200, 332], [1165, 326], [1128, 321]], 1.1, 40), right: line([[1255, 371], [1300, 364], [1338, 354], [1352, 345], [1344, 336], [1310, 327], [1235, 318]], 1.1, 40),
  step: [[ray(1284, 230, 73.6), ray(1392, 230, 73.6)], [ray(1290, 225, 76.4), ray(1400, 225, 76.4)]],
  landing: [[ray(1120, 224, 76.5), ray(1400, 221, 76.5)], [ray(1140, 217, 80), ray(1500, 214, 80)], [ray(1200, 210, 85), ray(1540, 208, 85)], [ray(1290, 205, 92), ray(1470, 204, 92)]],
};
// The river: `shore` is the edge of the green shelf beside the road, `far` the other bank. 111 points each, at their own height.
export const RIVER = {
  shore: line([b(9.5, 17), b(9, 8), b(8, 0), b(6.6, -8), [1262, 1040], [1140, 948], [1112, 903], [1103, 864], [1118, 830], [1150, 799], [1192, 775], [1236, 753], [1262, 733], [1271, 709], [1264, 681], [1238, 646], [1204, 616], [1168, 578], [1150, 545], [1170, 514], [1238, 494], [1330, 482], [1420, 476]], -1.3, 110),
  far: line([b(17, 17), b(19, 8), b(20, 0), b(20, -10), [1930, 900], [1760, 800], [1610, 745], [1535, 712], [1495, 670], [1462, 643], [1420, 622], [1360, 606], [1300, 597], [1270, 583], [1257, 562], [1262, 535], [1285, 507], [1350, 490], [1440, 482]], -1.9, 110),
};
export const ISLAND = { at: spot(1562, 842, -1.4 * M), radius: 2.2 * M };
// Every tree: pixel of its foot, row of its top, depth in units. Every gear: hub, depth, radius in units, yaw, lean, speed.
const CONES = [[78, 690, 372, 20.5], [337, 181, 8, 56], [457, 172, 55, 54], [645, 262, 191, 66], [682, 280, 192, 62], [1411, 414, 287, 40], [1516, 186, 110, 92], [10, 124, 66, 66], [46, 128, 98, 70], [65, 134, 104, 70], [1138, 222, 184, 92], [1165, 220, 177, 92], [1459, 210, 174, 95]], BALLS = [[245, 190, 60, 50], [573, 242, 122, 50], [769, 354, 245, 52], [1057, 252, 194, 60], [1495, 362, 231, 38], [1516, 842, 690, 19.6], [1127, 325, 279, 62], [857, 320, 288, 60]];
const tree = (id, team, tall, box, list) => ({ id, team, at: ray(list[0][0], list[0][1], list[0][3]), box, turn: 0, copies: list.map(([x, foot, top, d], i) => ({ at: ray(x, foot, d), turn: i * 1.7, size: (((foot - top) / 1500) * d * M) / tall })) });
export const GEARS = [[648, 422, 46.3, 3.62, 0.78, -0.1, 0.12], [56, 290, 58, 4.35, 0.3, -0.05, -0.08], [1499, 607, 35.5, 3.92, -0.77, 0, 0.09], [1200, 290, 78, 3.6, -0.25, 0, -0.06]].map(([x, y, d, s, yaw, lean, speed]) => ({ at: ray(x, y, d), radius: s * M, turn: yaw, lean, speed }));
// The hills, as the older study measured them: half an egg on HEIGHT.ground. `at` is the top, `wide` and `deep` its half axes.
const H = (x, y, half, d, deep, more) => { const at = ray(x, y, d), wide = (half / 1500) * d * M; return { at, wide, deep: wide * deep, ...more }; };
export const HILLS = {
  left: [H(380, 146, 432, 52, 0.5), H(-20, 116, 352, 66, 0.5), H(225, 631, 640, 22.4, 0.62)],
  recess: H(385, 573, 330, 27.5, 0.5), // the round wall of raw turned wood behind the spring slab
  walker: [H(1330, 212, 480, 84, 0.36), H(960, 270, 229, 62, 0.6), H(1120, 318, 200, 66, 0.4), H(1590, 252, 430, 88, 0.4), H(1610, 176, 240, 96, 0.5)],
  right: { at: GEARS[2].at, radius: 4.3 * M, depth: 1.5 * M, turn: -0.5 }, // a loaf lying around the third gear
  far: [[765, 129, 260, 170], [835, 153, 210, 135], [1095, 147, 210, 190], [1010, 205, 330, 120], [1470, 149, 240, 200], [600, 160, 230, 200], [160, 138, 330, 210], [1290, 178, 260, 170], [-60, 170, 300, 150], [700, 225, 330, 100], [1420, 235, 300, 110]].map((a) => H(...a, 0.45)),
};
// Each gear turns in a round niche in its hill: this much wider than the gear, this deep behind its middle.
export const NICHE = { wider: 1.12, deep: 0.16 };
// How high the ground may be at (x, z), so that hills stay below the road and out of the river: `y = Math.min(y, headroom(x, z))`.
const LANES = [[ROAD.left, ROAD.right, 3, 0], [HIGH.left, HIGH.right, 1, 0.385], [HIGH.landing.map((c) => c[0]), HIGH.landing.map((c) => c[1]), 1, 2.1]].map(([l, r, step, h]) => { const out = []; for (let k = 0; k < l.length; k += step) out.push([l[k], r[k]]); return [out, h]; });
const off = (x, z, [ax, , az], [bx, , bz]) => { const u = bx - ax, w = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * u + (z - az) * w) / (u * u + w * w))); return Math.hypot(x - ax - u * t, z - az - w * t); };
export function headroom(x, z) {
  let y = Infinity;
  for (const [pairs, h] of LANES) { let d = Infinity; for (const [a, b] of pairs) d = Math.min(d, off(x, z, a, b)); y = Math.min(y, h - 0.09 + Math.max(0, d - 0.12) * 0.25 + d * d * 0.45); }
  for (let k = 0; k < RIVER.shore.length; k += 2) if (off(x, z, RIVER.shore[k], RIVER.far[k]) < 0.14) return HEIGHT.ground;
  return y;
}
// Brass studs in the road and steel bolts in its side: [x, y, z, radius] and pixel, depth, turn, size.
export const STUDS = [[148, 966, 0.42], [325, 743, 0.37], [966, 836, 0.33], [1136, 616, 0.36], [672, 478, 0.42], [1119, 423, 0.42], [790, 425, 0.4]].map(([x, y, r]) => [...spot(x, y, 0), r * M]).concat([[1330, 350], [1232, 366]].map(([x, y]) => [...spot(x, y, HEIGHT.second), 0.3 * M]));
export const BOLTS = [[1111, 729, 20.2, 0.62, 1.05], [1190, 465, 47, 0.5, 1.9], [1231, 381, 51.4, 0.1, 1.5], [1122, 375, 53.6, 0.1, 1.4]].map(([x, y, d, turn, size]) => ({ at: ray(x, y, d), turn, radius: 0.15 * size * M }));
// The slab on a spring, seen from the middle of its brass seat: corners of its top (front left, front right, back right, back left).
export const SLAB = { corners: [[-0.99, 0.84, -0.21], [0.76, 0.84, 0.95], [1.51, 0.85, 0.07], [-0.23, 0.84, -1.02]], thick: 0.28, seat: 0.48 };
const FAR = ray(1275, 330, 69);
export const FAR_SLAB = { corners: [[1196, 262, 67.5], [1340, 262, 67.5], [1406, 243, 73.5], [1240, 246, 73.5]].map((c) => ray(...c).map((v, i) => v - FAR[i])), thick: 1.05 * M, seat: 1.6 * M };
// Square posts under the high road: middle of the top, width.
export const POSTS = [[1253, 398, 54.5, 0.85], [1286, 395, 58, 0.85], [1215, 396, 57, 0.7], [1330, 385, 64, 0.8], [1160, 372, 64, 0.8]].map(([x, y, d, w]) => ({ at: ray(x, y, d), width: w * M }));
const P = (id, team, at, box, turn = 0, more = {}) => ({ id, team, at, box, turn, ...more }), ROOM = { origin: 'the origin of the room', room: true };
export const LAYOUT = [
  P('road', 'GPT 1', [0, 0, 0], [9.2, 0.6, 24.6], 0, ROOM),
  P('river', 'GPT 2', [0, 0, 0], [7.5, 1.6, 23], 0, ROOM),
  P('left-hills', 'GPT 3', [0, 0, 0], [24, 6.5, 24], 0, ROOM),
  P('right-bank', 'GPT 4', [0, 0, 0], [16, 4, 26], 0, ROOM),
  P('spring-slab', 'GPT 5', ray(312, 587, 24.4), [2.6, 1.3, 2.1], 0, { origin: 'middle of the brass seat, on the ground' }),
  P('high-road', 'GPT 6', [0, 0, 0], [11.5, 3.8, 15], 0, ROOM),
  P('gear', 'Gemini 1', GEARS[0].at, [2, 2, 0.4], 0, { origin: 'middle of the hub', copies: GEARS.map((g) => ({ at: g.at, turn: g.turn, lean: g.lean, size: g.radius })) }),
  tree('cone-tree', 'Gemini 2', 1.5, [0.9, 1.5, 0.9], CONES),
  tree('ball-tree', 'Gemini 3', 1.4, [0.95, 1.4, 0.95], BALLS),
  P('cloud', 'Gemini 4', ray(605, 86, 170), [9.6, 3.2, 3], 0, { copies: [[605, 86, 170, 0], [1010, 108, 170, 1], [1500, 54, 170, 2]].map(([x, y, d, stage]) => ({ at: ray(x, y, d), stage })) }),
  P('far-hills', 'Gemini 5', [0, 0, 0], [150, 24, 100], 0, ROOM),
  P('wind-key', 'Gemini 6', [-1.5, 0, 2], [0.62, 0.36, 0.14], 0, { origin: 'where the shaft enters the back of a bully; the key sticks out along +x', waits: true }),
  // Second parts. They show up in the room once they are made.
  P('studs', 'GPT 1', [0, 0, 0], [13, 1, 19], 0, ROOM),
  P('river-bubbles', 'GPT 2', [0, 0, 0], [7.5, 1, 20], 0, ROOM),
  P('plank-break', 'GPT 3', [1.2, 0, 2.5], [2.6, 0.9, 1.6], 0, { waits: true }),
  P('walker-hill', 'GPT 4', [0, 0, 0], [36, 5.5, 20], 0, ROOM),
  P('far-slab', 'GPT 5', FAR, [4.3, 1.7, 2.4], 0, { origin: 'middle of the seat, on the ground', waits: true }),
  P('high-posts', 'GPT 6', [0, 0, 0], [7, 2.4, 9], 0, ROOM),
  P('gear-break', 'Gemini 1', [-3, 0, 2.5], [2.6, 2.3, 1.2], 0, { waits: true }),
  P('cone-tree-break', 'Gemini 2', [-3, 0, 4], [2, 1.5, 2], 0, { waits: true }),
  P('ball-tree-break', 'Gemini 3', [-1, 0, 4], [2, 1.4, 2], 0, { waits: true }),
  P('dust-puff', 'Gemini 4', spot(560, 900, 0), [0.9, 0.4, 0.6], 0, { waits: true }),
  P('slab-break', 'Gemini 5', [1, 0, 4], [3.2, 1.2, 2.8], 0, { waits: true }),
  P('coil-bumper', 'Gemini 6', [2.4, 0, 1], [0.9, 0.7, 0.9], 0, { waits: true }),
];
// Where the four stand in the picture. `size` makes them as large as there; `at` is the ground under them.
const onSlab = ray(312, 587, 24.4), step = ray(1330, 214, 82);
export const CAST = {
  hero: { at: spot(712, 885, 0), size: 0.8, turn: Math.PI - 0.62, still: 'sceneA' },
  saw: { at: [onSlab[0] + 0.26, onSlab[1] + 0.845, onSlab[2] - 0.05], size: 0.55, turn: -0.2, time: 0.4, key: { on: 'neck', at: [1.02, 4.75, -0.45], out: 1.75, size: 1.5 } },
  bomb: { at: spot(945, 528, 0), size: 0.85, turn: -0.5, time: 0.6, key: { on: 'body', at: [1.72, 3.05, -0.75], out: 1.95 } },
  walker: { at: step, size: 0.64, turn: -0.6, time: 1 },
};
