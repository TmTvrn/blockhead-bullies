// The tub around a pool, inside and outside.
//   pool.basin = { rim: .55 }: how high the rim stands above the highest slime
import * as T from 'three';
import { clamp, hash } from './chance.js';
import { band, outline } from './outline.js';

const { PI, min, max, abs, floor, round, atan2 } = Math;
const THICK = 0.62; // the wall
const RIBS = 3.2; // metres from rib to rib

// A profile of the wall is written from the top down, seen from the slime: [metres out, metres up, how worn the edge is].
const inside = (deep) => [
  [0.02, -deep],
  [0.02, -deep * 0.5],
  [0.02, -1.2],
  [0.02, -0.3],
  [-0.02, -0.2],
];
// The head of the wall: a fat worn roll with a groove under it, inside and out.
const head = (deep) => [
  [-0.02, -0.2],
  [-0.1, -0.17, 0.3],
  [-0.13, -0.09, 1],
  [-0.1, -0.02, 1],
  [-0.03, 0.02, 0.6],
  [THICK * 0.5, 0.05],
  [THICK + 0.03, 0.02, 0.6],
  [THICK + 0.1, -0.02, 1],
  [THICK + 0.13, -0.09, 1],
  [THICK + 0.1, -0.2, 0.3],
  [THICK - 0.02, -0.26],
  [THICK - 0.06, -0.34],
  [THICK - 0.05, -0.9],
  [THICK - 0.04, -deep * 0.5],
  [THICK - 0.04, -deep + 0.9],
];
const foot = (deep) => [
  [THICK - 0.04, -deep + 0.9, 0],
  [THICK + 0.12, -deep + 0.84, 1],
  [THICK + 0.14, -deep + 0.6, 1],
  [THICK + 0.02, -deep + 0.5],
  [THICK - 0.12, -deep + 0.1],
  [THICK - 0.7, -deep - 0.45],
  [THICK - 1.6, -deep - 0.7],
];
const belt = (deep) => [
  [THICK - 0.04, -deep * 0.42],
  [THICK + 0.05, -deep * 0.42 - 0.02, 1],
  [THICK + 0.05, -deep * 0.42 - 0.2, 1],
  [THICK - 0.04, -deep * 0.42 - 0.22],
];
const LIP = [
  [0.2, 0.0],
  [0.08, 0.085],
  [-0.12, 0.07],
  [-0.215, -0.05],
  [-0.215, -0.3],
  [-0.175, -0.75],
  [-0.13, -1],
  [-0.07, -0.85],
];

// Its bottom, seen from inside when it is empty and from below.
function bottom(p, line, y, deep) {
  const flat = new T.ShapeGeometry(new T.Shape(line.map((q) => new T.Vector2(q.x - p.x, p.z - q.z))));
  flat.deleteAttribute('uv');
  const up = flat
      .clone()
      .rotateX(-PI / 2)
      .translate(p.x, y - deep + 0.02, p.z),
    down = flat.clone(),
    from = flat.attributes.position,
    { position, normal } = down.attributes,
    I = down.index.array;
  for (let i = 0; i < position.count; i++) {
    position.setXYZ(i, p.x + from.getX(i), y - deep - 0.7, p.z - from.getY(i));
    normal.setXYZ(i, 0, -1, 0);
  }
  for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]];
  return { up, down };
}

