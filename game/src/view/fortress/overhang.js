// The Overhang. A king asked his crew for a portrait and a castle, and they
// built both at once: a chest the wrong way up, a bad-tempered head with a
// crown on it, and two crane arms that carry other people's hills home like
// shopping. It sits on somebody's head and nobody has noticed.
//
// Metres. The origin is the middle of the head on the shoulder deck, the face
// looks along +z. The mouth, the slot, the crown floor and the box are where
// the course says they are (`course.fort`).
import { ink, primer as P, red, valley } from '../../core/palette.js';
import { rng } from '../works/forge.js';
import { flood, links, scaffold } from '../works/iron.js';

const { abs, max, min, round, floor, PI, sin, cos, sign } = Math;

const FACE = 0xf5b70d;
const FACE2 = 0xffc62a;
const LAMP = 0xffd45e;
export const HEAD = { w: 36, h: 30, d: 36, slot: 2.4, deep: 5 };
// Where the pupils swim, for the left eye and the right.
export const EYE = { x: 9.7, y: 18.7, z: 19 };
// Fists, and the hills that hang from them.
export const FIST = [{ k: -1, x: -88, y: 24, z: -17, r: 15, drop: 24 }, { k: 1, x: 87, y: 17, z: 6, r: 12, drop: 27 }];
// Where the smoke comes out.
export const STACKS = [[24, 16.8, -15.6], [31, 23.8, -15.6]];
// The corners of the mouth, left and right of the slot that the lift runs in.
const MOUTH = [[[-15.4, 9.6], [-10.6, 6.9], [-7.6, 9.8], [-2.4, 7.4], [-2.4, -0.4], [-13, -0.4]], [[2.4, 7.4], [7.8, 9.4], [10.8, 7], [15, 8.6], [13, -0.4], [2.4, -0.4]]];
const both = [-1, 1];
const corners = both.flatMap((a) => both.map((b) => [a, b]));
const mirrored = (k, pts) => pts.map(([x, y]) => [x * k, y]);

// `grown` 1 to 5 is how far they have got. `far` leaves out what nobody can see
// from another act. Eyes and windows go to `glow`.
export function overhang(f, { glow = f, grown = 5, far = false } = {}) {
  chest(f, glow, grown, far);
  head(f, glow, grown, far);
  arms(f, grown, far);
  yard(f, glow, grown, far);
}

// A storey is an ink core with separate blocks standing proud of it.
function storey(f, y, w, h, d, { glow, R, skip = 0, win = 0, far }) {
  const reds = [P.red, P.red, P.red, 0xb51c28, P.redDeep];
  const gap = 0.6;
  if (far) {
    f.box(P.red, 0, y + h / 2, 0, w, h - gap * 1.6, d);
    return;
  }
  f.box(ink, 0, y + h / 2, 0, w - 1.2, h - 0.1, d - 1.2);
  const H = h - gap;
  const row = (len, put) => {
    const n = max(1, round(len / 8.4));
    for (let i = 0; i < n; i++) {
      if (R() >= skip) put(-len / 2 + (len * (i + 0.5)) / n, len / n - gap, reds[floor(R() * reds.length)], R() < win);
    }
  };
  const mid = y + h / 2;
  row(w, (u, b, c, lit) => {
    f.box(c, u, mid, d / 2 - 0.4, b, H, 1.6);
    if (!lit) return;
    f.box(ink, u, mid, d / 2 + 0.44, b * 0.42, H * 0.5, 0.16);
    glow.box(LAMP, u, mid, d / 2 + 0.54, b * 0.28, H * 0.36, 0.16);
  });
  row(w, (u, b, c) => f.box(c, u, mid, -d / 2 + 0.4, b, H, 1.6));
  for (const k of both) {
    row(d, (u, b, c, lit) => {
      f.box(c, k * (w / 2 - 0.4), mid, u, 1.6, H, b);
      if (!lit) return;
      f.box(ink, k * (w / 2 + 0.44), mid, u, 0.16, H * 0.5, b * 0.42);
      glow.box(LAMP, k * (w / 2 + 0.54), mid, u, 0.16, H * 0.36, b * 0.28);
    });
  }
}

