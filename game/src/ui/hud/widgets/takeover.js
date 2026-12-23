// Take over: small, in the corner, always there while he plays himself.
import { DEEP, PINK, step } from '../../../print/ink.js';
import { dots, piece } from '../../../print/paper.js';
import { word } from '../../../print/type.js';
import { makeMenuKeys } from '../../input/menuKeys.js';
import { el, put } from '../../kit/desk.js';
import { key } from '../../kit/keys.js';

const CAP = { keys: { cap: 'Enter' }, pad: { cap: 'A' }, touch: { pic: 'hand' } };
// The press that started all this must not end it.
const QUIET = 900;

export function takeover({ S, floor, cards, device, sharpen, busy, onTakeover }) {
  const b = el('button', 'again takeover', floor, 'Take over');
  const g = S.tall ? 1.5 : S.g;
  b.style.cssText = `right:${S.W - S.room.right}px;bottom:${S.H - S.room.bottom}px;width:300px;height:92px;scale:${g}`;
  put(piece({
    w: 300, h: 92, pts: [[0, 12], [292, -4], [300, 80], [10, 94]], sides: 'tctc', seed: 24, fill: PINK, core: 9, fold: 0.3, shadow: [5, 8, 6, 0.5],
    paint: (x, w, h) => dots(x, w, h, { pitch: 10, color: DEEP, tone: (u, v) => step(0.4, 1.2, u * 0.6 + v * 0.5) }),
  }), 0, 0, b, { rot: -2 });
  put(word('PLAY', { h: 46, w: 138, worn: 0.25 }), 26, 24, b, { rot: -2, z: 2 });
  const cap = el('span', 'cap', b);
  b.onclick = onTakeover;

  // Nobody reads the pad while he plays himself, so this does.
  const pad = makeMenuKeys();
  pad.settle();
  const awake = performance.now() + QUIET;
  let on = '';
  let away = false;

  return {
    update() {
      const playing = document.body.classList.contains('watching');
      const gone = !playing || cards.reel.ended;
      if (gone !== away) b.hidden = away = gone;
      if (!playing) return;
      if (device() !== on) {
        on = device();
        sharpen();
        cap.replaceChildren(key(CAP[on], 50, on));
      }
      if (!busy() && performance.now() > awake && pad.read().includes('ok')) onTakeover();
    },
  };
}
