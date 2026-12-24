// The pause: his half of the page, what you can do, and every move once.
import { GAP } from '../../core/space.js';
import { DEEP, INK, IVORY, PAPER, PINK, step } from '../../print/ink.js';
import { dots, piece } from '../../print/paper.js';
import { MOVE, pausePlan } from '../../print/pausePlan.js';
import { lay } from '../../print/texture.js';
import { slip, word } from '../../print/type.js';
import { makeColumn } from '../kit/column.js';
import { el, pin, put, seat } from '../kit/desk.js';
import { CAPS, glyphs, keyRow } from '../kit/keys.js';
import { DROP, SLAM } from '../kit/motion.js';
import { badge } from '../kit/signs.js';
import { makeSpeaker } from '../kit/sticker.js';

const MOVES = ['jump', 'handup', 'punch', 'sling', 'clap'];

// The pink half, torn along its edge, with him and the word on it.
function printHalf({ box, S: { tall }, art, animate, reduce }, { half: { x: left, y: top, w, h, slant }, word: big, him: he }) {
  const half = el('div', 'layer', box);
  half.style.zIndex = 1;
  put(piece({
    w, h, pts: tall ? [[0, 0], [w, 0], [w, h - slant], [0, h]] : [[slant, 0], [w, 0], [w, h], [0, h]], sides: tall ? 'ccTc' : 'cccT', seed: 41, fill: PINK, amp: 14, core: 20, fold: 0.42, foldScale: 2.2,
    paint: (x, a, b) => dots(x, a, b, { pitch: 20, color: DEEP, tone: (u, v) => step(0.3, 1.2, tall ? u * 0.5 + v * 0.7 : (1 - u) * 0.6 + v * 0.5) }),
  }), left, top, half);
  put(word('PAUSE', { w: big.w, h: big.h, top: [30, -24], bot: [0, 20], fill: IVORY, worn: 0.6, seed: 5 }), big.x, big.y, half, { rot: -4, z: 2 });
  const him = pin(art.pip('ready', 'page'), he.x, he.y, he.h, half, { z: 3 });
  animate(half, [{ transform: tall ? 'translateY(-110%)' : 'translateX(70%)' }, { transform: 'none' }], { delay: 40, duration: 200, easing: DROP });
  animate(him, [{ transform: 'translateY(60%) rotate(8deg)' }, { transform: 'none' }], { delay: 130, duration: 220, easing: SLAM });
  if (!reduce) him.classList.add('breathe');
}

// The picture says what, the key says how.
function printMoves({ box, S: { u }, art, animate, device }, { x, y, s }) {
  const moves = seat(el('div', 'moves', box), x, y);
  moves.style.zIndex = 4;
  MOVES.forEach((m, i) => {
    const cell = seat(el('div', 'move', moves), i * s, 0, s, MOVE.h);
    pin(art.pip(m, 'hint'), s / 2, MOVE.mid, MOVE.pic, cell);
    const keys = keyRow(glyphs(m, device()), 52, device(), { u, most: s });
    keys.style.left = `${(s - keys.W) / 2}px`;
    keys.style.top = `${MOVE.key}px`;
    cell.appendChild(keys);
    animate(cell, [{ transform: 'translateY(360px)' }, { transform: 'none' }], { delay: 150 + i * 30, duration: 200, easing: SLAM });
  });
}

const leftSaid = (n) => `${n} ${n === 1 ? 'Hum' : 'Hums'} left`;

// How many are still out, and where.
function printLeft({ box, animate }, { n, places }, note) {
  const g = el('div', 'layer', box);
  g.style.zIndex = 3;
  const say = (text, x, y, most, fill, i) => {
    const c = slip(text, { h: note.slip, fill, seed: 60 + i });
    // A long name on a narrow page is set a little smaller, never over its neighbour.
    put(c, x, y, g, { rot: i % 2 ? 1 : -1.5, size: Math.min(1, most / (c.w - c.pad * 2)) });
  };
  say(leftSaid(n), note.x, note.y, note.w, PAPER, 0);
  const { cols, rows, step: down } = note;
  const wide = (note.w - GAP.tight * (cols - 1)) / cols;
  places.slice(0, rows * cols).forEach(([name, count], i) => {
    say(`${name}: ${count}`, note.x + (i % cols) * (wide + GAP.tight), note.y + down * (1 + Math.floor(i / cols)), wide, IVORY, i + 1);
  });
  animate(g, [{ transform: 'translateX(120%)' }, { transform: 'none' }], { delay: 190, duration: 200, easing: SLAM });
}

// What the pictures of the moves stand for, for whoever cannot see them.
function movesSaid(device) {
  const on = device === 'touch' ? { jump: 'the jump button', hand: 'the hand button', clap: 'the clap button' } : CAPS[device];
  return `Jump: ${on.jump}. Handstand: jump twice. Punch: ${on.hand}. Sling: hold ${on.hand}. Clap: ${on.clap}.`;
}

// The page in words. `stats` is how the run stands, `left` who is still out.
export function pauseSummary({ name, stats: s, left }, device) {
  const said = [name];
  if (left) said.push(`${leftSaid(left.n)}: ${left.places.map(([place, n]) => `${place} ${n}`).join(', ')}`);
  if (s?.hums) said.push(`${s.freed} of ${s.hums} Hums free`);
  return `${said.join('. ')}. ${movesSaid(device)}`;
}

// `id` is the mode that is on, `foe` who you are practising with.
function choices(art, id, foe) {
  const list = [{ id: 'resume', name: 'Resume', face: badge('go') }];
  if (id === 'practice') list.push({ id: 'bullies', name: 'Bullies', face: art.foe(foe, 'laugh', 'thumb') });
  else if (id !== 'arcade') list.push({ id: 'checkpoint', name: 'Last bell', face: badge('bell') });
  // These two throw away what he has.
  list.push({ id: 'restart', name: 'Restart', face: badge('again'), apart: true }, { id: 'title', name: 'Title', face: badge('home') });
  return list;
}

export function drawPause(desk, { id, foe = 'boing', left }) {
  const { box, S, ground, art, animate, play, quiet, onPick, onMove } = desk;
  const page = ground((x, W, H) => {
    x.fillStyle = INK;
    x.fillRect(0, 0, W, H);
    dots(x, W, H, { pitch: 18, color: '#2e2a45', tone: (u, v) => step(0.35, 1.1, v) * 0.9 });
    lay(x, 'folds', 'hard-light', 0.3, W, H, { scale: 2.2 });
  });
  animate(page, [{ transform: 'translateX(-102%)' }, { transform: 'none' }], { duration: 170, easing: DROP });
  const list = choices(art, id, foe);
  const plan = pausePlan(S, list.length, left ? left.places.length : null);
  printHalf(desk, plan);
  if (left) printLeft(desk, left, plan.note);

  const speaker = makeSpeaker(box, plan.speaker.d, () => onPick('sound'));
  speaker.muted(quiet);
  Object.assign(speaker.b.style, { left: `${plan.speaker.x}px`, top: `${plan.speaker.y}px`, zIndex: 5 });
  const menu = makeColumn(box, {
    m: plan.menu, ink: IVORY, slab: { fill: PINK, dots: DEEP, ink: INK, flat: true }, list, more: [{ id: 'sound', b: speaker.b }], onPick, onMove, play, animate,
  });
  menu.nav.style.zIndex = 4;
  // Tab comes to it last.
  box.appendChild(speaker.b);
  printMoves(desk, plan.moves);
  menu.flyIn(90);
  return menu;
}
