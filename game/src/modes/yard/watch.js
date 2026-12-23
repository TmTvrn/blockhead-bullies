// While the pilot is busy with one of them: an eye on everybody else, on
// whatever is spinning, and on the edge. It has the last word on the buttons.
import { floorAt } from '../../game/course/solids.js';
import { ballComing, netComing, shoutComing } from '../../pilot/eyes.js';

const { sin, cos, hypot, abs, min, max, sqrt, PI } = Math;
const under = {};
const BUSY = new Set(['wind', 'strike', 'spin', 'charge']);

export const busy = (f) => BUSY.has(f.phase);
// Standing on a floor that a clap takes away.
export const trapped = (p, f) => p.s.swaps.some((o) => o.on && f.floor === o);

const calm = (p) => !p.s.foes.some((f) => !f.dead && !f.ghost && busy(f) && p.gap(f) < 4);
const deck = (p, x, z) => !!floorAt(p.s.solids, x, z, p.h.y + 0.4, 0, 0.6, under) && under.y > p.h.y - 6;

// `fair`: nobody is cheated out of his turn. `loose`: he knows what he is
// doing at the edge.
export function watch(p, { fair, loose }) {
  answer(p, fair);
  hop(p);
  round(p);
  if (!loose) stay(p);
}

function answer(p, fair) {
  const { s, h, keys } = p;
  const clap = () => {
    if (h.clapWait <= 0 && !h.carry) keys.clap = true;
    keys.hand = false;
  };
  if (!s.swaps.includes(h.floor) && s.foes.some((f) => !f.dead && f.awake && trapped(p, f)) && calm(p)) clap();
  for (const f of s.foes) {
    if (f.dead || f.ghost && f.kind !== 'thud') continue;
    if (f.kind === 'oi') {
      if (shoutComing(f, h)) clap();
    } else if (f.kind === 'conk') {
      if (f.p > 0.66 && ballComing(f, h, 1.4)) clap();
    } else if (f.kind === 'yoink') {
      if (f.phase === 'wind' && f.p > 0.5 && p.gap(f) < 4.4) {
        if (netComing(f, h, 1.9)) p.aside(f, (x, z) => deck(p, x, z));
      } else if (!h.carry) p.pull(f);
    } else if (f.kind === 'thud' && f.beneath(h, 1.2) && h.y < f.y && !(fair && f.phase === 'idle')) p.push(h.x - f.x || 0.1, h.z - f.z);
  }
}

// Rail saws are jumped. Where each was a tick ago says which way it runs.
const was = new WeakMap();
function hop(p) {
  const { s, h } = p;
  if (h.state !== 'ground') return;
  for (const r of s.rails) {
    if (r.dead || !r.now) continue;
    const l = hypot(r.to.x - r.from.x, r.to.z - r.from.z);
    const ux = (r.to.x - r.from.x) / l;
    const uz = (r.to.z - r.from.z) / l;
    const last = was.get(r) || { x: r.now.x, z: r.now.z };
    const v = (r.now.x - last.x) * ux + (r.now.z - last.z) * uz;
    last.x = r.now.x;
    last.z = r.now.z;
    was.set(r, last);
    const along = (h.x - r.now.x) * ux + (h.z - r.now.z) * uz;
    const off = (h.x - r.now.x) * -uz + (h.z - r.now.z) * ux;
    if (abs(off) > 1.7) continue;
    const coming = along * v > 0;
    if (abs(along) < (coming ? 1.5 + abs(v) * 120 * 0.16 : 1.4)) p.jump();
    // Nobody waits on the rail.
    else p.push(-uz * (off < 0 ? -1 : 1), ux * (off < 0 ? -1 : 1));
  }
}

// The mallet is walked round, not through.
function round(p) {
  const { s, h } = p;
  for (const m of s.mallets) {
    if (m.dead) continue;
    const d = p.gap(m) || 0.01;
    const rim = m.len + 1.5;
    if (d > rim + 0.8) continue;
    const ox = (h.x - m.x) / d;
    const oz = (h.z - m.z) / d;
    if (d < rim) {
      if (h.state === 'ground' && d < m.len + 1 && swept(m, d * ox, d * oz)) p.jump();
      p.push(ox, oz);
    } else {
      const { x, z } = p.pushed();
      if (x * ox + z * oz >= -0.2) continue;
      const k = x * oz - z * ox > 0 ? 1 : -1;
      p.push(oz * k + ox * 0.15, -ox * k + oz * 0.15);
    }
  }
}

// Is one of its arms about to come by, so far from the middle?
function swept(m, x, z) {
  for (let i = 0; i < m.arms; i++) {
    const a = m.angle + i * 2 * PI / m.arms;
    const along = x * sin(a) + z * cos(a);
    const side = x * cos(a) - z * sin(a);
    if (along > 0 && side * m.speed > -0.6 && abs(side) < 2.1) return true;
  }
  return false;
}

// He may lean over the edge, he may not leave it.
function stay(p) {
  const { s, h, keys } = p;
  const { x, z } = p.pushed();
  const t = h.state === 'ground' ? 0.16 : max(0.2, min(0.6, (h.vy + sqrt(max(0, h.vy ** 2 + 78 * max(0, h.y)))) / 39));
  if (deck(p, h.x + h.vx * t + x * 0.5, h.z + h.vz * t + z * 0.5)) return;
  p.to(0, 0);
  if (h.state === 'ground') {
    keys.jump = false;
    return;
  }
  keys.jumpHeld = true;
  if (h.y >= 0.4 || h.vy >= 0 || deck(p, h.x, h.z)) return;
  if (!h.spent) keys.jump = true;
  else if (s.focus?.kind === 'grip') keys.hand = true;
}
