// The bully's own bar: his face, his name, his stripes running out.
import { GAP } from '../../../core/space.js';
import { GOLD, INK, RED, brush, sheet, step } from '../../../print/ink.js';
import { dots, piece, trace } from '../../../print/paper.js';
import { RUST } from '../../../print/tones.js';
import { word } from '../../../print/type.js';
import { el, put, seat } from '../../kit/desk.js';
import { makeFaces } from '../../kit/faces.js';
import { cutout } from '../../kit/marks.js';
import { SLAM, after, jolt } from '../../kit/motion.js';
import { BOSS } from '../taken.js';

const { ceil, max, min, round } = Math;
const BAR = BOSS.bar;
const [FACE, HIGH] = BOSS.face;

export function bossBlocks(hp, most) {
  const n = most > 0 && most <= 16 ? round(most) : 12;
  return { n, full: hp > 0 && most > 0 ? min(n, ceil((hp / most) * n - 1e-6)) : 0 };
}

function printStripes() {
  const c = sheet(BAR, 46);
  const x = brush(c);
  x.fillStyle = GOLD;
  x.fillRect(0, 0, BAR, 46);
  x.fillStyle = RED;
  for (let i = -1; i < BAR / 60 + 1; i++) {
    trace(x, [[i * 60, 46], [i * 60 + 30, 46], [i * 60 + 58, 0], [i * 60 + 28, 0]]);
    x.fill();
  }
  dots(x, BAR, 46, { pitch: 8, color: RUST, tone: (u, v) => step(0.5, 1.3, v) });
  return c;
}

function printWell(box, name, x, y) {
  const well = seat(el('div', 'well', box), x, y, BAR, 46);
  well.setAttribute('role', 'meter');
  well.setAttribute('aria-label', `${name} health`);
  well.setAttribute('aria-valuemin', 0);
  const lost = el('b', 'lost', well);
  const stripes = put(printStripes(), 0, 0, well, { z: 2 });
  // Where one round ends and the next begins.
  for (const i of [1, 2]) put(cutout(12, 58, [[5, 0], [12, 0], [7, 58], [0, 58]], INK), (BAR * i) / 3 - 6, -6, well, { z: 3 });
  return { well, moving: [stripes, lost] };
}

// His face on a torn scrap. It is smaller where the bar is slim.
function printMug(box, f) {
  const mug = seat(el('div', 'mug', box), 0, 0);
  mug.style.scale = f;
  put(piece({
    w: FACE, h: HIGH, pts: [[6, 10], [172, 0], [178, 164], [0, 172]], sides: 'ccct', seed: 73, fill: RED, core: 9, fold: 0.34, paint: (z, a, d) => dots(z, a, d, { pitch: 12, color: RUST, tone: (e, v) => step(0.9, 0, v) * 0.8 }),
  }), 6, -6, mug, { rot: -4, z: 2 });
  return el('div', 'head', mug);
}

function makeBar({ S, spots: { boss: { x, y, s, f, named } }, floor, art, animate }, { kind, name }) {
  const box = seat(el('div', 'boss', floor), x, y);
  box.style.scale = s;
  // The bar begins behind his shoulder and ends level with it.
  const from = FACE * f;
  const top = HIGH * f - 78;
  put(piece({ w: BAR + 64, h: 74, pts: [[0, 6], [BAR + 44, -8], [BAR + 64, 40], [BAR + 30, 72], [0, 80]], sides: 'ctTtc', seed: 71, fill: INK, core: 10, fold: 0.3 }), from - 28, top - 12, box);
  const { well, moving } = printWell(box, name, from, top);
  if (named) {
    const title = word(name.toUpperCase(), { h: 54, top: [4, -6], depth: [5, 7], line: 6, cut: 5, worn: 0.4, seed: 7 });
    put(title, from + GAP.group, top - 66, box, { z: 3, rot: -1.5, size: min(1, (BAR * 0.86) / title.W) });
  }
  const head = printMug(box, f);
  const face = makeFaces(head, (mood) => art.foe(kind, mood, 'face'), 92, 44, 226, { rot: -4 });
  face('ready');
  const away = S.tall ? -900 : 420;
  animate(box, [{ transform: `translateY(${away}px) rotate(5deg)` }, { transform: 'none' }], { duration: 260, easing: SLAM });

  let hp;
  let sore = 0;

  function set(next, most) {
    const hit = next < hp;
    hp = next;
    const { n, full } = bossBlocks(hp, most);
    const to = `translateX(${(max(full / n, hp / most) - 1) * BAR}px)`;
    for (const e of moving) e.style.transform = to;
    well.setAttribute('aria-valuemax', most);
    well.setAttribute('aria-valuenow', max(0, hp));
    if (!hit) return;
    jolt(animate, head, 20, 300);
    face('hurt');
    clearTimeout(sore);
    sore = setTimeout(() => (sore = 0), 700);
  }

  return {
    kind, box,
    update(b) {
      if (b.hp !== hp) set(b.hp, b.max);
      if (!sore) face(b.open ? 'scared' : b.phase > 1 ? 'angry' : 'ready');
    },
    leave() {
      after(animate(box, [{ transform: 'none' }, { transform: `translateY(${S.tall ? -900 : 460}px) rotate(-14deg)` }], { duration: 380, easing: 'ease-in', fill: 'forwards' }), () => box.remove());
    },
  };
}

export function boss(desk) {
  let bar = null;
  return {
    update({ boss: b }) {
      if (bar && !b) {
        bar.leave();
        bar = null;
      }
      if (!b) return;
      if (bar?.kind !== b.kind) {
        bar?.box.remove();
        desk.sharpen();
        bar = makeBar(desk, b);
      }
      bar.update(b);
    },
  };
}
