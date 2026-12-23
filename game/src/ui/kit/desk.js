// Where printed sheets become things on the screen. Used by every screen.
import { INK, brush, step } from '../../print/ink.js';
import { dots, piece } from '../../print/paper.js';
import { word } from '../../print/type.js';

export const SLAM = 'cubic-bezier(.2,1.5,.35,1)';
export const DROP = 'cubic-bezier(.1,.9,.2,1)';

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
  c.pad = src.pad;
  brush(c).drawImage(src, 0, 0);
  return c;
}

// Puts a print's middle at x, y, `tall` units high.
export function pin(src, x, y, tall, parent, more = {}) {
  const c = copy(src);
  const size = tall / c.height;
  return put(c, x - (c.width / 2 - c.pad) * size, y - (c.height / 2 - c.pad) * size, parent, { ...more, size });
}

// Animations are extra. Without motion things are simply where they belong.
export const mover = (reduce) => (e, frames, options) => (reduce || !e ? null : e.animate(frames, { fill: 'backwards', ...options }));

// A column of choices. The one in focus stands on a torn slab, twice as big as
// the others, and the rest close up around it.
export function makeColumn(parent, { list, m, ink = INK, slab: paint, onPick, play = () => {}, animate }) {
  const k = m.size;
  const nav = el('nav', 'modes', parent);
  nav.style.cssText = `left:${m.x}px;top:${m.y}px;rotate:${m.tilt ?? -5}deg`;
  const slab = put(piece({
    w: 1400 * k, h: 150 * k, pts: [[0, 26], [1325, -6], [1400, 56], [1310, 150], [0, 160]].map(([a, b]) => [a * k, b * k]), sides: 'ctttc', seed: 33, fill: paint.fill, core: 15, fold: 0.4,
    paint: (x, w, h) => dots(x, w, h, { pitch: 12 * k, color: paint.dots, tone: (a) => step(0.65, 1, a) * 0.9 }),
  }), 0, 0, nav);
  slab.classList.add('slab');
  let at = 0;
  const items = list.map(({ id, name, face, stamp }, i) => {
    const b = el('button', 'mode', nav, name);
    const text = name.toUpperCase();
    const cut = (w) => word(text, {
      w, h: 98 * k, top: [0, -10 * k], bot: [0, 8 * k], fill: paint.ink, depth: paint.flat ? [0, 0] : [6 * k, 8 * k], line: paint.flat ? 0 : 6 * k, seed: 12 + i, worn: 0.35, squeeze: 0.8,
    });
    // Long names are set narrower, so that every one of them fits.
    let hot = cut(null);
    if (hot.W > (m.long ?? 600) * k) hot = cut((m.long ?? 600) * k);
    put(word(text, { h: (m.dent ? 54 : 58) * k, fill: ink, worn: 0.22, seed: 14 + i, squeeze: 0.92 }), (m.dent ?? [40, 74, 104, 46, 124, 70])[i % 6] * k, (m.pitch - 58 * k) / 2, b).classList.add('idle');
    put(hot, 40 * k, 20 * k, b).classList.add('hot');
    let wide = hot.W + 130 * k;
    if (face) {
      pin(face, hot.W + 150 * k, 68 * k, 178 * k, b, { rot: 8 }).classList.add('hot');
      wide += 120 * k;
    }
    if (stamp) put(word(stamp.text, { h: 78 * k, fill: stamp.fill, line: 6 * k, cut: 5 * k, worn: 0.2, seed: 3 }), hot.W + 230 * k, 30 * k, b, { rot: 12, z: 3 }).classList.add('hot');
    b.onclick = () => {
      focus(i);
      onPick(id);
    };
    b.onpointerenter = (e) => e.pointerType === 'mouse' && focus(i);
    b.onfocus = () => focus(i);
    return { b, id, wide };
  });

  function arrange(still) {
    let y = 0;
    items.forEach((it, i) => {
      const on = i === at;
      const h = on ? m.hot : m.pitch;
      it.b.classList.toggle('on', on);
      it.b.style.cssText = `translate:0 ${y}px;height:${h}px;width:${it.wide}px`;
      if (on) {
        slab.style.translate = `${it.wide - 1370 * k}px ${y}px`;
        if (!still) {
          animate(slab, [{ transform: 'translateX(-240px) skewX(-14deg)' }, { transform: 'none' }], { duration: 170, easing: SLAM });
          for (const c of it.b.querySelectorAll('.hot')) animate(c, [{ transform: 'scale(1.5) rotate(-4deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 150, easing: DROP });
        }
      }
      y += h;
    });
  }

  const grab = () => items[at].b.focus({ preventScroll: true });
  function focus(i) {
    const n = (i + items.length) % items.length;
    if (n === at) return;
    at = n;
    arrange();
    play('move');
    grab();
  }
  arrange(true);

  return {
    nav, grab,
    get id() { return items[at].id; },
    start(i) {
      at = Math.max(0, Math.min(items.length - 1, i));
      arrange(true);
    },
    act(name) {
      if (name === 'up' || name === 'left') focus(at - 1);
      else if (name === 'down' || name === 'right') focus(at + 1);
      else if (name === 'ok') onPick(items[at].id);
    },
    flyIn(delay = 0) {
      [slab, ...items.map((it) => it.b)].forEach((e, i) => animate(e, [{ transform: 'translateX(-130%)' }, { transform: 'none' }], { delay: delay + i * 38, duration: 190, easing: SLAM }));
    },
  };
}
