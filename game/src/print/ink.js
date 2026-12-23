// The print shop. The bullies paste posters over everything they own and Pip
// tears through them, so the whole interface is made of paper: inked, worn,
// folded and torn on 2D canvases once, then only moved. Every size here is in
// design units. `grain` is how many real pixels one of them gets.

import { blue, gold, ink, pink, pinkDeep, red } from '../core/palette.js';

const { ceil, min, max } = Math;

export const css = (color) => `#${color.toString(16).padStart(6, '0')}`;
export const INK = css(ink);
export const PAPER = '#fbf5e6';
export const IVORY = '#fff4df';
export const RED = css(red);
export const BLUE = css(blue);
export const GOLD = css(gold);
export const PINK = css(pink);
export const DEEP = css(pinkDeep);

export let grain = 1;
export const setGrain = (k) => (grain = min(2, max(0.75, k)));
export const getGrain = () => grain;

export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const step = (a, b, x) => {
  const u = clamp((x - a) / (b - a));
  return u * u * (3 - 2 * u);
};

export function dice(seed) {
  let a = (seed * 2654435761) >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A canvas measured in design units. It remembers its own size in them.
export function sheet(w, h, k = grain) {
  const c = document.createElement('canvas');
  c.width = ceil(w * k);
  c.height = ceil(h * k);
  c.w = w;
  c.h = h;
  c.pad = 0;
  const x = c.getContext('2d');
  x.scale(k, k);
  return c;
}
export const brush = (c) => c.getContext('2d');
export const stick = (x, c, X = 0, Y = 0) => x.drawImage(c, X, Y, c.w, c.h);
