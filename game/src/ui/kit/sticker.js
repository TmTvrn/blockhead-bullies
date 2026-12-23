// Round buttons in a corner, for what is not a place to play: sound, watching.
// They look the same and do the same on every page.
import { DEEP, INK, IVORY, PINK, RED, step } from '../../print/ink.js';
import { dots, piece, trace } from '../../print/paper.js';
import { el, put } from './desk.js';
import { rough } from './marks.js';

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

// `d` is how wide it is. Whoever makes one says where it goes. Every face is
// { cls, off, paint } and draws on a round of 100 by 100. The class on the
// button says which face shows.
export function roundButton(parent, d, label, onPick, faces) {
  const k = d / 100;
  const b = el('button', 'loud', parent, label);
  b.style.width = b.style.height = `${d}px`;
  b.onclick = onPick;
  for (const { cls, off = false, paint } of faces) {
    put(piece({
      w: d, h: d, pts: rough(d, d, 16, 0.88), sides: 't', seed: 12, fill: off ? INK : PINK, amp: 3 * k, core: 7 * k, shadow: [5, 8, 6, 0.5], fold: 0.3, paint(x, w, h) {
        if (!off) dots(x, w, h, { pitch: 9 * k, color: DEEP, tone: (u, v) => step(0.3, 1, u * 0.5 + v * 0.6) });
        x.scale(k, k);
        paint(x, off);
      },
    }), 0, 0, b).className = cls;
  }
  return b;
}

export function makeSpeaker(parent, d, onSound) {
  const b = roundButton(parent, d, '', onSound, [{ cls: 'live', paint: paintHorn }, { cls: 'off', off: true, paint: paintHorn }]);
  return {
    b,
    muted(on) {
      b.classList.toggle('silent', on);
      b.setAttribute('aria-label', on ? 'Turn sound on' : 'Turn sound off');
    },
  };
}
