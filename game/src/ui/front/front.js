// The front door. The bullies have pasted their king over the whole valley and
// Pip has just come through him. Behind the hole is the live scene; everything
// else is paper, printed once and moved as sheets.
import { DEEP, GOLD, INK, IVORY, PAPER, PINK, RED, brush, dice, setGrain, sheet, step, stick } from '../../print/ink.js';
import { dots, edge, piece, trace } from '../../print/paper.js';
import { lay } from '../../print/texture.js';
import { type } from '../../print/type.js';
import { KEYMAP, makePad } from '../input/pad.js';
import { DROP, SLAM, copy, el, makeColumn, mover, put } from '../kit/desk.js';
import { printLogo } from '../kit/logo.js';
import { makePaper } from '../hud/paper.js';
import { makePicker } from './picker.js';
import { makeStickers } from '../../print/stickers.js';

const { sin, cos, PI, min, max, hypot, atan2 } = Math;

// Who stands for each choice, for everybody who cannot read yet.
const FACES = {
  valley: ['foe', 'king'], watch: ['pip', 'win'], isles: ['foe', 'queen'], city: ['foe', 'crane'], arcade: ['foe', 'bonk'], practice: ['foe', 'boing'],
  trailer: ['pip', 'flow'], full: ['pip', 'win'],
};
const WATCH = ['trailer', 'full', 'back'];

// Where things go for a window of this shape. Sizes are design units, `u` is
// how many pixels one of them is.
export function plan(w, h, rows = 6, inset = { top: 0, left: 0, bottom: 0 }) {
  if (h > w) {
    const u = min(w / 1000, h / 1750);
    const W = w / u;
    const H = h / u;
    const menu = { x: 0, pitch: 96, hot: 184, size: 1.4 };
    menu.y = H - inset.bottom / u - 60 - menu.hot - menu.pitch * (rows - 1);
    const y = 60 + inset.top / u;
    return { u, W, H, tall: true, logo: [(W - 860) / 2, y, 1.06], menu, hole: [W * 0.52, (y + 330 + menu.y) / 2 - 62, min(500, W * 0.47), min(520, (menu.y - y - 200) / 2)], pip: 0.75 };
  }
  const short = h < 560;
  const u = min(w / 1480, h / (short ? 720 : 1000));
  const W = w / u;
  const H = h / u;
  const x = inset.left / u;
  return short
    ? { u, W, H, short, logo: [30 + x, 10, 0.68], menu: { x, y: 306, pitch: 57, hot: 122, size: 0.9 }, hole: [W - 370, H * 0.48, 330, 318], pip: 0.72 }
    : { u, W, H, logo: [32 + x, 58, 1], menu: { x, y: H * 0.505, pitch: 66, hot: 150, size: 1, dent: [22, 34, 40, 24, 36, 28] }, hole: [W - 450, H * 0.48, 430, 425], pip: 0.92 };
}

