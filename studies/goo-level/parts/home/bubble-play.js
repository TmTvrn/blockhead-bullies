// Whoever has climbed over the side of the chute and walks about in the empty lab: after a few seconds a bubble comes and sets him down on it again.
// Not in the two hiding places of the bosses, and not where the goal is a few steps away.
import { ALL, GAPS, heightAt, pathAt } from './path.js';

const { sin, PI, min, max, hypot, abs } = Math;

const EMPTY_LAB = ['p2', 'p3', 'p4', 'p5', 'p6'];

export function backToTheChute(k, home) {
  const { L } = k;
  let hurt = -9;
  k.on('hurt', () => {
    hurt = L.time;
  });
  k.thing({
    view: 'liftbubble',
    at: { x: 0, y: 60, z: -90 },
    always: true,
    x: 0,
    y: 0,
    z: 0,
    size: 0,
    inside: false,
    t: 0,
    wait: 0,
    lone: 0,
    from: [0, 0, 0],
    to: [0, 0, 0],
    before(_, dt) {
      const h = L.s.hero;
      const { riding } = home.ride;
      if (riding || !L.flags.chute) this.lone = 0;
      else this.lone += dt;
      if (!L.flags.chute || L.won || L.show || h.state === 'fall' || h.state === 'dead') {
        this.inside = false;
        this.size = this.wait = 0;
        return;
      }
      if (this.inside) {
        carry(L, this, h, dt);
        return;
      }
      if (riding || (h.state === 'ground' && !isLost(L, this, h, hurt))) {
        this.wait = 0;
        this.size = max(0, this.size - dt * 3);
        return;
      }
      if ((this.wait += dt) >= 5) fetch(L, this, h, dt);
    },
  });
}

// It waits for a fight, but not for a bully who only stands there, and never longer than 12 s.
function isLost(L, bubble, h, hurt) {
  const id = h.floor?.partId;
  if (!EMPTY_LAB.includes(id) || (id === 'p6' && h.y > 86) || h.y < 27) return false;
  return bubble.lone >= 12 || !(L.time - hurt < 3 || L.s.foes.some((f) => isAfter(f, h)));
}

function isAfter(f, h) {
  return (
    !f.dead &&
    !f.over &&
    !f.beaten &&
    !f.ghost &&
    f.awake &&
    (f.phase === 'wind' || f.phase === 'strike') &&
    hypot(f.x - h.x, f.z - h.z) < 12 &&
    abs(f.y - h.y) < 5
  );
}

function carry(L, bubble, h, dt) {
  bubble.t += dt;
  const u = min(1, bubble.t / bubble.time);
  const e = u * u * (3 - 2 * u);
  const [a, b] = [bubble.from, bubble.to];
  Object.assign(h, {
    x: a[0] + (b[0] - a[0]) * e,
    y: a[1] + (b[1] - a[1]) * e + 6 * sin(PI * e),
    z: a[2] + (b[2] - a[2]) * e,
    vx: 0,
    vy: 0,
    vz: 0,
    inv: 0.6,
  });
  bubble.x = h.x;
  bubble.y = h.y + 0.75;
  bubble.z = h.z;
  if (u >= 1) {
    bubble.inside = false;
    bubble.size = bubble.wait = 0;
    L.emit('pop', { x: h.x, y: h.y + 0.8, z: h.z });
  }
}

function fetch(L, bubble, h, dt) {
  if (bubble.size <= 0) {
    bubble.x = h.x + 3;
    bubble.y = h.y - 5;
    bubble.z = h.z + 3;
    L.emit('blub', { x: bubble.x, y: bubble.y, z: bubble.z });
  }
  bubble.size = min(1, bubble.size + dt * 2);
  const dx = h.x - bubble.x;
  const dy = h.y + 0.75 - bubble.y;
  const dz = h.z - bubble.z;
  const l = hypot(dx, dy, dz) || 1;
  const v = min(l, 9 * dt) / l;
  bubble.x += dx * v;
  bubble.y += dy * v;
  bubble.z += dz * v;
  if (l > 0.7 || bubble.size < 0.9 || (h.state !== 'ground' && h.state !== 'air')) return;
  const s = nearestPlace(h);
  const p = pathAt(s);
  bubble.to = [p.x, heightAt(s) + 1.2, p.z];
  bubble.from = [h.x, h.y, h.z];
  bubble.time = 1.2 + hypot(p.x - h.x, bubble.to[1] - h.y, p.z - h.z) / 16;
  bubble.t = 0;
  bubble.inside = true;
  if (h.state === 'ground') L.bounce(0.3, 0.5);
}

// The nearest place on the chute that is not right before a hole. Height counts less than the way.
function nearestPlace(h) {
  let best = 1e9;
  let to = 20;
  for (let s = 8; s < ALL - 14; s += 2) {
    if (GAPS.some((g) => s > g[0] - 14 && s < g[1] + 2)) continue;
    const p = pathAt(s);
    const d = hypot(p.x - h.x, p.z - h.z) + 0.6 * abs(heightAt(s) - h.y);
    if (d < best) {
      best = d;
      to = s;
    }
  }
  return to;
}
