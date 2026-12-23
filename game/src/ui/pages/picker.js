// Practice: the bullies' own staff wall. Everybody's face, one of them blown up to
// the size of the screen, and how rough he is allowed to be.
import { BULLIES } from '../../game/foes/lineup.js';
import { GOLD, INK, IVORY, PAPER, RED, brush, clamp, sheet, step } from '../../print/ink.js';
import { dots, piece } from '../../print/paper.js';
import { RUST, STONE } from '../../print/tones.js';
import { slip, word } from '../../print/type.js';
import { copy, el, put, seat } from '../kit/desk.js';
import { age } from '../kit/ground.js';
import { scaled } from '../kit/marks.js';
import { DROP, SLAM, mover } from '../kit/motion.js';
import { onReshape, sharpen } from '../kit/window.js';

const { floor, min } = Math;
const TIERS = ['Easy', 'Rough', 'Brutal'];
const TILTS = [-3, 2, -1, 3, -2, 1];
const BROW = [[0.16, -0.12], [0.5, 0.06], [0.84, -0.12], [0.84, 0.03], [0.5, 0.21], [0.16, 0.03]];
const ARROW = [[0.14, 0.5], [0.52, 0.12], [0.52, 0.36], [0.86, 0.36], [0.86, 0.64], [0.52, 0.64], [0.52, 0.88]];

// Where everything hangs. `cols` faces in a row, every one `cell` wide.
function planOf(w, h) {
  if (h > w) {
    const u = min(w / 1000, h / 1750);
    const W = w / u;
    const H = h / u;
    return { u, W, H, tall: true, cols: 5, cell: 170, grid: [80, H - 745], hero: [W / 2 + 60, H * 0.32, H * 0.42], name: [60, H * 0.45], tiers: [96, H - 170], go: [W - 450, H - 196], k: 1.3 };
  }
  const u = min(w / 1480, h / 860);
  const W = w / u;
  const H = h / u;
  return { u, W, H, cols: 7, cell: 118, grid: [62, H - 384], hero: [W - 370, H * 0.48, H * 0.92], name: [56, 128], tiers: [70, H - 106], go: [560, H - 132], k: 1 };
}

function fillShape(x, pts, fill) {
  x.fillStyle = fill;
  x.beginPath();
  for (const [a, b] of pts) x.lineTo(a, b);
  x.fill();
}

function printPage(wall, { W, H, tall }) {
  const page = sheet(W, H);
  const x = brush(page);
  x.fillStyle = RED;
  x.fillRect(0, 0, W, H);
  dots(x, W, H, { pitch: 26, angle: 0.42, color: RUST, tone: (u, v) => step(0.3, 1.1, v * 0.6 + (1 - u) * 0.55) * 0.95 });
  fillShape(x, tall ? [[0, H * 0.13], [W, H * 0.03], [W, H * 0.44], [0, H * 0.53]] : [[W * 0.63, 0], [W, 0], [W, H], [W * 0.5, H]], GOLD);
  age(x, W, H, { fold: 0.36, ox: 300, oy: 140, scale: 2.4 });
  return put(page, 0, 0, wall, { z: 0 });
}

function printFace(wall, { cell, cols, grid: [gx, gy] }, art, { kind, name }, i) {
  const c = i % cols;
  const r = floor(i / cols);
  const s = cell - 14;
  const card = seat(el('button', 'wanted', wall, name), gx + c * cell + (r % 2) * cell * 0.3, gy + r * cell + (c % 2) * 8, s, s, `rotate:${TILTS[(i * 5) % 6]}deg`);
  const scrap = (fill) => piece({ w: s, h: s, pts: [[3, 0], [s, 4], [s - 4, s], [0, s - 3]], sides: 'cctc', seed: 50 + i, fill, amp: 4, core: 8, shadow: [4, 7, 6, 0.45], fold: 0.35, pad: 24 });
  put(scrap(IVORY), 0, 0, card).classList.add('idle');
  put(scrap(GOLD), 0, 0, card).classList.add('hot');
  const face = copy(art.foe(kind, 'ready', 'thumb'));
  const z = (s * 1.02) / (face.width - face.pad);
  put(face, (s - (face.width - face.pad * 2) * z) / 2, (s - (face.height - face.pad * 2) * z) / 2, card, { size: z });
  return card;
}

