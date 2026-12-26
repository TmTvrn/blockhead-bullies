// The canyon: a wall of cast toy blocks on the left, more on the right, stepped buttes all around, and the sky.
import * as T from 'three';
import { SUN, castRock, farRock, makeSky, screwMetal } from './canyon-air.js';
import { Pile, block, dice, nearness, solid } from './canyon-rocks.js';
import { SHOT, ray } from './place.js';

const { abs, atan2, cos, hypot, max, min, sin, PI } = Math;
const V = (x, y, z) => new T.Vector3(x, y, z);
const FLOOR = -25,
  ONE = V(1, 1, 1);
const place = (x, y, z, turn = 0) => new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromAxisAngle(V(0, 1, 0), turn), ONE);

// The blocks of the picture. px: left, right and top edge in pixels, z: how far away the front is, d: how deep it is,
// p: 1 teal, 0 bare metal, foot: height of its lower end. The rest is the shape, see block().
// screws: [x, y] in pixels too, and size. storey: height of the upper part of a tall one; stack: 0 leaves it whole.
const WALL = [
  // the big teal one, and what it stands on
  { px: [62, 253, 124], z: 31.8, d: 4.5, p: 1, turn: 0.1, foot: -12, storey: 13, lean: [0, 0.05, 0.05, 0], cut: [0.5, 1.0, 0, 0], bias: -0.1, brow: [0, 0.2, 0.5, 0], roof: [-0.4, 0.02], l: 1.05, screws: [[101, 163, 0.46]] },
  { px: [-70, 76, 127], z: 31.3, d: 1, p: 1, turn: -0.12, foot: -12, storey: 12, lean: [0, 0.02, 0.05, 0], cut: [0, 0.4, 0, 0], brow: [0, 0, 0.9, 0], roof: [0.03, 0], l: 0.6 },
  { px: [-120, 92, 236], z: 30.2, d: 1.2, p: 1, turn: 0.12, foot: -9, lean: [0, 0.16, 0.09, 0], cut: [0, 1.9, 0, 0], brow: [0, 1.5, 0.5, 0], roof: [-0.06, 0], l: 0.92 },
  { px: [60, 262, 400], z: 31.2, d: 6, p: 1, turn: -0.1, foot: -14, lean: [0.05, 0.07, 0.06, 0], cut: [1, 2.2, 0, 0], brow: [0, 0.6, 0.6, 0], roof: [-0.03, 0], l: 0.75 },
  // gray shoulders over it
  { px: [-30, 212, 36], z: 34.6, d: 3, p: 0, turn: -0.12, foot: 4, stack: 0, lean: [0.06, 0.16, 0.2, 0], cut: [3.2, 1.9, 0, 0], bias: -0.12, brow: [0, 0.9, 1.5, 0], browRise: 1.3, roof: [-0.02, 0], l: 0.72 },
  { px: [196, 318, 88], z: 37.2, d: 4, p: 0, turn: -0.05, foot: 0, lean: [0, 0.05, 0.05, 0], cut: [0, 0.7, 0, 0], brow: [0, 0.3, 0.3, 0], roof: [-0.42, 0], l: 1.05 },
  { px: [226, 322, 182], z: 36.2, d: 3, p: 0, turn: 0.1, foot: -4, lean: [0, 0.04, 0.03, 0], cut: [0, 0.9, 0, 0], brow: [0, 0.3, 0.35, 0], roof: [-0.12, 0], l: 0.85 },
  // the upper storey
  { px: [-60, 116, -78], z: 36, d: 6, p: 1, turn: -0.05, foot: 12, lean: [0, 0.07, 0.16, 0], cut: [0, 1.6, 0, 0], brow: [0, 0.6, 0.8, 0], l: 0.95, screws: [[116, 17, 0.36]] },
  { px: [112, 176, -110], z: 38.5, d: 5, p: 1, turn: 0.2, foot: 4, stack: 0, lean: [0, 0.02, 0.03, 0], cut: [0, 0.8, 0, 0], brow: [0, 0.5, 0.5, 0], l: 0.8 },
  { px: [166, 290, -150], z: 40.5, d: 5, p: 1, turn: -0.2, foot: 4, stack: 0, lean: [0.02, 0.05, 0.02, 0], cut: [0.7, 0.6, 0, 0], brow: [0, 0.5, 0.5, 0], l: 0.7 },
  // the leaning gray tower, its neighbors and the teal pillar in front
  { px: [292, 352, -170], z: 39, d: 4, p: 0, turn: -0.1, foot: 4, stack: 0, lean: [0.24, 0.02, 0.06, 0], cut: [0.9, 1.1, 0, 0], brow: [0.6, 0.5, 0.6, 0], l: 1.05 },
  { px: [330, 398, -120], z: 40, d: 5, p: 0, turn: 0.1, foot: 4, stack: 0, lean: [0, -0.07, 0.03, 0], cut: [0, 0.6, 0, 0], brow: [0, 0.6, 0.5, 0], l: 1.0, screws: [[369, 14, 0.5]] },
  { px: [306, 384, 53], z: 37.6, d: 4, p: 1, turn: 0.06, foot: -3, lean: [0.05, 0.02, 0.04, 0], cut: [0.5, 1.4, 0, 0], brow: [0.2, 0.5, 0.4, 0], roof: [0.02, 0], l: 1.12, screws: [[377, 100, 0.26]] },
  { px: [378, 412, 76], z: 40, d: 5, p: 1, turn: 0, foot: -3, lean: [0, 0.02, 0.03, 0], cut: [0, 0.4, 0, 0], brow: [0, 0.4, 0.3, 0], l: 0.95 },
  { px: [376, 443, 138], z: 38.4, d: 6, p: 0, turn: -0.12, foot: -6, lean: [0, 0.03, 0.04, 0], cut: [0.5, 0.9, 0, 0], brow: [0, 0.3, 0.3, 0], roof: [-0.24, 0], l: 1 },
  { px: [408, 428, 126], z: 42, d: 4, p: 0, turn: 0, foot: 0, lean: [0, 0.03, 0.03, 0], cut: [0, 0.4, 0, 0], brow: [0, 0.2, 0.2, 0], l: 0.95 },
  { px: [438, 482, 214], z: 39.4, d: 6, p: 0, turn: 0.1, foot: -8, lean: [0, 0.03, 0.04, 0], cut: [0, 0.7, 0, 0], brow: [0, 0.3, 0.3, 0], roof: [-0.2, 0], l: 0.95 },
  { px: [240, 424, 104], z: 44, d: 4, p: 0, turn: 0, foot: -6, stack: 0, lean: [0, 0.02, 0.02, 0], cut: [0, 0.8, 0, 0], brow: [0, 0.3, 0.3, 0], l: 0.8 },
  // the dark blocks behind the small bullies
  { px: [250, 338, 228], z: 33.4, d: 6, p: 1, turn: 0.05, foot: -14, lean: [0.02, 0.03, 0.05, 0], cut: [0, 1.2, 0, 0], brow: [0, 0.3, 0.4, 0], roof: [-0.05, 0], l: 0.72 },
  { px: [326, 446, 236], z: 35, d: 6, p: 1, turn: -0.12, foot: -14, lean: [0.02, 0.05, 0.05, 0], cut: [0.6, 1.4, 0, 0], brow: [0.3, 0.5, 0.5, 0], roof: [-0.03, 0], l: 0.8 },
  // at the foot of the loop
  { px: [430, 553, 262], z: 36.5, d: 6, p: 1, turn: -0.16, foot: -16, lean: [0.03, 0.05, 0.05, 0], cut: [0.8, 1.2, 0, 0], brow: [0.3, 0.4, 0.45, 0], roof: [-0.14, 0], l: 0.75, screws: [[523, 299, 0.33]] },
  { px: [372, 536, 404], z: 34.2, d: 4, p: 0, turn: 0.12, foot: -16, lean: [0.07, 0.1, 0.1, 0], cut: [1.4, 1.9, 0, 0], bias: 0.12, brow: [0.5, 0.5, 0.9, 0], roof: [-0.08, 0], l: 0.88 },
  { px: [536, 700, 448], z: 37, d: 4, p: 1, turn: -0.12, foot: -16, lean: [0.08, 0.1, 0.12, 0], cut: [1.2, 2, 0, 0], bias: -0.1, brow: [0.4, 0.7, 0.8, 0], roof: [-0.05, 0], l: 0.85 },
  { px: [548, 622, 312], z: 38.5, d: 5, p: 1, turn: 0.12, foot: -16, lean: [0.02, 0.04, 0.05, 0], cut: [0.5, 0.9, 0, 0], brow: [0.2, 0.3, 0.4, 0], roof: [-0.05, 0], l: 0.95 },
  { px: [616, 676, 330], z: 41, d: 5, p: 0, turn: -0.1, foot: -16, lean: [0.04, 0.05, 0.05, 0], cut: [0.7, 0.6, 0, 0], brow: [0.3, 0.3, 0.4, 0], l: 1 },
  { px: [660, 722, 356], z: 43, d: 5, p: 1, turn: 0.2, foot: -16, lean: [0.03, 0.05, 0.05, 0], cut: [0.4, 1, 0, 0], brow: [0.3, 0.4, 0.4, 0], l: 1 },
];
// They stand inside the bend, between the rails.
const NOOK = [
  { px: [1398, 1470, 414], z: 17.0, d: 0.5, p: 0, turn: 0, foot: 0.1, stack: 0, lean: [0.13, 0.05, 0.03, 0.04], cut: [0.3, 0.3, 0, 0], brow: [0.14, 0.1, 0.18, 0], l: 0.94 },
  { px: [1468, 1640, 347], z: 16.6, d: 1.2, p: 1, turn: 0.05, foot: 1, stack: 0, lean: [0.24, 0.05, 0.1, 0.05], cut: [0.5, 0.4, 0, 0], brow: [0.13, 0.15, 0.16, 0], roof: [0.05, 0], l: 0.8 },
  { px: [1442, 1536, 427], z: 16.0, d: 1.3, p: 1, turn: 0.06, foot: -8, lean: [0.2, 0.0, 0.05, 0.02], cut: [0.42, 0.04, 0, 0], brow: [0.11, 0.04, 0.11, 0], l: 0.85, screws: [[1474, 458, 0.18]] },
  { px: [1531, 1690, 432], z: 16.2, d: 1.4, p: 1, turn: 0.04, foot: 1, stack: 0, lean: [0.02, 0.1, 0.04, 0], cut: [0.08, 0.25, 0, 0], brow: [0.08, 0.08, 0.1, 0], l: 1.01 },
  { px: [1412, 1474, 506], z: 16.4, d: 0.7, p: 1, turn: 0.05, foot: -8, lean: [0.12, 0.05, 0.04, 0.02], cut: [0.24, 0.15, 0, 0], brow: [0.1, 0.08, 0.12, 0], l: 0.90 },
  { px: [1450, 1690, 528], z: 14.6, d: 1.4, p: 0, turn: 0.1, foot: -8, lean: [0.2, 0.06, 0.13, 0.03], cut: [0.6, 0.45, 0, 0], bias: 0.15, brow: [0.1, 0.09, 0.14, 0], roof: [0.02, -0.03], l: 1.15, screws: [[1464, 582, 0.18]] },
  { px: [1436, 1620, 664], z: 13.6, d: 0.9, p: 1, turn: 0.02, foot: -8, lean: [0.08, 0.05, 0.1, 0], cut: [0.4, 0.3, 0, 0], brow: [0.12, 0.09, 0.15, 0], roof: [-0.18, 0], l: 0.94 },
  { px: [1684, 1880, 398], z: 15, d: 1.4, p: 0, turn: -0.15, foot: -8, lean: [0.06, 0.1, 0.1, 0.05], cut: [0.4, 0.6, 0.3, 0], brow: [0.14, 0.14, 0.16, 0], l: 1.01 },
  { px: [1690, 1960, 600], z: 13, d: 1.8, p: 1, turn: 0.12, foot: -8, lean: [0.08, 0.12, 0.14, 0.05], cut: [0.5, 0.5, 0, 0.3], brow: [0.12, 0.12, 0.16, 0], l: 0.86 },
];

