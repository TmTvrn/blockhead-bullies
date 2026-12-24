// The moment of the picture, and how he sits in his car while somebody plays.
import * as T from 'three';
import { frame, makePoser } from '../common/pose.js';
import { CAR, ray, road } from './place.js';

const { him, them, loose } = makePoser(ray);
export const HIM = {
  root: { at: [850, 900, 7.7], turn: CAR.turn },
  head: { at: [836, 566, 8.1], rot: [-0.02, 0.44, -0.05], size: 0.84 },
  body: { at: [706, 694, 8.3], rot: [-0.32, 0.4, -0.25], size: 0.82 },
  spring: { turns: 5, wide: 0.27, thick: 0.05 },
  horn: [
    [790, 540, 8.7, 62],
    [738, 505, 8.9, 50],
    [690, 472, 9.1, 38],
    [645, 440, 9.3, 25],
    [615, 415, 9.4, 14],
    [603, 396, 9.5, 2],
  ],
  hands: [
    { at: [803, 690, 6.75], up: [-0.25, -0.3, -0.92], front: [-0.1, 0.95, -0.3], size: 0.76 },
    { at: [938, 708, 6.75], up: [0.05, -0.3, -0.92], front: [0.1, 0.95, -0.3], size: 0.76 },
  ],
  boots: [{ hide: true }, { hide: true }],
};
export const THEM = {
  saw: {
    body: [[0, 1.95, 0], [183, 412, 22.8], [0.05, 0.3, 0.05]],
    head: [[0, 3.55, 0], [206, 330, 22.8], [0.06, 0.42, 0.03]],
    left: [[-2.1, 2.3, 0], [92, 352, 23.4], [0, 0.0, 0.1]],
    right: [[2.1, 2.3, 0], [283, 405, 22.2], [0, 0.06, 0.16]],
    footL: [[-0.62, 0.2, 0], [140, 470, 22.8], [0, 0.0, 0]],
    footR: [[0.62, 0.2, 0], [207, 478, 22.4], [0, 0.5, 0]],
  },
  bomb: {
    body: [[0, 3.2, 0], [432, 372, 15.7], [0.0, 0.42, -0.04]],
    footL: [[-1.1, 0.4, 0], [400, 470, 16], [0, 0.4, 0]],
    footR: [[1.1, 0.4, 0], [460, 470, 16], [0, 0.4, 0]],
  },
  walker: {
    hips: [[0, 3.4, 0.86], [1035, 300, 14.6], [0.05, -0.3, -0.1], 0.95],
    head: [[0, 4.76, 1], [1066, 144, 14.0], [0.12, -0.42, -0.12], 0.905],
    foot0: [[-1.8, 0, 2.18], [632, 598, 15.0], [0, -0.35, 0], 0.94],
    foot1: [[1.8, 0, 2.18], [1316, 676, 13.4], [0, -0.32, 0], 1],
    foot2: [[-1.8, 0, -0.4], [875, 505, 19], [0, 0, 0]],
    foot3: [[1.8, 0, -0.4], [1153, 590, 16.8], [0, -0.3, 0], 0.98],
  },
};
if (typeof window !== 'undefined') Object.assign(window, { labHim: HIM, labThem: THEM });

const v = new T.Vector3(),
  w = new T.Vector3(),
  q = new T.Quaternion(),
  shots = [];
let turned = 0,
  gone = 0,
  last = null,
  vx = 0,
  vz = 0;
