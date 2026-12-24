// The moment of the picture: he looks up at the fortress, and the three wait for him.
import * as T from 'three';
import { makePoser } from '../common/pose.js';
import { ray } from './place.js';
import { BLADES, bladeTurn } from './toys.js';
import { dress } from './toys-glow.js';

const { him, loose } = makePoser(ray);
export const HIM = {
  root: { at: [232, 943, 13.10], turn: 1.1 },
  head: { at: [232, 713, 13.10], rot: [0.04, 1.68, -0.04], size: 0.99 },
  body: { at: [229, 832, 13.1], rot: [0, 1.2, 0], size: 1.03 },
  spring: { turns: 4, wide: 0.27, thick: 0.045 },
  horn: [
    [190, 700, 13.32, 40],
    [150, 668, 13.44, 43],
    [115, 612, 13.44, 32],
    [110, 565, 13.44, 22],
    [125, 528, 13.44, 12],
    [146, 503, 13.44, 2],
  ],
  hands: [
    { at: [118, 822, 13.44], up: [0.5, 0.75, -0.35], front: [0.3, -0.45, -0.9], size: 0.94 },
    { at: [348, 838, 12.54], up: [-0.7, 0.65, -0.1], front: [0.6, 0.3, 0.7], size: 0.96 },
  ],
  boots: [
    { at: [164, 934, 13.66], rot: [0, 0.45, 0], size: 0.96 },
    { at: [289, 943, 12.54], rot: [0, 0.75, 0], size: 1.01 },
  ],
};
if (typeof window !== 'undefined') Object.assign(window, { labHim: HIM });
// The three were built in this moment (see toys.js): they only have to stand still, and Saw's blades to face the right way.
const spin = new T.Quaternion(),
  un = new T.Quaternion(),
  e = new T.Euler();
const FACING = { left: bladeTurn(BLADES.left), right: bladeTurn(BLADES.right) };
export function holdThem({ view, bullies, time, calm }) {
  for (const { kind, toy } of bullies) {
    dress(toy);
    if (!view.opening) continue;
    const { J, rest, link, follow, me, root } = toy,
      rock = calm ? 0 : Math.sin(time * 2.1 + kind.length) * 0.015 * Math.min(1, time);
    for (const n in J) (J[n].position.set(...rest[n]), J[n].quaternion.identity());
    if (kind === 'saw') {
      J.head.rotation.z = rock;
      follow('crest', 'head', 0, 0, rock);
      un.copy(root.quaternion).invert();
      for (const n in FACING) J[n].quaternion.copy(un).multiply(FACING[n]).multiply(spin.setFromEuler(e.set(calm ? 0 : time * 1.5, 0, 0)));
    } else if (kind === 'bomb') J.star.rotation.z = rock * 3;
    else J.head.rotation.z = rock * 0.6;
    follow('key', kind === 'walker' ? 'head' : 'body', 0, 0, me.wind);
    link();
  }
}
export function holdAll(c) {
  him(c, HIM, { bob: 0.02 });
  holdThem(c);
}
export const letGo = loose;
