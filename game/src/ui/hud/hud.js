// What you see while you play. Pip's things are white, black and pink, the
// bullies' are red and yellow, and nothing stands in the middle. Every sheet
// is printed before the picture opens. update() runs every frame and only
// moves sheets, and only when a value has changed.
import { DEEP, GOLD, INK, IVORY, PINK, RED, brush, setGrain, sheet, step } from '../../print/ink.js';
import { dots, piece, trace } from '../../print/paper.js';
import { slip, type, word } from '../../print/type.js';
import { DROP, SLAM, copy, el, mover, pin, put } from '../kit/desk.js';
import { cardLines, makeCards } from './cards.js';
import { makeDigits } from '../kit/digits.js';
import { makePad, KEYMAP } from '../input/pad.js';
import { makePaper } from './paper.js';
import { makeSheets, formatTime } from './sheets.js';
import { makeStickers } from '../../print/stickers.js';
import { disc, glyphs, key, marble, row, sign } from '../kit/tokens.js';
import { drawEmblem } from '../../print/emblem.js';

export { cardLines, formatTime, glyphs };
export const HEALTH = 6;

const { min, max, round, ceil } = Math;
const MOODS = ['ready', 'hurt', 'low', 'flow', 'grin', 'win'];
// Which bully faces fit which moment.
const FOE = { ready: 'ready', open: 'scared', hurt: 'hurt', angry: 'angry' };

export function bossBlocks(hp, most) {
  const n = most > 0 && most <= 16 ? round(most) : 12;
  return { n, full: hp > 0 && most > 0 ? min(n, ceil((hp / most) * n - 1e-6)) : 0 };
}

// The stage the interface is laid out on. `g` makes the corners larger on a
// phone, where a tenth of the screen is not much.
export function stageOf(w, h) {
  const tall = h > w;
  const u = tall ? w / 1000 : min(w / 1600, h / 1000);
  return { u, W: w / u, H: h / u, tall, g: min(w, h) < 560 ? (tall ? 1.14 : 1.42) : 1 };
}

