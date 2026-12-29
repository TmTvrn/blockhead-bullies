// Everything green on the floor and in the air, the path of Helps and the little one on it.
import * as T from 'three';
import { matrixIn } from '../../kit/joints.js';
import { R, rnd } from './numbers.js';
import { HEAD, ORG } from './trip.js';
const { PI, abs, floor, min, sin } = Math,
  M = new T.Matrix4(), // only for the length of one call
  v = new T.Vector3(),
  NONE = [0, 0, 0, 0];

// The strip he leaves behind when he drives grows out from under the drum; when he stops it dries away.
function follow({ P: { way, dz }, asked, trail }) {
  if (way.trail) {
    way.z1 = 2.5 + dz;
    way.z0 = way.z1 - trail.long;
    way.fade = 6.6;
  } else if (trail.fresh > 0 && !way.k && !way.dab && !way.splat && asked.phase === 'idle') {
    way.z1 = 2.5;
    way.z0 = 2.5 - trail.long;
    way.k = 1;
    way.dry = 1 - trail.fresh;
    way.fade = 6.6;
  }
}
export function paintFloor(him) {
  const { way } = him.P,
    { mesh, u, tracks } = him.me.way;
  follow(him);
  mesh.visible = !!(way.k || way.dab || way.splat);
  u.uRect.value.set(way.k ? way.z0 : 90, way.k ? way.z1 : 90, way.w, way.k);
  u.uWave.value.set(way.wave, way.at, way.fade, way.freq);
  if (way.flaw) u.uFlaw.value.set(...way.flaw, way.wide);
  else u.uFlaw.value.set(...NONE);
  u.uSplat.value.set(...(way.splat ?? NONE));
  u.uDab.value.set(...(way.dab ?? NONE));
  u.uDry.value = way.dry;
  tracks(way.tr);
}
/** What was thrown, and what falls off a wet drum. */
export function throwDrops({ P, J, me: { wet } }) {
  wet.clear();
  for (const d of P.sp) wet.put(...d);
  if (P.drip > 0.01 && !P.lost && !P.dead) {
    matrixIn(J.all, J.drum, M);
    for (let i = 0; i < 9; i++) {
      const T0 = 0.5 + 0.2 * rnd(i),
        a = P.t / T0 + rnd(i + 30),
        n = floor(a),
        k = a - n;
      v.set((rnd(i + n * 3) * 2 - 1) * 1.35, 0, (rnd(i + n * 5) - 0.5) * 0.5).applyMatrix4(M);
      const y0 = v.y - R - P.swell * R,
        y = k < 0.35 ? y0 + 0.05 : y0 - 23 * ((k - 0.35) * T0) ** 2 * 1.6;
      if (y > 0.02) wet.put(v.x, y, v.z, 0.1 * P.drip * min(1, k * 4), k < 0.35 ? 1 + k : 1.5);
    }
  }
  wet.done();
}
export function placePath({ P: { lane, kid, kidAt }, J, me }) {
  me.lane.mesh.visible = !!lane;
  if (lane) {
    me.lane.mesh.position.set(ORG[0], 0, ORG[1]);
    me.lane.mesh.rotation.y = HEAD - PI / 2;
    me.lane.set(lane.u, lane.squash);
  }
  J.kid.visible = !!kid;
  if (!kid) return;
  const [x, y, z, yaw, roll, pitch] = kidAt;
  J.kid.position.set(x, y + 0.02 + 0.5 * abs(sin(roll)) + 0.45 * abs(sin(pitch)), z);
  J.kid.rotation.set(pitch, yaw, roll, 'YXZ');
}
