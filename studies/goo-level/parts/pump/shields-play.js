// Four shields on posts that a fist turns, and three locks: his spray has to be led into them.
import { ROOM } from './places.js';

const { min, max, PI } = Math;
const Y = ROOM.y;

export function setShields(k) {
  const { L } = k;
  return [
    [98, -147, 2],
    [92, -147, 1],
    [92, -141, 0],
    [86, -141, 1],
  ].map(([x, z, a], i) => {
    const o = { i, x, z, a, y: Y, spun: 0, turn: (a * PI) / 4, wob: 0, last: -9 };
    k.solid('hidden', [x, Y + 1.7, z], k.disc(0.34, 10), 1.7, { slick: true });
    k.thing({
      view: 'shield',
      at: o,
      shield: o,
      range: 45,
      target: k.target({
        x,
        y: Y,
        z,
        r: 0.75,
        h: 1.9,
        kind: 'shield',
        hit() {
          if (L.time - o.last < 0.12) return 'hit';
          o.last = L.time;
          o.a = (o.a + 1) % 4;
          o.spun = 1;
          o.wob = 1;
          L.emit('turn', { x, y: Y + 1, z, shield: o, by: 'pip' });
        },
      }),
      tick(_, dt) {
        let d = (o.a * PI) / 4 - o.turn;
        d -= PI * Math.round(d / PI);
        o.turn += d * min(1, dt * 16);
        o.wob = max(0, o.wob - dt * 2);
      },
    });
    return o;
  });
}

// One turn (right shield), two turns (left one), three turns on two shields: checked with a search over all 256 positions. The middle shield stands askew: one
// turn and lane 92 comes straight back at him, but somebody has to make that turn.
export function lockSpots() {
  return [
    { x: 104.7, z: -147, yaw: -PI / 2 },
    { x: 104.7, z: -141, yaw: -PI / 2 },
    { x: 92, z: -155.1, yaw: 0 },
  ].map((l, i) => ({ ...l, i, y: Y + 1.05, open: false, done: false, heat: 0, knock: 0 }));
}

export function setLocks(k, locks, boss) {
  for (const l of locks)
    k.thing({
      view: 'lock',
      at: l,
      lock: l,
      boss,
      range: 45,
      tick(_, dt) {
        l.knock = max(0, l.knock - dt * 2);
        l.heat = max(0, l.heat - dt * 0.6);
      },
    });
}