// One, two or three angry brows. No words needed.
function printTier(wall, { tiers: [x, y], k }, name, i) {
  const s = 84 * k;
  const b = seat(el('button', 'tier', wall, name), x + i * (s + 10), y - i * 8, s, s);
  for (const on of [false, true]) {
    put(piece({
      w: s, h: s, pts: [[0, 4], [s - 4, 0], [s, s - 4], [5, s]], sides: 'cctc', seed: 70 + i, fill: on ? GOLD : INK, amp: 4, core: 7, shadow: [4, 7, 5, 0.5], fold: 0.3, pad: 20, paint(z, w, h) {
        for (let n = 0; n <= i; n++) {
          const mid = h / 2 + (n - i / 2) * h * 0.25;
          fillShape(z, BROW.map(([a, d]) => [a * w, mid + (d - 0.045) * h]), on ? INK : STONE);
        }
      },
    }), 0, 0, b).classList.add(on ? 'hot' : 'idle');
  }
  return b;
}

function printGo(wall, { go: [x, y], k }) {
  const go = seat(el('button', 'go', wall, 'Fight'), x, y, 330 * k, 108 * k);
  put(piece({ w: 330 * k, h: 108 * k, pts: scaled([[0, 12], [322, 0], [330, 96], [12, 108]], k), sides: 'tctc', seed: 31, fill: INK, core: 10 }), 0, 0, go, { rot: -3 });
  put(word('FIGHT', { w: 270 * k, h: 66 * k, fill: GOLD, worn: 0.3, seed: 6 }), 32 * k, 20 * k, go, { rot: -3, z: 2 });
  return go;
}

function printBack(wall, { k }) {
  const [w, h] = [84 * k, 72 * k];
  const back = seat(el('button', 'back', wall, 'Back'), 22 * k, 18 * k, w, h);
  put(piece({ w, h, sides: 'ctcc', seed: 9, fill: PAPER, amp: 4, core: 6, shadow: [4, 7, 5, 0.5], fold: 0.3, paint: (z) => fillShape(z, ARROW.map(([a, b]) => [a * w, b * h]), INK) }), 0, 0, back, { rot: -4 });
  return back;
}

