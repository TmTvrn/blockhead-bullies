// Everything that announces something: places, acts, rounds, villains, and the
// lettering of the trailer. `board` is the scaled stage they are laid out on.
import { DEEP, GOLD, INK, IVORY, PAPER, PINK, brush, sheet, step } from '../../print/ink.js';
import { dots, piece } from '../../print/paper.js';
import { lay } from '../../print/texture.js';
import { slip, word } from '../../print/type.js';
import { DROP, SLAM, copy, el, pin, put } from '../kit/desk.js';
import { printLogo } from '../kit/logo.js';

const { min, max } = Math;
const eyebrow = /^(world|act)\b/i;

// "World 1 / Spring Valley" reads the same whichever way round it arrives.
export function cardLines({ title = '', sub = '', act, small }) {
  const flip = sub && eyebrow.test(title);
  return {
    top: flip ? title : '', main: flip ? sub : title, under: flip ? '' : sub,
    act: !!(act || small || /^act\b/i.test(title)),
  };
}

const LOUD = [[IVORY, INK], [PINK, IVORY], [GOLD, INK]];

export function makeCards({ board, plan, art, paper, animate, reduce, onPlay }) {
  const box = el('div', 'cards', board);
  const reel = el('div', 'reel', board);
  box.setAttribute('aria-live', 'polite');
  const kept = new Map();
  let shown = null;
  let timer = 0;
  let turn = 0;
  let ended = false;
  let visit = 0;

  // Printed ahead of time where possible: the music will not wait. Sheets are
  // shared between showings, the page gets copies.
  function once(key, make) {
    const { W, H } = plan();
    const k = `${key}|${W | 0}x${H | 0}`;
    if (!kept.has(k)) {
      if (kept.size > 60) kept.clear();
      kept.set(k, make());
    }
    return kept.get(k);
  }
  const twin = (src) => Object.assign(copy(src), { w: src.w, h: src.h, lo: src.lo, W: src.W });

  // Off the wall it comes, and down.
  function drop(e, still) {
    if (!e) return;
    if (reduce || still) return void e.remove();
    e.animate([
      { transform: 'none', opacity: 1 }, { transform: 'translate(-40px,60px) rotate(-9deg)', opacity: 1, offset: 0.4 }, { transform: 'translate(-160px,520px) rotate(-31deg)', opacity: 0 },
    ], { duration: 330, easing: 'ease-in', fill: 'forwards' }).onfinish = () => e.remove();
  }
  function wipeSlate(still) {
    clearTimeout(timer);
    drop(shown, still);
    shown = null;
  }

  // A name on a torn strip.
  const strip = (main, h, fill = INK, ink = IVORY, room = plan().W * 0.86) => once(`strip ${main} ${h} ${fill} ${room | 0}`, () => {
    const t = word(main.toUpperCase(), { h, top: [0, -h * 0.07], bot: [0, h * 0.05], fill: ink, depth: fill === INK ? [h * 0.05, h * 0.075] : [0, 0], side: '#8d8473', worn: 0.4, seed: main.length + 3, squeeze: 0.84 });
    const k = min(1, (room - h * 1.5) / t.W);
    const w = t.W * k + h * 1.5;
    const s = piece({
      w, h: h * 1.62, pts: [[0, h * 0.2], [w - h * 0.4, -h * 0.06], [w, h * 0.7], [w - h * 0.62, h * 1.5], [h * 0.12, h * 1.64]], sides: 'ctTct', seed: main.length * 3 + 2, fill, amp: 7, core: 12, fold: 0.32,
      paint: fill === INK ? null : (x, a, b) => dots(x, a, b, { pitch: 12, color: fill === PINK ? DEEP : '#ff9a00', tone: (u) => step(0.4, 1.1, u) * 0.8 }),
    });
    return { s, t, k, w };
  });

  function place(main, sub, { h = 84, x, y, hold = 1500, fill, ink, low, from = 0, to = plan().W } = {}) {
    wipeSlate();
    const { s, t, k, w } = strip(main, h, fill, ink, (to - from) * (from ? 1 : 0.86));
    const X = x ?? (from + to - w) / 2;
    const g = el('div', 'strip', box);
    g.style.cssText = `left:${X}px;top:${y}px`;
    g.setAttribute('role', 'status');
    g.setAttribute('aria-label', [main, sub].filter(Boolean).join('. '));
    put(twin(s), 0, 0, g);
    const c = put(twin(t), h * 0.5, h * 0.3 + (1 - k) * h * 0.5, g, { z: 2, size: k });
    animate(g, [{ transform: `translateX(${-X - w - 60}px) skewX(-16deg)` }, { transform: 'none' }], { duration: 170, easing: SLAM });
    animate(c, [{ transform: 'scale(1.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { delay: 60, duration: 110, easing: DROP });
    if (sub) {
      const l = put(twin(once(`slip ${sub} ${h}`, () => slip(sub, { h: max(46, h * 0.44) }))), low ? h : w * 0.3, h * 1.44, g, { z: 3, rot: 1.5 });
      animate(l, [{ transform: 'translateX(-300px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { delay: 170, duration: 150, easing: SLAM });
    }
    shown = g;
    if (hold) timer = setTimeout(wipeSlate, hold);
    return g;
  }

  // ---- The trailer ---------------------------------------------------------

  // One word as large as the screen, the picture alive around it.
  const shout = (text, n) => once(`shout ${text} ${n % 3}`, () => {
    const { W, H, tall } = plan();
    const [fill, line] = LOUD[n % 3];
    const h = min(tall ? H * 0.2 : H * 0.44, (W * 1.5) / text.length);
    return word(text.toUpperCase(), {
      w: W * (text.length < 4 ? 0.7 : 0.9), h, top: [h * 0.1, -h * 0.08], bot: [0, h * 0.06], fill, side: line === INK ? '#6b6680' : DEEP, depth: [12, 18], line: 12, lineColor: INK, cut: 7, worn: 0.35, seed: text.length,
    });
  });

  // A long line is set smaller, so that the picture keeps its half.
  const size = (text) => (plan().tall ? 130 : text.length > 14 ? 112 : 142);

  function bars() {
    const { W, H, tall } = plan();
    reel.replaceChildren();
    if (tall) return;
    for (const top of [true, false]) {
      const b = put(once(`bar ${top}`, () => piece({
        w: W + 80, h: 92, pts: top ? [[0, 0], [W + 80, 0], [W + 80, 74], [0, 88]] : [[0, 14], [W + 80, 2], [W + 80, 92], [0, 92]], sides: top ? 'cctc' : 'tccc', seed: top ? 7 : 19, fill: INK, amp: 6, core: 10, fold: 0.2, shadow: null,
      })), -40, top ? -18 : H - 74, reel);
      animate(b, [{ transform: `translateY(${top ? -120 : 120}px)` }, { transform: 'none' }], { duration: 260, easing: DROP });
    }
  }

  // White paper dragged across a cut, so that nobody sees the change of place.
  const curtain = () => once('wipe', () => {
    const { W, H } = plan();
    const w = W * 1.25;
    return piece({ w, h: H + 260, pts: [[190, 0], [w, 0], [w - 190, H + 260], [0, H + 260]], sides: 'cTcT', seed: 77, fill: PAPER, amp: 16, core: 0, fold: 0.6, foldScale: 2.4 });
  });
  function wipe() {
    if (reduce) return;
    const { W } = plan();
    const c = put(twin(curtain()), 0, -130, box, { z: 8 });
    c.animate([{ transform: `translateX(${-W * 0.12}px)` }, { transform: `translateX(${-W * 1.45}px) rotate(-3deg)` }], { duration: 270, easing: 'ease-in', fill: 'both' }).onfinish = () => c.remove();
  }

  // The last page: the name of the game, and a way in.
  const finalPage = () => once('final', () => {
    const { W, H } = plan();
    const page = sheet(W, H);
    const x = brush(page);
    x.fillStyle = GOLD;
    x.fillRect(0, 0, W, H);
    dots(x, W, H, { pitch: 26, angle: 0.42, color: '#ffa800', tone: (u, v) => step(0.3, 1.15, v + 0.3 * u) * 0.8 });
    lay(x, 'tooth', 'overlay', 0.5, W, H);
    lay(x, 'folds', 'hard-light', 0.34, W, H, { ox: 90, oy: 40, scale: 2.4 });
    return page;
  });
  function end() {
    const { W, H, tall } = plan();
    const g = el('div', 'finale', box);
    const page = put(finalPage(), 0, 0, g, { z: 0 });
    const { body, fist } = art.burst();
    const s = tall ? 1050 : H * 1.24;
    const at = tall ? [W * 0.53, H * 0.52] : [W * 0.71, H * 0.53];
    const him = [pin(body, ...at, s, g, { z: 1 }), pin(fist, ...at, s, g, { z: 4 })];
    const logo = printLogo(g, tall ? (W - 860) / 2 : 40, tall ? 90 : 70, tall ? 1.06 : 1.08);
    logo.style.zIndex = 3;
    const k = tall ? 1.4 : 1.15;
    const go = el('button', 'go again', g, 'Play');
    go.style.cssText = `left:${tall ? W / 2 - 330 : 70}px;top:${tall ? H - 460 : H * 0.62}px;width:${470 * k}px;height:${170 * k}px;z-index:6`;
    put(piece({
      w: 470 * k, h: 170 * k, pts: [[0, 24], [440, -6], [470, 80], [430, 158], [16, 170]].map((p) => p.map((n) => n * k)), sides: 'ctTtc', seed: 31, fill: PINK, core: 15,
      paint: (z, a, b) => dots(z, a, b, { pitch: 13, color: DEEP, tone: (u, v) => step(0.4, 1.1, u * 0.7 + v * 0.4) }),
    }), 0, 0, go, { rot: -5 });
    put(word('PLAY', { w: 330 * k, h: 104 * k, depth: [7, 10], line: 8, worn: 0.3, seed: 6 }), 56 * k, 30 * k, go, { rot: -5, z: 2 });
    g.onclick = onPlay;
    animate(page, [{ transform: 'translateY(-103%)' }, { transform: 'none' }], { duration: 140, easing: DROP });
    him.forEach((e, i) => animate(e, [{ transform: 'scale(.3)', opacity: 0 }, { transform: `scale(${1.08 + i * 0.12})`, opacity: 1, offset: 0.6 }, { transform: 'none', opacity: 1 }], { delay: 130, duration: 260, easing: DROP }));
    animate(logo, [{ transform: 'scale(2.2)', opacity: 0 }, { transform: 'none', opacity: 1 }], { delay: 260, duration: 130, easing: DROP });
    animate(go, [{ transform: 'translateX(-900px)' }, { transform: 'none' }], { delay: 480, duration: 200, easing: SLAM });
    go.focus({ preventScroll: true });
    ended = true;
    reel.replaceChildren();
    return g;
  }

  return {
    place, bars,
    get ended() { return ended; },
    // One card at a time. Whatever was there makes room at once.
    trailer(card) {
      wipeSlate(card?.kind === 'word');
      visit++;
      ended = false;
      if (paper.up) {
        if (card && card.kind !== 'word') paper.clear();
        else paper.tear();
      }
      if (!card) return;
      const { H, tall } = plan();
      if (card.tear) wipe();
      if (card.kind === 'title' || card.kind === 'card') place(card.text || card.title, card.sub, { h: size(card.text || card.title), x: 60, y: card.high ? H * 0.13 : tall ? H * 0.6 : H * 0.56, hold: (card.seconds || 0) * 1000, low: true });
      else if (card.kind === 'word') {
        const { W } = plan();
        const c = twin(shout(card.text, turn++));
        shown = el('div', 'shout', box);
        put(c, (W - c.w) / 2 + c.pad, (H - c.h) / 2 + c.pad, shown, { rot: turn % 2 ? -5 : 4 });
        animate(c, [{ transform: 'scale(1.9)', opacity: 0.2 }, { transform: 'scale(.97)', opacity: 1, offset: 0.6 }, { transform: 'none', opacity: 1 }], { duration: 110, easing: DROP });
        // Gone as fast as it came: the picture has something to show.
        const gone = shown;
        timer = setTimeout(() => {
          if (shown === gone) shown = null;
          gone.animate([{ transform: 'none', opacity: 1 }, { transform: 'scale(1.22)', opacity: 0 }], { duration: 90, easing: 'ease-in', fill: 'forwards' }).onfinish = () => gone.remove();
        }, (card.seconds || 0.5) * 1000);
      } else if (card.kind === 'name') paper.villain({ ...card, from: 0.17 });
      else if (card.kind === 'end') shown = end();
    },
    // What the cuts will need, before the music starts.
    prepare(cards) {
      turn = 0;
      let n = 0;
      for (const c of cards) {
        if (!c) continue;
        if (c.kind === 'word') shout(c.text, n++);
        else if (c.kind === 'name') paper.prepare(c);
        else if (c.kind !== 'end') strip(c.text || c.title, size(c.text || c.title));
        if (c.tear) curtain();
      }
      art.burst();
      finalPage();
    },
    // A mode or an act begins.
    act(data, lane) {
      const { H, tall } = plan();
      const c = cardLines(data);
      const sub = c.under || c.top;
      if (c.act) place(c.main, sub, { ...lane, hold: 1700 });
      else place(c.main, sub, { h: tall ? 140 : 170, x: tall ? 40 : 70, y: tall ? H * 0.52 : H * 0.6, hold: 2600, low: true });
    },
    // Up while the camera goes round him, gone before he swings.
    async villain(data) {
      wipeSlate();
      const mine = ++visit;
      await paper.villain({ who: data.kind, title: data.title, sub: data.sub });
      timer = setTimeout(() => mine === visit && paper.tear(), 750);
    },
    clear() {
      wipeSlate(true);
      visit++;
      ended = false;
      box.replaceChildren();
      reel.replaceChildren();
      paper.clear();
    },
  };
}
