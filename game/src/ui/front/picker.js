// Practice: the bullies' own staff wall. Everybody's face, one of them blown up to
// the size of the screen, and how rough he is allowed to be.
import { DROP, SLAM, copy, el, mover, put } from '../kit/desk.js';
import { BULLIES } from '../../game/foes/lineup.js';
import { GOLD, INK, IVORY, PAPER, RED, brush, setGrain, sheet, step } from '../../print/ink.js';
import { dots, piece } from '../../print/paper.js';
import { lay } from '../../print/texture.js';
import { slip, word } from '../../print/type.js';

const { min, floor } = Math;
const TIERS = ['Easy', 'Rough', 'Brutal'];

export function makePicker(root, { art, reduce, play, onPick }) {
  const wall = el('div', 'wall picker', root);
  wall.hidden = true;
  let at = 0;
  let tier = 1;
  let told = '';
  let row = 'faces';
  let S = null;
  let parts = {};
  let open = false;

  const animate = mover(reduce);

  function plan() {
    const w = innerWidth;
    const h = innerHeight;
    if (h > w) {
      const u = min(w / 1000, h / 1750);
      const H = h / u;
      return { u, W: w / u, H, tall: true, cols: 5, cell: 170, grid: [80, H - 745], hero: [w / u / 2 + 60, H * 0.32, H * 0.42], name: [60, H * 0.45], tiers: [96, H - 170], go: [w / u - 450, H - 196], k: 1.3 };
    }
    const u = min(w / 1480, h / 860);
    const W = w / u;
    const H = h / u;
    return { u, W, H, cols: 7, cell: 118, grid: [62, H - 384], hero: [W - 370, H * 0.48, H * 0.92], name: [56, 128], tiers: [70, H - 106], go: [560, H - 132], k: 1 };
  }

  function build() {
    S = plan();
    const { W, H, k } = S;
    setGrain(S.u * min(devicePixelRatio || 1, 2));
    wall.replaceChildren();
    wall.style.cssText = `width:${W}px;height:${H}px;scale:${S.u}`;
    const page = sheet(W, H);
    const x = brush(page);
    x.fillStyle = RED;
    x.fillRect(0, 0, W, H);
    dots(x, W, H, { pitch: 26, angle: 0.42, color: '#a80615', tone: (u, v) => step(0.3, 1.1, v * 0.6 + (1 - u) * 0.55) * 0.95 });
    x.fillStyle = GOLD;
    x.beginPath();
    if (S.tall) [[0, H * 0.13], [W, H * 0.03], [W, H * 0.44], [0, H * 0.53]].forEach((p) => x.lineTo(...p));
    else [[W * 0.63, 0], [W, 0], [W, H], [W * 0.5, H]].forEach((p) => x.lineTo(...p));
    x.fill();
    lay(x, 'tooth', 'overlay', 0.5, W, H);
    lay(x, 'folds', 'hard-light', 0.36, W, H, { ox: 300, oy: 140, scale: 2.4 });
    put(page, 0, 0, wall, { z: 0 }).classList.add('page');
    parts = { hero: el('div', 'layer', wall), name: el('div', 'layer', wall), faces: [], tiers: [] };

    BULLIES.forEach((b, i) => {
      const { cell, cols, grid: [gx, gy] } = S;
      const c = i % cols;
      const r = floor(i / cols);
      const card = el('button', 'wanted', wall, b.name);
      const s = cell - 14;
      card.style.cssText = `left:${gx + c * cell + (r % 2) * cell * 0.3}px;top:${gy + r * cell + (c % 2) * 8}px;width:${s}px;height:${s}px;rotate:${[-3, 2, -1, 3, -2, 1][(i * 5) % 6]}deg`;
      const scrap = (fill) => piece({ w: s, h: s, pts: [[3, 0], [s, 4], [s - 4, s], [0, s - 3]], sides: 'cctc', seed: 50 + i, fill, amp: 4, core: 8, shadow: [4, 7, 6, 0.45], fold: 0.35, pad: 24 });
      put(scrap(IVORY), 0, 0, card).classList.add('idle');
      put(scrap(GOLD), 0, 0, card).classList.add('hot');
      const face = copy(art.foe(b.kind, 'ready', 'thumb'));
      const z = (s * 1.02) / (face.width - face.pad);
      put(face, (s - (face.width - face.pad * 2) * z) / 2, (s - (face.height - face.pad * 2) * z) / 2, card, { size: z });
      card.onclick = () => choose(i);
      card.onpointerenter = (e) => e.pointerType === 'mouse' && choose(i);
      card.onfocus = () => choose(i);
      parts.faces.push(card);
    });

    TIERS.forEach((name, i) => {
      const b = el('button', 'tier', wall, name);
      const s = 84 * k;
      b.style.cssText = `left:${S.tiers[0] + i * (s + 10)}px;top:${S.tiers[1] - i * 8}px;width:${s}px;height:${s}px`;
      for (const on of [false, true]) {
        const c = piece({ w: s, h: s, pts: [[0, 4], [s - 4, 0], [s, s - 4], [5, s]], sides: 'cctc', seed: 70 + i, fill: on ? GOLD : INK, amp: 4, core: 7, shadow: [4, 7, 5, 0.5], fold: 0.3, pad: 20, paint(z, w, h) {
          // One, two or three angry brows. No words needed.
          z.fillStyle = on ? INK : '#8d8473';
          for (let n = 0; n <= i; n++) {
            const y = h / 2 + (n - i / 2) * h * 0.25;
            z.beginPath();
            [[0.16, -0.12], [0.5, 0.06], [0.84, -0.12], [0.84, 0.03], [0.5, 0.21], [0.16, 0.03]].forEach(([a, d]) => z.lineTo(a * w, y + (d - 0.045) * h));
            z.fill();
          }
        } });
        put(c, 0, 0, b).classList.add(on ? 'hot' : 'idle');
      }
      b.onclick = () => {
        tier = i + 1;
        mark();
      };
      parts.tiers.push(b);
    });

    const go = el('button', 'go', wall, 'Fight');
    go.style.cssText = `left:${S.go[0]}px;top:${S.go[1]}px;width:${330 * k}px;height:${108 * k}px`;
    put(piece({ w: 330 * k, h: 108 * k, pts: [[0, 12], [322, 0], [330, 96], [12, 108]].map((p) => p.map((n) => n * k)), sides: 'tctc', seed: 31, fill: INK, core: 10 }), 0, 0, go, { rot: -3 });
    put(word('FIGHT', { w: 270 * k, h: 66 * k, fill: GOLD, worn: 0.3, seed: 6 }), 32 * k, 20 * k, go, { rot: -3, z: 2 });
    go.onclick = () => onPick(BULLIES[at].kind, tier);
    parts.go = go;
    const back = el('button', 'back', wall, 'Back');
    back.style.cssText = `left:${22 * k}px;top:${18 * k}px;width:${84 * k}px;height:${72 * k}px`;
    put(piece({ w: 84 * k, h: 72 * k, sides: 'ctcc', seed: 9, fill: PAPER, amp: 4, core: 6, shadow: [4, 7, 5, 0.5], fold: 0.3, paint(z, w, h) {
      z.fillStyle = INK;
      z.beginPath();
      [[0.14, 0.5], [0.52, 0.12], [0.52, 0.36], [0.86, 0.36], [0.86, 0.64], [0.52, 0.64], [0.52, 0.88]].forEach(([a, b]) => z.lineTo(a * w, b * h));
      z.fill();
    } }), 0, 0, back, { rot: -4 });
    back.onclick = () => api.hide();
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
      b.setAttribute('aria-pressed', i === tier - 1);
    });
    for (const [name, list] of [['tiers', parts.tiers], ['go', [parts.go]]]) for (const b of list) b.classList.toggle('near', row === name);
  }

  // The big picture and his name change with the cursor.
  function show(still) {
    const b = BULLIES[at];
    setGrain(S.u * min(devicePixelRatio || 1, 2));
    parts.hero.replaceChildren();
    const c = copy(art.foe(b.kind, 'laugh', 'card'));
    const [hx, hy, hh] = S.hero;
    const size = hh / c.height;
    put(c, hx - (c.width * size) / 2 + c.pad * size, hy - hh / 2 + c.pad * size, parts.hero, { size, rot: 3 });
    parts.name.replaceChildren();
    const words = b.name.toUpperCase().split(' ');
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
  function tip(still) {
    const b = BULLIES[at];
    const n = b.name.split(' ').length;
    parts.tip?.remove();
    setGrain(S.u * min(devicePixelRatio || 1, 2));
    parts.tip = put(slip(tier > 1 ? b.more : b.line, { h: S.tall ? 70 : 54, seed: 40 + at }), S.name[0] + 16, S.name[1] + (n > 1 ? 295 : 222), parts.name, { rot: -3, z: 4 });
    parts.tip.setAttribute('role', 'img');
    parts.tip.setAttribute('aria-label', tier > 1 ? b.more : b.line);
    if (!still) animate(parts.tip, [{ transform: 'translateX(-420px)' }, { transform: 'none' }], { delay: 90, duration: 150, easing: SLAM });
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
    animate(wall.querySelector('.page'), [{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 200, easing: DROP });
    parts.faces.forEach((f, i) => animate(f, [{ transform: 'scale(2.2)', opacity: 0 }, { transform: 'none', opacity: 1 }], { delay: 200 + i * 22, duration: 120, easing: DROP }));
    [parts.hero, parts.name, parts.go, ...parts.tiers].forEach((e, i) => animate(e, [{ transform: `translateX(${i ? -S.W : S.W}px)` }, { transform: 'none' }], { delay: 160 + i * 40, duration: 220, easing: SLAM }));
  }

  addEventListener('resize', () => open && build());

  const api = {
    get open() { return open; },
    show() {
      open = true;
      play('paste');
      wall.hidden = false;
      build();
      arrive();
      parts.faces[at].focus({ preventScroll: true });
    },
    hide() {
      if (open) play('back');
      open = false;
      wall.hidden = true;
      wall.replaceChildren();
    },
    act(name) {
      const { cols } = S;
      if (name === 'back') return api.hide();
      if (name === 'ok') return onPick(BULLIES[at].kind, tier);
      if (row === 'faces') {
        if (name === 'left' || name === 'right') choose((at + (name === 'left' ? -1 : 1) + BULLIES.length) % BULLIES.length);
        else if (name === 'up') choose(at >= cols ? at - cols : at);
        else if (at + cols < BULLIES.length) choose(at + cols);
        else row = 'tiers';
      } else if (name === 'up') row = 'faces';
      else if (name === 'left') tier = Math.max(1, tier - 1);
      else if (name === 'right') tier = min(3, tier + 1);
      return mark();
    },
  };
  return api;
}
