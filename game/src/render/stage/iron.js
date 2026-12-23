// The invaders' construction kit. Dark iron carries, red moves, blue thinks,
// and stripes sit only where iron touches land. Every part has one diagonal
// and is a size too big for its job.
import { accent, ink, ivory, primer as P, red } from '../../core/valley.js';
import { mid } from './forge.js';

const { sin, cos, PI, max, hypot, round, atan2 } = Math;
const CHAIN = { colB: P.iron, thick: 0.27 };

export const links = (f, A, B, s = 0.9) => f.chain(P.ironLight, A, B, s, CHAIN);

// Bites the rim. The origin is on the top edge and +z points off the land.
export function clamp(f, x, y, z, ry, s = 1, { lug = true, scar = true } = {}) {
  f.push(x, y, z, ry, 0, 0, s);
  // The scar first: grass split open, orange showing.
  if (scar) for (const [a, l] of [[-0.95, 1.5], [-0.35, 1.9], [0.3, 1.7], [0.9, 1.4]]) {
    f.tri(0xc75845, [-0.13 + sin(a) * 0.2, 0.03, -0.4], [0.13 + sin(a) * 0.2, 0.03, -0.4], [sin(a) * l, 0.03, -0.5 - cos(a) * l]);
  }
  f.hazard([-0.72, 0.12, -0.42], [0.72, 0.12, -0.42], 1, 0.24, { pitch: 0.36 });
  f.box(P.red, 0, -0.62, 0.2, 1.44, 1.72, 0.3);
  f.box(P.redDeep, 0, -1.36, 0.04, 1.1, 0.42, 0.5);
  for (const u of [-0.45, 0.45]) for (const v of [-0.15, -0.85]) f.drum(ink, u, v, 0.38, 0.13, 0.13, 0.1, 6, ink, 'z');
  if (lug) f.box(ink, 0, 0.42, -0.42, 0.5, 0.4, 0.36);
  f.pop();
}

// A square hook on a square block. The gap has to read at a hundred metres.
// With `grip` the inside is wrapped in Pip's colours: this one is for hands.
export function hook(f, x, y, z, s = 1, ry = 0, { grip = false } = {}) {
  f.push(x, y, z, ry, 0, 0, s);
  f.box(P.blue, 0, 0.75, 0, 1.5, 1, 0.8);
  f.hazard([-0.78, 0.3, 0], [0.78, 0.3, 0], 0.86, 0.26, { pitch: 0.36 });
  for (const k of [-1, 1]) {
    f.drum(ink, 0.4 * k, 0.85, 0.43, 0.3, 0.3, 0.1, 8, ink, 'z');
    f.drum(P.amber, 0.4 * k, 0.85, 0.5, 0.12, 0.12, 0.08, 6, P.amber, 'z');
  }
  f.box(ink, 0, 0.02, 0, 0.36, 0.4, 0.36);
  f.box(P.red, -0.1, -0.5, 0, 0.44, 1.1, 0.42);
  f.box(P.red, 0.98, -0.72, 0, 0.4, 0.6, 0.42);
  f.box(P.amber, 0.98, -0.34, 0, 0.44, 0.2, 0.46);
  f.box(P.red, 0.42, -1.2, 0, 1.48, 0.46, 0.42);
  if (grip) for (const [u, c, r] of [[0.04, ivory, 0.36], [0.24, accent, 0.4], [0.44, ivory, 0.4], [0.64, accent, 0.4], [0.84, ivory, 0.36]]) f.drum(c, u, -1.2, 0, r, r, 0.2, 12, c, 'x');
  f.pop();
}