// Biggest on top. Nobody checked the drawing.
function chest(f, glow, grown, far) {
  const R = rng(11);
  const S = [[20, 9.5, 17], [36, 10, 26], [54, 11, 35], [72, 11, 44]];
  let y = -44;
  S.forEach(([w, h, d], i) => {
    if (grown < 2 && i === 3) {
      for (const a of both) for (const b of [-1, 0, 1]) f.truss(P.iron, [a * w * 0.44, y, b * d * 0.44], [a * w * 0.44, y + h, b * d * 0.44], 2.4, { bay: 5, joints: false });
    } else storey(f, y, w, h, d, { glow, R, skip: i === 2 ? 0.1 : 0, win: i ? 0.24 : 0, far });
    y += h;
    if (i < 3) f.box(ink, 0, y + 0.2, 0, S[i + 1][0] + 0.6, 0.9, S[i + 1][2] + 0.6);
  });
  f.box(P.iron, 0, -1.9, 0, 71.4, 1.3, 43.4, P.ironLight);
  const pitch = far ? 7 : 3.4;
  for (const b of both) f.hazard([-37, -2, b * 22.4], [37, -2, b * 22.4], 1.5, 2.2, { pitch });
  for (const a of both) f.hazard([a * 36.6, -2, 21.6], [a * 36.6, -2, -21.6], 1.5, 2.2, { pitch });
  // The collar it is wedged in with, and the props that hold the joke up.
  f.hazard([-11.6, -43.4, 0], [11.6, -43.4, 0], 20.4, 1.8, { pitch: 3 });
  for (const [a, b] of corners) {
    f.beam(P.iron, [a * 9.6, -36, b * 8], [a * 34, -13.6, b * 20], 1.7);
    if (!far) f.beam(P.ironLight, [a * 17, -29, b * 12], [a * 35, -14, b * 7], 1);
  }
}

function head(f, glow, grown, far) {
  const { w, h, d, slot, deep } = HEAD;
  const half = w / 2;
  const z = d / 2;
  if (grown < 3) {
    // For one act it is a frame, for another a face with no head behind it.
    for (const [a, b] of corners) f.truss(P.iron, [a * 16, -1.4, b * 15], [a * 16, h, b * 15], 3, { bay: 5, joints: !far });
    for (const y of [1, h]) {
      for (const b of both) f.girder(P.red, [-18, y, b * 15], [18, y, b * 15], 2.2, 1.6, { pace: 6 });
      for (const a of both) f.girder(P.red, [a * 16, y, -15], [a * 16, y, 15], 2.2, 1.6, { pace: 6 });
    }
    if (grown < 2) return;
    f.box(FACE, -10.2, h / 2, z - 1, 15.6, h - 2, 1.4);
  } else {
    // The slot down the middle is the plates they never got. The lift runs in it.
    f.box(FACE, 0, h / 2 - 0.2, -deep / 2, w, h - 0.4, d - deep, FACE2);
    const wide = half - slot;
    for (const k of both) f.box(ink, k * (slot + wide / 2), h / 2 - 0.2, z - deep / 2 - 0.3, wide, h - 0.4, deep);
    f.box(ink, 0, h / 2, z - deep - 0.05, slot * 2, h - 0.6, 0.3);
    plates(f, far);
    if (!far) shaft(f, glow);
  }
  for (const k of grown < 3 ? [-1] : both) {
    const front = grown < 3 ? z - 0.2 : z + 0.3;
    f.paper(ink, mirrored(k, [[3.4, 15.2], [3, 18], [15.6, 25.8], [14.4, 17.2], [9.6, 14]]), front, 0.5);
    glow.paper(red, mirrored(k, [[5.6, 16.8], [5.4, 17.9], [13.4, 22.6], [12.9, 17.8], [9.4, 15.6]]), front + 0.5, 0.1);
  }
  if (grown < 3) return;
  // The mouth is the front gate. Teeth above, and what is left of them below.
  for (const side of MOUTH) f.paper(ink, side, z + 0.3, 0.45);
  for (const [x, a, b] of [[-11.4, 4.4, 3], [-7.4, 5, 3], [7.4, 5, 3], [11.3, 3, 2.8]]) f.box(P.bone, x, 8 - a / 2, z + 1, b, a, 1.1);
  for (const [x, a] of [[-9.2, 2], [9.4, 2.6]]) f.box(P.bone, x, a / 2, z + 1, 2.8, a, 1.1);
  for (const k of both) {
    f.box(P.red, k * (half + 1.6), 13, 0, 3.6, 9, 9);
    f.drum(ink, k * (half + 3.8), 13, 0, 3, 3, 1.4, 8, ink, 'x');
  }
  if (grown > 3) crown(f, far);
}

