// Pip's face on a torn round, and his health on a torn strip behind it.
import { DEEP, GOLD, PINK, brush, sheet, step } from '../../../print/ink.js';
import { dots, piece, trace } from '../../../print/paper.js';
import { OFF, ORANGE } from '../../../print/tones.js';
import { copy, el, put } from '../../kit/desk.js';
import { makeFaces } from '../../kit/faces.js';
import { disc } from '../../kit/marks.js';
import { DROP, after, jolt } from '../../kit/motion.js';
import { ribbon } from '../parts.js';

const { cos, sin, PI, max, min, round } = Math;
const HEALTH = 6;
// Faces he pulls, and for how many seconds.
const PULLS = { roundClear: ['win', 1.6], bossKO: ['win', 3], win: ['win', 3], catch: ['grin', 0.6], ko: ['grin', 0.6] };

const CELL = [[9, 2], [56, 0], [48, 54], [1, 56]];

function cell(fill, tone) {
  const c = sheet(58, 56);
  const x = brush(c);
  trace(x, CELL);
  x.clip();
  x.fillStyle = fill;
  x.fillRect(0, 0, 58, 56);
  if (tone) dots(x, 58, 56, { pitch: 8, color: tone, tone: (u, v) => step(0.25, 1.2, v + u * 0.3) });
  else {
    x.strokeStyle = OFF;
    x.lineWidth = 8;
    trace(x, CELL);
    x.stroke();
  }
  return c;
}

function printCells(me) {
  const bar = el('div', 'cells', me);
  bar.setAttribute('role', 'meter');
  bar.setAttribute('aria-label', 'Pip health');
  bar.setAttribute('aria-valuemin', 0);
  const full = cell(PINK, DEEP);
  const none = cell('#343046');
  const cells = Array.from({ length: HEALTH }, (_, i) => {
    put(copy(none), 178 + i * 58, 59 - i * 2.5, bar);
    return put(copy(full), 178 + i * 58, 59 - i * 2.5, bar, { z: 2 });
  });
  return { bar, cells };
}

// What he winds up shows as a star growing out from behind him.
function printStar(me) {
  const pts = Array.from({ length: 22 }, (_, i) => {
    const a = (i / 22) * PI * 2;
    const k = i % 2 ? 76 : 106;
    return [110 + cos(a) * k, 110 + sin(a) * k];
  });
  const star = put(piece({
    w: 220, h: 220, pts, sides: 'c', seed: 4, fill: GOLD, amp: 3, core: 0, fold: 0, shadow: null, paint: (x, w, h) => dots(x, w, h, { pitch: 12, color: ORANGE, tone: (u, v) => step(0.4, 1, v) }),
  }), -14, -22, me);
  star.classList.add('charge');
  return star;
}

export function health({ left, art, animate, reduce }) {
  const me = el('div', 'me', left);
  const W = 60 * HEALTH + 44;
  put(ribbon(W + 64, 84, [[0, 10], [W + 16, -4], [W + 64, 34], [W + 26, 76], [0, 88]], 51, 'ctTtc'), 92, 40, me, { rot: -2.5 });
  const { bar, cells } = printCells(me);
  const star = printStar(me);
  put(disc(176, 170), 14, 6, me, { z: 2 });
  const face = makeFaces(el('div', 'head', me), (mood) => art.pip(mood, 'face'), 106, 62, 236);
  // Printed before the picture opens. In a fight it would cost a frame.
  for (const mood of ['hurt', 'low', 'flow', 'grin', 'win']) art.pip(mood, 'face');

  let hp;
  let freed;
  let charge;
  let top = false;
  let passing = '';
  let timer = 0;

  const look = () => face(passing || (hp === 1 ? 'low' : top ? 'flow' : 'ready'));
  look();
  function pull(mood, seconds) {
    clearTimeout(timer);
    passing = mood;
    look();
    timer = setTimeout(() => {
      passing = '';
      look();
    }, seconds * 1000);
  }

  // The piece he lost comes off the strip and falls.
  function lose(c, i) {
    c.style.visibility = 'visible';
    after(animate(c, [{ transform: 'none', opacity: 1 }, { transform: `translate(${20 + i * 4}px,-46px) rotate(50deg) scale(1.3)`, opacity: 1, offset: 0.35 }, { transform: `translate(${60 + i * 8}px,180px) rotate(190deg)`, opacity: 0 }], { duration: 480, easing: 'ease-out' }), () => {
      c.style.visibility = i < hp ? 'visible' : 'hidden';
    });
  }

  function set(next, most) {
    const was = hp;
    hp = next;
    cells.forEach((c, i) => {
      const on = i < hp;
      c.style.visibility = on ? 'visible' : 'hidden';
      if (was === undefined) return;
      if (!on && i < was) lose(c, i);
      else if (on && i >= was) animate(c, [{ transform: 'scale(2.2) rotate(-20deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 180, easing: DROP });
    });
    bar.setAttribute('aria-valuemax', most);
    bar.setAttribute('aria-valuenow', hp);
    me.classList.toggle('last', hp === 1 && !reduce);
    if (hp < was) {
      pull('hurt', 0.7);
      jolt(animate, me, 16);
    } else if (hp > was) pull('grin', 0.8);
    look();
  }

  return {
    update(s) {
      if (s.hp !== hp) set(s.hp, s.max ?? HEALTH);
      const flying = (s.flow || 0) >= 0.85;
      if (flying !== top) {
        top = flying;
        look();
      }
      const wound = round(max(0, min(1, s.charged || 0)) * 40);
      if (wound !== charge) {
        charge = wound;
        star.style.transform = `scale(${charge ? 0.72 + charge * 0.0125 : 0.5}) rotate(${charge * 2}deg)`;
      }
      if (s.freed > freed) pull('grin', 1);
      freed = s.freed || 0;
    },
    event(e) {
      const mood = PULLS[e.type];
      if (mood) pull(...mood);
    },
  };
}
