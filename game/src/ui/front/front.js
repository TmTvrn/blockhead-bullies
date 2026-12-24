// The front door. The bullies have pasted their king over the whole valley and
// Pip has just come through him. Behind the hole is the live scene; everything
// else is paper, printed once and moved as sheets.
import { IVORY, PINK, RED } from '../../print/ink.js';
import { makeStickers } from '../../print/stickers.js';
import { TILT, titlePlan } from '../../print/titlePlan.js';
import { RUST } from '../../print/tones.js';
import { type } from '../../print/type.js';
import { KEYMAP, makeMenuKeys } from '../input/menuKeys.js';
import { makeColumn } from '../kit/column.js';
import { copy, el, put, seat } from '../kit/desk.js';
import { printLogo } from '../kit/logo.js';
import { mover } from '../kit/motion.js';
import { makeSpeaker } from '../kit/sticker.js';
import { onReshape, safeArea, sharpen } from '../kit/window.js';
import { makePicker } from '../pages/picker.js';
import { makePaper } from '../paper/paper.js';
import { SOUNDS, arrive } from './arrival.js';
import { hangPoster } from './poster.js';
import { arrow, clapper, makeWatch } from './signs.js';

const { max, sin } = Math;

// Who stands for each place, for everybody who cannot read yet.
const FACES = { valley: 'king', isles: 'queen', city: 'crane', arcade: 'bonk', practice: 'boing' };
const WATCH = ['trailer', 'full', 'back'];
// From the lowest to the top. His head comes out in front of the poster, his
// feet stay behind it.
const LAYERS = ['under', 'body', 'poster', 'head', 'front', 'fist'];
const HEAD = 'polygon(0 0,100% 0,100% 30%,68.6% 37%,68.6% 50%,0 50%)';

const nextFrame = () => new Promise((r) => requestAnimationFrame(r));

