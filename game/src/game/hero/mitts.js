// Two hands with a life of their own. Each is always in exactly one place:
// docked beside Pip, flying out, coming home, or holding on to something.
import { ease, mix } from '../../core/math.js';
import { CLAP, FLOW, MITT, PIP, RIP } from '../tuning.js';

const { sin, cos, atan2, hypot, min, max } = Math;
const PHASE = { ledge: 'ledge', clap: 'clap', latch: 'latch', post: 'latch', boots: 'latch', under: 'under', hold: 'hold', cable: 'latch', rip: 'latch' };
const at = { x: 0, y: 0, z: 0 };

// A point carried by Pip: `out` to the side, `forward` along his facing.
export function socket(h, side, forward = 0.1, up = 0.82, out = 0.74, to = at) {
  const s = sin(h.yaw);
  const c = cos(h.yaw);
  to.x = h.x + c * side * out + s * forward;
  to.y = h.y + up;
  to.z = h.z - s * side * out + c * forward;
  return to;
}

function put(m, p) {
  m.x = p.x;
  m.y = p.y;
  m.z = p.z;
}

export function makeMitts(h) {
  return [-1, 1].map((side) => {
    const m = {
      side, phase: 'dock', role: '', age: 0, x: 0, y: 0, z: 0, yaw: h.yaw, pitch: 0, big: 0,
      ox: 0, oy: 0, oz: 0, dx: 0, dy: 0, dz: 0, dist: 0, range: 0, dmg: 1, target: null, struck: [],
    };
    put(m, socket(h, side));
    return m;
  });
}

function begin(m, phase, role, target) {
  m.phase = phase;
  m.role = role;
  m.target = target;
  m.age = 0;
  m.ox = m.x;
  m.oy = m.y;
  m.oz = m.z;
}

// Both hands drop what they are doing and take up one job.
export function dropMitts(s, role, target = null) {
  for (const m of s.mitts) {
    m.big = 0;
    begin(m, PHASE[role], role, target);
  }
  if (role !== 'post') return;
  // Each hand takes the post on its own side.
  const [a, b] = s.mitts;
  const far = (m, p) => hypot(m.x - p.x, m.z - p.z);
  const swap = far(a, target.posts[1]) + far(b, target.posts[0]) < far(a, target.posts[0]) + far(b, target.posts[1]);
  a.post = target.posts[swap ? 1 : 0];
  b.post = target.posts[swap ? 0 : 1];
}

// One hand takes the job, the other comes home.
export function oneHand(s, m, role, target = null) {
  for (const o of s.mitts) if (o !== m && o.phase !== 'dock') begin(o, 'back', '', null);
  m.big = 0;
  begin(m, PHASE[role], role, target);
}

export function sendHome(s, now = false) {
  for (const m of s.mitts) {
    if (now) {
      begin(m, 'dock', '', null);
      m.big = 0;
      put(m, socket(s.hero, m.side));
    } else if (m.phase !== 'dock' && m.phase !== 'back') begin(m, 'back', '', null);
  }
}

export function launch(s, m, to, { big = false, dmg = 1, range = MITT.range, target = null } = {}) {
  const h = s.hero;
  put(m, socket(h, m.side, 0.35, 0.86, 0.36));
  begin(m, 'out', 'punch', target);
  const dx = to.x - m.x;
  const dy = to.y - m.y;
  const dz = to.z - m.z;
  const l = hypot(dx, dy, dz) || 1;
  m.dx = dx / l;
  m.dy = dy / l;
  m.dz = dz / l;
  m.dist = 0;
  m.range = range;
  m.big = big ? 1 : 0;
  m.dmg = dmg;
  m.struck.length = 0;
  h.punch[m.side < 0 ? 0 : 1] = 0;
}

function fly(s, m, dt) {
  const t = m.target;
  if (t && !t.dead) {
    // A soft lean toward a moving target. Never a U-turn.
    const dx = t.x - m.x;
    const dy = t.y + (t.aimY ?? t.h * 0.55) - m.y;
    const dz = t.z - m.z;
    const l = hypot(dx, dy, dz) || 1;
    if (dx * m.dx + dy * m.dy + dz * m.dz > 0) {
      const k = min(1, dt * 14);
      m.dx = mix(m.dx, dx / l, k);
      m.dy = mix(m.dy, dy / l, k);
      m.dz = mix(m.dz, dz / l, k);
      const n = hypot(m.dx, m.dy, m.dz) || 1;
      m.dx /= n;
      m.dy /= n;
      m.dz /= n;
    }
  }
  const step = MITT.speed * (1 + FLOW.fists * s.flow) * dt;
  m.x += m.dx * step;
  m.y += m.dy * step;
  m.z += m.dz * step;
  m.dist += step;
  m.yaw = atan2(m.dx, m.dz);
  m.pitch = Math.asin(max(-1, min(1, m.dy)));
  const hit = s.strike(m, m.big ? 0.92 : MITT.r);
  // In full flow a fist that has floored somebody keeps going.
  const last = m.struck.at(-1);
  const down = !!last && (last.dead || last.doomed);
  const on = hit === 'hit' && (m.big || (s.run?.tier && down));
  if (on && down) m.target = null;
  if ((hit && !on) || m.dist >= m.range || s.blocked(m)) {
    begin(m, 'back', '', null);
  }
}

