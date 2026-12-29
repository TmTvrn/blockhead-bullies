// The parts: ramp, plates and girders, nuts, magnet, crane, pulleys. Places and tilts were fitted to the corners
// of each part in the picture (box corners against pixels, least squares).
import * as T from 'three';
import { WALL_Y, ray, spot } from './place.js';
import { Kit, PAINT, V, frame, move, mul, onto, turned } from './magnet-kit.js';

const { cos, sin, PI, max } = Math;
const { steel, dark, leg, gold, brass, oldBrass, rope, red, pole, foot } = PAINT;
// Pixels were read off enlarged crops of the picture.
const crop = (ox, oy, k) => (x, y, r = 0, ...more) => [ox + x / k, oy + y / k, r / k, ...more];
const c1 = crop(640, 0, 3),
  c2 = crop(660, 360, 4),
  c3 = crop(480, 670, 3),
  c4 = crop(190, 230, 3);
const flat = (m, h) => mul(m, new T.Matrix4().makeRotationX(-PI / 2).setPosition(0, h / 2, 0));
const UP = V(0, 1, 0);

export const BONE = { still: 0, magnet: 1, girders: [2, 3, 4, 5], nuts: 6 };
export const MAG = { at: V(0.046, 15.585, -28), rot: [-0.391, -0.15, -0.123], wide: 2.82, leg: 1.498, deep: 1.44, down: 2.288, steel: 1.38, low: 1.13, crown: 0.14 };
export const HEAD = ray(777, 40, 28); // the wheel the magnet hangs from
export const JOINT = ray(961, 111, 36);

