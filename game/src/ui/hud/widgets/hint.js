// The move as a picture, the button under it, one word at most.
import { GOLD, step } from '../../../print/ink.js';
import { dots, piece } from '../../../print/paper.js';
import { AMBER } from '../../../print/tones.js';
import { slip } from '../../../print/type.js';
import { el, pin, put, seat } from '../../kit/desk.js';
import { glyphs, key } from '../../kit/keys.js';
import { SLAM, after } from '../../kit/motion.js';

export function hint({ S, floor, art, animate, device, sharpen }) {
  const box = el('div', 'hint', floor);
  box.setAttribute('role', 'status');
  box.setAttribute('aria-live', 'polite');
  let now = null;
  let on = '';

  function draw() {
    on = device();
    const { action, text } = now;
    const { keys, hold } = glyphs(action, on);
    const g = S.tall ? 1 : S.g;
    sharpen(g);
    box.replaceChildren();
    if (on === 'touch' || S.tall) seat(box, 20 * g, (S.tall ? 310 : 196) * S.g).style.scale = g * 0.86;
    else seat(box, 34 * g, S.H - 330 * g).style.scale = g;
    put(piece({
      w: 270, h: 236, pts: [[8, 14], [262, -4], [270, 226], [0, 240]], sides: 'ctct', seed: 80 + action.length, fill: GOLD, core: 8, fold: 0.34,
      paint: (x, w, h) => dots(x, w, h, { pitch: 12, color: AMBER, tone: (u, v) => step(0.35, 1.2, v + u * 0.2) * 0.85 }),
    }), 0, 0, box, { rot: -3 });
    pin(art.pip(action === 'release' ? 'sling' : action, 'hint'), 134, 112, 262, box, { z: 2 });
    keys.forEach((k, i) => {
      const c = key(k, 76, on);
      c.style.left = `${150 + i * 84}px`;
      c.style.top = '168px';
      c.classList.toggle('hold', hold);
      box.appendChild(c);
    });
    put(slip(text, { h: 48, seed: 45 }), 4, keys.length ? 262 : 222, box, { rot: -2, z: 3 });
    box.setAttribute('aria-label', text);
  }

  return {
    update() {
      if (now && device() !== on) draw();
    },
    hint(asked) {
      if (asked ? now?.action === asked.action && now.text === asked.text : !now) return;
      now = asked;
      if (asked) {
        draw();
        animate(box, [{ transform: 'translateX(-520px) rotate(-12deg)' }, { transform: 'none' }], { duration: 210, easing: SLAM });
        return;
      }
      after(animate(box, [{ transform: 'none' }, { transform: 'translate(-60px,520px) rotate(-24deg)' }], { duration: 260, easing: 'ease-in' }), () => {
        if (!now) box.replaceChildren();
      });
    },
  };
}