// The face is put on in squares, and one of them is still coming off.
function plates(f, far) {
  const { w, h, d, slot } = HEAD;
  const z = d / 2;
  const wide = (w / 2 - slot) / 2;
  if (far) {
    for (const k of both) f.box(FACE, k * (slot + wide), h / 2, z - 0.2, wide * 2, h, 0.9, FACE2);
    return;
  }
  for (const k of both) for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) {
    const x = k * (slot + wide * (i + 0.5));
    const y = (h * (j + 0.5)) / 4;
    if (k > 0 && i === 1 && j === 3) f.push(x + 1.6, y - 1.3, z + 0.7, 0.12, 0, 0.27);
    else f.push(x, y, z - 0.2);
    f.box((i + j) % 2 ? FACE : 0xefae08, 0, 0, 0, wide - 0.18, h / 4 - 0.18, 0.9, FACE2);
    for (const a of both) if (i || a !== k) f.box(ink, a * (wide / 2 - 1), h / 8 - 1, 0.5, 0.7, 0.7, 0.3);
    f.pop();
  }
  // What is behind the loose one.
  for (let i = 0; i < 3; i++) f.box(P.ironLight, w / 2 - 1.6 - i * 2.4, h - 4, z - 0.4, 0.5, 7, 0.5);
}

function shaft(f, glow) {
  const { h, d, slot, deep } = HEAD;
  const z = d / 2;
  for (const k of both) {
    f.beam(P.ironLight, [k * (slot - 0.24), 0, z - deep + 0.4], [k * (slot - 0.24), h, z - deep + 0.4], 0.3);
    f.hazard([k * (slot + 0.1), 0.2, z + 0.42], [k * (slot + 0.1), h - 0.3, z + 0.42], 0.5, 0.5, { pitch: 1.1 });
  }
  for (let y = 1.4; y < h - 1; y += 2.2) f.beam(P.iron, [-slot, y, z - deep + 0.35], [slot, y, z - deep + 0.35], 0.22);
  for (let y = 6; y < h; y += 6) glow.box(LAMP, 0, y, z - deep + 0.3, 1.1, 0.5, 0.2);
}

function crown(f, far) {
  const { w, h, d } = HEAD;
  const a = w / 2;
  const b = d / 2;
  const bright = 0xffcf33;
  // The hat band, with gems on it like a row of bolts.
  f.box(ink, 0, h - 3.3, -0.4, w + 2.2, 1.2, d + 1);
  for (const k of both) {
    f.box(P.amber, k * (a / 2 + 1.7), h - 1.6, b + 0.5, a - 2.3, 2.6, 1.6, P.plate);
    f.box(P.amber, k * (a + 0.5), h - 1.6, 0, 1.6, 2.6, d + 1.4);
    if (!far) for (let i = 0; i < 3; i++) f.box(i % 2 ? P.blue : P.red, k * (5 + i * 5.2), h - 1.6, b + 1.4, 2, 1.5, 0.5);
  }
  f.box(P.amber, 0, h - 1.6, -b - 0.5, w + 2.4, 2.6, 1.6);
  // Three walls. The south one is the piece that is missing.
  const wall = (x, z, wx, wz, t) => {
    f.box(P.amber, x, h + t / 2, z, wx, t, wz, bright);
    f.box(ink, x, h + t + 0.2, z, wx + 0.5, 0.5, wz + 0.5);
  };
  for (const k of both) {
    wall(k * (a - 0.6), -6.5, 1.8, 23, 3.6);
    wall(k * (a / 2 + 2), -b + 0.6, a - 4, 1.8, 3.6);
  }
  wall(0, -b + 0.6, 9, 1.8, 2.2);
  const point = (x, z, t, s) => {
    f.box(P.amber, x, h + t / 2, z, s, t, s, bright);
    f.box(ink, x, h + t, z, s + 0.4, 0.5, s + 0.4);
    f.drum(P.amber, x, h + t + s * 0.55, z, s * 0.72, 0.15, s * 1.1, 4, P.amber, 'y', 0.5);
    if (far || z > 5) return;
    const side = abs(x) > 15 && z > -10;
    f.push(x, h + t * 0.62, z, side ? (-sign(x) * PI) / 2 : 0, 0, PI / 4);
    f.box(ink, 0, 0, s / 2, s * 0.62, s * 0.62, 0.3);
    f.box(red, 0, 0, s / 2 + 0.16, s * 0.42, s * 0.42, 0.3);
    f.pop();
  };
  for (const k of both) {
    point(k * (a - 0.4), -b + 0.6, 8.5, 5);
    point(k * (a - 0.2), -4, 6, 4.2);
    point(k * (a - 0.4), b - 1.6, 1.2, 3.2);
    point(k * 10.4, -b + 0.2, 5.4, 4);
  }
}

