// The yard: how many points, and one tick per round, struck through as they
// fall.
import { IVORY, PINK } from '../../../print/ink.js';
import { copy, el, put, seat } from '../../kit/desk.js';
import { makeDigits, putRight } from '../../kit/digits.js';
import { cutout } from '../../kit/marks.js';
import { hop } from '../../kit/motion.js';
import { during, ribbon } from '../parts.js';

function printRounds(box, n) {
  const w = Math.min(30, 290 / n - 6);
  const tick = (fill) => cutout(w, 28, [[4, 0], [w, 0], [w - 4, 28], [0, 28]], fill);
  const shut = tick('#4a4560');
  const free = tick(PINK);
  return Array.from({ length: n }, (_, i) => {
    const s = seat(el('i', 'round', box), -326 + i * (w + 6), 96 - i * 0.5, w, 28);
    put(copy(shut), 0, 0, s).classList.add('shut');
    put(copy(free), 0, 0, s).classList.add('free');
    return s;
  });
}

export const arena = during('arena', ({ right, animate }, { rounds }) => {
  const box = el('div', 'arena', right);
  put(ribbon(420, 150, [[34, 4], [420, -10], [420, 128], [70, 146], [0, 70]], 68), -400, -6, box, { rot: 2 });
  const score = putRight(makeDigits({ h: 60, chars: 6, right: true, fill: IVORY, worn: 0.3 }), 26, 18, box, { z: 2, rot: 1.5 });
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
