// Nut and Bolt's crane: out of the marked disc, over the waves, and up its own
// hook as soon as the beak sticks.
import { ringComing } from '../eyes.js';

export function* fightCrane(p, foe) {
  const { s, h, keys } = p;
  const end = s.time + 90;
  const often = p.often();
  while (foe.boss) {
    if (h.hp <= 0) p.fail('lost to the crane');
    if (s.time > end) p.fail('the crane would not go down');
    const wave = s.waves.some((w) => ringComing(h, w));
    if (wave && h.state === 'ground') keys.jump = true;
    keys.jumpHeld = h.state === 'air' || wave;
    if (foe.phase === 'stuck') {
      if (h.state === 'ground') {
        p.to(foe.x, foe.z, 0.4);
        if (s.focus === foe.grab && often(0.15)) keys.hand = true;
      }
    } else if (foe.awake && h.state !== 'swing' && !wave) {
      // Across the floor from it, and one step aside for a peck.
      const { home } = foe;
      const ox = foe.x - home.x;
      const oz = foe.z - home.z;
      const l = Math.hypot(ox, oz) || 1;
      const side = foe.phase === 'wind' && foe.p > 0.6 ? 6 : 0;
      const x = home.x - ox / l * 3.5 + oz / l * side;
      const z = home.z - oz / l * 3.5 - ox / l * side;
      if (p.gap({ x, z }) > 0.3) p.to(x, z);
    }
    yield;
  }
}
