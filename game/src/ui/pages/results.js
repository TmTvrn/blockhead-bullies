// How it went: him, one word, three figures, everybody who came home, and the
// letter stamped over it all.
import { GAP } from '../../core/space.js';
import { DEEP, GOLD, INK, IVORY, PAPER, PINK, RED, step } from '../../print/ink.js';
import { dots, piece, trace } from '../../print/paper.js';
import { lay } from '../../print/texture.js';
import { ORANGE, RUST, STONE } from '../../print/tones.js';
import { slip, word } from '../../print/type.js';
import { makeColumn } from '../kit/column.js';
import { el, pin, put, seat } from '../kit/desk.js';
import { makeDigits } from '../kit/digits.js';
import { makeFriends } from '../kit/friends.js';
import { marble, scaled } from '../kit/marks.js';
import { DROP, SLAM } from '../kit/motion.js';
import { badge } from '../kit/signs.js';
import { resultsPlan } from './resultsPlan.js';

const { PI, cos, floor, hypot, max, min, round, sin } = Math;

export function formatTime(seconds) {
  const s = max(0, floor(seconds || 0));
  return `${floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

const CROWN = [[4, 96], [0, 14], [34, 52], [70, 0], [106, 52], [140, 12], [136, 96]];
const JEWEL = [[70, 48], [86, 66], [70, 84], [54, 66]];
const crown = (s) => piece({
  w: 140 * s, h: 100 * s, pts: scaled(CROWN, s), sides: 'c', seed: 3, fill: GOLD, amp: 2, core: 0, fold: 0.15, shadow: [6, 10, 6, 0.4], paint(x, w, h) {
    dots(x, w, h, { pitch: 14, color: ORANGE, tone: (u, v) => step(0.4, 1.1, v) });
    x.strokeStyle = INK;
    x.lineWidth = 7 * s;
    x.lineJoin = 'miter';
    trace(x, scaled(CROWN, s));
    x.stroke();
    x.fillStyle = RED;
    trace(x, scaled(JEWEL, s));
    x.fill();
    x.stroke();
  },
});

const counted = (n, one) => `${n} ${n === 1 ? one : `${one}s`}`;

// Small lettering on a coloured slip: 4.5 to 1 at least.
export const NOTE = { fill: DEEP, ink: IVORY };

// Three figures at most: what this place counts, how clean, how rich. Falls
// count against the letter as much as hits do, so they are told beside them.
export const figures = (r) => (r.score !== undefined
  ? [{ name: 'Score', value: r.score, best: r.fresh?.score }, { name: 'Round', value: r.round, of: r.rounds }, { name: 'Chain', value: r.chain }]
  : [
    { name: 'Time', value: r.time, show: formatTime, best: r.fresh?.time },
    { name: 'Hits', value: r.hits, note: r.falls ? counted(r.falls, 'fall') : '' },
    { name: 'Marbles', value: r.marbles, of: r.total, icon: true },
  ]);

const verdict = (r) => (r.won === false ? 'Knocked out' : r.mode === 'arcade' ? 'Yard cleared' : 'Promoted');

// The whole page in words, once, for whoever cannot see it.
export function summary(r) {
  const said = [verdict(r)];
  if (r.letter) said.push(`Grade ${r.letter}`);
  for (const f of figures(r)) {
    const value = (f.show || round)(f.value ?? 0);
    said.push(`${f.name} ${value}${f.of ? ` of ${f.of}` : ''}${f.best && !r.assisted ? ', new best' : ''}`);
  }
  if (r.score === undefined) said.push(counted(r.falls ?? 0, 'fall'));
  if (r.hums) said.push(`${r.freed} of ${r.hums} Hums free`);
  return `${said.join('. ')}.`;
}

function printGround({ ground, animate, later, play }, won, { pip: { x: cx, y: cy } }) {
  const page = ground((x, W, H) => {
    x.fillStyle = won ? PAPER : INK;
    x.fillRect(0, 0, W, H);
    x.fillStyle = won ? '#ffd2e8' : '#241f38';
    const far = W * 1.6;
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * PI * 2;
      trace(x, [[cx, cy], [cx + cos(a) * far, cy + sin(a) * far], [cx + cos(a + 0.15) * far, cy + sin(a + 0.15) * far]]);
      x.fill();
    }
    dots(x, W, H, { pitch: 24, color: won ? PINK : '#37304f', tone: (u, v) => step(0.34, 0.06, hypot((u - cx / W) * (W / H), v - cy / H)) * 1.1 });
    lay(x, 'folds', 'hard-light', 0.3, W, H, { scale: 2.2, ox: 60 });
  });
  animate(page, [{ transform: 'translateY(103%)' }, { transform: 'none' }], { duration: 200, easing: DROP });
  later(() => play('paste'), 60);
}

// Him, with the crown he came for.
function printHim({ box, art, animate }, won, { pip: { x: cx, y: cy, size } }) {
  const him = el('div', 'layer', box);
  him.style.zIndex = 2;
  const c = pin(art.pip(won ? 'win' : 'low', 'page'), cx, cy, size, him);
  animate(c, [{ transform: 'translateY(90%) rotate(-10deg)' }, { transform: 'none' }], { delay: 160, duration: 240, easing: SLAM });
  if (won) {
    const [x, y, rot] = art.crown;
    const s = (size / 920) * 1.9;
    const k = put(crown(s), cx + x * size - 70 * s, cy + y * size - 74 * s, him, { rot, z: 3 });
    animate(k, [{ transform: 'translateY(-700px) rotate(-50deg)' }, { transform: 'translateY(14px) rotate(6deg)', offset: 0.75 }, { transform: 'none' }], { delay: 420, duration: 300, easing: 'ease-in' });
  }
  return him;
}

// One word, on ink. The paper comes in from the edge, however far in the word is.
function printVerdict({ box, S: { W, tall }, animate }, said, won, { x: from, width, verdict: { y, h } }) {
  const t = word(said, { h, w: min(width, said.length * h * 0.77), top: [8, -10], bot: [0, 8], depth: [6, 9], side: STONE, worn: 0.45, seed: 8 });
  const x = tall ? (W - t.W) / 2 : from;
  const k = h / 124;
  const w = x + 40 + t.W + 76 * k;
  const g = el('div', 'layer', box);
  g.style.zIndex = 3;
  put(piece({ w, h: 206 * k, pts: [[0, 26 * k], [w - 60 * k, -8 * k], [w, 90 * k], [w - 90 * k, 206 * k], [16, 214 * k]], sides: 'ctTtc', seed: 26, fill: won ? INK : RED, core: 13, fold: 0.32 }), -40, y - 36 * k, g, { rot: -3 });
  put(t, x, y, g, { rot: -3, z: 2 });
  animate(g, [{ transform: 'translateX(-1200px)' }, { transform: 'none' }], { delay: 300, duration: 190, easing: SLAM });
}

const paperWide = (c) => c.w - c.pad * 2;

// How high the figures can be for all of them to fit side by side, each at
// least as wide as the label under it. `shares` is how wide they are per unit.
function fit(h, width, shares, tags) {
  const wide = () => shares.reduce((sum, s, i) => sum + max(s * h, tags[i]), GAP.block * (shares.length - 1));
  while (h > 50 && wide() > width) h -= 2;
  return h;
}

// They count up while he watches. Same gap, same line, every label under the
// middle of its figure. The row climbs a little, like the word above it.
function printFigures({ box, animate, reduce, later, play }, r, won, { x: from, width, figures: { y, h: most, slip: high } }) {
  const row = seat(el('div', 'figures', box), from, y);
  // The page says it all in words (see `summary`), so the pictures keep quiet.
  row.setAttribute('aria-hidden', 'true');
  const list = figures(r).map((f, i) => {
    const show = f.show || round;
    const value = f.value ?? 0;
    const text = String(show(value));
    const tag = slip(f.of ? `${f.icon ? '' : `${f.name} `}of ${f.of}` : f.note ? `${f.name} \u00b7 ${f.note}` : f.name, { h: high, fill: won ? PAPER : IVORY, seed: 41 + i });
    return { ...f, show, value, text, tag, icon: f.icon ? high + GAP.tight : 0 };
  });
  const set = (h, text) => {
    const d = makeDigits({ h, chars: max(3, text.length), fill: won ? INK : IVORY, worn: 0.2 });
    d.set(text);
    return d;
  };
  const tags = list.map((f) => f.icon + paperWide(f.tag));
  const h = fit(most, width, list.map((f) => set(most, f.text).wide / most), tags);
  const under = h + GAP.tight;
  let x = 0;
  list.forEach((f, i) => {
    const cell = seat(el('div', 'figure', row), x, 0);
    const d = set(h, f.text);
    const wide = max(d.wide, tags[i]);
    const label = (wide - tags[i]) / 2;
    put(d, (wide - d.wide) / 2, 0, cell);
    if (f.icon) put(marble(high), label, under, cell);
    put(f.tag, label + f.icon, under, cell, { rot: i % 2 ? 1.5 : -2 });
    x += wide + GAP.block;
    animate(cell, [{ transform: 'translateX(-900px)' }, { transform: 'none' }], { delay: 420 + i * 70, duration: 180, easing: SLAM });
    const steps = reduce ? 1 : 14;
    for (let n = 0; n <= steps; n++) {
      later(() => {
        d.set(f.show((f.value * n) / steps));
        if (i === 0) play('tick');
      }, reduce ? 0 : 560 + i * 70 + n * 38);
    }
    if (f.best && !r.assisted) later(() => stickBest({ animate, play }, cell, wide / 2, under, high), reduce ? 0 : 1250);
  });
}

// Slapped over the label, where it hides neither the word nor the figure.
function stickBest({ animate, play }, cell, middle, y, h) {
  const best = slip('New best', { h, ...NOTE, seed: 48 });
  put(best, middle - paperWide(best) / 2, y, cell, { rot: 3, z: 3 });
  animate(best, [{ transform: 'scale(2.4)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 140, easing: DROP });
  play('newBest');
}

// Everybody who came home, one after the other.
function printHome({ box, art, animate, reduce, later }, { hums: n, freed }, { x, friends: { y, size, per }, left }) {
  const friends = seat(makeFriends(box, art, n, size, per), x, y);
  friends.style.zIndex = 4;
  friends.setAttribute('aria-hidden', 'true');
  if (left) {
    const said = put(slip(`${n - freed} ${n - freed === 1 ? 'is' : 'are'} still out there`, { h: left.h, ...NOTE, seed: 47 }), x, left.y, box, { rot: -1.5, z: 5 });
    animate(said, [{ transform: 'translateX(-900px)' }, { transform: 'none' }], { delay: 1300, duration: 180, easing: SLAM });
  }
  if (reduce) return void friends.set(freed);
  const each = min(70, 900 / n);
  for (let i = 1; i <= freed; i++) {
    later(() => {
      for (const s of friends.set(i)) animate(s, [{ transform: 'scale(1.8) translateY(-16px)' }, { transform: 'none' }], { duration: 160, easing: DROP });
    }, 900 + i * each);
  }
}

// How far the letter is turned.
const TURN = 0.157;

// Letters differ in width, so it hangs from its lower right corner.
function stampLetter({ box, animate, play }, letter, him, { grade: { right, bottom, h } }) {
  const best = letter === 'S';
  const k = h / 440;
  const s = word(letter, { h, depth: [14 * k, 20 * k], fill: best ? GOLD : PINK, side: INK, line: 14 * k, cut: 12 * k, worn: 0.28, seed: 2, shade: { color: best ? ORANGE : DEEP, pitch: 16 * k } });
  const [w, high] = [s.W + 52 * k, h + 52 * k];
  const [lie, rise] = [cos(TURN), sin(TURN)];
  put(s, right - (w * lie + high * rise + s.W) / 2, bottom - (w * rise + high * lie + h) / 2, box, { rot: (TURN * 180) / PI, z: 5 });
  s.setAttribute('aria-hidden', 'true');
  animate(s, [{ transform: 'scale(3.6) rotate(-24deg)', opacity: 0 }, { transform: 'scale(.93)', opacity: 1, offset: 0.55 }, { transform: 'none', opacity: 1 }], { duration: 240, easing: DROP });
  animate(him, [0, 16, -12, 7, 0].map((d) => ({ transform: `translate(${d}px,${d}px)` })), { delay: 120, duration: 200 });
  play('stamp');
}

// Whoever is still missing is the picture of going back.
const choices = ({ more }, art) => [
  ...(more ? [{ id: 'on', name: 'Keep looking', face: art.hum(0) }] : []),
  { id: 'again', name: 'Again', face: badge('again') }, { id: 'title', name: 'Title', face: badge('home') },
];

function printChoices({ box, animate, play, onPick, onMove }, list, ink, { menu: m }) {
  const menu = makeColumn(box, { m: { ...m, tilt: -3 }, ink, slab: { fill: RED, dots: RUST, ink: IVORY }, onPick, onMove, play, animate, list });
  menu.nav.style.zIndex = 6;
  menu.flyIn(700);
  return menu;
}

export function drawResults(desk, r) {
  const { S, art, reduce, later } = desk;
  const won = r.won !== false;
  const list = choices(r, art);
  const plan = resultsPlan(S, { rows: list.length, hums: r.hums, said: !!r.more });
  printGround(desk, won, plan);
  const him = printHim(desk, won, plan);
  printVerdict(desk, verdict(r).toUpperCase(), won, plan);
  printFigures(desk, r, won, plan);
  if (r.hums) printHome(desk, r, plan);
  if (r.letter) later(() => stampLetter(desk, r.letter, him, plan), reduce ? 0 : 1500);
  return printChoices(desk, list, won ? INK : IVORY, plan);
}