// Tower, cab, counterweight and one long red diagonal. `foot` is where the
// tower stands, `drop` where its ropes go down to.
// Whatever stands lower than the land around it goes to `deep`.
export function crane(f, { base, tip, foot = -30, girth = 2.4, jib = 1.9, cab = 1, drop, eyes = true, deep = f }) {
  const [x, y, z] = base;
  const dir = atan2(tip[0] - x, tip[2] - z);
  const s = sin(dir);
  const c = cos(dir);
  // Only the part of the tower that anybody sees is lattice all round.
  const knee = max(foot, y - 17);
  deep.truss(P.iron, [x, knee, z], [x, y - 1.4, z], girth, { bar: girth * 0.14, bay: girth * 1.25, top: P.ironLight });
  if (knee > foot) deep.truss(P.ironDeep, [x, foot, z], [x, knee, z], girth * 1.3, { bar: girth * 0.16, bay: girth * 3.4, joints: false });
  f.box(ink, x, y - 1.1, z, girth * 1.5, 0.7, girth * 1.5, ink, dir);
  f.push(x, y, z, dir, 0, 0, cab);
  f.box(P.blue, 0, 0.9, -1.2, 3.4, 3.2, 4.6);
  f.box(ink, 0, 2.62, -1.2, 3.6, 0.28, 4.8);
  f.box(P.amber, 1.05, 1.15, 1.35, 1.1, 1.5, 1);
  f.box(ink, 1.05, 1.3, 1.88, 0.8, 0.8, 0.1);
  if (eyes) for (const k of [-1, 1]) f.paper(ink, [[-0.75 + k * 0.12, 1.1], [-0.75 + k * 0.72, 1.6], [-0.75 + k * 0.62, 1]], 1.11, 0.05);
  f.hazard([-1.75, -0.55, -1.2], [1.75, -0.55, -1.2], 4.7, 0.5, { pitch: 0.7 });
  for (let i = 0; i < 3; i++) f.box(i % 2 ? P.redDeep : P.red, i === 2 ? 0.25 : 0, 0.1 + i * 1.15, -4.6, 3.2, 1.05, 2, undefined, i === 2 ? 0.14 : 0);
  f.box(ink, 0, 1.2, -3.5, 1.2, 0.8, 1);
  f.pop();
  const from = [x + s * 1.1, y + 1.2, z + c * 1.1];
  f.truss(P.red, from, tip, jib, { bar: jib * 0.15, taper: 0.55, web: P.redDeep, bay: jib * 1.3 });
  f.beam(ink, mid(from, tip, 0.97), mid(from, tip, 1.02), jib * 0.9);
  f.hazard(mid(from, tip, 0.86), mid(from, tip, 0.97), jib * 0.78, jib * 0.78, { pitch: jib * 0.4 });
  const mast = [x - s * 2 * cab, y + 7 * cab, z - c * 2 * cab];
  f.beam(P.iron, [x - s * 0.4 * cab, y + 2.2 * cab, z - c * 0.4 * cab], mast, 0.6 * cab);
  f.box(P.red, ...mast, 1.1 * cab, 0.8 * cab, 1.1 * cab, undefined, dir);
  f.beam(ink, mast, mid(from, tip, 0.93), 0.13 * cab);
  f.beam(ink, mast, [x - s * 4.6 * cab, y + 2 * cab, z - c * 4.6 * cab], 0.15 * cab);
  if (drop) for (const k of [-0.22, 0.22]) f.beam(ink, [tip[0] + k, tip[1], tip[2]], [drop[0] + k, drop[1], drop[2]], 0.1);
}

// What a rotor sits on. The blades are not here, they turn (see `blades`).
// Returns where the hub is, in the frame the forge is in.
export function outrigger(f, x, y, z, ry, { s = 1, arm = 2.2 } = {}) {
  f.push(x, y, z, ry, 0, 0, s);
  f.box(P.red, 0, -0.9, 0.1, 1.3, 1.5, 0.34);
  for (const u of [-0.42, 0.42]) for (const v of [-0.5, -1.3]) f.drum(ink, u, v, 0.32, 0.13, 0.13, 0.12, 6, ink, 'z');
  f.girder(P.iron, [0, -0.7, 0.2], [0, -0.7, arm + 0.6], 0.7, 0.6, { top: P.ironLight, pace: 0.9 });
  f.beam(P.iron, [0, -1.6, 0.25], [0, -0.95, arm], 0.26);
  f.box(P.blue, 0, 0.2, arm, 1.25, 1.5, 1.25);
  f.box(ink, 0, 1.01, arm, 1.4, 0.18, 1.4);
  f.hazard([-0.68, -0.67, arm], [0.68, -0.67, arm], 1.36, 0.3, { pitch: 0.4 });
  f.drum(ink, 0, 1.5, arm, 0.16, 0.16, 1.1, 6);
  f.pop();
  return [x + sin(ry) * arm * s, y + 2.05 * s, z + cos(ry) * arm * s];
}

