// Ground that is not there until a trial is won. `parts` are [along, up, wide,
// long] from the thing's place, so a wreck can be a ramp.
import { Solid, rect, turned } from '../solids.js';

const { sin, cos } = Math;

export function bridge(stage, data) {
  const { after, parts, skin = 'none', yaw = 0 } = data;
  const solids = parts.map(([along, up, w, d], i) => new Solid({
    id: `bridge${i}`, skin, role: 'bridge', poly: turned(rect(w, d), yaw), x: data.x + sin(yaw) * along, z: data.z + cos(yaw) * along,
    top: data.y + up, depth: 0.6, on: false, held: 'girder',
  }));
  const o = { x: data.x, y: data.y, z: data.z, solids, always: true, down: false, age: 0 };
  o.tick = (s, dt) => {
    o.age += dt;
    if (o.down || !s.won?.[after]) return;
    o.down = true;
    o.age = 0;
    for (const p of solids) p.on = true;
  };
  return o;
}
