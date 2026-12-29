// Words for what one stands on: floors, slopes, sponges, and the slime below. See words.js.
import { disc, rect, turned } from '../../../game/src/game/course/solids.js';
import { Pool } from './slime.js';
import { makeSolid } from './solid.js';
import { Sponge } from './sponge.js';

const { hypot, atan2 } = Math;

// now: { part, ids }, the part that is being built and the number of the next piece
export function groundWords(k, now) {
  const { L } = k;
  // skin: 'deck' floor plates, 'round' round deck, 'pipe' big pipe top, 'wall', 'glass', 'cork' floats, 'roller', 'chute', 'mat', 'stone', 'hidden' = no picture made by itself
  const solid = (skin, [x, y, z], poly, depth = 1.2, more = {}) => {
    const s = makeSolid({ id: `${skin}${now.ids++}`, skin, x, z, top: y, depth, poly }, more);
    s.partId = now.part.id;
    L.solids.push(s);
    return s;
  };
  k.solid = solid;
  k.deck = (at, w, d, more = {}) =>
    solid('deck', at, turned(rect(w, d, more.cut ?? 0.5), more.yaw ?? 0), more.depth ?? 1.2, { w, d, yaw: 0, ...more });
  k.round = (at, r, more = {}) => solid('round', at, disc(r, 28), more.depth ?? 1.4, { r, ...more });
  k.wall = ([x, y, z], w, h, d, more = {}) =>
    solid('wall', [x, y + h, z], turned(rect(w, d), more.yaw ?? 0), h, { w, d, yaw: 0, slick: true, ...more });
  // A slope: from a to b (both [x, y, z], the middle of its short ends), w wide.
  k.ramp = (a, b, w, more = {}) => {
    const dx = b[0] - a[0];
    const dz = b[2] - a[2];
    const l = hypot(dx, dz);
    const yaw = atan2(dx, dz);
    const up = (b[1] - a[1]) / l;
    return solid(
      more.skin ?? 'ramp',
      [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
      turned(rect(w, l + 0.1), yaw),
      more.depth ?? 0.6,
      { gx: (up * dx) / l, gz: (up * dz) / l, w, d: l, yaw, a, b, ...more },
    );
  };
  // Call after moving a solid by hand, with where it was: whoever stands on it goes along.
  k.moved = (s, px, py, pz, dt) => {
    s.vx = (s.x - px) / dt;
    s.vy = (s.top - py) / dt;
    s.vz = (s.z - pz) / dt;
  };
  k.sponge = (at, size, o = {}) => {
    const s = new Sponge(L, at, size, { id: `sponge${now.ids++}`, partId: now.part.id, ...o });
    L.sponges.push(s);
    L.solids.push(s.solid);
    return s;
  };
  k.pool = (o) => {
    const p = new Pool({ id: `pool${now.ids++}`, partId: now.part.id, ...o });
    L.pools.push(p);
    return p;
  };
}