// Three blades, 3 m long, stripes at the tips.
export function blades(f, n = 3) {
  f.drum(P.red, 0, 0.12, 0, 0.5, 0.26, 0.5, 6);
  for (let i = 0; i < n; i++) {
    f.push(0, 0, 0, (i * 2 * PI) / n, 0, 0.16);
    f.box(P.ironLight, 0, 0, 1.2, 0.44, 0.1, 1.8);
    f.box(P.amber, 0, 0, 2.2, 0.5, 0.13, 0.34);
    f.box(ink, 0, 0, 2.5, 0.5, 0.13, 0.3);
    f.box(P.amber, 0, 0, 2.78, 0.5, 0.13, 0.3);
    f.pop();
  }
}

// Legs from the ground to the underside of something: a dense cage right under
// it, long lazy crosses the rest of the way down.
export function scaffold(f, { x, z, yaw = 0, foot, top, w, d, cols = 2, walk = true }) {
  const bay = 3.4;
  const low = max(foot, top - bay * 3);
  const n = max(1, round((top - low) / bay));
  const h = (top - low) / n;
  const X = (i) => -w / 2 + (w * i) / cols;
  f.push(x, 0, z, yaw);
  for (const v of [-d / 2, d / 2]) for (let i = 0; i <= cols; i++) {
    const post = i % cols === 0;
    f.beam(P.iron, [X(i), post ? foot : low - 0.5, v], [X(i), top, v], post ? 0.44 : 0.3, post ? 0.44 : 0.3, undefined, undefined, !post);
    f.box(ink, X(i), top + 0.1, v, 0.95, 0.3, 0.95);
    f.box(P.red, X(i), top - 0.4, v, 0.55, 0.5, 0.55);
  }
  for (let j = 0; j <= n; j++) {
    const y = low + j * h - 0.5;
    for (const v of [-d / 2, d / 2]) f.beam(j === n ? P.ironLight : P.iron, [-w / 2 - 0.4, y, v], [w / 2 + 0.4, y, v], 0.3, 0.34);
    for (const u of [-w / 2, w / 2]) f.beam(P.iron, [u, y, -d / 2 - 0.3], [u, y, d / 2 + 0.3], 0.26);
    if (j < n) for (let i = 0; i < cols; i++) {
      const k = (i + j) % 2;
      f.beam(P.ironLight, [X(i), y + (k ? 0 : h), d / 2], [X(i + 1), y + (k ? h : 0), d / 2], 0.17, 0.17, undefined, undefined, false);
      f.beam(P.iron, [X(i), y + (k ? h : 0), -d / 2], [X(i + 1), y + (k ? 0 : h), -d / 2], 0.17, 0.17, undefined, undefined, false);
    }
  }
  const m = max(1, round((low - foot) / 11));
  for (let j = 0; j < m && low > foot; j++) {
    const a = foot + ((low - foot) * j) / m;
    const b = foot + ((low - foot) * (j + 1)) / m;
    for (const v of [-d / 2, d / 2]) {
      f.beam(P.ironDeep, [-w / 2, j % 2 ? a : b, v], [w / 2, j % 2 ? b : a, v], 0.26, 0.26, undefined, undefined, false);
      f.beam(P.ironDeep, [-w / 2, b, v], [w / 2, b, v], 0.26, 0.26, undefined, undefined, false);
    }
  }
  if (walk) f.hazard([-w / 2 - 0.5, top - h - 0.2, d / 2 + 0.35], [w / 2 + 0.5, top - h - 0.2, d / 2 + 0.35], 0.9, 0.26, { pitch: 0.5 });
  f.pop();
}

