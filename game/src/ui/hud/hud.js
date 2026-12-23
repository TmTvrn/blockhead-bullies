// What you see while you play. Pip's things are white, black and pink, the
// bullies' are red and yellow, and nothing stands in the middle.
import { makeCards } from '../cards/cards.js';
import { makePaper } from '../paper/paper.js';
import { makePages } from '../pages/pages.js';
import { el } from '../kit/desk.js';
import { mover } from '../kit/motion.js';
import { boardOf, onReshape, safeArea, sharpen } from '../kit/window.js';
import { makeStickers } from '../../print/stickers.js';
import { type } from '../../print/type.js';
import { arena } from './widgets/arena.js';
import { bell } from './widgets/bell.js';
import { boss } from './widgets/boss.js';
import { calls } from './widgets/calls.js';
import { crew } from './widgets/crew.js';
import { health } from './widgets/health.js';
import { hint } from './widgets/hint.js';
import { loot } from './widgets/loot.js';
import { spar } from './widgets/spar.js';
import { streak } from './widgets/streak.js';
import { takeover } from './widgets/takeover.js';
import { thumbs } from './widgets/thumbs.js';

// A widget prints itself on the desk it is given and hands back what it can do:
//   update(view)     every frame. It moves sheets only when a value has changed.
//   event(e, stage)  something happened.
//   hint(asked)      every frame: the prompt that is due, or null.
// It lives until the next run or the next shape of window, so whatever it
// remembers starts afresh with it.
const WIDGETS = [health, loot, arena, spar, crew, streak, hint, boss, bell, calls, thumbs];

const watching = () => document.body.classList.contains('watching');
const reeling = () => document.body.classList.contains('reel');

export function makeHud(host, { device, release, reduce = false, renderer, play }) {
  const root = el('div', 'hud', host);
  const board = el('div', 'board', root);
  const corners = el('div', 'corners', board);
  const art = makeStickers(renderer);
  const animate = mover(reduce);
  const paper = makePaper(root, { reduce, art, play });
  let S = null;
  let widgets = [];
  let live = false;
  let id = '';
  let view = null;
  // The places he has been to on this run.
  let seen = new Set();
  root.hidden = true;

  const api = {
    show, update, event, mode,
    hint(asked) {
      for (const w of widgets) w.hint?.(asked);
    },
    // Who arrives is told by his kind, a place by its name.
    card(data) {
      if (reeling()) return;
      if (data.kind) cards.villain(data);
      else cards.act(data, lane());
    },
    trailer: (card) => S && cards.reel.show(card),
    pause: (on) => (on ? pages.open('pause', { id, foe: view?.mode?.foe }) : pages.close('pause')),
    results(run) {
      if (!run) return pages.close('results');
      api.hint(null);
      cards.clear();
      return pages.open('results', run);
    },
    muted: (on) => pages.muted(on),
    onAction: null, onTakeover: null, onSound: null,
  };
  const onTakeover = () => api.onTakeover?.();
  const cards = makeCards({ board, plan: () => S, art, paper, animate, reduce, reeling, onPlay: onTakeover });
  // Prompts and the bully's bar lie above the cards.
  const floor = el('div', 'floor', board);
  const pages = makePages(root, {
    plan: () => S, art, animate, reduce, play, device, release, onAction: (...said) => api.onAction?.(...said), onSound: () => api.onSound?.(),
  });

  // Between his health and his marbles, or under them on a narrow screen.
  const lane = () => (S.tall ? { y: 640 } : { y: 34, h: 70, from: (device() === 'touch' ? 710 : 600) * S.g, to: S.W - 340 * S.g });

  function clear() {
    widgets = [];
    corners.replaceChildren();
    floor.replaceChildren();
  }

  function corner(x, y) {
    const c = el('div', 'corner', corners);
    c.style.cssText = `left:${x}px;top:${y}px;scale:${S.g}`;
    return c;
  }

  function build() {
    if (!innerWidth) return;
    S = boardOf(innerWidth, innerHeight);
    const safe = safeArea(root);
    const [top, right, left] = [safe.top, safe.right, safe.left].map((px) => px / S.u);
    board.style.cssText = `width:${S.W}px;height:${S.H}px;scale:${S.u}`;
    clear();
    const desk = {
      S, inset: left, left: corner(20 + left, 16 + top), right: corner(S.W - 6 - right, 16 + top), floor, art, animate, reduce, device, cards, lane, seen, onTakeover, busy: () => pages.up,
      // For whatever is printed later than now.
      sharpen: (g = S.g) => sharpen(S.u * g),
    };
    // The trailer shows none of it, only the way in.
    const cast = [...(reeling() ? [] : WIDGETS), ...(watching() ? [takeover] : [])];
    widgets = cast.map((make) => {
      desk.sharpen();
      return make(desk);
    });
  }

  function update(now) {
    view = now;
    for (const w of widgets) w.update?.(now);
  }

  function event(e, stage) {
    for (const w of widgets) w.event?.(e, stage);
  }

  function mode(next, { trailer }) {
    id = next;
    if (live && reeling()) cards.reel.prepare(trailer().clips);
  }

  function onKey(e) {
    if (pages.key(e)) e.stopPropagation();
  }

  function show(on) {
    live = on;
    root.hidden = !on;
    cards.clear();
    pages.close();
    removeEventListener('keydown', onKey, true);
    if (!on) return clear();
    // The title asked for the typefaces long before.
    type();
    seen = new Set();
    build();
    return addEventListener('keydown', onKey, true);
  }

  onReshape(() => {
    if (!live) return;
    cards.clear();
    build();
    if (reeling()) cards.reel.bars();
    pages.redraw();
  });

  return api;
}
