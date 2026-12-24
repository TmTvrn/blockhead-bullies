// The moment of the picture: he flies at us with a fist, Saw cuts through slime, Bomb tips over the rim.
// Every part is put where the picture has it: a pixel, and how far away it is.
import * as T from 'three';
import { stands } from './toys.js';
import { makePoser } from '../common/pose.js';
import { makeFlight } from './flight.js';
import { makeFists } from './fists.js';
import { ray } from './place.js';

const HIM = {
  spring: { turns: 6.4, wide: 0.38, thick: 0.05 },
  root: { at: [645, 700, 10], turn: 0.42 },
  head: { at: [698, 277.4, 9.8], rot: [0.026, 0.64, 0.02] },
  body: { at: [622, 516, 10], rot: [-0.05, 0.5, -0.4], size: 1.2 },
  hands: [
    { at: [490, 334, 11.2], up: [0.82, 0.5, -0.1], front: [-0.5, 0.8, 0], size: 1.05 },
    { at: [940, 312, 6.3], up: [-0.78, 0.03, -0.62], front: [0.36, 0.72, -0.58], size: 1.5 },
  ],
  boots: [
    { at: [490, 456, 11], up: [0.92, -0.1, -0.36], front: [-0.1, -1, 0.15], size: 1.2 },
    { at: [722, 578, 8.2], up: [-0.42, 0.55, -0.72], front: [0.75, 0.62, 0.1], size: 1.22 },
  ],
};
if (typeof window !== 'undefined') window.labHim = HIM; // for trying poses
const poser = makePoser(ray);
let fists = null,
  flight = null;
export const holdHim = (c) => {
  const on = poser.him(c, HIM, { bob: 0.07 * Math.min(1, c.time) });
  if (!fists) c.scene.add((fists = makeFists()).root);
  fists.place(on, c.time, c.calm);
  if (!flight) c.scene.add((flight = makeFlight()).root);
  flight.place(on, c.time, c.calm);
  const { hero } = c.pip;
  for (const o of [hero.body, hero.head, ...hero.boots, ...hero.root.children.filter((q) => q.name === 'coil')]) o.visible = !on;
  for (const h of c.pip.hero.hands) h.g.visible = !on;
  return on;
};
// The toys were built in this moment, part by part: each goes back to where it was read off the picture.
let places = null;
const m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), s = new T.Vector3();
export function holdThem({ view, bullies, time, calm }) {
  if (!view.opening) return;
  places ??= { saw: stands('saw'), bomb: stands('bomb') };
  const rock = calm ? 0 : Math.sin(time * 2.1) * 0.02 * Math.min(1, time);
  for (const { kind, toy } of bullies) {
    const { J, rest, link, follow, me, root } = toy;
    root.updateMatrixWorld(true);
    if (places[kind])
      for (const n in J) {
        m.copy(root.matrixWorld).invert().multiply(places[kind].out[n]);
        m.decompose(v, q, s);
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
export const letGo = poser.loose;