function arms(f, grown, far) {
  for (const { k, x, y, z } of FIST) {
    if (grown < 2 && k < 0) continue;
    const sh = [k * 39, -7, 2];
    const el = [x - k * 8, y + 1, z];
    f.box(P.blue, ...sh, 14, 15, 18);
    f.box(ink, sh[0], sh[1] + 7.8, sh[2], 14.8, 1.2, 18.8);
    f.drum(P.red, sh[0], sh[1], sh[2] + 9.6, 4.6, 4.6, 1.8, 8, P.red, 'z', 0.5);
    f.drum(ink, sh[0], sh[1], sh[2] + 10.7, 2, 2, 1.4, 6, ink, 'z');
    const a = [sh[0] + k * 6, sh[1] + 3, sh[2]];
    f.truss(P.red, a, el, 8.6, { bar: 1.25, bay: far ? 14 : 9.4, web: P.redDeep, joints: !far });
    if (grown > 2) for (const [h, u] of [[25, 1], [19, 0.62]]) f.beam(ink, [k * 19, h, -2], [a[0] + (el[0] - a[0]) * u, a[1] + 5 + (el[1] - a[1]) * u, a[2] + (el[2] - a[2]) * u], 0.7);
    // Four blunt fingers and a thumb, all of them blocks. Inside is a winch.
    f.push(x, y, z, 0, 0, -k * 0.06);
    f.box(ink, 0, 0, 0, 16.6, 14.6, 14.6);
    for (let i = 0; i < 4; i++) f.box(P.blue, k * (-6 + i * 4.1), -0.4, 0.8, 3.6, 15.6, 16);
    f.box(P.blueLight, k * -2, -4.6, 9.4, 11.4, 4.3, 3.8);
    f.hazard([-8.8, 8.5, 0], [8.8, 8.5, 0], 16.2, 2, { pitch: far ? 5 : 3 });
    f.drum(ink, 0, 12, 0, 1.4, 1.4, 6, 6);
    f.pop();
  }
}

// Somebody's hill, with the house still on it. The origin is the fist, the
// chains are part of it, so the whole thing can be dropped.
export function shopping(f, { k, r, drop }, far) {
  const top = -7 - drop;
  const tilt = k * 0.12;
  const at = [[-0.9, 0.55], [0.9, 0.55], [0, -1]];
  for (const [a, b] of at) links(f, [a * 3, -7.4, b * 2], [a * r * 0.86, top + a * r * 0.86 * sin(tilt), b * r * 0.8], far ? 6 : 3.4);
  f.push(0, top, 0, 0, 0, tilt);
  const n = far ? 12 : 22;
  const v = valley;
  let low = 0;
  for (const [h, a, b, c] of [[1.1, 1, 1.02, v.lawnLip], [1.6, 0.99, 0.98, v.pith], [3.6, 0.96, 0.9, v.flesh], [2.8, 0.88, 0.72, v.terra], [2.6, 0.68, 0.4, v.core]]) {
    f.drum(c, 0, low - h / 2, 0, r * b, r * a, h, n, low ? c : v.lawn[0]);
    low -= h;
  }
  f.drum(v.cream, 0, 1.7, 0, 3.6, 3.4, 3.4, 12);
  f.drum(v.apricot, 0, 4.4, 0, 4.4, 2.6, 2, 12);
  f.drum(v.flesh, 0, 6, 0, 2.6, 0.6, 1.4, 12);
  if (!far) f.drum(v.core, 0, 1.5, 3.4, 1.1, 1.1, 0.5, 12, v.butter, 'z');
  for (const [a, b, s] of [[-0.5, -0.35, 1.3], [0.55, -0.3, 1], [-0.62, 0.3, 0.8], [0.35, 0.55, 0.7]]) {
    f.drum(v.trunk, a * r, 1.6 * s, b * r, 0.7 * s, 0.5 * s, 3.2 * s, 6);
    for (const [q, h, c] of [[3, 4, v.leafDeep], [2.4, 5.8, v.leaf], [1.5, 7.3, v.leafPale]]) f.drum(c, a * r, h * s, b * r, q * s, q * 0.86 * s, 1.7 * s, far ? 7 : 11);
  }
  for (const [a, b] of at) f.hazard([a * r * 0.86 - 1.8, 0.4, b * r * 0.8], [a * r * 0.86 + 1.8, 0.4, b * r * 0.8], 3.4, 0.9, { pitch: 1.3 });
  f.box(P.red, 0, -3.4, 0, r * 2.06, 1.9, 2.6);
  f.box(P.red, 0, -5.6, 0, 2.6, 5, r * 2.06);
  f.pop();
}

