// The moment of the picture: he looks up at the fortress, and the three wait for him.
import { makePoser } from '../common/pose.js';
import { BOMB_D, SAW_D, WALL_D, ray } from './place.js';

const { him, them, loose } = makePoser(ray);
export const HIM = {
  root: { at: [232, 943, 11.7], turn: 1.1 },
  head: { at: [229, 713, 11.7], rot: [0.02, 1.76, -0.04], size: 0.88 },
  body: { at: [229, 846, 11.5], rot: [0, 1.2, 0], size: 0.92 },
  spring: { turns: 4, wide: 0.27, thick: 0.045 },
  horn: [
    [190, 700, 11.9, 40],
    [150, 668, 12, 43],
    [115, 612, 12, 32],
    [110, 565, 12, 22],
    [125, 528, 12, 12],
    [146, 503, 12, 2],
  ],
  hands: [
    { at: [118, 822, 12], up: [0.5, 0.75, -0.35], front: [-0.3, 0.45, 0.9], size: 0.84 },
    { at: [348, 838, 11.2], up: [-0.7, 0.65, -0.1], front: [0.6, 0.3, 0.7], size: 0.86 },
  ],
  boots: [
    { at: [164, 926, 12.2], rot: [0, 0.3, 0], size: 0.86 },
    { at: [290, 934, 11.2], rot: [0, 0.6, 0], size: 0.9 },
  ],
};
export const THEM = {
  saw: {
    body: [[0, 1.95, 0], [515, 636, SAW_D], [0.02, 0.05, 0]],
    head: [[0, 3.55, 0], [513, 580, SAW_D], [0.2, 0.12, 0.02]],
    left: [[-2.1, 2.3, 0], [430, 622, SAW_D], [0.1, 0.85, 0.05]],
    right: [[2.1, 2.3, 0], [602, 628, SAW_D], [0.1, -0.75, -0.05]],
    footL: [[-0.62, 0, 0], [482, 705, SAW_D], [0, -0.1, 0]],
    footR: [[0.62, 0, 0], [544, 705, SAW_D], [0, 0.15, 0]],
  },
  bomb: {
    body: [[0, 3.2, 0], [1300, 633, BOMB_D], [0.12, -0.42, 0], 1.06],
    footL: [[-1.1, 0, 0], [1244, 722, BOMB_D], [0, -0.35, 0]],
    footR: [[1.1, 0, 0], [1354, 722, BOMB_D], [0, 0.1, 0]],
  },
  walker: {
    hips: [[0, 3.4, 0.86], [1228, 200, WALL_D], [0.1, -0.1, 0], 1.15],
    head: [[0, 4.76, 1], [1218, 104, WALL_D - 0.5], [0.42, -0.14, 0.02], 1.28],
    foot0: [[-1.8, 0, 2.18], [1082, 332, WALL_D - 1], [0, -0.25, 0], 1.2],
    foot1: [[1.8, 0, 2.18], [1324, 342, WALL_D - 1], [0, 0, 0], 1.25],
    foot2: [[-1.8, 0, -0.4], [1174, 336, WALL_D + 1.6], [0, 0, 0], 1.2],
    foot3: [[1.8, 0, -0.4], [1418, 342, WALL_D + 1.6], [0, 0.25, 0], 1.2],
  },
};
if (typeof window !== 'undefined') Object.assign(window, { labHim: HIM, labThem: THEM });
export function holdAll(c) {
  him(c, HIM, { bob: 0.02 });
  them(c, THEM);
}
export const letGo = loose;
