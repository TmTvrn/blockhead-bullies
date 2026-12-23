// A column of choices. The one in focus stands on a torn slab, twice as big as
// the others, and the rest close up around it.
import { INK, clamp, step } from '../../print/ink.js';
import { dots, piece } from '../../print/paper.js';
import { word } from '../../print/type.js';
import { el, pin, put, seat } from './desk.js';
import { scaled } from './marks.js';
import { DROP, SLAM } from './motion.js';

const STAGGER = [40, 74, 104, 46, 124, 70];

// Small and plain, large on the slab, and what comes with the large one.
function printChoice(b, { name, face, stamp }, i, m, ink, slab) {
  const k = m.size;
  const text = name.toUpperCase();
  const cut = (w) => word(text, {
    w, h: 98 * k, top: [0, -10 * k], bot: [0, 8 * k], fill: slab.ink, depth: slab.flat ? [0, 0] : [6 * k, 8 * k], line: slab.flat ? 0 : 6 * k, seed: 12 + i, worn: 0.35, squeeze: 0.8,
  });
  // Long names are set narrower, so that every one of them fits.
  const most = (m.long ?? 600) * k;
  let hot = cut(null);
  if (hot.W > most) hot = cut(most);
  put(word(text, { h: (m.dent ? 54 : 58) * k, fill: ink, worn: 0.22, seed: 14 + i, squeeze: 0.92 }), (m.dent ?? STAGGER)[i % 6] * k, (m.pitch - 58 * k) / 2, b).classList.add('idle');
  put(hot, 40 * k, 20 * k, b).classList.add('hot');
  if (face) pin(face, hot.W + 150 * k, 68 * k, 178 * k, b, { rot: 8 }).classList.add('hot');
  if (stamp) put(word(stamp.text, { h: 78 * k, fill: stamp.fill, line: 6 * k, cut: 5 * k, worn: 0.2, seed: 3 }), hot.W + 230 * k, 30 * k, b, { rot: 12, z: 3 }).classList.add('hot');
  return hot.W + (face ? 250 : 130) * k;
}

export function makeColumn(parent, { list, m, ink = INK, slab: look, onPick, play, animate }) {
  const k = m.size;
  const nav = seat(el('nav', 'modes', parent), m.x, m.y);
  nav.style.rotate = `${m.tilt ?? -5}deg`;
  const slab = put(piece({
    w: 1400 * k, h: 150 * k, pts: scaled([[0, 26], [1325, -6], [1400, 56], [1310, 150], [0, 160]], k), sides: 'ctttc', seed: 33, fill: look.fill, core: 15, fold: 0.4,
    paint: (x, w, h) => dots(x, w, h, { pitch: 12 * k, color: look.dots, tone: (a) => step(0.65, 1, a) * 0.9 }),
  }), 0, 0, nav);
  slab.classList.add('slab');
  let at = 0;
  const items = list.map((choice, i) => {
    const b = el('button', 'mode', nav, choice.name);
    b.onclick = () => {
      focus(i);
      onPick(choice.id);
    };
    b.onpointerenter = (e) => e.pointerType === 'mouse' && focus(i);
    b.onfocus = () => focus(i);
    return { b, id: choice.id, wide: printChoice(b, choice, i, m, ink, look) };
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
    get at() { return at; },
    start(i) {
      at = clamp(i, 0, items.length - 1);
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
