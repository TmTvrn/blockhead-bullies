// Where printed sheets become things on the screen. Used by every screen.
import { brush } from '../../print/ink.js';

export function el(tag, cls, parent, label) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (tag === 'button') e.type = 'button';
  if (label) e.setAttribute('aria-label', label);
  parent?.appendChild(e);
  return e;
}

// `x, y` is where the paper itself starts, whatever its margin.
export function put(c, x, y, parent, { rot = 0, z = 1, size = 1 } = {}) {
  const pad = (c.pad || 0) * size;
  c.style.cssText = `left:${x - pad}px;top:${y - pad + (c.lo || 0) * size}px;width:${(c.w || c.width) * size}px;height:${(c.h || c.height) * size}px;rotate:${rot}deg;z-index:${z}`;
  parent.appendChild(c);
  return c;
}

// Prints are shared, so every place that shows one gets its own copy.
export function copy(src) {
  const c = document.createElement('canvas');
  c.width = src.width;
  c.height = src.height;
  for (const k of ['pad', 'lo', 'w', 'h', 'W']) c[k] = src[k];
  brush(c).drawImage(src, 0, 0);
  return c;
}

// Puts a print's middle at x, y, `tall` units high.
export function pin(src, x, y, tall, parent, more = {}) {
  const c = copy(src);
  const [w, h, pad] = [c.w || c.width, c.h || c.height, c.pad || 0];
  const size = tall / h;
  return put(c, x - (w / 2 - pad) * size, y - (h / 2 - pad) * size - (c.lo || 0) * size, parent, { ...more, size });
}

// A box for sheets, or something to press. Without a size it is as large as
// what lies in it.
export function seat(e, x, y, w, h, more = '') {
  e.style.cssText = `left:${x}px;top:${y}px${w === undefined ? '' : `;width:${w}px;height:${h}px`}${more && `;${more}`}`;
  return e;
}
