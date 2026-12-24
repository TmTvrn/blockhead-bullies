// The valley, laid out by reading points off scene-A-wind-up-valley.png and
// throwing them back into space through a camera like the one that saw it (shot.js).
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PAINT, Spring } from './bullies.js';
import { clouds as makeClouds } from './paint.js';
import { Toy, at, circle } from './shapes.js';
import { SHOT, ray, spot } from './shot.js';
import { ballTree, coil, coneTree, gear, loaf } from './turned.js';

const { sin, cos, PI, min, max, hypot, sqrt } = Math;
const mix = (a, b, t) => a + (b - a) * t;
const V = (x, y, z) => new T.Vector3(x, y, z);
const FLOOR = -3.8,
  WATER = -2.6,
  SHELF = -1.3;

const spline = (list) => new T.CatmullRomCurve3(list, false, 'centripetal');
const curve = (list, n) => spline(list).getSpacedPoints(n);
function geometry(pos, index, extra = {}) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  for (const [k, [a, n]] of Object.entries(extra)) g.setAttribute(k, new T.Float32BufferAttribute(a, n));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

// ---- planks
export const WOOD = { cream: '#dfbe92', honey: '#dfa066', rose: '#c8a189', blush: '#cfa892', gold: '#f2b444', pale: '#dcb878', plum: '#a5756a' };
// A plank between two lines, with rounded shoulders, sides and closed ends.
// way: along, distance to the side edge, distance to the next end, width of the rim. grain: across, along, own number.
function board(L, R, { deep = 1.35, round = 0.1, end = 0.045, wide = 6, top = WOOD.cream, side = WOOD.gold, rim = 0.42, own = 0, bow = [0, 0] }) {
  const n = L.length - 1, pos = [], way = [], grain = [], index = [], s = [0], colors = [], bands = [],
    ct = new T.Color(top).toArray(), cs = new T.Color(side).toArray();
  for (let i = 1; i <= n; i++) s.push(s[i - 1] + (L[i].distanceTo(L[i - 1]) + R[i].distanceTo(R[i - 1])) / 2);
  const all = s[n], half = [[0, -deep]], rows = [];
  for (const a of [0, 0.25, 0.5, 0.75, 1]) half.push([round * (1 - cos((a * PI) / 2)), -round * (1 - sin((a * PI) / 2))]);
  half.push([max(rim, round * 1.4), 0]);
  const lay = (i, pull, sink) => {
    const l = L[i], r = R[i],
      ahead = V(0, 0, 0).subVectors(L[min(n, i + 1)], L[max(0, i - 1)]).add(V(0, 0, 0).subVectors(R[min(n, i + 1)], R[max(0, i - 1)])).normalize(),
      a = V(0, 0, 0).subVectors(r, l), w = a.length(), row = [],
      add = (u, y) => {
        const p = l.clone().addScaledVector(a, u).addScaledVector(ahead, pull + mix(bow[0], bow[1], i / n) * sin((u / w) * PI)); // seams may bow
        row.push(pos.length / 3);
        pos.push(p.x, p.y + min(y, -sink), p.z);
        way.push(s[i] + pull, min(u, w - u), min(s[i] + pull, all - s[i] - pull), rim);
        grain.push(u, s[i] + pull, own);
        colors.push(...ct);
        bands.push(...cs);
      };
    a.normalize();
    for (const [u, y] of half) add(u, y);
    for (let k = 1; k < wide; k++) add(mix(rim, w - rim, k / wide), 0);
    for (const [u, y] of [...half].reverse()) add(w - u, y);
    rows.push(row);
  };
  const E = [[0, end], [end * 0.3, end * 0.3], [end, 0]];
  for (const [p, d] of E) lay(0, p, d);
  for (let i = 1; i < n; i++) lay(i, 0, 0);
  for (const [p, d] of [...E].reverse()) lay(n, -p, d);
  for (let r = 1; r < rows.length; r++)
    for (let k = 1; k < rows[r].length; k++) {
      const [a, b, c, d] = [rows[r - 1][k - 1], rows[r - 1][k], rows[r][k], rows[r][k - 1]];
      index.push(a, b, c, a, c, d);
    }
  // The two ends, with their own points so that they stay crisp.
  for (const [row, flip] of [[rows[0], 0], [rows.at(-1), 1]]) {
    const o = pos.length / 3;
    for (const v of row) {
      pos.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]);
      way.push(...way.slice(v * 4, v * 4 + 4));
      grain.push(...grain.slice(v * 3, v * 3 + 3));
      colors.push(...ct);
      bands.push(...cs);
    }
    for (let k = 1; k < row.length - 1; k++) index.push(...(flip ? [o, o + k, o + k + 1] : [o, o + k + 1, o + k]));
  }
  return geometry(pos, index, { way: [way, 4], grain: [grain, 3], color: [colors, 3], band: [bands, 3] });
}
// Something to stand on: an outline from above, and how high it is. `lift` is a slope: height gained per unit away from us.
function ground(L, R, h, extra = {}) {
  const line = [...L, ...[...R].reverse()].map((p) => [p.x, p.z]),
    xs = line.map((p) => p[0]),
    zs = line.map((p) => p[1]);
  return { line, h, box: [min(...xs), max(...xs), min(...zs), max(...zs)], dy: 0, lift: 0, z0: 0, ...extra };
}
const highOf = (f, z) => f.h + f.dy + f.lift * (f.z0 - z);
// How far inside the outline, negative outside.
function inside(g, x, z, far = 3) {
  const [a, b, c, d] = g.box;
  if (x < a - far || x > b + far || z < c - far || z > d + far) return -9;
  let is = false,
    best = 1e9;
  for (let i = 0, j = g.line.length - 1; i < g.line.length; j = i++) {
    const [x1, z1] = g.line[i],
      [x2, z2] = g.line[j];
    if (z1 > z !== z2 > z && x < ((x2 - x1) * (z - z1)) / (z2 - z1) + x1) is = !is;
    const dx = x2 - x1,
      dz = z2 - z1,
      t = max(0, min(1, ((x - x1) * dx + (z - z1) * dz) / (dx * dx + dz * dz || 1)));
    best = min(best, hypot(x - x1 - dx * t, z - z1 - dz * t));
  }
  return is ? best : -best;
}
const tint = (g, hex) => {
  const c = new T.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  g.setAttribute('color', new T.BufferAttribute(a, 3));
  // Which way the strokes of the carving run, if nobody said so: straight down the side.
  if (!g.attributes.dome) {
    const d = new Float32Array(n * 2), p = g.attributes.position;
    for (let i = 0; i < n; i++) d.set([(p.getX(i) + p.getZ(i)) * 0.7, p.getY(i)], i * 2);
    g.setAttribute('dome', new T.BufferAttribute(d, 2));
  }
  for (const k of ['uv', 'way']) g.deleteAttribute(k);
  return g;
};

