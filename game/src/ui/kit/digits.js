// Numbers that change while you play. Every figure is one block of wood type,
// cut once per style, and a number is set from those blocks when it changes.
import { brush, getGrain, setGrain, sheet, stick } from '../../print/ink.js';
import { word } from '../../print/type.js';
import { put } from './desk.js';

export function makeDigits({ h, chars = 6, right = false, ...style }) {
  const cut = new Map();
  const fine = getGrain();
  const block = (ch) => {
    if (!cut.has(ch)) {
      setGrain(fine);
      cut.set(ch, word(ch, { h, seed: 4 + (ch.charCodeAt(0) % 9), ...style }));
    }
    return cut.get(ch);
  };
  const probe = block('0');
  const c = sheet(probe.W * 1.12 * chars + probe.pad * 2, probe.h);
  c.pad = probe.pad;
  c.lo = probe.lo;
  let was = null;
  // Says whether anything had to be set.
  c.set = (value) => {
    if (value === was) return false;
    was = value;
    const text = String(value).toUpperCase();
    const x = brush(c);
    const blocks = [...text].map((ch) => (ch === ' ' ? { W: h * 0.3 } : block(ch)));
    const gap = h * 0.05;
    const total = blocks.reduce((n, b) => n + b.W + gap, -gap);
    x.clearRect(0, 0, c.w, c.h);
    let X = right ? c.w - c.pad * 2 - total : 0;
    for (const b of blocks) {
      if (b.width) stick(x, b, X, 0);
      X += b.W + gap;
    }
    c.wide = total;
    return true;
  };
  return c;
}

// Numbers that grow to the left all end at the same line.
export const putRight = (c, right, y, parent, more) => put(c, -right - c.w + c.pad * 2, y, parent, more);
