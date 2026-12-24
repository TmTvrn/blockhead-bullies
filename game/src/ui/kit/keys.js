// Buttons: which one a move is on, and what it looks like in print.
import { GAP, READ, atLeast } from '../../core/space.js';
import { DEEP, INK, IVORY, PINK } from '../../print/ink.js';
import { piece, trace } from '../../print/paper.js';
import { STONE } from '../../print/tones.js';
import { word } from '../../print/type.js';
import { el, put, seat } from './desk.js';
import { disc } from './marks.js';

const { PI } = Math;
const VERB = { jump: 'jump', bounce: 'jump', handup: 'jump', punch: 'hand', grab: 'hand', sling: 'hand', clap: 'clap' };
export const CAPS = { keys: { jump: 'Space', hand: 'V', clap: 'X' }, pad: { jump: 'A', hand: 'X', clap: 'RB' } };

// The lettering on a key, and how thick the key is, for one that is 1 high.
const LETTER = 0.52;
const THICK = 1.18;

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
  const t = word(cap, { h: h * LETTER, fill: IVORY, worn: 0.2 });
  put(t, (d - t.W) / 2, h * 0.28, box, { z: 2 });
  return box;
}

// A key, a pad button or a touch sticker, for a prompt.
export function key(k, h, device) {
  if (k.pic || device === 'pad') return button(k, h);
  // A whole word on a key is set narrow, or the key is as wide as three.
  const long = k.cap.length > 1;
  const t = word(k.cap.toUpperCase(), { h: h * LETTER, fill: INK, worn: 0.25, squeeze: long ? 0.8 : 1 });
  const w = Math.max(h, t.W + h * (long ? 0.4 : 0.6));
  const slab = (hh, fill, shadow) => piece({ w, h: hh, pts: [[3, 2], [w - 2, 0], [w, hh], [0, hh + 1]], sides: 'c', seed: 82, fill, shadow, pad: 16, fold: 0.2, core: 0 });
  const box = seat(el('i', 'key'), 0, 0, w, h * THICK);
  put(slab(h * THICK, STONE, [4, 6, 3, 0.5]), 0, 0, box);
  const top = el('b', '', box);
  put(slab(h, IVORY, null), 0, 0, top);
  put(t, (w - t.W) / 2, h * 0.22, top, { z: 2 });
  return box;
}

// A small round on the corner of a key: press it twice.
function twice(h) {
  const d = h * 1.2;
  const box = seat(el('i', 'key'), 0, 0, d, d);
  put(disc(d), 0, 0, box);
  const t = word('2X', { h: h * LETTER, fill: IVORY, worn: 0, squeeze: 0.75 });
  put(t, (d - t.W) / 2, h * 0.34, box, { z: 2 });
  return box;
}

// The same small round for a key that stays down: a button under a ring that is
// filling up. It stands still and needs no word.
function held(h) {
  const d = h * 1.2;
  const box = seat(el('i', 'key held'), 0, 0, d, d);
  put(disc(d, d, {
    seed: 6, paint(x) {
      x.scale(d / 100, d / 100);
      x.fillStyle = x.strokeStyle = IVORY;
      x.beginPath();
      x.arc(50, 50, 12, 0, PI * 2);
      x.fill();
      x.lineWidth = 11;
      x.beginPath();
      x.arc(50, 50, 28, -PI / 2, PI);
      x.stroke();
    },
  }), 0, 0, box);
  return box;
}

// What `glyphs` says, side by side on one base line, `h` units high or as high
// as it takes to read the letters. A unit is `u` pixels. Two keys that need
// more than `most` become one with a 2X on it. `W` and `H` on the box are what
// it takes up.
export function keyRow({ keys, hold }, h, device, { u = 1, most = Infinity } = {}) {
  const high = atLeast(h, READ / LETTER, u);
  const H = high * THICK;
  const box = el('i', 'keys');
  const wide = (all) => all.reduce((w, c) => w + parseFloat(c.style.width) + GAP.tight, -GAP.tight);
  let all = keys.map((k) => key(k, high, device));
  const again = all.length > 1 && wide(all) > most;
  if (again) all = all.slice(0, 1);
  let x = 0;
  for (const c of all) {
    c.style.left = `${x}px`;
    c.style.top = `${H - parseFloat(c.style.height)}px`;
    c.classList.toggle('hold', hold);
    box.appendChild(c);
    x += parseFloat(c.style.width) + GAP.tight;
  }
  const W = all.length ? wide(all) : 0;
  if (again || hold) {
    const b = hold ? held(high) : twice(high);
    b.style.left = `${W - high * 0.4}px`;
    b.style.top = `${-high * 0.75}px`;
    b.style.zIndex = 3;
    box.appendChild(b);
  }
  box.style.width = `${W}px`;
  box.style.height = `${H}px`;
  return Object.assign(box, { W, H });
}
