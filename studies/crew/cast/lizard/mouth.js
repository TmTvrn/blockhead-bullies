// No mood has a mouth turned down: here the drawn mouth is flipped after the face has written it (P.sad), and set crooked (P.crook).
import { mix } from '../../../../game/src/core/math.js';
const { abs, exp, max, min, sin } = Math;

/** `raw` is the mouth as the face wrote it, `mine` what was made of it. */
export const makeMouth = () => ({ frown: 0, bent: 0, raw: [], mine: [] });
export function mouth({ P, me, mouth: m }, dt) {
  const u = me.face?.uniforms,
    L = u?.uP?.value;
  if (!L) return;
  m.frown += (P.sad - m.frown) * (1 - exp(-dt * 40));
  m.bent += (P.crook - m.bent) * (1 - exp(-dt * 20));
  if (abs(P.sad - m.frown) < 0.02) m.frown = P.sad;
  const { x: first, y: n } = u.uL.value[2],
    box = u.uB.value[2];
  if (m.mine.length !== n || m.mine.some((y, i) => y !== L[first + i].y))
    m.raw = Array.from({ length: n }, (_, i) => L[first + i].y);
  m.mine.length = n;
  let lo = 1e9,
    hi = -1e9;
  for (const y of m.raw) {
    lo = min(lo, y);
    hi = max(hi, y);
  }
  box.y = 1e9;
  box.w = -1e9;
  m.raw.forEach((y, i) => {
    const p = L[first + i];
    p.y = mix(y, lo + hi - y, m.frown > 0.5 ? 1 : 0) + m.bent * (0.16 * p.x + 0.035 * sin(p.x * 17));
    m.mine[i] = p.y;
    box.y = min(box.y, p.y);
    box.w = max(box.w, p.y);
  });
}
