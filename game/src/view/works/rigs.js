// The fixed end of what Pip's hands borrow: a crane or a rail for every hook,
// and posts for the wheels of every cable. The hooks and the cables themselves
// are in props/, and ask here how high up they are fastened.
import { ink, primer as P } from '../../core/palette.js';
import { lifter } from './iron.js';

const { sin, cos, hypot, max, atan2 } = Math;
// How far under the line the middle of a wheel hangs.
const HUB = 0.9;
const LEG = { bar: 0.13, bay: 1.4, top: P.ironLight };

// Returns a map from a hook on the course to the metres of chain above it.
export function makeRigs(course, site, { stand, deep }, holds, next) {
  const rigs = new Map();
  const things = course.things || [];

  const rail = (a, b, y) => {
    next();
    const l = hypot(b.x - a.x, b.z - a.z) || 1;
    const u = [(b.x - a.x) / l, (b.z - a.z) / l];
    stand.truss(P.red, [a.x - u[0] * 4, y + 0.9, a.z - u[1] * 4], [b.x + u[0] * 4, y + 0.9, b.z + u[1] * 4], 1.7, { bay: 2.4, web: P.redDeep });
    for (const [q, k] of [[a, -2.5], [b, 2.5]]) {
      for (const h of lifter(deep, q.x + u[0] * k, y + 3.4, q.z + u[1] * k, 0.2 * k, 1.1)) holds.hubs.push({ ...h, s: 1, w: 8 });
    }
  };
  for (const row of rows(things.filter((o) => o.kind === 'hook' && !o.path))) {
    if (row.length < 2) {
      const [o] = row;
      next();
      rigs.set(o, (holds.boom(o.x, o.y, o.z) ?? o.y + 9) - o.y);
      continue;
    }
    const y = max(...row.map((o) => o.y)) + 9;
    rail(row[0], row.at(-1), y);
    for (const o of row) rigs.set(o, y - o.y);
  }

  const ending = (q, to) => {
    next();
    const yaw = atan2(to.x - q.x, to.z - q.z);
    // Where the line comes in from the south he lands right behind it.
    if (cos(yaw) > 0.3) for (let u = 0.6; u < 6; u += 0.4) {
      const x = q.x + sin(yaw) * u + cos(yaw) * 0.85;
      const z = q.z + cos(yaw) * u - sin(yaw) * 0.85;
      const foot = site.under(x, q.y, z);
      if (q.y - foot > 9) return lowPost(stand, q, [x, z], yaw, foot);
    }
    return post(stand, q, yaw, site.under(q.x, q.y, q.z));
  };
  for (const o of things) {
    if (o.kind === 'hook' && o.path) {
      const [a, b] = [o.path[0], o.path.at(-1)];
      const y = max(a.y, b.y) + 8;
      rail(a, b, y);
      rigs.set(o, y - a.y);
    } else if (o.kind === 'cable') {
      const p = o.points;
      ending(p[0], p[1]);
      ending(p.at(-1), p.at(-2));
    }
  }
  return rigs;
}

// Hooks in a row share one rail.
function rows(hooks) {
  const all = [];
  for (const o of hooks) {
    const row = all.find((r) => hypot(r.at(-1).x - o.x, r.at(-1).z - o.z) < 19 && (r.length < 2 || inLine(r[0], r.at(-1), o)));
    if (row) row.push(o);
    else all.push([o]);
  }
  return all;
}

// Is c on the straight way on from a through b?
function inLine(a, b, c) {
  const dot = (b.x - a.x) * (c.x - b.x) + (b.z - a.z) * (c.z - b.z);
  return dot > 0.97 * hypot(b.x - a.x, b.z - a.z) * hypot(c.x - b.x, c.z - b.z);
}

function post(f, { x, y, z }, yaw, foot) {
  const s = sin(yaw);
  const c = cos(yaw);
  const side = 0.85;
  const bx = x + c * side;
  const bz = z - s * side;
  const hub = y - HUB;
  f.truss(P.iron, [bx, max(foot, y - 34), bz], [bx, y + 0.6, bz], 0.8, LEG);
  f.box(P.blue, bx, hub, bz, 0.9, 1.1, 1.3, undefined, yaw);
  f.beam(ink, [bx, hub, bz], [x - c * side * 0.4, hub, z + s * side * 0.4], 0.3);
  f.box(P.red, bx, y + 0.85, bz, 1.3, 0.5, 1.3, undefined, yaw);
  if (y - foot < 14) f.hazard([bx - 0.8, foot + 0.15, bz], [bx + 0.8, foot + 0.15, bz], 1.6, 0.3, { pitch: 0.5 });
}

// The machine hangs below the edge and only a thin arm reaches over to the
// wheel.
function lowPost(f, { x, y, z }, [px, pz], yaw, foot) {
  const m = y - 5.4;
  const hub = y - HUB;
  const s = sin(yaw) * 0.4;
  const c = cos(yaw) * 0.4;
  f.truss(P.iron, [px, max(foot, y - 34), pz], [px, m, pz], 0.8, LEG);
  f.box(P.blue, px, m, pz, 0.9, 1.1, 1.3, undefined, yaw);
  f.box(P.red, px, m + 0.7, pz, 1.2, 0.4, 1.2, undefined, yaw);
  f.beam(ink, [px, m + 0.8, pz], [px, hub, pz], 0.2);
  f.beam(ink, [px, hub, pz], [x + c, hub, z - s], 0.2);
  f.beam(ink, [x + c, hub, z - s], [x - c, hub, z + s], 0.2);
}