// Where a point lies in the picture, in pixels.
function seenAt(p) {
  const c = cos(SHOT.pitch),
    s = sin(SHOT.pitch),
    y = p.y - SHOT.eye,
    k = SHOT.f / (-p.z * c - y * s);
  return [SHOT.w / 2 + p.x * k, SHOT.h / 2 - (y * c - p.z * s) * k];
}
// Fits a block to its outline in the picture: a few rounds of looking and correcting.
function setInPicture(b, pile, screws, seed) {
  const { px, z, d, foot, turn } = b,
    mid = (px[0] + px[1]) / 2,
    start = ray(mid, px[2], z);
  let { x, y } = start,
    w = ((px[1] - px[0]) / 1000) * z,
    planes,
    at,
    deep;
  const h = () => y - foot;
  for (let i = 0; i < 9; i++) {
    deep = d + b.lean[2] * h();
    at = place(x, foot, start.z - deep / 2 + b.lean[2] * h(), turn); // x is the middle of its foot
    planes = block({ ...b, w: w + (b.lean[0] + b.lean[1]) * h(), h: h(), d: deep });
    let l = 1e9,
      r = -1e9,
      t = 1e9;
    for (const p of solid(planes).P) {
      if (p.y < h() * 0.55) continue;
      const [u, v] = seenAt(p.applyMatrix4(at));
      l = min(l, u);
      r = max(r, u);
      t = min(t, v);
    }
    const k = z / 1000;
    x += (mid - (l + r) / 2) * k;
    w = max(0.8, w + (px[1] - px[0] - (r - l)) * k * 0.8);
    y += (t - px[2]) * k;
  }
  // Tall ones stand on another block, a little wider, so that the wall climbs in steps.
  const full = h();
  if (full > (b.storey ?? 8.5) && b.stack !== 0) {
    const cutAt = foot + full - (b.storey ?? 4.5 + 4 * ((seed * 7.3) % 1)),
      lift = cutAt - foot,
      grow = 0.5 + 0.7 * ((seed * 5.1) % 1),
      side = (b.lean[0] + b.lean[1]) * (full - lift);
    pile.add(
      block({ w: w + side + grow, h: lift + 0.05, d: d + b.lean[2] * (full - lift) + grow, lean: b.lean.map((l) => l * 0.3), cut: b.cut.map((c) => c * 1.15), bias: -b.bias || 0.1, brow: [0.35, 0.35, 0.5, 0], roof: [0, 0] }),
      place(x + ((b.lean[0] - b.lean[1]) * lift) / 2, foot, start.z - d / 2 + (b.lean[2] * (full - lift)) / 2, turn + (seed - 0.5) * 0.16),
      { tone: [seed * 3.7 % 1 < 0.35 ? 1 - b.p : b.p, (seed + 0.37) % 1, (b.l ?? 1) * 0.92], bevel: min(0.15, z * 0.0045) },
    );
    planes = planes.map((q) => ({ n: q.n, d: q.d }));
    planes[0].d = -lift; // the lower end of the upper block
  }
  const made = pile.add(planes, at, { tone: [b.p, seed, b.l ?? 1], bevel: b.bevel ?? min(0.15, z * 0.0045) });
  // A screw sits on the face that is seen under its pixel.
  const eye = V(0, SHOT.eye, 0);
  for (const [u, v, size] of b.screws ?? []) {
    const dir = ray(u, v, 1).sub(eye);
    let near = 0,
      face = null;
    for (const f of made.faces) {
      const k = f.n.dot(dir),
        t = f.n.dot(f.mid.clone().sub(eye)) / k;
      if (k < 0 && t > near) [near, face] = [t, f];
    }
    if (!face) continue;
    const up = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), face.n).multiply(new T.Quaternion().setFromAxisAngle(V(0, 1, 0), seed * 9));
    screws.push(new T.Matrix4().compose(dir.multiplyScalar(near).add(eye).addScaledVector(face.n, -0.02), up, V(size, size, size)));
  }
}