export function flood(f, x, y, z, ry, h = 3, s = 1, glow = f) {
  f.push(x, y, z, ry, 0, 0, s);
  f.box(ink, 0, 0.12, 0, 0.9, 0.24, 0.9);
  f.beam(P.iron, [0, 0.2, 0], [0, h, 0], 0.22);
  f.push(0, h + 0.35, 0, 0, 0.35);
  if (glow !== f) glow.push(x, y, z, ry, 0, 0, s).push(0, h + 0.35, 0, 0, 0.35);
  f.box(P.blue, 0, 0, -0.1, 1.5, 0.9, 0.5);
  glow.box(P.bone, 0, 0, 0.17, 1.24, 0.66, 0.08);
  f.box(ink, 0, 0.5, 0.05, 1.6, 0.12, 0.8);
  if (glow !== f) glow.pop().pop();
  f.pop().pop();
}

// Signs speak in pictures: 0 fist, 1 arrow, 2 round things forbidden, 3 mind
// your head, with the dent where somebody did not.
export function sign(f, x, y, z, ry, k = 0, s = 1) {
  f.push(x, y, z, ry, 0, 0, s);
  f.beam(ink, [0, 0, 0], [0, 1.6, 0], 0.18);
  f.push(0, 2.1, 0, 0, k === 3 ? -0.22 : 0, k === 0 ? PI / 4 : 0);
  f.box(ink, 0, 0, 0, 1.5, 1.5, 0.14);
  f.box(k === 2 ? P.bone : P.amber, 0, 0, 0.05, 1.28, 1.28, 0.14);
  f.pop();
  f.push(0, 2.1, 0.14, 0, k === 3 ? -0.22 : 0);
  if (k === 0) {
    f.box(ink, 0, 0.1, 0, 0.62, 0.5, 0.06);
    for (let i = 0; i < 4; i++) f.box(P.amber, -0.24 + i * 0.16, 0.2, 0.03, 0.03, 0.26, 0.06);
    f.box(ink, 0, -0.28, 0, 0.4, 0.2, 0.06);
  } else if (k === 1) f.paper(ink, [[-0.15, -0.45], [0.15, -0.45], [0.15, 0], [0.42, 0], [0, 0.5], [-0.42, 0], [-0.15, 0]], 0, 0.03);
  else if (k === 2) {
    f.drum(0x4fb984, 0, 0, 0, 0.4, 0.4, 0.05, 12, 0x4fb984, 'z');
    f.push(0, 0, 0.04, 0, 0, PI / 4);
    f.box(P.red, 0, 0, 0, 1.4, 0.18, 0.05);
    f.box(P.red, 0, 0, 0, 0.18, 1.4, 0.05);
    f.pop();
  } else {
    f.box(ink, 0, 0.42, 0, 1.1, 0.16, 0.06);
    f.box(ink, 0, -0.16, 0, 0.42, 0.42, 0.06);
    f.paper(red, [[-0.4, 0.2], [-0.12, 0.12], [0, 0.32], [0.12, 0.12], [0.4, 0.2], [0.2, 0.02], [-0.2, 0.02]], 0.03, 0.03);
  }
  f.pop().pop();
}

// Two lattice posts, a beam with a brow and a portcullis that never closes.
export function gate(f, x, y, z, ry, { w = 6, h = 5, s = 1, open = 0.5 } = {}) {
  f.push(x, y, z, ry, 0, 0, s);
  for (const k of [-1, 1]) {
    f.truss(P.iron, [(k * w) / 2, 0, 0], [(k * w) / 2, h, 0], 1.1, { bar: 0.15, top: P.ironLight });
    f.box(ink, (k * w) / 2, 0.2, 0, 1.7, 0.5, 1.7);
  }
  f.box(P.red, 0, h + 0.5, 0, w + 2.4, 1.1, 1.6);
  f.hazard([-w / 2 - 1.25, h - 0.2, 0], [w / 2 + 1.25, h - 0.2, 0], 1.7, 0.4);
  for (let i = 0; i < 5; i++) f.box(ink, -w / 2 + 1.1 + (i * (w - 2.2)) / 4, h - 0.4 - open * 1.2, 0, 0.4, h * 0.9 - open * 2, 0.3);
  for (const k of [-1, 1]) f.paper(ink, [[k * 0.3, h + 0.2], [k * 1.7, h + 0.8], [k * 1.5, h + 0.1]], 0.82, 0.05);
  f.pop();
}

