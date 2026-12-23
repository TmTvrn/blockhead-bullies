// How it went: him, one word, three figures, everybody who came home, and the
// letter stamped over it all.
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

const { PI, ceil, cos, floor, hypot, max, min, round, sin } = Math;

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

// Three figures at most: what this place counts, how clean, how rich.
const figures = (r) => (r.score !== undefined
  ? [{ name: 'Score', value: r.score, best: r.fresh?.score }, { name: 'Round', value: r.round, of: r.rounds }, { name: 'Chain', value: r.chain }]
  : [{ name: 'Time', value: r.time, show: formatTime, best: r.fresh?.time }, { name: 'Hits', value: r.hits }, { name: 'Marbles', value: r.marbles, of: r.total, icon: true }]);

function printGround({ ground, animate, later, play }, won, cx, cy) {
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
function printHim({ box, S: { tall }, art, animate }, won, cx, cy) {
  const size = tall ? 800 : 920;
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

// One word, on ink.
function printVerdict({ box, S: { W, H, tall }, animate }, said, won) {
  const t = word(said, { h: tall ? 130 : 124, w: min(tall ? 860 : 780, said.length * 96), top: [8, -10], bot: [0, 8], depth: [6, 9], side: STONE, worn: 0.45, seed: 8 });
  const g = el('div', 'layer', box);
  g.style.zIndex = 3;
  const x = tall ? (W - t.W) / 2 : 70;
  const y = tall ? H * 0.485 : 66;
  put(piece({ w: t.W + 150, h: t.h - t.pad * 2 + 74, pts: [[0, 26], [t.W + 90, -8], [t.W + 150, 90], [t.W + 60, 206], [16, 214]], sides: 'ctTtc', seed: 26, fill: won ? INK : RED, core: 13, fold: 0.32 }), x - 74, y - 36, g, { rot: -3 });
  put(t, x, y, g, { rot: -3, z: 2 });
  animate(g, [{ transform: 'translateX(-1200px)' }, { transform: 'none' }], { delay: 300, duration: 190, easing: SLAM });
}

// They count up while he watches. Hands back how tall they are.
function printFigures({ box, S: { tall }, animate, reduce, later, play }, r, won, X, y) {
  const list = figures(r);
  const texts = list.map((f) => String((f.show || round)(f.value ?? 0)));
  const h = min(104, ((tall ? 860 : 700) - 100) / (texts.join('').length * 0.92));
  let x = X;
  list.forEach((f, i) => {
    const cell = seat(el('div', 'figure', box), x, y - i * 9);
    cell.style.zIndex = 4;
    const value = f.value ?? 0;
    const show = f.show || round;
    const text = texts[i];
    const d = put(makeDigits({ h, chars: max(3, text.length), fill: won ? INK : IVORY, worn: 0.2 }), 0, 0, cell);
    d.set(text);
    cell.setAttribute('role', 'img');
    cell.setAttribute('aria-label', `${f.name} ${text}${f.of ? ` of ${f.of}` : ''}`);
    const under = h + 14;
    if (f.icon) put(marble(50), -8, under - 2, cell);
    const tag = put(slip(f.of ? `${f.icon ? '' : `${f.name} `}of ${f.of}` : f.name, { h: 46, fill: won ? PAPER : IVORY, seed: 41 + i }), f.icon ? 44 : -6, under, cell, { rot: -2 });
    x += max(d.wide, tag.w - tag.pad * 2 - 20) + 48;
    animate(cell, [{ transform: 'translateX(-900px)' }, { transform: 'none' }], { delay: 420 + i * 70, duration: 180, easing: SLAM });
    const steps = reduce ? 1 : 14;
    for (let n = 0; n <= steps; n++) {
      later(() => {
        d.set(show((value * n) / steps));
        if (i === 0) play('tick');
      }, reduce ? 0 : 560 + i * 70 + n * 38);
    }
    if (f.best && !r.assisted) {
      later(() => {
        const s = put(slip('New best', { h: 50, fill: PINK, ink: IVORY, seed: 48 }), 6, -56, cell, { rot: 5, z: 3 });
        animate(s, [{ transform: 'scale(2.4)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 140, easing: DROP });
        play('newBest');
      }, reduce ? 0 : 1250);
    }
  });
  return h;
}

// Everybody who came home, one after the other.
function printHome({ box, S: { tall }, art, animate, reduce, later }, { hums: n, freed, more }, x, y) {
  const per = min(n, 12);
  const size = min(76, (tall ? 860 : 690) / per / 1.12);
  const friends = seat(makeFriends(box, art, n, size, per), x - 6, y);
  friends.style.zIndex = 4;
  friends.setAttribute('aria-label', `${freed} of ${n} Hums free`);
  if (more) {
    const left = put(slip(`${n - freed} ${n - freed === 1 ? 'is' : 'are'} still out there`, { h: 42, fill: PINK, ink: IVORY, seed: 47 }), x + 4, y - 2 + ceil(n / per) * size * 1.16, box, { rot: -1.5, z: 5 });
    animate(left, [{ transform: 'translateX(-900px)' }, { transform: 'none' }], { delay: 1300, duration: 180, easing: SLAM });
  }
  if (reduce) return void friends.set(freed);
  const each = min(70, 900 / n);
  for (let i = 1; i <= freed; i++) {
    later(() => {
      for (const s of friends.set(i)) animate(s, [{ transform: 'scale(1.8) translateY(-16px)' }, { transform: 'none' }], { duration: 160, easing: DROP });
    }, 900 + i * each);
  }
}

function stampLetter({ box, S: { W, H, tall }, animate, play }, letter, him) {
  const best = letter === 'S';
  const s = put(word(letter, { h: tall ? 400 : 440, depth: [14, 20], fill: best ? GOLD : PINK, side: INK, line: 14, cut: 12, worn: 0.28, seed: 2, shade: { color: best ? ORANGE : DEEP, pitch: 16 } }), tall ? W * 0.6 : W - 430, tall ? H * 0.255 : H - 520, box, { rot: 9, z: 5 });
  s.setAttribute('role', 'img');
  s.setAttribute('aria-label', `Grade ${letter}`);
  animate(s, [{ transform: 'scale(3.6) rotate(-24deg)', opacity: 0 }, { transform: 'scale(.93)', opacity: 1, offset: 0.55 }, { transform: 'none', opacity: 1 }], { duration: 240, easing: DROP });
  animate(him, [0, 16, -12, 7, 0].map((d) => ({ transform: `translate(${d}px,${d}px)` })), { delay: 120, duration: 200 });
  play('stamp');
}

function printChoices({ box, S: { H, tall }, animate, play, onPick }, more, ink) {
  const size = tall ? 1.25 : 1;
  const pitch = more ? 64 : 76;
  const list = [...(more ? [{ id: 'on', name: 'Keep looking' }] : []), { id: 'again', name: 'Again' }, { id: 'title', name: 'Title' }];
  const menu = makeColumn(box, {
    m: { x: 0, y: H - (tall ? 108 : 74) - (150 + pitch * (list.length - 1)) * size, pitch: pitch * size, hot: 150 * size, size, tilt: -3 }, ink, slab: { fill: RED, dots: RUST, ink: IVORY }, onPick, play, animate, list,
  });
  menu.nav.style.zIndex = 6;
  menu.flyIn(700);
  return menu;
}

export function drawResults(desk, r) {
  const { S: { W, H, tall }, reduce, later } = desk;
  const won = r.won !== false;
  const cx = tall ? W * 0.5 : W * (won ? 0.72 : 0.64);
  const cy = tall ? H * 0.27 : H * 0.55;
  printGround(desk, won, cx, cy);
  const him = printHim(desk, won, cx, cy);
  printVerdict(desk, won ? (r.mode === 'arcade' ? 'YARD CLEARED' : 'PROMOTED') : 'KNOCKED OUT', won);
  const x = tall ? 70 : 84;
  const y = tall ? H * 0.485 + 230 : 300;
  const h = printFigures(desk, r, won, x, y);
  if (r.hums) printHome(desk, r, x, y + h + 100);
  if (r.letter) later(() => stampLetter(desk, r.letter, him), reduce ? 0 : 1500);
  return printChoices(desk, r.more, won ? INK : IVORY);
}
