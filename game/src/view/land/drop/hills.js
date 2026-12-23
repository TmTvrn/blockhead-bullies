// Hills are rings again, stacked. Low under the way, tall beside it, and none
// where the biggest hill of all is asleep.
import { blend, grown, moved, paint, pebble, reach, shade } from '../shape.js';
import { PLAIN } from './fields.js';

const { hypot, floor, min } = Math;

export function findHills({ course, box: [bx, ex, bz, ez], look, his, shore, inPit, roll }) {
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
  return hills;
}

export function stackHills({ hills, books, lie, inkAt }) {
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
}
