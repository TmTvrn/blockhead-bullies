// The fortress wall with its gate and hall, the two platforms, and all bulbs. Numbers are pixels of scene D.
import * as T from 'three';
import { BOMB_Y, SAW_Y, WALL_Y, ray, spot } from './place.js';
import { BRASS, FLAME, Frame, RED, Works, between, front, row, slant } from './walls-kit.js';
import { brass, bulbs, halos, steel } from './walls-paint.js';

const V = (x, y, z) => new T.Vector3(x, y, z);

function mainWall(w) {
  const F = front(33.6),
    foot = true;
  // Lintel and right strap of the gate, in one piece.
  w.plate(F, [[925, 309], [965, 309], [976, 336], [1174, 338], [1180, 700], [1129, 700], [1121, 396], [1108, 379], [973, 379], [962, 393], [936, 393], [925, 382], [690, 398], [690, 350], [925, 340]], {
    t: 0.45, foot,
    holes: [[899, 357, 9], [991, 355, 9], [1037, 355, 9], [1081, 356, 9], [1126, 356, 9], [842, 363, 9], [790, 367, 9], [740, 371, 9], [1142, 389, 8], [1143, 425, 8], [1144, 463, 8], [1145, 501, 8], [1146, 540, 8], [1150, 641, 8], [1152, 683, 8]],
  });
  w.bolt(F, 948, 368, 14).bolt(F, 947, 323, 8.5).bolt(F, 1148, 592, 7.5).bolt(F, 914, 338, 6);
  w.plate(F, [[1126, 583], [1172, 583], [1178, 700], [1131, 700]], { lift: 0.06, t: 0.3, deep: 0.05, foot, holes: [[1150, 641, 8], [1152, 683, 8]], b: 0.04, tone: 0.95 });
  w.bolt(F, 1148, 592, 7.5, 0.06);
  // Red braces under the lintel.
  w.plate(F, [[996, 384], [1052, 384], [1121, 456], [1121, 498], [1024, 409], [996, 404]], { kind: RED, lift: -0.3, t: 0.7, holes: [[1039, 400, 5.5], [1067, 423, 8], [1094, 449, 8], [1111, 467, 4]] });
  w.plate(F, [[974, 384], [993, 384], [993, 405], [974, 403]], { kind: RED, lift: -0.2, t: 0.6, holes: [[984, 394, 3]] });
  w.plate(F, [[909, 386], [908, 408], [892, 414], [832, 466], [822, 446], [872, 390]], { kind: RED, lift: -0.3, t: 0.7, tone: 0.8, holes: [[876, 403, 6], [852, 427, 6]] });
  w.plate(F, [[911, 390], [972, 388], [972, 410], [911, 414]], { kind: RED, lift: -0.7, t: 1, tone: 0.55 });
  // Pillar of bulbs right of the gate.
  w.plate(F, [[1168, 380], [1214, 380], [1226, 700], [1182, 700]], { lift: 0.12, t: 1, foot });
  w.plate(F, [[1177, 543], [1216, 543], [1220, 548], [1227, 700], [1184, 700]], { lift: 0.3, t: 0.6, deep: 0.15, foot, holes: [[1198, 583, 8], [1201, 635, 8.5], [1203, 680, 8]] });
  w.plate(F, [[1165, 334], [1203, 334], [1216, 346], [1217, 378], [1210, 384], [1172, 386], [1166, 380]], { lift: 0.4, t: 1.6, b: 0.1 });
  w.bolt(F, 1181, 355, 13, 0.4);
  for (const [x, y] of [[1191, 406], [1192, 445], [1194, 483], [1197, 520]]) w.bulb(F, x, y, 11, 0.12);
  // Pillar of bulbs on the left, and the strap beside it.
  w.plate(F, [[600, 380], [643, 380], [630, 700], [571, 700]], { lift: 0.12, t: 1, foot });
  w.plate(F, [[592, 540], [632, 540], [622, 700], [574, 700]], { lift: 0.3, t: 0.6, deep: 0.15, foot, holes: [[606, 583, 8], [602, 635, 8]] });
  w.plate(F, [[594, 351], [600, 345], [644, 345], [650, 351], [648, 384], [592, 387]], { lift: 0.4, t: 1.8, b: 0.1, deep: 0.25, holes: [[634, 362, 5.5]] });
  w.bolt(F, 607, 362, 11, 0.4);
  for (const [x, y] of [[620, 406], [617, 442], [615, 478], [611, 515]]) w.bulb(F, x, y, 11, 0.12);
  w.plate(F, [[652, 346], [699, 346], [672, 700], [632, 700]], { t: 1, foot, holes: [[677, 391, 7.5], [673, 425, 7.5], [669, 461, 7.5], [665, 497, 7.5], [660, 535, 7.5], [655, 577, 7.5], [650, 622, 7.5]] });
  // Between strap and gate: a dim wall of posts behind the falling pieces.
  const D = front(35);
  w.plate(D, [[660, 392], [832, 392], [832, 700], [640, 700]], { foot, shade: 0.6, tone: 0.5, dark: 0.3, t: 0.2 });
  w.plate(D, [[716, 392], [752, 392], [744, 700], [702, 700]], { foot, lift: 0.6, tone: 0.9 });
  w.plate(F, [[806, 380], [842, 380], [842, 700], [800, 700]], { foot, lift: -0.2, t: 2, tone: 0.8 });
  w.plate(D, [[842, 392], [872, 392], [872, 700], [842, 700]], { foot, lift: 0.5, t: 2, tone: 0.7, shade: 0.3 });
  // The deck, all along the top.
  const x = (px) => ray(px, 340, 33.6).x;
  w.top([[x(592), -44], [x(1222) + 7, -44], [x(1222) + 7, -34.3], [x(1220), -34.3], [x(1220), -34.08], [x(592), -34.08]], WALL_Y - 0.02, { b: 0.05, t: 0.6 });
}
function rightBay(w) {
  const G = front(34.3),
    foot = true;
  w.plate(G, [[1212, 380], [1396, 380], [1424, 700], [1222, 700]], { lift: -2.2, foot, shade: 0.85, tone: 0.35, dark: 0.45, t: 0.1 });
  w.plate(G, [[1214, 349], [1222, 347], [1398, 345], [1398, 381], [1218, 391]], { t: 2.4, holes: [[1225, 371, 7], [1259, 370, 7.5], [1299, 367, 8], [1338, 365, 7.5]] });
  w.plate(G, [[1359, 345], [1393, 344], [1396, 348], [1397, 379], [1361, 381]], { lift: 0.18, t: 0.7 });
  w.bolt(G, 1376, 362, 8.5, 0.18);
  w.plate(G, [[1362, 380], [1396, 379], [1425, 700], [1382, 700]], { t: 1.2, foot, holes: [[1379, 395, 5.5], [1383, 427, 6.5], [1387, 463, 6.5], [1391, 501, 6.5], [1394, 540, 7], [1398, 581, 7], [1403, 621, 7]] });
  w.plate(G, [[1213, 386], [1229, 386], [1240, 700], [1220, 700]], { t: 1.2, foot, tone: 0.9 });
  w.bar(G, [1240, 393], [1385, 548], 24, { lift: -0.75, t: 0.35, r: 5, holesAt: [0.07, 0.21, 0.3, 0.52, 0.66, 0.8, 0.93], tone: 0.95 });
  w.bar(G, [1362, 386], [1226, 542], 24, { lift: -0.5, t: 0.35, r: 5, holesAt: [0.11, 0.26, 0.38, 0.59, 0.72, 0.88], tone: 0.95 });
  w.plate(G, [[1299, 440], [1318, 456], [1299, 477], [1279, 457]], { lift: -0.4, t: 0.3, deep: 0.08, holes: [[1299, 457, 5.5]] });
  for (const px of [1265, 1335]) w.plate(G, [[px - 9, 380], [px + 9, 380], [px + 18, 700], [px - 4, 700]], { lift: -1.8, foot, tone: 0.5, shade: 0.6 });
  // The round tower.
  const c = ray(1418, 360, 37),
    N = 12,
    ring = (R, y0, y1, o, each) => {
      const half = R * Math.tan(Math.PI / N),
        lx = R / Math.cos(Math.PI / N);
      for (let i = -3; i <= 4; i++) {
        const a = (i / N) * 2 * Math.PI - 0.38,
          n = V(Math.sin(a), 0, Math.cos(a)),
          Q = new Frame(V(c.x, 0, c.z).addScaledVector(n, R), n);
        w.plate(Q, [[-half, y0], [half, y0], [half, y1], [-half, y1]], { raw: true, t: 0.3, ...o, holes: o.r ? [[0, (y0 + y1) / 2 + 0.15, o.r]] : [] });
        each?.(Q, half, i);
      }
      return Array.from({ length: N }, (_, i) => {
        const a = ((i + 0.5) / N) * 2 * Math.PI - 0.38;
        return [c.x + Math.sin(a) * lx, c.z + Math.cos(a) * lx];
      });
    },
    y = (row) => ray(1420, row, 35.2).y;
  w.top(ring(2.45, y(418), WALL_Y, { r: 0.27, b: 0.1, tone: 0.75 }), WALL_Y - 0.01, { b: 0.08 });
  ring(2.55, y(433), y(416), { b: 0.09, tone: 0.9 });
  ring(2.05, -9, y(410), { tone: 0.58, shade: 0.3 }, (Q, half, i) => {
    w.plate(Q, [[-half - 0.12, -9], [-half + 0.12, -9], [-half + 0.12, y(410)], [-half - 0.12, y(410)]], { raw: true, lift: 0.1, t: 0.3, b: 0.05 });
    if (i === 1) for (const k of [430, 470, 511, 549]) {
      const v = y(k) - 0.25;
      w.bulbs.push(Q.matrix(0, v, 0, 0.3));
      w.halo(Q.at(0, v, 0.1), 1.2, 1.2, 0.2);
    }
  });
  // A ledge that runs off to the right.
  const E = front(36);
  w.plate(E, [[1478, 577], [1640, 572], [1640, 612], [1480, 612]], { t: 3, holes: [[1496, 592, 6], [1524, 591, 6], [1552, 590, 6]], b: 0.1 });
  w.plate(E, [[1482, 612], [1640, 612], [1650, 700], [1488, 700]], { lift: -0.5, foot, tone: 0.7, shade: 0.3 });
}
function leftBay(w) {
  const y = WALL_Y - 0.6,
    F = slant([437, 401], [592, 375], y),
    foot = true;
  w.plate(F, [[437, 401], [604, 373], [604, 409], [437, 436]], { t: 2.5, tone: 0.72, holes: [[478, 407, 5.5], [503, 403, 7], [532, 399, 7.5], [563, 395, 7.5], [589, 391, 6]] });
  w.plate(F, [[435, 405], [441, 399], [472, 393], [473, 430], [437, 437]], { lift: 0.25, t: 2.8, b: 0.1 });
  w.bolt(F, 456, 412, 9, 0.25);
  w.plate(F, [[442, 430], [471, 426], [452, 640], [412, 640]], { t: 1.2, foot, holes: [[454, 446, 5], [450, 478, 6], [446, 510, 6.5], [441, 545, 6.5], [436, 583, 6.5]] });
  w.plate(F, [[448, 430], [604, 402], [590, 650], [425, 650]], { lift: -2, foot, shade: 0.85, tone: 0.35, dark: 0.45, t: 0.1 });
  w.bar(F, [478, 432], [590, 577], 22, { lift: -0.8, t: 0.35, r: 4.6, holesAt: [0.08, 0.23, 0.36, 0.65, 0.79, 0.92], tone: 0.95 });
  w.bar(F, [588, 424], [465, 560], 22, { lift: -0.55, t: 0.35, r: 4.6, holesAt: [0.1, 0.24, 0.63, 0.8, 0.93], tone: 0.95 });
  w.bolt(F, 527, 489, 5, -0.55);
  const z = (px) => spot(px, 390, y);
  w.top([[F.o.x - 0.1, F.o.z], [z(604).x + 1, F.o.z + (z(604).z - F.o.z)], [z(604).x + 1, -44], [F.o.x - 0.1, -44]], y - 0.02);

  // The stepped tower at the far left.
  const Q = slant([325, 463], [435, 447], 14.2);
  w.plate(Q, [[325, 463], [438, 446], [438, 478], [325, 495]], { t: 1, holes: [[363, 466, 4], [382, 463, 5.5], [404, 460, 5]] });
  w.plate(Q, [[322, 467], [329, 461], [352, 457], [353, 488], [324, 497]], { lift: 0.25, t: 3, b: 0.1 });
  w.bolt(Q, 345, 469, 5.5, 0.25).bolt(Q, 423, 461, 5.5, 0.05);
  w.plate(Q, [[331, 490], [361, 485], [336, 640], [298, 640]], { t: 1.2, foot, holes: [[340, 512, 5], [333, 548, 5.5]] });
  w.plate(Q, [[407, 480], [440, 474], [415, 640], [380, 640]], { t: 1.2, foot, holes: [[421, 497, 4.5], [418, 520, 4.5]] });
  w.plate(Q, [[340, 480], [445, 465], [420, 650], [310, 650]], { lift: -1.8, foot, shade: 0.7, tone: 0.45, t: 0.1 });
  w.plate(Q, [[388, 494], [410, 491], [392, 640], [366, 640]], { lift: -1.2, foot, tone: 0.8, shade: 0.3 });
  w.bulb(Q, 396, 522, 8, -1.2);
  w.plate(Q, [[366, 488], [380, 486], [350, 640], [336, 640]], { lift: -1.2, foot, tone: 0.6, shade: 0.4 });
  w.plate(Q, [[352, 577], [440, 572], [430, 720], [330, 720]], { lift: 1.6, t: 2.4, foot, b: 0.1, holes: [[372, 592, 4], [398, 590, 4]], tone: 0.9 });
  // Terraces going down to the left.
  const A = slant([204, 553], [318, 545], 10.4);
  w.plate(A, [[270, 541], [330, 535], [318, 640], [250, 640]], { lift: 0.4, t: 3, foot, b: 0.12, tone: 0.9, holes: [[287, 551, 3.5], [309, 548, 3.5]] });
  w.plate(A, [[198, 560], [274, 553], [274, 583], [198, 590]], { t: 4, b: 0.12, tone: 0.9 });
  w.plate(A, [[202, 585], [280, 580], [262, 660], [176, 660]], { lift: -0.3, t: 3, foot, tone: 0.75 });
  w.top([[A.o.x - 0.15, A.o.z - 0.05], [A.o.x + 3, A.o.z + 1], [A.o.x + 3, A.o.z - 5], [A.o.x - 0.15, A.o.z - 5]], 10.1);
}
function hall(w) {
  // The right wall runs obliquely into the depth; on the left, pilasters step in one behind the other.
  const top = 15.9,
    dark = 0.6,
    W = between(V(14.6, 0, -53), V(11.25, 0, -34.2)),
    long = Math.hypot(3.35, 18.8),
    raw = true;
  w.plate(W, [[0, 0], [long, 0], [long, top], [0, top]], { raw, dark, tone: 0.8, shade: 0.4 });
  for (const [u, k] of [[long - 6.2, 0.35], [long - 8.6, 0.45], [long - 11, 0.35], [long - 14.5, 0.4]])
    w.plate(W, [[u - k, 0], [u + k, 0], [u + k, top], [u - k, top]], { raw, lift: 0.35, t: 0.4, dark, shade: 0.3 });
  const lampU = W.on([1110, 580])[0];
  w.plate(W, [[lampU - 0.55, 0], [lampU + 0.55, 0], [lampU + 0.55, top], [lampU - 0.55, top]], { raw, lift: 0.15, t: 0.3, dark: 0.3, shade: 0.3 });
  for (const py of [503, 531, 560, 589, 617, 643]) {
    const v = W.on([1110, py], 0.2)[1];
    w.bulbs.push(W.matrix(lampU, v, 0.15, 0.27));
    w.halo(W.at(lampU, v, 0.3), 0.8, 0.8, 0.09);
  }
  const slit = (F, x, y0, y1, lift) => w.plate(F, [[x - 1.3, y0], [x + 1.3, y0], [x + 1.3, y1], [x - 1.3, y1]], { kind: FLAME, lift, top, tone: 0.8, t: 0.1, b: 0.02, band: 0.02 }).halo(F.at(...F.on([x, (y0 + y1) / 2], lift + 0.1), lift + 0.1), 0.5, 0.9, 0.08);
  const col = (d, x0, x1, tone) => {
    const F = front(d);
    w.plate(F, [[x0, 340], [x1, 340], [x1, 720], [x0, 720]], { t: 3, top, dark, tone, shade: 0.35, b: 0.09 });
    return F;
  };
  let F = col(36.5, 866, 893, 0.6);
  F = col(38.5, 890, 920, 0.95);
  for (const y of [459, 486.5, 513.5, 541, 568.5]) w.bulb(F, 906, y, 7, 0);
  col(41, 919, 934, 0.55);
  F = col(43, 930, 962, 0.75);
  slit(F, 955, 450, 473, 0.02);
  col(46, 960, 974, 0.55);
  F = col(48, 970, 988, 0.75);
  slit(F, 977, 535, 563, 0.02);
  for (const [x, a, b] of [[1055, 452, 471], [1056, 534, 582], [1055, 657, 662], [1067, 653, 660]]) slit(W, x, a, b, 0.5);
  const B = front(53);
  slit(front(44), 970, 629, 634, 0);
  slit(front(47.9), 984, 634, 640, 0);
  // Pointed arches, one inside the other, and the little lit door.
  const arch = (d, half, tip, base, wide, o) => {
    const Q = front(d),
      c = 1024;
    w.plate(Q, [[c - half - wide, 720], [c - half - wide, base - wide * 0.4], [c, tip - wide * 1.5], [c + half + wide, base - wide * 0.4], [c + half + wide, 720], [c + half, 720], [c + half, base], [c, tip], [c - half, base], [c - half, 720]], { t: 0.8, dark, shade: 0.2, ...o });
  };
  arch(52, 17, 603, 622, 8, { tone: 1.1 });
  arch(50.5, 25, 588, 611, 8, { tone: 0.9 });
  arch(49, 34, 566, 596, 9, { tone: 0.7 });
  w.plate(B, [[950, 340], [1080, 340], [1080, 720], [950, 720]], { top, dark: 0.75, tone: 0.5, shade: 0.4 });
  w.plate(front(52.6), [[1007, 700], [1007, 618], [1024, 600], [1041, 618], [1041, 700]], { kind: FLAME, t: 0.1, b: 0.01, band: 0.02, tone: 0.55 });
  w.plate(between(V(3, 0, -35.5), V(9.4, 0, -53.2)), [[0, 0], [19, 0], [19, top], [0, top]], { raw, dark: 0.75, tone: 0.5, shade: 0.4 });
  // Beams under the ceiling, floor and steps.
  for (const [d, y] of [[34.9, 405], [37, 421], [40, 437], [45, 441]]) {
    const Q = front(d);
    w.plate(Q, [[850, y - 34], [1125, y - 34], [1125, y], [850, y + 5]], { t: 1.2, top, dark, tone: 0.55, shade: 0.5 });
  }
  const Y = ray(1000, 683, 33).y,
    x = (px, d) => ray(px, 690, d).x;
  w.box(x(938, 33), x(1126, 33), -9, Y, -53, -33, { tone: 0.6, b: 0.1 });
  w.box(x(862, 32), x(948, 32), -9, ray(900, 697, 32).y, -36, -32, { tone: 0.8, b: 0.1 });
  w.top([[x(1126, 33) - 0.1, -53], [15.5, -53], [15.5, -34.3], [x(1126, 33) - 0.1, -34.3]], Y - 0.01, { tone: 0.6 });
  w.top([[2.8, -53], [x(938, 33) + 0.1, -53], [x(938, 33) + 0.1, -35.9], [2.8, -35.9]], Y - 0.01, { tone: 0.6 });
  w.plate(new Frame(V(0, 15.75, 0), V(0, -1, 0), V(1, 0, 0)), [[2.8, -53.2], [15.5, -53.2], [15.5, -34.6], [2.8, -34.6]], { raw, t: 0.05, dark: 0.8, tone: 0.5, shade: 0.7 });
  w.top([[2.4, -53.8], [15.8, -53.8], [15.8, -43.9], [2.4, -43.9]], WALL_Y - 0.02, { t: 0.4 });
  return { Y, x0: x(938, 33), x1: x(1126, 33) };
}
function platforms(w) {
  const S = front(26.2),
    B = front(23.2),
    foot = true;
  // Saw's platform.
  w.plate(S, [[377, 709], [655, 708], [657, 745], [377, 745]], { t: 1.2, tone: 0.72, holes: [[501, 726, 5.5], [562, 727, 5.5], [601, 727, 5.5], [633, 727, 5]] });
  w.plate(S, [[350, 714], [356, 709], [381, 708], [381, 747], [349, 747]], { lift: 0.14, t: 1.4, b: 0.08 });
  w.bolt(S, 369, 727, 6, 0.14).bolt(S, 559, 756, 6, -0.05);
  for (const [x, y, r] of [[408, 727, 5.6], [437.5, 725.5, 7.6], [471, 726, 6.6], [531.5, 726, 7.6]]) w.bulb(S, x, y, r, 0);
  w.plate(S, [[353, 744], [386, 744], [378, 876], [343, 876]], { lift: -0.1, t: 1, foot, holes: [[367, 780, 5.5], [365, 822, 5.5]] });
  w.plate(S, [[543, 744], [580, 744], [576, 876], [536, 876]], { lift: -0.1, t: 1, foot, holes: [[559, 792, 6], [557, 830, 6]] });
  w.plate(S, [[620, 744], [652, 744], [650, 876], [616, 876]], { lift: -0.1, t: 1, foot });
  w.plate(S, [[352, 740], [655, 740], [655, 876], [345, 876]], { lift: -3, t: 0.2, foot, tone: 0.45, shade: 0.8 });
  w.bar(S, [404, 738], [522, 872], 21, { kind: RED, lift: -0.45, t: 0.35, r: 4.3, holesAt: [0.16, 0.3, 0.43, 0.68, 0.84] });
  w.bar(S, [534, 738], [408, 872], 21, { kind: RED, lift: -0.25, t: 0.35, r: 4.3, holesAt: [0.16, 0.3, 0.43, 0.68, 0.84] });
  w.bolt(S, 466, 808, 4.5, -0.25);
  // Bomb's platform.
  w.plate(B, [[1072, 723], [1400, 723], [1400, 770], [1072, 770]], { t: 1.4, b: 0.06, seg: 20, tone: 0.78, holes: [[1088, 751, 5.5], [1308, 750, 7.5], [1388, 751, 4.5]] });
  w.plate(B, [[1018, 731], [1022, 726], [1068, 725], [1072, 730], [1072, 876], [1014, 876]], { lift: 0.3, t: 1.6, b: 0.08, foot, seg: 20, holes: [[1041, 800, 9], [1040, 843, 9]] });
  w.plate(B, [[1025, 718], [1029, 715], [1067, 715], [1070, 718], [1070, 726], [1025, 726]], { kind: BRASS, lift: 0.2, t: 1.2, b: 0.05, band: 0.04 });
  w.plate(B, [[1397, 724], [1460, 724], [1467, 733], [1467, 771], [1398, 771]], { lift: 0.14, t: 1.6, b: 0.08, deep: 0.12, holes: [[1453, 750, 4]] });
  w.bolt(B, 1041, 751, 13.5, 0.3).bolt(B, 1097, 786, 7.5, -0.2).bolt(B, 1421, 750, 9, 0.14).bolt(B, 1428, 785, 7.5, -0.05);
  for (const [x, y, r] of [[1122, 752, 8.6], [1169.5, 749, 11], [1217.5, 749.5, 10.4], [1263.5, 749, 10.4], [1353.5, 749, 10.6]]) w.bulb(B, x, y, r, 0);
  w.plate(B, [[1076, 768], [1120, 768], [1118, 876], [1076, 876]], { lift: -0.2, t: 1, foot, holes: [[1097, 831, 7.5], [1097, 868, 7]] });
  w.plate(B, [[1400, 770], [1453, 770], [1466, 876], [1412, 876]], { lift: -0.05, t: 1.2, foot, seg: 20, holes: [[1431, 822, 8.5], [1435, 863, 8.5]] });
  for (const [a, b] of [[1130, 1155], [1362, 1386]]) w.plate(B, [[a, 765], [b, 765], [b + 1, 876], [a, 876]], { lift: -2, foot, tone: 0.6, shade: 0.45, holes: row((a + b) / 2, 795, (a + b) / 2, 865, 3, 4) });
  w.plate(B, [[1076, 762], [1455, 762], [1465, 876], [1074, 876]], { lift: -3.2, t: 0.2, foot, tone: 0.45, shade: 0.8 });
  w.bar(B, [1158, 762], [1292, 886], 33, { kind: RED, lift: -0.8, t: 0.4, r: 6.5, holesAt: [0.21, 0.4, 0.61, 0.82], seg: 20 });
  w.bar(B, [1356, 762], [1216, 886], 33, { kind: RED, lift: -0.45, t: 0.4, r: 6.5, holesAt: [0.21, 0.42, 0.86], seg: 20 });
  w.bolt(B, 1258, 860, 6.5, -0.45);
  // The piece at the right edge, and the small ones in front of the gate.
  const E = front(28),
    M = front(30);
  w.plate(E, [[1460, 739], [1660, 739], [1660, 778], [1460, 778]], { t: 3, holes: [[1562, 760, 5]] });
  w.bulb(E, 1478, 760, 5.6, 0).bulb(E, 1519, 760, 6.4, 0).bulb(E, 1600, 760, 6.4, 0);
  w.bar(E, [1484, 772], [1575, 872], 20, { kind: RED, lift: -0.4, t: 0.35, r: 4.5, n: 5 });
  w.bar(E, [1625, 772], [1530, 872], 20, { kind: RED, lift: -0.2, t: 0.35, r: 4.5, n: 5 });
  w.plate(E, [[1464, 774], [1490, 774], [1494, 876], [1466, 876]], { foot, lift: -1.4, tone: 0.8 });
  w.plate(E, [[1460, 770], [1660, 770], [1660, 876], [1460, 876]], { foot, lift: -2.8, tone: 0.5, shade: 0.7 });
  w.plate(M, [[815, 735], [896, 734], [900, 738], [900, 756], [815, 760]], { t: 3 });
  w.bolt(M, 891, 744, 5).bolt(M, 866, 747, 2.6);
  w.plate(M, [[860, 756], [896, 756], [892, 876], [864, 876]], { foot, lift: -0.4, tone: 0.8, holes: row(878, 780, 878, 850, 3, 4.5) });
  // Tops.
  const x = (px, py, d) => ray(px, py, d).x;
  const T1 = [x(350, 709, 26.2), x(656, 709, 26.2), -30, -26.2],
    T2 = [x(1019, 724, 23.2), x(1466, 724, 23.2), -28, -23.2],
    T3 = [x(1460, 740, 28), x(1660, 740, 28), -31, -28],
    T4 = [x(815, 735, 30), x(900, 735, 30), -33, -30];
  const slab = ([a, b, z0, z1], y) => w.top([[a, z0], [b, z0], [b, z1 - 0.03], [a, z1 - 0.03]], y - 0.01, { b: 0.05 });
  const Y3 = ray(1500, 739, 28).y,
    Y4 = ray(860, 735, 30).y;
  slab(T1, SAW_Y);
  slab(T2, BOMB_Y);
  slab(T3, Y3);
  slab(T4, Y4);
  return [[T1, SAW_Y], [T2, BOMB_Y], [T3, Y3], [T4, Y4]];
}

