// A piece of the valley you can stand on. The top is printed cloth with a pale
// hem and a row of stitches. Below it the land is cut open like a fruit.
import { valley } from '../../../core/valley.js';
import { PRINT, TRIM, onTrim } from './print.js';
import { blend, grown, inset, moved, paint, shade, sides, sized, turns } from './shape.js';

const { max, min, round } = Math;
const SHARP = 0.6;
const LIP = 0.32;
const HEM = 1.02;
const v = valley;

const SKINS = {
  lawn: { top: v.lawn, lip: v.lawnLip, print: PRINT.petals, size: 4.4, short: v.lawnLip, long: v.hem, stitch: true },
  stone: { top: v.stone, lip: v.stoneLip, print: PRINT.fans, size: 4.4, short: v.stoneLip, long: v.terra },
  clay: { top: v.path, lip: v.stoneLip, print: PRINT.fans, size: 4.4, short: v.stoneLip, long: v.fleshDeep },
};

// Walks round an outline side by side. `u` counts `step` metres along it and
// starts afresh at every real corner, so a pattern is never folded in half.
function* round_(poly, step) {
  const n = poly.length;
  const bend = turns(poly);
  const len = sides(poly);
  const first = max(0, bend.findIndex((a) => a > SHARP));
  for (let k = 0; k < n;) {
    const run = [];
    let total = 0;
    do {
      const i = (first + k) % n;
      run.push([i, total]);
      total += len[i][3];
      k++;
    } while (k < n && bend[(first + k) % n] <= SHARP);
    const per = max(1, round(total / step)) / total;
    for (const [i, s] of run) yield { i, j: (i + 1) % n, u0: s * per, u1: (s + len[i][3]) * per, n: len[i], per, square: [bend[i] > SHARP, bend[(i + 1) % n] > SHARP] };
  }
}

// Which way a wall faces at each end of a side. Round land shades smoothly.
function facing(poly) {
  const n = sides(poly);
  const bend = turns(poly);
  const at = (i, k) => {
    if (bend[i] > SHARP) return [n[k][0], 0, n[k][1]];
    const p = n[(i + n.length - 1) % n.length];
    const x = p[0] + n[i][0];
    const z = p[1] + n[i][1];
    const l = Math.hypot(x, z) || 1;
    return [x / l, 0, z / l];
  };
  return poly.map((_, i) => [at(i, i), at((i + 1) % n.length, i)]);
}

