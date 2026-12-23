// Who is out, and who is still locked up.
import { INK, IVORY, brush, sheet } from '../../print/ink.js';
import { trace } from '../../print/paper.js';
import { OFF } from '../../print/tones.js';
import { copy, el, pin, put, seat } from './desk.js';

const { floor, min } = Math;

// An empty cage, waiting for somebody to leave it.
function cage(size) {
  const c = sheet(size + 16, size + 16);
  const x = brush(c);
  c.pad = 8;
  x.translate(8, 8);
  const s = size;
  x.fillStyle = IVORY;
  trace(x, [[-3, s * 0.1], [s * 0.5, -5], [s + 3, s * 0.1], [s + 1, s + 3], [-1, s + 3]]);
  x.fill();
  x.fillStyle = INK;
  trace(x, [[1, s * 0.14], [s * 0.5, 0], [s - 1, s * 0.14], [s - 2, s], [2, s]]);
  x.fill();
  x.fillStyle = OFF;
  for (let i = 0; i < 3; i++) x.fillRect(s * (0.17 + i * 0.25), s * 0.27, s * 0.16, s * 0.56);
  return c;
}

// A row of friends: the ones who are out, and the cages still shut.
export function makeFriends(parent, art, n, size, per = 99) {
  const box = el('div', 'friends', parent);
  const shut = cage(size);
  const slots = Array.from({ length: n }, (_, i) => {
    const s = seat(el('i', '', box), (i % per) * size * 1.12, floor(i / per) * size * 1.16, size, size);
    put(copy(shut), 0, 0, s, { rot: [-4, 3, -2, 5][i % 4] }).classList.add('shut');
    pin(art.hum(i % 5), size / 2, size / 2, size * 1.55, s, { rot: [5, -6, 3, -3][i % 4] }).classList.add('free');
    return s;
  });
  box.setAttribute('role', 'img');
  // Hands back whoever has just come out.
  box.set = (got) => slots.map((s, i) => {
    const was = s.classList.contains('out');
    s.classList.toggle('out', i < got);
    return !was && i < got ? s : null;
  }).filter(Boolean);
  box.w = min(n, per) * size * 1.12;
  return box;
}