// It is still a building site: a tower crane out of the back, chimneys, and a
// scaffold up one cheek.
function yard(f, glow, grown, far) {
  const x = -27;
  const z = -13;
  const bay = far ? 8 : 4.6;
  f.truss(P.iron, [x, -1.4, z], [x, 47, z], 4.2, { bay, joints: !far, top: P.ironLight });
  f.box(P.blue, x, 48.6, z, 7, 5.6, 7);
  f.box(P.amber, x, 48.8, z + 3.6, 4.4, 2.6, 0.4);
  f.truss(P.red, [x + 2, 52, z], [-8, 57, -6], 3.2, { bay, joints: !far, web: P.redDeep });
  f.truss(P.red, [x - 2, 52, z], [x - 15, 50, z - 5], 3.2, { bay, joints: !far, web: P.redDeep });
  f.box(ink, x - 15, 47.4, z - 5, 6, 6.4, 5.6);
  if (grown > 2) for (const [a, h] of STACKS) {
    f.box(P.blue, a, h / 2 - 1.3, -15.6, 5, h, 5);
    f.box(ink, a, h - 0.6, -15.6, 6.2, 1.6, 6.2);
    if (!far) f.hazard([a - 2.7, h - 4, -15.6], [a + 2.7, h - 4, -15.6], 5.4, 1.4, { pitch: 1.8 });
  }
  if (far) return;
  scaffold(f, { x: 24.4, z: 11, foot: -1.4, top: 24, w: 9, d: 8, cols: 1 });
  for (const [a, r] of [[-30, -0.5], [31, 0.5]]) flood(f, a, -1.3, 18, r, 5, 2.2, glow);
  // Somebody left the shopping on the terrace.
  for (const a of [-14, 15]) for (let i = 0; i < 3; i++) f.box([P.red, P.blue, P.amber][i], a + (i % 2) * 1.6, -0.5 + i * 1.5, 19.5, 2.6 - i * 0.3, 1.5, 2, undefined, i * 0.4);
}

// ---- What Pip gets to stand on ----------------------------------------------
// Light boards on a red back. The origin is the root of the tongue, on top.
export function tongue(f, { w, from, to }) {
  const l = from - to;
  const n = round(l / 2.6);
  const edge = w / 2 - 0.36;
  f.box(P.red, 0, -4, l / 2, w, 7.9, l, P.timber);
  for (let i = 0; i < n; i++) f.box(i % 2 ? P.timber : 0xdca96b, 0, -0.06, (l * (i + 0.5)) / n, w - 1.5, 0.12, l / n - 0.05);
  for (const k of both) {
    f.hazard([k * edge, -0.11, 0], [k * edge, -0.11, l], 0.72, 0.22, { pitch: 1.1 });
    for (let i = 0; i < 7; i++) f.box(P.redDeep, k * (w / 2 + 0.05), -3.4, (l * (i + 0.5)) / 7, 0.3, 5, l / 7 - 0.5);
    f.drum(ink, k * 3.2, -2.6, l + 0.2, 0.4, 0.4, 0.4, 6, ink, 'z');
  }
  f.hazard([-w / 2, -0.11, l - 0.3], [w / 2, -0.11, l - 0.3], 0.62, 0.23, { pitch: 1.1 });
  f.box(P.redDeep, 0, -4.4, l + 0.05, w - 1.2, 5.4, 0.3);
}

