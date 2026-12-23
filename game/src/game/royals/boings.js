// Boings on duty. While they carry her or fall out of a hatch, they do nothing
// of their own; after that they are Boings like any other.
import { limp, rouse } from '../foes/base/limp.js';
import { Boing } from '../foes/boing.js';

const { PI } = Math;

export function enlist(s, x, y, z, yaw) {
  const one = new Boing({ kind: 'boing', x, y, z, yaw, pay: 0, sight: 30 });
  limp(one);
  s.foes.push(one);
  return one;
}

export const up = (one) => !one.dead && !one.doomed;

// Off duty, and dizzy from it.
export function discharge(s, one, time) {
  rouse(one);
  if (!up(one)) return;
  one.ghost = false;
  one.stun(s, time);
}

// Nobody left to tell them what to do.
export function dismiss(s, list) {
  for (const f of list) if (up(f)) f.hit(s, { dmg: 9, kind: 'throw', yaw: PI, x: f.x, y: f.y + 0.6, z: f.z, push: 7 });
}
