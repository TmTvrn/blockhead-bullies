// The lettering of the trailer. A card is
//   { kind, text or title, sub, seconds, high, tear }
// and its kind is title, card, word, name (a villain) or end.
import { DEEP, GOLD, INK, IVORY, PAPER, PINK } from '../../print/ink.js';
import { piece } from '../../print/paper.js';
import { word } from '../../print/type.js';
import { copy, el, put } from '../kit/desk.js';
import { DROP } from '../kit/motion.js';
import { sharpen } from '../kit/window.js';
import { printFinale, showFinale } from './finale.js';
import { LEAST } from './lanes.js';

const LOUD = [IVORY, PINK, GOLD];

export function makeReel({ board, slate, strips, paper, plan, once, art, animate, reduce, onPlay }) {
  const bands = el('div', 'reel', board);
  let turn = 0;
  let ended = false;

  // One word as large as the screen, the picture alive around it.
  const shout = (text, n) => once(`shout ${text} ${n % 3}`, () => {
    const { W, H, tall } = plan();
    const fill = LOUD[n % 3];
    const h = Math.min(tall ? H * 0.2 : H * 0.44, (W * 1.5) / text.length);
    return word(text.toUpperCase(), {
      w: W * (text.length < 4 ? 0.7 : 0.9), h, top: [h * 0.1, -h * 0.08], bot: [0, h * 0.06], fill, side: fill === PINK ? DEEP : '#6b6680', depth: [12, 18], line: 12, cut: 7, worn: 0.35, seed: text.length,
    });
  });
  function showWord({ text, seconds = 0.5 }) {
    const { W, H } = plan();
    const c = copy(shout(text, turn++));
    const e = el('div', 'shout', slate.box);
    put(c, (W - c.w) / 2 + c.pad, (H - c.h) / 2 + c.pad, e, { rot: turn % 2 ? -5 : 4 });
    animate(c, [{ transform: 'scale(1.9)', opacity: 0.2 }, { transform: 'scale(.97)', opacity: 1, offset: 0.6 }, { transform: 'none', opacity: 1 }], { duration: 110, easing: DROP });
    // Gone as fast as it came: the picture has something to show.
    slate.hold(e, seconds * 1000, () => {
      e.animate([{ transform: 'none', opacity: 1 }, { transform: 'scale(1.22)', opacity: 0 }], { duration: 90, easing: 'ease-in', fill: 'forwards' }).onfinish = () => e.remove();
    });
  }

  // A long line is set smaller, so that the picture keeps its half.
  const spot = (text) => {
    const { tall, room } = plan();
    return { h: tall ? 130 : text.length > 14 ? 112 : 142, x: room.left, to: room.right, least: LEAST.title };
  };
  function showTitle({ text, title, sub, high, seconds = 0 }) {
    const { H, tall } = plan();
    const main = text || title;
    strips.place(main, sub, { ...spot(main), y: H * (high ? 0.13 : tall ? 0.6 : 0.56), hold: seconds * 1000, low: true });
  }

  // Dark paper above and below, the way films have it.
  function bars() {
    const { W, H, tall } = plan();
    bands.replaceChildren();
    if (tall) return;
    for (const top of [true, false]) {
      const b = put(once(`bar ${top}`, () => {
        // Finer than the rest: the torn edge is all there is to see of them.
        sharpen(1);
        return piece({
          w: W + 80, h: 92, pts: top ? [[0, 0], [W + 80, 0], [W + 80, 74], [0, 88]] : [[0, 14], [W + 80, 2], [W + 80, 92], [0, 92]], sides: top ? 'cctc' : 'tccc', seed: top ? 7 : 19, fill: INK, amp: 6, core: 10, fold: 0.2, shadow: null,
        });
      }), -40, top ? -18 : H - 74, bands);
      animate(b, [{ transform: `translateY(${top ? -120 : 120}px)` }, { transform: 'none' }], { duration: 260, easing: DROP });
    }
  }

  // White paper dragged across a cut, so that nobody sees the change of place.
  const white = () => once('white', () => {
    const { W, H } = plan();
    const w = W * 1.25;
    return piece({ w, h: H + 260, pts: [[190, 0], [w, 0], [w - 190, H + 260], [0, H + 260]], sides: 'cTcT', seed: 77, fill: PAPER, amp: 16, core: 0, fold: 0.6, foldScale: 2.4 });
  });
  function drag() {
    if (reduce) return;
    const { W } = plan();
    const c = put(copy(white()), 0, -130, slate.box, { z: 8 });
    c.animate([{ transform: `translateX(${-W * 0.12}px)` }, { transform: `translateX(${-W * 1.45}px) rotate(-3deg)` }], { duration: 270, easing: 'ease-in', fill: 'both' }).onfinish = () => c.remove();
  }

  const lastPage = () => once('finale', () => printFinale(plan()));
  function showEnd() {
    slate.hold(showFinale({ box: slate.box, S: plan(), art, sheet: lastPage(), animate, onPlay }));
    ended = true;
    bands.replaceChildren();
  }

  const SHOW = { title: showTitle, card: showTitle, word: showWord, name: (card) => paper.villain({ ...card, from: 0.17 }), end: showEnd };

  return {
    bars,
    get ended() { return ended; },
    show(card) {
      const loud = card?.kind === 'word';
      slate.wipe(loud);
      ended = false;
      // A word goes with the fist, anything else simply covers what is up.
      if (paper.up) {
        if (card && !loud) paper.clear();
        else paper.tear();
      }
      if (!card) return;
      if (card.tear) drag();
      SHOW[card.kind](card);
    },
    // Bars up, and everything the cuts will need: the music will not wait.
    prepare(clips) {
      bars();
      turn = 0;
      let n = 0;
      const cards = clips.flatMap((c) => [c.card, ...(c.cards || []).map(([, card]) => card)]).filter(Boolean);
      for (const c of cards) {
        if (c.kind === 'word') shout(c.text, n++);
        else if (c.kind === 'name') paper.prepare(c);
        else if (c.kind !== 'end') strips.prepare(c.text || c.title, spot(c.text || c.title));
        if (c.tear) white();
      }
      art.burst();
      lastPage();
    },
    clear() {
      ended = false;
      bands.replaceChildren();
    },
  };
}
