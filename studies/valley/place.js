// The valley, laid out by reading points off scene-A-wind-up-valley.png and
// throwing them back into space through a camera like the one that saw it.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PAINT, Spring } from './bullies.js';
import { Toy, at, circle, cog } from './shapes.js';
import { cloudPicture } from './coat.js';

const { sin, cos, PI, min, max, abs, hypot } = Math;
const mix = (a, b, t) => a + (b - a) * t;
const V = (x, y, z) => new T.Vector3(x, y, z);

// ---- the picture's camera: 1536 by 1024, the horizon at 200, eye 6.2 above the path
export const SHOT = { w: 1536, h: 1024, f: 1098, eye: 6.2, pitch: Math.atan(312 / 1098) };
function aim(px, py) {
  const x = (px - SHOT.w / 2) / SHOT.f,
    y = -(py - SHOT.h / 2) / SHOT.f,
    c = cos(SHOT.pitch),
    s = sin(SHOT.pitch);
  return V(x, y * c - s, -c - y * s);
}
// The point under a pixel at height y, or at a distance d into the picture.
export const spot = (px, py, y = 0) => {
  const a = aim(px, py);
  return a.multiplyScalar((y - SHOT.eye) / a.y).add(V(0, SHOT.eye, 0));
};
export const ray = (px, py, d) => {
  const a = aim(px, py);
  return a.multiplyScalar(-d / a.z).add(V(0, SHOT.eye, 0));
};

const FLOOR = -3.6,
  WATER = -2.55;
const curve = (list, n) => {
  const c = new T.CatmullRomCurve3(list, false, 'centripetal');
  return Array.from({ length: n + 1 }, (_, i) => c.getPoint(i / n));
};
function geometry(pos, index, extra = {}) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  for (const [k, [a, n]] of Object.entries(extra)) g.setAttribute(k, new T.Float32BufferAttribute(a, n));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
// A band between two lines, with rounded shoulders, sides and closed ends.
function bandOf(L, R, { deep = 1.3, round = 0.2, piece = 0, wide = 4, grow = 0 } = {}) {
  const n = L.length - 1,
    pos = [],
    way = [],
    index = [],
    s = [0];
  for (let i = 1; i <= n; i++) s.push(s[i - 1] + (L[i].distanceTo(L[i - 1]) + R[i].distanceTo(R[i - 1])) / 2);
  const all = s[n];
  // Across: down the side, over the shoulder, along the rim.
  const half = [[0, -deep]];
  for (const a of [0, 0.33, 0.67, 1]) half.push([round * (1 - cos((a * PI) / 2)), -round * (1 - sin((a * PI) / 2))]);
  half.push([max(0.42, round * 1.4), 0]);
  const rows = [];
  const lay = (i, pull, sink) => {
    const l = L[i],
      r = R[i],
      ahead = V(0, 0, 0)
        .subVectors(L[min(n, i + 1)], L[max(0, i - 1)])
        .add(V(0, 0, 0).subVectors(R[min(n, i + 1)], R[max(0, i - 1)]))
        .normalize(),
      a = V(0, 0, 0).subVectors(r, l),
      w = a.length();
    a.normalize();
    const row = [],
      add = (u, y) => {
        const e = min(u, w - u),
          p = l.clone().addScaledVector(a, u + (u < w / 2 ? -grow : grow)).addScaledVector(ahead, pull);
        row.push(pos.length / 3);
        pos.push(p.x, p.y + min(y, -sink), p.z);
        way.push(s[i] + pull, e, all - s[i] - pull, piece);
      };
    for (const [u, y] of half) add(u, y);
    for (let k = 1; k < wide; k++) add(mix(0.42, w - 0.42, k / wide), 0);
    for (const [u, y] of [...half].reverse()) add(w - u, y);
    rows.push(row);
  };
  const E = [[0, round], [round * 0.3, round * 0.3], [round, 0]];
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
      way.push(way[v * 4], way[v * 4 + 1], way[v * 4 + 2], piece);
    }
    for (let k = 1; k < row.length - 1; k++) index.push(...(flip ? [o, o + k, o + k + 1] : [o, o + k + 1, o + k]));
  }
  return geometry(pos, index, { way: [way, 4] });
}
// Something to stand on: an outline from above, and how high it is.
function ground(L, R, h, extra = {}) {
  const line = [...L, ...[...R].reverse()].map((p) => [p.x, p.z, p.y]);
  const xs = line.map((p) => p[0]),
    zs = line.map((p) => p[1]);
  return { line, h, box: [min(...xs), max(...xs), min(...zs), max(...zs)], dy: 0, ...extra };
}
// How far inside the outline, negative outside.
function inside(g, x, z) {
  const [a, b, c, d] = g.box;
  if (x < a - 3 || x > b + 3 || z < c - 3 || z > d + 3) return -9;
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
const tint = (g, hex, dome) => {
  const c = new T.Color(hex),
    n = g.attributes.position.count,
    a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  g.setAttribute('color', new T.BufferAttribute(a, 3));
  if (!g.attributes.dome) {
    const d = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      d[i * 2] = g.attributes.position.getX(i) * 0.7 + g.attributes.position.getZ(i) * 0.7;
      d[i * 2 + 1] = g.attributes.position.getZ(i) * 0.5 - g.attributes.position.getY(i);
    }
    g.setAttribute('dome', new T.BufferAttribute(d, 2));
  }
  for (const k of ['uv', 'way']) g.deleteAttribute(k);
  return g;
};

