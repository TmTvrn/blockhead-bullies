// Their airship: catch whoever it drops before he has his wits together, and
// send him back up.
import { nearest } from '../words.js';

export function* fightAirship(p, ship) {
  const { s, h, keys } = p;
  const end = s.time + 100;
  const often = p.often();
  const { home } = ship;
  while (!ship.dead) {
    if (h.hp <= 0) p.fail('lost to the airship');
    if (s.time > end) p.fail('the airship would not come down');
    if (h.carry) {
      p.to(ship.x, ship.z, 0.4);
      if (ship.phase === 'hang' && h.fetch <= 0 && often(0.1)) keys.hand = true;
    } else if (!p.react()) {
      const prey = nearest(p, 'boing', (f) => f.phase === 'stun' && !f.ghost && p.gap(f) < 14);
      if (prey) {
        p.stalk(prey);
        if (p.gap(prey) < 2.3 && often(0.1)) keys.hand = true;
      } else if (p.gap(home) > 3) p.to(home.x, home.z, 0.7);
    }
    yield;
  }
}