export function makeFront(root, { modes, order, best, onStart, onSound, reduce = false, renderer, play = () => {} }) {
  const doc = root.ownerDocument;
  const art = makeStickers(renderer);
  const paper = makePaper(root.parentNode, { reduce, art, play });
  const pad = makePad();
  const wall = el('div', 'wall', root);
  const main = [order[0], 'watch', ...order.slice(1)];
  const names = { watch: 'Watch', trailer: 'Trailer', full: 'Full run', back: 'Back' };
  for (const id of order) names[id] = modes[id].name;
  let list = main;
  let L = null;
  let layers = {};
  let menu = null;
  let loud = null;
  let open = false;
  let going = '';
  let clock = 0;
  let silent = false;
  let built = '';
  let wait = 0;
  let picker = null;
  let last = main[0];

  const animate = mover(reduce);

  function printWall() {
    const { W, H, hole: [cx, cy, rx, ry] } = L;
    const r = dice(4);
    const N = 15;
    const hole = Array.from({ length: N }, (_, i) => {
      const a = (i / N) * PI * 2 - 0.3 + (r() - 0.5) * 0.2;
      const k = 0.84 + 0.3 * r();
      return [cx + cos(a) * rx * k, cy + sin(a) * ry * k];
    });
    const rim = edge(hole, 'T', 9, { amp: 9, core: -15 }).out;
    const poster = sheet(W, H);
    const x = brush(poster);
    x.fillStyle = GOLD;
    x.fillRect(0, 0, W, H);
    dots(x, W, H, { pitch: 26, angle: 0.42, color: '#ffa800', tone: (u, v) => step(0.35, 1.2, v + 0.35 * (1 - u)) * 0.75 });
    const size = L.tall ? W * 1.25 : H * 1.18;
    x.save();
    x.translate(L.tall ? -W * 0.12 : -H * 0.3, L.tall ? H * 0.42 : H * 0.02);
    x.rotate(-0.05);
    x.drawImage(art.wall(), 0, 0, size, size);
    x.restore();
    // Pasted in lengths that never quite meet.
    for (const [X, dy] of L.tall ? [[W * 0.6, 8]] : [[W * 0.342, 9], [W * 0.678, -9]]) {
      const cut = (X * poster.width) / W;
      x.drawImage(poster, cut, 0, poster.width - cut, poster.height, X, dy, W - X, H);
      x.fillStyle = 'rgba(20,18,31,.4)';
      x.fillRect(X - 1, 0, 3, H);
      x.fillStyle = 'rgba(255,255,255,.5)';
      x.fillRect(X + 2, 0, 2, H);
      const g = x.createLinearGradient(X - 26, 0, X, 0);
      g.addColorStop(0, 'rgba(60,30,0,0)');
      g.addColorStop(1, 'rgba(60,30,0,.28)');
      x.fillStyle = g;
      x.fillRect(X - 26, 0, 26, H);
    }
    lay(x, 'tooth', 'overlay', 0.5, W, H);
    lay(x, 'folds', 'hard-light', 0.34, W, H, { ox: 90, oy: 40, scale: 2.4 });
    // The part he knocks out when the title arrives.
    const plug = sheet(W, H, 0.75);
    trace(brush(plug), rim);
    brush(plug).clip();
    stick(brush(plug), poster);
    x.fillStyle = '#000';
    x.globalCompositeOperation = 'destination-out';
    trace(x, rim);
    x.fill();

    // The shadow the poster throws into the hole. Small is soft enough.
    const shade = sheet(W, H, 0.125);
    const s = brush(shade);
    s.fillStyle = 'rgba(12,10,24,.7)';
    s.fillRect(0, 0, W, H);
    s.globalCompositeOperation = 'destination-out';
    s.fillStyle = '#000';
    for (let i = 0; i < 6; i++) {
      s.globalAlpha = 0.35;
      trace(s, rim.map(([a, b]) => [cx + (a - cx) * (0.9 + i * 0.022) + 26, cy + (b - cy) * (0.9 + i * 0.022) + 38]));
      s.fill();
    }
    put(shade, 0, 0, layers.under);
    put(poster, 0, 0, layers.poster).className = 'sheet';
    put(plug, 0, 0, layers.poster, { z: 9 }).className = 'plug';
    plug.hidden = true;

    // Flaps of torn paper around the rim. They stir in the wind.
    const flap = (i, len, skew, seed) => {
      const [ax, ay] = hole[i];
      const [bx, by] = hole[(i + 1) % N];
      const mx = (ax + bx) / 2;
      const my = (ay + by) / 2;
      const l = hypot(mx - cx, my - cy);
      const nx = (mx - cx) / l;
      const ny = (my - cy) / l;
      const tip = [mx + nx * len - ny * skew, my + ny * len + nx * skew];
      const bend = [ax + (tip[0] - ax) * 0.55 + nx * 18, ay + (tip[1] - ay) * 0.55 + ny * 18];
      const pts = [[ax, ay], bend, tip, [bx, by]];
      const x0 = min(...pts.map((p) => p[0]));
      const y0 = min(...pts.map((p) => p[1]));
      const p = piece({
        w: max(...pts.map((q) => q[0])) - x0, h: max(...pts.map((q) => q[1])) - y0, pts: pts.map(([a, b]) => [a - x0, b - y0]), sides: 'ttTc', seed, fill: PAPER, amp: 5, core: 0,
        shadow: [16, 24, 18, 0.5], fold: 0.5, grit: 0.7, pad: 60, paint(z) {
          const g = z.createLinearGradient(mx - x0, my - y0, tip[0] - x0, tip[1] - y0);
          g.addColorStop(0, '#8e8778');
          g.addColorStop(0.12, '#cfc7b4');
          g.addColorStop(0.5, PAPER);
          g.addColorStop(1, '#e2dac7');
          z.fillStyle = g;
          z.fillRect(-99, -99, 2000, 2000);
        },
      });
      put(p, x0, y0, layers.poster, { z: 2 }).className = 'flap';
      p.style.transformOrigin = `${mx - x0 + 60}px ${my - y0 + 60}px`;
      const axis = atan2(by - ay, bx - ax);
      const lift = (deg) => `rotate3d(${cos(axis).toFixed(3)},${sin(axis).toFixed(3)},0,${deg}deg)`;
      animate(p, [{ transform: lift(0) }, { transform: lift(30 + (seed % 3) * 7) }], { duration: 1300 + seed * 170, direction: 'alternate', iterations: Infinity, easing: 'ease-in-out' });
    };
    [[1, 120, 30], [3, 150, -30], [4, 95, 20], [6, 130, 25], [8, 165, -10], [9, 110, 40], [11, 150, 20], [12, 120, -40], [14, 110, 10]].forEach(([i, l, k], n) => flap(i, l * L.pip, k, n + 3));
  }

  function printPip() {
    const { hole: [cx, cy], pip: k } = L;
    const { body, fist } = art.burst();
    const size = 1.02 * k;
    const X = cx - (body.width * size) / 2 + (body.pad + 84) * k;
    const Y = cy - (body.height * size) / 2 + (body.pad + 60) * k;
    put(copy(body), X, Y, layers.body, { size });
    // His head comes out in front of the poster, his feet stay behind it.
    put(copy(body), X, Y, layers.head, { size }).style.clipPath = 'polygon(0 0,100% 0,100% 30%,68.6% 37%,68.6% 50%,0 50%)';
    put(copy(fist), X, Y, layers.fist, { size }).className = 'glove';
  }

  function printMenu(i = 0) {
    menu?.nav.remove();
    menu = makeColumn(layers.front, {
      m: { ...L.menu, long: L.tall ? 480 : 600 }, slab: { fill: RED, dots: '#a80615', ink: IVORY }, onPick: pick, play, animate, list: list.map((id) => {
        const [who, name] = FACES[id] || [];
        const letter = modes[id] && best(id)?.letter;
        return { id, name: names[id], face: who && (who === 'pip' ? art.pip(name, 'thumb') : art.foe(name, 'ready', 'thumb')), stamp: letter && { text: letter, fill: PINK } };
      }),
    });
    menu.start(i);
  }

  // Swaps the column for another one.
  function turn(next, i = 0) {
    list = next;
    setGrain(L.u * min(devicePixelRatio || 1, 2));
    printMenu(i);
    menu.flyIn();
    menu.grab();
  }

  function printSound() {
    const k = L.tall ? 1.3 : 0.9;
    loud = el('button', 'loud', layers.front);
    loud.style.cssText = `right:${26 * k}px;bottom:${26 * k}px;width:${100 * k}px;height:${100 * k}px`;
    loud.onclick = () => onSound();
    const disc = Array.from({ length: 16 }, (_, i) => {
      const a = (i / 16) * PI * 2;
      const r = i % 2 ? 50 : 44;
      return [(50 + cos(a) * r) * k, (50 + sin(a) * r) * k];
    });
    for (const off of [false, true]) {
      put(piece({
        w: 100 * k, h: 100 * k, pts: disc, sides: 't', seed: 12, fill: off ? INK : PINK, amp: 3 * k, core: 7 * k, shadow: [5, 8, 6, 0.5], fold: 0.3, paint(x, w, h) {
          if (!off) dots(x, w, h, { pitch: 9 * k, color: DEEP, tone: (u, v) => step(0.3, 1, u * 0.5 + v * 0.6) });
          x.scale(k, k);
          x.fillStyle = x.strokeStyle = off ? '#6b6680' : IVORY;
          trace(x, [[22, 40], [36, 40], [54, 25], [54, 75], [36, 60], [22, 60]]);
          x.fill();
          x.lineWidth = 6;
          for (const r of off ? [] : [14, 25]) {
            x.beginPath();
            x.arc(55, 50, r, -0.8, 0.8);
            x.stroke();
          }
          if (!off) return;
          x.strokeStyle = RED;
          x.lineWidth = 9;
          x.beginPath();
          x.moveTo(22, 76);
          x.lineTo(78, 24);
          x.stroke();
        },
      }), 0, 0, loud).className = off ? 'off' : 'live';
    }
    muted(silent);
  }

  function muted(on) {
    silent = on;
    loud?.classList.toggle('silent', on);
    loud?.setAttribute('aria-label', on ? 'Turn sound on' : 'Turn sound off');
  }

  // Everything is printed for one shape of window, and again when it changes.
  function build() {
    const w = innerWidth;
    const h = innerHeight;
    if (built === `${w}x${h}`) return;
    built = `${w}x${h}`;
    // The safe area of a phone, asked of the browser the only way it answers.
    const probe = el('div', 'probe', root);
    const { paddingTop, paddingLeft, paddingBottom } = getComputedStyle(probe);
    L = plan(w, h, main.length, { top: parseFloat(paddingTop) || 0, left: parseFloat(paddingLeft) || 0, bottom: parseFloat(paddingBottom) || 0 });
    probe.remove();
    setGrain(L.u * min(devicePixelRatio || 1, 2));
    wall.replaceChildren();
    wall.style.cssText = `width:${L.W}px;height:${L.H}px;scale:${L.u}`;
    layers = Object.fromEntries(['under', 'body', 'poster', 'head', 'front', 'fist'].map((n) => [n, el('div', `layer ${n}`, wall)]));
    // The name in focus is long, his fist is large. The name wins.
    layers.front.style.zIndex = 1;
    printWall();
    printPip();
    printLogo(layers.front, ...L.logo);
    printMenu(max(0, list.indexOf(last)));
    printSound();
  }

  // The poster slaps on, he comes through it, the name lands on top.
  function arrive() {
    if (reduce) return;
    const { hole: [cx, cy] } = L;
    const plug = layers.poster.querySelector('.plug');
    const T = 480;
    const sound = (name, ms) => setTimeout(() => open && !going && play(name), ms);
    sound('paste', 90);
    sound('through', T);
    sound('stamp', T + 330);
    sound('uiSlam', T + 420);
    for (const c of [layers.poster.querySelector('.sheet'), plug]) animate(c, [{ transform: 'translateY(-104%) skewX(3deg)' }, { transform: 'none' }], { duration: 230, easing: DROP });
    plug.hidden = false;
    animate(plug, [{ transform: 'none', opacity: 1 }, { transform: 'scale(1.06)', opacity: 1, offset: 0.2 }, { transform: 'scale(1.9) rotate(9deg)', opacity: 0 }], { delay: T, duration: 240, easing: 'ease-out', fill: 'both', composite: 'add' })
      .onfinish = () => (plug.hidden = true);
    plug.style.transformOrigin = `${cx}px ${cy}px`;
    for (const f of layers.poster.querySelectorAll('.flap')) f.animate([{ opacity: 0 }, { opacity: 0 }], { duration: T });
    for (const n of ['body', 'head', 'fist']) {
      const small = n === 'fist' ? 0.1 : 0.45;
      layers[n].style.transformOrigin = `${cx}px ${cy}px`;
      animate(layers[n], [{ scale: small, opacity: 0 }, { scale: small, opacity: 1, offset: 0.01 }, { scale: n === 'fist' ? 1.22 : 1.07, offset: 0.55 }, { scale: 1, opacity: 1 }], { delay: T - 20, duration: 300, easing: DROP });
    }
    animate(wall, [0, 18, -14, 9, -5, 0].map((d) => ({ transform: `translate(${d}px,${-d * 0.7}px)` })), { delay: T + 60, duration: 260 });
    [...layers.front.querySelector('.logo').children].forEach((c, i) => animate(c, [{ transform: i ? 'scale(2.4)' : 'translateX(-110%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { delay: T + 180 + i * 90, duration: 130, easing: i ? DROP : SLAM }));
    menu.flyIn(T + 330);
    animate(loud, [{ scale: 0 }, { scale: 1 }], { delay: T + 620, duration: 200, easing: SLAM });
  }

  function pick(id) {
    if (!open || going || picker?.open) return;
    if (list === main) last = id;
    if (id === 'watch' || id === 'back') play(id === 'back' ? 'back' : 'select');
    if (id === 'watch') turn(WATCH);
    else if (id === 'back') turn(main, main.indexOf('watch'));
    else if (id === 'trailer') start(order[0], { trailer: true });
    else if (id === 'full') start(order[0], { watch: true });
    else if (id === 'practice') {
      picker ??= makePicker(root, { art, reduce, play, onPick: (foe, tier) => start('practice', { foe, tier }) });
      picker.show();
    } else start(id);
  }

  // His fist comes at the lens. By the time it fills it, the page is there.
  function start(id, options) {
    going = options?.trailer ? 'trailer' : id;
    if (!reduce && !picker?.open) {
      layers.fist.style.transformOrigin = '40% 70%';
      animate(layers.fist, [{ scale: 1 }, { scale: 0.86, offset: 0.35 }, { scale: 5 }], { duration: 210, easing: 'ease-in', fill: 'forwards' });
    }
    setTimeout(() => onStart(id, options), reduce ? 0 : 150);
  }

  function act(name) {
    if (!open || going) return;
    if (picker?.open) picker.act(name);
    else if (name === 'back') {
      if (list !== main) turn(main, main.indexOf('watch'));
    } else menu.act(name);
  }

  addEventListener('resize', () => {
    if (!open) return;
    clearTimeout(wait);
    wait = setTimeout(() => open && build(), 120);
  });

  return {
    async home() {
      open = true;
      going = '';
      paper.clear();
      picker?.hide();
      root.hidden = false;
      await type();
      if (!open) return;
      list = main;
      built = '';
      build();
      arrive();
      pad.settle();
    },
    leave() {
      open = false;
      picker?.hide();
      root.hidden = true;
      // These sheets are large and the game needs the room.
      wall.replaceChildren();
      built = '';
    },
    // Covers the screen, does the slow thing behind it, and opens again.
    async curtain(run, title = names[going || order[0]] || '') {
      await paper.page(title);
      // One clean frame first: the slow thing freezes the page.
      const settled = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      await settled();
      await run();
      await settled();
      paper.tear();
    },
    muted,
    key(e) {
      const name = KEYMAP[e.code];
      if (!name || !open) return false;
      if (doc.activeElement === loud && name === 'ok') return false;
      e.preventDefault();
      if (!e.repeat || name !== 'ok') act(name);
      return true;
    },
    tick(dt) {
      if (!open || !built) return;
      for (const name of pad.read()) act(name);
      if (reduce || going) return;
      clock += dt;
      const body = `translate(${(sin(clock * 0.8) * 5).toFixed(2)}px,${(sin(clock * 1.9) * 7).toFixed(2)}px) rotate(${(sin(clock * 0.95) * 0.5).toFixed(3)}deg)`;
      layers.body.style.transform = layers.head.style.transform = body;
      layers.fist.style.transform = `translate(${(sin(clock * 1.1 + 1) * 12).toFixed(2)}px,${(sin(clock * 1.9 - 0.9) * 15).toFixed(2)}px) rotate(${(sin(clock * 1.3) * 1.2).toFixed(3)}deg)`;
    },
  };
}
