// The valley far below: a quilt of printed fields, a river on its way to the
// castle, hills like stacked plates and square holes where land was torn out.
// None of it is lit and none of it casts, so it stays behind the toys.
import { Color } from 'three';
import { valley } from '../../../core/valley.js';
import { bedOf, hisRoom, lieOfLand, waysOf } from './lie.js';
import { PRINT } from './print.js';
import { inkFor, lookOf } from './script.js';
import { Atlas, Sheet, blend, clip, cut, dice, disc, grown, inset, middle, moved, paint, pebble, reach, rounded, shade, sized, without } from './shape.js';

const { abs, ceil, hypot, sin, cos, floor, min, max, PI } = Math;
const REACH = 270;
const CELL = 40;
const GRID = 30;
// He looks north and down, so the floor he sees lies this far ahead of him for
// every metre he is above it.
const AHEAD = 1.95;
// How much nearer one act has to be than the next before its ink is pure.
const RUN = 130;
// So far to the side the haze has eaten every print and every rim.
const PLAIN = 165;

// Streets under a city: their slant, a block, a street, how far they run.
const TOWN = { turn: 0.3, block: 44, wide: 7, reach: 176, lamp: 0xffc65c };

// The act whose stretch of the way is nearest, so the ink changes with the land,
// and how far its neighbour's ink has run into it: 0 to 0.5.
function lookAt(course, lie) {
  const line = waysOf(course).map((p) => ({ ...p, z: p.z - (p.y - lie(p.x, p.z)) * AHEAD }));
  const looks = line.map((p) => lookOf(course, p.act));
  const names = [...new Set(looks)];
  return (x, z) => {
    const near = names.map(() => Infinity);
    line.forEach((p, i) => {
      const n = names.indexOf(looks[i]);
      near[n] = min(near[n], (p.x - x) ** 2 + (p.z - z) ** 2);
    });
    let a = 0;
    let b = -1;
    near.forEach((d, n) => {
      if (n && d < near[a]) [a, b] = [n, a];
      else if (n && (b < 0 || d < near[b])) b = n;
    });
    const d = Math.sqrt(near[a]);
    const run = b < 0 ? 0 : max(0, 0.5 - (Math.sqrt(near[b]) - d) / RUN);
    return { look: names[a], d, next: names[b], run };
  };
}

// One ink partly run into another, in steps, so there are few of them. Only
// inside a family: teal and orange make mud, so there the border just frays.
const WARM = new Set(['works', 'haul']);
function mixer(inkOf) {
  const made = new Map();
  const mixed = (a, b, k) => {
    if (typeof a === 'number') return new Color(a).lerp(new Color(b), k).getHex();
    return Array.isArray(a) ? a.map((c, i) => mixed(c, b[i], k)) : a;
  };
  return ({ look, next, run }) => {
    const step = floor(run * 8) / 8;
    if (!step || WARM.has(look) !== WARM.has(next) || inkOf(look) === inkOf(next)) return inkOf(look);
    const key = `${look} ${next} ${step}`;
    if (!made.has(key)) {
      const [a, b] = [inkOf(look), inkOf(next)];
      made.set(key, Object.fromEntries(Object.keys(a).map((n) => [n, mixed(a[n], b[n] ?? a[n], step)])));
    }
    return made.get(key);
  };
}

