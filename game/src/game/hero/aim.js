// What Pip's hands could do from here: who to hit, what to hold on to.
import { wrapAngle } from '../../core/math.js';
import { MITT } from '../tuning.js';
import { isFree } from './body.js';

const { atan2, hypot, abs, max } = Math;

// Things that lead somewhere, as opposed to things that open.
export const UP = new Set(['grip', 'hook', 'cable']);
const PEACE = new Set([...UP, 'cage']);
// Whoever is this busy does not see two hands coming.
export const OFF = new Set(['act', 'laugh', 'stun', 'notice', 'squash', 'gasp', 'ouch']);

export const heading = (s) => (s.stick.m > 0.3 ? atan2(s.stick.x, s.stick.z) : s.hero.yaw);

// The best thing to hit: close, and roughly where Pip is pointing.
export function aim(s, range, wide = 1, only = null) {
  const h = s.hero;
  const base = heading(s);
  let best = null;
  let score = Infinity;
  for (const t of s.targets) {
    if (t.dead || t.ghost || (only && !only(t))) continue;
    const dx = t.x - h.x;
    const dz = t.z - h.z;
    const d = max(0, hypot(dx, dz) - t.r);
    if (d > range) continue;
    const dy = t.y + (t.aimY ?? t.h * 0.55) - h.y - 0.9;
    if (dy > 4.2 || dy < -4.5) continue;
    const off = abs(wrapAngle(atan2(dx, dz) - base));
    if (off > (d < 1.4 ? 1.7 : 1.05 - 0.05 * d) * wide) continue;
    const v = d + off * 3.4 + abs(dy) * 0.4 + (t.minor ? 1.6 : 0);
    if (v < score) {
      score = v;
      best = t;
    }
  }
  return best;
}

// Nobody ahead, somebody at his back: the hands go for whoever is close, so
// backing off and punching works.
export function behind(s) {
  const h = s.hero;
  let best = null;
  let near = MITT.rear;
  for (const t of s.targets) {
    if (t.dead || t.ghost || t.minor || !t.hp || abs(t.y - h.y) > 2.5) continue;
    const d = hypot(t.x - h.x, t.z - h.z) - t.r;
    if (d >= near) continue;
    near = d;
    best = t;
  }
  return best;
}

// The best thing to hold on to. The view rings it in pink before you press.
export function focus(s) {
  const h = s.hero;
  if (!isFree(h) || h.carry) return null;
  const base = heading(s);
  let best = null;
  let score = Infinity;
  for (const g of s.holds) {
    if (g.off || g.held) continue;
    const dx = g.x - h.x;
    const dy = g.y - h.y - 0.9;
    const dz = g.z - h.z;
    const d = hypot(dx, dz);
    if (hypot(d, dy) > g.range || dy < -5 || dy > 8.5) continue;
    const off = abs(wrapAngle(atan2(dx, dz) - base));
    if (d > 0.8 && off > (g.cone ?? 1.15)) continue;
    if (g.front && dx * g.front.x + dz * g.front.z < 0.1) continue;
    const v = d + off * 3 + (g.bias || 0);
    if (v < score) {
      score = v;
      best = g;
    }
  }
  if (!best || !PEACE.has(best.kind)) return best;
  // In a brawl the button means fight, and one punch too many is not a wish to
  // leave.
  if (h.brawl > 0 && best.kind !== 'cage' && h.state === 'ground') return null;
  const foe = aim(s, best.kind === 'cage' ? 4 : 6.5, 0.8);
  return foe && !foe.minor ? null : best;
}

export function gateHere(s) {
  const h = s.hero;
  if (h.state !== 'ground') return null;
  return s.gates.find((g) => !g.off && abs(g.y - h.y) < 0.6 && hypot(g.x - h.x, g.z - h.z) < 1.55) || null;
}

// Small bullies can be followed, caught and thrown.
export const small = (t) => (t.light ?? t.kind === 'boing') && !t.sleep && !t.line;
export const chase = (t) => small(t) || (t.kind === 'imp' && !t.taxi);
