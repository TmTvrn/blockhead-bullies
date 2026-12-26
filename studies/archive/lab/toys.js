// Saw and Bomb, built by the pixels of the picture. Each part has a stand in the picture (POSES) and a
// resting place; built where it stands, it is carried back to where it rests, so that both can walk and fight.
import * as T from 'three';
import { windKey } from '../valley/bullies.js';
import { makeKit, paint, TOY, V } from './pixels.js';
import { HOMES, ray } from './place.js';

const { sin, cos, PI, sqrt, max } = Math;
const { red, blue, yellow, black, dark, steel, paper } = TOY;
const wetBlue = paint('#0d3350', 0, 0.2); // boots that stand in slime
export const SAW = { size: 1, turn: 0.2 };
export const BOMB = { size: 0.79, turn: -0.6 };
// Part: the point of it that lands on a pixel at a distance, where its top looks, where its front looks.
export const POSES = {
  saw: {
    body: [[0, 1.95, 0], [237, 588, 14.9], [-0.04, 1, 0.02], [0.2, 0, 1]],
    head: [[0, 3.55, 0], [238, 490, 14.9], [-0.2, 1, 0], [0.37, 0.05, 1]],
    left: [[-2.1, 2.3, 0], [88, 515, 15.3], [0.16, 1, 0], [0.18, 0, 0.972]],
    right: [[2.1, 2.3, 0], [401.3, 554.7, 14.3], [-0.1, 1, 0], [-0.2, 0, 0.972]],
    footL: [[-0.62, 0.3, 0], [146, 674, 14.6], [0.35, 1, 0], [-0.5, 0, 1]],
    footR: [[0.62, 0.3, 0], [270, 684, 14.4], [0, 1, 0], [0.2, 0, 1]],
  },
  bomb: {
    body: [[0, 2.75, 0], [1008, 583, 14.4], [0.47, 0.79, -0.35], [-0.12, 0.45, 0.88]],
    footL: [[-1.1, 0.35, 0.2], [886, 664, 13.0], [0.42, 0.42, -0.8], [0.1, 0.85, 0.5]],
    footR: [[1.1, 0.35, 0.2], [1004, 726, 12.7], [0.25, 0.5, -0.83], [0, 0.85, 0.5]],
  },
};
const REST = {
  saw: { body: [0, 1.6, 0], head: [0, 2.78, 0], crest: [0, 4.3, 0], left: [-2.1, 2.3, 0], right: [2.1, 2.3, 0], footL: [-0.62, 0.55, 0], footR: [0.62, 0.55, 0], key: [0, 2.12, -0.95], armL: [-1.86, 2.3, 0], armR: [1.86, 2.3, 0], legL: [-0.62, 0.55, 0], legR: [0.62, 0.55, 0] },
  bomb: { body: [0, 1.3, 0], fuse: [0.1, 4.95, 0], star: [0.1, 5.9, 0.1], footL: [-1.1, 0.8, 0], footR: [1.1, 0.8, 0], key: [0, 2.9, -2.1], legL: [-1.1, 0.7, 0], legR: [1.1, 0.7, 0] },
};
const LIMBS = {
  saw: { armL: ['left', [-0.7, 2.3, 0]], armR: ['right', [0.7, 2.3, 0]], legL: ['footL', [-0.38, 1.4, 0]], legR: ['footR', [0.38, 1.4, 0]] },
  bomb: { legL: ['footL', [-0.9, 1.8, 0]], legR: ['footR', [0.9, 1.8, 0]] },
};
const RIDES = { crest: 'head', key: 'body', fuse: 'body', star: 'body' };
const basis = (up, front) => {
  const y = V(...up).normalize(), x = V().crossVectors(y, V(...front)).normalize();
  return new T.Matrix4().makeBasis(x, y, V().crossVectors(x, y));
};
// Where every part stands: matrices from its resting place to the picture.
export function stands(kind) {
  const { size, turn } = kind === 'saw' ? SAW : BOMB, rest = REST[kind], out = {};
  for (const [n, [p, at, up, front]] of Object.entries(POSES[kind]))
    out[n] = basis(up, front).scale(V(size, size, size)).setPosition(ray(...at)).multiply(new T.Matrix4().makeTranslation(-p[0], -p[1], -p[2]));
  const root = new T.Matrix4().compose(HOMES[kind], new T.Quaternion().setFromEuler(new T.Euler(0, turn, 0)), V(size, size, size)), inv = root.clone().invert();
  for (const [n, [end, p]] of Object.entries(LIMBS[kind])) {
    // The same rule as in bullies.js: from the hand or foot to a point on the body.
    const E = inv.clone().multiply(out[end]), O = inv.clone().multiply(out.body),
      s = V(...rest[end]), r = V(...rest[n]), d = V(...p).sub(r).normalize(),
      b = r.clone().sub(s).transformDirection(n[0] === 'a' ? O : E).multiplyScalar(r.distanceTo(s)).add(s.applyMatrix4(E)),
      to = V(...p).applyMatrix4(O).sub(b).normalize();
    out[n] = root.clone().multiply(new T.Matrix4().compose(b, new T.Quaternion().setFromUnitVectors(d, to), V(1, 1, 1))).multiply(new T.Matrix4().makeTranslation(-r.x, -r.y, -r.z));
  }
  for (const n in rest) out[n] ??= out[RIDES[n]];
  return { out, rest };
}
const start = (kind) => {
  const kit = makeKit(), { out, rest } = stands(kind), id = Object.keys(rest);
  const on = (n) => (kit.t.on(id.indexOf(n)), kit.frame(out[n]));
  return { ...kit, kit, on, rest, id };
};
const zoom = (x0, y0, k) => (list) => list.map(([x, y]) => [x0 + x / k, y0 + y / k]);

