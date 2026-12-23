// A building site is never tidy, and nobody here reads the signs they put up.
// Small things on the far rim of the land: warnings, floodlights, a winch, and
// one big clock that has been stuck at lunch since the first day.
import { ink, primer as P, valley } from '../../core/palette.js';
import { flood, sign, winch } from './iron.js';

const { sin, cos, hypot, max, PI } = Math;
const FAR_RIM = [2.75, -2.75, 2.35, -2.35, 3.1];

// The hands are a fork and a knife. They have pointed at twelve ever since.
export function lunchClock(f, x, y, z, ry) {
  f.push(x, y, z, ry);
  f.box(ink, 0, 0.2, 0, 2.2, 0.4, 1.6);
  f.truss(P.iron, [0, 0.3, 0], [0, 1.6, 0], 1, { bay: 1.1, top: P.ironLight });
  f.push(0, 2.8, 0.1, 0, -0.1, -0.06, 0.82);
  f.box(P.red, 0, 0, 0, 3.5, 3.5, 0.8);
  f.box(ink, 0, 0, 0.36, 3, 3, 0.2);
  f.box(P.bone, 0, 0, 0.42, 2.7, 2.7, 0.2);
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6;
    const s = i % 3 ? 0.14 : 0.28;
    f.box(ink, 1.12 * sin(a), 1.12 * cos(a), 0.54, s, s, 0.06);
  }
  f.push(-0.17, 0, 0.56, 0, 0, 0.07);
  f.box(P.ironLight, 0, 0.3, 0, 0.12, 0.8, 0.05);
  f.box(P.ironLight, 0, 0.66, 0, 0.42, 0.1, 0.05);
  for (const k of [-1, 0, 1]) f.box(P.ironLight, k * 0.16, 0.84, 0, 0.09, 0.34, 0.05);
  f.pop();
  f.push(0.17, 0, 0.6, 0, 0, -0.05);
  f.box(P.blue, 0, 0.16, 0, 0.16, 0.5, 0.05);
  f.paper(P.ironLight, [[-0.08, 0.4], [0.12, 0.4], [0.14, 0.9], [-0.08, 1.06]], 0, 0.04);
  f.pop();
  f.box(ink, 0, 0, 0.6, 0.3, 0.3, 0.14);
  f.pop();
  // Somebody took it at its word.
  f.box(P.red, 1.9, 0.35, 0.5, 1, 0.6, 0.6, undefined, 0.3);
  f.box(P.amber, 1.9, 0.7, 0.5, 0.3, 0.14, 0.14, undefined, 0.3);
  f.push(3, 0, 0.7, -0.4);
  for (const [i, c] of [valley.apricot, valley.lime, P.red, valley.apricot].entries()) f.box(c, 0, 0.1 + i * 0.13, 0, 0.8 - (i % 3 ? 0 : 0.06), 0.12, 0.6);
  f.pop().pop();
}

// Returns the drums of the winches, for whoever turns them.
export function furnish(site, course, bin, glow) {
  const drums = [];
  let n = 0;
  let clock = false;
  for (const s of course.solids) {
    const act = course.acts[s.act];
    if (!act || s.path || s.swap !== undefined || s.part || s.soft || s.skin === 'none') continue;
    if (max(...s.poly.map((p) => hypot(...p))) < 6 || !(act.works > 0.25)) continue;
    const [q] = site.rim(s, FAR_RIM, { room: 2.1, up: 6 });
    if (!q) continue;
    const x = q.x - sin(q.ry) * 1.3;
    const z = q.z - cos(q.ry) * 1.3;
    if (site.under(x, q.y + 1, z) < q.y - 0.1) continue;
    const f = bin(x, z);
    // They all look back at whoever is coming.
    const ry = site.lens(x, q.y, z) * 0.6;
    if (!clock && act.works >= 0.9) {
      lunchClock(f, x, q.y, z, ry);
      clock = true;
    } else if (n % 3 === 0) flood(f, x, q.y, z, ry + (n % 2 ? 0.5 : -0.5), 3.6, 1.25, glow);
    else if (n % 3 === 1) sign(f, x, q.y, z, ry, (n >> 1) % 4, 1.15);
    else {
      winch(f, x, q.y, z, ry, 0.9);
      drums.push({ x, y: q.y + 0.95 * 0.9, z, ry, s: 0.9 });
    }
    n++;
  }
  return drums;
}
