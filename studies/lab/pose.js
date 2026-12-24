// The moment of the picture: he flies at us with a fist, Saw cuts through slime, Bomb tips over the rim.
// Every part is put where the picture has it: a pixel, and how far away it is.
import * as T from 'three';
import { ray } from './place.js';

const v = new T.Vector3(),
  e = new T.Euler(),
  q = new T.Quaternion();
const HIM = {
  root: { at: [645, 700, 10], turn: 0.42 },
  head: { at: [690, 278, 9.8], rot: [-0.02, 0.0, -0.05] },
  body: { at: [627, 500, 10.1], rot: [-0.22, 0.1, -0.24] },
  hands: [
    { at: [498, 330, 11.0], rot: [-1.2, 0.7, 1.2], size: 1.08 },
    { at: [1000, 292, 6.7], rot: [-1.5, 0.1, -0.2], size: 1.52 },
  ],
  boots: [
    { at: [560, 480, 11.0], rot: [1.25, -0.9, 0.5], size: 1.12 },
    { at: [672, 640, 8.0], rot: [-0.86, 0.5, -0.42], size: 1.22 },
  ],
};
export function holdHim({ pip, view, time, calm }) {
  if (view.k > 0.0001 || !pip.me.still) return;
  const { hero, root } = pip,
    bob = calm ? 0 : 0.07 * Math.sin(time * 1.5);
  root.position.copy(ray(...HIM.root.at));
  root.position.y = pip.me.y;
  root.rotation.set(0, HIM.root.turn, 0);
  root.updateMatrixWorld(true);
  const put = (o, { at, rot, size = 1 }, lag = 0) => {
    v.copy(ray(...at));
    v.y += calm ? 0 : 0.07 * Math.sin(time * 1.5 - lag);
    o.position.copy(root.worldToLocal(v));
    o.rotation.set(...rot);
    o.scale.setScalar(size);
  };
  put(hero.head, HIM.head);
  put(hero.body, HIM.body, 0.4);
  hero.hands.forEach((h, i) => {
    put(h.g, HIM.hands[i], 0.6 + i * 0.3);
    h.close(1);
  });
  hero.boots.forEach((b, i) => put(b, HIM.boots[i], 0.9));
  void bob;
  hero.wind();
}
export function holdThem({ view, bullies, time, calm }) {
  if (!view.opening) return;
  for (const b of bullies) {
    const { J, root } = b.toy;
    if (b.kind === 'saw') {
      for (const [n, d] of [['left', -1], ['right', 1]]) {
        if (!J[n]) continue;
        q.setFromEuler(e.set(0, -d * 1.0, 0));
        J[n].quaternion.premultiply(q);
        J[n].position.x += d * 0.32;
        J[n].scale.setScalar(0.8);
      }
    } else if (b.kind === 'bomb') root.rotation.set(-0.2, b.first, 0.24 + (calm ? 0 : 0.03 * Math.sin(time * 2.2)));
  }
}
export function letGo({ view, bullies }) {
  if (view.opening) return;
  for (const b of bullies) if (b.kind === 'saw') for (const n of ['left', 'right']) b.toy.J[n].scale.setScalar(1);
  for (const b of bullies) if (b.kind === 'bomb') b.toy.root.rotation.x = b.toy.root.rotation.z = 0;
}
