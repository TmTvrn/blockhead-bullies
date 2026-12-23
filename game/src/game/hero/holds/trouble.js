// When it goes wrong.
import { floorAt } from '../../course/solids.js';
import { PIP } from '../../tuning.js';
import { NEVER, setState } from '../body.js';
import { sendHome } from '../mitts.js';
import { moveFree } from '../run.js';

const { max } = Math;
const under = {};

export function hurt(s, h, dt) {
  h.soar = false;
  moveFree(s, h, dt);
  if (h.age >= PIP.hurt && h.state === 'hurt') setState(h, h.floor ? 'ground' : 'air');
}

export function dead(s, h, dt) {
  h.vx *= 0.94;
  h.vz *= 0.94;
  h.vy = max(-PIP.fallMax, h.vy - PIP.down * dt);
  h.x += h.vx * dt;
  h.z += h.vz * dt;
  const f = floorAt(s.solids, h.x, h.z, h.y, PIP.foot, 0.3, under);
  h.y += h.vy * dt;
  if (f && h.y < f.y) {
    h.y = f.y;
    h.vy = 0;
  }
}

// Off the edge. Iris out, lose a bead, back to the last safe ground.
export function fall(s, h, dt) {
  if (h.age < 0.52) {
    h.y += h.vy * dt;
    return;
  }
  if (h.hp <= 0) {
    setState(h, 'dead');
    h.age = 0.9;
    return;
  }
  Object.assign(h, h.safe, { vx: 0, vy: 0, vz: 0, carry: null, inv: PIP.mercy, spent: false, handup: NEVER });
  sendHome(s, true);
  h.floor = floorAt(s.solids, h.x, h.z, h.y, PIP.foot, 0.5, {})?.solid || null;
  setState(h, 'ground');
  h.land = 0;
  s.emit({ type: 'respawn', x: h.x, y: h.y, z: h.z });
  s.snapCamera();
}
