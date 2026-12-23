// The thumbs get the same stickers as everybody else. The buttons themselves
// belong to input/touch.js and are dressed once somebody touches the glass.
import { drawEmblem } from '../../../print/emblem.js';
import { DEEP, INK, IVORY, PINK } from '../../../print/ink.js';
import { SAND } from '../../../print/tones.js';
import { put } from '../../kit/desk.js';
import { sign } from '../../kit/keys.js';
import { disc } from '../../kit/marks.js';
import { sharpen } from '../../kit/window.js';

const { min } = Math;

function dress(b, sticker) {
  b.querySelector('canvas')?.remove();
  put(sticker, 0, 0, b);
}

const round = (d, seed, paint) => disc(d, d, { fill: IVORY, tone: SAND, seed, paint });

const two = (d) => (x) => {
  x.fillStyle = INK;
  for (const k of [0.32, 0.55]) x.fillRect(d * k, d * 0.3, d * 0.14, d * 0.4);
};

export function thumbs({ S, inset, device }) {
  // Beside his health, or under it when narrow.
  function pause(b) {
    const d = min(60, 104 * S.g * S.u);
    b.style.cssText = S.tall ? `left:${24 * S.u}px;top:${190 * S.g * S.u}px;--d:${d}px` : `left:${(596 * S.g + inset) * S.u}px;top:${22 * S.g * S.u}px;--d:${d}px`;
    dress(b, round(d, 6, two(d)));
  }

  function dressAll() {
    const px = min(innerWidth, innerHeight) / 100;
    // These are measured in pixels, not in units of the board.
    sharpen(1);
    for (const b of document.querySelectorAll('.tap')) {
      const verb = b.dataset.act;
      const d = verb === 'jump' ? min(22 * px, 108) : min(17 * px, 84);
      const mark = (color) => (x) => {
        x.translate(d * 0.21, d * 0.21);
        sign(x, verb, d * 0.58, color);
      };
      if (verb === 'pause') pause(b);
      else if (verb === 'jump') dress(b, disc(d, d, { fill: PINK, tone: DEEP, seed: 6, paint: mark(IVORY) }));
      else dress(b, round(d, 6, mark(INK)));
    }
    const d = 13 * px;
    const knob = document.querySelector('.stick i');
    if (knob) dress(knob, round(d, 3, (x) => drawEmblem(x, d / 2, d * 0.44, d * 0.27)));
  }

  let dressed = false;
  return {
    update() {
      if (dressed || device() !== 'touch') return;
      dressed = true;
      dressAll();
    },
  };
}
