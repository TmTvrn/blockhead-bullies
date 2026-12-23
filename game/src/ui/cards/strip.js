// A name on a torn strip, with a slip of small type stuck to it.
import { DEEP, INK, IVORY, PINK, step } from '../../print/ink.js';
import { dots, piece } from '../../print/paper.js';
import { ORANGE, STONE } from '../../print/tones.js';
import { slip, word } from '../../print/type.js';
import { copy, el, put, seat } from '../kit/desk.js';
import { DROP, SLAM } from '../kit/motion.js';

const { max, min } = Math;

function print(main, h, fill, room) {
  const dark = fill === INK;
  const t = word(main.toUpperCase(), { h, top: [0, -h * 0.07], bot: [0, h * 0.05], fill: IVORY, depth: dark ? [h * 0.05, h * 0.075] : [0, 0], side: STONE, worn: 0.4, seed: main.length + 3, squeeze: 0.84 });
  const k = min(1, (room - h * 1.5) / t.W);
  const w = t.W * k + h * 1.5;
  const s = piece({
    w, h: h * 1.62, pts: [[0, h * 0.2], [w - h * 0.4, -h * 0.06], [w, h * 0.7], [w - h * 0.62, h * 1.5], [h * 0.12, h * 1.64]], sides: 'ctTct', seed: main.length * 3 + 2, fill, amp: 7, core: 12, fold: 0.32,
    paint: dark ? null : (x, a, b) => dots(x, a, b, { pitch: 12, color: fill === PINK ? DEEP : ORANGE, tone: (u) => step(0.4, 1.1, u) * 0.8 }),
  });
  return { s, t, k, w };
}

export function makeStrips({ slate, plan, once, animate }) {
  const strip = (main, h, fill = INK, room = plan().W * 0.86) => once(`strip ${main} ${h} ${fill} ${room | 0}`, () => print(main, h, fill, room));
  return {
    // Prints one ahead of its cue.
    prepare: strip,
    // Between `from` and `to` in the middle, or at `x`. `low` tucks the small
    // type under its beginning.
    place(main, sub, { h = 84, x, y, hold = 1500, fill, low, from = 0, to = plan().W }) {
      slate.wipe();
      const { s, t, k, w } = strip(main, h, fill, (to - from) * (from ? 1 : 0.86));
      const X = x ?? (from + to - w) / 2;
      const g = seat(el('div', 'strip', slate.box, sub ? `${main}. ${sub}` : main), X, y);
      g.setAttribute('role', 'status');
      put(copy(s), 0, 0, g);
      const c = put(copy(t), h * 0.5, h * 0.3 + (1 - k) * h * 0.5, g, { z: 2, size: k });
      animate(g, [{ transform: `translateX(${-X - w - 60}px) skewX(-16deg)` }, { transform: 'none' }], { duration: 170, easing: SLAM });
      animate(c, [{ transform: 'scale(1.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { delay: 60, duration: 110, easing: DROP });
      if (sub) {
        const l = put(copy(once(`slip ${sub} ${h}`, () => slip(sub, { h: max(46, h * 0.44) }))), low ? h : w * 0.3, h * 1.44, g, { z: 3, rot: 1.5 });
        animate(l, [{ transform: 'translateX(-300px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { delay: 170, duration: 150, easing: SLAM });
      }
      slate.hold(g, hold);
    },
  };
}