// `solid` is a course solid. `foot` is how far down its column has to reach,
// if it stands on one. Returns how low the piece hangs.
export function cutChunk(sheet, solid, foot = null) {
  const { x, z, gx = 0, gz = 0, top } = solid;
  const skin = SKINS[solid.skin] || SKINS.lawn;
  const poly = moved(solid.poly, x, z);
  const h = (px, pz) => top + gx * (px - x) + gz * (pz - z);
  const at = (p, down) => [p[0], h(p[0], p[1]) - down, p[1]];

  // ---- The top, all of it exactly as high as Pip's boots.
  const band = (a, b, colour, trim) => {
    for (const s of round_(a, trim ? 0.86 : 1)) {
      const { i, j } = s;
      const lean = (p, q, near) => (near ? s.per * ((p[0] - q[0]) * -s.n[1] + (p[1] - q[1]) * s.n[0]) : 0);
      const uv = trim && [
        onTrim(trim, s.u0, 0), onTrim(trim, s.u1, 0),
        onTrim(trim, s.u1 + lean(b[j], a[j], s.square[1]), 1), onTrim(trim, s.u0 + lean(b[i], a[i], s.square[0]), 1),
      ];
      sheet.quad(at(a[i], 0), at(a[j], 0), at(b[j], 0), at(b[i], 0), colour, uv || undefined);
    }
  };
  const [ground, second] = skin.top.map(paint);
  const wide = max(...sides(solid.poly).map((s) => s[2]));
  const thin = min(...sides(solid.poly).map((s) => s[2]));
  const edge = min(LIP, thin * 0.2);
  let inner = grown(poly, -edge);
  band(poly, inner, paint(skin.lip));
  if (skin.stitch && thin > 1.7) {
    const next = grown(poly, -edge - 0.62);
    band(inner, next, ground.map((c, i) => c / TRIM.stitch.tint[i]), TRIM.stitch);
    inner = next;
  }
  if (solid.round && thin > 2.6) {
    // Rings that follow the outline, like a tree's.
    let d = thin - edge - 0.62;
    for (let i = 0; d > 1.7; i++, d -= 1.35) {
      const next = grown(inner, -1.35);
      band(inner, next, i % 2 ? second : ground);
      inner = next;
    }
    sheet.flat(inner, h, second);
  } else if (thin > 1) sheet.tiled(inner, h, ground, skin.print, skin.size);
  else sheet.flat(inner, h, ground);

  // ---- The cloth over the edge.
  const wall = (a, ya, b, yb, ka, kb = ka, trim = null, step = 1) => {
    const face = facing(a);
    for (const s of round_(a, step)) {
      const { i, j } = s;
      const uv = trim ? [onTrim(trim, s.u0, 0), onTrim(trim, s.u0, 1), onTrim(trim, s.u1, 1), onTrim(trim, s.u1, 0)] : undefined;
      const [p, q] = face[i];
      sheet.quad(at(a[i], ya), at(b[i], yb), at(b[j], yb), at(a[j], ya), ka === kb ? ka : [ka, kb, kb, ka], uv, [p, p, q, q]);
    }
  };
  const lace = (loop, y, tall, colour, step = HEM, flare = 0.03) => wall(loop, y, grown(loop, flare), y + tall, paint(colour), paint(colour), TRIM.scallop, step);
  const deep = solid.depth;
  const small = min(1, deep / 1.6);
  wall(poly, 0, poly, 0.13 * small, paint(skin.lip));
  lace(grown(poly, 0.07), 0.06 * small, 0.52 * small, skin.short, HEM, 0.03);
  lace(grown(poly, 0.035), 0.1 * small, 0.98 * small, skin.long, HEM, 0.025);

  // ---- The fruit.
  const tail = foot === null ? min(4.4, 1.2 + wide * 0.24) : 0;
  const total = deep + tail;
  const layers = [
    { k: v.pith, h: 0.26, w: 1 },
    { k: v.flesh, h: 0.3, w: 0.985, seeds: true },
    { k: v.fleshDeep, h: 0.16, w: 0.93 },
    { k: v.terra, h: 0.16, w: 0.84 },
    { k: v.core, h: 0.12, w: 0.7 },
  ];
  let y = 0;
  layers.forEach((l, i) => {
    const loop = moved(sized(solid.poly, foot === null ? l.w : 1 - (1 - l.w) * 0.5), x, z);
    const next = layers[i + 1];
    const tall = total * l.h;
    const k = paint(l.k);
    // A dark breath under the layer above: paper laid over paper.
    const breath = min(0.55, tall * 0.4);
    wall(loop, y, loop, y + breath, shade(k, i ? 0.62 : 0.5), k);
    wall(loop, y + breath, loop, y + tall, k, k, l.seeds && tall > 0.7 ? TRIM.seeds : null, 1.15);
    if (next || foot === null) lace(grown(loop, 0.03), y + tall - 0.12, min(0.8, tall * 0.7), k, 1.02 + i * 0.16, -0.02);
    y += tall;
    const floor = moved(sized(solid.poly, l.w), x, z).reverse();
    sheet.flat(floor.map((p) => p), (px, pz) => h(px, pz) - y, shade(l.k, 0.55));
  });
  if (foot === null) return top - y - 0.8;

  // ---- The column it still stands on, wrapped in the same cloth.
  const bands = [v.core, v.terra, v.core, v.coreDeep];
  const low = top - y;
  const waist = 0.72;
  bands.forEach((k, i) => {
    const a = low - (low - foot) * i / bands.length;
    const b = low - (low - foot) * (i + 1) / bands.length;
    const w = waist + 0.06 * i;
    const loop = moved(sized(solid.poly, w), x, z);
    wall(loop, top - a, loop, top - b, paint(k), blend(k, v.floor, 0.35));
    if (i < bands.length - 1) lace(grown(loop, 0.05), top - b - 0.4, 1.5, k, 2, 0);
  });
  return foot;
}

// Boards on two beams.
export function cutPlank(sheet, solid) {
  const { x, z, top, gx = 0, gz = 0 } = solid;
  const poly = moved(solid.poly, x, z);
  const h = (px, pz) => top + gx * (px - x) + gz * (pz - z);
  const [xs, zs] = [0, 1].map((i) => poly.map((p) => p[i]));
  const w = max(...xs) - min(...xs);
  const d = max(...zs) - min(...zs);
  const n = max(1, round(max(w, d) / 0.8));
  const long = w > d;
  for (let i = 0; i < n; i++) {
    const a = (long ? min(...xs) : min(...zs)) + (long ? w : d) * i / n + 0.03;
    const b = a + (long ? w : d) / n - 0.06;
    const board = inset(poly.map((p) => p), 0).filter(Boolean);
    const strip = long
      ? board.map((p) => [min(b, max(a, p[0])), p[1]])
      : board.map((p) => [p[0], min(b, max(a, p[1]))]);
    const k = paint(v.plank[i % 2]);
    sheet.flat(strip, h, k);
    strip.forEach((p, j) => {
      const q = strip[(j + 1) % strip.length];
      const y = (c, down) => [c[0], h(c[0], c[1]) - down, c[1]];
      sheet.quad(y(p, 0), y(p, 0.2), y(q, 0.2), y(q, 0), shade(k, 0.7));
    });
  }
  for (const side of [-0.32, 0.32]) {
    const u = long ? w * 0.48 : 0.16;
    const t = long ? 0.16 : d * 0.48;
    const cx = x + (long ? 0 : w * side);
    const cz = z + (long ? d * side : 0);
    const beam = [[cx - u, cz - t], [cx + u, cz - t], [cx + u, cz + t], [cx - u, cz + t]];
    beam.forEach((p, j) => {
      const q = beam[(j + 1) % 4];
      const y = (c, down) => [c[0], h(c[0], c[1]) - down, c[1]];
      sheet.quad(y(p, 0.2), y(p, 0.55), y(q, 0.55), y(q, 0.2), paint(v.core));
    });
  }
}
