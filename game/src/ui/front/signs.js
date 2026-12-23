// The pictures for what is not a place and has no bully of its own: watching,
// the trailer, the way back.
import { INK, IVORY, PINK, RED, step } from '../../print/ink.js';
import { dots, piece, trace } from '../../print/paper.js';
import { RUST } from '../../print/tones.js';
import { roundButton } from '../kit/sticker.js';

const fill = (x, color, pts) => {
  x.fillStyle = color;
  trace(x, pts);
  x.fill();
};

// The sign everybody knows, on a round button.
export const makeWatch = (parent, d, onPick) => roundButton(parent, d, 'Watch', onPick, [{ cls: 'live', paint: (x) => fill(x, IVORY, [[34, 24], [80, 50], [34, 76]]) }]);

// A clapperboard, its arm up.
export const clapper = () => piece({
  w: 170, h: 170, pts: [[4, 34], [150, 0], [160, 34], [164, 160], [8, 166]], sides: 'c', seed: 5, fill: INK, core: 5, amp: 3, fold: 0.3, pad: 12, shadow: [5, 8, 6, 0.5], paint(x) {
    for (let i = 0; i < 4; i++) fill(x, IVORY, [[10 + i * 42, 33 - i * 10], [31 + i * 42, 28 - i * 10], [22 + i * 42, 56 - i * 10], [1 + i * 42, 61 - i * 10]]);
    fill(x, IVORY, [[2, 66], [168, 66], [168, 74], [2, 74]]);
    fill(x, PINK, [[58, 84], [122, 118], [58, 152]]);
  },
});

// Back to the wall: a fat arrow torn out of red paper.
export const arrow = () => piece({
  w: 170, h: 150, pts: [[0, 74], [82, 0], [80, 42], [168, 36], [166, 112], [82, 108], [86, 150]], sides: 'ct', seed: 9, fill: RED, core: 7, amp: 4, fold: 0.3, pad: 22, shadow: [5, 8, 6, 0.5],
  paint: (x, w, h) => dots(x, w, h, { pitch: 13, color: RUST, tone: (a, b) => step(0.3, 1, a * 0.5 + b * 0.6) }),
});
