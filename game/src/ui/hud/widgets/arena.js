// The yard: how many points, and one tick per round, struck through as they
// fall.
import { IVORY, PINK, brush } from '../../../print/ink.js';
import { OFF } from '../../../print/tones.js';
import { copy, el, put, seat } from '../../kit/desk.js';
import { makeDigits, putRight } from '../../kit/digits.js';
import { cutout } from '../../kit/marks.js';
import { hop } from '../../kit/motion.js';
import { during, ribbon } from '../parts.js';

// Leaves only the rim of a tick.
function rim(c, w) {
  brush(c).clearRect(6, 5, w - 12, 18);
  return c;
}

function printRounds(box, n) {
  const w = Math.min(30, 270 / n - 6);
  const tick = (fill) => cutout(w, 28, [[4, 0], [w, 0], [w - 4, 28], [0, 28]], fill);
  const shut = rim(tick(OFF), w);
  const free = tick(PINK);
  return Array.from({ length: n }, (_, i) => {
    const s = seat(el('i', 'round', box), -302 + i * (w + 6), 92 - i * 0.5, w, 28);
    put(copy(shut), 0, 0, s).classList.add('shut');
    put(copy(free), 0, 0, s).classList.add('free');
    return s;
  });
}

export const arena = during('arena', ({ right, animate }, { rounds }) => {
  const box = el('div', 'arena gathered', right);
  put(ribbon(340, 134, [[34, 4], [324, -6], [340, 62], [318, 126], [60, 134], [0, 66]], 68), -340, 0, box, { rot: 2 });
  const score = putRight(makeDigits({ h: 48, chars: 6, right: true, fill: IVORY, worn: 0.3 }), 32, 22, box, { z: 2, rot: 1.5 });
  const ticks = printRounds(box, rounds);
  let fallen = -1;
  return {
    box,
    update(m) {
      if (score.set(m.score) && m.score) hop(animate, score, 1.14);
      const n = m.round - (m.phase === 'clear' ? 0 : 1);
      if (n === fallen) return;
      fallen = n;
      ticks.forEach((t, i) => t.classList.toggle('out', i < n));
    },
  };
});