export function makePicker(root, { art, reduce, play, onPick }) {
  const wall = el('div', 'wall picker', root);
  wall.hidden = true;
  const animate = mover(reduce);
  let open = false;
  let at = 0;
  let tier = 1;
  let told = '';
  // Which row the cursor of a pad or a keyboard is in.
  let row = 'faces';
  let S = null;
  let parts = {};

  const fight = () => onPick(BULLIES[at].kind, tier);

  function build() {
    S = planOf(innerWidth, innerHeight);
    sharpen(S.u);
    wall.replaceChildren();
    wall.style.cssText = `width:${S.W}px;height:${S.H}px;scale:${S.u}`;
    parts = { page: printPage(wall, S), hero: el('div', 'layer', wall), name: el('div', 'layer', wall) };
    parts.faces = BULLIES.map((b, i) => {
      const card = printFace(wall, S, art, b, i);
      card.onclick = card.onfocus = () => choose(i);
      card.onpointerenter = (e) => e.pointerType === 'mouse' && choose(i);
      return card;
    });
    parts.tiers = TIERS.map((name, i) => {
      const b = printTier(wall, S, name, i);
      b.onclick = () => {
        tier = i + 1;
        mark();
      };
      return b;
    });
    parts.go = printGo(wall, S);
    parts.go.onclick = fight;
    printBack(wall, S).onclick = hide;
    told = '';
    show(true);
    mark();
  }

  function mark() {
    if (told !== `${at} ${tier}`) {
      told = `${at} ${tier}`;
      tip();
    }
    parts.faces.forEach((f, i) => f.classList.toggle('on', i === at));
    parts.tiers.forEach((b, i) => {
      b.classList.toggle('on', i === tier - 1);
      b.classList.toggle('near', row === 'tiers');
      b.setAttribute('aria-pressed', i === tier - 1);
    });
  }

  // The big picture and his name change with the cursor.
  function show(still) {
    const { kind, name } = BULLIES[at];
    sharpen(S.u);
    const c = copy(art.foe(kind, 'laugh', 'card'));
    parts.hero.replaceChildren(c);
    const [hx, hy, hh] = S.hero;
    const size = hh / c.height;
    put(c, hx - (c.width * size) / 2 + c.pad * size, hy - hh / 2 + c.pad * size, parts.hero, { size, rot: 3 });
    parts.name.replaceChildren();
    const words = name.toUpperCase().split(' ');
    const [nx, ny] = S.name;
    const h = words.length > 1 ? 130 : 190;
    words.forEach((t, i) => {
      const n = word(t, { w: min(S.tall ? 860 : 700, t.length * h * 0.82 + 30), h, top: [14, -10], bot: [0, 6], fill: i || words.length === 1 ? GOLD : IVORY, side: INK, depth: [8, 11], line: 8, seed: 20 + at + i, worn: 0.45 });
      put(n, nx + i * 34, ny + i * h * 1.06, parts.name, { rot: -4 });
      if (!still) animate(n, [{ transform: 'scale(1.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { delay: i * 40, duration: 130, easing: DROP });
    });
    if (!still) animate(c, [{ transform: 'translateX(60%) skewX(-10deg)' }, { transform: 'none' }], { duration: 200, easing: SLAM });
  }

  // One tip per bully and level, from the people who built him.
  function tip() {
    const { name, line, more } = BULLIES[at];
    const text = tier > 1 ? more : line;
    parts.tip?.remove();
    sharpen(S.u);
    parts.tip = put(slip(text, { h: S.tall ? 70 : 54, seed: 40 + at }), S.name[0] + 16, S.name[1] + (name.includes(' ') ? 295 : 222), parts.name, { rot: -3, z: 4 });
    parts.tip.setAttribute('role', 'img');
    parts.tip.setAttribute('aria-label', text);
    animate(parts.tip, [{ transform: 'translateX(-420px)' }, { transform: 'none' }], { delay: 90, duration: 150, easing: SLAM });
  }

  function choose(i) {
    row = 'faces';
    if (i !== at) {
      at = i;
      play('move');
      show();
    }
    mark();
    if (document.activeElement !== parts.faces[i]) parts.faces[i].focus({ preventScroll: true });
  }

  function arrive() {
    animate(parts.page, [{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 200, easing: DROP });
    parts.faces.forEach((f, i) => animate(f, [{ transform: 'scale(2.2)', opacity: 0 }, { transform: 'none', opacity: 1 }], { delay: 200 + i * 22, duration: 120, easing: DROP }));
    [parts.hero, parts.name, parts.go, ...parts.tiers].forEach((e, i) => animate(e, [{ transform: `translateX(${i ? -S.W : S.W}px)` }, { transform: 'none' }], { delay: 160 + i * 40, duration: 220, easing: SLAM }));
  }

  function hide() {
    if (open) play('back');
    open = false;
    wall.hidden = true;
    wall.replaceChildren();
  }

  // Around the row of faces, and down from it to how rough he may be.
  function move(name) {
    const n = BULLIES.length;
    if (row === 'faces') {
      if (name === 'left') choose((at - 1 + n) % n);
      else if (name === 'right') choose((at + 1) % n);
      else if (name === 'up') choose(at >= S.cols ? at - S.cols : at);
      else if (at + S.cols < n) choose(at + S.cols);
      else row = 'tiers';
    } else if (name === 'up') row = 'faces';
    else if (name !== 'down') tier = clamp(tier + (name === 'left' ? -1 : 1), 1, TIERS.length);
    mark();
  }

  onReshape(() => open && build());

  return {
    hide,
    get open() { return open; },
    show() {
      open = true;
      play('paste');
      wall.hidden = false;
      build();
      arrive();
      parts.faces[at].focus({ preventScroll: true });
    },
    act(name) {
      if (name === 'back') hide();
      else if (name === 'ok') fight();
      else move(name);
    },
  };
}
