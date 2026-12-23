// What the course does.
import { ink, red, blue } from '../../../core/palette.js';
import { white, pink, dust, shade } from '../colours.js';

const { sin, cos, random } = Math;

export function course(say) {
  const { cut, some, thump, ground, star, ring, puffs, chips } = say;
  return {
    drawer(e) {
      const s = sin(e.yaw || 0),
        c = cos(e.yaw || 0);
      for (let i = 0; i < some(6); i++) {
        const w = i % 2 ? 1 : -1,
          o = cut(
            'cloud',
            e.x - s * (0.3 + 0.2 * (i >> 1)) + c * 1.5 * w,
            e.y - 0.3 + 0.5 * random(),
            e.z - c * (0.3 + 0.2 * (i >> 1)) - s * 1.5 * w,
            0.22 + 0.08 * random(),
            0.4,
            dust,
            shade,
            0,
          );
        o.vx = c * 2.2 * w + s;
        o.vz = -s * 2.2 * w + c;
        o.vy = 0.7;
        o.n = 5;
        o.hold = 0.3;
      }
      ring(e.x, e.y, e.z, 0.9, 0.3, 0.18);
      thump(0.2);
    },
    wallBreak(e) {
      const y = ground(e, 1.4);
      star(e.x, e.y, e.z, 2, 0.34, white, pink, 13);
      chips(e.x, e.y + 0.5, e.z, 22, 7.5, 0.34, [red, blue, red, blue, ink], e.yaw ?? null, y, 1.1);
      chips(e.x, e.y - 0.6, e.z, 14, 5, 0.24, [red, blue, ink], null, y, 1);
      puffs(e.x, y, e.z, 9, 4.4, 0.42, 0.5);
      thump(0.6);
    },
  };
}
