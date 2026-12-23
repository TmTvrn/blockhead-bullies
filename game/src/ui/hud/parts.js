// What several widgets are made of.
import { INK } from '../../print/ink.js';
import { piece } from '../../print/paper.js';

// The dark strip of paper that figures and stripes stand on.
export const ribbon = (w, h, pts, seed, sides = 'tcctT') => piece({ w, h, pts, sides, seed, fill: INK, core: 9, fold: 0.3, shadow: [5, 9, 7, 0.5] });

// A widget that is there while one kind of rules is on. `print(desk, mode)`
// hands back { box, update(mode), fits(mode) }: once it does not fit, another
// one is printed.
export const during = (kind, print) => (desk) => {
  let now = null;
  return {
    update({ mode }) {
      const on = mode?.kind === kind;
      if (now && !(on && (now.fits?.(mode) ?? true))) {
        now.box.remove();
        now = null;
      }
      if (!on) return;
      if (!now) {
        desk.sharpen();
        now = print(desk, mode);
      }
      now.update(mode);
    },
  };
};
