// The streak. In the yard it is what everything is multiplied by.
import { DEEP, PINK } from '../../../print/ink.js';
import { put } from '../../kit/desk.js';
import { makeDigits, putRight } from '../../kit/digits.js';
import { DROP, after } from '../../kit/motion.js';
import { spotsOf } from '../taken.js';

const STYLE = { h: 104, chars: 3, fill: PINK, side: DEEP, depth: [7, 10], line: 8, cut: 6, worn: 0.3 };

export function streak({ S, touch, corner, animate, sharpen }) {
  let times = null;
  let kind = null;
  let n = 0;
  let calm = -1;

  // It grows away from the edge it hangs at.
  function print(mode) {
    const spot = spotsOf(S, touch, mode?.kind, mode?.need).streak;
    const box = corner(spot);
    times?.parentNode.remove();
    sharpen();
    times = spot.onRight ? putRight(makeDigits({ ...STYLE, right: true }), 12, 18, box, { rot: -9 }) : put(makeDigits(STYLE), 0, 18, box, { rot: -9 });
    times.classList.add('times');
  }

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
      if (!times || mode?.kind !== kind) {
        kind = mode?.kind;
        print(mode);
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
