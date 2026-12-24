// The moment of the picture: he looks up at the fortress, and the three wait for him.
import { makePoser } from '../common/pose.js';
import { BOMB_D, SAW_D, WALL_D, ray } from './place.js';

const { him, them, loose } = makePoser(ray);
export const HIM = {
  root: { at: [232, 943, 11.7], turn: 1.1 },
  head: { at: [229, 713, 11.7], rot: [0.12, 1.45, 0], size: 0.9 },
  body: { at: [229, 850, 11.7], rot: [0, 1.2, 0], size: 0.95 },
  spring: { turns: 4, wide: 0.3, thick: 0.055 },
  hands: [
    { at: [118, 822, 12], up: [0.35, 0.9, 0.1], front: [-0.4, 0, 0.9], size: 0.9 },
    { at: [348, 838, 11.2], up: [-0.6, 0.75, 0.1], front: [0.5, 0, 0.85], size: 0.95 },
  ],
  boots: [
    { at: [168, 905, 12.2], rot: [0, 0.35, 0], size: 0.95 },
    { at: [288, 912, 11.2], rot: [0, 0.55, 0] },
  ],
};
export const THEM = {
  saw: {
    body: [[0, 1.95, 0], [517, 632, SAW_D], [0, 0.05, 0]],
    head: [[0, 3.55, 0], [512, 580, SAW_D], [0, 0.1, 0.02]],
    left: [[-2.1, 2.3, 0], [430, 622, SAW_D], [0, 0.55, 0.05]],
    right: [[2.1, 2.3, 0], [604, 628, SAW_D], [0, 0.42, -0.05]],
    footL: [[-0.62, 0, 0], [482, 705, SAW_D], [0, -0.1, 0]],
    footR: [[0.62, 0, 0], [544, 705, SAW_D], [0, 0.15, 0]],
  },
  bomb: {
    body: [[0, 3.2, 0], [1300, 630, BOMB_D], [0, -0.32, 0]],
    footL: [[-1.1, 0, 0], [1244, 722, BOMB_D], [0, -0.35, 0]],
    footR: [[1.1, 0, 0], [1354, 722, BOMB_D], [0, 0.1, 0]],
  },
  walker: {
    hips: [[0, 3.4, 0.86], [1230, 205, WALL_D], [0, -0.1, 0]],
    head: [[0, 4.76, 1], [1217, 104, WALL_D - 0.5], [0.12, -0.16, 0.02]],
    foot0: [[-1.8, 0, 2.18], [1082, 330, WALL_D - 1], [0, -0.25, 0]],
    foot1: [[1.8, 0, 2.18], [1322, 338, WALL_D - 1], [0, 0, 0]],
    foot2: [[-1.8, 0, -0.4], [1174, 334, WALL_D + 2], [0, 0, 0]],
    foot3: [[1.8, 0, -0.4], [1418, 338, WALL_D + 2], [0, 0.25, 0]],
  },
};
if (typeof window !== 'undefined') Object.assign(window, { labHim: HIM, labThem: THEM });
export function holdAll(c) {
  him(c, HIM, { bob: 0.02 });
  them(c, THEM);
}
export const letGo = loose;
