// The moment of the picture: he flies at us with a fist, Saw cuts through slime, Bomb tips over the rim.
// Every part is put where the picture has it: a pixel, and how far away it is.
import { makePoser } from '../common/pose.js';
import { ray } from './place.js';

const HIM = {
  spring: { turns: 6.4, wide: 0.38, thick: 0.05 },
  root: { at: [645, 700, 10], turn: 0.42 },
  head: { at: [688, 276, 9.8], rot: [0.03, 0.44, -0.12] },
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
    body: [[0, 3.2, 0], [1012, 578, 14.4], [-0.42, -0.74, -0.42]],
    footL: [[-1.1, 0.4, 0.2], [884, 662, 13.0], [-1.0, -0.6, -0.1]],
    footR: [[1.1, 0.4, 0.2], [998, 712, 12.7], [-0.85, -0.25, -0.12]],
  },
};
const poser = makePoser(ray);
export const holdHim = (c) => poser.him(c, HIM);
export const holdThem = (c) => poser.them(c, THEM, { crest: -0.95, star: { at: [1070, 424, 14.2], rot: [-0.1, -0.35], fuse: 0.6 } });
export const letGo = poser.loose;
