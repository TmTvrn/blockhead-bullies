// Marbles, the three big ones, and the friends who are out.
import { IVORY } from '../../../print/ink.js';
import { SAND } from '../../../print/tones.js';
import { copy, el, pin, put, seat } from '../../kit/desk.js';
import { makeDigits } from '../../kit/digits.js';
import { disc, marble } from '../../kit/marks.js';
import { hop } from '../../kit/motion.js';
import { ribbon } from '../parts.js';

function printShooters(box) {
  const empty = marble(54, false);
  const full = marble(54);
  return [0, 1, 2].map((i) => {
    const s = seat(el('i', 'slot', box), -246 + i * 64, 104 - i * 2, 54, 54);
    put(copy(empty), 0, 0, s).classList.add('shut');
    put(copy(full), 0, 0, s).classList.add('free');
    return s;
  });
}

export function loot({ right, art, animate }) {
  const box = el('div', 'loot', right);
  put(ribbon(360, 200, [[40, 6], [360, -10], [360, 170], [96, 176], [0, 96]], 63), -300, -6, box, { rot: 2 });
  const ball = put(marble(70), -270, 16, box, { z: 2 });
  const count = put(makeDigits({ h: 54, chars: 3, fill: IVORY, worn: 0.3 }), -188, 24, box, { z: 2 });
  const shooters = printShooters(box);
  const friend = el('div', 'friend', box);
  put(disc(104, 96, { fill: IVORY, tone: SAND, seed: 8 }), -236, 180, friend);
  pin(art.hum(0), -184, 226, 176, friend, { z: 2 });
  const out = put(makeDigits({ h: 54, chars: 2, fill: IVORY, line: 6, worn: 0.2 }), -124, 206, friend, { z: 3 });

  let kind;
  let marbles;
  let freed;
  const got = [];

  return {
    update(s) {
      if (s.mode?.kind !== kind) {
        kind = s.mode?.kind;
        // The yard counts other things, and a rescue shows everybody it needs.
        box.hidden = kind === 'arena' || kind === 'spar';
        friend.hidden = kind === 'rescue';
      }
      const n = s.marbles ?? 0;
      if (count.set(n) && n > marbles) hop(animate, ball, 1.22);
      marbles = n;
      for (let i = 0; i < 3; i++) {
        const has = !!s.shooters?.[i];
        if (has === got[i]) continue;
        shooters[i].classList.toggle('out', has);
        if (got[i] === false) hop(animate, shooters[i], 2);
        got[i] = has;
      }
      const free = s.freed || 0;
      if (out.set(free) && free > freed) hop(animate, friend, 1.25);
      freed = free;
    },
  };
}
