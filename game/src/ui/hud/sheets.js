// The two pages that stop the game: Pip leaning in when you pause, and how it
// went. Both are laid out for lying and standing screens.
import { DEEP, GOLD, INK, IVORY, PAPER, PINK, RED, brush, sheet, step } from '../../print/ink.js';
import { dots, piece, trace } from '../../print/paper.js';
import { lay } from '../../print/texture.js';
import { slip, word } from '../../print/type.js';
import { DROP, SLAM, el, makeColumn, pin, put } from '../kit/desk.js';
import { makeDigits } from '../kit/digits.js';
import { makePad } from '../input/pad.js';
import { makePicker } from '../front/picker.js';
import { glyphs, key, marble, row } from '../kit/tokens.js';

const { min, max, round, floor, ceil } = Math;

export function formatTime(seconds) {
  const s = max(0, floor(seconds || 0));
  return `${floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

const MOVES = ['jump', 'handup', 'punch', 'sling', 'clap'];

export function makeSheets(root, { plan, grain, art, animate, reduce, play, device, release, api }) {
  const box = el('div', 'sheets', root);
  const pad = makePad();
  let open = '';
  let menu = null;
  let picker = null;
  let quiet = false;
  let asked = null;
  let raf = 0;
  let opened = 0;
  let clocks = [];
  box.hidden = true;

  const later = (fn, ms) => clocks.push(setTimeout(fn, ms));
  function wipe() {
    clocks.forEach(clearTimeout);
    clocks = [];
    box.replaceChildren();
    menu = null;
  }

  function ground(paint) {
    const { W, H, u } = plan();
    grain();
    box.style.cssText = `width:${W}px;height:${H}px;scale:${u}`;
    const c = sheet(W, H);
    const x = brush(c);
    paint(x, W, H);
    lay(x, 'tooth', 'overlay', 0.45, W, H);
    put(c, 0, 0, box, { z: 0 });
    return c;
  }

  // ---- Pause ---------------------------------------------------------------

  function drawPause() {
    wipe();
    const { W, H, tall } = plan();
    const { id, view } = asked;
    const page = ground((x) => {
      x.fillStyle = INK;
      x.fillRect(0, 0, W, H);
      dots(x, W, H, { pitch: 18, color: '#2e2a45', tone: (u, v) => step(0.35, 1.1, v) * 0.9 });
      lay(x, 'folds', 'hard-light', 0.3, W, H, { scale: 2.2 });
    });
    animate(page, [{ transform: 'translateX(-102%)' }, { transform: 'none' }], { duration: 170, easing: DROP });

    // The pink half, torn along its edge, with him and the word on it.
    const w = tall ? W + 60 : W * 0.56;
    const h = tall ? H * 0.42 : H + 60;
    const half = el('div', 'layer', box);
    half.style.zIndex = 1;
    put(piece({
      w, h, pts: tall ? [[0, 0], [w, 0], [w, h - 90], [0, h]] : [[90, 0], [w, 0], [w, h], [0, h]], sides: tall ? 'ccTc' : 'cccT', seed: 41, fill: PINK, amp: 14, core: 20, fold: 0.42, foldScale: 2.2,
      paint: (x, a, b) => dots(x, a, b, { pitch: 20, color: DEEP, tone: (u, v) => step(0.3, 1.2, tall ? u * 0.5 + v * 0.7 : (1 - u) * 0.6 + v * 0.5) }),
    }), tall ? -30 : W - w + 30, -30, half);
    const big = word('PAUSE', { w: tall ? W * 0.94 : W * 0.5, h: tall ? 250 : 330, top: [30, -24], bot: [0, 20], fill: IVORY, worn: 0.6, seed: 5 });
    put(big, tall ? 30 : W * 0.478, tall ? 60 : 60, half, { rot: -4, z: 2 });
    const him = pin(art.pip('ready', 'page'), tall ? W * 0.56 : W * 0.755, tall ? H * 0.29 : H * 0.62, tall ? 720 : 1010, half, { z: 3 });
    animate(half, [{ transform: tall ? 'translateY(-110%)' : 'translateX(70%)' }, { transform: 'none' }], { delay: 40, duration: 200, easing: DROP });
    animate(him, [{ transform: 'translateY(60%) rotate(8deg)' }, { transform: 'none' }], { delay: 130, duration: 220, easing: SLAM });
    if (!reduce) him.classList.add('breathe');

    const list = [{ id: 'resume', name: 'Resume' }];
    if (id === 'practice') list.push({ id: 'bullies', name: 'Bullies', face: art.foe(view?.mode?.foe || 'boing', 'laugh', 'thumb') });
    else if (id !== 'arcade') list.push({ id: 'checkpoint', name: 'Last bell' });
    list.push({ id: 'restart', name: 'Restart' }, { id: 'sound', name: quiet ? 'Sound on' : 'Sound off' }, { id: 'title', name: 'Title' });
    const size = tall ? 1.3 : 1.12;
    menu = makeColumn(box, {
      m: { x: 0, y: tall ? H * 0.45 : 120, pitch: 66 * size, hot: 148 * size, size, long: 560 }, ink: IVORY, slab: { fill: PINK, dots: DEEP, ink: INK, flat: true }, list, onPick: pick, play, animate,
    });
    menu.nav.style.zIndex = 4;

    // Every move once: the picture says what, the key says how.
    const moves = el('div', 'moves', box);
    const s = tall ? 178 : 150;
    moves.style.cssText = `left:${tall ? 50 : 56}px;top:${tall ? H - 330 : H - 260}px;z-index:4`;
    MOVES.forEach((m, i) => {
      const cell = el('div', 'move', moves);
      cell.style.cssText = `left:${i * s}px;top:${-i * 7}px;width:${s}px`;
      pin(art.pip(m, 'hint'), s / 2, 70, s * 1.12, cell);
      const caps = el('div', 'caps', cell);
      const { keys, hold } = glyphs(m, device());
      let wide = 0;
      for (const k of keys) {
        const c = key(k, 56, device());
        c.classList.toggle('hold', hold);
        caps.appendChild(c);
        wide += parseFloat(c.style.width) + 6;
      }
      caps.style.scale = min(1, (s - 8) / wide);
      animate(cell, [{ transform: 'translateY(360px)' }, { transform: 'none' }], { delay: 150 + i * 30, duration: 200, easing: SLAM });
    });
    menu.flyIn(90);
  }

  function pick(name) {
    // A thumb still jumping as the page lands must not restart.
    if (performance.now() - opened < 350) return;
    if (name === 'sound') {
      api.onSound?.();
      const { id } = menu;
      drawPause();
      menu.start(id === 'sound' ? menuAt('sound') : 0);
      menu.grab();
      return;
    }
    if (name === 'bullies') {
      picker ??= makePicker(root, { art, reduce, play, onPick(kind, tier) {
        picker.hide();
        api.onAction?.('spar', { kind, tier });
        api.onAction?.('resume');
      } });
      picker.show();
      return;
    }
    play(name === 'resume' ? 'resume' : 'select');
    if (name === 'title' && !api.onAction) api.onExit?.();
    else api.onAction?.(name);
  }
  const menuAt = (name) => [...menu.nav.querySelectorAll('.mode')].findIndex((b) => b.getAttribute('aria-label').toLowerCase().startsWith(name));

  // ---- Results -------------------------------------------------------------

  const CROWN = [[4, 96], [0, 14], [34, 52], [70, 0], [106, 52], [140, 12], [136, 96]];
  const crown = (s) => piece({
    w: 140 * s, h: 100 * s, pts: CROWN.map((p) => p.map((n) => n * s)), sides: 'c', seed: 3, fill: GOLD, amp: 2, core: 0, fold: 0.15, shadow: [6, 10, 6, 0.4], paint(x, w, h) {
      dots(x, w, h, { pitch: 14, color: '#ff9a00', tone: (u, v) => step(0.4, 1.1, v) });
      x.strokeStyle = INK;
      x.lineWidth = 7 * s;
      x.lineJoin = 'miter';
      trace(x, CROWN.map((p) => p.map((n) => n * s)));
      x.stroke();
      x.fillStyle = RED;
      trace(x, [[70, 48], [86, 66], [70, 84], [54, 66]].map((p) => p.map((n) => n * s)));
      x.fill();
      x.stroke();
    },
  });

  // Three figures at most: what this place counts, how clean, how rich.
  const figures = (r) => (r.score !== undefined
    ? [{ name: 'Score', value: r.score, best: r.fresh?.score }, { name: 'Round', value: r.round, of: r.rounds }, { name: 'Chain', value: r.chain }]
    : [{ name: 'Time', value: r.time, show: formatTime, best: r.fresh?.time }, { name: 'Hits', value: r.hits ?? 0 }, { name: 'Marbles', value: r.marbles, of: r.total, icon: true }]);

  function drawResults() {
    wipe();
    const r = asked;
    const { W, H, tall } = plan();
    const won = r.won !== false;
    const cx = tall ? W * 0.5 : W * (won ? 0.72 : 0.64);
    const cy = tall ? H * 0.27 : H * 0.55;
    const page = ground((x) => {
      x.fillStyle = won ? PAPER : INK;
      x.fillRect(0, 0, W, H);
      x.fillStyle = won ? '#ffd2e8' : '#241f38';
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI * 2;
        x.beginPath();
        x.moveTo(cx, cy);
        x.lineTo(cx + Math.cos(a) * W * 1.6, cy + Math.sin(a) * W * 1.6);
        x.lineTo(cx + Math.cos(a + 0.15) * W * 1.6, cy + Math.sin(a + 0.15) * W * 1.6);
        x.fill();
      }
      dots(x, W, H, { pitch: 24, color: won ? PINK : '#37304f', tone: (u, v) => step(0.34, 0.06, Math.hypot((u - cx / W) * (W / H), v - cy / H)) * 1.1 });
      lay(x, 'folds', 'hard-light', 0.3, W, H, { scale: 2.2, ox: 60 });
    });
    animate(page, [{ transform: 'translateY(103%)' }, { transform: 'none' }], { duration: 200, easing: DROP });
    later(() => play('paste'), 60);

    // Him, with the crown he came for.
    const tallness = tall ? 800 : 920;
    const him = el('div', 'layer', box);
    him.style.zIndex = 2;
    const c = pin(art.pip(won ? 'win' : 'low', 'page'), cx, cy, tallness, him);
    animate(c, [{ transform: 'translateY(90%) rotate(-10deg)' }, { transform: 'none' }], { delay: 160, duration: 240, easing: SLAM });
    if (won) {
      const top = art.top('win');
      const s = (tallness / 920) * 1.9;
      const k = put(crown(s), cx + top[0] * tallness - 70 * s, cy + top[1] * tallness - 74 * s, him, { rot: top[2], z: 3 });
      animate(k, [{ transform: 'translateY(-700px) rotate(-50deg)' }, { transform: 'translateY(14px) rotate(6deg)', offset: 0.75 }, { transform: 'none' }], { delay: 420, duration: 300, easing: 'ease-in' });
    }

    // One word, on ink.
    const said = won ? (r.mode === 'arcade' ? 'YARD CLEARED' : 'PROMOTED') : 'KNOCKED OUT';
    const t = word(said, { h: tall ? 130 : 124, w: min(tall ? 860 : 780, said.length * 96), top: [8, -10], bot: [0, 8], depth: [6, 9], side: '#8d8473', worn: 0.45, seed: 8 });
    const g = el('div', 'layer', box);
    g.style.zIndex = 3;
    const tx = tall ? (W - t.W) / 2 : 70;
    const ty = tall ? H * 0.485 : 66;
    put(piece({ w: t.W + 150, h: t.h - t.pad * 2 + 74, pts: [[0, 26], [t.W + 90, -8], [t.W + 150, 90], [t.W + 60, 206], [16, 214]], sides: 'ctTtc', seed: 26, fill: won ? INK : RED, core: 13, fold: 0.32 }), tx - 74, ty - 36, g, { rot: -3 });
    put(t, tx, ty, g, { rot: -3, z: 2 });
    animate(g, [{ transform: 'translateX(-1200px)' }, { transform: 'none' }], { delay: 300, duration: 190, easing: SLAM });

    // Figures count up while he watches.
    const list = figures(r);
    const fx = tall ? 70 : 84;
    const fy = tall ? H * 0.485 + 230 : 300;
    const texts = list.map((f) => String((f.show || round)(f.value ?? 0)));
    const room = tall ? 860 : 700;
    const h = min(104, (room - 100) / (texts.join('').length * 0.92));
    let X = fx;
    const ink = won ? INK : IVORY;
    list.forEach((f, i) => {
      const cell = el('div', 'figure', box);
      cell.style.cssText = `left:${X}px;top:${fy - i * 9}px;z-index:4`;
      const show = f.show || round;
      const text = texts[i];
      const d = put(makeDigits({ h, chars: max(3, text.length), fill: ink, worn: 0.2 }), 0, 0, cell);
      d.set(text);
      const under = h + 14;
      cell.setAttribute('role', 'img');
      cell.setAttribute('aria-label', `${f.name} ${text}${f.of ? ` of ${f.of}` : ''}`);
      if (f.icon) put(marble(50), -8, under - 2, cell);
      const tag = put(slip(f.of ? `${f.icon ? '' : `${f.name} `}of ${f.of}` : f.name, { h: 46, fill: won ? PAPER : IVORY, seed: 41 + i }), f.icon ? 44 : -6, under, cell, { rot: -2 });
      X += max(d.wide, tag.w - tag.pad * 2 - 20) + 48;
      animate(cell, [{ transform: 'translateX(-900px)' }, { transform: 'none' }], { delay: 420 + i * 70, duration: 180, easing: SLAM });
      const start = 560 + i * 70;
      const steps = reduce ? 1 : 14;
      for (let n = 0; n <= steps; n++) later(() => {
        d.set(show(((f.value ?? 0) * n) / steps));
        if (i === 0) play('tick');
      }, reduce ? 0 : start + n * 38);
      if (f.best && !r.assisted) later(() => {
        const s = put(slip('New best', { h: 50, fill: PINK, ink: IVORY, seed: 48 }), 6, -56, cell, { rot: 5, z: 3 });
        animate(s, [{ transform: 'scale(2.4)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 140, easing: DROP });
        play('newBest');
      }, reduce ? 0 : 1250);
    });

    // Everybody who came home.
    if (r.hums) {
      const n = r.hums;
      const per = n > 12 ? 12 : n;
      const size = min(76, (tall ? 860 : 690) / per / 1.12);
      const friends = row(box, art, n, size, per);
      friends.style.cssText = `left:${fx - 6}px;top:${fy + h + 100}px;z-index:4`;
      friends.setAttribute('role', 'img');
      friends.setAttribute('aria-label', `${r.freed} of ${n} Hums free`);
      if (r.more) {
        const left = put(slip(`${n - r.freed} ${n - r.freed === 1 ? 'is' : 'are'} still out there`, { h: 42, fill: PINK, ink: IVORY, seed: 47 }), fx + 4, fy + h + 98 + ceil(n / per) * size * 1.16, box, { rot: -1.5, z: 5 });
        animate(left, [{ transform: 'translateX(-900px)' }, { transform: 'none' }], { delay: 1300, duration: 180, easing: SLAM });
      }
      const each = min(70, 900 / n);
      if (reduce) friends.set(r.freed);
      else for (let i = 1; i <= r.freed; i++) later(() => {
        for (const s of friends.set(i)) animate(s, [{ transform: 'scale(1.8) translateY(-16px)' }, { transform: 'none' }], { duration: 160, easing: DROP });
      }, 900 + i * each);
    }

    // The letter, stamped over everything.
    const L = r.letter;
    if (L) later(() => {
      const s = put(word(L, { h: tall ? 400 : 440, depth: [14, 20], fill: L === 'S' ? GOLD : PINK, side: INK, line: 14, cut: 12, worn: 0.28, seed: 2, shade: { color: L === 'S' ? '#ff9a00' : DEEP, pitch: 16 } }), tall ? W * 0.6 : W - 430, tall ? H * 0.255 : H - 520, box, { rot: 9, z: 5 });
      s.setAttribute('role', 'img');
      s.setAttribute('aria-label', `Grade ${L}`);
      animate(s, [{ transform: 'scale(3.6) rotate(-24deg)', opacity: 0 }, { transform: 'scale(.93)', opacity: 1, offset: 0.55 }, { transform: 'none', opacity: 1 }], { duration: 240, easing: DROP });
      animate(him, [0, 16, -12, 7, 0].map((d) => ({ transform: `translate(${d}px,${d}px)` })), { delay: 120, duration: 200 });
      play('stamp');
    }, reduce ? 0 : 1500);

    const size = tall ? 1.25 : 1;
    const pitch = r.more ? 64 : 76;
    const choices = [...(r.more ? [{ id: 'on', name: 'Keep looking' }] : []), { id: 'again', name: 'Again' }, { id: 'title', name: 'Title' }];
    menu = makeColumn(box, {
      m: { x: 0, y: H - (tall ? 108 : 74) - (150 + pitch * (choices.length - 1)) * size, pitch: pitch * size, hot: 150 * size, size, tilt: -3 }, ink, slab: { fill: RED, dots: '#a80615', ink: IVORY }, onPick: pick, play, animate, list: choices,
    });
    menu.nav.style.zIndex = 6;
    menu.flyIn(700);
  }

  // ---- Both ----------------------------------------------------------------

  function watch() {
    raf = requestAnimationFrame(watch);
    for (const name of pad.read()) act(name);
  }

  function act(name) {
    if (!open) return;
    if (picker?.open) picker.act(name);
    else if (name === 'back') {
      if (open === 'pause') pick('resume');
    } else menu.act(name);
  }

  function present(next) {
    open = next;
    opened = performance.now();
    box.hidden = false;
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', next === 'pause' ? 'Paused' : 'Results');
    document.body.classList.add('sheeted');
    if (next === 'pause') drawPause();
    else drawResults();
    menu.grab();
    pad.settle();
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(watch);
  }

  function close() {
    if (!open) return;
    open = '';
    cancelAnimationFrame(raf);
    picker?.hide();
    wipe();
    box.hidden = true;
    document.body.classList.remove('sheeted');
    if (document.activeElement !== document.body) document.activeElement?.blur?.();
    release?.();
  }

  return {
    act, close,
    get open() { return !!open; },
    pause(on, options) {
      if (on) {
        asked = options;
        play('pause');
        present('pause');
      } else if (open === 'pause') close();
    },
    results(run) {
      if (run) {
        asked = run;
        present('results');
      } else if (open === 'results') close();
    },
    redraw() {
      if (!open) return;
      if (open === 'pause') drawPause();
      else drawResults();
      menu.grab();
    },
    muted(on) {
      quiet = on;
    },
  };
}
