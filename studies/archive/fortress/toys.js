// Saw and Bomb of the magnet fortress, built where the picture shows them. They rest in the pose of the picture;
// only Saw's blades are turned to it (see BLADES), because they must spin around their own axis.
import * as T from 'three';
import { windKey } from '../valley/bullies.js';
import { C, V, makeKit, zoom } from './toys-kit.js';
import { HOMES, ray } from './place.js';
import { GLOWS } from './toys-glow.js';

const { sin, cos, PI } = Math;
export const SAW = { size: 0.86, turn: -0.24 };
export const BOMB = { size: 0.72, turn: -0.62 };
export const homeOf = (kind, { size, turn }) => new T.Matrix4().compose(HOMES[kind], new T.Quaternion().setFromEuler(new T.Euler(0, turn, 0)), V(size, size, size));
// Where the blades are, how their top leans and where their axis points.
export const BLADES = {
  left: { at: [434, 623.5, 26.6], up: [0.12, 1, 0], axis: [0.998, -0.12, 0.02], big: 69 },
  right: { at: [606, 631, 26.0], up: [0.12, 1, 0.02], axis: [0.92, -0.1, 0.39], big: 65.5 },
};
export const bladeTurn = ({ up, axis }) => {
  const x = V(...axis).normalize(), z = x.clone().cross(V(...up)).normalize();
  return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, z.clone().cross(x), z));
};
const start = (kind, how) => {
  const kit = makeKit(homeOf(kind, how));
  return { ...kit, at: (x, y, d) => kit.P(x, y, d).toArray() };
};

