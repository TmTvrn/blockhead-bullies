// Marbles, the three big ones, and the friends who are out.
import { IVORY, brush, sheet } from '../../../print/ink.js';
import { OFF, SAND } from '../../../print/tones.js';
import { copy, el, pin, put, seat } from '../../kit/desk.js';
import { makeDigits } from '../../kit/digits.js';
import { disc, marble } from '../../kit/marks.js';
import { hop } from '../../kit/motion.js';
import { ribbon } from '../parts.js';

const BIG = 40;

// Where a big one belongs: a ring, waiting.
function ring(d) {
  const c = sheet(d, d);
  const x = brush(c);
  x.strokeStyle = OFF;
  x.lineWidth = 5;
  x.beginPath();
  x.arc(d / 2, d / 2, d / 2 - 4, 0, Math.PI * 2);
  x.stroke();
  return c;
}

function printShooters(box) {
  const empty = ring(BIG);
  const full = marble(BIG);
  return [0, 1, 2].map((i) => {
    const s = seat(el('i', 'slot', box), -206 + i * 52, 83 - i * 2, BIG, BIG);
    put(copy(empty), 0, 0, s).classList.add('shut');
    put(copy(full), 0, 0, s).classList.add('free');
    return s;
  });
}

export function loot({ spots, right, corner, art, animate }) {
  const box = el('div', 'loot gathered', right);
  put(ribbon(270, 134, [[32, 4], [256, -6], [270, 60], [246, 128], [66, 134], [0, 68]], 63), -270, 0, box, { rot: 2 });
  const ball = put(marble(62), -232, 12, box, { z: 2 });
  const count = put(makeDigits({ h: 54, chars: 3, fill: IVORY, worn: 0.3 }), -162, 18, box, { z: 2 });
  const shooters = printShooters(box);
  const friend = el('div', 'friend gathered', corner(spots.friend));
  put(disc(88, 82, { fill: IVORY, tone: SAND, seed: 8 }), 12, 20, friend);
  pin(art.hum(0), 58, 60, 138, friend, { z: 2 });
  const out = put(makeDigits({ h: 54, chars: 2, fill: IVORY, line: 6, worn: 0.2 }), 114, 36, friend, { z: 3 });

  let kind;
  let marbles;
  let freed;
  const got = [];

  return {
    update(s) {
      if (s.mode?.kind !== kind) {
        kind = s.mode?.kind;
        // The yard counts other things, and a rescue shows everybody it needs.
        const yard = kind === 'arena' || kind === 'spar';
        box.hidden = yard;
        friend.hidden = yard || kind === 'rescue';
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