export function saw() {
  const { t, P, on, rest, id, kit, disc, facing, bolt, looking, plane, block, pts } = start('saw');
  // ---- chest: a cut stone. The front corners are read off, the back ones are the same turned around the middle.
  on('body');
  const stone = (cx, cy, d, r, list) => {
    const c = P(cx, cy, d), k = 1100 / d, front = list.map(([x, y]) => P(x, y, d - sqrt(max(0, (r * r) - ((x - cx) / k) ** 2)) * 0.92));
    return [...front, ...front.map((p) => c.clone().multiplyScalar(2).sub(p))];
  };
  block([...stone(240, 531, 15.0, 0.92, [[177.5, 541], [215, 555.5], [268, 552], [305, 521]]), ...stone(236, 585, 14.9, 1.04, [[159.5, 581], [209, 600.5], [278, 596], [313, 588]])], { paint: red, bevel: 0.022 });
  block([...stone(236, 585.6, 14.9, 1.04, [[159.5, 581.6], [209, 601], [278, 596.6], [313, 588.6]]), ...stone(238, 612, 14.9, 0.88, [[176, 610], [216, 624], [272, 621], [302, 608]]), ...stone(241, 634, 14.9, 0.55, [[200, 633], [226, 642.5], [262, 642], [287, 628]])], { paint: paint('#93260e'), bevel: 0.012 });
  disc([243, 541, 14.95], [-0.12, 1, 0.12], 0.56, 0.34, { paint: dark });

  // ---- head
  on('head');
  const face = plane([173.5, 454.5, 13.65], [285, 429.6, 14.20], [192.5, 546.8, 13.60]);
  block([...[[173.5, 454.5], [285, 429.6], [292.4, 533.7], [192.5, 546.8]].map(([x, y]) => face.on(x, y)), ...pts([[200, 447, 14.95], [288, 427.5, 15.45], [301, 526, 15.45], [212, 541, 14.95]])], { paint: yellow, bevel: 0.03, flat: 0.99 });
  const z = zoom(95, 380, 3.385), draw = (F, list, o, h = 0.004) => t.decal(F.flat(list), h, { ...o, at: F.at });
  for (const l of [[[330, 354], [455, 351], [370, 404]], [[556, 257], [618, 343], [508, 363]], [[370, 468], [427, 467], [454, 441], [503, 457], [536, 415], [577, 422], [607, 390], [633, 350], [615, 443], [570, 450], [530, 504], [478, 485], [441, 512]]]) draw(face, z(l), { paint: dark });
  disc([233.5, 438.5, 14.55], [-0.2, 1, 0.02], 0.57, 0.16, { paint: black }, 24, 0.94);
  on('crest');
  block([...pts(z([[447, 186], [520, 183], [490, 82], [569, 80]]).map(([x, y]) => [x, y, 14.30])), ...pts(z([[604, 166], [643, 38], [541, 38], [520, 150]]).map(([x, y]) => [x, y, 15.00])), P(...z([[462, 130]])[0], 14.30), P(...z([[538, 128]])[0], 14.30), P(...z([[618, 100]])[0], 15.00)], { paint: red, bevel: 0.022, flat: 0.93 });

  // ---- blades: the teeth as drawn, a black ring, a red plate, and what holds them
  const blade = (n, at, look, k, teeth, thick, ring, plate, screws) => {
    on(n);
    const F = looking(at, look), o = { at: F.at };
    // The side of the teeth is seen on the left: so the plate goes back from the drawn face.
    t.plate(F.flat(k(teeth)), -thick, 0, { paint: yellow, ...o, bevel: 0.03, band: 0.05, bareSides: true });
    const spin = F.at.clone().multiply(new T.Matrix4().makeRotationX(PI / 2));
    t.turned([[ring, -0.05], [ring, 0.055, 1], [ring - 0.03, 0.075, 1], [0.4, 0.075]], 40, { paint: black, at: spin });
    t.turned([[ring - 0.05, -thick - 0.05], [ring - 0.05, -thick + 0.02]].reverse(), 30, { paint: black, at: spin });
    t.plate(F.flat(k(plate), 0.17), 0.05, 0.17, { paint: red, ...o, bevel: 0.028 });
    for (const [x, y] of k(screws)) bolt(new T.Matrix4().compose(F.on(x, y, 0.17), new T.Quaternion().setFromRotationMatrix(spin), V(1, 1, 1)), 0.09);
    return { F, spin };
  };
  const zl = zoom(10, 390, 4.49), zr = zoom(280, 430, 4.4);
  const L = blade('left', [88, 515, 15.3], [0.972, -0.153, -0.179], zl,
    [[288, 235], [290, 80], [300, 73], [372, 148], [402, 145], [440, 38], [452, 48], [468, 190], [508, 128], [522, 142], [512, 312], [540, 312], [549, 326], [520, 470], [500, 560], [475, 700], [468, 800], [440, 855], [420, 815], [395, 870], [370, 952], [330, 938], [300, 970], [235, 1020], [222, 1056], [205, 1045], [190, 885], [128, 925], [112, 926], [158, 725], [155, 655], [95, 655], [82, 640], [80, 592], [178, 470], [198, 388], [165, 275], [172, 262], [285, 236]],
    0.27, 1.079, [[318, 385], [400, 316], [458, 400], [462, 500], [440, 640], [398, 745], [318, 815], [262, 768], [250, 640], [268, 500]], [[342, 424], [298, 732]]);
  // A short yellow drum for the arm.
  t.turned([[0.34, 0.1], [0.34, 0.16, 0.2], [0.34, 0.62, 1], [0.3, 0.66, 0.8], [0, 0.66]], 24, { paint: yellow, at: new T.Matrix4().compose(L.F.on(...zl([[338, 580]])[0], 0), new T.Quaternion().setFromRotationMatrix(L.spin), V(1, 1, 1)) });
  const R = blade('right', [401.3, 554.7, 14.3], [0.974, 0.102, 0.203], zr,
    [[428, 180], [430, 62], [440, 55], [545, 175], [592, 188], [625, 118], [638, 125], [672, 290], [693, 360], [745, 328], [760, 340], [752, 440], [738, 500], [745, 575], [790, 602], [794, 635], [722, 735], [705, 800], [730, 885], [722, 912], [610, 905], [598, 1040], [585, 1048], [488, 922], [455, 950], [430, 1000], [412, 1008], [372, 780], [310, 810], [292, 808], [318, 605], [305, 530], [217, 470], [224, 452], [322, 355], [328, 318], [287, 220], [292, 207], [390, 208]],
    0.24, 0.991, [[452, 360], [522, 308], [628, 380], [672, 540], [655, 700], [590, 790], [555, 790], [455, 715], [415, 560], [415, 450]], [[475, 448], [587, 725]]);
  t.plate(R.F.flat(zr([[550, 462], [600, 460], [632, 535], [605, 620], [545, 632], [507, 545]]), 0.42), 0.15, 0.42, { paint: yellow, at: R.F.at, bevel: 0.03 });

  // ---- arms
  on('armL');
  disc([121, 521, 15.05], [0.97, -0.2, 0.05], 0.15, 0.3, { paint: dark });
  const zb = z;
  block([...pts(zb([[74, 440], [66, 505], [82, 565], [158, 455], [146, 525], [165, 590]]).map(([x, y], i) => [x, y, i % 3 === 1 ? 14.35 : 14.5])), ...pts(zb([[92, 415], [150, 390], [229, 432], [214, 445], [205, 460], [192, 590], [120, 575]]).map(([x, y], i) => [x, y, [14.75, 15.1, 15.0, 14.6, 14.45, 14.8, 14.95][i]]))], { paint: blue });
  block([...pts(zb([[205, 468], [192, 533], [172, 592], [290, 502], [262, 560], [240, 625]]).map(([x, y], i) => [x, y, i % 3 === 1 ? 14.4 : 14.55])), ...pts(zb([[226, 437], [303, 475], [240, 440], [306, 500], [200, 602]]).map(([x, y]) => [x, y, 15.1]))], { paint: blue });
  block(pts(zb([[262, 520], [300, 480], [318, 510], [250, 595], [238, 622], [290, 570], [320, 540]]).map(([x, y], i) => [x, y, i % 2 ? 14.9 : 14.6])), { paint: dark });
  on('armR');
  block([...pts([[289, 541, 14.2], [288, 562, 14.1], [297.5, 585, 14.2], [318, 533, 14.0], [317, 557.5, 13.9], [324, 585.5, 14.0]]), ...pts([[306, 527, 14.7], [322, 517, 14.8], [336, 515, 14.6], [334, 586, 14.6], [300, 586, 14.8]])], { paint: blue });
  disc([335, 555, 14.3], [0.97, 0.05, 0.2], 0.33, 0.5, { paint: dark });

  // ---- legs and boots: they stand in the slime
  on('legL');
  block(pts(z([[245, 838], [292, 806], [352, 855], [393, 878], [335, 938], [320, 905]]).flatMap(([x, y]) => [[x, y, 14.45], [x + 3, y - 6, 15]])), { paint: red });
  on('footL');
  block(pts(z([[140, 890], [195, 850], [243, 848], [310, 905], [353, 945], [290, 1048], [165, 1050], [100, 960]]).flatMap(([x, y], i) => [[x, y, 14.35 + 0.06 * (i % 2)], [x + (225 - x) * 0.12, y + (950 - y) * 0.12 - 8, 15.1]])), { paint: wetBlue, bevel: 0.05 });
  const toe = (px, d, rx, ry, rz) => t.turned(Array.from({ length: 9 }, (_, i) => [cos(((i / 8) * PI) / 2), sin(((i / 8) * PI) / 2)]), 24, { paint: wetBlue, at: new T.Matrix4().compose(P(...px, d), new T.Quaternion(), V(rx, ry, rz)) });
  toe([z([[132, 985]])[0][0], 690], 14.1, 0.36, 0.66, 0.5);
  on('legR');
  block(pts(z([[488, 893], [512, 962], [585, 962], [655, 938], [632, 855], [560, 880]]).flatMap(([x, y]) => [[x, y, 14.3], [x, y - 6, 14.95]])), { paint: red });
  on('footR');
  block(pts(z([[492, 960], [500, 945], [575, 975], [688, 920], [712, 1090], [575, 1095], [470, 1040]]).flatMap(([x, y], i) => [[x, y, 13.95 + 0.12 * (i % 2)], [x, y - 10, 14.8]])), { paint: wetBlue, bevel: 0.05 });
  on('key');
  windKey(t, 0, 2.12, -0.95, 0.62, 0.35);
  return { t, rest, id, tall: 5.13, wide: 1.5, chest: 2 };
}

