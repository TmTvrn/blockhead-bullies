// The thumbs get the same stickers as everybody else. The buttons themselves
// belong to input/touch.js and are dressed once somebody touches the glass.
import { drawEmblem } from '../../../print/emblem.js';
import { DEEP, INK, IVORY, PINK } from '../../../print/ink.js';
import { SAND } from '../../../print/tones.js';
import { put, seat } from '../../kit/desk.js';
import { sign } from '../../kit/keys.js';
import { disc } from '../../kit/marks.js';
import { sharpen } from '../../kit/window.js';

const { min } = Math;

// How far the ring round a pressed button sticks out, in pixels. The thumb hides
// the button itself.
const RING = 14;

const round = (d, seed, paint) => disc(d, d, { fill: IVORY, tone: SAND, seed, paint });

const two = (d) => (x) => {
  x.fillStyle = INK;
  for (const k of [0.32, 0.55]) x.fillRect(d * k, d * 0.3, d * 0.14, d * 0.4);
};

const mark = (verb, d, color) => (x) => {
  x.translate(d * 0.21, d * 0.21);
  sign(x, verb, d * 0.58, color);
};

function printButton(verb, d) {
  if (verb === 'pause') return round(d, 6, two(d));
  if (verb === 'jump') return disc(d, d, { fill: PINK, tone: DEEP, seed: 6, paint: mark(verb, d, IVORY) });
  return round(d, 6, mark(verb, d, INK));
}

function printRing(verb, d) {
  const wide = d + RING * 2;
  return disc(wide, wide, verb === 'jump' ? { fill: IVORY, tone: SAND, seed: 9 } : { seed: 9 });
}

export function thumbs({ S, touch, spots }) {
  function dress(b) {
    const { act } = b.dataset;
    const { x, y, w } = act === 'pause' ? spots.pause : spots.thumbs[act];
    const d = w * S.u;
    seat(b, x * S.u, y * S.u, d, d);
    b.replaceChildren();
    put(printRing(act, d), -RING, -RING, b, { z: 0 }).classList.add('ring');
    put(printButton(act, d), 0, 0, b);
  }

  function dressAll() {
    // These are measured in pixels, not in units of the board.
    sharpen(1);
    for (const b of document.querySelectorAll('.tap')) dress(b);
    const d = 0.13 * min(innerWidth, innerHeight);
    const knob = document.querySelector('.stick i');
    if (!knob) return;
    knob.replaceChildren();
    put(round(d, 3, (x) => drawEmblem(x, d / 2, d * 0.44, d * 0.27)), 0, 0, knob);
  }

  // The HUD prints everything again once a thumb arrives.
  let dressed = !touch;
  return {
    update() {
      if (dressed) return;
      dressed = true;
      dressAll();
    },
  };
}