export function makeWalls({ mist }) {
  const root = new T.Group(),
    clock = { value: 0 },
    w = new Works();
  mainWall(w);
  rightBay(w);
  leftBay(w);
  const inside = hall(w),
    tops = platforms(w),
    a = (px, py, d) => ray(px, py, d).add(V(0, 0, 0.5)),
    lamps = [
      [a(1191, 406, 33.4), a(1197, 520, 33.4), 1.5, 0.32],
      [a(620, 406, 33.4), a(611, 515, 33.4), 1.5, 0.32],
      [a(906, 459, 38.4), a(906, 568, 38.4), 2, 0.3],
      [a(1100, 503, 36.8), a(1100, 643, 36.8), 1.2, 0.05],
      [a(1470, 432, 35.3), a(1484, 548, 35.3), 1.5, 0.3],
      [a(396, 522, 38), a(394, 530, 38), 2, 0.3],
      [a(408, 727, 26), a(531, 727, 26), 0.8, 0.13],
      [a(1122, 750, 23), a(1353, 750, 23), 0.8, 0.13],
      [a(1478, 760, 27.8), a(1600, 760, 27.8), 0.8, 0.13],
      [a(1024, 650, 47), a(1024, 672, 40), 7, 0.05],
      [a(1000, 420, 44), a(1000, 640, 40), 6, 0.06],
    ];
  // Glow of the hall: the door, the haze in front of it, the lit steps.
  w.halo(a(1024, 676, 51), 3, 2, 0.06);
  w.halo(a(1024, 672, 47), 6, 2.5, 0.03);
  w.halo(a(985, 660, 36), 9, 4, 0.05, [1, 0.5, 0.2]);
  const wall = new T.Mesh(w.geometry(), steel(lamps, mist));
  wall.castShadow = wall.receiveShadow = true;
  const turned = (line, n) => new T.LatheGeometry(line.map(([r, h]) => new T.Vector2(r, h)), n).rotateX(Math.PI / 2),
    many = (g, m, list) => {
      const q = new T.InstancedMesh(g, m, list.length);
      list.forEach((x, i) => q.setMatrixAt(i, x));
      q.frustumCulled = false;
      root.add(q);
      return q;
    },
    bolts = many(turned([[1.02, 0], [1.02, 0.18], [0.96, 0.27], [0.82, 0.29], [0.77, 0.31], [0.75, 0.46], [0.64, 0.58], [0.4, 0.67], [0, 0.71]], 18), brass(mist), w.bolts),
    lights = many(turned([[1.32, 0], [1.3, 0.13], [1.22, 0.2], [1.1, 0.18], [1.035, 0.06], [1.0, 0.04], [0.85, 0.14], [0.6, 0.24], [0.3, 0.3], [0, 0.32]], 20), bulbs(clock, mist), w.bulbs);
  bolts.castShadow = false;
  bolts.receiveShadow = true;
  const g = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2, 2)),
    at = new Float32Array(w.halos.flatMap((h) => [...h.p.toArray(), h.sx])),
    how = new Float32Array(w.halos.flatMap((h) => [...h.c, h.sy]));
  g.setAttribute('at', new T.InstancedBufferAttribute(at, 4));
  g.setAttribute('how', new T.InstancedBufferAttribute(how, 4));
  g.instanceCount = w.halos.length;
  const glow = new T.Mesh(g, halos(clock));
  glow.frustumCulled = false;
  glow.renderOrder = 6;
  root.add(wall, glow);

  // ---- where one can stand, and what is in the way
  const X = (px) => ray(px, 340, 33.6).x,
    flat = (x0, x1, z0, z1, y) => (x, z) => (x > x0 && x < x1 && z > z0 && z < z1 ? y : null),
    c = ray(1418, 360, 37),
    steps = [
      ...tops.map(([[x0, x1, z0, z1], y]) => flat(x0, x1, z0, z1, y)),
      flat(X(592), X(1222) + 7, -44, -33.6, WALL_Y),
      (x, z) => (Math.hypot(x - c.x, z - c.z) < 2.5 ? WALL_Y : null),
      flat(-12.1, X(592), -44, -36, WALL_Y - 0.6),
      flat(inside.x0 - 1.6, 14, -52, -33, inside.Y),
      flat(ray(862, 690, 32).x, ray(948, 690, 32).x, -36, -32, ray(900, 697, 32).y),
    ],
    blocks = [],
    line = (x0, z0, x1, z1, y, r = 0.9) => {
      const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / (r * 1.1)));
      for (let i = 0; i <= n; i++) blocks.push({ x: x0 + ((x1 - x0) * i) / n, z: z0 + ((z1 - z0) * i) / n, r, y });
    };
  line(-12, -38, -6.5, -36, 15);
  line(-5.5, -34.6, 2.2, -34.6, 15.5);
  line(12.3, -34.6, c.x + 2, -35.4, 15.5);
  line(3.2, -36.5, 5.2, -43, 14);
  line(5.4, -44, 8.4, -53, 14);
  line(12.2, -35, 15.4, -53, 14);
  line(8, -53.4, 15, -53.4, 14);
  for (const [[x0, x1, z0, z1], y] of tops) line(x0 + 0.9, z1 - 1, x1 - 0.9, z1 - 1, y - 0.4);
  return {
    root,
    steps,
    blocks,
    update(dt, time, calm) {
      clock.value = calm ? 0 : time;
    },
    quality() {},
  };
}
