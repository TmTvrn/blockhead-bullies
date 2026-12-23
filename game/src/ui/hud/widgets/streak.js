// The streak. In the yard it is what everything is multiplied by.
import { DEEP, PINK } from '../../../print/ink.js';
import { makeDigits, putRight } from '../../kit/digits.js';
import { DROP, after } from '../../kit/motion.js';

export function streak({ S, right, animate, device }) {
  const times = putRight(makeDigits({ h: 104, chars: 3, right: true, fill: PINK, side: DEEP, depth: [7, 10], line: 8, cut: 6, worn: 0.3 }), 40, 320, right, { rot: -9, z: 4 });
  times.classList.add('times');
  let kind = null;
  let n = 0;
  let calm = -1;

  // A phone on its side has a thumb button where the streak would be.
  const spot = () => (kind === 'arena' ? '0 -130px' : device() === 'touch' && !S.tall ? '-250px -140px' : '');

  function set(next) {
    n = next;
    if (n) {
      times.set(kind === 'arena' ? `×${n}` : n);
      times.style.visibility = 'visible';
      animate(times, [{ transform: 'scale(1.7) rotate(-10deg)' }, { transform: 'scale(.94)', offset: 0.6 }, { transform: 'none' }], { duration: 170, easing: DROP });
    } else {
      after(animate(times, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(260px) rotate(40deg)', opacity: 0 }], { duration: 320, easing: 'ease-in' }), () => {
        if (!n) times.style.visibility = 'hidden';
      });
    }
  }

  return {
    update({ mode, combo }) {
      if (mode?.kind !== kind) {
        kind = mode?.kind;
        times.style.translate = spot();
      }
      const yard = kind === 'arena';
      const next = yard ? (mode.times > 1 ? mode.times : 0) : combo >= 3 ? combo : 0;
      if (next !== n) set(next);
      if (!yard) return;
      const step = Math.round(mode.calm * 24);
      if (step === calm) return;
      calm = step;
      times.style.opacity = 0.45 + 0.55 * mode.calm;
    },
  };
}
