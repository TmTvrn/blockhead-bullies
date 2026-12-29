// The two ways of the pump room: a round door that is free for a few seconds at the lowest slime, and a hatch that opens from the inside only.
import { DOOR, HATCH } from './places.js';

const { min, abs } = Math;

export function roundDoor(k) {
  const { L } = k;
  const tide = L.pools.find((p) => p.partId === 'p5' && p.wave) ?? { y: 0 };
  // The sill in front of it is part 5's.
  k.deck([77.3, DOOR.y, -140], 5.4, 3.8, { depth: 2, skin: 'hidden' });
  for (const z of [-142.4, -137.6]) k.wall([77.6, DOOR.y - 1, z], 5.2, 5, 1, { skin: 'hidden' });
  const flap = k.solid('hidden', [DOOR.x, DOOR.y + 3.8, DOOR.z], k.rect(0.5, 3.8), 3.9, { slick: true });
  k.thing({
    view: 'rounddoor',
    at: { x: DOOR.x, y: DOOR.y, z: DOOR.z },
    open: 0,
    range: 60,
    before(_, dt) {
      const dry = tide.y < 51.5;
      const was = this.want;
      this.want = dry;
      if (was !== undefined && was !== dry)
        L.emit(dry ? 'dooropen' : 'doorshut', { x: DOOR.x, y: DOOR.y + 1.5, z: DOOR.z });
      this.open += ((dry ? 1 : 0) - this.open) * min(1, dt * (dry ? 5 : 9));
      const h = L.s.hero;
      flap.on = !(
        dry ||
        (abs(h.x - DOOR.x) < 0.8 && abs(h.z - DOOR.z) < 2 && abs(h.y - DOOR.y) < 3 && this.open > 0.05)
      );
    },
  });
}

export function hatch(k) {
  const { L } = k;
  const lid = k.solid('hidden', [HATCH.x - 0.2, 59, HATCH.z], k.rect(0.6, 4.4), 4.1, { slick: true });
  k.thing({
    view: 'hatch',
    at: { x: HATCH.x, y: HATCH.y, z: HATCH.z },
    open: 0,
    tick(_, dt) {
      const h = L.s.hero;
      if (
        !L.flags.hatch &&
        h.x > HATCH.x &&
        h.x < HATCH.x + 3.2 &&
        abs(h.z - HATCH.z) < 2.4 &&
        abs(h.y - HATCH.y) < 1.5
      ) {
        L.flags.hatch = true;
        L.emit('hatch', { x: HATCH.x, y: HATCH.y + 1.5, z: HATCH.z });
      }
      if (L.flags.hatch) {
        this.open = min(1, this.open + dt * 2);
        lid.on = this.open < 0.4;
      }
    },
  });
}
