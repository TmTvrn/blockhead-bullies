// Practice: the face you are fighting, his level, and how often he lost.
import { IVORY, RED } from '../../../print/ink.js';
import { el, pin, put } from '../../kit/desk.js';
import { makeDigits } from '../../kit/digits.js';
import { cutout } from '../../kit/marks.js';
import { hop } from '../../kit/motion.js';
import { during, ribbon } from '../parts.js';

const BROW = [[0, 0], [17, 10], [34, 0], [34, 12], [17, 22], [0, 12]];

export const spar = during('spar', ({ right, art, animate }, { foe, tier }) => {
  const box = el('div', 'arena gathered', right);
  put(ribbon(340, 130, [[34, 4], [322, -6], [340, 58], [316, 122], [70, 130], [0, 60]], 69), -340, 0, box, { rot: 2 });
  pin(art.foe(foe, 'ready', 'thumb'), 100, 96, 190, el('div', 'rival', box), { rot: 4 });
  const wins = put(makeDigits({ h: 64, chars: 2, fill: IVORY, worn: 0.3 }), -198, 30, box, { z: 2 });
  for (let i = 0; i < tier; i++) put(cutout(34, 22, BROW, RED), -60, 78 - i * 22, box, { z: 2 });
  return {
    box,
    fits: (m) => m.foe === foe && m.tier === tier,
    update(m) {
      if (wins.set(m.wins) && m.wins) hop(animate, wins, 1.4);
    },
  };
});
