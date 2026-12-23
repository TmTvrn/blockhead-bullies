// Holes in the quilt, in the outline of what was torn out of them, with square
// steps down into the dark.
import { valley } from '../../../core/palette.js';
import { clip, grown, inset, moved, paint, reach, shade, sized, without } from '../shape.js';

const { hypot, min } = Math;
// No piece of cloth reaches farther than this from any of its corners.
const WIDE = 64;

export function digPits(course, his) {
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
  // What is left of a piece of cloth.
  const punch = (poly) => {
    let list = [poly];
    for (const p of pits) {
      if (!poly.some((q) => hypot(q[0] - p.x, q[1] - p.z) < p.r + WIDE)) continue;
      list = list.flatMap((q) => (clip(q, p.poly).length > 2 ? without(q, p.poly) : [q]));
    }
    return list;
  };
  return { pits, inPit, punch };
}

export function cutSteps({ pits, books, lie, inkAt }) {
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
}
