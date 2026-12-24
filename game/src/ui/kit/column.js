// A column of choices. The one in focus stands on a torn slab, twice as big as
// the others, and the rest close up around it. How high the rows are comes from
// print/columnPlan.js. Round buttons elsewhere on the page can belong to it too.
import { GAP } from '../../core/space.js';
import { INK, clamp, step } from '../../print/ink.js';
import { dots, piece } from '../../print/paper.js';
import { word } from '../../print/type.js';
import { el, pin, put, seat } from './desk.js';
import { scaled } from './marks.js';
import { DROP, SLAM } from './motion.js';

// How far each row is pushed in. Enough to look thrown down, little enough for
// the eye to run along it.
const STAGGER = [24, 46, 34, 54, 28, 42];
const LETTERS = 58;

// Where a direction leads from `at`: up and down the rows, and round to them
// again through the buttons after them. `row` is the last row he was on.
export function follow(at, name, rows, more, row = rows - 1) {
  const all = rows + more;
  const on = at < rows;
  if (more && on && name === 'right') return rows;
  if (at === rows && (name === 'left' || name === 'up')) return row;
  return (at + (name === 'up' || name === 'left' ? -1 : 1) + all) % all;
}

// Small and plain with its picture first, large on the slab, and what comes
// with the large one.
function printChoice(b, { name, face, stamp }, i, m, ink, slab) {
  const k = m.size;
  const text = name.toUpperCase();
  const show = (cls, c) => c.classList.add(cls);
  const cut = (w) => word(text, {
    w, h: 98 * k, top: [0, -10 * k], bot: [0, 8 * k], fill: slab.ink, depth: slab.flat ? [0, 0] : [6 * k, 8 * k], line: slab.flat ? 0 : 6 * k, seed: 12 + i, worn: slab.flat ? 0.15 : 0.35, squeeze: 0.8,
  });
  // Long names are set narrower, so that every one of them fits.
  const most = (m.long ?? 600) * k;
  let hot = cut(null);
  if (hot.W > most) hot = cut(most);
  const x = (m.dent ?? STAGGER)[i % 6] * k;
  const small = word(text, { h: LETTERS * k, fill: ink, worn: 0.22, seed: 14 + i, squeeze: 0.92 });
  if (face) show('idle', pin(face, x + 40 * k, m.pitch / 2, 84 * k, b));
  show('idle', put(small, x + (face ? 90 * k : 0), (m.pitch - LETTERS * k) / 2, b));
  show('hot', put(hot, 40 * k, 20 * k, b));
  if (face) show('hot', pin(face, hot.W + 150 * k, 68 * k, 178 * k, b, { rot: 8 }));
  if (stamp) show('hot', put(word(stamp.text, { h: 78 * k, fill: stamp.fill, line: 6 * k, cut: 5 * k, worn: 0.2, seed: 3 }), hot.W + 230 * k, 30 * k, b, { rot: 12, z: 3 }));
  return hot.W + (face ? 250 : 130) * k;
}

// `m` says where it hangs and how large, a choice with `apart` keeps away from
// the one above it, and `more` are the buttons elsewhere: { id, b }. Those say
// themselves what happens when they are pressed. `onMove` hears that the cursor
// has gone somewhere else.
export function makeColumn(parent, { list, more = [], m, ink = INK, slab: look, onPick, onMove, play, animate }) {
  const k = m.size;
  const nav = seat(el('nav', 'modes', parent, 'Choices'), m.x, m.y);
  nav.style.rotate = `${m.tilt ?? -5}deg`;
  const slab = put(piece({
    w: 1400 * k, h: 150 * k, pts: scaled([[0, 26], [1325, -6], [1400, 56], [1310, 150], [0, 160]], k), sides: 'ctttc', seed: 33, fill: look.fill, core: 15, fold: 0.4,
    paint: (x, w, h) => dots(x, w, h, { pitch: 12 * k, color: look.dots, tone: (a) => step(0.65, 1, a) * 0.9 }),
  }), 0, 0, nav);
  slab.classList.add('slab');
  let at = 0;
  let row = 0;
  const items = list.map((choice, i) => {
    const b = el('button', 'mode', nav, choice.name);
    b.onclick = () => {
      focus(i);
      onPick(choice.id);
    };
    b.onfocus = () => focus(i);
    return { b, id: choice.id, air: choice.apart ? GAP.snug : 0, wide: printChoice(b, choice, i, m, ink, look) };
  });
  const ring = [...items, ...more];
  ring.forEach(({ b }, i) => b.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && focus(i)));
  // A thumb on one of the others presses it and leaves the column as it is.
  more.forEach(({ b }, i) => b.addEventListener('focus', () => b.matches(':focus-visible') && focus(items.length + i)));

  function slam(b) {
    animate(slab, [{ transform: 'translateX(-240px) skewX(-14deg)' }, { transform: 'none' }], { duration: 170, easing: SLAM });
    for (const c of b.querySelectorAll('.hot')) animate(c, [{ transform: 'scale(1.5) rotate(-4deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 150, easing: DROP });
  }

  // While a button elsewhere is in focus nothing here is, and the rows share
  // the room of the slab.
  function arrange(still) {
    const away = at >= items.length;
    const even = m.pitch + (m.hot - m.pitch) / items.length;
    let y = 0;
    ring.forEach(({ b }, i) => b.classList.toggle('on', i === at));
    slab.style.visibility = away ? 'hidden' : '';
    items.forEach(({ b, air, wide }, i) => {
      if (i) y += air;
      const h = away ? even : i === at ? m.hot : m.pitch;
      b.style.cssText = `translate:0 ${y}px;height:${h}px;width:${wide}px`;
      if (i === at) {
        slab.style.translate = `${wide - 1370 * k}px ${y}px`;
        if (!still) slam(b);
      }
      y += h;
    });
  }

  const grab = () => ring[at].b.focus({ preventScroll: true });
  function go(n, still) {
    at = n;
    if (n < items.length) row = n;
    arrange(still);
    onMove?.();
  }
  function focus(n) {
    if (n === at) return;
    go(n);
    play('move');
    grab();
  }
  arrange(true);

  return {
    nav, grab,
    get at() { return at; },
    // Puts another word on a choice, where it stands, and its own one back
    // without a word. The button never shrinks: the next thumb comes down
    // where the last one did.
    say(id, text) {
      const i = items.findIndex((it) => it.id === id);
      const it = items[i];
      const { name } = list[i];
      it.b.replaceChildren();
      it.b.setAttribute('aria-label', text ? `${text} ${name}` : name);
      it.wide = Math.max(it.wide, printChoice(it.b, { ...list[i], name: text || name }, i, m, ink, look));
      arrange(true);
      if (text) slam(it.b);
    },
    start(i) {
      go(clamp(i, 0, ring.length - 1), true);
    },
    act(name) {
      if (name !== 'ok') focus(follow(at, name, items.length, more.length, row));
      else if (at < items.length) onPick(items[at].id);
      else ring[at].b.click();
    },
    flyIn(delay = 0) {
      [slab, ...items.map((it) => it.b)].forEach((e, i) => animate(e, [{ transform: 'translateX(-130%)' }, { transform: 'none' }], { delay: delay + i * 38, duration: 190, easing: SLAM }));
    },
  };
}
