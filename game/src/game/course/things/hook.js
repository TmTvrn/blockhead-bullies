// A hook on a chain. With a `path` it rides a trolley back and forth. (The
// swinging is in hero/holds.)
import { ease, mix } from '../../../core/math.js';

const { min, floor } = Math;

export function hook(stage, data) {
  const { x, y, z, path, period = 3, offset = 0, after } = data;
  const hold = { kind: 'hook', range: 12, held: false, off: !!after, x, y, z, vx: 0, vz: 0 };
  const thing = { x, y, z, hold, age: 9, reach: 24 };
  if (path) Object.assign(thing, { always: true, hum: 'winch' });
  const roll = (time, dt) => {
    const n = path.length - 1;
    const k = ((time + offset) / period) % (2 * n);
    const t = k < n ? k : 2 * n - k;
    const i = min(n - 1, floor(t));
    const u = ease(t - i);
    const a = path[i];
    const b = path[i + 1];
    const wasX = hold.x;
    const wasZ = hold.z;
    thing.x = hold.x = mix(a.x, b.x, u);
    thing.y = hold.y = mix(a.y, b.y, u);
    thing.z = hold.z = mix(a.z, b.z, u);
    hold.vx = (hold.x - wasX) / dt;
    hold.vz = (hold.z - wasZ) / dt;
  };
  thing.tick = (s, dt) => {
    // Out of reach until somebody has been beaten for it.
    if (after) hold.off = !s.won?.[after];
    thing.age = hold.held ? 0 : thing.age + dt;
    if (path) roll(s.time, dt);
  };
  return thing;
}