export function saw() {
  const { t, P, at, looking, through, block, pts, slab, draw, holes, seam, bolt, disc, out } = start('saw', SAW),
    q = zoom(390, 520, 5.7),
    // Pixels of the enlarged crop, with distances moved a little towards us.
    z = (list) => q(list).map(([x, y, d]) => (d === undefined ? [x, y] : [x, y, d - 0.3])),
    hz = (list) => q(list).map(([x, y], i) => [x, y, list[i][2] / 5.7, (list[i][3] ?? list[i][2]) / 5.7]),
    rest = {
      body: at(513, 645, 26.9), head: at(512, 616, 26.9), crest: at(520, 551, 26.9), left: at(...BLADES.left.at), right: at(...BLADES.right.at),
      footL: at(480, 696, 26.8), footR: at(545, 696, 26.8), key: at(520, 636, 28), armL: at(440, 623, 26.7), armR: at(600, 630, 26.7), legL: at(484, 690, 26.8), legR: at(544, 690, 26.8),
    },
    id = Object.keys(rest),
    on = (n) => t.on(id.indexOf(n));
  // ---- chest: two folded plates in front, a cut stone behind
  on('body');
  {
    const U = through(...pts(z([[545, 545, 26.45], [835, 552, 26.35], [500, 672, 26.15]]))),
      p = z([[545, 545], [835, 552], [835, 684], [500, 672]]).map(([x, y]) => U.on(x, y)),
      L = through(p[3], p[2], P(...z([[560, 803, 26.45]])[0])),
      l = z([[560, 803], [835, 814]]).map(([x, y]) => L.on(x, y)),
      r = pts(z([[907, 505, 27.1], [942, 575, 27.0], [942, 700, 26.95], [892, 802, 27.1]]));
    block([...p, ...l, ...r, ...pts(z([[612, 842, 26.8], [842, 850, 26.8], [870, 830, 27.4], [560, 540, 28], [890, 510, 28.1], [520, 660, 28.2], [928, 690, 28.2], [580, 800, 28], [866, 800, 28]]))], { paint: C.red, bevel: 0.024 });
    const R = through(p[1], r[1], p[2]), Q = through(p[2], r[2], l[1]);
    seam(U, z([[686, 556], [668, 622], [655, 681]]));
    seam(L, z([[655, 676], [680, 752], [712, 818]]));
    holes(U, hz([[570, 612, 14, 17], [777, 610, 15, 17], [668, 628, 6, 13]]));
    holes(L, hz([[582, 743, 15, 13], [788, 747, 16, 13], [628, 792, 11, 6]]));
    holes(R, hz([[890, 612, 7, 14]]));
    holes(Q, hz([[880, 752, 6, 10]]));
  }
  disc(z([[690, 540, 27.2]])[0], [0, 1, 0.05], 19, 0.3, C.black, 0.8);

  // ---- head
  on('head');
  {
    const F = looking(z([[690, 370, 26.45]])[0], [0.04, -0.27, 0.95]),
      s = slab(F, z([[497, 222], [506, 212], [826, 199], [837, 208], [862, 516], [853, 527], [530, 534], [520, 526]]), [z([[837, 208]])[0], z([[889, 182, 27.85]])[0]], { paint: C.yellow, bevel: 0.03 });
    const g = (l, p, up) => draw(F, z(l), p, up);
    for (const l of [[[550, 293], [643, 335], [578, 369]], [[708, 335], [786, 270], [793, 347]], [[560, 400], [628, 428], [645, 410], [680, 432], [715, 400], [755, 420], [808, 376], [772, 455], [745, 437], [690, 470], [655, 452], [620, 467]]]) g(l, C.brown, 0.006);
    for (const l of [[[582, 367], [604, 343], [638, 338]], [[714, 337], [772, 344], [750, 362]]]) g(l, C.hot, 0.012);
    g([[620, 467], [655, 452], [690, 470], [745, 437], [772, 455], [782, 474], [745, 490], [650, 490]], C.glow, 0.012);
    for (const [x, y] of q([[530, 253], [799, 238], [553, 501], [824, 489]])) bolt(F, x, y, 3.3);
    const S = s.side(3);
    holes(S, hz([[864, 242, 5, 8], [870, 346, 4, 8], [888, 474, 7, 14]]));
    holes(F, hz([[686, 515, 5, 7], [660, 241, 3, 5]]));
    block(pts(z([[553, 212, 26.7], [835, 200, 26.7], [835, 176, 26.75], [553, 184, 26.75], [570, 180, 27.7], [850, 172, 27.7], [850, 190, 27.7], [570, 200, 27.7]])), { paint: C.black, bevel: 0.015 });
  }
  on('crest');
  {
    const c = pts(z([[663, 178, 26.75], [756, 176, 26.7], [776, 105, 26.85], [823, 178, 27.4], [692, 104, 26.9]])),
      on2 = (S, x, y) => S.on(...z([[x, y]])[0]),
      A = through(c[0], c[1], c[2]), B = through(c[1], c[3], c[2]), tip = on2(B, 861, 43), top = through(c[4], c[2], tip),
      a = [c[0], c[1], c[2], on2(A, 692, 104), on2(top, 738, 52), tip, c[3], P(...z([[735, 178, 27.5]])[0])];
    block(a, { paint: C.red, bevel: 0.02, flat: 0.9 });
    holes(through(a[1], a[6], a[2]), hz([[810, 118, 6, 10]]), 0.02);
  }
  // ---- blades, in their resting place: they turn around x
  const turnTo = new T.Matrix4().makeRotationY(PI / 2);
  for (const n of ['left', 'right']) {
    on(n);
    const b = BLADES[n],
      R = ray(...b.at).distanceTo(ray(b.at[0], b.at[1] + b.big, b.at[2])) / SAW.size,
      m = turnTo.clone().setPosition(...rest[n]),
      line = [];
    for (let i = 0; i < 12; i++)
      for (const [a, r] of [[-15, 0.785], [-13, 0.785], [-5, 0.965], [-3, 1], [3.5, 1], [5, 0.96]]) {
        const w = PI / 2 + (((n === 'left' ? 7 : -8) - i * 30 - a) * PI) / 180;
        line.push([cos(w) * R * r, sin(w) * R * r]);
      }
    t.plate(line, -0.32, 0, { paint: C.yellow, at: m, bevel: 0.03, band: 0.05 });
    for (const s of [1, -1]) {
      const f = s > 0 ? m.clone() : m.clone().multiply(new T.Matrix4().makeRotationY(PI)).multiply(new T.Matrix4().makeTranslation(0, 0, 0.32)),
        spin = f.clone().multiply(new T.Matrix4().makeRotationX(PI / 2)),
        o = (x, y, r0, r1 = r0) => Array.from({ length: 9 }, (_, i) => [x + cos((i / 9) * 2 * PI) * r0, y + sin((i / 9) * 2 * PI) * r1]);
      t.turned([[R * 0.665, 0], [R * 0.665, 0.035, 0.7], [R * 0.645, 0.055, 0.8], [R * 0.44, 0.055]], 40, { paint: C.black, at: spin });
      t.plate(Array.from({ length: 10 }, (_, i) => [cos((i / 10) * 2 * PI) * R * 0.465, sin((i / 10) * 2 * PI) * R * 0.465]), 0.04, 0.12, { paint: C.red, at: f, bevel: 0.022 });
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * 2 * PI + 0.35;
        t.decal(o(cos(a) * R * 0.345, sin(a) * R * 0.345, 0.045, 0.055), 0.125, { paint: C.dark, at: f }, C.pale);
      }
      for (let i = 0; i < 12; i++) {
        const a = ((i * 30 + 14) * PI) / 180;
        t.decal(o(cos(a) * R * 0.76, sin(a) * R * 0.76, 0.028), 0.005, { paint: C.dark, at: f });
      }
      const r = R * 0.17;
      t.turned([[r * 1.05, 0.1], [r * 1.05, 0.2, 0.6], [r * 0.94, 0.25, 0.4], [r * 0.6, 0.26], [r * 0.56, 0.33], [r * 0.3, 0.4], [0, 0.41]], 18, { paint: C.brass, wear: 0, at: spin });
    }
  }
  // ---- arms
  on('armL');
  {
    const ax = [0.996, -0.05, 0.1], tube = (x, y, d, r, long, p, n) => {
      const F = looking([x, y, d], ax), m = out(F, x, y);
      t.turned([[r - 0.03, 0], [r, 0.03, 1], [r, long - 0.03, 1], [r - 0.03, long, 1], [0, long]], n, { paint: p, at: m });
    };
    tube(...z([[250, 590, 26.85]])[0], 0.36, 0.3, C.brass, 20);
    {
      const M = looking(z([[262, 594, 26.85]])[0], ax), ring = (h, k) => Array.from({ length: 8 }, (_, i) => V(cos(((i + 0.5) / 8) * 2 * PI) * 0.33 * k, sin(((i + 0.5) / 8) * 2 * PI) * 0.33 * k, h).applyMatrix4(M.at));
      block([...ring(0, 0.94), ...ring(0.05, 1), ...ring(1.0, 1)], { paint: C.blue, bevel: 0.015, flat: 0.99 });
    }
    const F = looking(z([[460, 625, 26.5]])[0], [0.15, -0.1, 1]),
      s = slab(F, z([[410, 560], [540, 563], [540, 697], [416, 690]]), [z([[410, 560]])[0], z([[447, 503, 27.35]])[0]], { paint: C.blue });
    holes(F, hz([[467, 615, 14, 17]]));
    holes(s.side(0), hz([[475, 531, 13, 10]]));
  }
  on('armR');
  {
    const F = looking(z([[950, 640, 26.65]])[0], [0.15, -0.1, 1]),
      s = slab(F, z([[877, 575], [1090, 568], [1090, 717], [895, 710]]), [z([[877, 575]])[0], z([[932, 508, 27.4]])[0]], { paint: C.blue });
    holes(F, hz([[933, 637, 13, 16], [989, 692, 6, 7]]));
    // The axle, hidden behind the blade in the picture.
    const a = V(...rest.right), b = P(...z([[1010, 625, 26.95]])[0]), n = a.clone().sub(b).normalize(), x = V(0, 1, 0).cross(n).normalize(),
      ring = (c, r) => Array.from({ length: 8 }, (_, i) => c.clone().addScaledVector(x, cos((i / 4) * PI) * r).addScaledVector(n.clone().cross(x), sin((i / 4) * PI) * r));
    block([...ring(b, 0.26), ...ring(a.clone().addScaledVector(n, -0.42), 0.26)], { paint: C.brass, flat: 0.8 });
    holes(s.side(0), hz([[960, 543, 13, 12]]));
  }
  // ---- legs and boots
  const leg = (n, f, b, h, s) => {
    on(n);
    const F = through(...pts(z([f[0], f[1], f[2]]))), p = pts(z(f)), r = pts(z(b));
    block([...p, ...r], { paint: C.red, flat: 0.96 });
    holes(F, hz(h));
    holes(through(p[1], r[0], p[2]), hz(s));
  };
  leg('legL', [[560, 795, 26.7], [618, 795, 26.65], [590, 940, 26.65], [496, 940, 26.7]], [[664, 830, 27.2], [636, 940, 27.2], [560, 940, 27.4], [600, 800, 27.4]], [[563, 852, 8, 10], [550, 880, 8, 7]], [[608, 902, 6, 9]]);
  leg('legR', [[783, 800, 26.7], [874, 800, 26.65], [891, 940, 26.65], [810, 940, 26.7]], [[900, 795, 27.2], [936, 940, 27.2], [850, 940, 27.4], [820, 800, 27.4]], [[838, 892, 9, 10]], [[905, 885, 8, 15]]);
  const boot = (n, a, b, front, side, slot) => {
    on(n);
    const p = pts(z(a)), r = pts(z(b));
    block(p, { paint: C.blue, flat: 0.95 });
    block(r, { paint: C.blue, flat: 0.95 });
    holes(through(p[0], p[1], p[2]), hz(front));
    holes(through(p[1], p[6], p[3]), hz(side), 0.02);
    draw(through(r[2], r[3], r[0]), z(slot), C.dark, 0.02);
  };
  boot('footL', [[385, 1000, 26.5], [530, 1003, 26.45], [383, 1062, 26.5], [530, 1063, 26.45], [418, 968, 26.8], [560, 971, 26.75], [651, 1005, 27.3], [650, 1063, 27.3], [440, 968, 27.6], [440, 1060, 27.7]],
    [[472, 924, 26.9], [576, 922, 26.85], [457, 968, 26.8], [560, 973, 26.75], [600, 930, 27.0], [648, 942, 27.3], [651, 1010, 27.35], [460, 1000, 26.9], [490, 924, 27.6], [640, 1005, 27.7]],
    [[453, 1021, 13, 11], [495, 1013, 4]], [[600, 1020, 7, 9]], [[500, 962], [512, 955], [540, 957], [536, 968], [505, 969]]);
  boot('footR', [[770, 1003, 26.5], [920, 1003, 26.45], [770, 1062, 26.5], [920, 1063, 26.45], [790, 973, 26.8], [928, 975, 26.75], [985, 992, 27.1], [986, 1063, 27.1], [800, 968, 27.6], [800, 1060, 27.7]],
    [[797, 928, 26.9], [905, 927, 26.85], [789, 975, 26.8], [924, 978, 26.75], [950, 925, 27.2], [961, 988, 27.2], [800, 1000, 26.9], [810, 926, 27.6], [940, 1000, 27.7]],
    [[830, 1023, 11, 11], [892, 1020, 4, 7]], [[962, 1018, 6, 12]], [[832, 966], [845, 961], [872, 962], [870, 972], [838, 972]]);
  on('key');
  windKey(t, ...rest.key, 0.55, 0.3);
  GLOWS.saw = { head: [[...at(512, 588, 26.1), 1.2, 0.05]] };
  return { t, rest, id, tall: 5.13, wide: 1.5, chest: 2 };
}