function comeHome(s, m, dt) {
  const p = socket(s.hero, m.side);
  const dx = p.x - m.x;
  const dy = p.y - m.y;
  const dz = p.z - m.z;
  const gap = hypot(dx, dy, dz);
  const step = (MITT.home + hypot(s.hero.vx, s.hero.vz)) * dt;
  if (gap <= step + 0.05) {
    begin(m, 'dock', '', null);
    m.big = 0;
    put(m, p);
    s.emit({ type: 'mittBack', x: p.x, y: p.y, z: p.z });
    return;
  }
  m.x += dx / gap * step;
  m.y += dy / gap * step;
  m.z += dz / gap * step;
  m.yaw = atan2(dx, dz);
  m.pitch = 0;
}

const hold = {
  ledge(s, m) {
    const h = s.hero;
    socket(h, m.side, PIP.r + 0.02, 0, 0.58);
    at.y = h.hold.solid.top + h.hold.lift + 0.06;
    m.yaw = h.yaw;
  },
  clap(s, m) {
    const h = s.hero;
    const shut = ease(m.age / 0.045);
    socket(h, m.side, 0.62, 0.82, mix(0.6, 0.1, shut));
    m.yaw = h.yaw;
    if (h.clap > CLAP.window + 0.05 && h.caught > 0.16) begin(m, 'back', '', null);
  },
  latch(s, m) {
    const h = s.hero;
    const t = m.target;
    at.x = t.x + cos(h.yaw) * m.side * 0.2;
    at.y = t.y;
    at.z = t.z - sin(h.yaw) * m.side * 0.2;
    m.yaw = h.yaw;
  },
  post(s, m) {
    at.x = m.post.x;
    at.y = m.post.y;
    at.z = m.post.z;
    m.yaw = s.hero.yaw;
  },
  boots(s, m) {
    const h = s.hero;
    const t = m.target;
    at.x = t.x + cos(h.yaw) * m.side * 0.27;
    at.y = t.y - 0.2;
    at.z = t.z - sin(h.yaw) * m.side * 0.27;
    m.yaw = h.yaw;
  },
  under(s, m) {
    const t = m.target;
    const h = s.hero;
    at.x = t.x + cos(h.yaw) * m.side * 0.16;
    at.y = t.y - 0.13 - 0.5 * ease(m.age / 0.16);
    at.z = t.z - sin(h.yaw) * m.side * 0.16;
    m.yaw = h.yaw;
    if (m.age > 0.17) begin(m, 'back', '', null);
  },
  // The fist over the cable, a little ahead of him.
  cable(s, m) {
    const l = s.hero.line;
    at.x = l.x;
    at.y = l.y;
    at.z = l.z;
    m.yaw = s.hero.yaw;
  },
  // One hand on either side, then apart. Pip does not have to stand still.
  rip(s, m) {
    const t = m.target;
    const u = ease((m.age - RIP.grip) / (RIP.time - RIP.grip));
    const out = m.side * ((t.w ?? 1.2) / 2 + 0.7 * u);
    at.x = t.x + cos(s.hero.ripping?.yaw ?? 0) * out;
    at.y = t.y;
    at.z = t.z - sin(s.hero.ripping?.yaw ?? 0) * out;
    m.yaw = s.hero.ripping?.yaw ?? s.hero.yaw;
  },
  hold(s, m) {
    const h = s.hero;
    socket(h, m.side, 0, 1.66, h.carry?.wide ?? 0.34);
    m.yaw = h.yaw;
  },
};

export function tickMitts(s, dt) {
  const h = s.hero;
  for (const m of s.mitts) {
    m.age += dt;
    if (m.phase === 'dock') {
      put(m, socket(h, m.side));
      m.yaw = h.yaw;
      m.pitch = 0;
    } else if (m.phase === 'out') fly(s, m, dt);
    else if (m.phase === 'back') comeHome(s, m, dt);
    else {
      hold[m.role](s, m);
      if (m.phase === 'back') continue;
      const u = m.role === 'clap' || m.role === 'under' ? 1 : ease(m.age / 0.06);
      m.x = mix(m.ox, at.x, u);
      m.y = mix(m.oy, at.y, u);
      m.z = mix(m.oz, at.z, u);
      m.pitch = 0;
    }
  }
}

