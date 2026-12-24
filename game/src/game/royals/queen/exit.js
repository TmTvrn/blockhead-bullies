// Nose up. None of this happened. She leaves by fan, and one shoe short.
import { farewell } from '../../camera/royalShots.js';

const { sin, cos, max } = Math;
// Ho, ho, eep.
const HUFF = [0.2, 0.36, 0.56];

export const exitStates = {
  huff(duel, s) {
    const { q } = duel;
    while (duel.beat < 3 && q.p >= HUFF[duel.beat]) {
      const last = duel.beat++ === 2;
      q.say(s, last ? 'squeak' : 'ho', { power: last ? 1 : 2 });
    }
    if (q.p < 1) return;
    duel.from = { x: q.x, y: q.y, z: q.z, size: q.scale };
    s.kos++;
    s.hero.inv = 4;
    q.go('leave', 3);
    s.emit({ type: 'bossKO', kind: 'queen', x: q.x, y: q.y + 2, z: q.z, yaw: q.yaw, power: 2, groundY: q.y, moment: farewell(q) });
    s.emit({ type: 'blastOff', who: 'queen', kind: 'queen', x: q.x, y: q.y, z: q.z, power: 1 });
    duel.litter.dismiss(s);
  },
  leave(duel, s) {
    const { q, from, mid } = duel;
    const u = q.p;
    const v = u * u;
    q.x = from.x - 16 * v;
    q.y = from.y + 3 * u + 30 * v;
    q.z = from.z - 28 * v;
    q.scale = from.size * (1 - 0.86 * v);
    if (!duel.shoe && u > 0.3) {
      duel.shoe = { x: q.x, y: q.y, z: q.z, at: q.age };
      s.emit({ type: 'shoeOff', kind: 'queen', who: 'queen', x: q.x, y: q.y, z: q.z, groundY: from.y });
    }
    if (duel.shoe) q.extra.shoe = falling(duel);
    if (u < 1) return;
    s.emit({ type: 'twinkle', who: 'queen', x: q.x, y: q.y, z: q.z, power: 2, groundY: from.y });
    s.emit({ type: 'queenDown', kind: 'queen', x: mid.x, y: from.y, z: mid.z });
    s.pay({ x: mid.x, y: from.y + 1, z: mid.z, ticket: q.ticket }, q.pay);
    if (s.boss === q) s.boss = null;
    q.dead = true;
  },
};

// The shoe stays with the ground, so in her eyes it is the shoe that leaves:
// where it is from her middle, and how much bigger than she is by now.
function falling({ q, shoe, floor }) {
  const t = q.age - shoe.at;
  const x = shoe.x - q.x;
  const z = shoe.z - q.z;
  return [
    (x * cos(q.yaw) - z * sin(q.yaw)) / q.scale + 0.28,
    (max(floor + 0.2, shoe.y - 6 * t * t) - q.y) / q.scale,
    (x * sin(q.yaw) + z * cos(q.yaw)) / q.scale + 0.72,
    1 / q.scale,
  ];
}
