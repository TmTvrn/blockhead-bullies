// What he finds on his way: beads, little ones, checkpoints.
import { PIP } from '../../../game/src/game/tuning.js';
import { makePipState } from '../../../game/src/game/hero/body.js';
import { sendHome } from '../../../game/src/game/hero/mitts.js';

const { hypot, abs, min } = Math;

export function addFinds(L) {
  L.free = (f) => {
    if (f.free) return;
    f.free = true;
    f.t = L.time;
    L.s.freed++;
    L.emit('friend', { x: f.x, y: f.y + 0.6, z: f.z, id: f.id, n: L.s.freed, of: L.friends.length });
  };
  // Puts him down at checkpoint i, everything around as it is.
  L.restart = (i = L.check, full = true) => {
    L.show = null;
    const { s } = L;
    const c = L.checks[i];
    Object.assign(s.hero, makePipState(c), { hp: full ? PIP.hp : s.hero.hp, inv: 1.2 });
    s.status = 'live';
    s.freeze = 0;
    sendHome(s, true);
    L.check = i;
    L.camera.find(s.hero);
    L.emit('restart', { i });
  };
}

export function pickUp(L, h) {
  beads(L, h);
  for (const f of L.friends)
    if (!f.free && !f.jar && hypot(f.x - h.x, f.z - h.z) < 1.5 && abs(f.y - h.y) < 1.6) L.free(f);
}

function beads(L, h) {
  for (const g of L.gems) {
    if (g.taken || abs(g.x - h.x) > 4 || abs(g.z - h.z) > 4) continue;
    const d = hypot(g.x - h.x, g.y - h.y - 0.7, g.z - h.z);
    if (d < 1.05 || (h.state === 'swing' && d < 1.9) || (h.state === 'cable' && d < 1.6)) {
      g.taken = true;
      L.beads++;
      L.emit('gem', { x: g.x, y: g.y, z: g.z, n: L.beads });
      if (L.beads % 25 === 0 && h.hp < h.max) {
        h.hp++;
        L.emit('heal', {});
      }
    }
  }
}

export function checkpoints(L, h) {
  if (h.state !== 'ground') return;
  L.checks.forEach((c, i) => {
    if (!c.rung && hypot(c.x - h.x, c.z - h.z) < c.r && abs(c.y - h.y) < 1.5) {
      c.rung = true;
      if (i > L.check) L.check = i;
      h.hp = min(h.max, h.hp + 2);
      L.emit('check', { x: c.x, y: c.y, z: c.z, i, name: c.name, part: c.part });
    }
  });
}