// A butte: tiers of blocks, narrow and high behind, wide and low in front. Faces that turn away from the track are left out.
function butte(pile, r, { x, z, top, wide, foot = FLOOR, steps = 3, teal = 0.12, light = 1, drop = 0.2, mesa = false }) {
  const out = V(x, 0, z - 12).normalize(),
    skip = (n, p) => n.x * p.x + n.z * (p.z - 12) > 0.35 * hypot(p.x, p.z - 12) || (n.y > 0.5 && p.y > 32),
    turn = atan2(-out.x, -out.z);
  let y = top;
  for (let s = 0; s < steps; s++) {
    const span = wide * (mesa ? 0.4 + (0.6 * s) / max(1, steps - 1) : steps < 2 ? 0.7 : 0.58 + (0.42 * s) / (steps - 1)),
      n = mesa ? [1, 1, 2, 3, 3][s] : s === 0 ? 1 + (r() < 0.35) : s === 1 ? 2 : 2 + Math.round(r() * 1.4),
      ahead = wide * 0.24 * s,
      shift = (r() - 0.5) * wide * 0.12;
    let from = -span / 2;
    for (let i = 0; i < n; i++) {
      const w = (span / n) * (0.8 + 0.4 * r()),
        h = y - foot - (i || s ? wide * drop * r() * 0.75 : 0),
        u = from + w / 2 + shift,
        c = () => (r() < 0.65 ? w * (0.08 + 0.16 * r()) : 0),
        lean = () => ((0.06 + 0.14 * r()) * w) / max(4, h);
      from += w * 0.97;
      if (h < 2.5) continue;
      const near = ahead + (r() - 0.5) * wide * 0.1;
      pile.add(
        block({ w: w * 1.04, d: max(w * 0.8, wide * 0.34), h, lean: [lean(), lean(), lean(), lean()], cut: [c(), c(), 0, 0], bias: (r() - 0.5) * 0.5, brow: r() < 0.5 ? [w * 0.07, w * 0.07, w * 0.08, 0] : [0, 0, 0, 0], roof: [(r() - 0.5) * 0.1, 0] }),
        place(x - out.x * near - out.z * u, foot, z - out.z * near + out.x * u, turn + (r() - 0.5) * 0.35),
        { tone: [r() < teal ? 0.7 : 0, r(), light * (0.82 + 0.36 * r())], bevel: min(0.3, w * 0.03), fine: false, skip, body: false },
      );
    }
    y -= wide * drop * (0.7 + 0.8 * r());
  }
}

