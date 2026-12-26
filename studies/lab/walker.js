// Walker, built where the picture shows him: every corner is a pixel and a distance into the picture.
// The pose he rests in is the pose of the picture; from there he walks like any other.
import * as T from 'three';
import { windKey } from '../valley/bullies.js';
import { B, makeKit, paint, TOY, V } from './pixels.js';
import { HOMES, ray } from './place.js';

export const WALKER = { size: 1.74, turn: -0.5 };
const { red, blue, yellow, black, dark, amber, paper } = TOY;
const home = new T.Matrix4()
  .compose(HOMES.walker, new T.Quaternion().setFromEuler(new T.Euler(0, WALKER.turn, 0)), new T.Vector3(1, 1, 1).multiplyScalar(WALKER.size));
export function walker() {
  const kit = makeKit();
  kit.frame(home);
  const { t, P, plane, disc, bolt, facing, behind, pts, eye, toToy } = kit,
    at = (x, y, d) => P(x, y, d).toArray(),
    legs = [
      { d: -1, f: 1, hip: at(1240, 338, 26.4), knee: at(1160, 418, 25.2), ankle: at(1183, 556, 25.1) },
      { d: 1, f: 1, hip: at(1372, 345, 25), knee: at(1412, 430, 23.2), ankle: at(1420, 556, 23) },
      { d: -1, f: -1, hip: at(1275, 380, 30), knee: at(1246, 432, 31.8), ankle: at(1240, 524, 33) },
      { d: 1, f: -1, hip: at(1412, 335, 28), knee: at(1500, 405, 29.4), ankle: at(1518, 527, 31) },
    ],
    rest = { hips: at(1300, 345, 26.5), head: at(1312, 312, 26.4), key: at(1330, 200, 29.4) };
  legs.forEach((l, i) => Object.assign(rest, { ['thigh' + i]: l.hip, ['shin' + i]: l.knee, ['foot' + i]: l.ankle }));
  const id = Object.keys(rest),
    on = (n) => t.on(id.indexOf(n)),
    block = (list, o) => t.block(list, { ...B, ...o });

  // ---- hips
  on('hips');
  block(pts([[1254, 315, 25.4], [1326, 317, 24.9], [1326, 361, 24.9], [1260.5, 362, 25.4], [1346, 314, 26.4], [1343, 370, 26.6], [1286, 374, 27.4], [1338, 373, 27.2], [1262, 318, 27.6], [1340, 318, 27.8], [1276, 362, 27.8]]), { paint: blue });
  // Black housings that the thighs turn in.
  block(behind([[1226, 315, 25.6], [1258, 314, 25.5], [1262, 358, 25.6], [1250, 352, 25.6]], 1.4), { paint: black });
  block(behind([[1340, 316, 25.6], [1374, 316, 25.4], [1356, 344, 25.4], [1342, 352, 25.6]], 1.2), { paint: black });
  block(behind([[1344, 308, 26.6], [1428, 312, 26.4], [1424, 332, 26.4], [1400, 336, 26.6]], 1.2), { paint: black });
  block(behind([[1262, 364, 28.5], [1302, 366, 28.5], [1292, 386, 29], [1262, 376, 29]], 1.2), { paint: black });

  // ---- head
  on('head');
  block(behind([[1268, 296, 25.4], [1366, 296, 24.9], [1366, 320, 24.9], [1268, 320, 25.4]], 1.8), { paint: dark });
  const back = [2.25, 0.4, -2.7], L = 26, R = 24.4;
  const face = plane([1207, 225, L], [1345, 208, R], [1207.4, 301, L]),
    rim = [[1206.4, 149], [1216.5, 139], [1339, 130.5], [1349.5, 145], [1341.5, 270], [1331, 297], [1207.4, 301], [1197.6, 285.5]].map(([x, y]) => face.on(x, y)),
    deep = V(...back).transformDirection(toToy).multiplyScalar(V(...back).length() / WALKER.size);
  block([...rim, ...rim.map((q) => q.clone().add(deep))], { paint: yellow, bevel: 0.034, flat: 0.998 });
  const z = (list) => list.map(([x, y]) => [1190 + x / 4.875, 105 + y / 4.875]),
    draw = (list, o, h = 0.004) => t.decal(face.flat(z(list)), h, { ...o, at: face.at });
  for (const l of [[[165, 262], [372, 398], [190, 522]], [[716, 295], [650, 508], [446, 462]], [[99, 567], [208, 663], [266, 598], [323, 667], [389, 595], [450, 667], [518, 597], [572, 663], [705, 560], [563, 822], [506, 756], [441, 829], [383, 764], [320, 829], [262, 760], [201, 829]]]) draw(l, { paint: dark });
  // The corner of a sticker, torn off.
  draw([[744, 700], [741, 768], [700, 822], [640, 874], [583, 925], [512, 940], [548, 905], [578, 885], [596, 850], [622, 822], [640, 792], [676, 758], [706, 728]], { paint: paper }, 0.008);
  // The hat: three round steps.
  const mid = ray(1311, 137, 26.6);
  const hat = new T.Matrix4().makeTranslation(mid.x, mid.y, mid.z).premultiply(toToy);
  t.turned([[1.86, -0.62], [1.86, -0.42, 1], [1.74, -0.2, 1], [1.64, -0.17], [1.1, -0.17]], 28, { paint: blue, at: hat });
  t.turned([[1.28, -0.2], [1.28, 0.06, 1], [1.2, 0.18, 1], [0.9, 0.2]], 26, { paint: red, at: hat });
  t.turned([[0.98, 0.18], [0.98, 0.34, 1], [0.9, 0.43, 1], [0, 0.43]], 24, { paint: black, at: hat });
  // Lamps: red six-sided housings, hollow in front, blue halves behind.
  const lamp = (rim, seam, end, d, tilt, screws) => {
    // rim: the six corners in front; seam and end: how far along the picture the halves reach.
    const deep = (i) => tilt[i],
      ring = rim.map(([x, y], i) => [x, y, d + deep(i)]),
      F = plane(ring[0], ring[3], ring[1]),
      line = F.flat(rim),
      cx = line.reduce((s, q) => s + q[0], 0) / 6, cy = line.reduce((s, q) => s + q[1], 0) / 6,
      grow = (k) => line.map(([x, y]) => [cx + (x - cx) * k, cy + (y - cy) * k]),
      from = P(...rim[3], d + deep(3)),
      w = P(...seam, d + deep(3) + 1.6).sub(from), long = w.length(), all = P(...end, d + deep(3) + 2.7).distanceTo(from) * (d < 25 ? 1.2 : 1);
    w.normalize();
    const M = F.at.clone(), inv = M.clone().invert(), dir = w.clone().transformDirection(inv); // the way back, seen from the face
    // Walls: a hexagon slab, front rim beveled, then a second one in blue.
    const slab = (k, a, b, o) => t.block([a, b].flatMap((s) => grow(k).map(([x, y]) => V(x + dir.x * s, y + dir.y * s, dir.z * s))), { ...B, at: M, ...o });
    slab(1, long * 0.36, long, { paint: red });
    slab(0.985, long + 0.012, all, { paint: blue });
    // The hollow rim in front.
    const N = 6, put = (k, s, e, n, o) => grow(k).map(([x, y], i) => ({ p: V(x + dir.x * s, y + dir.y * s, dir.z * s), e, n, o, i }));
    const strip = (A, C, o) => {
      for (let i = 0; i < N; i++) {
        const j = (i + 1) % N, q = [A[i], A[j], C[j], C[i]].map((v) => v.p),
          n = V().subVectors(q[1], q[0]).cross(V().subVectors(q[3], q[0])).normalize(),
          v = q.map((p, u) => t.put(p, n, { ...o, at: M }, u < 2 ? A[i].e : C[i].e));
        t.tri(v[0], v[1], v[2]);
        t.tri(v[0], v[2], v[3]);
      }
    };
    const sign = T.ShapeUtils.isClockWise(line.map(([x, y]) => new T.Vector2(x, y))) ? -1 : 1,
      two = (A, C, o) => (sign > 0 ? strip(A, C, o) : strip(C, A, o));
    two(put(1, long * 0.42, 0), put(1, 0.04, 0.35), { paint: red });
    two(put(1, 0.04, 1), put(0.965, 0, 1), { paint: red });
    two(put(0.965, 0, 0.9), put(0.93, -0.002, 0.1), { paint: red });
    two(put(0.93, -0.002, 0), put(0.77, -0.002, 0.1), { paint: red });
    two(put(0.77, -0.002, 1), put(0.735, 0.02, 1), { paint: red });
    two(put(0.735, 0.02, 0.6), put(0.66, 0.17, 0), { paint: amber, wear: 0 });
    // The bottom of the bowl: a plate the lens sits in.
    const c0 = grow(0.67).map(([x, y]) => t.put(V(x + dir.x * 0.16, y + dir.y * 0.16, dir.z * 0.16), V(0, 0, 1), { paint: amber, at: M }, 0));
    for (let i = 1; i < 5; i++) sign > 0 ? t.tri(c0[0], c0[i], c0[i + 1]) : t.tri(c0[0], c0[i + 1], c0[i]);
    const r = Math.min(...line.map(([x, y]) => Math.hypot(x - cx, y - cy)));
    lenses.push({ m: M.clone().multiply(new T.Matrix4().makeTranslation(cx + dir.x * 0.1, cy + dir.y * 0.1, dir.z * 0.1)), r: r * 0.66 });
    for (const [x, y, i, s] of screws) {
      const a = P(...rim[3], d + deep(3)), b = P(...rim[i], d + deep(i)), n = V().subVectors(b, a).cross(w).normalize();
      if (n.dot(V().subVectors(eye, a)) < 0) n.negate();
      const q = P(x, y, 25).sub(eye);
      q.multiplyScalar(V().subVectors(a, eye).dot(n) / q.dot(n)).add(eye);
      bolt(new T.Matrix4().compose(q, new T.Quaternion().setFromUnitVectors(V(0, 1, 0), n), V(1, 1, 1).multiplyScalar(1 / WALKER.size)), s);
    }
  };
  const lenses = [];
  const Y = (x, y) => [1190 + x / 4.875, 105 + y / 4.875],
    tilt = [0.34, 0.15, -0.15, -0.34, -0.15, 0.15],
    low = 4, high = 2; // the side under and over the corner on the right
  lamp([Y(787, 362), Y(880, 172), Y(1090, 150), Y(1204, 326), Y(1090, 540), Y(880, 550)], Y(1350, 343), Y(1512, 363), 23.6, tilt, [[...Y(1256, 430), low, 0.15], [...Y(1245, 253), high, 0.13]]);
  lamp([Y(778, 808), Y(876, 618), Y(1085, 603), Y(1202, 790), Y(1090, 992), Y(876, 998)], Y(1362, 800), Y(1524, 818), 23.6, tilt, [[...Y(1255, 902), low, 0.15], [...Y(1244, 708), high, 0.13]]);
  const X = (x, y) => [1040 + x / 2, 90 + y / 2];
  lamp([X(171, 211), X(201, 137), X(276, 134), X(307, 208), X(272, 285), X(207, 284)], X(345, 212), X(372, 216), 26.6, tilt, [[...X(316, 163), high, 0.13]]);
  lamp([X(173, 380), X(207, 308), X(277, 306), X(307, 379), X(272, 453), X(209, 452)], X(345, 381), X(372, 383), 26.6, tilt, [[...X(316, 330), high, 0.13]]);
  // Black blocks that hold the lamps to the head.
  for (const y of [178, 268]) {
    block(behind([[1350, y - 22, 25.2], [1400, y - 22, 25.6], [1400, y + 22, 25.6], [1350, y + 22, 25.2]], 1.4), { paint: dark });
    block(behind([[1176, y - 18, 27.6], [1212, y - 18, 27.2], [1212, y + 18, 27.2], [1176, y + 18, 27.6]], 1.2), { paint: dark });
  }
  on('key');
  const k = V(...rest.key);
  windKey(t, k.x, k.y, k.z, 0.7, 0.4);

  // ---- front left leg
  const axis = [0.86, -0.1, 0.5]; // the bolts of the knees
  on('thigh0');
  block(pts([[1136, 383, 25.2], [1206, 327, 26.4], [1230, 324.5, 26], [1173, 395, 24.6], [1259, 360, 26], [1208, 409, 24.8], [1212, 424, 25.4], [1256, 372, 26.6], [1146, 402, 25.8], [1218, 338, 27.4]]), { paint: blue });
  on('shin0');
  block(pts([[1140, 392, 25.3], [1170, 398, 25], [1172, 422, 25], [1138, 420, 25.3], [1150, 390, 26.2], [1180, 396, 25.9], [1180, 424, 25.9]]), { paint: dark }); // the black joint
  block(pts([[1117, 409, 25.4], [1148, 416, 25], [1171, 411, 24.8], [1172, 447, 24.8], [1145, 450, 25], [1130, 444, 25.4], [1130, 408, 26.4], [1180, 412, 25.8], [1182, 446, 25.8], [1150, 446, 26.4]]), { paint: red });
  block(pts([[1117, 409, 25.45], [1126, 388, 25.6], [1137, 375, 25.7], [1136, 386, 25.6], [1128, 396, 25.5], [1128, 411, 25.4], [1130, 409, 26.2], [1144, 375, 26.3], [1126, 392, 26.4]]), { paint: red });
  disc([1130, 390, 26.1], axis, 0.64, 0.42, { paint: red }, 8);
  const d0 = disc([1189, 425, 24.9], axis, 0.585, 0.5, { paint: red }, 20);
  bolt(d0.clone().multiply(new T.Matrix4().makeTranslation(0, 0.25, 0)), 0.2);
  block(pts([[1136, 447, 25], [1171, 445, 24.8], [1174, 543, 24.6], [1124, 543, 24.9], [1130, 446, 25.6], [1112, 530, 25.8], [1194, 448, 25.4], [1205, 541, 25.4], [1190, 446, 26.2], [1200, 536, 26.6], [1140, 446, 26.4], [1130, 536, 26.6]]), { paint: blue });
  block(pts([[1124, 543.5, 24.95], [1174, 543.5, 24.65], [1205, 541.5, 25.45], [1200, 540, 26.5], [1134, 540, 26.5], [1186, 562, 24.95], [1208, 558, 25.4], [1138, 560, 25.1], [1200, 556, 26.2], [1140, 556, 26.2]]), { paint: blue });
  on('foot0');
  block(pts([[1140, 545, 24.85], [1184, 545, 24.8], [1184, 570, 24.8], [1140, 570, 24.85], [1150, 545, 26], [1194, 545, 25.9], [1194, 570, 25.9], [1150, 570, 26]]), { paint: black });
  block(pts([[1150, 562, 24.8], [1187, 564, 24.4], [1186, 586, 24.1], [1140, 590, 24.6], [1222, 557, 25.4], [1236, 579, 25.4], [1200, 556, 26.6], [1212, 574, 26.8], [1150, 560, 26.6], [1140, 578, 26.8]]), { paint: blue });
  block(pts([[1130, 592, 24.6], [1187, 586, 24.02], [1239, 580, 25.3], [1212, 575, 27], [1130, 580, 27], [1130, 609, 24.6], [1187, 604.5, 24.05], [1239.5, 598, 25.3], [1212, 588, 27], [1130, 592, 27]]), { paint: black, bevel: 0.025 });
  bolt(facing([1201, 547, 25.2], [0.75, 0.1, 0.65]), 0.24);

  // ---- front right leg
  on('thigh1');
  block(pts([[1368.5, 323, 25.2], [1341.5, 354, 25.4], [1400, 332, 25.6], [1377.5, 404, 23.4], [1367, 430, 23.9], [1411, 393, 23.2], [1437, 401, 23.8], [1352, 340, 25.1], [1380, 432, 24.8], [1424, 428, 24.8], [1356, 352, 26.6], [1396, 340, 26.8]]), { paint: blue });
  on('shin1');
  block(pts([[1378, 408, 23.6], [1410, 400, 23.5], [1412, 430, 23.5], [1378, 432, 23.6], [1384, 404, 24.6], [1428, 402, 24.6], [1428, 432, 24.6], [1384, 432, 24.6]]), { paint: dark });
  {
    // The clamp: an arrow bent around the knee.
    const F = plane([1370, 440, 23.7], [1450, 440, 22.85], [1410, 480, 23.1]),
      line = F.flat([[1367, 441], [1370, 431], [1382, 429], [1396, 422], [1409, 408], [1421, 391.5], [1457, 428], [1453, 442], [1442, 464], [1438, 452], [1410, 442], [1390, 456], [1376, 468]]);
    t.plate(line, -0.5, 0.0, { paint: red, at: F.at, bevel: 0.05, band: 0.05 });
  }
  block(pts([[1406, 438, 22.75], [1440.5, 449, 22.75], [1454, 533, 22.4], [1393, 531.5, 22.4], [1380.5, 463, 23.4], [1361, 539, 23.3], [1444, 444, 24], [1456, 528, 24], [1392, 446, 24.3], [1372, 530, 24.5], [1440, 526, 24.8]]), { paint: blue });
  block(pts([[1393, 532, 22.42], [1454, 533.5, 22.42], [1457, 558, 22.7], [1361, 539.5, 23.32], [1368, 569, 23.2], [1384, 566, 22.8], [1444, 560, 22.72], [1456, 550, 24], [1376, 556, 24.4]]), { paint: blue });
  bolt(facing([1422.5, 448, 22.72], [0.05, 0.12, 1]), 0.2, { paint: paper });
  on('foot1');
  block(pts([[1400, 545, 22.5], [1438, 544, 22.5], [1444, 566, 22.4], [1392, 568, 22.4], [1400, 545, 23.4], [1438, 545, 23.4], [1444, 562, 23.4], [1392, 564, 23.4]]), { paint: black });
  block(pts([[1383.5, 564, 22.2], [1458.5, 559.5, 22.2], [1478, 581, 21.85], [1374.5, 590, 21.85], [1361, 574, 23], [1352, 593, 22.9], [1450, 556, 24], [1476, 570, 24.4], [1372, 568, 24.4], [1360, 584, 24.4]]), { paint: blue });
  block(pts([[1378, 588.5, 21.83], [1482, 582, 21.83], [1488, 596, 21.7], [1374, 603, 21.7], [1384, 586, 22.4], [1480, 580, 22.4], [1486, 594, 22.4], [1382, 600, 22.4]]), { paint: yellow, bevel: 0.022 });
  block(pts([[1350.5, 595, 23], [1374.5, 604, 21.7], [1489, 597, 21.7], [1350.5, 613, 23], [1376, 623.5, 21.72], [1489.5, 618.5, 21.95], [1484, 586, 24.4], [1360, 588, 24.6], [1484, 602, 24.4], [1360, 604, 24.6]]), { paint: black, bevel: 0.025 });
  bolt(facing([1366, 553, 23.0], [-0.8, 0, 0.6]), 0.2);
  bolt(facing([1457, 544, 22.9], [0.95, 0, 0.3]), 0.14);

  // ---- back left leg
  on('thigh2');
  block(pts([[1231, 411, 31.6], [1264.5, 372, 30.2], [1280, 376, 29.8], [1300, 377, 30.2], [1261.6, 422, 31.2], [1272, 418, 32], [1240, 404, 32.4], [1296, 384, 31.4]]), { paint: blue });
  on('shin2');
  block(pts([[1230, 412, 31.6], [1262, 418, 31.3], [1262, 440, 31.3], [1230, 434, 31.6], [1236, 412, 32.6], [1266, 418, 32.4], [1266, 440, 32.4], [1236, 436, 32.6]]), { paint: dark });
  block(pts([[1217, 428, 31.7], [1236, 434, 31.4], [1258, 438, 31.2], [1256, 449, 31.2], [1222, 443, 31.6], [1226, 430, 32.8], [1266, 438, 32.6], [1264, 448, 32.6], [1230, 442, 32.8]]), { paint: red });
  disc([1224, 424, 32.0], axis, 0.52, 0.4, { paint: red }, 8);
  const d2 = disc([1265, 435, 31.3], axis, 0.55, 0.42, { paint: red }, 16);
  bolt(d2.clone().multiply(new T.Matrix4().makeTranslation(0, 0.21, 0)), 0.18);
  block(pts([[1219, 444, 31.8], [1253, 446, 31.4], [1266, 450, 32], [1242.7, 521, 31.6], [1203, 508, 32.2], [1266, 517, 32.6], [1226, 444, 33.2], [1262, 446, 33.2], [1212, 508, 33.8], [1260, 512, 33.8]]), { paint: blue });
  on('foot2');
  block(pts([[1206, 512, 32.2], [1244, 520, 31.8], [1264, 517, 32.4], [1264, 532, 32.4], [1244, 534, 31.8], [1206, 528, 32.2], [1212, 510, 33.6], [1260, 512, 33.6]]), { paint: black });
  block(pts([[1202, 527, 32.4], [1244, 530, 31.6], [1269, 527, 32.4], [1277.6, 545, 32.2], [1246, 551, 31], [1200, 546, 32], [1210, 524, 34.4], [1262, 524, 34.4], [1206, 540, 34.6], [1270, 540, 34.6]]), { paint: blue });
  block(pts([[1198, 546, 32], [1246, 551, 31], [1278.5, 545, 32.2], [1278.5, 558.5, 32.2], [1246, 564, 31], [1198, 559, 32], [1206, 540, 34.6], [1270, 540, 34.6], [1206, 551, 34.6], [1270, 551, 34.6]]), { paint: black, bevel: 0.025 });

  // ---- back right leg
  on('thigh3');
  block(pts([[1433, 326, 27.6], [1497, 365, 29], [1472, 390, 28.4], [1413.5, 352, 27.2], [1416, 374, 27.6], [1460, 414, 28.8], [1440, 332, 28.8], [1498, 376, 30], [1420, 372, 28.8], [1474, 414, 30]]), { paint: blue });
  on('shin3');
  block(pts([[1462, 410, 28.9], [1488, 392, 28.8], [1492, 424, 28.8], [1474, 432, 28.9], [1470, 408, 29.8], [1496, 392, 29.8], [1496, 426, 29.8], [1476, 432, 29.8]]), { paint: dark });
  block(pts([[1459, 418, 28.95], [1462, 412, 28.9], [1474, 428, 28.7], [1470, 433, 28.7], [1462, 416, 29.8], [1476, 428, 29.8]]), { paint: red });
  disc([1512, 392, 30], [0.62, -0.05, 0.78], 0.66, 0.5, { paint: red }, 8);
  const d3 = disc([1499, 397.5, 28.7], [0.42, -0.05, 0.9], 0.62, 0.5, { paint: red }, 20);
  bolt(d3.clone().multiply(new T.Matrix4().makeTranslation(0, 0.25, 0)), 0.2);
  block(pts([[1472, 431, 29], [1512, 414, 28.6], [1520, 414, 28.8], [1541, 492, 28.8], [1546, 512, 29], [1512, 513, 28.4], [1477, 514, 29], [1490, 531, 29], [1484, 424, 30.2], [1524, 418, 30.2], [1490, 526, 30.8], [1552, 512, 30.8]]), { paint: blue });
  on('foot3');
  block(pts([[1504, 515, 29.2], [1546, 512, 29.2], [1546, 536, 29.2], [1504, 536, 29.2], [1504, 515, 30.4], [1546, 512, 30.4], [1546, 534, 30.4], [1504, 534, 30.4]]), { paint: black });
  block(pts([[1480, 533, 29.6], [1552, 528, 29.2], [1562, 552, 28.6], [1473.5, 553, 29], [1486, 530, 31.4], [1556, 528, 31.4], [1480, 546, 31.6], [1564, 546, 31.6]]), { paint: blue });
  block(pts([[1482, 533, 29.45], [1499, 532.5, 29.35], [1497.5, 553, 28.75], [1474.5, 553.4, 28.85], [1484, 534, 30], [1499, 533, 30], [1497, 551, 30], [1478, 551, 30]]), { paint: paint('#dcae3c'), bevel: 0.02 });
  block(pts([[1469, 555, 28.9], [1566, 554, 28.5], [1566, 570, 28.5], [1470, 571, 28.9], [1478, 548, 31.6], [1566, 548, 31.6], [1478, 561, 31.6], [1566, 560, 31.6]]), { paint: black, bevel: 0.025 });

  return { t, rest, id, legs, lenses, tall: 6.1, wide: 2.3, chest: 3.6 };
}
