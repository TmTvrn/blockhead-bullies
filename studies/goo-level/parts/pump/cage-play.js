// The cage nobody locked. Sit beside it, do nothing.
import { ROOM } from './places.js';

const { hypot, min, max, abs } = Math;
const Y = ROOM.y;

export function openCage(k) {
  const { L } = k;
  const shy = k.friend('shy', [82.2, Y, -135.9], { yaw: 0.6 });
  shy.jar = true;
  shy.captive = true;
  const cage = k.thing({
    view: 'cage',
    at: { x: 82.2, y: Y, z: -135.9 },
    friend: shy,
    trust: 0,
    open: 0,
    tick(_, dt) {
      const h = L.s.hero;
      const d = hypot(h.x - this.at.x, h.z - this.at.z);
      const quiet =
        d < 3.4 &&
        abs(h.y - Y) < 1 &&
        h.state === 'ground' &&
        hypot(h.vx, h.vz) < 0.4 &&
        h.punch[0] > 0.8 &&
        h.punch[1] > 0.8;
      if (shy.free) return;
      this.trust = max(0, min(1, this.trust + (quiet ? dt / 4 : d < 5 ? -dt * 0.9 : -dt * 0.2)));
      this.open = max(0, (this.trust - 0.35) / 0.65);
      shy.x = this.at.x + this.open * 1.5;
      shy.z = this.at.z - this.open * 0.7;
      if (this.trust >= 1) {
        shy.jar = shy.captive = false;
        L.free(shy);
      }
    },
  });
  k.on('loaded', () => {
    if (shy.free) cage.open = 1;
  });
  k.solid('hidden', [82.2, Y + 1.9, -136.55], k.rect(1.5, 0.2), 1.9, { slick: true, thin: true });
}
