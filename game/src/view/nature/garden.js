// Where things may grow and live.
import { dice } from '../../core/math.js';

const { min, max, hypot, floor, abs, atan2 } = Math;
const HARD = new Set(['stone', 'red', 'blue', 'gold']);
// What the course calls it, and what it is.
const FROM = { blossom: 'bowl', cone: 'dingle', flowers: 'gawp', bush: 'shyfan', tree: 'tree', stump: 'puff', rock: 'button' };

export const inside = (s, x, z) => {
  for (let i = 0; i < s.poly.length; i++) {
    const [ax, az] = s.poly[i];
    const [bx, bz] = s.poly[(i + 1) % s.poly.length];
    if ((x - s.x - ax) * (bz - az) - (z - s.z - az) * (bx - ax) > 0) return false;
  }
  return true;
};

// Where nothing may grow: under other ground, on the way, round anything Pip uses.
export function clearing(course) {
  const spots = [];
  const mark = (list, r) => {
    for (const o of list || []) spots.push([o.x, o.y ?? 0, o.z, r]);
  };
  for (const k of ['springs', 'bells', 'crates', 'signs', 'drawers', 'yarns', 'gates', 'walls']) mark(course[k], 1.5);
  mark(course.mallets, 4.2);
  mark(course.hums, 1.5);
  mark(course.scenes, 4.4);
  mark(course.things, 1.4);
  mark(course.decor, 1);
  mark([course.start], 2.4);
  const way = course.route || [];
  return (x, y, z, r, own) => {
    for (const [a, b, c, d] of spots) if (abs(b - y) < 4 && hypot(a - x, c - z) < d + r) return false;
    if (r > 0.45) for (let i = 1; i < way.length; i++) {
      const p = way[i - 1];
      const q = way[i];
      const dx = q.x - p.x;
      const dz = q.z - p.z;
      const u = max(0, min(1, ((x - p.x) * dx + (z - p.z) * dz) / (dx * dx + dz * dz || 1)));
      if (abs(p.y + (q.y - p.y) * u - y) < 5 && hypot(p.x + dx * u - x, p.z + dz * u - z) < 2.1 + r) return false;
    }
    return !course.solids.some((s) => s !== own && s.top > y + 0.05 && s.top - s.depth < y + 3 && hypot(s.x - x, s.z - z) < 40 && inside(s, x, z));
  };
}

// Where the ground is hard, something grows in the cracks all the same. In a
// town somebody even waters it.
function weeds(course, s, roll, free, add) {
  const { poly, top } = s;
  let next = 1 + 3 * roll();
  let pot = 3 * roll();
  for (let i = 0; i < poly.length; i++) {
    const [ax, az] = poly[i];
    const [bx, bz] = poly[(i + 1) % poly.length];
    const l = hypot(bx - ax, bz - az);
    const nx = (bz - az) / l;
    const nz = (ax - bx) / l;
    for (; next < l; next += 1.4 + 4.6 * roll()) {
      const put = (deep, room) => {
        const x = s.x + ax + (bx - ax) * next / l - nx * deep;
        const z = s.z + az + (bz - az) * next / l - nz * deep;
        return free(x, top, z, room, s) ? [x, z] : null;
      };
      const soft = roll() < 0.6;
      const spot = put(soft ? 0.32 : 0.4, 0.1);
      if (spot) add(soft ? 'moss' : 'tuft', spot[0], top, spot[1], 0.9 + 0.6 * roll(), soft ? atan2(nx, nz) : roll() * 6.3, floor(roll() * 9));
      pot -= 1;
      if (!course.dawn || pot > 0 || nz > 0.4) continue;
      const home = put(1.15, 0.7);
      if (!home || !inside(s, ...home)) continue;
      add('tyre', home[0], top, home[1], 1, roll() * 6, 0);
      add(['gawp', 'shyfan', 'gawp', 'puff'][floor(roll() * 4)], home[0], top + 0.22, home[1], 0.85 + 0.2 * roll(), roll() * 6, floor(roll() * 9));
      pot = 4 + 5 * roll();
    }
    next -= l;
  }
}

// Low things all along the lip, tall ones only at the back and the sides, so
// that nothing ever stands between Pip and the camera.
function lawn(s, roll, free, add) {
  const { poly, top } = s;
  let left = 0.4 + roll();
  let tall = 1.6;
  for (let i = 0; i < poly.length; i++) {
    const [ax, az] = poly[i];
    const [bx, bz] = poly[(i + 1) % poly.length];
    const l = hypot(bx - ax, bz - az);
    const nx = (bz - az) / l;
    const nz = (ax - bx) / l;
    let at = left;
    for (; at < l; at += 0.55 + 1.5 * roll() ** 2) {
      const deep = 0.3 + 0.35 * roll();
      const x = s.x + ax + (bx - ax) * at / l - nx * deep;
      const z = s.z + az + (bz - az) * at / l - nz * deep;
      if (free(x, top, z, 0.1, s)) add(roll() < 0.76 ? 'tuft' : 'button', x, top, z, 0.8 + 0.5 * roll(), roll() * 6.3, floor(roll() * 9));
      tall -= 1;
      // South is where the camera is.
      if (tall > 0 || nz > 0.55 || s.reach === 0) continue;
      const kinds = nz < -0.4 ? ['bowl', 'gawp', 'dingle', 'shyfan', 'puff', 'gawp'] : ['shyfan', 'bowl', 'puff', 'gawp', 'shyfan'];
      const kind = kinds[floor(roll() * kinds.length)];
      const room = kind === 'bowl' ? 0.95 : 0.5;
      const X = x - nx * room;
      const Z = z - nz * room;
      if (!inside(s, X, Z) || !free(X, top, Z, room, s)) continue;
      add(kind, X, top, Z, 0.8 + 0.35 * roll(), roll() * 6.3, floor(roll() * 9));
      // Never one alone.
      const mate = kind === 'shyfan' || kind === 'puff' ? kind : 'shyfan';
      const mx = X + (bx - ax) / l * 1.1;
      const mz = Z + (bz - az) / l * 1.1;
      if (inside(s, mx, mz) && free(mx, top, mz, 0.4, s)) add(mate, mx, top, mz, 0.6 + 0.2 * roll(), roll() * 6.3, floor(roll() * 9));
      tall = 4 + 4 * roll();
    }
    left = at - l;
  }
}

export function sow(course) {
  const list = [];
  const free = clearing(course);
  const add = (kind, x, y, z, s, yaw, k) => list.push({ kind, x, y, z, s, yaw, k });
  for (const d of course.decor || []) if (FROM[d.kind]) add(FROM[d.kind], d.x, d.y, d.z, d.s || 1, d.yaw || 0, list.length);
  course.solids.forEach((s, n) => {
    if (s.path || s.swap !== undefined || s.gx || s.gz || s.role === 'cave') return;
    const roll = dice(((s.seed || 0) * 31 + n) * 7919 + 13);
    if (HARD.has(s.skin)) weeds(course, s, roll, free, add);
    if (s.skin === 'lawn') lawn(s, roll, free, add);
  });
  return list;
}
