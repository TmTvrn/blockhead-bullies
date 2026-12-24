// The moment of the picture: he flies at us with a fist, Saw cuts through slime, Bomb tips over the rim.
// Every part is put where the picture has it: a pixel, and how far away it is.
import * as T from 'three';
import { ray } from './place.js';

const v = new T.Vector3(),
  e = new T.Euler(),
  q = new T.Quaternion();
// `up` and `front` say where a part's top and front point: x to the right, y up, z towards us.
const HIM = {
  root: { at: [645, 700, 10], turn: 0.42 },
  head: { at: [688, 276, 9.8], rot: [0.03, 0.04, -0.1] },
  body: { at: [622, 516, 10], rot: [-0.18, 0.1, -0.36], size: 1.2 },
  hands: [
    { at: [490, 334, 11.2], up: [0.82, 0.5, -0.1], front: [-0.5, 0.8, 0], size: 1.05 },
    { at: [932, 322, 6.6], up: [-0.78, 0.03, -0.62], front: [0.36, 0.72, -0.58], size: 1.5 },
  ],
  boots: [
    { at: [508, 470, 11], up: [0.92, -0.1, -0.36], front: [-0.1, -1, 0.15], size: 1.2 },
    { at: [706, 592, 8.5], up: [-0.42, 0.55, -0.72], front: [0.75, 0.62, 0.1], size: 1.22 },
  ],
};
const ax = new T.Vector3(),
  ay = new T.Vector3(),
  az = new T.Vector3(),
  basis = new T.Matrix4(),
  unturn = new T.Quaternion();
if (typeof window !== 'undefined') window.labHim = HIM; // for trying poses
const LOOSE = {};
export function holdHim({ pip, view, time, calm }) {
  const { hero, root } = pip;
  Object.assign(hero.spring, { turns: LOOSE.turns ??= hero.spring.turns, wide: 0.325, thick: 0.041 });
  if (!view.opening) return;
  Object.assign(hero.spring, { turns: 6.4, wide: 0.38, thick: 0.05 });
  root.position.copy(ray(...HIM.root.at));
  root.position.y = pip.me.y;
  root.rotation.set(0, HIM.root.turn, 0);
  root.updateMatrixWorld(true);
  const put = (o, { at, rot, up, front, size = 1 }, lag = 0) => {
    v.copy(ray(...at));
    v.y += calm ? 0 : 0.07 * Math.sin(time * 1.5 - lag);
    o.position.copy(root.worldToLocal(v));
    if (rot) o.rotation.set(...rot);
    else {
      ay.set(...up).normalize();
      ax.crossVectors(ay, az.set(...front)).normalize();
      az.crossVectors(ax, ay);
      o.quaternion.setFromRotationMatrix(basis.makeBasis(ax, ay, az)).premultiply(unturn.copy(root.quaternion).invert());
    }
    o.scale.setScalar(size);
  };
  put(hero.head, HIM.head);
  put(hero.body, HIM.body, 0.4);
  hero.hands.forEach((h, i) => {
    put(h.g, HIM.hands[i], 0.6 + i * 0.3);
    h.close(1);
  });
  hero.boots.forEach((b, i) => put(b, HIM.boots[i], 0.9));
  hero.wind();
}
// Joint: which point of the toy (in its own resting place) lands on which pixel, how far away, turned how.
const THEM = {
  saw: {
    body: [[0, 1.95, 0], [235, 578, 14.9], [0.05, 0.12, 0.05]],
    head: [[0, 3.55, 0], [238, 474, 14.9], [0.04, 0.3, 0.09]],
    left: [[-2.1, 2.3, 0], [76, 512, 15.3], [0, 0.18, 0.08]],
    right: [[2.1, 2.3, 0], [392, 556, 14.3], [0, -0.24, 0.06]],
    footL: [[-0.62, 0.3, 0], [150, 674, 14.7], [0, -0.25, 0]],
    footR: [[0.62, 0.3, 0], [278, 682, 14.6], [0, 0.4, 0]],
  },
  bomb: {
    body: [[0, 3.2, 0], [1016, 583, 14.0], [-0.32, -0.74, -0.36]],
    footL: [[-1.1, 0.4, 0.2], [880, 664, 13.0], [-1.0, -0.6, -0.1]],
    footR: [[1.1, 0.4, 0.2], [998, 712, 12.7], [-0.85, -0.25, -0.12]],
  },
};
const back = new T.Quaternion(),
  p0 = new T.Vector3();
export function holdThem({ view, bullies, time, calm }) {
  if (!view.opening) return;
  for (const { kind, toy } of bullies) {
    const { J, root, rest, follow, link } = toy,
      list = THEM[kind];
    if (!list) continue;
    root.updateMatrixWorld(true);
    root.getWorldQuaternion(back).invert();
    const rock = calm ? 0 : Math.sin(time * 2.1);
    for (const [n, [point, seen, rot]] of Object.entries(list)) {
      root.worldToLocal(v.copy(ray(...seen)));
      const live = n === 'body' || n === 'head' ? rock * 0.02 : 0;
      J[n].quaternion.setFromEuler(e.set(rot[0], rot[1], rot[2] + live)).premultiply(back);
      p0.set(...point).sub(new T.Vector3(...rest[n])).applyQuaternion(J[n].quaternion);
      J[n].position.copy(v).sub(p0);
      if (n === 'left' || n === 'right') J[n].quaternion.multiply(q.setFromEuler(e.set(toy.me.spin * 0.25, 0, 0)));
    }
    if (kind === 'saw') {
      follow('crest', 'head', 0, -0.95, rock * 0.04);
      follow('key', 'body', 0, 0, toy.me.wind);
    } else {
      follow('fuse', 'body', 0, 0, 0.12);
      J.fuse.scale.set(1, 0.6, 1);
      J.star.quaternion.setFromEuler(e.set(-0.1, -0.35, 0.1 + rock * 0.1)).premultiply(back);
      J.star.position.copy(root.worldToLocal(v.copy(ray(1072, 424, 13.9))));
      J.star.scale.setScalar(0.92);
      follow('key', 'body', 0, 0, toy.me.wind);
    }
    link();
  }
}
export function letGo({ view, bullies }) {
  if (view.opening) return;
  for (const { kind, toy } of bullies) if (kind === 'bomb') for (const n of ['fuse', 'star']) toy.J[n].scale.setScalar(1);
}