export function makeFront(root, { modes, order, best, onStart, onSound, reduce = false, renderer, play }) {
  const art = makeStickers(renderer);
  const paper = makePaper(root.parentNode, { reduce, art, play });
  const pad = makeMenuKeys();
  const wall = el('div', 'wall', root);
  const animate = mover(reduce);
  const names = { trailer: 'Trailer', full: 'Full run', back: 'Back' };
  for (const id of order) names[id] = modes[id].name;
  // The places to play. The other column is WATCH.
  let list = order;
  let last = order[0];
  // Everything that hangs on the wall now, or null.
  let title = null;
  let picker = null;
  let silent = false;
  let open = false;
  let going = '';
  let clock = 0;

  function printPip({ hole: [cx, cy], pip: k }, { body: low, head, fist: near }) {
    const { body, fist } = art.burst();
    const size = 1.02 * k;
    const x = cx - (body.width * size) / 2 + (body.pad + 84) * k;
    const y = cy - (body.height * size) / 2 + (body.pad + 60) * k;
    put(copy(body), x, y, low, { size });
    put(copy(body), x, y, head, { size }).style.clipPath = HEAD;
    put(copy(fist), x, y, near, { size });
  }

  function faceOf(id) {
    if (id === 'trailer') return clapper();
    if (id === 'back') return arrow();
    if (id === 'full') return art.pip('win', 'thumb');
    return art.foe(FACES[id], 'ready', 'thumb');
  }

  // Watching and the sound are no places, so they are not in the column. They
  // belong to its ring all the same, for whoever has no finger to point with.
  function printCorner() {
    const { L: { corner }, layers, stickers } = title;
    for (const { b } of stickers ?? []) b.remove();
    const hang = (b, { x, y, d }) => seat(b, x, y, d, d);
    const watch = hang(makeWatch(layers.front, corner.watch.d, () => pick('watch')), corner.watch);
    const speaker = makeSpeaker(layers.front, corner.speaker.d, () => onSound());
    hang(speaker.b, corner.speaker);
    title.muted = speaker.muted;
    title.muted(silent);
    title.stickers = [{ id: 'watch', b: watch }, { id: 'sound', b: speaker.b }];
  }

  // The column listens to the round buttons, so they are new when it is.
  function printMenu(at) {
    const { L, layers, menu } = title;
    menu?.nav.remove();
    printCorner();
    title.menu = makeColumn(layers.front, {
      m: { ...L.menu, tilt: -TILT }, slab: { fill: RED, dots: RUST, ink: IVORY }, more: title.stickers, onPick: pick, play, animate, list: list.map((id) => {
        const letter = modes[id] && best(id)?.letter;
        return { id, name: names[id], face: faceOf(id), stamp: letter && { text: letter, fill: PINK } };
      }),
    });
    // Tab goes the way the eye does: the places first, then the corner.
    layers.front.append(...title.stickers.map(({ b }) => b));
    title.menu.start(at);
  }

  // Swaps the column for another one.
  function turn(next, at = 0) {
    list = next;
    sharpen(title.L.u);
    printMenu(at);
    title.menu.flyIn();
    title.menu.grab();
  }
  const turnBack = () => turn(order, order.length);

  // Everything is printed for one shape of window, and again when it changes.
  function build() {
    const L = titlePlan(innerWidth, innerHeight, order.length, safeArea());
    sharpen(L.u);
    wall.replaceChildren();
    wall.style.cssText = `width:${L.W}px;height:${L.H}px;scale:${L.u}`;
    const layers = Object.fromEntries(LAYERS.map((n) => [n, el('div', `layer ${n}`, wall)]));
    // The name in focus is long, his fist is large. The name wins.
    layers.front.style.zIndex = 1;
    title = { L, wall, layers, animate, poster: hangPoster({ under: layers.under, over: layers.poster, L, king: art.wall(), animate }) };
    printPip(L, layers);
    title.logo = printLogo(layers.front, ...L.logo);
    printMenu(max(0, list.indexOf(last)));
  }

  function pick(id) {
    if (!open || going || picker?.open) return;
    if (order.includes(id)) last = id;
    if (id === 'watch' && list === order) {
      play('select');
      turn(WATCH);
    } else if (id === 'watch' || id === 'back') {
      play('back');
      turnBack();
    } else if (id === 'trailer') start(order[0], { trailer: true });
    else if (id === 'full') start(order[0], { watch: true });
    else if (id === 'practice') {
      picker ??= makePicker(root, { art, reduce, play, onPick: (foe, tier) => start('practice', { foe, tier }) });
      picker.show();
    } else start(id);
  }

  // His fist comes at the lens. By the time it fills it, the page is there.
  function start(id, options) {
    going = options?.trailer ? 'trailer' : id;
    if (!picker?.open) {
      const { fist } = title.layers;
      fist.style.transformOrigin = '40% 70%';
      animate(fist, [{ scale: 1 }, { scale: 0.86, offset: 0.35 }, { scale: 5 }], { duration: 210, easing: 'ease-in', fill: 'forwards' });
    }
    setTimeout(() => onStart(id, options), reduce ? 0 : 150);
  }

  function act(name) {
    if (!open || going) return;
    if (picker?.open) picker.act(name);
    else if (name !== 'back') title.menu.act(name);
    else if (list !== order) turnBack();
  }

  // He hangs there and breathes, his fist a little ahead of him.
  function sway() {
    const { body, head, fist } = title.layers;
    body.style.transform = head.style.transform = `translate(${(sin(clock * 0.8) * 5).toFixed(2)}px,${(sin(clock * 1.9) * 7).toFixed(2)}px) rotate(${(sin(clock * 0.95) * 0.5).toFixed(3)}deg)`;
    fist.style.transform = `translate(${(sin(clock * 1.1 + 1) * 12).toFixed(2)}px,${(sin(clock * 1.9 - 0.9) * 15).toFixed(2)}px) rotate(${(sin(clock * 1.3) * 1.2).toFixed(3)}deg)`;
  }

  onReshape(() => title && build());

  return {
    get plan() { return title?.L ?? null; },
    // Makes room for a new front door, built another way.
    dispose() {
      this.leave();
      paper.dispose();
      root.replaceChildren();
    },
    async home() {
      open = true;
      going = '';
      paper.clear();
      picker?.hide();
      root.hidden = false;
      await type();
      if (!open) return;
      list = order;
      build();
      if (!reduce) {
        arrive(title);
        for (const [name, ms] of SOUNDS) setTimeout(() => open && !going && play(name), ms);
      }
      pad.settle();
    },
    leave() {
      open = false;
      picker?.hide();
      root.hidden = true;
      // These sheets are large and the game needs the room.
      wall.replaceChildren();
      title = null;
    },
    // Covers the screen, does the slow thing behind it, and opens again.
    async curtain(run, name = names[going || order[0]]) {
      await paper.page(name);
      // One clean frame first: the slow thing freezes the page.
      await nextFrame();
      await nextFrame();
      await run();
      await nextFrame();
      await nextFrame();
      paper.tear();
    },
    muted(on) {
      silent = on;
      title?.muted(on);
    },
    key(e) {
      const name = KEYMAP[e.code];
      if (!name || !title) return false;
      e.preventDefault();
      if (!e.repeat || name !== 'ok') act(name);
      return true;
    },
    tick(dt) {
      if (!title) return;
      for (const name of pad.read()) act(name);
      if (reduce || going) return;
      clock += dt;
      sway();
    },
  };
}
