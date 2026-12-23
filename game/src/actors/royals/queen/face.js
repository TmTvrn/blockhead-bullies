// Every cut she owns is a trapezoid or a lash.
import { gold, red } from '../../../core/palette.js';
import { ink } from '../../kit/builder.js';
import { pair } from '../../kit/limbs.js';

const eye = {
  haughty: [5, 5, 9, 15, 27, 20, 46, 35, 38, 20, 51, 24, 38, 7, 20, 1],
  shut: [5, 17, 24, 5, 35, 8, 50, -1, 42, 13, 54, 14, 38, 20, 24, 15, 8, 26],
  joy: [4, 10, 21, 33, 36, 23, 49, 35, 45, 21, 56, 21, 42, 9, 23, 20, 8, 6],
  wide: [7, 4, 10, 32, 30, 36, 42, 48, 39, 33, 53, 38, 41, 22, 35, 2, 18, -2],
  rage: [3, -1, 8, 16, 34, 38, 50, 50, 43, 33, 56, 34, 41, 14, 30, 0, 14, -6],
  sly: [4, 8, 38, 17, 50, 27, 46, 14, 54, 13, 38, 5, 20, 2],
};
const mole = [ink, [27, -13, 34, -13, 34, -20, 27, -20]];
const teeth = [gold, [-15, -4.5, 15, -4.5, 16, -11, -16, -11], 0.004],
  tongue = [red, [-22, -43, 22, -43, 13, -29, -3, -26, -13, -30], 0.004];
const M = {
  smirk: [ink, [-17, -24, 2, -26, 22, -16, 30, -6, 23, -27, 4, -36, -10, -33]],
  o: [ink, [-9, -14, 9, -14, 12, -33, -12, -33]],
  ho: [ink, [-20, -2, 20, -2, 37, -46, -37, -46]],
  hoo: [ink, [-15, -5, 15, -5, 25, -38, -25, -38]],
  grit: [ink, [-30, -14, 30, -14, 25, -34, -25, -34]],
  pout: [ink, [-13, -32, 0, -20, 13, -32, 9, -34, 0, -27, -9, -34]],
};
const gritTeeth = [-20, -8, 4, 16].map((x) => [gold, [x, -17, x + 9, -17, x + 8, -31, x + 1, -31], 0.004]);
export const moods = {
  idle: [...pair(eye.haughty), M.smirk, mole],
  sly: [...pair(eye.sly), M.smirk, mole],
  gasp: [...pair(eye.shut), M.o, mole],
  ho: [...pair(eye.joy), M.ho, teeth, tongue, mole],
  HO: [
    ...pair(eye.joy),
    [ink, [-26, 4, 26, 4, 43, -47, -43, -47]],
    [gold, [-20, 1, 20, 1, 21, -8, -21, -8], 0.004],
    [red, [-27, -44, 27, -44, 17, -26, -3, -22, -17, -28], 0.004],
  ],
  hoo: [...pair(eye.joy), M.hoo, teeth, mole],
  shock: [...pair(eye.wide), M.o, mole],
  rage: [...pair(eye.rage), ...pair([13, 9, 33, 25, 29, 11, 18, 5], 0xff3311, 0.004), M.grit, ...gritTeeth, mole],
  pout: [...pair(eye.shut), M.pout, mole],
  blink: [...pair(eye.shut), M.smirk, mole],
};
