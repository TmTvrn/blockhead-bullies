// A checkpoint: Pip's mark, stamped on the picture and gone.
import { drawEmblem } from '../../../print/emblem.js';
import { el, put, seat } from '../../kit/desk.js';
import { disc } from '../../kit/marks.js';
import { DROP, after } from '../../kit/motion.js';

const SIZE = 190;

export function bell({ S, floor, animate, sharpen }) {
  function stamp() {
    sharpen();
    const box = seat(el('div', 'stamp', floor, 'Checkpoint'), S.W / 2 - (SIZE * S.g) / 2, S.tall ? S.H * 0.62 : S.H - 230 * S.g);
    box.style.scale = S.g;
    box.setAttribute('role', 'status');
    put(disc(SIZE, SIZE * 0.95, { paint: (x) => drawEmblem(x, SIZE / 2, SIZE * 0.42, SIZE * 0.27, { ring: 7 }) }), 0, 0, box);
    animate(box, [{ transform: 'scale(2.6) rotate(20deg)', opacity: 0 }, { transform: 'scale(.94) rotate(-9deg)', opacity: 1, offset: 0.6 }, { transform: 'rotate(-7deg)' }], { duration: 230, easing: DROP });
    setTimeout(() => {
      after(animate(box, [{ transform: 'rotate(-7deg)' }, { transform: 'translateY(-420px) rotate(-26deg)' }], { duration: 240, easing: 'ease-in', fill: 'forwards' }), () => box.remove());
    }, 1000);
  }
  return {
    event(e) {
      if (e.type === 'checkpoint') stamp();
    },
  };
}