// The frame of a winch. The drum is a moving part.
export function winch(f, x, y, z, ry, s = 1) {
  f.push(x, y, z, ry, 0, 0, s);
  f.box(ink, 0, 0.15, 0, 2.6, 0.3, 1.8);
  for (const k of [-1, 1]) f.box(P.blue, k * 1.05, 0.95, 0, 0.35, 1.5, 1.3);
  f.box(P.red, 1.3, 1.9, 0, 0.3, 0.4, 0.8);
  f.pop();
}
export function winchDrum(f) {
  f.drum(P.redDeep, 0, 0, 0, 0.5, 0.5, 1.7, 8, P.redDeep, 'x');
  for (let i = 0; i < 4; i++) f.drum(i % 2 ? P.iron : P.ironLight, -0.6 + i * 0.4, 0, 0, 0.62, 0.62, 0.2, 8, P.iron, 'x');
  f.beam(P.amber, [1.35, 0, 0], [1.35, 0.7, 0.35], 0.16);
}

export function pipe(f, pts, r = 0.5, col = P.blue) {
  for (let i = 1; i < pts.length; i++) {
    f.beam(col, pts[i - 1], pts[i], r * 2);
    f.beam(ink, mid(pts[i - 1], pts[i], 0.46), mid(pts[i - 1], pts[i], 0.54), r * 2.35);
  }
  for (const p of pts) f.box(P.amber, ...p, r * 2.5, r * 2.5, r * 2.5);
}

// A birdcage by somebody who only owns a ruler. A pink ring on top says pull.
export function cage(f, x, y, z, s = 1, ry = 0) {
  f.push(x, y, z, ry, 0, 0, s);
  f.hazard([-0.75, 0.1, 0], [0.75, 0.1, 0], 1.5, 0.2, { pitch: 0.34 });
  f.box(P.red, 0, 1.62, 0, 1.6, 0.22, 1.6);
  f.drum(accent, 0, 1.86, 0, 0.3, 0.3, 0.26, 10, ivory);
  for (const [a, b] of [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [-1, 1], [-1, 0]]) f.box(ink, a * 0.68, 0.88, b * 0.68, 0.11, 1.4, 0.11);
  f.pop();
}

// A flying winch: four rotors, one block, no licence. Lifts what has nothing
// else to hang from. Returns the hubs.
export function lifter(f, x, y, z, ry, s = 1) {
  f.push(x, y, z, ry, 0, 0, s);
  f.box(P.blue, 0, 0, 0, 3, 2, 3);
  f.box(ink, 0, 1.12, 0, 3.3, 0.3, 3.3);
  f.box(P.red, 0, 1.6, 0, 1.6, 0.8, 1.6);
  f.hazard([-1.6, -1.1, 0], [1.6, -1.1, 0], 3.2, 0.5, { pitch: 0.7 });
  for (const k of [-1, 1]) f.paper(ink, [[k * 0.2, 0.2], [k * 1.2, 0.7], [k * 1.05, 0]], 1.51, 0.05);
  for (let i = 0; i < 5; i++) f.box(P.bone, -0.72 + i * 0.36, -0.5, 1.52, 0.26, i % 2 ? 0.34 : 0.5, 0.1);
  const hubs = [];
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    f.girder(P.iron, [a * 1.3, 0.5, b * 1.3], [a * 3.7, 0.9, b * 3.7], 0.5, 0.45, { caps: false, pace: 1.2 });
    f.box(P.red, a * 3.7, 1, b * 3.7, 0.9, 1, 0.9);
    f.drum(ink, a * 3.7, 1.8, b * 3.7, 0.14, 0.14, 0.7, 6);
    const c = cos(ry);
    const n = sin(ry);
    hubs.push([x + (a * 3.7 * c + b * 3.7 * n) * s, y + 2.15 * s, z + (b * 3.7 * c - a * 3.7 * n) * s]);
  }
  f.pop();
  return hubs;
}

// Rope or rod between two points, as thin as they dare.
export const rope = (f, A, B, w = 0.12) => f.beam(ink, A, B, w, w, undefined, undefined, false);
export const span = (a, b) => hypot(a[0] - b[0], a[2] - b[2]);