export function makeDrop({ course, seed = 7 }) {
  const lie = lieOfLand(course);
  const look = lookAt(course, lie);
  const inkOf = mixer(inkFor(course));
  const inkAt = (x, z) => inkOf(look(x, z));
  const roll = dice(seed);
  const books = new Atlas(300);
  const line = waysOf(course);
  const xs = line.map((p) => p.x);
  const zs = line.map((p) => p.z);
  const box = [min(...xs) - REACH, max(...xs) + REACH, min(...zs) - REACH, max(...zs) + 130];
  // Flat pieces cut corners where the floor bends, so there the layers lie
  // farther apart.
  const bed = bedOf(course);
  const bend = (x, z) => 4 * bed(x, z) * (1 - bed(x, z));
  const ground = (lift, sag = 0) => (x, z) => lie(x, z) + lift - sag * bend(x, z);
  const his = hisRoom(course);

  // ---- Holes, in the outline of what was torn out of them.
  const pits = [];
  const torn = course.solids.filter((s) => s.skin === 'lawn' && s.held !== 'root' && !s.path && reach(s.poly) > 5.2);
  torn.forEach((s, i) => {
    const size = reach(s.poly);
    const x = s.x + (i % 2 ? 1 : -1) * (size + 15);
    const z = s.z - 16;
    if (his(x, z, size * 1.35) || pits.some((p) => hypot(p.x - x, p.z - z) < 44)) return;
    pits.push({ x, z, poly: moved(sized(s.poly, 1.35), x, z), r: size * 1.35 });
  });
  const inPit = (x, z, room) => pits.some((p) => hypot(p.x - x, p.z - z) < p.r + room);
  const punch = (poly) => {
    let list = [poly];
    for (const p of pits) {
      if (!poly.some((q) => hypot(q[0] - p.x, q[1] - p.z) < p.r + CELL * 1.6)) continue;
      list = list.flatMap((q) => (clip(q, p.poly).length > 2 ? without(q, p.poly) : [q]));
    }
    return list;
  };

  // ---- The river. It swings from side to side and never loses the castle.
  const river = [];
  const z0 = max(...zs) + 120;
  const z1 = min(...zs) - 60;
  for (let i = 0; i <= 64; i++) {
    const z = z0 + (z1 - z0) * i / 64;
    let sum = 0;
    let all = 0;
    for (const p of line) {
      const w = 1 / ((p.z - z) ** 2 + 2500);
      sum += p.x * w;
      all += w;
    }
    river.push([sum / all + 46 * sin(z * 0.021 + 1.1) + 12 * sin(z * 0.047), z, 11 + 4 * sin(z * 0.013)]);
  }
  const shore = (x, z) => river.reduce((d, p) => min(d, hypot(p[0] - x, p[1] - z) - p[2]), Infinity);

  // ---- The cloth under the fields.
  for (let z = box[2]; z < box[3]; z += GRID) for (let x = box[0]; x < box[1]; x += GRID) {
    const k = paint(inkAt(x + GRID / 2, z + GRID / 2).base);
    const n = bend(x + GRID / 2, z + GRID / 2) > 0.02 ? 3 : 1;
    const s = GRID / n;
    for (let i = 0; i < n * n; i++) {
      const [u, w] = [x + (i % n) * s, z + floor(i / n) * s];
      for (const p of punch([[u, w], [u + s, w], [u + s, w + s], [u, w + s]])) books.at(x, z).flat(p, ground(0, 1.6), k);
    }
  }
  // Around it, plain cloth all the way to the horizon.
  const [bx, ex, bz, ez] = [box[0], box[1], box[2], box[3]];
  const far = 1100;
  for (const p of without([[bx - far, bz - far], [ex + far, bz - far], [ex + far, ez + far], [bx - far, ez + far]], [[bx, bz], [ex, bz], [ex, ez], [bx, ez]])) {
    books.at(1e5, 1e5).flat(p, (x, z) => lie(min(ex, max(bx, x)), min(ez, max(bz, z))) - 0.4, paint(inkAt(...middle(p)).base));
  }

  // ---- Fields: soft cells round scattered seeds, in districts.
  const seeds = [];
  const nx = ceil((ex - bx) / CELL);
  const nz = ceil((ez - bz) / CELL);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    seeds.push([bx + (i + 0.5 + (j % 2 ? 0.25 : -0.25) + (roll() - 0.5) * 0.55) * CELL, bz + (j + 0.5 + (roll() - 0.5) * 0.55) * CELL]);
  }
  const prints = [PRINT.fields, PRINT.orchard, PRINT.ponds, PRINT.scales];
  seeds.forEach((s, n) => {
    const [a, b, c, d] = [roll(), roll(), roll(), roll()];
    let p = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [s[0] + u * CELL * 1.2, s[1] + v * CELL * 1.2]);
    for (let j = max(0, n - nx * 3); j < min(seeds.length, n + nx * 3); j++) {
      const dx = seeds[j][0] - s[0];
      const dz = seeds[j][1] - s[1];
      const l = hypot(dx, dz);
      if (j === n || l > CELL * 2.6) continue;
      p = cut(p, dx / l, dz / l, (dx * (s[0] + dx / 2) + dz * (s[1] + dz / 2)) / l);
      if (p.length < 3) return;
    }
    p = inset(p, 1.4);
    if (p.length < 3) return;
    p = rounded(rounded(p));
    // A ragged border, so one act's ink runs into the next.
    const ink = inkAt(s[0] + (a - 0.5) * 50, s[1] + (b - 0.5) * 50);
    const mood = sin(s[0] * 0.0165 + seed) * cos(s[1] * 0.0135 + seed * 2) + (c - 0.5) * 0.5;
    const set = mood > 0.7 ? ink.warm : mood < -0.6 ? ink.light : ink.field;
    const k = paint(set[floor(d * set.length)]);
    const print = ink.cloud ? PRINT.fans : prints[floor(a * 97) % 4];
    const lay = { turn: ink.cloud ? 0 : b * PI, x: s[0], z: s[1] };
    const flat = look(...s).d > PLAIN && !bend(...s);
    for (const q of punch(p)) if (flat) books.at(...s).flat(q, ground(0.55, 0.8), shade(k, 0.9));
    else books.at(...s).tiled(q, ground(0.55, 0.8), k, print, ink.cloud ? 24 : 18, lay);
  });

  // ---- One confident ribbon with a dark bank and lines of current.
  const ribbon = (w0, w1, lift, pick, dash = null) => {
    const end = (j) => {
      const a = river[max(0, j - 1)];
      const b = river[min(river.length - 1, j + 1)];
      const l = hypot(b[0] - a[0], b[1] - a[1]);
      const [x, z, r] = river[j];
      return [w0, w1].map((w) => {
        const q = [x - (b[1] - a[1]) / l * w * r, z + (b[0] - a[0]) / l * w * r];
        return [q[0], lie(...q) + lift, q[1]];
      });
    };
    for (let i = 0; i < river.length - 1; i++) {
      if (dash && !dash(i)) continue;
      const [a, b] = end(i);
      const [d, c] = end(i + 1);
      books.at(river[i][0], river[i][1]).quad(b, a, d, c, paint(pick(inkAt(river[i][0], river[i][1]))));
    }
  };
  ribbon(-1.28, 1.28, 0.9, (q) => q.bank);
  ribbon(-1, 1, 1.3, (q) => q.river);
  for (const [w, o] of [[-0.7, 2], [-0.36, 5], [0.02, 1], [0.36, 7], [0.68, 4]]) {
    ribbon(w, w + 0.07, 1.6, (q) => blend(q.river, q.warm[1], 0.55), (i) => (i + o) % 8 > 2);
  }

  // ---- Square steps down into the dark.
  for (const p of pits) {
    const sheet = books.at(p.x, p.z);
    const y = lie(p.x, p.z);
    const lip = grown(p.poly, 1.5);
    const up = ([x, z]) => [x, lie(x, z) + 0.95, z];
    lip.forEach((a, i) => {
      const j = (i + 1) % lip.length;
      sheet.quad(up(a), up(lip[j]), up(p.poly[j]), up(p.poly[i]), paint(valley.pith));
    });
    let loop = p.poly;
    let top = y + 1.2;
    for (const k of [inkAt(p.x, p.z).soil, valley.fleshDeep, valley.terra, valley.core, valley.coreDeep]) {
      const low = min(top, y) - 3.2;
      loop.forEach((a, n) => {
        const b = loop[(n + 1) % loop.length];
        sheet.quad([b[0], top, b[1]], [b[0], low, b[1]], [a[0], low, a[1]], [a[0], top, a[1]], shade(k, 0.72));
      });
      sheet.flat(loop, low, paint(k));
      top = low;
      loop = inset(loop, p.r * 0.13);
      if (loop.length < 3) break;
    }
  }

  // ---- Hills: rings again, stacked. Low under the way, tall beside it, and
  // none where the biggest hill of all is asleep.
  const hills = [];
  const over = course.solids.map((s) => [s.x, s.z, reach(s.poly)]);
  const room = (x, z, r) => over.reduce((d, s) => min(d, hypot(s[0] - x, s[1] - z) - s[2] - r), Infinity);
  for (let i = 0; i < 1500 && hills.length < 66; i++) {
    const x = bx + 20 + roll() * (ex - bx - 40);
    const z = bz + 20 + roll() * (ez - bz - 60);
    const r = 15 + roll() ** 2 * 34;
    const free = room(x, z, r);
    if (free < 6 && r > 24) continue;
    if (his(x, z, r)) continue;
    if (shore(x, z) < r + 5 || inPit(x, z, r + 6)) continue;
    if (hills.some((h) => hypot(h.x - x, h.z - z) < (h.r + r) * 0.8)) continue;
    hills.push({ x, z, r, tall: free > 24 ? 10 + r * 0.62 : 7, n: 3 + floor(r / 14), seed: i, warm: roll() < 0.2, plain: look(x, z).d > PLAIN });
  }
  for (const h of hills) {
    const sheet = books.at(h.x, h.z);
    const ink = inkAt(h.x, h.z);
    const set = h.warm ? [ink.warm[0], ink.warm[0], ink.warm[1], blend(ink.warm[1], ink.edge, 0.35)] : ink.hill;
    const loopAt = (i) => moved(pebble(h.r * (1 - i / (h.n + 0.35)), h.seed, h.plain ? 11 : h.r > 30 ? 19 : 14), h.x, h.z);
    let y = lie(h.x, h.z) - 3;
    for (let i = 0; i < h.n; i++) {
      const top = y + h.tall / h.n + (i ? 0 : 3);
      const loop = loopAt(i);
      const lip = h.plain ? loop : grown(loop, -0.8);
      const next = i < h.n - 1 ? loopAt(i + 1) : null;
      const k = paint(set[floor(i * set.length / h.n)]);
      const foot = h.warm ? shade(k, 0.72) : paint(ink.side);
      const brow = blend(foot, k, 0.5);
      const put = ([x, z], up) => [x, up, z];
      loop.forEach((a, n) => {
        const m = (n + 1) % loop.length;
        const b = loop[m];
        sheet.quad(put(a, top), put(a, y), put(b, y), put(b, top), [brow, foot, foot, brow]);
        if (!h.plain) sheet.quad(put(a, top), put(b, top), put(lip[m], top), put(lip[n], top), paint(ink.edge));
        if (next) sheet.quad(put(lip[n], top), put(lip[m], top), put(next[m], top), put(next[n], top), k);
      });
      if (!next) sheet.flat(lip, top, k);
      y = top;
    }
  }

  // ---- Orchards: rows of round trees, like stitches.
  for (let i = 0, n = 0; i < 400 && n < 20; i++) {
    const x = bx + 60 + roll() * (ex - bx - 120);
    const z = bz + 60 + roll() * (ez - bz - 120);
    const a = roll() * PI;
    const ink = inkAt(x, z);
    if (ink.cloud || his(x, z, 15) || look(x, z).d > 170 || shore(x, z) < 22 || inPit(x, z, 22)) continue;
    if (hills.some((h) => hypot(h.x - x, h.z - z) < h.r + 15)) continue;
    const sheet = books.at(x, z);
    const k = ink.tree[n++ % 3 ? 0 : 1];
    for (let u = -2; u <= 2; u++) for (let w = -1; w <= 1; w++) {
      const px = x + (u * cos(a) - w * sin(a)) * 6;
      const pz = z + (w * cos(a) + u * sin(a)) * 6;
      const y = lie(px, pz);
      const [foot, belly] = [[1.3, 0.6], [2.2, 2.4]].map(([r, up]) => disc(r, 6, px, pz).map((q) => [q[0], y + up, q[1]]));
      for (let j = 0; j < 6; j++) {
        const m = (j + 1) % 6;
        sheet.quad(belly[j], foot[j], foot[m], belly[m], shade(k, 0.6));
        sheet.tri([px, y + 4.4, pz], belly[m], belly[j], [blend(k, valley.cream, 0.35), paint(k), paint(k)]);
      }
    }
  }
  // ---- Where towers stand, the fields have been built over: streets pressed
  // straight through them, lamps down the middle, low houses with somebody in.
  if (course.decor?.some((o) => o.kind === 'tower')) {
    const [mx, mz] = [(min(...xs) + max(...xs)) / 2, (min(...zs) + max(...zs)) / 2];
    const [c, s] = [cos(TOWN.turn), sin(TOWN.turn)];
    const at = (u, w) => [mx + u * c - w * s, mz + u * s + w * c];
    const { block, wide, reach: ends } = TOWN;
    const slab = (u0, u1, w0, w1, lift, k) => {
      const loop = [at(u0, w0), at(u1, w0), at(u1, w1), at(u0, w1)];
      books.at(...middle(loop)).flat(loop, ground(lift), paint(k));
    };
    for (let a = -ends; a <= ends; a += block) for (let b = -ends; b < ends; b += block) for (const across of [false, true]) {
      const lay = (from, to, half, lift, k) => (across ? slab(a - half, a + half, from, to, lift, k) : slab(from, to, a - half, a + half, lift, k));
      const [x, z] = across ? at(a, b + block / 2) : at(b + block / 2, a);
      if (inPit(x, z, block / 2)) continue;
      const ink = inkAt(x, z);
      lay(b - wide / 2, b + block + wide / 2, wide / 2, across ? 2.05 : 2.2, ink.bank);
      for (let i = 0; i < 4; i++) lay(b + (i + 0.35) * block / 4, b + (i + 0.62) * block / 4, 0.4, 2.5, ink.river);
    }
    for (let a = -ends; a < ends; a += block) for (let b = -ends; b < ends; b += block) for (const [u, w] of [[0.27, 0.3], [0.72, 0.28], [0.3, 0.73], [0.7, 0.7]]) {
      const [x, z] = at(a + u * block, b + w * block);
      const [r, tall] = [4 + roll() * 2.5, 6 + roll() * 9];
      if (roll() < 0.25 || inPit(x, z, r + 3) || shore(x, z) < r + 4 || hills.some((h) => hypot(h.x - x, h.z - z) < h.r + r)) continue;
      const ink = inkAt(x, z);
      const sheet = books.at(x, z);
      const loop = [[-r, -r], [r, -r], [r, r], [-r, r]].map(([p, q]) => [x + p * c - q * s, z + p * s + q * c]);
      const y = lie(x, z);
      const top = y + tall;
      sheet.flat(loop, top, paint(ink.hill[1 + floor(roll() * 3)]));
      loop.forEach((p, i) => {
        const q = loop[(i + 1) % 4];
        const wall = (from, to, low, high, out, k) => {
          const on = (t, h) => [p[0] + (q[0] - p[0]) * t + (q[1] - p[1]) / r * -out, h, p[1] + (q[1] - p[1]) * t + (q[0] - p[0]) / r * out];
          sheet.quad(on(from, high), on(from, low), on(to, low), on(to, high), paint(k));
        };
        wall(0, 1, y - 2, top, 0, ink.side);
        // Only the sides the camera ever sees have windows.
        if (i !== 1 && i !== 2) return;
        for (const t of [0.16, 0.58]) for (let h = 3; h < tall - 2.4; h += 4) if (roll() < 0.6) wall(t, t + 0.26, y + h, y + h + 2, -0.1, TOWN.lamp);
      });
    }
  }
  return { books, lie, look, pits, hills, river };
}

