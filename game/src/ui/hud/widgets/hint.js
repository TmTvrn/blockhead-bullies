// The move as a picture, the button under it, one word at most.
import { atLeast } from '../../../core/space.js';
import { GOLD, step } from '../../../print/ink.js';
import { dots, piece } from '../../../print/paper.js';
import { AMBER } from '../../../print/tones.js';
import { slip, slipHeight } from '../../../print/type.js';
import { el, pin, put, seat } from '../../kit/desk.js';
import { glyphs, keyRow } from '../../kit/keys.js';
import { SLAM, after } from '../../kit/motion.js';
import { HINT, hintSpot } from '../../cards/lanes.js';

const { max } = Math;
// What a key is high at least, in pixels: as large as what is pressed.
const KEY = 40;

export function hint({ S, floor, art, animate, device, sharpen }) {
  const box = el('div', 'hint', floor);
  box.setAttribute('role', 'status');
  box.setAttribute('aria-live', 'polite');
  let mode = null;
  let now = null;
  let on = '';

  function draw() {
    on = device();
    const { action, text } = now;
    const { x: left, y, s } = hintSpot(S, on === 'touch', mode?.kind, mode?.need);
    const u = S.u * s;
    sharpen(s);
    box.replaceChildren();
    seat(box, left, y).style.scale = s;
    put(piece({
      w: HINT.w, h: HINT.h, pts: [[8, 14], [262, -4], [270, 226], [0, 240]], sides: 'ctct', seed: 80 + action.length, fill: GOLD, core: 8, fold: 0.34,
      paint: (x, w, h) => dots(x, w, h, { pitch: 12, color: AMBER, tone: (a, b) => step(0.35, 1.2, b + a * 0.2) * 0.85 }),
    }), 0, 0, box, { rot: -3 });
    pin(art.pip(action === 'release' ? 'sling' : action, 'hint'), 134, 108, 290, box, { z: 2 });
    // The keys hang over the corner of the sheet, clear of what he does.
    const keys = keyRow(glyphs(action, on), atLeast(76, KEY, u), on, { u });
    seat(keys, max(150, HINT.w - keys.W * 0.5), HINT.words - keys.H - 4, keys.W, keys.H);
    box.appendChild(keys);
    put(slip(text, { h: slipHeight(48, u), seed: 45 }), 4, keys.W ? HINT.words : 222, box, { rot: -2, z: 3 });
    box.setAttribute('aria-label', text);
  }

  return {
    update(view) {
      mode = view.mode;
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