export function makePlace(coats, river, q) {
  const root = new T.Group(),
    floors = [],
    paths = [],
    domes = [],
    blocks = [],
    add = (g, m, name, cast = true, take = true) => {
      const o = new T.Mesh(g, m);
      o.castShadow = cast;
      o.receiveShadow = take;
      o.name = name;
      root.add(o);
      return o;
    };

  // ---- the path. Behind the camera it runs on to a round landing.
  const woods = [], back = (x, z) => V(x, 0, z), P = (list, y = 0) => list.map((p) => (p.isVector3 ? p : spot(...p, y)));
  let own = 0;
  const nearest = (line, p) => line.reduce((b, q, i) => (q.distanceTo(p) < line[b].distanceTo(p) ? i : b), 0);
  const piece = (l, r, n) => { const f = (a) => { const c = spline(a); return a.length > 2 ? c.getSpacedPoints(n) : [a[0], ...Array.from({ length: n - 1 }, (_, i) => a[0].clone().lerp(a[1], (i + 1) / n)), a[1]]; }; return [f(l), f(r)]; };
  const L1 = curve(P([back(-2, 13), back(-6.6, 9), back(-8.6, 3), back(-9.0, -5), back(-8.4, -10), [-30, 1040], [2, 950], [38, 890], [92, 828], [165, 769], [240, 726], [350, 684], [430, 660], [500, 638], [560, 610], [615, 588], [690, 566], [700, 553], [655, 521], [627, 503], [618, 488], [622, 474], [640, 460], [668, 447], [710, 433], [760, 421], [830, 410], [900, 402], [980, 394], [1090, 385]]), 260),
    R1 = curve(P([back(3, 13), back(7, 9), back(7.6, 3), back(6.6, -5), back(4.9, -10.5), [1238, 1030], [1150, 958], [1098, 908], [1064, 869], [1046, 843], [1035, 818], [1030, 793], [1033, 768], [1043, 744], [1060, 722], [1085, 704], [1135, 676], [1172, 649], [1193, 627], [1201, 603], [1196, 582], [1183, 558], [1158, 531], [1128, 509], [1108, 491], [1101, 474], [1108, 458], [1130, 437], [1160, 421], [1236, 397]]), 260),
    // The seams, left end and right end, and between them the paint of a plank: top, left side, right side.
    SEAMS = [null, [[-25, 1008], [1106, 916]], [[110, 818], [1064, 869]], [[430, 660], [1085, 704]], [[600, 592], [1183, 596]], [[690, 550], [1103, 492]], [[640, 460], [1160, 421]], null].map((s, i) => (s ? [nearest(L1, spot(...s[0])), nearest(R1, spot(...s[1]))] : i ? [260, 260] : [0, 0])),
    BOWS = [0, 0.1, 0.95, -0.4, -0.6, -1.2, -1.2, 0],
    W = WOOD,
    PAINTS = [['rose', 'pale'], ['cream', 'pale'], ['rose', 'plum'], ['cream', 'gold'], ['blush', 'gold'], ['blush', 'gold'], ['rose', 'plum']];
  for (let k = 1; k < SEAMS.length; k++) {
    const [a, b] = [SEAMS[k - 1], SEAMS[k]],
      cut = (line, i, j) => Array.from({ length: Math.ceil(max(b[0] - a[0], b[1] - a[1]) / 2.2) + 1 }, (_, u, m = Math.ceil(max(b[0] - a[0], b[1] - a[1]) / 2.2)) => { const f = i + ((j - i) * u) / m, o = min(line.length - 2, f | 0); return line[o].clone().lerp(line[o + 1], f - o); });
    woods.push(board(cut(L1, a[0], b[0]), cut(R1, a[1], b[1]), { top: W[PAINTS[k - 1][0]], side: W[PAINTS[k - 1][1]], own: own++, rim: 0.46, bow: BOWS.slice(k - 1, k + 1) }));
  }
  const thin = (l) => l.filter((_, i) => i % 3 === 0 || i === l.length - 1);
  paths.push(ground(thin(L1), thin(R1), 0, { safe: true }));

  // Second piece, raised, with two paints.
  const H2 = 1.1;
  {
    const l = P([[1108, 362], [1185, 350], [1217, 344], [1222, 339], [1200, 332], [1165, 326], [1128, 321]], H2),
      r = P([[1255, 371], [1300, 364], [1338, 354], [1352, 345], [1344, 336], [1310, 327], [1235, 318]], H2),
      [a, b] = piece(l, r, 40);
    woods.push(board(a.slice(0, 19), b.slice(0, 19), { top: W.cream, side: W.gold, own: own++, deep: 1.15 }), board(a.slice(18), b.slice(18), { top: W.rose, side: W.gold, own: own++, deep: 1.15 }));
    paths.push(ground(a, b, H2, { safe: true }));
  }
  // Up on Walker's hill it climbs a little.
  const lifted = (corners, o, paint, n = 12) => {
    const [a, b] = piece(...[0, 1].map((s) => corners.map((c) => ray(...c[s]))), n),
      z0 = a[0].z, h = (a[0].y + b[0].y) / 2, lift = ((a.at(-1).y + b.at(-1).y) / 2 - h) / (z0 - a.at(-1).z);
    for (const p of [...a, ...b]) p.y = h + lift * (z0 - p.z);
    woods.push(board(a, b, { own: own++, ...paint }));
    const g = ground(a, b, h, { z0, lift, safe: true, ...o });
    paths.push(g);
    return g;
  };
  const top4 = lifted([[[1120, 224, 76.5], [1400, 221, 76.5]], [[1140, 217, 80], [1500, 214, 80]], [[1200, 210, 85], [1540, 208, 85]], [[1290, 205, 92], [1470, 204, 92]]], {}, { top: '#dfba88', side: W.gold, deep: 0.8 }, 16);
  lifted([[[1284, 230, 73.6], [1392, 230, 73.6]], [[1290, 225, 76.4], [1400, 225, 76.4]]], {}, { top: '#dfba88', side: W.gold, deep: 1.0, rim: 0.3 }, 4);

  // Saw's platform and the slab before the hill, both on springs.
  const slabs = [],
    slab = (corners, o, paints, thick) => {
      // corners: front left, front right, back right, back left, as [x, y, d]
      const [a, b, c, d] = corners.map((p) => ray(...p)), mid = V(0, 0, 0).add(a).add(b).add(c).add(d).divideScalar(4),
        w = a.distanceTo(b), l = a.distanceTo(d), z0 = mid.z, lift = (((c.y + d.y) - (a.y + b.y)) / 2) / (((a.z + b.z) - (c.z + d.z)) / 2),
        flat = (p) => p.clone().setY(mid.y + lift * (z0 - p.z)).sub(mid), [A, B, C, D] = [a, b, c, d].map(flat), geo = [];
      let u = 0;
      for (const [k, top, side] of paints) {
        const q = [A.clone().lerp(B, u), A.clone().lerp(B, k), D.clone().lerp(C, u), D.clone().lerp(C, k)];
        const [p1, p2] = [[q[0], q[2]], [q[1], q[3]]].map(([s, e]) => Array.from({ length: 5 }, (_, i) => s.clone().lerp(e, i / 4)));
        geo.push(board(p1, p2, { top, side, own: own++, deep: thick, round: 0.09, end: 0.09, rim: 0.12, wide: 4 }));
        u = k;
      }
      const m = add(geo.length > 1 ? mergeGeometries(geo) : geo[0], coats.wood, 'slab');
      m.position.copy(mid);
      const g = ground([A, D].map((p) => p.clone().add(mid)), [B, C].map((p) => p.clone().add(mid)), mid.y, { lift, z0, safe: true, free: true });
      paths.push(g);
      slabs.push(m);
      return { g, c: mid, w, d: l, thick, yaw: Math.atan2(-(B.z - A.z), B.x - A.x), mesh: m, push: new Spring(7, 0.12), y0: mid.y, A, B, ...o };
    };
  const pads = [
    slab([[153, 433, 25.0], [405, 469, 21.7], [576, 440, 24.2], [325, 414, 27.3]], { amp: 0.32, rate: 0.75, kind: 'saw', seat: [312, 587, 24.4, 1.36], reachTo: 0.98, turns: 3.4 }, [[1, '#dba468', W.gold]], 0.8),
    slab([[1196, 262, 67.5], [1340, 262, 67.5], [1406, 243, 73.5], [1240, 246, 73.5]], { amp: 0.6, rate: 0.9, seat: [1275, 330, 69.0, 1.6], reachTo: 1.0, turns: 4 }, [[0.68, '#dfb68c', W.gold], [1, W.rose, W.plum]], 1.05),
  ];
  floors.push(...paths);

  // ---- posts under what stands high
  const post = (x, z, y1, w, hex = '#cc9c40', y0 = FLOOR) => {
    const p = [];
    for (let i = 0; i < 4; i++) p.push(V(x + (i % 2 ? 1 : -1) * w * 0.5, y1, z + (i < 2 ? 0.5 : -0.5) * w));
    woods.push(board([p[0], p[2]], [p[1], p[3]], { deep: y1 - y0, round: 0.06, end: 0.06, rim: 0.1, wide: 1, top: hex, side: hex, own: own++ }));
  };
  for (const [x, y, d, w] of [[1253, 398, 54.5, 0.85], [1286, 395, 58, 0.85], [1215, 396, 57, 0.7], [1330, 385, 64, 0.8], [1160, 372, 64, 0.8]]) { const p = ray(x, y, d); post(p.x, p.z, p.y, w); }
  for (const [x, d] of [[1200, 69], [1335, 72]]) { const p = ray(x, 287, d); post(p.x, p.z, p.y + 0.4, 1.2, '#c4923c', 0); }
  for (const k of [0.62, 0.72, 0.82, 0.9, 0.97]) for (const s of [L1, R1]) { const i = Math.round(k * 260); post(mix(s[i].x, (L1[i].x + R1[i].x) / 2, 0.2), s[i].z, -1.2, 0.7, '#8d6430'); }
  add(mergeGeometries(woods), coats.wood, 'wood');

  // ---- brass: studs, seats of the springs, gears
  const studs = new Toy(), dome = [];
  for (let i = 0; i <= 7; i++) dome.push([cos((i / 7) * PI * 0.5), 0.03 + 0.24 * sin((i / 7) * PI * 0.5)]);
  const knob = (p, r) => {
    studs.turned([[r, -0.03], ...dome.map(([a, b], i) => [a * r, b * r, i ? 0 : 1])], 20, { paint: PAINT.brass, at: at(p.x, p.y, p.z) });
    studs.turned([[0.05 * r, 0.26 * r], [0.045 * r, 0.28 * r], [0, 0.28 * r]], 8, { paint: PAINT.dark, at: at(p.x, p.y, p.z) });
  };
  for (const [x, y, r] of [[148, 966, 0.42], [325, 743, 0.37], [966, 836, 0.33], [1136, 616, 0.36], [672, 478, 0.42], [1119, 423, 0.42], [790, 425, 0.4]]) knob(spot(x, y, 0), r);
  for (const [x, y] of [[1330, 350], [1232, 366]]) knob(spot(x, y, H2), 0.3);
  for (const i of [30, 55, 80]) for (const [s, o] of [[L1, R1], [R1, L1]]) knob(s[i].clone().lerp(o[i], 0.12), 0.38);
  for (const p of pads) {
    const [x, y, d, r] = p.seat, b = ray(x, y, d);
    p.base = b;
    studs.turned([[r, -2.4], [r, -0.1, 1], [r * 0.98, -0.03], [r * 0.95, 0, 1], [r * 0.80, 0, 1], [r * 0.77, -0.05], [r * 0.76, -0.16], [0, -0.16]], 44, { paint: PAINT.brass, at: at(b.x, b.y, b.z) });
  }
  add(studs.geometry(false), coats.brass, 'studs', false);
  // Bolt heads in the sides of slabs and path.
  const boltGeo = new Toy().turned([[0.15, -0.03], [0.15, 0.025, 1], [0.125, 0.05], [0.07, 0.062], [0, 0.066]], 18, { paint: PAINT.steel, at: at(0, 0, 0, PI / 2, 0, 0) }).geometry(false),
    fixed = [];
  for (const [x, y, d, yaw, s] of [[1111, 729, 20.2, 0.62, 1.05], [1190, 465, 47, 0.5, 1.9], [1231, 381, 51.4, 0.1, 1.5], [1122, 375, 53.6, 0.1, 1.4]]) fixed.push({ p: ray(x, y, d), yaw, s });
  for (const p of pads) {
    const side = V(p.B.x - p.A.x, 0, p.B.z - p.A.z).normalize(), out = V(-side.z, 0, side.x);
    if (out.z < 0) out.negate();
    p.bolts = [0.075, 0.93].map((k) => p.A.clone().lerp(p.B, p === pads[0] ? k : 0.1 + 0.68 * (k > 0.5)).add(V(0, -p.thick * (p === pads[0] ? 0.55 : 0.45), 0)).addScaledVector(out, 0.0));
    p.face = Math.atan2(out.x, out.z);
    p.big = p === pads[0] ? 1.05 : 1.9;
  }
  const bolts = new T.InstancedMesh(boltGeo, coats.steel, 4 + fixed.length);
  bolts.frustumCulled = false;
  bolts.name = 'bolts';
  root.add(bolts);

  // Hub in the picture and distance, size, yaw, lean, speed.
  const GEARS = [
    [648, 422, 46.3, 3.62, 0.78, -0.10, 0.1, 0.12],
    [56, 290, 58, 4.35, 0.3, -0.05, -0.08, 0.3],
    [1499, 607, 35.5, 3.92, -0.77, 0, 0.09, 0.13],
    [1200, 290, 78, 3.6, -0.25, 0, -0.06, 0.1],
  ].map(([x, y, d, s, yaw, lean, turn, from]) => ({ p: ray(x, y, d), s, e: new T.Euler(lean, yaw, 0, 'YXZ'), turn, from }));
  const gears = new T.InstancedMesh(gear(), coats.brass, GEARS.length);
  gears.castShadow = gears.receiveShadow = true;
  gears.frustumCulled = false;
  gears.name = 'gears';
  // Older brass further back.
  [0.66, 0.5, 1.3, 0.6].forEach((k, i) => gears.setColorAt(i, new T.Color(k, k * 0.96, k * 0.9)));
  root.add(gears);
  // Every gear turns in a niche cut into its hill: behind this disc, within this circle, there is no hill.
  const niches = GEARS.map((g, i) => ({ m: new T.Matrix4().compose(g.p.clone().add(V(-0.35, -0.12, 0)), new T.Quaternion().setFromEuler(g.e), V(1, 1, 1)), r: g.s * [1.13, 1.1, 1.12, 1.1][i], deep: g.s * 0.16 }));
  coats.niches(niches.map((o, i) => [o.m.clone().invert(), i === 2 ? -1 : o.r, -o.deep]));

  // ---- coils
  const coils = new T.InstancedMesh(coil(), coats.steel, pads.length);
  coils.castShadow = coils.receiveShadow = true;
  coils.frustumCulled = false;
  coils.name = 'coils';
  root.add(coils);

  // ---- hills
  const green = [];
  // A hill makes room for the path: next to a plank it stays below it.
  const room = (x, z, y, slack = 0) => {
    for (const f of paths) {
      if (f.free) continue;
      const d = inside(f, x, z, 5);
      if (d > -5) {
        const c = highOf({ ...f, dy: 0 }, z) - 0.14 - slack + 0.2 * max(0, -d) + 0.05 * d * d * (d < 0 ? 1 : 0), e = max(0.6 - Math.abs(c - y), 0) / 0.6;
        y = min(y, c) - e * e * 0.15 * (d < 0 ? 1 : 0);
      }
    }
    return y;
  };
  // Crest pixel, half its width in pixels, distance.
  const hill = (x, y, half, d, { deep = 0.8, color = '#78835f', solid = true, seg = 72, rows = 24, tuck = true, base = FLOOR } = {}) => {
    const top = ray(x, y, d), rx = (half / SHOT.f) * d, ry = top.y - base, rz = rx * deep, pos = [], dome = [], index = [];
    for (let j = 0; j <= rows; j++) {
      const v = (j / rows) * (PI / 2), r = sin(v), h = cos(v);
      for (let i = 0; i <= seg; i++) {
        const a = (i / seg) * 2 * PI, px = top.x + sin(a) * r * rx, pz = top.z + cos(a) * r * rz, py = base + h * ry;
        pos.push(px, tuck ? room(px, pz, py) : py, pz);
        dome.push(a * rx * 0.6, v * (rx + ry) * 0.6);
        if (j < rows && i < seg) {
          const o = j * (seg + 1) + i;
          if (j) index.push(o, o + seg + 1, o + 1);
          index.push(o + 1, o + seg + 1, o + seg + 2);
        }
      }
    }
    const g = geometry(pos, index, { dome: [dome, 2] }), N = g.attributes.normal;
    // Join the seam.
    for (let j = 0; j <= rows; j++) {
      const a = j * (seg + 1), b = a + seg, n = V(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize();
      if (!j) n.set(0, 1, 0);
      for (const k of j ? [a, b] : Array.from({ length: seg + 1 }, (_, i) => i)) N.setXYZ(k, n.x, n.y, n.z);
    }
    green.push(tint(g, color));
    if (solid) domes.push({ x: top.x, z: top.z, rx, ry, rz, base, tuck });
    return top;
  };
  hill(380, 146, 432, 52, { deep: 0.5, rows: 24 });
  hill(-20, 116, 352, 66, { deep: 0.5, seg: 48, rows: 16 });
  hill(225, 631, 640, 22.4, { deep: 0.62, color: '#7c875c', seg: 72, rows: 26 });
  hill(385, 573, 330, 27.5, { deep: 0.5, color: '#4c3a26', seg: 56, rows: 16 }); // turned wood behind the spring
  hill(1330, 212, 480, 84, { deep: 0.36, seg: 72, rows: 20 });
  hill(960, 270, 229, 62, { deep: 0.6, seg: 56, rows: 16 });
  hill(1120, 318, 200, 66, { deep: 0.4, seg: 56, rows: 16 });
  hill(1590, 252, 430, 88, { deep: 0.4, seg: 48, rows: 16 });
  hill(1610, 176, 240, 96, { deep: 0.5, seg: 48, rows: 14 });
  {
    // The hill on the right is a loaf around its gear.
    const g = GEARS[2], m = niches[2].m, o = loaf(4.3, 1.5).applyMatrix4(new T.Matrix4().compose(g.p.clone().add(V(0.05, -0.35, 0)), new T.Quaternion().setFromEuler(new T.Euler(0, -0.5, 0)), V(1, 1, 1)));
    green.push(tint(o, '#8a9660'));
    const p = V(0, 0, -2.6).applyMatrix4(m);
    domes.push({ x: p.x, z: p.z, rx: 4.4, rz: 4.0, ry: p.y + 5.5 - FLOOR, base: FLOOR });
    blocks.push({ x: g.p.x, z: g.p.z, r: 1.6, y: g.p.y + 3 });
  }
  // Behind the camera, so that there is a valley all around.
  for (const [x, z, r, h, s] of [[-28, 14, 13, 9, 0.8], [26, 20, 14, 8, 0.8], [0, 36, 17, 11, 0.6], [36, -8, 10, 7, 1.2], [-34, -8, 10, 8, 1]]) {
    const g = new T.SphereGeometry(1, 32, 9, 0, 2 * PI, 0, PI / 2).scale(r, h, r * s).translate(x, FLOOR, z), p = g.attributes.position, d = [];
    g.computeVertexNormals();
    for (let i = 0; i < p.count; i++) d.push(Math.atan2(p.getX(i) - x, p.getZ(i) - z) * r * 0.6, p.getY(i));
    g.setAttribute('dome', new T.Float32BufferAttribute(d, 2));
    green.push(tint(g, '#7f8c45'));
    domes.push({ x, z, rx: r, ry: h, rz: r * s, base: FLOOR });
  }
  // Far away, all the way around. These cast no shadow.
  const near = green.splice(0);
  for (const [x, y, h, d] of [[765, 129, 260, 170], [835, 153, 210, 135], [1095, 147, 210, 190], [1010, 205, 330, 120], [1470, 149, 240, 200], [600, 160, 230, 200], [160, 138, 330, 210], [1290, 178, 260, 170], [-60, 170, 300, 150], [700, 225, 330, 100], [1420, 235, 300, 110]]) hill(x, y, h, d, { deep: 0.45, solid: false, seg: 40, rows: 8, tuck: false, color: '#77874f', base: -12 });
  for (let i = 0; i < 11; i++) {
    const a = 0.85 + (i / 10) * 4.6, far = 120 + 26 * ((i * 0.62) % 1), wide = 26 + 18 * ((i * 0.38) % 1);
    green.push(tint(new T.SphereGeometry(1, 24, 8, 0, 2 * PI, 0, PI / 2).scale(wide, 13 + 12 * ((i * 0.71) % 1), wide * 0.8).translate(-sin(a) * far, FLOOR, -24 - cos(a) * far), '#77874f'));
  }
  green.push(tint(new T.CircleGeometry(260, 48).rotateX(-PI / 2).translate(0, FLOOR, -40), '#465238'));
  add(mergeGeometries(green.splice(0)), coats.sage, 'far', false);
  green.push(...near);

  // ---- the river, and the green shelf it is cut into
  const N = 110,
    shelf = curve([V(9.5, SHELF, 17), V(9, SHELF, 8), V(8, SHELF, 0), V(6.6, SHELF, -8), ...P([[1262, 1040], [1140, 948], [1112, 903], [1103, 864], [1118, 830], [1150, 799], [1192, 775], [1236, 753], [1262, 733], [1271, 709], [1264, 681], [1238, 646], [1204, 616], [1168, 578], [1150, 545], [1170, 514], [1238, 494], [1330, 482], [1420, 476]], SHELF)], N),
    right = curve([V(17, 0, 17), V(19, 0, 8), V(20, 0, 0), V(20, 0, -10), ...P([[1930, 900], [1760, 800], [1610, 745], [1535, 712], [1495, 670], [1462, 643], [1420, 622], [1360, 606], [1300, 597], [1270, 583], [1257, 562], [1262, 535], [1285, 507], [1350, 490], [1440, 482]], -1.9)], N);
  const side = (line, other, k) => {
    // Which side is away from the water: the whole line decides, since banks bend.
    const across = (i) => { const a = line[max(0, i - 1)], b = line[min(N, i + 1)]; return V(b.z - a.z, 0, a.x - b.x).normalize(); },
      sign = line.reduce((s, p, i) => { const n = across(i); return s + n.x * (other[i].x - p.x) + n.z * (other[i].z - p.z); }, 0) > 0 ? -1 : 1;
    return line.map((p, i) => p.clone().addScaledVector(across(i), sign * k));
  };
  const rl = side(shelf, right, -0.2).map((p) => p.setY(WATER)), rr = right.map((p) => p.clone().setY(WATER));
  floors.push(ground(thin(rl), thin(rr), WATER, { water: true }));
  {
    const pos = [], wy = [], index = [], K = 14;
    for (let i = 0; i <= N; i++) {
      const w = rl[i].distanceTo(rr[i]);
      for (let k = 0; k <= K; k++) {
        const p = rl[i].clone().lerp(rr[i], k / K);
        pos.push(p.x, WATER, p.z);
        wy.push(i, min(k, K - k) * (w / K), k / K, 0);
        if (i < N && k < K) {
          const a = i * (K + 1) + k;
          index.push(a, a + 1, a + K + 2, a, a + K + 2, a + K + 1);
        }
      }
    }
    add(geometry(pos, index, { way: [wy, 4] }), river.water, 'river', false, false);
  }
  // Shelf: on the left a broad green step, on the right a low lip that lets the gear be seen.
  const middle = L1.map((p, i) => p.clone().lerp(R1[i], 0.5)).filter((_, i) => i % 3 === 0);
  const skin = (line, other, profile, flip, hex) => {
    const pos = [], index = [], rows = profile.map(([u, y, k]) => (k ? side(line, other, 0.24).map((p, i) => { const q = middle.reduce((b, m) => (hypot(m.x - p.x, m.z - p.z) < hypot(b.x - p.x, b.z - p.z) ? m : b)); return p.lerp(q, k * (1 - 0.72 * max(0, min(1, (i / N - 0.8) * 9)))).setY(y); }) : side(line, other, u).map((p) => p.setY(y)))), dm = [];
    rows.forEach((r, j) => r.forEach((p, i) => (pos.push(p.x, p.y, p.z), profile[j][1] < SHELF - 0.1 && line === shelf ? dm.push(p.y, i * 0.45) : dm.push(p.x + p.z * 0.4, p.z * 0.45))));
    for (let r = 1; r < rows.length; r++)
      for (let i = 0; i < N; i++) {
        const a = (r - 1) * (N + 1) + i, b = r * (N + 1) + i, t = [a, a + 1, b + 1, a, b + 1, b];
        index.push(...(flip ? [t[0], t[2], t[1], t[3], t[5], t[4]] : t));
      }
    const g = tint(geometry(pos, index, { dome: [dm, 2] }), hex), c = g.attributes.color;
    // It lies in the shade of the way further back.
    if (line === shelf) for (let i = 0; i < c.count; i++) { const f = 1 - 0.5 * max(0, min(1, ((i % (N + 1)) / N - 0.78) * 9)); c.setXYZ(i, c.getX(i) * f, c.getY(i) * f, c.getZ(i) * f); }
    green.push(g);
  };
  skin(shelf, right, [[0.05, FLOOR], [0, SHELF - 0.3], [0.03, SHELF - 0.14], [0.1, SHELF - 0.04], [0.24, SHELF], [1, SHELF, 0.25], [1, SHELF, 0.6], [1, SHELF, 1]], 0, '#6b8468');
  skin(right, rl, [[0, FLOOR], [0.02, -2.9], [0.2, -2.8], [1.6, -2.9], [3.2, -3.1], [3.6, FLOOR]], 0, '#6b8468');
  floors.push(ground(thin(shelf), thin(side(shelf, right, 5)), SHELF), ground(thin(side(right, rl, 0.1)), thin(side(right, rl, 2.4)), -2.85));
  // An island.
  const isle = (x, y, r) => {
    const c = spot(x, y, -1.4), g = new T.LatheGeometry([[r * 1.03, FLOOR], [r * 1.01, -1.72], [r * 0.985, -1.55], [r * 0.94, -1.45], [r * 0.84, -1.41], [r * 0.5, -1.4], [0, -1.38]].map(([a, b]) => new T.Vector2(a, b)), 72), p = g.attributes.position, dm = [];
    for (let i = 0; i < p.count; i++) p.getY(i) < -1.5 ? dm.push(p.getY(i), Math.atan2(p.getX(i), p.getZ(i)) * r) : dm.push(p.getX(i) + p.getZ(i) * 0.3, p.getZ(i) * 0.5);
    g.setAttribute('dome', new T.Float32BufferAttribute(dm, 2));
    g.translate(c.x, 0, c.z);
    green.push(tint(g, '#929a64'));
    const ringAt = (s) => Array.from({ length: 13 }, (_, i) => V(c.x + s * r * sin((i / 12) * PI), 0, c.z + r * cos((i / 12) * PI)));
    floors.push(ground(ringAt(-1), ringAt(1), -1.4));
    return c;
  };
  const isleR = 2.2, isleAt = isle(1562, 842, isleR);
  const holes = [];
  // Niches: a dark wall and a floor behind each gear.
  niches.forEach((o, i) => {
    const g = new T.LatheGeometry([[0, -o.deep], [o.r * 0.9, -o.deep], [o.r, -o.deep + 0.08], [o.r, o.deep * 9]].reverse().map(([a, b]) => new T.Vector2(a, b)), 64).rotateX(PI / 2);
    if (i === 2) return;
    // The wall ends where the hill does.
    const p = g.attributes.position, v = V(0, 0, 0), within = () => domes.some((h) => ((v.x - h.x) / h.rx) ** 2 + ((v.z - h.z) / h.rz) ** 2 + ((v.y - h.base) / h.ry) ** 2 < 1);
    for (let j = 0; j < p.count; j++) {
      if (p.getZ(j) < o.deep) continue;
      let z = -o.deep;
      while (z < o.deep * 9 && (v.set(p.getX(j), p.getY(j), z + 0.06).applyMatrix4(o.m), within())) z += 0.06;
      p.setZ(j, z);
    }
    const m = tint(g.applyMatrix4(o.m), '#4a5528');
    holes.push(m);
  });
  add(mergeGeometries(holes), coats.sage, 'niches', false);
  add(mergeGeometries(green), coats.sage, 'hills');
  // The clear bank stands up out of the water on both sides and around the island.
  {
    const pos = [], index = [], run = [], wall = [[0.05, WATER - 0.05], [0.05, -1.98], [0.03, -1.93], [-0.02, -1.9], [-0.08, -1.9], [-0.13, -1.93], [-0.15, -1.98], [-0.15, WATER - 0.05]],
      build = (at_, m) => {
        const o = pos.length / 3;
        wall.forEach(([u, y], j) => at_(u).forEach((p, i) => (pos.push(p.x, y, p.z), run.push(i * 0.3, j / (wall.length - 1)))));
        for (let r = 1; r < wall.length; r++)
          for (let i = 0; i < m; i++) {
            const a = o + (r - 1) * (m + 1) + i, b = o + r * (m + 1) + i;
            index.push(a, a + 1, b + 1, a, b + 1, b);
          }
      };
    build((u) => side(rl, rr, u), N);
    build((u) => side(rr, rl, u), N);
    build((u) => Array.from({ length: 65 }, (_, i) => V(isleAt.x + (isleR + 0.36 - u) * sin((i / 64) * 2 * PI), 0, isleAt.z + (isleR + 0.36 - u) * cos((i / 64) * 2 * PI))), 64);
    const b = add(geometry(pos, index, { run: [run, 2] }), river.bank, 'bank', false, false);
    b.renderOrder = 2;
  }
  // Bubbles set in the resin, rising slowly. The big ones where the picture has them.
  const BIG = [[1168, 876, 6], [1229, 898, 8], [1254, 919, 6], [1177, 922, 7], [1211, 945, 9], [1270, 963, 7], [1200, 977, 4], [1304, 967, 6], [1350, 986, 13], [1378, 959, 5], [1443, 996, 5], [1465, 1016, 5], [1278, 848, 6], [1304, 840, 6], [1331, 859, 5], [1352, 818, 7], [1423, 744, 9], [1427, 777, 5], [1363, 757, 6], [1364, 721, 4], [1433, 718, 5], [1267, 651, 6], [1259, 636, 3], [1337, 656, 3], [1232, 846, 3], [1277, 896, 4], [1243, 867, 3], [1190, 955, 2], [1305, 710, 3]],
    bubbles = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), river.bubble, q.bubbles), bub = [];
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const [x, y, r] of BIG) { const p = spot(x, y, WATER + 0.02); bub.push({ x: p.x, z: p.z, s: (r / SHOT.f) * -p.z, t: 4.5, v: 0 }); }
  while (bub.length < q.bubbles) {
    const k = 8 + rnd() * 88, j = k | 0, p = rl[j].clone().lerp(rl[min(N, j + 1)], k - j).lerp(rr[j].clone().lerp(rr[min(N, j + 1)], k - j), 0.05 + 0.85 * rnd());
    bub.push({ x: p.x, z: p.z, s: 0.02 + 0.07 * rnd() ** 4, t: rnd() * 9, v: 0.05 + 0.1 * rnd() });
  }
  bubbles.renderOrder = 1;
  bubbles.frustumCulled = false;
  root.add(bubbles);

  // ---- standing on things
  const domeAt = (o, x, z) => {
    const r = hypot((x - o.x) / o.rx, (z - o.z) / o.rz), y = r >= 1 ? -99 : o.base + o.ry * sqrt(1 - r * r);
    return o.tuck && y > -50 ? room(x, z, y) : y;
  };
  const at0 = { h: 0, floor: null };
  // The highest thing under a point that is not above `reach`.
  function stand(x, z, reach = 1e9) {
    at0.h = FLOOR;
    at0.floor = null;
    for (const o of domes) {
      const h = domeAt(o, x, z);
      if (h > at0.h && h <= reach) at0.h = h;
    }
    let river = false;
    for (const f of floors) {
      const h = highOf(f, z);
      if (f.water) {
        if (inside(f, x, z) > 0) river = true;
      } else if (h > at0.h && h <= reach && inside(f, x, z) > -0.12) {
        at0.h = h;
        at0.floor = f;
      }
    }
    at0.water = river && at0.h < WATER;
    if (at0.water) at0.h = WATER;
    return at0;
  }
  const height = (x, z) => stand(x, z).h;
  // Where the line of sight under a pixel first meets the ground, near a guess.
  function reach(x, y, guess) {
    for (let d = guess * 0.6; d < guess * 1.5; d += 0.1) {
      const p = ray(x, y, d);
      if (height(p.x, p.z) >= p.y) return d;
    }
    return guess;
  }

  // ---- trees, turned on a lathe. Foot and top in the picture, how far in.
  const NEAR = [[78, 690, 372, 20.5]],
    CONES = [[337, 181, 8, -56], [457, 172, 55, -54], [645, 262, 191, 66], [682, 280, 192, 62], [1411, 414, 287, -40], [1516, 186, 110, 92], [10, 124, 66, 66], [46, 128, 98, -70], [65, 134, 104, -70], [1138, 222, 184, 92], [1165, 220, 177, 92], [738, 172, 146, 150], [764, 170, 142, 150], [818, 158, 130, 128], [836, 162, 137, 128], [1459, 210, 174, 95], [835, 252, 238, 110], [1030, 250, 228, 110], [1110, 232, 222, 110]],
    BALLS = [[245, 190, 60, 50, 1.0], [573, 242, 122, 50, 1.0], [769, 354, 245, 52, 1.0], [1057, 252, 194, 60, 1.0], [1495, 362, 231, -38, 0.87], [1516, 842, 690, 19.6, 0.98], [1127, 325, 279, 62, 1.0], [857, 320, 288, 60, 1.0]];
  const forest = (geo, list, behind, name) => {
    const m = new T.InstancedMesh(geo, coats.leaf, list.length + behind.length), d = new T.Object3D(), c = new T.Color();
    list.forEach(([x, foot, top, guess, wide = 1], i) => {
      const far = guess > 0 && guess < 80 ? reach(x, foot, guess) : Math.abs(guess), a = ray(x, foot, far), b = ray(x, top, far), s = b.y - a.y;
      d.position.copy(a);
      d.scale.set(s * wide, s, s * wide);
      d.rotation.y = i * 1.7;
      d.updateMatrix();
      m.setMatrixAt(i, d.matrix);
      m.setColorAt(i, (name === 'fir' ? c.setRGB(1.45, 1.3, 1.6) : c.setRGB(1, 1, 1)).multiplyScalar(0.94 + 0.2 * ((i * 0.37) % 1)));
      if (far < 70) blocks.push({ x: a.x, z: a.z, r: 0.14 * s, y: b.y });
    });
    behind.forEach(([x, z, s], i) => {
      d.position.set(x, height(x, z) - 0.1, z);
      d.scale.setScalar(s);
      d.updateMatrix();
      m.setMatrixAt(list.length + i, d.matrix);
      m.setColorAt(list.length + i, c.setRGB(1, 1, 1));
      blocks.push({ x, z, r: 0.14 * s, y: d.position.y + s });
    });
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    m.name = name;
    root.add(m);
    if (name !== 'fir') return;
    // The near ones throw a shorter shadow, which ends on the hill and leaves the way clear, as painted.
    const low = new T.InstancedMesh(ballTree(), new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), m.count);
    for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, d.matrix); low.setMatrixAt(i, d.matrix.scale(V(1, 0.62, 1))); }
    m.castShadow = false;
    low.castShadow = true;
    low.frustumCulled = false;
    low.name = 'fir shade';
    root.add(low);
  };
  forest(coneTree(2), NEAR, [[-19, 7, 6], [21, 15, 6.5]], 'fir');
  forest(coneTree(3), CONES, [[-24, 14, 7], [6, 29, 7], [35, -6, 6]], 'firs');
  forest(ballTree(), BALLS, [[-13, 16, 5], [29, 18, 5.5], [-4, 31, 5]], 'balls');

  // ---- clouds
  const clouds = makeClouds();
  root.add(...clouds);

  const d = new T.Object3D(), e2 = V(0, 0, 0);
  let k0 = 0;
  for (const { p, yaw, s } of fixed) {
    d.position.copy(p);
    d.rotation.set(0, yaw, 0);
    d.scale.setScalar(s);
    d.updateMatrix();
    bolts.setMatrixAt(k0++, d.matrix);
  }
  function update(dt, t, calm) {
    river.time.value = calm ? 3 : t;
    let k = k0;
    pads.forEach((p, i) => {
      // Up and down on the coil, and down again under a weight.
      p.push.to = p.load ? -0.35 : 0;
      p.load = false;
      p.push.step(min(dt, 1 / 30));
      const y = p.amp * (calm ? 0.35 : 1) * sin(t * p.rate) + p.push.x;
      p.vy = dt > 0 ? (y - p.g.dy) / dt : 0;
      p.g.dy = y;
      p.mesh.position.y = p.c.y + y;
      const low = p.base.y - 0.1, high = p.c.y + y - p.thick;
      d.position.set(p.base.x, low, p.base.z);
      d.rotation.set(0, 0, 0);
      d.scale.set(p.reachTo, high - low, p.reachTo);
      d.updateMatrix();
      coils.setMatrixAt(i, d.matrix);
      for (const b of p.bolts) {
        d.position.copy(e2.copy(b).add(p.mesh.position));
        d.rotation.set(0, p.face, 0);
        d.scale.setScalar(p.big);
        d.updateMatrix();
        bolts.setMatrixAt(k++, d.matrix);
      }
    });
    coils.instanceMatrix.needsUpdate = bolts.instanceMatrix.needsUpdate = true;
    GEARS.forEach((g, i) => {
      d.position.copy(g.p);
      d.rotation.copy(g.e);
      d.rotateZ(g.from + t * g.turn * (calm ? 0.4 : 1.6));
      d.scale.setScalar(g.s);
      d.updateMatrix();
      gears.setMatrixAt(i, d.matrix);
    });
    gears.instanceMatrix.needsUpdate = true;
    bub.forEach((b, i) => {
      const life = b.v === 0 || calm ? (b.t / 9) % 1 : ((t * b.v + b.t) / 1.4) % 1, s = b.s * min(1, life * 6) * min(1, (1 - life) * 12);
      d.position.set(b.x + (b.v ? 0.03 * sin(t + i) : 0), WATER + (b.v ? 0.02 + 0.08 * life : 0.02 + (calm ? 0 : 0.015 * sin(t * 1.3 + i))), b.z);
      d.rotation.set(0, 0, 0);
      d.scale.setScalar(max(0.001, s));
      d.updateMatrix();
      bubbles.setMatrixAt(i, d.matrix);
    });
    bubbles.instanceMatrix.needsUpdate = true;
    clouds.forEach((c, i) => (c.position.x += calm ? 0 : dt * 0.03 * (i + 1)));
  }
  function face(camera) {
    for (const c of clouds) c.quaternion.copy(camera.quaternion);
  }
  const walker = ray(1330, 212, 82);
  walker.y = highOf(top4, walker.z);
  return {
    root, stand, blocks, pads, update, face,
    water: WATER,
    start: spot(712, 878, 0),
    homes: { saw: pads[0].c.clone(), bomb: spot(960, 528, 0), walker },
    limit: { x: 0, z: -30, r: 68 },
  };
}
