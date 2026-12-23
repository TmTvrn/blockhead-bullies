// The sound button of the title. Its two faces are printed once and the class
// says which one shows.
import { DEEP, INK, IVORY, PINK, RED, step } from '../../print/ink.js';
import { dots, piece, trace } from '../../print/paper.js';
import { el, put } from '../kit/desk.js';
import { rough } from '../kit/marks.js';

function paintHorn(x, off) {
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
}

export function makeSpeaker(parent, k, onSound) {
  const b = el('button', 'loud', parent);
  const d = 100 * k;
  b.style.cssText = `right:${26 * k}px;bottom:${26 * k}px;width:${d}px;height:${d}px`;
  b.onclick = onSound;
  for (const off of [false, true]) {
    put(piece({
      w: d, h: d, pts: rough(d, d, 16, 0.88), sides: 't', seed: 12, fill: off ? INK : PINK, amp: 3 * k, core: 7 * k, shadow: [5, 8, 6, 0.5], fold: 0.3, paint(x, w, h) {
        if (!off) dots(x, w, h, { pitch: 9 * k, color: DEEP, tone: (u, v) => step(0.3, 1, u * 0.5 + v * 0.6) });
        x.scale(k, k);
        paintHorn(x, off);
      },
    }), 0, 0, b).className = off ? 'off' : 'live';
  }
  return {
    b,
    muted(on) {
      b.classList.toggle('silent', on);
      b.setAttribute('aria-label', on ? 'Turn sound on' : 'Turn sound off');
    },
  };
}
