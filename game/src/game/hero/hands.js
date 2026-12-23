// One button, and the hands know what to do with it. In front of a knob it
// pulls, under a grip it zips, between two posts it slings, with a bomb
// overhead it throws. Anywhere else it is a punch.
import { wrapAngle } from '../../core/math.js';
import { floorAt } from '../course/solids.js';
import { FLOW, FOLLOW, HAUL, MITT, RIP, THROW } from '../tuning.js';
import { dropMitts, launch, sendHome } from './mitts.js';
import { follow, isFree, startSling, startTug, startZip } from './pip.js';

const { sin, cos, atan2, hypot, abs, max } = Math;
const under = {};

// Things that lead somewhere, as opposed to things that open.
const UP = new Set(['grip', 'hook', 'cable']);
const PEACE = new Set([...UP, 'cage']);
// Whoever is this busy does not see two hands coming.
export const OFF = new Set(['act', 'laugh', 'stun', 'notice', 'squash', 'gasp', 'ouch']);

const heading = (s) => (s.stick.m > 0.3 ? atan2(s.stick.x, s.stick.z) : s.hero.yaw);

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
function behind(s) {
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

function gateHere(s) {
  const h = s.hero;
  if (h.state !== 'ground') return null;
  return s.gates.find((g) => !g.off && abs(g.y - h.y) < 0.6 && hypot(g.x - h.x, g.z - h.z) < 1.55) || null;
}

// Small bullies can be followed, caught and thrown.
export const small = (t) => (t.light ?? t.kind === 'boing') && !t.sleep && !t.line;
const chase = (t) => small(t) || (t.kind === 'imp' && !t.taxi);

function snatch(s) {
  const h = s.hero;
  if (h.state !== 'ground' || h.charged > 0) return null;
  const base = heading(s);
  return s.targets.find((t) => small(t) && !t.ghost && !t.dead && OFF.has(t.phase) && hypot(t.x - h.x, t.z - h.z) < HAUL.reach
    && abs(t.y - h.y) < 1 && abs(wrapAngle(atan2(t.x - h.x, t.z - h.z) - base)) < 1.1) || null;
}

const LIMP = { think() {}, settle() {}, watch() {} };

// Up he goes. While he is overhead or in the air he has no say in anything.
export function haul(s, foe) {
  Object.assign(foe, LIMP, { ghost: true, awake: true, driven: false, vx: 0, vy: 0, vz: 0, floor: null });
  pickUp(s, { kind: 'bully', foe, wide: 0.5 }, foe);
  s.emit({ type: 'haul', kind: foe.kind, x: foe.x, y: foe.y, z: foe.z });
  s.learn('haul');
}

function wake(foe) {
  for (const k of Object.keys(LIMP)) delete foe[k];
  foe.ghost = false;
}

// Dropped, not thrown. He picks himself up.
export function letGo(s) {
  const h = s.hero;
  const { foe } = h.carry;
  h.carry = null;
  wake(foe);
  foe.go('stun', 0.8);
}

function hurl(s, foe, yaw, t) {
  const h = s.hero;
  const x = h.x + sin(yaw) * 0.4;
  const z = h.z + cos(yaw) * 0.4;
  const y = h.y + 1.5;
  const flat = t ? max(0.1, hypot(t.x - x, t.z - z)) : 9;
  const rise = t ? (t.y + (t.aimY ?? t.h * 0.55) - y - 0.5) / flat : -0.05;
  (s.hurled ||= []).push({ foe, t, age: 0, x, y, z, vx: sin(yaw) * HAUL.speed, vy: rise * HAUL.speed, vz: cos(yaw) * HAUL.speed, struck: [foe] });
}

// A thrown bully bowls through everybody in his way.
function moveHurled(s, dt) {
  for (const b of s.hurled) {
    const { foe, t } = b;
    b.age += dt;
    if (t && !t.dead && !b.struck.includes(t)) {
      const dx = t.x - b.x;
      const dy = t.y + (t.aimY ?? t.h * 0.55) - b.y - 0.5;
      const dz = t.z - b.z;
      const l = hypot(dx, dy, dz) || 1;
      const k = Math.min(1, dt * 11);
      b.vx += (dx / l * HAUL.speed - b.vx) * k;
      b.vy += (dy / l * HAUL.speed - b.vy) * k;
      b.vz += (dz / l * HAUL.speed - b.vz) * k;
    } else b.vy -= 14 * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.z += b.vz * dt;
    const f = floorAt(s.solids, b.x, b.z, b.y + 0.3, 0.2, 0.2, under);
    if (f && b.y < f.y) {
      b.y = f.y;
      b.vy = max(0, b.vy);
    }
    Object.assign(foe, { x: b.x, y: b.y, z: b.z, phase: 'thrown', p: Math.min(1, b.age / HAUL.time), yaw: atan2(b.vx, b.vz) });
    let clink = false;
    for (const o of s.targets) {
      if (o.dead || o.ghost || b.struck.includes(o) || hypot(o.x - b.x, o.z - b.z) > o.r + 0.85 || b.y + 1.2 < o.y || b.y > o.y + o.h) continue;
      b.struck.push(o);
      clink = o.hit(s, { dmg: 3, kind: 'throw', yaw: foe.yaw, x: b.x, y: b.y + 0.6, z: b.z, push: 7 }) === 'clink';
      if (clink) break;
    }
    const wall = b.age > 0.05 && s.wallAt(b.x, b.y + 0.7, b.z);
    if (!clink && !wall && b.struck.length < HAUL.most && b.age < HAUL.time) continue;
    b.done = true;
    foe.die(s, { yaw: foe.yaw, big: true });
  }
  s.hurled = s.hurled.filter((b) => !b.done);
}

// Both hands stay behind and take a cage apart. The rest of him runs on.
function startRip(s, cage) {
  const h = s.hero;
  h.ripping = { cage, age: 0, yaw: atan2(cage.x - h.x, cage.z - h.z) };
  h.wait = RIP.time;
  dropMitts(s, 'rip', cage);
  s.emit({ type: 'cageGrab', x: cage.x, y: cage.y, z: cage.z, yaw: h.ripping.yaw });
}

function tear(s, dt) {
  const { ripping } = s.hero;
  if (s.mitts[0].role !== 'rip') s.hero.ripping = null;
  else if ((ripping.age += dt) >= RIP.time) {
    const { cage, yaw } = ripping;
    s.hero.ripping = null;
    sendHome(s);
    s.emit({ type: 'cageRip', x: cage.x, y: cage.y, z: cage.z, yaw });
    cage.rip(s);
    s.learn('rip');
  }
}

function face(h, yaw, time = 0.2) {
  h.yaw = yaw;
  h.aim = time;
}

function punch(s) {
  const h = s.hero;
  if (h.wait > 0) return false;
  if (h.state === 'air' && !(h.charged > 0)) {
    const prey = aim(s, FOLLOW.range, 1, chase);
    if (prey) {
      follow(s, prey);
      return true;
    }
  }
  const [a, b] = s.mitts;
  // On a cable there is one hand to spare.
  const lone = h.state === 'cable';
  const near = (m) => m.phase === 'dock' || (m.phase === 'back' && hypot(m.x - h.x, m.z - h.z) < MITT.close + 0.4);
  const both = near(a) && near(b);
  const big = h.charged > 0 && !lone;
  if (h.chain <= 0) h.combo = 0;
  const pair = !lone && (big || h.combo === 2);
  const far = MITT.range + FLOW.reach * s.flow + (big ? 3 : 0);
  if (pair ? !both : !near(a) && !near(b)) return false;
  const t = aim(s, far) || behind(s);
  const yaw = t ? atan2(t.x - h.x, t.z - h.z) : heading(s);
  face(h, yaw);
  const to = t
    ? { x: t.x, y: t.y + (t.aimY ?? t.h * 0.55), z: t.z }
    : { x: h.x + sin(yaw) * far, y: h.y + 0.86, z: h.z + cos(yaw) * far };
  const shot = { big, dmg: big ? 4 : s.run?.tier === 3 ? 2 : 1, range: far, target: t };
  if (pair) {
    launch(s, a, to, shot);
    launch(s, b, to, big ? { ...shot, dmg: 0 } : shot);
    s.emit({ type: 'double', x: h.x, y: h.y + 0.9, z: h.z, yaw, power: big ? 2 : 1 });
    h.combo = 0;
    h.wait = 0.2;
    if (big) h.charged = 0;
  } else {
    // Left, right, then both.
    const first = h.combo === 1 ? b : a;
    launch(s, near(first) ? first : first === a ? b : a, to, shot);
    s.emit({ type: 'punch', x: h.x, y: h.y + 0.9, z: h.z, yaw, power: h.combo });
    h.combo = lone ? 0 : h.combo + 1;
    h.wait = MITT.recharge;
  }
  h.chain = MITT.chain;
  if (t?.bully) h.brawl = MITT.chain;
  // The first swing in the air holds him up for a moment.
  if (h.state === 'air' && !h.stall) {
    h.stall = 1;
    h.vy = max(h.vy, -0.9);
  }
  s.learn('punch');
  return true;
}

function toss(s) {
  const h = s.hero;
  const { carry } = h;
  if (h.fetch > 0) return false;
  const t = aim(s, 17, 1.15);
  const yaw = t ? atan2(t.x - h.x, t.z - h.z) : heading(s);
  face(h, yaw, 0.26);
  const y = h.y + 1.9;
  const flat = t ? max(0.1, hypot(t.x - h.x, t.z - h.z)) : 9;
  const rise = t ? (t.y + (t.aimY ?? t.h * 0.55) - y) / flat : -0.06;
  h.carry = null;
  if (carry.kind === 'bully') {
    hurl(s, carry.foe, yaw, t);
    sendHome(s);
    s.emit({ type: 'throw', kind: 'bully', x: h.x, y, z: h.z, yaw });
    s.learn('throw');
    return true;
  }
  h.punch[0] = h.punch[1] = 0;
  sendHome(s);
  s.launch({
    kind: carry.kind, foe: carry.foe, owner: 'pip', x: h.x + sin(yaw) * 0.4, y, z: h.z + cos(yaw) * 0.4,
    vx: sin(yaw) * THROW.speed, vy: rise * THROW.speed, vz: cos(yaw) * THROW.speed, target: t, fuse: carry.fuse,
  });
  s.emit({ type: 'throw', x: h.x, y, z: h.z, yaw });
  s.learn('throw');
  return true;
}

// Something is now overhead: a caught cube, a rocket or a very worried bomb.
export function pickUp(s, carry, from) {
  const h = s.hero;
  h.carry = carry;
  h.fetch = 0.16;
  h.from = { x: from.x, y: from.y, z: from.z };
  dropMitts(s, 'hold');
}

export function tickHands(s, dt) {
  const h = s.hero;
  h.wait = max(0, (h.wait || 0) - dt);
  h.chain = max(0, (h.chain || 0) - dt);
  h.brawl = max(0, (h.brawl || 0) - dt);
  h.fetch = max(0, (h.fetch || 0) - dt);
  if (s.hurled?.length) moveHurled(s, dt);
  if (h.ripping) tear(s, dt);
  if (h.carry?.kind === 'bully') Object.assign(h.carry.foe, { phase: 'held', p: 0 });
  s.focus = focus(s);
  s.gate = gateHere(s);
  if (!(s.buffer.hand > 0) || !(isFree(h) || h.state === 'cable')) return;
  let done;
  if (h.carry) done = toss(s);
  else if (s.gate) {
    startSling(s, s.gate);
    done = true;
  } else if (s.focus) {
    const g = s.focus;
    done = true;
    if (UP.has(g.kind) || g.kind === 'boots') startZip(s, g);
    else if (g.kind === 'cage') startRip(s, g);
    else if (g.kind === 'knob') startTug(s, g);
    else g.take(s);
  } else {
    const busy = snatch(s);
    if (busy) haul(s, busy);
    done = !!busy || punch(s);
  }
  if (done) s.buffer.hand = 0;
}

