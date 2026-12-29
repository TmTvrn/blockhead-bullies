// The moment of the picture, and how he sits in his car while somebody plays.
import * as T from 'three';
import { frame, makePoser } from '../common/pose.js';
import { thin } from './mist.js';
import { STAND } from './cars-marks.js';
import { CAR, ray, road } from './place.js';
import { makeRider } from './rider.js';
import { lampGlass, toyPaint } from './toy-paint.js';
import { stands } from './toys.js';
import { WALKER } from './walker.js';

const { him, loose } = makePoser(ray);
export const HIM = {
  root: { at: [850, 900, 7.7], turn: CAR.turn },
  head: { at: [833.7, 565.3, 8.1], rot: [-0.051, 0.553, -0.184], size: 0.85 },
  body: { at: [738, 688, 8.2], rot: [0.12, 0.4, -0.38], size: 0.95 },
  spring: { turns: 3.6, wide: 0.36, thick: 0.054 },
  hands: [
    { at: [803, 690, 6.75], up: [-0.25, -0.3, -0.92], front: [-0.1, 0.95, -0.3] },
    { at: [938, 708, 6.75], up: [0.05, -0.3, -0.92], front: [0.1, 0.95, -0.3] },
  ],
  boots: [{ hide: true }, { hide: true }],
};
if (typeof window !== 'undefined') Object.assign(window, { labHim: HIM });

const v = new T.Vector3(),
  w = new T.Vector3(),
  q = new T.Quaternion(),
  shots = [];
let turned = 0,
  gone = 0,
  last = null,
  vx = 0,
  vz = 0;
// The toys were built in this moment, part by part: each goes back to where it was read off the picture.
const m = new T.Matrix4(),
  e = new T.Euler(),
  s3 = new T.Vector3();
let places = null,
  rider = null;
function holdThem({ view, bullies, time, calm }) {
  if (!places) {
    places = { saw: stands('saw'), bomb: stands('bomb') };
    for (const { toy, kind } of bullies) toy.skin.material = toyPaint(thin, { ...toy.skin.material.userData, size: { saw: 1.1, bomb: 0.7, walker: 1.5 }[kind], torn: kind === 'walker' ? WALKER.torn : undefined });
    bullies.find((b) => b.kind === 'walker').toy.J.head.children.forEach((l) => l.isInstancedMesh && !l.material.transparent && (l.material = lampGlass()));
  }
  if (!view.opening) return;
  const rock = calm ? 0 : Math.sin(time * 2.1) * 0.02 * Math.min(1, time);
  for (const { kind, toy } of bullies) {
    const { J, rest, link, follow, me, root } = toy;
    root.updateMatrixWorld(true);
    if (places[kind])
      for (const n in J) {
        m.copy(root.matrixWorld).invert().multiply(places[kind].out[n]);
        m.decompose(v, q, s3);
        J[n].position.set(...rest[n]).applyMatrix4(m);
        J[n].quaternion.copy(q);
        if (n === 'head' || n === 'crest') J[n].quaternion.multiply(q.setFromEuler(e.set(0, 0, rock)));
        if (n === 'left' || n === 'right') J[n].quaternion.multiply(q.setFromEuler(e.set(calm ? 0 : time * 1.5, 0, 0)));
      }
    else for (const n in J) (J[n].position.set(...rest[n]), J[n].quaternion.identity());
    follow('key', kind === 'walker' ? 'head' : 'body', 0, 0, me.wind);
    link();
  }
}
export function holdAll(c) {
  const on = him(c, HIM, { bob: 0.012 }),
    { hero } = c.pip;
  if (!rider) c.place.root.add((rider = makeRider()).root);
  rider.place(on, c.time, c.calm);
  hero.head.visible = hero.body.visible = !on;
  for (const o of hero.root.children) if (o.name === 'coil') o.visible = !on;
  for (const o of hero.hands) o.g.visible = !on;
  holdThem(c);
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
      car.root.position.set(...STAND.at);
      car.root.rotation.set(...STAND.rot, 'YXZ');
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
        if (me.clap || me.boost || (me.punch >= 0 && (!me.side || me.side === (i ? 1 : -1)))) return;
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
        bomb.toy.root.position.y = v.y - 1.2 * bomb.toy.root.scale.y;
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
    shots.push({ x: c.x, y: c.y, z: c.z, rx: 1.15, rz: view.opening ? 2.05 : 2.4, turn: car?.root.rotation.y ?? me.turn, dark: me.air ? 0.5 : view.opening ? 0.7 : 1 });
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
