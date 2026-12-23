// A name on a torn strip, with a slip of small type stuck to it.
import { DEEP, INK, IVORY, PINK, step } from '../../print/ink.js';
import { dots, piece } from '../../print/paper.js';
import { ORANGE, STONE } from '../../print/tones.js';
import { slip, slipHeight, word } from '../../print/type.js';
import { copy, el, put, seat } from '../kit/desk.js';
import { DROP, SLAM } from '../kit/motion.js';

const { max, min } = Math;
// All of a strip is measured by its letters: the paper at both ends of a line
// together, the paper of one line, how far apart two lines are, and where the
// slip hangs.
const ENDS = 1.5;
const PAPER = 1.62;
const ROW = 1.12;
const HANG = 1.44;
const SQUEEZE = 0.84;

// Two lines that are as even as the words allow, or the one there is.
export function broken(text) {
  const words = text.split(' ');
  const ways = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')]);
  const longest = (lines) => max(...lines.map((l) => l.length));
  return ways.reduce((best, way) => (best && longest(best) <= longest(way) ? best : way), null) ?? [text];
}

// `wide(line)` is how wide a line is with letters 1 high. A line that does not
// fit is set smaller, paper and all. Once its letters would be lower than
// `least`, it is broken in two, if that makes them any higher.
export function setLines(text, { h, room, least, wide }) {
  const set = (lines) => {
    const w = max(...lines.map(wide)) + ENDS;
    return { lines, h: min(h, room / w), w };
  };
  const one = set([text]);
  if (one.h >= least) return one;
  const two = set(broken(text));
  return two.h > one.h ? two : one;
}

const highOf = ({ lines, h }) => (PAPER + (lines.length - 1) * ROW) * h;

function print({ lines, h, w }, fill) {
  const dark = fill === INK;
  const W = w * h;
  const low = (lines.length - 1) * ROW * h;
  return {
    paper: piece({
      w: W, h: h * PAPER + low, pts: [[0, h * 0.2], [W - h * 0.4, -h * 0.06], [W, h * 0.7 + low / 2], [W - h * 0.62, h * 1.5 + low], [h * 0.12, h * 1.64 + low]], sides: 'ctTct', seed: lines.join(' ').length * 3 + 2, fill, amp: 7, core: 12, fold: 0.32,
      paint: dark ? null : (x, a, b) => dots(x, a, b, { pitch: 12, color: fill === PINK ? DEEP : ORANGE, tone: (u) => step(0.4, 1.1, u) * 0.8 }),
    }),
    words: lines.map((l) => word(l, { h, top: [0, -h * 0.07], bot: [0, h * 0.05], fill: IVORY, depth: dark ? [h * 0.05, h * 0.075] : [0, 0], side: STONE, worn: 0.4, seed: l.length + 3, squeeze: SQUEEZE })),
  };
}

export function makeStrips({ slate, plan, once, animate }) {
  // A line is as wide as it is high, times this.
  const wide = (line) => once(`wide ${line}`, () => word(line, { h: 20, worn: 0, squeeze: SQUEEZE }).W / 20);
  const lay = (main, { h = 84, from = 0, to = plan().W, x, least = 0 }) => setLines(main.toUpperCase(), { h, room: to - (x ?? from), least: least / plan().u, wide });
  const strip = (set, fill) => once(`strip ${set.lines.join('/')} ${set.h} ${fill}`, () => print(set, fill));

  return {
    // Prints one ahead of its cue.
    prepare: (main, spot) => strip(lay(main, spot), INK),
    // How high its letters would be there in one line, in pixels.
    letters: (main, spot) => lay(main, { ...spot, least: 0 }).h * plan().u,
    // Between `from` and `to` in the middle, or at `x`, and not below `floor`.
    // `low` tucks the small type under its beginning.
    place(main, sub, spot) {
      slate.wipe();
      const { x, y, hold = 1500, fill = INK, low, from = 0, to = plan().W, floor = Infinity } = spot;
      const set = lay(main, spot);
      const { h } = set;
      const { paper, words } = strip(set, fill);
      const W = set.w * h;
      const X = x ?? (from + to - W) / 2;
      const under = highOf(set) - (PAPER - HANG) * h;
      const small = sub ? slipHeight(max(46, h * 0.44), plan().u) : 0;
      const g = seat(el('div', 'strip', slate.box, sub ? `${main}. ${sub}` : main), X, min(y, floor - max(highOf(set), under + small)));
      g.setAttribute('role', 'status');
      put(copy(paper), 0, 0, g);
      animate(g, [{ transform: `translateX(${-X - W - 60}px) skewX(-16deg)` }, { transform: 'none' }], { duration: 170, easing: SLAM });
      words.forEach((t, i) => {
        const c = put(copy(t), h * 0.5, h * (0.3 + i * ROW), g, { z: 2 });
        animate(c, [{ transform: 'scale(1.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { delay: 60 + i * 50, duration: 110, easing: DROP });
      });
      if (sub) {
        const l = put(copy(once(`slip ${sub} ${small}`, () => slip(sub, { h: small }))), low ? h : W * 0.3, under, g, { z: 3, rot: 1.5 });
        animate(l, [{ transform: 'translateX(-300px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { delay: 170, duration: 150, easing: SLAM });
      }
      slate.hold(g, hold);
    },
  };
}