export function makeStageHud(host, { device = 'keys', release, reduce = false, renderer, play = () => {} } = {}) {
  const now = () => (typeof device === 'function' ? device() : device);
  const root = el('div', 'sh', host);
  const board = el('div', 'board', root);
  const corner = el('div', 'corners', board);
  const art = makeStickers(renderer);
  const paper = makePaper(root, { reduce, art, play });
  const animate = mover(reduce);
  const pad = makePad();
  let S = null;
  let built = '';
  let P = {};
  let last = {};
  let live = false;
  let current = {};
  let id = '';
  let quietUntil = 0;
  let moodTimer = 0;
  let mood = '';
  let passing = '';
  let foeTimer = 0;
  let hintKey = '';
  let hintState = null;
  let shownFor = '';
  let poll = 0;
  let seen = new Set();
  root.hidden = true;

  const api = {
    show, update, card, hint, event, mode, trailer,
    pause: (on, options) => sheets.pause(on, { ...options, id, view: current }),
    results: (run) => {
      if (run) {
        hint(null);
        cards.clear();
        paper.clear();
      }
      sheets.results(run);
    },
    muted: (on) => sheets.muted(on),
    onAction: null, onTakeover: null, onExit: null, onSound: null,
  };
  const takeover = () => api.onTakeover?.();
  const cards = makeCards({ board, plan: () => S, art, paper, animate, reduce, onPlay: takeover });
  const sheets = makeSheets(root, { plan: () => S, grain, art, animate, reduce, play, device: now, release, api });

  const changed = (name, value) => {
    if (last[name] === value) return false;
    last[name] = value;
    return true;
  };
  const watching = () => document.body.classList.contains('watching');
  const reeling = () => document.body.classList.contains('reel');
  function grain(k = 1) {
    setGrain(S.u * k * min(devicePixelRatio || 1, 2));
  }

  // ---- Printing ------------------------------------------------------------

  // Pip's face on a torn round, and his health on a torn strip behind it.
  function printLife(g) {
    const me = el('div', 'me', g);
    const W = 60 * HEALTH + 44;
    put(piece({ w: W + 96, h: 84, pts: [[0, 10], [W + 40, -4], [W + 96, 34], [W + 52, 76], [0, 88]], sides: 'ctTtc', seed: 51, fill: INK, core: 9, fold: 0.3, shadow: [5, 9, 7, 0.5] }), 92, 40, me, { rot: -2.5 });
    const bar = el('div', 'cells', me);
    bar.setAttribute('role', 'meter');
    bar.setAttribute('aria-label', 'Pip health');
    bar.setAttribute('aria-valuemin', 0);
    const cell = (fill, tone) => {
      const c = sheet(58, 56);
      const x = brush(c);
      trace(x, [[9, 2], [56, 0], [48, 54], [1, 56]]);
      x.save();
      x.clip();
      x.fillStyle = fill;
      x.fillRect(0, 0, 58, 56);
      if (tone) dots(x, 58, 56, { pitch: 8, color: tone, tone: (u, v) => step(0.25, 1.2, v + u * 0.3) });
      x.restore();
      return c;
    };
    const full = cell(PINK, DEEP);
    const none = cell('#343046');
    P.cells = Array.from({ length: HEALTH }, (_, i) => {
      put(copy(none), 178 + i * 58, 59 - i * 2.5, bar).style.cssText += ';width:58px;height:56px';
      const c = put(copy(full), 178 + i * 58, 59 - i * 2.5, bar, { z: 2 });
      c.style.width = '58px';
      c.style.height = '56px';
      return c;
    });
    P.bar = bar;
    // What he winds up shows as a star growing out from behind him.
    const star = Array.from({ length: 22 }, (_, i) => {
      const a = (i / 22) * Math.PI * 2;
      const k = i % 2 ? 76 : 106;
      return [110 + Math.cos(a) * k, 110 + Math.sin(a) * k];
    });
    P.star = put(piece({ w: 220, h: 220, pts: star, sides: 'c', seed: 4, fill: GOLD, amp: 3, core: 0, fold: 0, shadow: null, paint: (x, w, h) => dots(x, w, h, { pitch: 12, color: '#ff9a00', tone: (u, v) => step(0.4, 1, v) }) }), -14, -22, me);
    P.star.classList.add('charge');
    put(disc(176, 170), 14, 6, me, { z: 2 });
    P.head = el('div', 'head', me);
    P.faces = Object.fromEntries(MOODS.map((m) => [m, pin(art.pip(m, 'face'), 106, 62, 236, P.head)]));
    for (const c of Object.values(P.faces)) c.classList.add('mood');
    P.me = me;
    mood = '';
    passing = '';
    look();
  }

  // Marbles, the three big ones, and the friends who are out.
  function printLoot(g) {
    const loot = el('div', 'loot', g);
    const W = 300;
    P.lootStrip = put(piece({ w: W + 60, h: 200, pts: [[40, 6], [W + 60, -10], [W + 60, 170], [96, 176], [0, 96]], sides: 'tcctT', seed: 63, fill: INK, core: 9, fold: 0.3, shadow: [5, 9, 7, 0.5] }), -W, -6, loot, { rot: 2 });
    P.ball = put(marble(70), -270, 16, loot, { z: 2 });
    P.marbles = put(makeDigits({ h: 54, chars: 3, fill: IVORY, worn: 0.3 }), -188, 24, loot, { z: 2 });
    P.shooters = [0, 1, 2].map((i) => {
      const s = el('i', 'slot', loot);
      s.style.cssText = `left:${-246 + i * 64}px;top:${104 - i * 2}px;width:54px;height:54px`;
      put(marble(54, false), 0, 0, s).classList.add('shut');
      put(marble(54), 0, 0, s).classList.add('free');
      return s;
    });
    P.friend = el('div', 'friend', loot);
    put(disc(104, 96, { fill: IVORY, tone: '#e9cfa6', seed: 8 }), -236, 180, P.friend);
    pin(art.hum(0), -184, 226, 176, P.friend, { z: 2 });
    P.freed = put(makeDigits({ h: 54, chars: 2, fill: IVORY, line: 6, worn: 0.2 }), -124, 206, P.friend, { z: 3 });
    P.loot = loot;
    P.arena = null;
    P.crew = null;
  }

  // The yard: how many points, which round, how long the streak lasts.
  function printArena(g, m) {
    P.loot.hidden = true;
    const box = el('div', 'arena', g);
    put(piece({ w: 420, h: 150, pts: [[34, 4], [420, -10], [420, 128], [70, 146], [0, 70]], sides: 'tcctT', seed: 68, fill: INK, core: 9, fold: 0.3, shadow: [5, 9, 7, 0.5] }), -400, -6, box, { rot: 2 });
    P.score = flush(makeDigits({ h: 60, chars: 6, right: true, fill: IVORY, worn: 0.3 }), 26, 18, box, { z: 2 });
    P.score.style.rotate = '1.5deg';
    // One tick per round, struck through as they fall.
    P.rounds = Array.from({ length: m.rounds }, (_, i) => {
      const s = el('i', 'round', box);
      const w = min(30, 290 / m.rounds - 6);
      s.style.cssText = `left:${-326 + i * (w + 6)}px;top:${96 - i * 0.5}px;width:${w}px;height:28px`;
      for (const [cls, fill] of [['shut', '#4a4560'], ['free', PINK]]) {
        const c = sheet(w, 28);
        const x = brush(c);
        x.fillStyle = fill;
        trace(x, [[4, 0], [w, 0], [w - 4, 28], [0, 28]]);
        x.fill();
        put(c, 0, 0, s).classList.add(cls);
      }
      return s;
    });
    P.arena = box;
    P.times.style.translate = '0 -130px';
  }

  // Practice: the face you are fighting, his level, and how often he lost.
  function printSpar(g, m) {
    P.loot.hidden = true;
    const box = el('div', 'arena', g);
    put(piece({ w: 330, h: 130, pts: [[34, 4], [330, -10], [330, 112], [70, 128], [0, 60]], sides: 'tcctT', seed: 69, fill: INK, core: 9, fold: 0.3, shadow: [5, 9, 7, 0.5] }), -310, 0, box, { rot: 2 });
    const face = el('div', 'rival', box);
    pin(art.foe(m.foe, 'ready', 'thumb'), 100, 96, 190, face, { rot: 4 });
    P.score = put(makeDigits({ h: 72, chars: 2, fill: IVORY, worn: 0.3 }), -138, 24, box, { z: 2 });
    for (let i = 0; i < m.tier; i++) {
      const c = sheet(34, 22);
      const x = brush(c);
      x.fillStyle = RED;
      trace(x, [[0, 0], [17, 10], [34, 0], [34, 12], [17, 22], [0, 12]]);
      x.fill();
      put(c, -50, 74 - i * 20, box, { z: 2 });
    }
    P.arena = box;
  }

  // One cage for everybody who is needed. They spring open one by one.
  function printCrew(m) {
    P.friend.hidden = true;
    P.crew?.remove();
    const per = m.need > 7 ? 7 : m.need;
    const size = m.need > 7 ? 46 : 78;
    P.crew = row(P.loot, art, m.need, size, per);
    P.crew.style.cssText = `left:${-P.crew.w - 24}px;top:190px`;
    P.crew.setAttribute('role', 'img');
  }

  // The bully's own bar: his face, his name, his stripes running out.
  const BAR = 520;
  function printBoss(b) {
    P.boss?.remove();
    grain(S.g);
    const box = el('div', 'boss', board);
    const tall = S.tall;
    const W = BAR + 250;
    const g = tall ? 1.12 : S.g;
    box.style.cssText = tall ? `left:${(S.W - W * g) / 2 + 20}px;top:${640 * S.g}px;scale:${g}` : `left:${(S.W - W * g) / 2}px;top:${S.H - 176 * g}px;scale:${g}`;
    put(piece({ w: BAR + 80, h: 74, pts: [[0, 6], [BAR + 60, -8], [BAR + 80, 40], [BAR + 30, 72], [0, 80]], sides: 'ctTtc', seed: 71, fill: INK, core: 10, fold: 0.3 }), 150, 80, box);
    const well = el('div', 'well', box);
    well.style.cssText = `left:178px;top:92px;width:${BAR}px;height:46px`;
    const c = sheet(BAR, 46);
    const x = brush(c);
    x.fillStyle = GOLD;
    x.fillRect(0, 0, BAR, 46);
    x.fillStyle = RED;
    for (let i = -1; i < BAR / 60 + 1; i++) {
      trace(x, [[i * 60, 46], [i * 60 + 30, 46], [i * 60 + 58, 0], [i * 60 + 28, 0]]);
      x.fill();
    }
    dots(x, BAR, 46, { pitch: 8, color: '#a80615', tone: (u, v) => step(0.5, 1.3, v) });
    P.hurt = el('b', 'lost', well);
    P.stripes = put(c, 0, 0, well, { z: 2 });
    P.well = well;
    well.setAttribute('role', 'meter');
    well.setAttribute('aria-label', `${b.name} health`);
    well.setAttribute('aria-valuemin', 0);
    // Where one round ends and the next begins.
    P.notches = [1, 2].map((i) => {
      const n = sheet(12, 58);
      const y = brush(n);
      y.fillStyle = INK;
      trace(y, [[5, 0], [12, 0], [7, 58], [0, 58]]);
      y.fill();
      put(n, (BAR * i) / 3 - 6, -6, well, { z: 3 });
      return n;
    });
    const name = word(b.name.toUpperCase(), { h: 54, top: [4, -6], depth: [5, 7], line: 6, cut: 5, worn: 0.4, seed: 7 });
    put(name, 176, 26, box, { z: 3, rot: -1.5, size: min(1, (BAR * 0.86) / name.W) });
    put(piece({
      w: 178, h: 170, pts: [[6, 10], [172, 0], [178, 164], [0, 172]], sides: 'ccct', seed: 73, fill: RED, core: 9, fold: 0.34, paint: (z, a, d) => dots(z, a, d, { pitch: 12, color: '#a80615', tone: (e, f) => step(0.9, 0, f) * 0.8 }),
    }), 6, -6, box, { rot: -4, z: 2 });
    P.foes = {};
    P.foeBox = el('div', 'head', box);
    P.kind = b.kind;
    P.boss = box;
    P.foe = '';
    glare('ready');
    animate(box, [{ transform: `translateY(${tall ? -900 : 420}px) rotate(5deg)` }, { transform: 'none' }], { duration: 260, easing: SLAM });
  }

  function glare(name) {
    if (!P.kind || P.foe === name) return;
    P.foe = name;
    P.foes[name] ??= pin(art.foe(P.kind, name, 'face'), 92, 44, 226, P.foeBox, { rot: -4 });
    for (const [k, c] of Object.entries(P.foes)) c.style.visibility = k === name ? 'visible' : 'hidden';
  }

  function printPrompt() {
    const box = el('div', 'hint', board);
    box.setAttribute('role', 'status');
    box.setAttribute('aria-live', 'polite');
    P.hint = box;
    hintKey = '';
  }

  // Take over: small, in the corner, always there while he plays himself.
  function printTakeover() {
    const b = el('button', 'again takeover', board, 'Take over');
    const g = S.tall ? 1.5 : S.g;
    b.style.cssText = `right:${56 * g}px;bottom:${24 * g}px;width:300px;height:92px;scale:${g}`;
    put(piece({ w: 300, h: 92, pts: [[0, 12], [292, -4], [300, 80], [10, 94]], sides: 'tctc', seed: 24, fill: PINK, core: 9, fold: 0.3, shadow: [5, 8, 6, 0.5], paint: (x, w, h) => dots(x, w, h, { pitch: 10, color: DEEP, tone: (u, v) => step(0.4, 1.2, u * 0.6 + v * 0.5) }) }), 0, 0, b, { rot: -2 });
    put(word('PLAY', { h: 46, w: 138, worn: 0.25 }), 26, 24, b, { rot: -2, z: 2 });
    P.keycap = el('span', 'cap', b);
    P.capFor = '';
    b.onclick = takeover;
    P.takeover = b;
  }

  // Stop the game with a thumb: beside his health, or under it when narrow.
  function printPause(b) {
    const d = min(60, 104 * S.g * S.u);
    b.querySelector('canvas')?.remove();
    setGrain(min(devicePixelRatio || 1, 2));
    b.style.cssText = S.tall ? `left:${24 * S.u}px;top:${190 * S.g * S.u}px;--d:${d}px` : `left:${(596 * S.g + S.inset) * S.u}px;top:${22 * S.g * S.u}px;--d:${d}px`;
    put(disc(d, d, { fill: IVORY, tone: '#e9cfa6', seed: 6, paint(x) {
      x.fillStyle = INK;
      for (const k of [0.32, 0.55]) x.fillRect(d * k, d * 0.3, d * 0.14, d * 0.4);
    } }), 0, 0, b);
  }

  // The thumbs get the same stickers as everybody else.
  function dressThumbs() {
    const px = min(innerWidth, innerHeight) / 100;
    for (const b of document.querySelectorAll('.sh-tap')) {
      const verb = b.dataset.act;
      if (verb === 'pause') {
        printPause(b);
        continue;
      }
      const d = verb === 'jump' ? min(22 * px, 108) : min(17 * px, 84);
      b.querySelector('canvas')?.remove();
      setGrain(min(devicePixelRatio || 1, 2));
      put(disc(d, d, { fill: verb === 'jump' ? PINK : IVORY, tone: verb === 'jump' ? DEEP : '#e9cfa6', seed: verb.length + 2, paint(x) {
        x.translate(d * 0.21, d * 0.21);
        sign(x, verb, d * 0.58, verb === 'jump' ? IVORY : INK);
      } }), 0, 0, b);
    }
    const knob = document.querySelector('.sh-stick i');
    if (!knob) return;
    const d = 13 * px;
    knob.replaceChildren();
    setGrain(min(devicePixelRatio || 1, 2));
    put(disc(d, d, { fill: IVORY, tone: '#e9cfa6', seed: 3, paint: (x) => drawEmblem(x, d / 2, d * 0.44, d * 0.27) }), 0, 0, knob);
  }

  function build() {
    const w = innerWidth;
    const h = innerHeight;
    const shape = `${w}x${h}`;
    if (built === shape || !w) return;
    built = shape;
    S = stageOf(w, h);
    const probe = el('div', 'probe', root);
    const pads = getComputedStyle(probe);
    const inset = ['Top', 'Right', 'Left'].map((k) => (parseFloat(pads[`padding${k}`]) || 0) / S.u);
    S.inset = inset[2];
    probe.remove();
    board.style.cssText = `width:${S.W}px;height:${S.H}px;scale:${S.u}`;
    grain(S.g);
    corner.replaceChildren();
    P.boss?.remove();
    P.hint?.remove();
    P.takeover?.remove();
    P = {};
    const tl = el('div', 'corner', corner);
    tl.style.cssText = `left:${20 + inset[2]}px;top:${16 + inset[0]}px;scale:${S.g}`;
    const tr = el('div', 'corner', corner);
    tr.style.cssText = `left:${S.W - 6 - inset[1]}px;top:${16 + inset[0]}px;scale:${S.g}`;
    P.tr = tr;
    printLife(tl);
    printLoot(tr);
    P.times = flush(makeDigits({ h: 104, chars: 3, right: true, fill: PINK, side: DEEP, depth: [7, 10], line: 8, cut: 6, worn: 0.3 }), 40, 320, tr, { rot: -9, z: 4 });
    P.times.classList.add('times');
    printPrompt();
    printTakeover();
    dressThumbs();
    last = {};
  }

  // ---- Faces ---------------------------------------------------------------

  function look() {
    const next = passing || (last.hp === 1 ? 'low' : last.top ? 'flow' : 'ready');
    if (next === mood || !P.faces) return;
    mood = next;
    for (const [k, c] of Object.entries(P.faces)) c.style.visibility = k === next ? 'visible' : 'hidden';
  }
  function pull(face, seconds) {
    clearTimeout(moodTimer);
    passing = face;
    look();
    moodTimer = setTimeout(() => {
      passing = '';
      look();
    }, seconds * 1000);
  }
  // Numbers that grow to the left end at the same line.
  const flush = (c, right, y, parent, more) => put(c, -right - c.w + c.pad * 2, y, parent, more);
  const jolt = (e, n = 12, ms = 260) => animate(e, [0, -n, n * 0.8, -n * 0.5, n * 0.3, 0].map((d) => ({ transform: `translate(${d}px,${d * 0.4}px) rotate(${d * 0.4}deg)` })), { duration: ms });
  const hop = (e, k = 1.3) => animate(e, [{ transform: 'none' }, { transform: `scale(${k}) rotate(-5deg)`, offset: 0.3 }, { transform: 'none' }], { duration: 230, easing: 'ease-out' });

  // ---- Every frame ---------------------------------------------------------

  // Between his health and his marbles, or under them on a narrow screen.
  const lane = () => (S.tall ? { y: 640 } : { y: 34, h: 70, from: (now() === 'touch' ? 710 : 600) * S.g, to: S.W - 340 * S.g });

  function health(hp, most) {
    const before = last.hp;
    if (!changed('hp', hp)) return;
    P.cells.forEach((c, i) => {
      const on = i < hp;
      c.style.visibility = on ? 'visible' : 'hidden';
      if (before === undefined) return;
      if (!on && i < before) {
        // The piece he lost comes off the strip and falls.
        c.style.visibility = 'visible';
        const fly = animate(c, [{ transform: 'none', opacity: 1 }, { transform: `translate(${20 + i * 4}px,-46px) rotate(50deg) scale(1.3)`, opacity: 1, offset: 0.35 }, { transform: `translate(${60 + i * 8}px,180px) rotate(190deg)`, opacity: 0 }], { duration: 480, easing: 'ease-out' });
        const gone = () => (c.style.visibility = i < last.hp ? 'visible' : 'hidden');
        if (fly) fly.onfinish = gone;
        else gone();
      } else if (on && i >= before) animate(c, [{ transform: 'scale(2.2) rotate(-20deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 180, easing: DROP });
    });
    P.bar.setAttribute('aria-valuemax', most);
    P.bar.setAttribute('aria-valuenow', hp);
    if (before !== undefined && hp < before) {
      pull('hurt', 0.7);
      jolt(P.me, 16);
    } else if (before !== undefined) pull('grin', 0.8);
    P.me.classList.toggle('last', hp === 1 && !reduce);
    look();
  }

  function boss(b) {
    const on = !!b;
    if (changed('boss', on ? b.kind : '')) {
      if (on) printBoss(b);
      else if (P.boss) {
        const old = P.boss;
        P.boss = P.kind = null;
        const fall = animate(old, [{ transform: 'none' }, { transform: `translateY(${S.tall ? -900 : 460}px) rotate(-14deg)` }], { duration: 380, easing: 'ease-in', fill: 'forwards' });
        if (fall) fall.onfinish = () => old.remove();
        else old.remove();
      }
      delete last.bossHp;
    }
    if (!on) return;
    const { n, full } = bossBlocks(b.hp, b.max);
    const before = last.bossHp;
    if (changed('bossHp', b.hp)) {
      const at = n ? max(full / n, b.hp / b.max) : 0;
      const to = `translateX(${-(1 - at) * BAR}px)`;
      P.stripes.style.transform = to;
      P.hurt.style.transform = to;
      P.well.setAttribute('aria-valuemax', b.max);
      P.well.setAttribute('aria-valuenow', max(0, b.hp));
      if (before !== undefined && b.hp < before) {
        jolt(P.foeBox, 20, 300);
        glare(FOE.hurt);
        clearTimeout(foeTimer);
        foeTimer = setTimeout(() => {
          last.open = null;
          foeTimer = 0;
        }, 700);
      }
    }
    if (!foeTimer && changed('open', `${!!b.open} ${b.phase}`)) glare(b.open ? FOE.open : b.phase > 1 ? FOE.angry : FOE.ready);
  }

  function goal(m) {
    const kind = m ? (m.kind === 'spar' ? `${m.foe} ${m.tier}` : `${m.kind} ${m.need || ''}`) : '';
    if (changed('goal', kind)) {
      P.arena?.remove();
      P.crew?.remove();
      P.arena = P.crew = null;
      P.loot.hidden = false;
      // A phone on its side has a thumb button where the streak would be.
      P.times.style.translate = now() === 'touch' && !S.tall ? '-250px -140px' : '';
      P.friend.hidden = false;
      grain(S.g);
      if (m?.kind === 'arena') printArena(P.tr, m);
      else if (m?.kind === 'spar') printSpar(P.tr, m);
      else if (m?.kind === 'rescue') printCrew(m);
      for (const k of ['score', 'round', 'crew', 'place']) delete last[k];
    }
    if (!m) return;
    if (m.kind === 'arena') {
      if (changed('score', m.score) && P.score.set(m.score) && m.score) hop(P.score, 1.14);
      if (changed('round', m.round * 2 + (m.phase === 'clear'))) P.rounds.forEach((s, i) => s.classList.toggle('out', i < m.round - (m.phase === 'clear' ? 0 : 1)));
    } else if (m.kind === 'spar') {
      if (changed('score', m.wins) && P.score.set(m.wins) && m.wins) hop(P.score, 1.4);
    } else if (m.kind === 'rescue') {
      if (changed('crew', m.freed)) {
        for (const s of P.crew.set(m.freed)) hop(s, 1.7);
        P.crew.setAttribute('aria-label', `${m.freed} of ${m.need} Hums free`);
      }
      // The first visit is announced as an act. After that a strip will do.
      if (changed('place', m.place) && m.place) {
        if (seen.has(m.place)) cards.place(m.place, m.here ? `${m.home} of ${m.here} free` : '', { ...lane(), hold: 1500 });
        seen.add(m.place);
      }
    }
  }

  function update(s) {
    if (!P.me) return;
    current = s;
    if (reeling()) return;
    health(s.hp, s.max ?? HEALTH);
    if (changed('top', (s.flow || 0) >= 0.85)) look();
    const charge = round(max(0, min(1, s.charged || 0)) * 40);
    if (changed('charge', charge)) P.star.style.transform = `scale(${charge ? 0.72 + charge * 0.0125 : 0.5}) rotate(${charge * 2}deg)`;
    const marbles = s.marbles ?? 0;
    const had = last.marbles;
    if (changed('marbles', marbles)) {
      P.marbles.set(marbles);
      if (had !== undefined && marbles > had) hop(P.ball, 1.22);
    }
    for (let i = 0; i < 3; i++) {
      const was = last[`big${i}`];
      if (!changed(`big${i}`, !!s.shooters?.[i])) continue;
      P.shooters[i].classList.toggle('out', !!s.shooters?.[i]);
      if (was === false) hop(P.shooters[i], 2);
    }
    const out = last.freed;
    if (changed('freed', s.freed || 0)) {
      P.freed.set(s.freed || 0);
      if (out !== undefined && s.freed > out) {
        hop(P.friend, 1.25);
        pull('grin', 1);
      }
    }
    goal(s.mode);
    // The streak. In the yard it is what everything is multiplied by.
    const yard = s.mode?.kind === 'arena';
    const n = yard ? (s.mode.times > 1 ? s.mode.times : 0) : s.combo >= 3 ? s.combo : 0;
    const was = last.times;
    if (changed('times', n)) {
      if (n) {
        P.times.set(yard ? `×${n}` : n);
        P.times.style.visibility = 'visible';
        animate(P.times, [{ transform: 'scale(1.7) rotate(-10deg)' }, { transform: 'scale(.94)', offset: 0.6 }, { transform: 'none' }], { duration: 170, easing: DROP });
      } else if (was) {
        const fall = animate(P.times, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(260px) rotate(40deg)', opacity: 0 }], { duration: 320, easing: 'ease-in' });
        const gone = () => !last.times && (P.times.style.visibility = 'hidden');
        if (fall) fall.onfinish = gone;
        else gone();
      }
    }
    if (yard && changed('calm', round(s.mode.calm * 24))) P.times.style.opacity = 0.45 + 0.55 * s.mode.calm;
    boss(s.boss);
    if (hintState && now() !== shownFor) drawHint();
  }

  // ---- Prompts -------------------------------------------------------------

  // The move as a picture, the button under it, one word at most.
  function drawHint() {
    shownFor = now();
    const { keys, hold } = glyphs(hintState.action, shownFor);
    const { hint: box } = P;
    const touch = shownFor === 'touch';
    const g = S.tall ? 1 : S.g;
    grain(g);
    box.replaceChildren();
    box.style.cssText = touch || S.tall ? `left:${20 * g}px;top:${(S.tall ? 310 : 196) * S.g}px;scale:${g * 0.86}` : `left:${34 * g}px;top:${S.H - 330 * g}px;scale:${g}`;
    put(piece({
      w: 270, h: 236, pts: [[8, 14], [262, -4], [270, 226], [0, 240]], sides: 'ctct', seed: 80 + hintState.action.length, fill: GOLD, core: 8, fold: 0.34,
      paint: (x, w, h) => dots(x, w, h, { pitch: 12, color: '#ffa800', tone: (u, v) => step(0.35, 1.2, v + u * 0.2) * 0.85 }),
    }), 0, 0, box, { rot: -3 });
    pin(art.pip(hintState.action === 'release' ? 'sling' : hintState.action, 'hint'), 134, 112, 262, box, { z: 2 });
    let X = 150;
    for (const k of keys) {
      const c = key(k, 76, shownFor);
      c.style.left = `${X}px`;
      c.style.top = '168px';
      c.classList.toggle('hold', hold);
      box.appendChild(c);
      X += 84;
    }
    put(slip(hintState.text, { h: 48, seed: 45 }), 4, keys.length ? 262 : 222, box, { rot: -2, z: 3 });
    box.setAttribute('aria-label', hintState.text);
  }
  function hint(h) {
    const asked = h ? `${h.action}|${h.text}` : '';
    if (asked === hintKey || !P.hint) return;
    hintKey = asked;
    if (!h) {
      hintState = null;
      const { hint: box } = P;
      const off = animate(box, [{ transform: 'none' }, { transform: 'translate(-60px,520px) rotate(-24deg)' }], { duration: 260, easing: 'ease-in' });
      const gone = () => !hintState && box.replaceChildren();
      if (off) off.onfinish = gone;
      else gone();
      return;
    }
    hintState = { action: h.action, text: h.text };
    drawHint();
    animate(P.hint, [{ transform: 'translateX(-520px) rotate(-12deg)' }, { transform: 'none' }], { duration: 210, easing: SLAM });
  }

  // ---- Things that happen --------------------------------------------------

  // Who arrives is told by his kind, a place by its name.
  function card(data) {
    if (reeling()) return;
    if (data.kind) cards.villain(data);
    else cards.act(data, lane());
  }

  function checkpoint() {
    grain(S.g);
    const box = el('div', 'stamp', board);
    const d = 190;
    const g = S.g;
    box.style.cssText = `left:${S.W / 2 - (d * g) / 2}px;top:${S.tall ? S.H * 0.62 : S.H - 230 * g}px;scale:${g}`;
    box.setAttribute('role', 'status');
    box.setAttribute('aria-label', 'Checkpoint');
    put(disc(d, d * 0.95, { paint: (x) => drawEmblem(x, d / 2, d * 0.42, d * 0.27, { ring: 7 }) }), 0, 0, box);
    animate(box, [{ transform: 'scale(2.6) rotate(20deg)', opacity: 0 }, { transform: 'scale(.94) rotate(-9deg)', opacity: 1, offset: 0.6 }, { transform: 'rotate(-7deg)' }], { duration: 230, easing: DROP });
    setTimeout(() => {
      const off = animate(box, [{ transform: 'rotate(-7deg)' }, { transform: 'translateY(-420px) rotate(-26deg)' }], { duration: 240, easing: 'ease-in', fill: 'forwards' });
      if (off) off.onfinish = () => box.remove();
      else box.remove();
    }, 1000);
  }

  function event(e, stage) {
    if (!live || reeling()) return;
    if (e.type === 'checkpoint') checkpoint();
    else if (e.type === 'round') {
      const r = stage?.rules?.round;
      cards.place(r?.name || `Round ${e.power + 1}`, r?.sub, { ...lane(), hold: 1500 });
    } else if (e.type === 'roundClear') {
      cards.place(e.kind === 'clean' ? 'Not a scratch' : 'Clear', '', { ...lane(), hold: 1300, fill: PINK });
      pull('win', 1.6);
    } else if (e.type === 'gateOpen') cards.place('Way open', '', { ...lane(), hold: 1600, fill: PINK });
    else if (e.type === 'bossKO' || e.type === 'win') pull('win', 3);
    else if (e.type === 'catch' || e.type === 'ko') pull('grin', 0.6);
  }

  function trailer(data) {
    if (S) cards.trailer(data);
  }

  function mode(next, data) {
    id = next;
    last = {};
    seen = new Set();
    if (!live) return;
    if (reeling()) {
      cards.bars();
      grain();
      const clips = data?.trailer?.().clips || [];
      cards.prepare(clips.flatMap((c) => [c.card, ...(c.cards || []).map((c2) => c2[1])]));
    } else if (watching()) grain();
  }

  // ---- Being watched -------------------------------------------------------

  // Nobody reads the pad while he plays himself, so this does.
  function watch() {
    poll = requestAnimationFrame(watch);
    const on = watching();
    if (P.takeover) P.takeover.hidden = !on || cards.ended;
    if (!on) {
      if (last.wasReel) {
        last.wasReel = false;
        cards.clear();
      }
      return;
    }
    last.wasReel = reeling();
    if (P.capFor !== now()) {
      P.capFor = now();
      grain(S.g);
      P.keycap.replaceChildren();
      const cap = { keys: { cap: 'Enter' }, pad: { cap: 'A' }, touch: { pic: 'hand' } }[P.capFor];
      P.keycap.appendChild(key(cap, 50, P.capFor));
    }
    if (!sheets.open && performance.now() > quietUntil && pad.read().includes('ok')) takeover();
  }

  function onKey(e) {
    if (!live || !sheets.open) return;
    const name = KEYMAP[e.code];
    if (!name) return;
    // Menu keys must never reach the game as jumps.
    e.preventDefault();
    e.stopPropagation();
    if (!e.repeat || name !== 'ok') sheets.act(name);
  }

  // Also forgets the last run, so a fresh start never replays its pops.
  function show(on) {
    live = on;
    root.hidden = !on;
    cancelAnimationFrame(poll);
    cards.clear();
    sheets.close();
    removeEventListener('keydown', onKey, true);
    if (!on) {
      built = '';
      corner.replaceChildren();
      P.boss?.remove();
      P.hint?.remove();
      P.takeover?.remove();
      P = {};
      last = {};
      return;
    }
    // The faces were asked for by the title long before. Fonts too.
    type();
    build();
    addEventListener('keydown', onKey, true);
    quietUntil = performance.now() + 900;
    pad.settle();
    poll = requestAnimationFrame(watch);
  }

  let wait = 0;
  addEventListener('resize', () => {
    if (!live) return;
    clearTimeout(wait);
    wait = setTimeout(() => {
      if (!live) return;
      cards.clear();
      build();
      if (reeling()) cards.bars();
      sheets.redraw();
    }, 120);
  });

  return api;
}