export function build() {
  const kit = new Kit(),
    tops = [], // what one can stand on: { frame, line, bone }
    lamps = [],
    top = (m, line, bone, more) => tops.push({ m, line, bone, ...more });

  // ==== the ramp
  {
    const slope = Math.atan(0.75),
      front = ray(582, 838.5, 24.05),
      m = frame(front, V(1, 0, 0), V(0, cos(slope), sin(slope))),
      px = [[493.3, 836.7], [670.7, 840], [701.7, 821.7], [720, 814], [820, 763.3], [860, 755], [812, 752.8], [726.7, 752.7], [680, 757], [636.7, 765], [606.7, 773]],
      line = px.map((p) => onto(m, ...p).slice(0, 2)),
      at = (i, h = 0) => V(...line[i], h).applyMatrix4(m);
    kit.on(BONE.still).slab(m, line, 0.27, steel, {
      n: 16,
      bevel: 0.03,
      band: 0.05,
      top: { flat: 0.6, holes: [c3(208, 465, 43), c3(322, 403, 43), c3(412, 349, 40), c3(486, 304, 40), c3(616, 278, 40), c3(840, 269, 43), c3(745, 322, 45), c3(633, 384, 46), c3(513, 456, 47), c3(975, 271, 26)] },
    });
    top(m, line, 0, { lip: true });
    // The beam along its right edge, with the two big buttons.
    const a = at(2),
      b = at(4),
      out = V(b.z - a.z, 0, a.x - b.x).normalize().negate(),
      side = frame(a.clone().addScaledVector(out, 0.1), b.clone().sub(a).setY(0), out),
      poly = [[701.7, 822], [718, 814.5], [820, 763.6], [828, 768], [829, 801], [733, 870.5], [702, 872]].map((p) => onto(side, ...p).slice(0, 2));
    kit.slab(side, poly, 0.34, steel, {
      n: 15,
      top: { holes: [c3(830, 456, 32), c3(913, 409, 31), c3(988, 385, 27)], bolts: [c3(728, 509, 48, 'button'), c3(1024, 356, 43, 'button')] },
    });
    // The block at the top end.
    const e = at(5),
      endDir = V(e.x - b.x, 0, e.z - b.z),
      block = frame(e.clone().addScaledVector(endDir, -0.5).add(V(0, -0.52, 0.14)), endDir, V(-endDir.z, 0, endDir.x));
    kit.box(block, endDir.length() * 1.12, 1.0, 0.5, steel, { front: { bolts: [c3(1134, 316, 36, 'button')] } });
    // Red box under the front lip.
    const f = frame(ray(575, 860, 24.5), V(1, 0, 0), V(0, 0, 1));
    kit.box(move(f, 0.05, -0.38, -0.7), 3.36, 1.4, 1.4, leg, { n: 16, front: { holes: [c3(143, 567, 41), c3(363, 569, 40), c3(251, 572, 15, 4)] } });
    kit.box(move(f, 2.3, -0.38, -0.6), 0.42, 1.4, 1.0, leg);
    kit.box(move(f, 2.85, -1.6, -1.9), 0.5, 4, 0.5, dark);
    // Legs, down into the mist.
    const p0 = at(4).add(V(0.55, -0.7, -0.1));
    for (const [q, w] of [[p0, 1.05], [at(9).add(V(0.6, -0.3, 0)), 0.8], [at(7).add(V(-0.2, -0.3, 0.1)), 0.8]])
      kit.bar(q, q.clone().add(V(-0.75, -5, 0.35)), w, 0.55, V(0.35, 0, 1), leg, { top: q === p0 ? { holes: [c3(1080, 468, 15, 4), c3(1072, 575, 16, 4)] } : {} });
    kit.low(move(m, -0.2, 2.2, -0.2), 5.4, 4.0, 0.3);
  }
  // ==== the plate behind it
  {
    const M = turned(V(-0.933, 3.432, -26.2), -0.47, 0.321, -0.076),
      m = flat(M, 0.701),
      line = [[625, 713], [778.5, 719.5], [826.3, 688.5], [687, 681.8]].map((p) => onto(m, ...p).slice(0, 2));
    kit.slab(m, line, 0.69, steel, {
      n: 15,
      top: { holes: [c3(690, 48, 28), c3(637, 74, 31), c3(583, 107, 31), c3(766, 116, 34), c3(811, 84, 29), c3(845, 59, 27), c3(975, 64, 22), c3(932, 93, 16)] },
      sides: [
        { holes: [c3(578, 180, 22), c3(697, 186, 23), c3(483, 170, 12), c3(791, 190, 16), c3(860, 178, 9, 4)], bolts: [c3(466, 187, 13), c3(848, 219, 34, 'button')] },
        { holes: [c3(980, 146, 20), c3(1010, 108, 17), c3(938, 178, 12)], bolts: [c3(939, 172, 8)] },
      ],
    });
    top(m, line, 0);
    const l = onto(m, 625, 713),
      e = V(l[0], l[1], 0).applyMatrix4(m);
    kit.box(move(turned(e, -0.47, 0.321, -0.076), 0, -0.3, -0.34), 0.62, 1.1, 0.75, oldBrass, { bevel: 0.07, left: {} });
    kit.button(frame(e.clone().add(V(-0.3, -0.36, 0.05)), UP, V(-0.75, 0.1, 0.6)), 0.42, brass);
    for (const x of [-2.1, 0.8]) kit.bar(V(x, 3.0, -26.7), V(x, -5, -26.9), 0.75, 0.5, V(0, 0, 1), dark);
    kit.low(M, 3.9, 0.6, 2.8);
  }
  // ==== the girders in the air. Each is built where it hangs in the picture; its joint sits in its middle.
  const girders = [];
  const lift = (i, at, off) => (kit.on(BONE.girders[i]), girders.push({ at, off, tops: [] }));
  const walk = (i, m, w, d) => {
    top(m, [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]], BONE.girders[i], { girder: i });
  };
  {
    const at = V(1.377, 6.034, -29),
      M = turned(at, 0.081, 0.25, 0.215);
    lift(0, at, 5.15);
    kit.box(M, 4.96, 0.93, 1.4, steel, {
      n: 16,
      front: {
        holes: [c2(453, 1103, 39), c2(597, 1070, 38), c2(722, 1043, 37), c2(817, 1028, 24), c2(903, 1004, 38), c2(521, 1090, 10), c2(378, 1148, 14, 4)],
        bolts: [c2(331, 1103, 25), c2(338, 1170, 12), c2(987, 951, 14), c2(1003, 1018, 17)],
      },
      top: { own: true, holes: [-1.7, -0.85, 0, 0.85, 1.7].map((x) => [x, 0, 0.24]) },
    });
    kit.button(frame(V(-2.44, 0, 0.42).applyMatrix4(M), UP, V(-1, -0.1, 0.25)), 0.33, brass);
    walk(0, flat(M, 0.93), 4.96, 1.4);
    kit.low(M, 4.9, 0.85, 1.3);
  }
  {
    const at = V(0.251, 8.057, -30.2),
      M = turned(at, -0.5, 0.243, -0.33),
      m = flat(M, 0.544),
      line = [[705.7, 538.7], [799, 563], [842.5, 556], [766, 535]].map((p) => onto(m, ...p).slice(0, 2));
    lift(1, at, 5.95);
    kit.slab(m, line, 0.53, steel, {
      n: 13,
      top: { holes: [c2(265, 720, 15), c2(350, 718, 22), c2(412, 710, 20), c2(490, 742, 30), c2(435, 757, 24), c2(580, 768, 26), c2(548, 787, 21), c2(650, 779, 13)] },
      sides: [{ holes: [c2(233, 767, 16), c2(308, 787, 13), c2(385, 810, 17), c2(512, 844, 17, 4)], bolts: [c2(437, 831, 8)] }, { holes: [c2(615, 850, 16)], bolts: [c2(700, 830, 12), c2(585, 852, 10)] }],
    });
    top(m, line, BONE.girders[1], { girder: 1 });
    kit.low(move(M, 0, 0, 0), 2.4, 0.5, 2.4);
  }
  {
    const at = V(1.1, 10.4, -30.8),
      R = turned(V(1.916, 10.779, -31), -0.081, 0.38, -0.079),
      L = turned(V(0.296, 10.004, -30.6), 0.288, 0.227, 0.507);
    lift(2, at, 6.8);
    kit.box(L, 2.35, 0.55, 1.0, steel, {
      front: { holes: [c2(398, 580, 17), c2(455, 550, 25), c2(527, 517, 15), c2(576, 495, 13)], bolts: [c2(372, 618, 9), c2(357, 575, 7)] },
      top: { own: true, holes: [-0.6, 0.1].map((x) => [x, 0, 0.2]) },
      left: { paint: oldBrass, own: true, holes: [[0.5, -0.27, 0.15]] },
    });
    kit.box(R, 1.86, 0.49, 1.1, steel, {
      front: { holes: [c2(712, 463, 7), c2(768, 470, 11), c2(622, 455, 10)], bolts: [c2(658, 470, 14), c2(796, 472, 8)] },
      top: { holes: [c2(602, 411, 14), c2(655, 414, 16), c2(777, 428, 16)] },
    });
    walk(2, flat(R, 0.49), 1.86, 1.1);
    walk(2, flat(L, 0.55), 2.35, 1.0);
    kit.low(R, 1.8, 0.45, 1).low(L, 2.2, 0.5, 0.9);
  }
  {
    const at = V(0.5, 13.42, -32.4),
      L = turned(V(0.1, 13.291, -32.4), -0.288, 0.526, 0.13),
      R = turned(V(1.09, 13.62, -32.4), -0.329, 0.545, 0.262);
    lift(3, at, 7.7);
    kit.box(L, 1.36, 0.4, 1.0, steel, { front: { holes: [c2(380, 222, 11), c2(443, 208, 8, 4), c2(478, 197, 8)] }, top: { own: true, holes: [[-0.35, 0, 0.13], [0.2, 0.1, 0.13]] } });
    kit.box(R, 0.8, 0.38, 1.0, steel, { front: { holes: [c2(578, 168, 7)], bolts: [c2(552, 175, 7)] } });
    kit.bolt(frame(V(0.66, -0.02, 0.5).applyMatrix4(L), UP, V(-0.2, -0.3, 1)), 0.17, brass);
    // The torn flap that stands up at its end.
    const f = frame(V(0.05, 0.19, -0.12).applyMatrix4(R), V(1, 0.3, -0.1), V(-0.35, 0.2, 1));
    kit.slab(f, [[790, 392.5], [806, 391], [811, 385], [814, 374.5], [806, 378]].map((p) => onto(f, ...p).slice(0, 2)), 0.06, oldBrass, { deep: 0.05, bevel: 0.02, band: 0.02 });
    walk(3, flat(L, 0.4), 1.36, 1.0);
    walk(3, flat(R, 0.38), 0.8, 1.0);
    kit.low(L, 1.3, 0.36, 0.9).low(R, 0.8, 0.34, 0.9);
  }
  // ==== nuts and bushes: pixel, depth, radius and length in pixels, where the axis points, hole
  const nuts = [
    [762.7, 374, 30, 7.2, 15, [0.35, 0.85, 0.3]],
    [838.7, 392.7, 30, 8.8, 11, [0.35, 0.3, 0.9], 0.55],
    [770, 440, 30, 5.6, 17, [-0.6, 0.72, 0.25]],
    [817.5, 434.8, 30, 8.8, 9, [0.25, 0.25, 0.95], 0.55],
    [714.5, 474, 29.5, 11.2, 17, [-0.42, 0.5, 0.95]],
    [837, 526, 29.5, 10.5, 18, [0.32, 0.55, 0.85]],
    [688.7, 578, 28.5, 14.5, 10, [0.42, 0.28, 0.86], 0.54],
    [851, 666.5, 28, 11.5, 23, [-0.36, 0.7, 0.75]],
  ].map(([x, y, d, r, l, axis, hole], i) => {
    const at = ray(x, y, d),
      k = d / 1100;
    kit.on(BONE.nuts + i).nut(frame(at, V(0.9, 0.3, 0.2), V(...axis)), r * k, l * k, gold, hole);
    return { at, off: 4.6 + (i % 4) * 0.8 };
  });

  // ==== the magnet, with its hanger, pulley block and ropes. It swings around the wheel at the crane's head.
  {
    kit.on(BONE.magnet);
    const M = turned(MAG.at, ...MAG.rot),
      { wide: W, leg: t, deep: D, down: H, steel: h, low, crown } = MAG,
      a = W - t,
      path = [],
      N = 40,
      put = (u, o) => V((a + t * u) * o.c, o.s === null ? o.y : (low + (t + crown) * u) * o.s, 0);
    path.push({ c: -1, s: null, y: -H + h });
    for (let i = 0; i <= N; i++) path.push({ c: -cos((i / N) * PI), s: sin((i / N) * PI) });
    path.push({ c: 1, s: null, y: -H + h });
    // The section: a square with soft corners. [across 0..1, depth, normal, edge]
    const b = 0.13,
      sect = [];
    [[1, 1, 0], [0, 1, PI / 2], [0, -1, PI], [1, -1, PI * 1.5]].forEach(([u, z, from]) => {
      for (const [k, e] of [[-1, 0], [0, 0.8], [1, 1], [2, 0.8], [3, 0]]) {
        const g = from + (Math.min(2, max(0, k)) / 2) * (PI / 2),
          off = k < 0 ? [0, -0.1] : k > 2 ? [-0.1, 0] : [0, 0],
          turn = (x, y) => [x * cos(from) - y * sin(from), x * sin(from) + y * cos(from)],
          s = turn(...off);
        sect.push([(u ? t - b : b) + b * cos(g) + s[0], z * (D / 2 - b) + b * sin(g) + s[1], cos(g), sin(g), e]);
      }
    });
    const rows = path.map((o, i) => {
      const c = put(0.5, path[Math.max(0, i - 1)]),
        d = put(0.5, path[Math.min(path.length - 1, i + 1)]).sub(c).normalize(),
        out = V(-d.y, d.x, 0);
      return sect.map(([x, z, nx, nz, e]) => {
        const p = put(x / t, o);
        return kit.put(M, p.x, p.y, z, out.x * nx, out.y * nx, nz, e, red);
      });
    });
    for (let i = 1; i < rows.length; i++) for (let k = 0; k < sect.length; k++) kit.quad(rows[i][k], rows[i - 1][k], rows[i - 1][(k + 1) % sect.length], rows[i][(k + 1) % sect.length]);
    for (const s of [-1, 1]) kit.box(move(M, s * (a + t / 2), -H + h / 2, 0), t, h, D, pole, { bevel: 0.05, band: 0.08, back: {}, under: { paint: foot, own: true, holes: [] } });
    for (const s of [-1, 1]) kit.low(move(M, s * (a + t / 2), -0.8, 0), t * 0.9, 3, D * 0.9);
    kit.low(move(M, 0, 1.6, 0), 3.6, 1.6, D * 0.9);
    // The hanger: a shield on the front, a strap over the top.
    const shield = move(M, -0.12, low + t + crown - 0.42, D / 2 + 0.12),
      s = [[-0.36, 0.5], [-0.36, -0.12]];
    for (let i = 1; i < 10; i++) s.push([-0.36 * cos((i / 10) * PI), -0.14 - 0.34 * sin((i / 10) * PI)]);
    s.push([0.36, -0.12], [0.36, 0.5]);
    kit.slab(shield, s, 0.14, oldBrass, { bevel: 0.05 });
    kit.bolt(move(shield, 0, -0.08, 0), 0.2, brass);
    kit.box(move(M, -0.12, low + t + crown + 0.14, 0), 0.72, 0.2, D + 0.24, oldBrass, { bevel: 0.05 });
    // The block: discs side by side on one axle.
    const mid = ray(772.5, 153.5, 28),
      axle = frame(mid, UP, V(0.88, -0.06, 0.47)),
      R = 0.68;
    kit.wheel(axle, [[0, -1.06], [R * 0.8, -1.06], [R * 0.86, -0.92], [R * 0.92, -0.78], [R * 0.62, -0.7], [R * 0.62, -0.62], [R, -0.6], [R * 1.02, -0.24], [R * 0.74, -0.2], [R * 0.86, -0.12], [R * 0.7, -0.06], [R * 0.86, 0.02], [R * 0.74, 0.08], [R, 0.12], [R * 1.02, 0.55], [R * 0.6, 0.6], [R * 0.6, 0.7]], 32, oldBrass, 0.045);
    kit.slab(move(axle, 0, 0, 1.06), Array.from({ length: 6 }, (_, i) => [cos((i / 6) * 2 * PI) * R * 0.98, sin((i / 6) * 2 * PI) * R * 0.98]), 0.42, brass, { bevel: 0.07, top: { own: true, holes: [[0, 0, R * 0.42, 16]] } });
    kit.rope(ray(750.5, 58, 28.35), ray(742.5, 144, 28.35), 0.125, rope, 2.6);
    kit.rope(ray(790.5, 46, 27.55), ray(797, 134, 27.6), 0.125, rope, 2.6);
  }

  // ==== the crane
  {
    kit.on(BONE.still);
    const along = JOINT.clone().sub(HEAD),
      level = V(along.x, 0, along.z).normalize(),
      face = V(-level.z, 0, level.x), // toward us and to the right
      axis = face.clone().add(V(-0.12, 0, 0)).normalize(),
      wheel = frame(HEAD, UP, axis),
      R = 1.1;
    kit.wheel(wheel, [[R * 0.4, -1.12], [R * 0.86, -1.12], [R * 0.88, -0.98], [R * 0.6, -0.86], [R * 0.6, -0.5], [R * 0.96, -0.4], [R, -0.32], [R, -0.06], [R * 0.93, 0], [R * 0.5, 0], [R * 0.5, -0.08], [R * 0.3, -0.08]], 40, oldBrass, 0.04);
    kit.lathe(wheel, [[R * 0.5, -0.07, 0], [0, -0.07, 0]], 32, dark);
    kit.bolt(move(wheel, 0.12, 0, 0), 0.38, brass);
    // Two girders side by side, their faces cut to the picture.
    const plane = frame(HEAD.clone().addScaledVector(face, -0.34), along, face),
      line = [[784, 9], [817, 17.5], [957, 83], [950, 126], [937, 126], [803, 55.5], [784, 47]].map((p) => onto(plane, ...p).slice(0, 2)),
      holes = [c1(537, 126, 24), c1(635, 172, 24), c1(735, 222, 28), c1(815, 262, 26), c1(886, 293, 23), c1(582, 144, 12), c1(681, 199, 10), c1(502, 72, 8), c1(777, 243, 8)];
    kit.slab(plane, line, 0.3, steel, { top: { holes, bolts: [c1(542, 76, 11)] }, under: {} });
    kit.slab(move(plane, 0, 0, -1.15), line, 0.3, dark, { top: null, under: {} });
    // Cross pieces under and between.
    const low = (f, k) => V(line[5][0] + (line[4][0] - line[5][0]) * f, line[5][1] + (line[4][1] - line[5][1]) * f + 0.1, k).applyMatrix4(plane);
    for (let i = 0; i < 5; i++) kit.bar(low(i / 5 + 0.04, -0.3), low((i + 0.8) / 5, -1.2), 0.22, 0.1, V(0, 1, 0.01), dark);
    // The mast: four posts, a broad pierced plate toward us, bars across the open side.
    const foot0 = JOINT.clone().addScaledVector(face, -0.35),
      base = ray(951, 265, 34.4).y,
      M = frame(V(foot0.x, base, foot0.z), level, face),
      tall = JOINT.y - base + 0.3,
      deep = 1.7;
    const front = move(M, 0, 0, 0.2),
      post = [[895, 366], [945, 330], [1000, 400], [1003, 780], [905, 806]].map(([x, y]) => onto(front, ...c1(x, y)).slice(0, 2));
    kit.slab(front, post, 0.22, steel, { top: { holes: [c1(941, 450, 13), c1(945, 531, 20), c1(949, 632, 21)], bolts: [c1(961, 745, 21)] } });
    // The brace that leans against it.
    const slant = move(M, 0, 0, 0.06),
      wing = [[985, 400], [1010, 415], [1076, 706], [1003, 740]].map(([x, y]) => onto(slant, ...c1(x, y)).slice(0, 2));
    kit.slab(slant, wing, 0.16, steel, { top: { holes: [c1(997, 440, 12), c1(999, 497, 17), c1(1013, 574, 11)] } });
    const x0 = post[0][0] + 0.12,
      x1 = x0 + 1.6,
      corner = (x, y, z) => V(x, y, z).applyMatrix4(M);
    for (const [x, z] of [[x0, -0.05], [x0, -deep], [x1, -deep]]) kit.bar(corner(x, 0, z), corner(x, tall - 0.5, z), 0.3, 0.3, level.clone().negate(), dark);
    const across = (y0, y1, w, p = dark) => kit.bar(corner(x0 - 0.1, y0, -0.05), corner(x0 - 0.1, y1, -deep), w, 0.1, level.clone().negate(), p);
    across(2.9, 2.9, 0.26, oldBrass);
    across(0.55, 0.55, 0.3, oldBrass);
    across(2.0, 0.7, 0.18);
    across(3.1, 4.4, 0.18);
    across(4.6, 4.6, 0.4);
    // What fills the mast's far side, so that it reads as a dark cage.
    kit.box(frame(corner((x0 + x1) / 2 + 0.25, tall / 2 - 0.2, -deep / 2 - 0.35), level, face), 0.9, tall - 0.6, 0.9, dark, { front: null });
    // Strut from the arm down to the back post.
    kit.bar(ray(...c1(655, 352).slice(0, 2), 34.6), ray(...c1(792, 548).slice(0, 2), 36.6), 0.2, 0.16, V(-1, 0, 1), dark);
    kit.bar(ray(...c1(745, 395).slice(0, 2), 35.4), ray(...c1(780, 330).slice(0, 2), 35.6), 0.14, 0.12, V(-1, 0, 1), dark);
    // The disc at the joint.
    const joint = frame(JOINT.clone().addScaledVector(face, -0.05), UP, face);
    kit.wheel(joint, [[0.5, -0.5], [0.86, -0.5], [0.86, 0], [0, 0]], 36, oldBrass, 0.05);
    kit.lathe(joint, [[0.42, 0, 0], [0.42, 0.12, 0.3], [0.36, 0.17, 1], [0, 0.17]], 28, oldBrass);
    kit.bolt(move(joint, 0, 0, 0.16), 0.3, brass);
    for (const a of [0.5, 1.8, 3.1, 4.4]) kit.bolt(move(joint, cos(a) * 0.62, sin(a) * 0.62, 0), 0.05, dark);
    // The round turret.
    const c = corner(0.25, 0, -0.9).setY(base - 1.45),
      T0 = frame(c, V(1, 0, 0), UP),
      r = 2.5;
    kit.wheel(T0, [[r + 0.25, -1.4], [r + 0.25, 0.22], [r - 0.02, 0.26], [r - 0.02, 0.92], [r + 0.16, 0.95], [r + 0.16, 1.38], [r - 0.12, 1.45], [0, 1.45]], 48, steel, 0.04);
    for (let i = 0; i < 9; i++) {
      const a = -PI / 2 - 1.35 + i * 0.34,
        o = V(cos(a), sin(a), 0),
        q = V(o.x * (r - 0.02), o.y * (r - 0.02), 0.6).applyMatrix4(T0),
        n = V(o.x, 0, -o.y);
      kit.box(frame(q, V(0, 1, 0), n), 0.72, 0.3, 0.18, dark, { back: null });
      if (i % 2) kit.bolt(frame(V(o.x * (r + 0.16), o.y * (r + 0.16), 1.17).applyMatrix4(T0), UP, n), 0.11, brass);
    }
    const bulbAt = (px, py, R, n) => {
      // Where the pixel's ray meets the ring of radius R around the turret.
      const e = ray(px, py, 1).sub(V(0, 1.6, 0)),
        A = e.x * e.x + 1,
        B = 2 * (e.x * -c.x - (0 - c.z) * 1),
        C = c.x * c.x + c.z * c.z - R * R,
        k = (-B - Math.sqrt(max(0, B * B - 4 * A * C))) / (2 * A),
        q = ray(px, py, k);
      return { q, n: n ?? V(q.x - c.x, 0, q.z - c.z).normalize() };
    };
    for (const [x, y, s] of [[823, 803, 0.12], [874, 797, 0.12]]) {
      const { q, n } = bulbAt(...c1(x, y).slice(0, 2), r + 0.18);
      kit.bulb(frame(q, UP, n), s);
      lamps.push({ at: q.clone().addScaledVector(n, 0.1), r: s });
    }
    for (const [x, y] of [[953, 896]]) {
      const { q, n } = bulbAt(...c1(x, y).slice(0, 2), r);
      kit.bolt(frame(q, UP, n), 0.22, brass);
    }
    // The stepped housing behind it.
    {
      const e = ray(972, 262, 38.6).setY(WALL_Y - 0.6),
        rise = (py) => ray(1000, py, 37.5).y - e.y,
        [h1, h2, h3, h4] = [232, 246, 260, 276].map(rise);
      kit.wheel(frame(e, V(1, 0, 0), UP), [[2.65, -0.5], [2.65, h4], [2.35, h4 + 0.02], [2.35, h3], [1.95, h3 + 0.02], [1.95, h2], [1.45, h2 + 0.02], [1.45, h1], [0, h1]], 28, dark, 0.05);
      for (const [a, R, y] of [[0.35, 2.65, h4 - 0.55], [0.9, 2.65, h4 - 0.55], [0.3, 2.35, h3 - 0.3], [0.95, 2.35, h3 - 0.3]])
        kit.box(frame(V(e.x + cos(a) * R, e.y + y, e.z + sin(a) * R), V(-sin(a), 0, cos(a)).negate(), V(cos(a), 0, sin(a))), 0.6, 0.3, 0.14, steel, { back: null });
    }
    for (const [x, y, d, s] of [[1109, 719, 37, 0.13], [1166, 803, 36.6, 0.08], [1041, 694, 37, 0.1]]) {
      const q = ray(...c1(x, y).slice(0, 2), d);
      kit.bulb(frame(q.clone().add(V(0, -s * 0.6, 0)), V(1, 0, 0), UP), s);
      lamps.push({ at: q, r: s });
    }
    kit.low(plane.clone().multiply(new T.Matrix4().makeTranslation(along.length() / 2, 0, -0.6)), along.length(), 0.9, 1.2);
    kit.low(frame(corner(0.3, tall / 2, -0.8), level, face), 1.4, tall, 1.6);
    kit.low(frame(c.clone().add(V(0, 0.7, 0)), V(1, 0, 0), V(0, 0, 1)), 3.6, 1.5, 3.6);
  }

  // ==== pulleys on the left
  const pulley = (px, back, d, r, base, wide, plate) => {
    const axis = V(0.76, 0, 0.65),
      o = ray(...px, d),
      w = frame(o, UP, axis),
      L = back;
    kit.on(BONE.still);
    kit.wheel(w, [[r * 0.4, -0.42], [r * 0.96, -0.42], [r, -0.36], [r, -0.04], [r * 0.94, 0.02], [r * 0.9, 0.02], [r * 0.88, -0.02], [0, -0.02]], 36, oldBrass, 0.04);
    kit.wheel(w, [[r * 0.4, -L], [r * 0.74, -L], [r * 0.8, -L * 0.94], [r * 0.52, -L * 0.8], [r * 0.52, -L * 0.72], [r * 0.8, -L * 0.6], [r * 0.8, -L * 0.52], [r * 0.4, -L * 0.48], [r * 0.4, -0.3]], 28, oldBrass, 0.04);
    kit.wheel(w, [[r * 0.4, -0.03], [r * 0.4, 0.13], [r * 0.34, 0.2], [0, 0.2]], 28, brass, 0.03);
    kit.bolt(move(w, 0, 0, 0.18), r * 0.25, brass);
    for (let i = 0; i < 7; i++) kit.bolt(move(w, cos(i * 0.9) * r * 0.68, sin(i * 0.9) * r * 0.68, -0.02), 0.05, dark);
    const y0 = base,
      p = (x, z, y) => o.clone().addScaledVector(axis, z).add(V(x * 0.65, 0, x * -0.76)).setY(y);
    // A pierced plate in front, straps from the axle to the ground around it.
    const f = frame(p(0, -0.5, y0), V(0.96, 0, -0.28), V(0.28, 0.02, 0.96)),
      h = o.y - y0;
    kit.slab(f, [[-0.68 * wide, 0], [0.68 * wide, 0], [0.5 * wide, h], [-0.5 * wide, h]], 0.18, steel, { top: { own: true, holes: plate.map((u) => [0, h * u, 0.15 * wide, u < 0.3 ? 4 : 14]) } });
    for (const [x, z, s, q] of [[-0.9, -0.75, 0.36, oldBrass], [-1.15, -L, 0.34, dark], [1.1, -0.7, 0.34, dark], [0.9, -L, 0.3, dark]]) kit.bar(p(x * wide, z - 0.25 * Math.sign(-x), y0), p(x * 0.1, z, o.y + 0.1), s * wide, 0.14, V(0.3, 0, 1), q);
    kit.bar(p(-0.62 * wide, -0.72, y0 + h * 0.36), p(-0.75 * wide, -L, y0 + h * 0.36), 0.2, 0.1, V(-0.6, 0, 1), oldBrass);
    kit.low(frame(p(0, -L / 2, y0 + h / 2 + 0.3), axis, UP), L, 1.2 * wide, h);
    return o;
  };
  const D1 = -spot(508, 381, WALL_Y - 0.6).z,
    D2 = -spot(240, 553, 10.1).z,
    big = pulley([540, 277], 2.1, D1, D1 / 31, WALL_Y - 0.62, 1, [0.72, 0.5, 0.3, 0.14]);
  pulley([260, 478], 1.7, D2, D2 / 39, 10.1, 0.85, [0.6]);
  // Bulges of chain: pixel paths at a depth, laid link by link.
  const chains = [
    { pitch: 0.55, size: 1.6, line: [[476, 292, 1.4], [452, 312, 1.4], [423, 342, 1.2], [388, 387, 1], [347, 432, 0.7], [317, 451, 0.4], [281, 468, 0.2], [262, 468, 0.6]].map(([x, y, d], i) => ray(x, y, d + D1 + ((D2 - D1) * i) / 7)) },
    { pitch: 0.52, size: 1.5, line: [[556, 262, 1], [568, 300, 0.8], [577, 345, 0.7], [586, 384, 0.7]].map(([x, y, d]) => ray(x, y, D1 + d)) },
    { pitch: 0.62, size: 1.7, line: [[1496, 446, 36], [1512, 463, 36], [1536, 485, 36], [1580, 512, 36], [1650, 530, 36]].map((p) => ray(...p)) },
  ];
  // The turret and the big pulley stand in his way.
  const mast = ray(951, 265, 36.6),
    blocks = [{ x: mast.x, z: mast.z, r: 2.7, y: WALL_Y + 3, tall: 3.5 }, { x: big.x - 0.6, z: big.z - 0.6, r: 1.2, y: WALL_Y + 3, tall: 4 }];
  return { kit, tops, girders, nuts, lamps, chains, blocks };
}
