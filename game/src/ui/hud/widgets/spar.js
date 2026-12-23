// Practice: the face you are fighting, his level, and how often he lost.
import { IVORY, RED } from '../../../print/ink.js';
import { el, pin, put } from '../../kit/desk.js';
import { makeDigits } from '../../kit/digits.js';
import { cutout } from '../../kit/marks.js';
import { hop } from '../../kit/motion.js';
import { during, ribbon } from '../parts.js';

const BROW = [[0, 0], [17, 10], [34, 0], [34, 12], [17, 22], [0, 12]];

export const spar = during('spar', ({ right, art, animate }, { foe, tier }) => {
  const box = el('div', 'arena', right);
  put(ribbon(330, 130, [[34, 4], [330, -10], [330, 112], [70, 128], [0, 60]], 69), -310, 0, box, { rot: 2 });
  pin(art.foe(foe, 'ready', 'thumb'), 100, 96, 190, el('div', 'rival', box), { rot: 4 });
  const wins = put(makeDigits({ h: 72, chars: 2, fill: IVORY, worn: 0.3 }), -138, 24, box, { z: 2 });
  for (let i = 0; i < tier; i++) put(cutout(34, 22, BROW, RED), -50, 74 - i * 20, box, { z: 2 });
  return {
    box,
    fits: (m) => m.foe === foe && m.tier === tier,
    update(m) {
      if (wins.set(m.wins) && m.wins) hop(animate, wins, 1.4);
    },
  };
});