export function holdAll(c) {
  him(c, HIM, { bob: 0.012 });
  them(c, THEM, { crest: -1.1, star: { at: [427, 251, 15.4], rot: [0, 0.3], fuse: 0.9, size: 0.95 } });
}
export const letGo = loose;
export function afterAll({ pip, me, view, bullies, time, calm, place }) {
  const { cars, track } = place,
    { car, truck } = cars,
    dt = last === null ? 0 : Math.min(0.05, Math.max(0, time - last));
  last = time;
  const bomb = bullies.find((b) => b.kind === 'bomb'),
    { hero, root } = pip;
  if (car) {
    if (view.opening) {
      // Both lean into the bend, as fitted to the picture.
      car.root.position.set(-0.055, 0.08, -7.15);
      car.root.rotation.set(-0.14, 0.493, -0.253, 'YXZ');
      car.steer(0.12);
      if (!calm) car.roll(dt * 14);
      truck?.root.position.set(-5.65, 1.08, -15.41);
      truck?.root.rotation.set(0.04, 0.69, -0.24, 'YXZ');
      if (!calm) truck?.roll(dt * 12);
    } else {
      // The car lies along the road below it and leans on its springs.
      const speed = Math.hypot(me.vx, me.vz),
        h = (a, b) => place.stand(me.x + a, me.z + b, me.y + 1.2).h,
        s = Math.sin(me.turn),
        k = Math.cos(me.turn);
      car.root.position.set(me.x, me.y, me.z);
      const nose = me.air ? me.vy * -0.02 : -Math.atan2(h(s * 1.4, k * 1.4) - h(-s * 1.4, -k * 1.4), 2.8),
        side = me.air ? 0 : Math.atan2(h(k, -s) - h(-k, s), 2);
      car.root.rotation.set(0, me.turn, 0, 'YXZ');
      car.root.rotateX(nose);
      car.root.rotateZ(side);
      let d = me.turn - turned;
      d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI;
      car.steer(Math.max(-0.5, Math.min(0.5, dt ? (d / dt) * 0.12 : 0)));
      car.roll(speed * dt);
      if (dt) car.lean?.(((me.vx - vx) * k - (me.vz - vz) * s) / dt, ((me.vx - vx) * s + (me.vz - vz) * k) / dt);
      car.root.updateMatrixWorld(true);
      root.position.copy(car.root.position);
      root.quaternion.copy(car.root.quaternion);
      root.updateMatrixWorld(true);
      car.seat.getWorldPosition(v);
      const S = pip.S;
      hero.body.position.copy(root.worldToLocal(v)).add(w.set(0, 0.32, 0));
      hero.body.rotation.set(0.1, 0, 0);
      hero.head.position.copy(hero.body.position).add(w.set(S.hx.x * 0.9, 1.32 + S.head.x, 0.24 + S.hz.x * 0.9));
      for (const b of hero.boots) b.scale.setScalar(0.001);
      hero.hands.forEach((o, i) => {
        // A fist that is on its way stays free; the other one steers.
        if (i && (me.punch >= 0 || me.charging)) return;
        car.grip[i].getWorldPosition(v);
        o.g.position.copy(root.worldToLocal(v));
        frame(o.g.quaternion, [0, 0.3, -0.9], [0, 0.9, 0.35]);
        o.g.scale.setScalar(0.9);
        o.close(1);
      });
      hero.wind();
      gone += speed * dt;
      if (!me.air && speed > 5 && gone > 0.35) {
        gone = 0;
        for (const a of [-1, 1]) cars.dust?.(v.set(me.x - s * 1.5 + k * a, me.y + 0.15, me.z - k * 1.5 - s * a), w.set(-me.vx * 0.12, 0.8, -me.vz * 0.12), 1);
      }
      if (truck && bomb) {
        // Bomb drives: the truck is where he is, and he sits on it.
        truck.root.position.set(bomb.x, bomb.toy.root.position.y, bomb.z);
        truck.root.rotation.set(0, bomb.toy.root.rotation.y, 0, 'YXZ');
        truck.roll(4 * dt);
        truck.root.updateMatrixWorld(true);
        truck.seat.getWorldPosition(v);
        bomb.toy.root.position.y = v.y - 1.25 * bomb.toy.root.scale.y;
        for (const n of ['footL', 'footR', 'legL', 'legR']) bomb.toy.J[n].scale.setScalar(0.001);
      }
    }
  }
  turned = me.turn;
  vx = me.vx;
  vz = me.vz;
  cars.show = view.opening;
  if (cars.star && bomb) {
    if (view.opening) bomb.toy.J.star.getWorldPosition(cars.star);
    else cars.star = null;
  }
  if (track.cast) {
    const saw = bullies.find((b) => b.kind === 'saw'),
      walker = bullies.find((b) => b.kind === 'walker');
    shots.length = 0;
    const c = car?.root.position ?? root.position;
    shots.push({ x: c.x, y: c.y, z: c.z, rx: 1.15, rz: 2.4, turn: car?.root.rotation.y ?? me.turn, dark: me.air ? 0.5 : 1 });
    if (truck) shots.push({ ...truck.root.position, x: truck.root.position.x, y: truck.root.position.y, z: truck.root.position.z, rx: 1.2, rz: 2.1, turn: truck.root.rotation.y, dark: 1 });
    if (saw) shots.push({ x: saw.x, y: saw.y, z: saw.z, rx: 1.5, rz: 0.9, turn: saw.toy.root.rotation.y, dark: 0.8 });
    if (walker)
      for (const n of ['foot0', 'foot1', 'foot3']) {
        walker.toy.J[n].getWorldPosition(v);
        shots.push({ x: v.x, y: road(v.x, v.z), z: v.z, rx: 1.9, rz: 2.0, turn: 0, dark: 1, tall: 4.5 });
      }
    track.cast(shots.slice(0, 6));
  }
}