export function makePlace(coats, river, q) {
  const root = new T.Group(),
    floors = [],
    domes = [],
    add = (g, m, cast = true, take = true) => {
      const o = new T.Mesh(g, m);
      o.castShadow = cast;
      o.receiveShadow = take;
      root.add(o);
      return o;
    };

  // ---- the path
  const woods = [];
  const way = (L, R, n, o, y) => {
    const l = curve(L, n),
      r = curve(R, n);
    woods.push(bandOf(l, r, o));
    floors.push(ground(l, r, y, { safe: true }));
    return [l, r];
  };
  const P = (list, y = 0) => list.map(([a, b]) => (a === null ? V(b[0], y, b[1]) : spot(a, b, y)));
  // Behind the camera it runs on to a round landing.
  const back = (x, z) => [null, [x, z]];
  const L1 = P([back(-2, 13), back(-6.2, 9.5), back(-7.6, 5), back(-6.6, 0), back(-6.2, -3), [10, 985], [75, 905], [180, 818], [310, 738], [430, 684], [520, 640], [590, 585], [616, 535], [622, 495], [650, 462], [715, 436], [800, 422], [900, 404], [1010, 393], [1085, 388]]),
    R1 = P([back(3, 13), back(6.6, 9.5), back(7, 5), back(5.8, 0), back(4.6, -3), [1245, 1040], [1130, 950], [1050, 872], [1010, 812], [1018, 757], [1060, 712], [1130, 668], [1182, 628], [1198, 590], [1180, 552], [1140, 515], [1102, 490], [1096, 468], [1130, 444], [1236, 418]]);
  const [l1, r1] = way(L1, R1, 96, { piece: 1, wide: 5 }, 0);
  const H2 = 1.35,
    H3 = 3.1,
    H4 = 5.0;
  way(P([[1113, 384], [1160, 374], [1210, 362], [1226, 350], [1205, 339], [1160, 331], [1122, 326]], H2), P([[1262, 394], [1325, 384], [1354, 368], [1348, 352], [1310, 338], [1250, 328], [1170, 318]], H2), 34, { piece: 2, wide: 3 }, H2);
  // So flat to the eye up there that distance says more than pixels do.
  const A = (list) => list.map(([x, d]) => V(((x - 768) / SHOT.f) * (d + 1.6), H4, -d));
  way(A([[1236, 51.5], [1216, 56], [1184, 62], [1176, 68], [1212, 74]]), A([[1332, 51.5], [1412, 55], [1462, 61], [1478, 68], [1444, 74]]), 26, { piece: 4, wide: 5 }, H4);
  // Two pieces between them, the second on a spring of its own.
  const slabs = [];
  const plank = (c, w, d, yaw, o) => {
    const X = V(cos(yaw), 0, -sin(yaw)),
      Z = V(sin(yaw), 0, cos(yaw)),
      n = 3,
      line = (s) => Array.from({ length: n + 1 }, (_, i) => V(0, 0, 0).addScaledVector(X, s * w * 0.5).addScaledVector(Z, d * (0.5 - i / n)));
    const L = line(-1),
      R = line(1),
      g = ground(L.map((p) => p.clone().add(c)), R.map((p) => p.clone().add(c)), c.y, o);
    floors.push(g);
    return { L, R, c, g, w, d, yaw };
  };
  const pads = [
    { ...plank(ray(366, 452, 18.3), 6.0, 4.4, -0.2, { safe: true }), amp: 0.32, rate: 0.75, kind: 'saw' },
    { ...plank(ray(1285, 262, 45).setY(H3), 6.6, 5.2, -0.22, { safe: true }), amp: 0.75, rate: 0.9 },
  ];
  for (const p of pads) {
    const g = bandOf(p.L, p.R, { piece: -1.0 - slabs.length * 1.3, wide: 3, deep: 0.85 }),
      m = add(g, coats.wood);
    m.position.copy(p.c);
    slabs.push(m);
    p.mesh = m;
    p.push = new Spring(7, 0.12);
  }

  // ---- posts under what stands high
  const plainWood = (g, piece) => {
    const n = g.attributes.position.count,
      w = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) w.set([9, 9, 9, piece], i * 4);
    g.setAttribute('way', new T.BufferAttribute(w, 4));
    for (const k of ['color', 'kind', 'uv']) g.deleteAttribute(k);
    return g;
  };
  const posts = new Toy(),
    O = { paint: PAINT.steel, bevel: 0.07 };
  for (const [x, y, h] of [[1150, 392, H2], [1238, 402, H2], [1268, 402, H2], [1318, 372, H2], [1180, 335, H2]]) {
    const p = spot(x, y, h);
    posts.box(p.x, (h - 1.2 + FLOOR) / 2, p.z - 0.7, 0.75, h - 1.2 - FLOOR, 0.75, O);
  }
  const pb = pads[1].c;
  for (const x of [-2.6, 2.6]) posts.box(pb.x + x, (H3 - 3 + FLOOR) / 2, pb.z - 2.4, 0.7, H3 - 3 - FLOOR + 1, 0.7, O);
  for (const i of [66, 72, 78, 84, 90]) for (const s of [l1, r1]) posts.box(mix(s[i].x, (l1[i].x + r1[i].x) / 2, 0.18), (FLOOR - 1.1) / 2, s[i].z, 0.7, -1.1 - FLOOR, 0.7, O);
  woods.push(plainWood(posts.geometry(false), -7));
  add(mergeGeometries(woods), coats.wood).name = 'wood';

  // ---- brass: studs, seats of the springs, gears
  const studs = new Toy(),
    knob = (p, r) => studs.turned([[r, -0.02], [r, r * 0.12, 1], [r * 0.8, r * 0.3, 0.4], [r * 0.45, r * 0.42], [0, r * 0.46]], 16, { paint: PAINT.brass, at: at(p.x, p.y, p.z) });
  for (const [x, y, r = 0.32] of [[147, 962, 0.36], [325, 741], [966, 833], [1137, 614], [670, 478], [1120, 422, 0.26]]) knob(spot(x, y, 0), r);
  for (const [x, y] of [[1160, 366], [1335, 362], [1195, 330]]) knob(spot(x, y, H2), 0.28);
  for (const [i, s, d] of [[6, l1, 1], [14, l1, 1], [10, r1, -1], [20, r1, -1], [2, r1, -1]]) knob(V(s[i].x + d * 1.1, 0, s[i].z), 0.34);
  // Bolt heads in the sides of the slabs.
  for (const p of pads)
    for (const s of [-1, 1]) {
      const g = V(s * (p.w / 2 - 0.55), -0.42, p.d / 2).applyAxisAngle(V(0, 1, 0), p.yaw);
      p.bolts = [...(p.bolts ?? []), g];
    }
  for (const p of pads) {
    const b = p === pads[0] ? ray(315, 650, 17.0) : V(p.c.x, FLOOR + 3.4, p.c.z);
    if (p === pads[0]) b.x = p.c.x - 0.4;
    p.base = b;
    studs.turned([[1.62, -1.6], [1.62, 0.42, 1], [1.55, 0.52, 1], [1.2, 0.54], [1.2, 0.3], [0, 0.3]], 30, { paint: PAINT.brass, at: at(b.x, b.y, b.z) });
  }
  add(studs.geometry(false), coats.brass).name = 'studs';
  const boltGeo = new Toy().turned([[0.16, -0.02], [0.16, 0.04, 1], [0.1, 0.09], [0, 0.1]], 10, { paint: PAINT.steel, at: at(0, 0, 0, PI / 2, 0, 0) }).geometry(false),
    bolts = new T.InstancedMesh(boltGeo, coats.steel, 4);
  bolts.frustumCulled = false;
  root.add(bolts);

  const wheel = new Toy(),
    B = { paint: PAINT.brass, bevel: 0.03 },
    ring = (r, n) => circle(r, n);
  wheel.plate(cog(20, 0.85, 1, 0.62, 0.42), -0.13, 0.13, { ...B, band: 0.03, bareSides: true }, [ring(0.64, 28)]);
  wheel.plate(ring(0.71, 28), -0.05, 0.16, { ...B, bevel: 0.018, band: 0.01, bareSides: true }, [ring(0.6, 28)]);
  wheel.turned([[0.24, -0.1], [0.24, 0.12, 1], [0.2, 0.15], [0.1, 0.15], [0.1, 0.2, 1], [0.07, 0.23], [0, 0.23]], 18, { ...B, at: at(0, 0, 0, PI / 2, 0, 0) });
  for (let i = 0; i < 5; i++) wheel.plate([[0.18, -0.11], [0.66, -0.075], [0.66, 0.075], [0.18, 0.11]], -0.05, 0.1, { ...B, bevel: 0.02, band: 0.02, bareSides: true, at: at(0, 0, 0, 0, 0, (i / 5) * 2 * PI) });
  const GEARS = [
    [650, 392, 21.8, 1.92, 0.12, 0.05, 0.10],
    [48, 272, 25, 2.3, 0.35, 0.0, -0.08],
    [1462, 590, 19, 2.6, -0.5, 0.08, 0.09],
    [1198, 282, 49.5, 3.4, 0.1, 0.0, -0.06],
    [905, 330, 44, 2.6, 0.2, 0, 0.08],
  ].map(([x, y, d, s, yaw, lean, turn]) => ({ at: [x, y, d], p: V(0, 0, 0), s, e: new T.Euler(-lean, yaw, 0, 'YXZ'), turn }));
  const gears = new T.InstancedMesh(wheel.geometry(false), coats.brass, GEARS.length);
  gears.castShadow = gears.receiveShadow = true;
  gears.frustumCulled = false;
  gears.name = 'gears';
  root.add(gears);

  // ---- coils
  const TURN = 4.2,
    coilGeo = (() => {
      const pos = [],
        index = [],
        N = 104,
        K = 8,
        r = 0.115;
      for (let i = 0; i <= N; i++) {
        const t = i / N,
          a = t * TURN * 2 * PI,
          h = min(1, max(0, (t - 0.1) / 0.8));
        for (let k = 0; k <= K; k++) {
          const b = (k / K) * 2 * PI,
            R = 0.98 + r * cos(b);
          // The tube keeps its roundness for a coil two units tall.
          pos.push(cos(a) * R, h + (r / 2.1) * sin(b), sin(a) * R);
          if (i < N && k < K) {
            const q0 = i * (K + 1) + k;
            index.push(q0, q0 + 1, q0 + K + 2, q0, q0 + K + 2, q0 + K + 1);
          }
        }
      }
      return geometry(pos, index);
    })(),
    coils = new T.InstancedMesh(coilGeo, coats.steel, pads.length);
  coils.castShadow = coils.receiveShadow = true;
  coils.frustumCulled = false;
  root.add(coils);

  // ---- hills
  const green = [];
  const hill = (x, y, half, d, { deep = 0.8, color = '#98a050', solid = true, seg = 44 } = {}) => {
    const top = ray(x, y, d),
      rx = (half / SHOT.f) * (d + 1.7),
      ry = top.y - FLOOR,
      rz = rx * deep,
      pos = [],
      dome = [],
      index = [],
      rows = 13;
    for (let j = 0; j <= rows; j++) {
      const v = (j / rows) * (PI / 2),
        e = 2 / 2.35,
        r = sin(v) ** e,
        h = cos(v) ** e;
      for (let i = 0; i <= seg; i++) {
        const a = (i / seg) * 2 * PI;
        pos.push(top.x + sin(a) * r * rx, FLOOR + h * ry, top.z + cos(a) * r * rz);
        dome.push((i / seg) * 2 * PI * rx * 0.8, (j / rows) * (rx + ry) * 0.8);
        if (j < rows && i < seg) {
          const o = j * (seg + 1) + i;
          if (j) index.push(o, o + seg + 1, o + 1);
          index.push(o + 1, o + seg + 1, o + seg + 2);
        }
      }
    }
    const g = geometry(pos, index, { dome: [dome, 2] }),
      N = g.attributes.normal;
    // Join the seam.
    for (let j = 0; j <= rows; j++) {
      const a = j * (seg + 1),
        b = a + seg,
        n = V(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize();
      if (!j) n.set(0, 1, 0);
      for (const k of j ? [a, b] : Array.from({ length: seg + 1 }, (_, i) => i)) N.setXYZ(k, n.x, n.y, n.z);
    }
    green.push(tint(g, color));
    if (solid) domes.push({ x: top.x, z: top.z, rx, ry, rz });
    return top;
  };
  // Near and middle.
  hill(372, 146, 455, 32, { deep: 0.62 });
  hill(-20, 116, 235, 36, { deep: 0.7 });
  hill(110, 632, 470, 14.6, { deep: 0.52, color: '#a0a350' });
  hill(1640, 352, 330, 24.5, { deep: 0.45, color: '#9aa452' });
  hill(1330, 214, 330, 58, { deep: 0.42 });
  hill(1500, 262, 260, 40, { deep: 0.6 });
  hill(880, 288, 175, 46, { deep: 0.6 });
  hill(690, 262, 120, 52, { deep: 0.7 });
  // Behind the camera, so that there is a valley all around.
  for (const [x, z, r, h, s] of [[-26, 14, 13, 9, 0.8], [24, 20, 14, 8, 0.8], [0, 34, 17, 11, 0.6], [34, -4, 9, 7, 1.2], [-32, -8, 10, 8, 1]]) {
    const top = V(x, FLOOR + h, z),
      keep = hill(768, 200, 10, 10, { solid: false, seg: 36 }),
      g = green.at(-1);
    g.translate(-keep.x, -FLOOR, -keep.z).scale(r / ((10 / SHOT.f) * 11.7), h / (keep.y - FLOOR), (r * s) / ((10 / SHOT.f) * 11.7 * 0.8)).translate(top.x, FLOOR, top.z);
    g.computeVertexNormals();
    const dm = g.attributes.dome;
    for (let i = 0; i < dm.count; i++) dm.setXY(i, g.attributes.position.getX(i) * 0.8, g.attributes.position.getZ(i) * 0.5 - g.attributes.position.getY(i));
    domes.push({ x, z, rx: r, ry: h, rz: r * s });
  }
  // Far away, going blue, all the way around. These cast no shadow.
  const near = green.splice(0);
  for (const [x, y, h, d] of [[800, 132, 210, 96], [830, 152, 150, 78], [1105, 152, 160, 104], [1000, 178, 260, 86], [1480, 152, 170, 98], [560, 158, 150, 98], [150, 150, 200, 92], [1300, 172, 210, 116]]) hill(x, y, h, d, { deep: 0.45, solid: false, seg: 28, color: '#8f9a5e' });
  for (let i = 0; i < 11; i++) {
    const a = 0.75 + (i / 10) * 4.8,
      far = 92 + 26 * ((i * 0.62) % 1),
      wide = 24 + 16 * ((i * 0.38) % 1);
    green.push(tint(new T.SphereGeometry(1, 18, 7, 0, 2 * PI, 0, PI / 2).scale(wide, 11 + 10 * ((i * 0.71) % 1), wide * 0.8).translate(-sin(a) * far, FLOOR, -24 - cos(a) * far), '#8f9a5e'));
  }
  green.push(tint(new T.CircleGeometry(230, 48).rotateX(-PI / 2).translate(0, FLOOR, -40), '#7c8d50'));
  add(mergeGeometries(green.splice(0)), coats.sage, false).name = 'far';
  green.push(...near);

  // ---- the river, and the green shelf it is cut into
  const RL = P([back(9, 17), back(8.5, 10), back(7.6, 4), back(6.6, -3), [1165, 1010], [1112, 905], [1122, 838], [1240, 785], [1296, 735], [1275, 660], [1225, 590], [1170, 535], [1110, 505]], WATER),
    RR = P([back(17, 17), back(19, 10), back(20, 4), back(18, -3), [1850, 1010], [1800, 860], [1720, 770], [1600, 700], [1500, 676], [1395, 640], [1300, 590], [1268, 545], [1265, 505]], WATER),
    N = 72,
    rl = curve(RL, N),
    rr = curve(RR, N);
  floors.push(ground(rl, rr, WATER, { water: true }));
  {
    const pos = [],
      wy = [],
      index = [],
      K = 8;
    for (let i = 0; i <= N; i++) {
      const w = rl[i].distanceTo(rr[i]);
      for (let k = 0; k <= K; k++) {
        const p = rl[i].clone().lerp(rr[i], k / K);
        pos.push(p.x, WATER, p.z);
        wy.push(i, min(k, K - k) * (w / K), 0, 0);
        if (i < N && k < K) {
          const a = i * (K + 1) + k;
          index.push(a, a + 1, a + K + 2, a, a + K + 2, a + K + 1);
        }
      }
    }
    const w = add(geometry(pos, index, { way: [wy, 4] }), river.water, false, false);
    w.name = 'river';
  }
  // Shelf: a rounded green lip around the water.
  const side = (line, other, k) =>
    line.map((p, i) => {
      const a = line[max(0, i - 1)],
        b = line[min(N, i + 1)],
        n = V(b.z - a.z, 0, a.x - b.x).normalize();
      if (n.dot(V(0, 0, 0).subVectors(other[i], p)) > 0) n.negate();
      return p.clone().addScaledVector(n, k);
    });
  const LIP = -2.1;
  const profile = [[-0.05, FLOOR], [0, WATER - 0.1], [0.06, WATER + 0.35], [0.3, LIP - 0.12], [0.7, LIP], [1.2, LIP], [1.7, LIP - 0.3], [2.0, LIP - 0.8], [2.2, FLOOR]];
  for (const [line, other, flip] of [[rl, rr, 0], [rr, rl, 1]]) {
    const pos = [],
      index = [],
      rows = profile.map(([u, y]) => side(line, other, u).map((p) => p.setY(y)));
    rows.forEach((r) => r.forEach((p) => pos.push(p.x, p.y, p.z)));
    for (let r = 1; r < rows.length; r++)
      for (let i = 0; i < N; i++) {
        const a = (r - 1) * (N + 1) + i,
          b = r * (N + 1) + i,
          t = [a, a + 1, b + 1, a, b + 1, b];
        index.push(...(flip ? [t[0], t[2], t[1], t[3], t[5], t[4]] : t));
      }
    green.push(tint(geometry(pos, index), '#768843'));
    floors.push(ground(side(line, other, 0.2), side(line, other, 1.8), LIP));
  }
  // A green step under the path, and an island.
  const skirtL = l1.slice(8, 66),
    skirtR = r1.slice(8, 66);
  const under = bandOf(skirtL.map((p) => p.clone().setY(-1.25)), skirtR.map((p) => p.clone().setY(-1.25)), { deep: 2.6, round: 0.7, wide: 2, grow: 0.2 });
  green.push(tint(under, '#7b8a42'));
  floors.push(ground(skirtL.map((p, i) => p.clone().lerp(skirtR[i], -0.1)), skirtR.map((p, i) => p.clone().lerp(skirtL[i], -0.1)), -1.25));
  const isle = (x, y, r) => {
    const c = spot(x, y, -1.5),
      g = new T.LatheGeometry([[r * 1.02, FLOOR], [r, -2.3], [r * 0.96, -1.75], [r * 0.86, -1.55], [r * 0.6, -1.5], [0, -1.5]].map(([a, b]) => new T.Vector2(a, b)), 36);
    g.translate(c.x, 0, c.z);
    green.push(tint(g, '#7d9447'));
    const ringAt = (s) => Array.from({ length: 13 }, (_, i) => V(c.x + s * r * sin((i / 12) * PI), 0, c.z + r * cos((i / 12) * PI)));
    floors.push(ground(ringAt(-1), ringAt(1), -1.5));
    return c;
  };
  const isleAt = isle(1555, 838, 2.35);
  const merged = mergeGeometries(green);
  add(merged, coats.sage).name = 'hills';
  // The clear bank stands up out of the water on both sides.
  {
    const pos = [],
      index = [],
      wall = [[0.02, WATER - 0.1], [-0.02, WATER + 0.6], [-0.06, WATER + 0.7], [-0.16, WATER + 0.7], [-0.2, WATER + 0.6], [-0.2, WATER - 0.05]],
      build = (line, other, closed) => {
        const n = line.length - 1,
          o = pos.length / 3;
        wall.forEach(([u, y]) => (closed ? line(u) : side(line, other, u)).forEach((p) => pos.push(p.x, y, p.z)));
        const m = closed ? closed : n;
        for (let r = 1; r < wall.length; r++)
          for (let i = 0; i < m; i++) {
            const a = o + (r - 1) * (m + 1) + i,
              b = o + r * (m + 1) + i;
            index.push(a, a + 1, b + 1, a, b + 1, b);
          }
      };
    build(rl, rr);
    build(rr, rl);
    build((u) => Array.from({ length: 41 }, (_, i) => V(isleAt.x + (2.55 - u) * sin((i / 40) * 2 * PI), 0, isleAt.z + (2.55 - u) * cos((i / 40) * 2 * PI))), null, 40);
    const b = add(geometry(pos, index), river.bank, false, false);
    river.bank.side = T.DoubleSide;
    b.renderOrder = 2;
    b.name = 'bank';
  }
  // Bubbles set in the resin, rising slowly.
  const NB = q.bubbles,
    bubbles = new T.InstancedMesh(new T.SphereGeometry(1, 12, 8), river.bubble, NB),
    bub = [];
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < NB; i++) {
    const k = 12 + rnd() * 58,
      j = k | 0,
      p = rl[j].clone().lerp(rl[min(N, j + 1)], k - j).lerp(rr[j].clone().lerp(rr[min(N, j + 1)], k - j), 0.05 + 0.85 * rnd());
    bub.push({ x: p.x, z: p.z, s: 0.05 + 0.15 * rnd() ** 3, t: rnd() * 9, v: 0.05 + 0.1 * rnd() });
  }
  bubbles.renderOrder = 1;
  bubbles.frustumCulled = false;
  root.add(bubbles);

  // ---- trees, turned on a lathe
  const lathe = (l, n) => new T.LatheGeometry(l.map(([a, b]) => new T.Vector2(a, b)), n);
  const paint = (g, hex) => {
    const c = new T.Color(hex),
      n = g.attributes.position.count,
      a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(a, i * 3);
    g.setAttribute('color', new T.BufferAttribute(a, 3));
    g.deleteAttribute('uv');
    return g;
  };
  // Both are one unit tall from the foot of the peg.
  const peg = (r, h) => paint(lathe([[r, -0.12], [r, h]], 14), '#a87440');
  const cone = mergeGeometries([
    peg(0.1, 0.3),
    ...[[0.235, 0.27, 0.27], [0.545, 0.2, 0.19], [0.745, 0.255, 0.135]].map(([y, h, r], i) => paint(lathe([[0, y], [r * 0.9, y], [r, y + 0.012], [r * 0.985, y + 0.035], [r * 0.55, y + h * 0.55 + 0.02], [i === 2 ? 0.022 : r * 0.42, y + h + (i === 2 ? -0.012 : 0.09)], [0, y + h + (i === 2 ? 0 : 0.09)]], 26), '#3f6b33')),
  ]);
  const ball = mergeGeometries([peg(0.1, 0.42), paint(new T.SphereGeometry(0.36, 26, 18).translate(0, 0.64, 0), '#4f7d2c')]);
  // Foot and top in the picture, and how far in.
  const CONES = [[80, 690, 372, 12.4], [336, 158, 8, 32], [457, 170, 55, 33], [645, 262, 191, 45], [686, 280, 192, 40], [1408, 412, 287, 28], [1516, 186, 110, 66], [12, 128, 66, 42], [44, 128, 98, 60], [66, 132, 104, 60], [1140, 220, 185, 68], [1165, 218, 178, 68], [738, 172, 146, 92], [764, 170, 142, 92], [817, 160, 130, 92], [836, 162, 136, 92], [1460, 212, 174, 70]],
    BALLS = [[245, 190, 61, 30.5], [573, 242, 122, 28.5], [769, 352, 247, 34], [1057, 252, 194, 52], [1502, 372, 231, 21], [1514, 842, 684, 12.6], [1128, 322, 278, 44], [854, 318, 290, 48]];
  const forest = (geo, list, behind) => {
    const m = new T.InstancedMesh(geo, coats.leaf, list.length + behind.length),
      d = new T.Object3D(),
      c = new T.Color();
    list.forEach(([x, foot, top, guess], i) => {
      const far = reach(x, foot, guess);
      const a = ray(x, foot, far),
        b = ray(x, top, far);
      d.position.copy(a);
      d.scale.setScalar(b.y - a.y);
      d.rotation.y = i * 1.7;
      d.updateMatrix();
      m.setMatrixAt(i, d.matrix);
      m.setColorAt(i, c.setRGB(1, 1, 1).multiplyScalar(0.9 + 0.35 * ((i * 0.37) % 1)));
      if (far < 45) blocks.push({ x: a.x, z: a.z, r: 0.14 * (b.y - a.y), y: b.y });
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
    m.name = 'trees';
    root.add(m);
    return m;
  };
  const blocks = [];

  // ---- standing on things
  const domeAt = (o, x, z) => {
    const r = hypot((x - o.x) / o.rx, (z - o.z) / o.rz);
    return r >= 1 ? -99 : FLOOR + o.ry * (1 - r ** 2.35) ** (1 / 2.35);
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
      const h = f.h + f.dy;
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
    for (let d = guess * 0.6; d < guess * 1.6; d += 0.1) {
      const p = ray(x, y, d);
      if (stand(p.x, p.z).h >= p.y) return d;
    }
    return guess;
  }
  // Gears sit in the hillsides, and keep the size they have in the picture.
  GEARS.forEach((g, i) => {
    const [x, y, d] = g.at,
      far = reach(x, y, d) + [-0.35, -0.4, -0.1, -0.4, 0.3][i];
    g.p.copy(ray(x, y, far));
    g.s *= far / d;
  });
  forest(cone, CONES, [[-17, 6, 6], [-22, 13, 7], [20, 14, 6.5], [6, 27, 7], [33, -3, 6]]);
  forest(ball, BALLS, [[-11, 14, 5], [27, 17, 5.5], [-4, 29, 5]]);

  // ---- clouds
  const clouds = [[597, 52, 260, 90], [1003, 84, 205, 92], [1515, 28, 175, 94]].map(([x, y, w, d], i) => {
    const m = new T.Mesh(new T.PlaneGeometry(1, 0.5), new T.MeshBasicMaterial({ map: cloudPicture(13 + i * 31), transparent: true, depthWrite: false, toneMapped: false, opacity: 0.85 }));
    m.position.copy(ray(x, y, d));
    m.scale.setScalar(((w * 1.0) / SHOT.f) * d);
    m.renderOrder = -5;
    root.add(m);
    return m;
  });

  const d = new T.Object3D(),
    e2 = new T.Vector3();
  function update(dt, t, calm) {
    river.time.value = calm ? 3 : t;
    let k = 0;
    pads.forEach((p, i) => {
      // Up and down on the coil, and down again under a weight.
      p.push.to = p.load ? -0.35 : 0;
      p.load = false;
      p.push.step(min(dt, 1 / 30));
      const y = p.amp * (calm ? 0.35 : 1) * sin(t * p.rate + i * 1.3) + p.push.x;
      p.vy = dt > 0 ? (y - p.g.dy) / dt : 0;
      p.g.dy = y;
      p.mesh.position.y = p.c.y + y;
      const low = p.base.y + 0.36,
        high = p.c.y + y - 0.8;
      d.position.set(p.base.x, low, p.base.z);
      d.rotation.set(0, 0, 0);
      d.scale.set(1, high - low, 1);
      d.updateMatrix();
      coils.setMatrixAt(i, d.matrix);
      for (const b of p.bolts) {
        d.position.copy(e2.copy(b).add(p.mesh.position));
        d.rotation.set(0, p.yaw, 0);
        d.scale.setScalar(1);
        d.updateMatrix();
        bolts.setMatrixAt(k++, d.matrix);
      }
    });
    coils.instanceMatrix.needsUpdate = bolts.instanceMatrix.needsUpdate = true;
    GEARS.forEach((g, i) => {
      d.position.copy(g.p);
      d.rotation.copy(g.e);
      d.rotateZ(t * g.turn * (calm ? 0.4 : 1.6));
      d.scale.setScalar(g.s);
      d.updateMatrix();
      gears.setMatrixAt(i, d.matrix);
    });
    gears.instanceMatrix.needsUpdate = true;
    bub.forEach((b, i) => {
      const life = calm ? (b.t / 9) % 1 : ((t * b.v + b.t) / 1.4) % 1,
        s = b.s * min(1, life * 6) * min(1, (1 - life) * 12);
      d.position.set(b.x + 0.03 * sin(t + i), WATER + 0.02 + 0.08 * life, b.z);
      d.rotation.set(0, 0, 0);
      d.scale.setScalar(max(0.001, s));
      d.updateMatrix();
      bubbles.setMatrixAt(i, d.matrix);
    });
    bubbles.instanceMatrix.needsUpdate = true;
    clouds.forEach((c, i) => {
      c.position.x += calm ? 0 : dt * 0.05 * (i + 1) * 0.3;
    });
  }
  function face(camera) {
    for (const c of clouds) c.quaternion.copy(camera.quaternion);
  }
  return {
    root,
    stand,
    blocks,
    pads,
    update,
    face,
    water: WATER,
    start: spot(715, 866, 0),
    homes: { saw: pads[0].c.clone(), bomb: spot(950, 526, 0), walker: A([[1330, 64]])[0] },
    limit: { x: 0, z: -24, r: 62 },
  };
}
