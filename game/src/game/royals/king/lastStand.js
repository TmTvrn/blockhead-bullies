// Everybody grabs everybody. Pip has both fists by the knuckles and only has
// to pull until the springs have had enough.
import { startSling } from '../../hero/holds/sling.js';

const { PI } = Math;

export function lastStand(king, s) {
  const h = s.hero;
  king.go('last', 1);
  king.hp = 0;
  king.extra.fists = [true, true];
  king.extra.strain = 0;
  for (const f of king.fists) f.on = false;
  if (h.carry) h.carry = null;
  const { x, y, z } = king.home;
  Object.assign(king, { x, y, z: z - 3.4, yaw: 0 });
  Object.assign(h, { x, y, z: z + 2.6, yaw: PI, vx: 0, vy: 0, vz: 0, inv: 0, state: 'ground' });
  const post = (side) => ({ x: x + side * 1.15, y: y + 1.35, z: z + 0.4 });
  startSling(s, {
    x: h.x, y: h.y, z: h.z, dx: 0, dz: -1, posts: [post(-1), post(1)], duel: true,
    to: { x, y, z: z - 8.4 }, arc: 1.1, time: 0.5, back: 3.6,
    release: () => {
      king.finished = true;
      s.later(0.2, () => {
        s.freeze = 0.3;
        king.launchOff(s);
      });
    },
  });
  king.lady?.do(s, 'aghast');
  s.cheer('ooh', 99);
  s.emit({ type: 'tugStart', x: king.x, y: king.y + 2, z: king.z });
  s.snapCamera();
}

export const lastStandStates = {
  last(king, s, dt, h) {
    if (h.state === 'sling') king.extra.strain = h.stretch;
    king.extra.reach = 3.1 + 0.5 * king.extra.strain;
  },
};