export function bomb() {
  const { t, P, at, looking, through, block, pts, draw, holes, seam, bolt } = start('bomb', BOMB),
    q = zoom(1200, 490, 6),
    z = (list) => q(list).map(([x, y, d]) => (d === undefined ? [x, y] : [x, y, d + 0.7])),
    hz = (list) => q(list).map(([x, y], i) => [x, y, list[i][2] / 6, (list[i][3] ?? list[i][2]) / 6]),
    rest = {
      body: at(1296, 690, 24.8), fuse: at(1318, 565, 24.8), star: at(1314, 540, 24.4), footL: at(1246, 708, 24), footR: at(1355, 708, 23.8),
      key: at(1325, 640, 26.7), legL: at(1250, 705, 24.4), legR: at(1350, 705, 24.2),
    },
    id = Object.keys(rest),
    on = (n) => t.on(id.indexOf(n)),
    F = looking(z([[500, 800, 22.75]])[0], [-0.66, -0.04, 0.75]);
  on('body');
  // Bent sheet: the front goes down in facets, the side too, and every facet is flat. `lean`: how far the front
  // corner on the right goes back from the front plane at each fold.
  const sheet = (rows, deep, lean) => {
    const px = rows.map((r) => q(r)), out = [];
    let A, S;
    px.forEach(([fl, fr, br], i) => {
      const b = F.on(...fr, lean[i]);
      if (!i) {
        const a = F.on(...fl, lean[0]), d = P(...br, deep), b2 = F.on(...px[1][1], lean[1]);
        A = through(a, b, b2);
        S = through(b, d, b2);
        out.push([a, b, d]);
      } else {
        const [a0, b0, d0] = out[i - 1];
        A = through(a0, b0, b);
        S = through(b0, d0, b);
        out.push([A.on(...fl), b, S.on(...br)]);
      }
    });
    // The far corner, and all of it turned half around for the back.
    return out.map(([a, b, d]) => [a, b, d, a.clone().add(d).sub(b)]);
  };
  const [r1, r2, r3, r4, r5] = sheet([[[110, 630], [880, 660], [1135, 755]], [[50, 815], [882, 862], [1152, 950]], [[70, 965], [810, 1022], [1072, 1115]], [[250, 1190], [690, 1208], [962, 1205]], [[385, 1255], [740, 1280], [850, 1230]]], 25.6, [0, 0.03, -0.1, -0.6, -1.0]);
  block([...r1, ...r2, ...r3, ...r4, ...r5], { paint: C.red, bevel: 0.024, flat: 0.998 });
  const [u1, u2] = sheet([[[165, 580], [856, 606], [1087, 692]], [[412, 440], [766, 455], [930, 516]]], 25.5, [-0.05, -0.75]);
  block([...u1, ...u2], { paint: C.red, bevel: 0.024, flat: 0.99 });
  const [g1, g2] = sheet([[[150, 575], [862, 600], [1082, 680]], [[150, 690], [868, 720], [1092, 790]]], 25.4, [-0.16, -0.16]);
  block([...g1, ...g2], { paint: C.black, bevel: 0.01 });
  holes(through(u1[0], u1[1], u2[1]), hz([[420, 480, 20, 13], [548, 485, 21, 14], [718, 493, 23, 13]]));
  holes(through(u1[1], u1[2], u2[1]), hz([[848, 520, 10, 20], [940, 567, 12, 16], [990, 620, 7, 12], [886, 582, 6, 7]]));
  holes(through(r1[0], r1[1], r2[1]), hz([[140, 705, 18, 22], [808, 735, 23, 25]]));
  holes(through(r2[0], r2[1], r3[1]), hz([[112, 890, 13, 24], [785, 918, 20, 22]]));
  const low = through(r3[0], r3[1], r4[1]);
  holes(low, hz([[160, 1018, 12, 16], [262, 1112, 21, 24], [443, 1127, 28, 25], [636, 1142, 22, 24]]));
  seam(low, z([[432, 1085], [440, 1125], [446, 1186]]));
  const s1 = through(r1[1], r1[2], r2[1]), s2 = through(r2[1], r2[2], r3[1]), s3 = through(r3[1], r3[2], r4[1]);
  holes(s1, hz([[937, 775, 14, 32], [1028, 805, 12, 32], [1100, 835, 12, 24]]));
  holes(s2, hz([[900, 960, 14, 28], [993, 985, 14, 28], [1070, 1020, 13, 26]]));
  holes(s3, hz([[828, 1127, 19, 22], [935, 1145, 11, 20]]));
  seam(s1, z([[1019, 722], [1026, 805], [1032, 906]]));
  seam(s2, z([[1032, 916], [1000, 990], [960, 1068]]));
  seam(s3, z([[958, 1078], [905, 1140], [868, 1190]]));
  // ---- the face plate
  const G = looking(z([[470, 780, 22.35]])[0], [-0.66, -0.04, 0.75]);
  t.plate(G.flat(z([[258, 507], [728, 526], [744, 548], [686, 1030], [634, 1056], [205, 1040], [168, 982], [213, 552]])), -0.34, 0, { paint: C.gold, at: G.at, bevel: 0.035, band: 0.05 });
  const g = (l, p, up) => draw(G, z(l), p, up);
  for (const l of [[[285, 610], [402, 682], [298, 740]], [[492, 700], [640, 617], [620, 757]], [[278, 890], [362, 803], [418, 843], [490, 808], [560, 880], [570, 930], [555, 937], [488, 893], [425, 930], [380, 888], [318, 922]]]) g(l, C.brown, 0.006);
  for (const l of [[[322, 732], [376, 700], [366, 726], [350, 732]], [[522, 722], [612, 752], [566, 768]]]) g(l, C.glow, 0.012);
  g([[318, 922], [380, 888], [425, 930], [488, 893], [555, 937], [522, 970], [352, 968]], C.glow, 0.012);
  for (const [x, y] of q([[262, 562], [676, 578], [218, 972], [617, 998]])) bolt(G, x, y, 5.6);
  holes(G, hz([[486, 738, 5, 14]]));
  // ---- fuse and star
  on('fuse');
  block(pts(z([[513, 455, 23.9], [527, 412, 23.95], [700, 416, 23.7], [716, 460, 23.6], [766, 440, 24.3], [766, 470, 24.3], [560, 412, 24.7], [560, 455, 24.7]])), { paint: C.black });
  block(pts(z([[650, 345, 24.0], [716, 358, 23.8], [768, 335, 24.3], [650, 430, 24.0], [716, 445, 23.8], [768, 455, 24.3], [700, 340, 24.5], [700, 440, 24.5]])), { paint: C.black });
  block(pts(z([[628, 292, 23.8], [650, 347, 24.0], [716, 360, 23.8], [768, 336, 24.3], [712, 248, 24.1], [660, 240, 23.9], [690, 260, 24.3], [700, 330, 24.5]])), { paint: C.black });
  on('star');
  {
    const S = looking(z([[600, 210, 23.3]])[0], [-0.55, -0.12, 0.83]),
      o = { paint: { ...C.gold, glow: 0.8 }, at: S.at },
      p = S.flat(z([[515, 75], [608, 135], [708, 48], [676, 178], [812, 190], [668, 243], [705, 343], [603, 283], [525, 375], [543, 245], [428, 232], [540, 180]])).map(([x, y]) => V(x, y, 0)),
      c = S.flat(z([[600, 210]]))[0];
    for (const s of [1, -1])
      for (let i = 0; i < 12; i++) {
        const [a, b] = [p[i], p[(i + 1) % 12]].map((v) => v.clone().setZ(s > 0 ? 0 : -0.2)),
          m = V(c[0], c[1], s > 0 ? 0.2 : -0.36),
          n = b.clone().sub(a).cross(m.clone().sub(a)).normalize(),
          turn = n.z * s < 0;
        if (turn) n.negate();
        const v = [t.put(a, n, o, 0.6), t.put(b, n, o, 0.6), t.put(m, n, o, 0.2)];
        turn ? t.tri(v[1], v[0], v[2]) : t.tri(...v);
        if (s > 0) {
          const e = [a, b, b.clone().setZ(-0.2), a.clone().setZ(-0.2)],
            w = V(b.y - a.y, a.x - b.x, 0).normalize(),
            fl = w.dot(a.clone().add(b).multiplyScalar(0.5).sub(V(c[0], c[1], 0))) < 0;
          if (fl) w.negate();
          const k = e.map((v0) => t.put(v0, w, { ...o, paint: C.amber }, 0.5));
          b.clone().sub(a).cross(V(0, 0, -1)).dot(w) > 0 ? (t.tri(k[0], k[1], k[2]), t.tri(k[0], k[2], k[3])) : (t.tri(k[0], k[2], k[1]), t.tri(k[0], k[3], k[2]));
        }
      }
  }
  // ---- boots, in two steps
  const boot = (n, a, b, front, side, slots, extra) => {
    on(n);
    const p = pts(z(a)), r = pts(z(b));
    block(p, { paint: C.blue, flat: 0.95 });
    block(r, { paint: C.blue, flat: 0.95 });
    holes(through(p[0], p[1], p[2]), hz(front), 0.015);
    holes(through(p[1], p[4], p[3]), hz(side), 0.03);
    if (extra) holes(through(p[5], p[0], p[2]), hz(extra), 0.03);
    holes(through(r[2], r[3], r[0]), hz(slots), 0.02);
  };
  boot('footL', [[45, 1318, 22.6], [240, 1330, 22.4], [40, 1400, 22.6], [240, 1405, 22.4], [472, 1305, 23.6], [108, 1272, 22.95], [290, 1278, 22.8], [478, 1410, 23.6], [200, 1290, 24.2], [200, 1400, 24.3]],
    [[155, 1208, 23.2], [342, 1207, 23.1], [118, 1278, 22.95], [300, 1282, 22.85], [465, 1243, 23.9], [466, 1312, 23.9], [330, 1330, 22.95], [130, 1310, 23.0], [250, 1207, 24.3], [250, 1310, 24.4]],
    [[128, 1356, 19, 14], [195, 1350, 10, 12]], [[318, 1350, 10, 15], [415, 1345, 9, 12]], [[190, 1262, 24, 10]]);
  boot('footR', [[828, 1328, 22.4], [990, 1328, 22.45], [830, 1407, 22.4], [995, 1409, 22.45], [1135, 1318, 23.0], [715, 1305, 23.1], [718, 1408, 23.1], [1138, 1411, 23.0], [815, 1278, 22.8], [1000, 1278, 22.85], [1080, 1300, 23.9], [780, 1400, 24.2], [1080, 1405, 24.0]],
    [[797, 1210, 23.1], [936, 1208, 23.0], [806, 1279, 22.85], [962, 1280, 22.85], [1048, 1222, 23.4], [1079, 1292, 23.4], [722, 1300, 23.2], [760, 1230, 23.6], [900, 1207, 24.2], [1040, 1300, 24.3], [800, 1300, 24.3]],
    [[892, 1365, 17, 14]], [[1048, 1365, 14, 13], [1100, 1368, 9, 13]], [[870, 1272, 26, 14], [952, 1262, 8, 8]], [[750, 1352, 8, 18]]);
  for (const d of [-1, 1]) {
    on(d < 0 ? 'legL' : 'legR');
    const c = V(...rest[d < 0 ? 'legL' : 'legR']);
    block([0, 1].flatMap((k) => Array.from({ length: 8 }, (_, i) => V(c.x - 0.3 * d * k + cos((i / 4) * PI) * 0.34, c.y - 0.1 + k * 0.7, c.z - 0.35 + sin((i / 4) * PI) * 0.34))), { paint: C.navy });
  }
  on('key');
  windKey(t, ...rest.key, 0.9, 0.5);
  GLOWS.bomb = { body: [[...at(1272, 645, 22.8), 1.2, 0.05]], star: [[...at(1300, 525, 23.8), 2.4, 0.05]] };
  return { t, rest, id, tall: 7.0, wide: 2.2, chest: 2.8 };
}