export function crownFloor(f, { w, d }) {
  const n = 8;
  const { slot, deep } = HEAD;
  const back = d / 2 - deep;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const x0 = -w / 2 + (w * i) / n;
    const x1 = x0 + w / n;
    const z0 = -d / 2 + (d * j) / n;
    const z1 = z0 + d / n;
    const col = (i + j) % 2 ? P.plate : 0xb0bbc8;
    const lay = (a, b, c, e) => {
      if (b - a > 0.01 && e - c > 0.01) f.quad(col, [a, 0, e], [b, 0, e], [b, 0, c], [a, 0, c]);
    };
    // Everything but the slot that the lift comes up through.
    lay(x0, x1, z0, min(z1, back));
    lay(x0, min(x1, -slot), max(z0, back), z1);
    lay(max(x0, slot), x1, max(z0, back), z1);
  }
  for (const k of both) f.hazard([k * slot, 0.03, d / 2 - 0.45], [(k * w) / 2, 0.03, d / 2 - 0.45], 0.9, 0.12, { pitch: 1.3 });
}

export function royalBox(f, { w, d }) {
  f.box(P.red, 0, -0.6, 0, w, 1.2, d, P.plate);
  f.hazard([-w / 2, -0.12, d / 2 - 0.15], [w / 2, -0.12, d / 2 - 0.15], 0.4, 0.26, { pitch: 0.6 });
  for (const k of both) {
    f.box(P.amber, k * (w / 2 - 0.1), 0.5, 0, 0.36, 1, d, 0xffcf33);
    f.drum(P.amber, k * (w / 2 - 0.1), 1.6, d / 2 - 0.2, 0.34, 0.05, 0.9, 4, P.amber, 'y', 0.5);
    f.beam(P.iron, [k * 2, -1.1, d / 2 - 0.4], [k * 2, -3, -d / 2], 0.4);
  }
  // A curtain made of blocks, because cloth is for the valley.
  for (let i = 0; i < 7; i++) f.box(i % 2 ? P.redDeep : P.red, -w / 2 + (w * (i + 0.5)) / 7, 1.1, -d / 2 + 0.2, w / 7 - 0.06, 2.4 - 0.12 * abs(i - 3), 0.4);
}

// The nose. Pip stands on it all the way up, with an eye on either side.
export function nose(f) {
  const u = 2.2;
  const v = 2.1;
  f.box(P.plate, 0, -0.1, 0, u * 2 - 0.9, 0.2, v * 2 - 0.9);
  for (const k of both) {
    f.hazard([-u, -0.11, k * (v - 0.22)], [u, -0.11, k * (v - 0.22)], 0.44, 0.22, { pitch: 0.6 });
    f.hazard([k * (u - 0.22), -0.11, 0.44 - v], [k * (u - 0.22), -0.11, v - 0.44], 0.44, 0.22, { pitch: 0.6 });
    f.box(ink, k, -2.5, v + 0.42, 0.8, 0.6, 0.3);
  }
  f.box(P.red, 0, -1.7, 0.3, u * 2 - 0.5, 3, v * 2 - 0.2);
  f.box(P.redDeep, 0, -3.3, 0.6, u * 2 - 1.3, 0.5, v * 2 - 1.2);
}

// ---- The ring ----------------------------------------------------------------
// It stands on stolen land. He painted his own portrait on it himself.
export function portrait(f, r) {
  const [light, dark] = valley.stone;
  const flat = (c, a, y) => f.push(0, y, 0, 0, -PI / 2).paper(c, Array.from({ length: 32 }, (_, i) => [a * sin((i * PI) / 16), a * cos((i * PI) / 16)]), 0).pop();
  flat(dark, r * 0.8, 0.012);
  flat(light, r * 0.76, 0.02);
  flat(dark, r * 0.56, 0.028);
  for (const k of both) f.push(k * 2.2, 0.04, -1.4, 0, -PI / 2).paper(light, mirrored(k, [[-1.4, -0.8], [1.6, 0.9], [1.4, -0.7], [0, -1.1]]), 0).pop();
  f.push(0, 0.04, 2, 0, -PI / 2).paper(light, [[-4, 0.6], [-2.6, -0.4], [-1.2, 0.5], [0, -0.4], [1.2, 0.5], [2.6, -0.4], [4, 0.6], [3.2, -1.7], [-3.2, -1.7]], 0).pop();
}