export function bomb() {
  const { t, P, on, rest, id, disc, facing, bolt, looking, plane, block, pts, kit } = start('bomb');
  const z = zoom(864.9, 385.1, 3.242);
  on('body');
  // Corners on a ball: how far each is, its pixel tells. The back is the front turned around the axis.
  const c = [1008, 583, 14.4], R = 136.5, C = P(...c), axis = V(0, 1, 0),
    round = (list, k = 1) => z(list).flatMap(([x, y]) => {
      const u = (x - c[0]) / R, v = (y - c[1]) / R, p = P(x, y, c[2] - (R / 1100) * c[2] * sqrt(max(0, 1 - u * u - v * v))).sub(C).multiplyScalar(k).add(C);
      return [p, p.clone().sub(C).applyAxisAngle(axis, PI * 0.5).add(C), p.clone().sub(C).applyAxisAngle(axis, PI).add(C), p.clone().sub(C).applyAxisAngle(axis, -PI * 0.5).add(C)];
    }).filter((p, i, all) => i % 4 === 0 || (p.clone().sub(C).z < 0.35 && !all.some((q, j) => j < i && j % 4 === 0 && q.distanceTo(p) < 0.35)));
  const RED = paint('#dc1a34'), under = paint('#4a0710'), olive = paint('#6e3004', 0, 0.2), low = paint('#b8151c');
  block(round([[183, 330], [255, 352], [660, 508], [755, 540], [909, 682], [240, 293], [345, 283], [447, 238], [580, 300], [738, 362], [886, 520]], 0.97), { paint: under, bevel: 0.024, flat: 0.95 });
  block(round([[167, 340], [250, 366], [652, 532], [741, 572], [912, 706], [78, 435], [27, 577], [62, 762], [110, 745], [287, 783], [445, 838], [460, 912], [645, 810], [695, 690], [750, 890], [880, 850], [800, 945], [690, 1022], [620, 1040], [572, 985], [310, 985], [230, 945], [606, 647], [708, 692], [655, 808], [518, 907], [776, 885], [141, 712], [838, 726]], 0.9), { paint: under, bevel: 0.02, flat: 0.965 });
  // His plates, one by one as the picture shows them: corners in pixels, set on the ball, every plate flat with a worn edge.
  const seat = ([x, y], k = 1) => {
    const u = (x - c[0]) / R, v = (y - c[1]) / R, w = 1 - u * u - v * v;
    return P(x, y, c[2] - (R / 1100) * c[2] * sqrt(max(0.0, w))).sub(C).multiplyScalar(k).add(C);
  };
  const panel = (list, p) => {
    const q = list.map((e) => seat(e)), mid = q.reduce((s, e) => s.add(e), V()).divideScalar(q.length), n = V();
    q.forEach((e, i) => n.add(V().subVectors(e, mid).cross(V().subVectors(q[(i + 1) % q.length], mid))));
    n.normalize();
    if (n.dot(V().subVectors(mid, C)) < 0) n.negate();
    const o = { paint: p }, ring = (gap, up, tilt, edge) => q.map((e, i) => {
      const a = q[(i + q.length - 1) % q.length], b = q[(i + 1) % q.length], u = V().subVectors(a, e).normalize(), w = V().subVectors(b, e).normalize(), s = V().addVectors(u, w), l = max(0.35, V().crossVectors(u, w).length());
      return t.put(e.clone().addScaledVector(s, gap / l).addScaledVector(n, up), V().subVectors(e, mid).normalize().multiplyScalar(tilt).add(n).normalize(), o, edge);
    });
    const rings = [ring(0.008, -0.05, 1.4, 0.4), ring(0.012, 0.012, 0.55, 1), ring(0.036, 0.022, 0.14, 0.15)], L = q.length,
      face = (a, b, d) => { const f = V().subVectors(q[1], q[0]).cross(V().subVectors(q[2], q[0])).dot(n) > 0; f ? t.tri(a, b, d) : t.tri(a, d, b); };
    for (let r = 0; r < 2; r++) for (let i = 0; i < L; i++) { const j = (i + 1) % L; face(rings[r][i], rings[r][j], rings[r + 1][j]); face(rings[r][i], rings[r + 1][j], rings[r + 1][i]); }
    for (let i = 2; i < L; i++) face(rings[2][0], rings[2][i - 1], rings[2][i]);
  };
  for (const [p, list] of [
    [RED, [[960, 473], [975, 466], [1003, 458], [1044, 477], [1031, 494], [1000, 484]]],
    [RED, [[1044, 477], [1093, 497], [1100, 518], [1066, 510], [1031, 494]]],
    [RED, [[1066, 510], [1100, 518], [1097, 551], [1066, 540]]],
    [RED, [[1090, 492], [1117, 512], [1143, 547], [1099, 521]]],
    [RED, [[1100, 518], [1138, 547], [1146, 594], [1097, 551]]],
    [RED, [[920, 486], [938, 476], [975, 470], [965, 500], [941, 493]]],
    [RED, [[1062, 551], [1093, 562], [1079, 599], [1046, 588]]],
    [RED, [[1046, 588], [1079, 599], [1055, 634], [1020, 622]]],
    [RED, [[1020, 622], [1055, 634], [1022, 662], [1003, 645], [1005, 632]]],
    [low, [[1093, 562], [1125, 586], [1115, 628], [1097, 660], [1062, 637], [1079, 599]]],
    [low, [[1125, 586], [1147, 604], [1146, 627], [1138, 652], [1119, 674], [1097, 660], [1115, 628]]],
    [olive, [[1062, 637], [1097, 660], [1072, 690], [1042, 676], [1022, 662]]],
    [olive, [[1097, 660], [1119, 674], [1086, 700], [1060, 706], [1035, 702], [1042, 676], [1072, 690]]],
    [RED, [[905, 602], [955, 623], [948, 645], [926, 637], [903, 625]]],
    [RED, [[955, 623], [1003, 645], [1006, 667], [948, 645]]],
    [low, [[926, 637], [948, 645], [962, 687], [934, 676], [915, 650]]],
    [low, [[948, 645], [1006, 667], [1022, 662], [1042, 676], [1035, 702], [1005, 702], [962, 687]]],
    [RED, [[916, 489], [939, 498], [917, 530], [890, 518]]],
    [RED, [[890, 518], [917, 530], [896, 572], [873, 562]]],
    [RED, [[873, 562], [896, 572], [905, 602], [903, 625], [884, 622], [875, 592]]],
  ]) panel(list, p);
  // The dark gap between the shells.
  block(round([[183, 320], [255, 342], [660, 498], [755, 530], [905, 672], [167, 350], [250, 376], [652, 542], [741, 582], [905, 716]], 0.99), { paint: dark, bevel: 0.01 });
  disc([1067, 482, 14.72], [0.47, 0.79, -0.35], 0.27, 0.12, { paint: black }, 24, 0.9);
  const face = looking([988, 560, 12.72], [-0.12, 0.45, 0.88]),
    flat = (l) => face.flat(z(l)),
    draw = (l, o, h = 0.004) => t.decal(flat(l), h, { ...o, at: face.at });
  t.plate(flat([[309, 271], [708, 433], [512, 778], [444, 822], [138, 686], [112, 613]]), -0.2, 0, { paint: yellow, at: face.at, bevel: 0.03 });
  for (const l of [[[283, 380], [416, 422], [293, 479]], [[580, 434], [543, 590], [423, 510]], [[217, 565], [298, 533], [327, 580], [388, 570], [430, 635], [415, 699], [375, 642], [318, 654], [290, 605], [243, 619]]]) draw(l, { paint: dark });
  draw([[347, 783], [400, 762], [420, 757], [432, 745], [480, 740], [510, 715], [540, 685], [530, 718], [490, 767], [440, 780], [385, 795]], { paint: paper }, 0.008);
  {
    const [x, y] = z([[859, 752]])[0], u = (x - c[0]) / R, v = (y - c[1]) / R, w = sqrt(1 - u * u - v * v);
    bolt(facing([x, y, c[2] - (R / 1100) * c[2] * w * 0.98], [0.62, -0.06, 0.78]), 0.15);
  }
  on('fuse');
  block(pts([...z([[652, 205], [662, 258], [715, 183], [708, 262]]).map(([x, y]) => [x, y, 14.2]), ...z([[655, 200], [742, 215], [748, 262], [716, 262]]).map(([x, y]) => [x, y, 14.55])]), { paint: black });
  block(pts([...z([[662, 256], [708, 262], [640, 294], [694, 322]]).map(([x, y]) => [x, y, 14.2]), ...z([[748, 262], [720, 334], [660, 300]]).map(([x, y]) => [x, y, 14.55])]), { paint: black });
  on('star');
  {
    const F = looking([1069, 425.5, 14.0], [-0.1, 0.08, 1]), mid = V(0, 0, 0.3), o = { paint: { ...yellow, glow: 0.11 }, at: F.at },
      p = F.flat(z([[598, 25], [667, 89], [742, 35], [722, 124], [792, 160], [708, 172], [712, 250], [655, 188], [553, 236], [606, 164], [537, 123], [612, 118]])).map(([x, y]) => V(x, y, 0));
    for (const s of [1, -1])
      for (let i = 0; i < 12; i++) {
        const [a, b] = [p[i], p[(i + 1) % 12]].map((q) => q.clone().setZ(s > 0 ? 0 : -0.14)), m = mid.clone().setZ(s > 0 ? 0.42 : -0.5),
          n = V().subVectors(b, a).cross(V().subVectors(m, a)).normalize();
        if (n.z * s < 0) n.negate();
        const v = [t.put(a, n, o, 0.9), t.put(b, n, o, 0.9), t.put(m, n, o, 0.5)], cw = V().subVectors(b, a).cross(V().subVectors(m, a)).z * s > 0;
        cw ? t.tri(...v) : t.tri(v[1], v[0], v[2]);
        if (s > 0) {
          const w = V(b.y - a.y, a.x - b.x, 0).normalize(), g = a.clone().add(b).multiplyScalar(0.5);
          if (w.dot(g) < 0) w.negate();
          const q = [a, b, b.clone().setZ(-0.14), a.clone().setZ(-0.14)].map((e) => t.put(e, w, o, 0.8));
          V().subVectors(b, a).cross(V(0, 0, -1)).dot(w) > 0 ? (t.tri(q[0], q[1], q[2]), t.tri(q[0], q[2], q[3])) : (t.tri(q[0], q[2], q[1]), t.tri(q[0], q[3], q[2]));
        }
      }
  }
  // ---- boots: we look at their soles
  const zf = zoom(825, 600, 6);
  const boot = (n, d, look, sole, band, ankle, ribs) => {
    on(n);
    const F = looking([...zf([sole[0]])[0], d], look), up = (l, h) => zf(l).map(([x, y]) => F.on(x, y, h));
    block([...up(sole, 0), ...up(band, -0.42)], { paint: blue, bevel: 0.03, flat: 0.86 });
    block([...up(band.map(([x, y]) => [x + (ankle[0][0] - x) * 0.12, y + (ankle[0][1] + 90 - y) * 0.12]), -0.4), ...up(ankle, -1.0)], { paint: blue, bevel: 0.03, flat: 0.9 });
    const m = sole.reduce(([a, b], [x, y]) => [a + x / sole.length, b + y / sole.length], [0, 0]), small = (k) => sole.map(([x, y]) => [m[0] + (x - m[0]) * k, m[1] + (y - m[1]) * k]);
    t.plate(F.flat(zf(small(0.93))), -0.02, 0.03, { paint: paint('#50608c', 0, 0.25, 0.08), at: F.at, bevel: 0.012 });
    for (const r of ribs) t.decal(F.flat(zf(r)), 0.034, { paint: dark, at: F.at });
  };
  boot('footL', 12.75, [-0.42, -0.42, 0.8], [[38, 300], [70, 272], [150, 268], [250, 288], [335, 335], [400, 420], [480, 555], [518, 662], [440, 648], [200, 610], [110, 500], [55, 400]], [[52, 262], [90, 200], [170, 143], [300, 155], [420, 215], [520, 360], [600, 525], [540, 640]], [[320, 155], [410, 105], [520, 150], [610, 250], [665, 385], [600, 520]], [[[85, 298], [330, 368], [322, 378], [85, 306]], [[78, 425], [430, 508], [436, 520], [80, 434]], [[190, 540], [450, 625], [445, 632], [200, 552]]]);
  boot('footR', 11.35, [-0.15, -0.5, 0.83], [[770, 780], [790, 700], [870, 645], [1000, 650], [1110, 690], [1200, 790], [1240, 900], [1215, 988], [1120, 960], [950, 860], [830, 810]], [[766, 735], [800, 655], [880, 570], [1000, 535], [1150, 575], [1250, 680], [1281, 800], [1245, 950]], [[930, 535], [970, 470], [1070, 440], [1200, 465], [1290, 520], [1295, 640], [1280, 740]], [[[830, 720], [1180, 860], [1176, 870], [828, 730]]]);
  for (const d of [-1, 1]) {
    on(d < 0 ? 'legL' : 'legR');
    t.block([0, 1].flatMap((k) => Array.from({ length: 8 }, (_, i) => V(1.1 * d - 0.15 * d * k + cos((i / 4) * PI) * 0.42, 0.75 + k * 0.7, sin((i / 4) * PI) * 0.42))), { paint: black, bevel: 0.03 });
  }
  on('key');
  windKey(t, 0, 2.9, -2.1, 1.0, 0.5);
  return { t, rest, id, tall: 7.0, wide: 2.2, chest: 2.8 };
}