export function makeBasins(ctx, { low, wet, drips }) {
  const { L, shape: K } = ctx;

  // Under a deck the rim ducks, so that it never stands up through a floor or across a way.
  function duckAt(q, y, deep) {
    let h = 0;
    for (const s of L.solids)
      if (
        s.on !== false &&
        !s.move &&
        s.skin !== 'hidden' &&
        s.skin !== 'sponge' &&
        s.top < y + 0.02 &&
        s.top > y - deep + 1 &&
        s.probe(q.x + q.nx * 0.3, q.z + q.nz * 0.3) < 0.8
      )
        h = max(h, y - s.top + 0.2);
    return min(h, deep - 2);
  }

  // Ribs and screws outside.
  function ribs(parts, line, y, deep) {
    const b = new K.Board(),
      all = line.at(-1).s,
      n = max(4, round(all / RIBS)),
      h = deep - 1.3;
    for (let i = 0; i < n; i++) {
      const s = ((i + 0.5) / n) * all,
        k = line.findIndex((e) => e.s >= s),
        q = line[k];
      if (!q || q.duck > 0.02) continue;
      const corner = abs(line[max(0, k - 2)].nx - line[min(line.length - 1, k + 2)].nx) > 0.3;
      if (corner) continue;
      b.box(0, 0, 0, 0.34, h, 0.2, {
        bevel: 0.05,
        at: K.at(q.x + q.nx * THICK, y - 0.36 - h / 2, q.z + q.nz * THICK, 0, atan2(q.nx, q.nz), 0),
      });
      if (i % 2) continue;
      for (const e of [-0.75, -deep + 1.35])
        K.screw(
          parts,
          q.x + q.nx * (THICK + 0.1),
          y + e,
          q.z + q.nz * (THICK + 0.1),
          0.085,
          PI / 2,
          0,
          atan2(-q.nx, q.nz),
        );
    }
    if (b.pos.length) parts.push(b.take('violet', 'ribs'));
  }

  // The melted lip: it hung over the slime while it was hot. Long tongues, short ones, calm places.
  // Gives where real goo still hangs from it, here and there.
  function lip(geo, p, line, y, rim) {
    const seed = p.x * 0.7 + p.z,
      all = line.at(-1).s,
      fine = outline(p, low ? 0.34 : 0.24),
      tongue = (s) => {
        const a = K.noise(s * 0.42, seed, 0),
          c = K.noise(s * 1.25, seed, 7);
        return 0.1 + 0.55 * clamp((a - 0.42) * 2.4) * clamp((c - 0.2) * 1.6) + 0.1 * c;
      },
      hang = (q) => tongue(q.s) * min(1, rim / 0.55) * (q.duck > 0.02 ? 0.1 : 1);
    for (const q of fine) q.duck = line[clamp(floor((q.s / all) * line.length), 0, line.length - 1)].duck;
    const melt = (q, j, [a, c]) => {
      const h = hang(q);
      return [a, y - 0.01 - (q.duck > 0.02 ? q.duck : 0) + (c > -0.1 ? c : -0.1 + (c + 0.1) * h * 1.15)];
    };
    geo('lilac', band(fine, LIP, melt));
    const strands = [];
    for (let s = 1; s < all; s += 1.3 + 3.2 * hash(s + seed)) {
      const q = fine.find((e) => e.s >= s);
      if (!q || q.duck > 0.02) continue;
      strands.push([
        q.x - q.nx * 0.2,
        y - 0.02 - hang(q) * 0.7,
        q.z - q.nz * 0.2,
        0.22 + 0.5 * hash(s * 3 + seed),
        0.05 + 0.05 * hash(s * 5),
      ]);
    }
    return strands;
  }

  return function basin(p) {
    const rim = p.basin?.rim ?? 0.55,
      high = p.wave?.high ?? p.y,
      y = high + rim,
      deep = max(p.deep, 5.6) + rim + (high - (p.wave?.low ?? p.y)),
      line = outline(p, 0.45),
      parts = [],
      inner = wet(p),
      geo = (kind, g) => parts.push(K.own(kind, kind, g));
    for (const q of line) q.duck = duckAt(q, y, deep);
    const bend = (q, j, [a, b]) => [a, y + (b > -1.1 ? b - q.duck : min(b, -q.duck - 1.1))],
      plain = (q, j, [a, b]) => [a, y + b],
      wall = band(line, inside(deep).reverse(), bend),
      edge = wall.attributes.edge;
    for (let i = 0; i < edge.count; i++) edge.setX(i, 10 + line[i % line.length].s); // 10 + metres along the wall: read by FILM
    geo(inner, wall);
    geo('violet', band(line, head(deep).reverse(), bend));
    geo('floor', band(line, foot(deep).reverse(), plain));
    const { up, down } = bottom(p, line, y, deep);
    geo(inner, up);
    geo('floor', down);
    ribs(parts, line, y, deep);
    geo('steel', band(line, belt(deep).reverse(), plain));
    drips(p.partId, lip(geo, p, line, y, rim));
    ctx.still(p.partId, parts);
  };
}