// Printed shadows: every big piece of land leaves its shape on the quilt.
export function dropShadows(course, { lie, look }) {
  const sheet = new Sheet();
  const inkOf = inkFor(course);
  for (const s of course.solids) {
    if (reach(s.poly) < 4 || s.path || s.skin === 'none') continue;
    const at = [s.x + 7, s.z - 9];
    sheet.flat(moved(sized(s.poly, 1.15), ...at), (x, z) => lie(x, z) + 1.9, paint(inkOf(look(...at).look).bank));
  }
  return sheet;
}

// Clouds are stage flats: a straight foot, a scalloped top, a ring in each lobe.
export function cutCloud(sheet, x, y, z, s, seed) {
  const roll = dice(seed);
  const pale = paint(valley.cloud);
  const deep = paint(valley.cloudDeep);
  const lobes = [];
  for (let u = -s; u < s;) {
    const r = s * (0.17 + 0.23 * roll()) * (1 - 0.45 * abs(u / s));
    lobes.push([u + r * 0.8, r]);
    u += r * 1.35;
  }
  const at = (a, b, d) => [x + a, y + b, z + d - b * 0.3];
  const half = (cx, r, d, k) => {
    for (let i = 0; i < 10; i++) {
      const [a, b] = [i, i + 1].map((n) => n * PI / 10);
      sheet.tri(at(cx, 0, d), at(cx + cos(a) * r, sin(a) * r, d), at(cx + cos(b) * r, sin(b) * r, d), k);
    }
  };
  lobes.forEach(([cx, r], i) => {
    const d = (i % 2) * s * 0.02;
    half(cx - s * 0.04, r * 1.12, d - s * 0.05, deep);
    half(cx, r, d, pale);
    half(cx, r * 0.68, d + 0.2, deep);
    half(cx, r * 0.5, d + 0.4, pale);
  });
  const pill = (a, b, top, h, d, k) => {
    const r = h / 2;
    sheet.quad(at(a, top, d), at(a, top - h, d), at(b, top - h, d), at(b, top, d), k);
    for (const [c, g] of [[a, -1], [b, 1]]) for (let i = 0; i < 6; i++) {
      const [p, q] = [i, i + 1].map((n) => (n / 6 - 0.5) * PI).map((w) => at(c + g * cos(w) * r, top - r + sin(w) * r, d));
      if (g > 0) sheet.tri(at(c, top - r, d), p, q, k);
      else sheet.tri(at(c, top - r, d), q, p, k);
    }
  };
  const a = lobes[0][0] - lobes[0][1];
  const b = lobes.at(-1)[0] + lobes.at(-1)[1];
  pill(a - s * 0.2, b + s * 0.1, 0.1, s * 0.1, 0.6, pale);
  pill(a + s * 0.1, b + s * 0.32, -s * 0.1, s * 0.08, 0.5, deep);
}
