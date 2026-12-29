// Squeezer's spray: where it will go (chevrons that run along the floor), and the stuff itself with drops at every bend.
import * as T from 'three';
import { TAU, many, pose } from '../../view/shapes/rooms.js';
import { ROOM } from './places.js';

const { PI, sin, cos, hypot, atan2 } = Math;
const Y = ROOM.y;
// How high it flies, how many chevrons and knots there are, metres from one chevron to the next.
const HIGH = Y + 1.15;
const ARROWS = 90;
const KNOTS = 40;
const STEP = 0.95;
const lip = new T.Vector3();

export const spray = (ctx, t) => {
  const f = t.boss;
  const R = f.extra.ray;
  const K = ctx.shape;
  const id = t.partId;
  const y = Y;
  const b = new K.Board();
  b.plate(
    [
      [-0.42, -0.2],
      [0, 0.12],
      [0.42, -0.2],
      [0.42, 0.02],
      [0, 0.36],
      [-0.42, 0.02],
    ],
    0,
    0.03,
    { bevel: 0.008, at: K.at(0, 0, 0, PI / 2, 0, 0) },
  );
  const arrows = many(ctx, id, [b.take('lamp')], ARROWS);
  const tube = many(
    ctx,
    id,
    [
      K.skin(
        'slime',
        'jet',
        (u, v) => {
          const a = u * TAU;
          const r = 0.3 + 0.05 * sin(v * TAU * 3) + 0.03 * sin(a * 3 + v * 20);
          return [sin(a) * r, cos(a) * r, v];
        },
        20,
        24,
        true,
      ),
    ],
    10,
  );
  const knot = many(ctx, id, [{ kind: 'slime', geometry: new T.SphereGeometry(0.42, 18, 12) }], KNOTS);
  const light = ctx.light(id, '#c8ff3a', 0, [f.x, y + 1.5, f.z + 4], 12);
  return {
    tick(_, time) {
      const { aim, beam, way = 0 } = f.extra;
      light.power = beam * 60;
      light.at.set(f.x, y + 1.5, f.z + 4);
      arrows.show(way > 0.02 && beam < 0.05 ? showWay(arrows, R, aim, way, time) : 0);
      const isOut = beam > 0.02;
      tube.show(isOut ? showJet(tube, R, beam, time, ctx.crew?.bodyFor?.(f)) : 0);
      knot.show(isOut ? showDrops(knot, R, beam, time) : 0);
    },
  };
};

// The way is always there, small and calm, as soon as he is awake. When he takes aim it fills up from his mouth on, big and quick.
function showWay(arrows, R, aim, way, time) {
  const isAiming = aim > 0.01;
  const reach = aim * 60;
  const run = isAiming ? time * 5 : time * 1.2;
  const big = 1.25 * (0.8 + 0.2 * sin(time * 20));
  let n = 0;
  let far = 0;
  for (let i = 0; i < R.n - 1 && n < ARROWS; i++) {
    const a = R.p[i];
    const { dx, dz, l, yaw } = leg(R, i);
    for (let d = (((run - far) % STEP) + STEP) % STEP; d < l && n < ARROWS; d += STEP) {
      const size = isAiming && far + d < reach ? big : 0.62 * way;
      arrows.put(n++, pose(a.x + (dx * d) / l, Y + 0.03, a.z + (dz * d) / l, 0, yaw, 0, size));
    }
    far += l;
  }
  return n;
}

// The stuff itself. Its first stretch starts at his lips, wherever they are.
function showJet(tube, R, beam, time, me) {
  let n = 0;
  for (let i = 0; i < R.n - 1; i++) {
    const a = R.p[i];
    const c = R.p[i + 1];
    const { l, yaw } = leg(R, i);
    if (l < 0.05) continue;
    const w = beam * (0.95 + 0.12 * sin(time * 50 + i));
    if (i || !me?.bubble) {
      tube.put(n++, pose(a.x, HIGH, a.z, 0, yaw, time * 7, w, w, l));
      continue;
    }
    me.bubble.getWorldPosition(lip);
    const x = c.x - lip.x;
    const y = HIGH - lip.y;
    const z = c.z - lip.z;
    tube.put(n++, pose(lip.x, lip.y, lip.z, atan2(-y, z), atan2(x, hypot(y, z)), 0, w, w, hypot(x, y, z)));
  }
  return n;
}

// A thick knot at every bend, and drops that fly off it.
function showDrops(knot, R, beam, time) {
  let n = 0;
  for (let i = 0; i < R.n - 1; i++) {
    const c = R.p[i + 1];
    if (leg(R, i).l < 0.05) continue;
    knot.put(n++, pose(c.x, HIGH, c.z, time * 5, i, 0, beam * (0.9 + 0.25 * sin(time * 37 + i * 2))));
    const isLast = i === R.n - 2;
    if (!isLast && i === 0) continue;
    const q = isLast ? c : R.p[i];
    for (let j = 0; j < 9 && n < KNOTS; j++) {
      const u = (time * 2.6 + (j + i) * 1.618) % 1;
      const a = j * 2 * 1.618 * 5.1;
      const y = HIGH + u * (1.8 - (j % 3) * 0.5) - 3.2 * u * u;
      knot.put(n++, pose(q.x + sin(a) * u * 1.5, y, q.z + cos(a) * u * 1.5, 0, 0, 0, 0.34 * (1 - u) * beam));
    }
  }
  return n;
}

// From one bend of the ray to the next.
function leg(R, i) {
  const a = R.p[i];
  const c = R.p[i + 1];
  const dx = c.x - a.x;
  const dz = c.z - a.z;
  return { dx, dz, l: hypot(dx, dz), yaw: atan2(dx, dz) };
}