// Buttes that the picture shows: [left, right, top] in pixels, how far away.
const FAR = [
  [494, 604, 160, 78, 3, 0.1], [566, 640, 238, 70, 2, 0.4], [712, 790, 196, 98, 3, 0], [640, 730, 262, 72, 3, 0.4], [776, 850, 300, 104, 3, 0],
  [820, 905, 372, 92, 2, 0.2], [936, 992, 390, 84, 2, 0], [900, 975, 432, 66, 2, 0.3], [1030, 1092, 412, 74, 3, 0], [1082, 1150, 390, 100, 3, 0], [1000, 1050, 436, 70, 2, 0.2],
  [1330, 1444, 168, 88, 4, 0], [1222, 1330, 330, 108, 3, 0], [1418, 1600, 290, 60, 4, 0.1], [1150, 1240, 404, 82, 3, 0.1], [1376, 1440, 412, 62, 2, 0.1],
];

export function makeCanyon({ calm }) {
  const root = new T.Group(),
    clock = { value: 0 },
    r = dice(41),
    screws = [],
    metal = screwMetal(clock);
  const add = (g, m, cast) => {
    const o = new T.Mesh(g, m);
    o.castShadow = cast;
    o.receiveShadow = cast;
    root.add(o);
    return o;
  };

  // ---- the wall on the left and the blocks on the right
  const wall = new Pile();
  WALL.forEach((b, i) => setInPicture(b, wall, screws, (i * 0.381966) % 1));
  // The wall goes on past the edge of the picture.
  for (let i = 0; i < 9; i++) {
    const x = -31 - i * 3.6 - r() * 1.5,
      w = 4.5 + r() * 3,
      h = 14 + r() * 12;
    for (let s = 0; s < 2; s++) {
      const hh = h * (s ? 1.35 : 0.72) + 14;
      wall.add(block({ w: w * (1 - 0.1 * s), d: 6, h: hh, lean: [0.02, 0.03, 0.05, 0].map((q) => q * (0.5 + r())), cut: [r() * 1.8, r() * 1.8, 0, 0], brow: [0.5, 0.6, 0.8 * r() + 0.2, 0], roof: [(r() - 0.5) * 0.4, 0] }), place(x + s * 1.7, -14, -38 - s * 5 - i * 0.2 + r() * 1.5, (r() - 0.5) * 0.5 + 0.25), { tone: [r() < 0.5 ? 1 : 0, r(), 0.85 + 0.3 * r()], bevel: 0.17 });
    }
  }
  const lo = V(-32, -12, -52),
    hi = V(0, 23, -28);
  add(wall.geometry(), castRock(clock, nearness(wall.bodies, lo, hi, 0.42)), true);
  const nook = new Pile();
  NOOK.forEach((b, i) => setInPicture(b, nook, screws, (0.3 + i * 0.381966) % 1));
  add(nook.geometry(), castRock(clock, nearness(nook.bodies, V(5, -8, -23), V(24, 10, -9), 0.2)), true);

  // ---- screws
  const line = [[1.0, -0.06], [1.02, 0.08], [0.95, 0.24], [0.78, 0.40], [0.52, 0.50], [0.25, 0.54], [0, 0.55]].map(([x, y]) => new T.Vector2(x, y)),
    heads = new T.InstancedMesh(new T.LatheGeometry(line, 28), metal, screws.length);
  screws.forEach((m, i) => heads.setMatrixAt(i, m));
  heads.castShadow = heads.receiveShadow = true;
  heads.frustumCulled = false;
  root.add(heads);

  // ---- buttes: those of the picture, then a ring all around, open towards the sun
  const rock = farRock(clock),
    piles = Array.from({ length: 6 }, () => new Pile()),
    sector = (x, z) => piles[Math.floor(((atan2(x, z - 12) / (2 * PI) + 1 + 1 / 12) % 1) * 6)];
  for (const [x0, x1, y, d, steps, teal] of FAR) {
    const p = ray((x0 + x1) / 2, y, d);
    butte(sector(p.x, p.z), r, { x: p.x, z: p.z, top: p.y, wide: (((x1 - x0) / 1000) * d) * 1.05, steps, teal, drop: 0.17, mesa: true, light: 0.92 });
  }
  const sunward = atan2(SUN.x, SUN.z);
  for (let ring = 0; ring < 3; ring++) {
    const R = [70, 96, 132][ring],
      n = [17, 19, 17][ring];
    for (let i = 0; i < n; i++) {
      const a = ((i + r() * 0.5) / n) * 2 * PI + ring,
        x = sin(a) * R * (0.94 + 0.16 * r()),
        z = 12 + cos(a) * R * (0.94 + 0.16 * r());
      // What the picture shows is placed by hand.
      if (z < 0 && abs(x / z) < 0.95 && ring < 2) continue;
      const open = 0.5 + 0.5 * cos(a - sunward),
        top = (6 + 30 * r() ** 1.3) * (1 - 0.85 * open ** 3) * (z < 0 && abs(x / z) < 0.95 ? 0.35 : 1);
      butte(sector(x, z), r, { x, z, top, wide: 13 + 11 * r(), steps: 4 + (r() < 0.4), teal: 0.2, drop: 0.14 + 0.2 * r() });
    }
  }
  // Low rock deep under the track.
  for (let i = 0; i < 26; i++) {
    const a = i * 2.399,
      R = 12 + 46 * ((i + 0.5) / 26) ** 0.6;
    const x = sin(a) * R,
      z = 12 + cos(a) * R;
    butte(sector(x, z), r, { x, z, top: -21 + 9 * r(), wide: 7 + 8 * r(), steps: 2, teal: 0.2 });
  }
  for (const p of piles) if (p.index.length) add(p.geometry(), rock, false);
  const ground = new T.CircleGeometry(400, 48).rotateX(-PI / 2).translate(0, FLOOR, 0),
    n = ground.attributes.position.count;
  ground.setAttribute('tone', new T.Float32BufferAttribute(Array.from({ length: n }, () => [0, 0.3, 1]).flat(), 3));
  ground.setAttribute('edge', new T.Float32BufferAttribute(new Float32Array(n), 1));
  add(ground, rock, false);

  const sky = makeSky(clock);
  root.add(sky);
  return {
    root,
    update(dt, time) {
      clock.value = calm ? 0 : time * 0.12;
    },
    quality(level) {
      sky.material.uniforms.uFine.value = level === 'light' ? 0 : 1;
    },
  };
}
