// Buttons: which one a move is on, and what it looks like in print.
import { DEEP, INK, IVORY, PINK } from '../../print/ink.js';
import { piece, trace } from '../../print/paper.js';
import { STONE } from '../../print/tones.js';
import { word } from '../../print/type.js';
import { el, put, seat } from './desk.js';
import { disc } from './marks.js';

const VERB = { jump: 'jump', bounce: 'jump', handup: 'jump', punch: 'hand', grab: 'hand', sling: 'hand', clap: 'clap' };
const CAPS = { keys: { jump: 'Space', hand: 'V', clap: 'X' }, pad: { jump: 'A', hand: 'X', clap: 'RB' } };

// What to press for a move, on whatever he plays with.
export function glyphs(action, device) {
  if (action === 'release') return { keys: [], hold: false };
  const verb = VERB[action] ?? 'jump';
  const one = device === 'touch' ? { pic: verb } : { cap: CAPS[device][verb] };
  return { keys: action === 'handup' ? [one, one] : [one], hold: action === 'sling' };
}

// What a thumb sees: the same signs on the buttons and in the prompts.
export function sign(x, verb, s, color = IVORY) {
  x.save();
  x.scale(s / 100, s / 100);
  x.fillStyle = color;
  const mitt = (dx, dy, k, flip = 1) => {
    x.save();
    x.translate(dx, dy);
    x.scale(k * flip, k);
    x.beginPath();
    x.moveTo(-26, 34);
    x.bezierCurveTo(-44, 26, -48, 0, -36, -6);
    x.bezierCurveTo(-30, -9, -25, -5, -24, 0);
    x.bezierCurveTo(-26, -40, 34, -44, 36, -4);
    x.lineTo(34, 18);
    x.bezierCurveTo(32, 32, 20, 36, 14, 36);
    x.closePath();
    x.fill();
    x.restore();
  };
  if (verb === 'jump') {
    trace(x, [[50, 8], [88, 50], [66, 50], [66, 88], [34, 88], [34, 50], [12, 50]]);
    x.fill();
  } else if (verb === 'hand') mitt(52, 52, 1.05);
  else {
    mitt(26, 58, 0.62);
    mitt(74, 58, 0.62, -1);
    for (const [a, b] of [[50, 6], [32, 12], [68, 12]]) {
      trace(x, [[a - 4, b], [a + 4, b], [50 + (a - 50) * 0.5 + 2, 28], [50 + (a - 50) * 0.5 - 2, 28]]);
      x.fill();
    }
  }
  x.restore();
}

// A round one: a pad button, or what a thumb would press.
function button({ cap, pic }, h) {
  const d = h * 1.1;
  const box = seat(el('i', 'key'), 0, 0, d, d);
  put(disc(d, d, {
    fill: pic ? PINK : INK, tone: pic ? DEEP : null, seed: 5, paint(x) {
      if (!pic) return;
      x.translate(h * 0.2, h * 0.2);
      sign(x, pic, h * 0.7);
    },
  }), 0, 0, box);
  if (pic) return box;
  const t = word(cap, { h: h * 0.52, fill: IVORY, worn: 0.2 });
  put(t, (d - t.W) / 2, h * 0.28, box, { z: 2 });
  return box;
}

// A key, a pad button or a touch sticker, for a prompt.
export function key(k, h, device) {
  if (k.pic || device === 'pad') return button(k, h);
  const t = word(k.cap.toUpperCase(), { h: h * 0.52, fill: INK, worn: 0.25 });
  const w = Math.max(h, t.W + h * 0.6);
  const slab = (hh, fill, shadow) => piece({ w, h: hh, pts: [[3, 2], [w - 2, 0], [w, hh], [0, hh + 1]], sides: 'c', seed: 82, fill, shadow, pad: 16, fold: 0.2, core: 0 });
  const box = seat(el('i', 'key'), 0, 0, w, h * 1.18);
  put(slab(h * 1.18, STONE, [4, 6, 3, 0.5]), 0, 0, box);
  const top = el('b', '', box);
  put(slab(h, IVORY, null), 0, 0, top);
  put(t, (w - t.W) / 2, h * 0.22, top, { z: 2 });
  return box;
}
