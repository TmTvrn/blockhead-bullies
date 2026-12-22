// One button, and the hands know what to do with it. In front of a knob it
// pulls, under a grip it zips, between two posts it slings, with a bomb
// overhead it throws. Anywhere else it is a punch.
import { wrapAngle } from '../core/math.js';
import { MITT, THROW } from './tuning.js';
import { dropMitts, launch, sendHome } from './mitts.js';
import { isFree, startSling, startTug, startZip } from './pip.js';

const { sin, cos, atan2, hypot, abs, max } = Math;

const heading = (s) => (s.stick.m > 0.3 ? atan2(s.stick.x, s.stick.z) : s.hero.yaw);

// The best thing to hit: close, and roughly where Pip is pointing.
export function aim(s, range, wide = 1) {
  const h = s.hero;
  const base = heading(s);
  let best = null;
  let score = Infinity;
  for (const t of s.targets) {
    if (t.dead || t.ghost) continue;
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

// The best thing to hold on to. The view rings it in mint before you press.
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
  if (!best || best.kind !== 'grip') return best;
  // In a brawl the button means fight.
  const foe = aim(s, 4, 0.8);
  return foe && !foe.minor ? null : best;
}

function gateHere(s) {
  const h = s.hero;
  if (h.state !== 'ground') return null;
  return s.gates.find((g) => !g.off && abs(g.y - h.y) < 0.6 && hypot(g.x - h.x, g.z - h.z) < 1.55) || null;
}

function face(h, yaw, time = 0.2) {
  h.yaw = yaw;
  h.aim = time;
}

function punch(s) {
  const h = s.hero;
  if (h.wait > 0) return false;
  const [a, b] = s.mitts;
  const near = (m) => m.phase === 'dock' || (m.phase === 'back' && hypot(m.x - h.x, m.z - h.z) < MITT.close + 0.4);
  const both = near(a) && near(b);
  const big = h.charged > 0;
  if (h.chain <= 0) h.combo = 0;
  const pair = big || h.combo === 2;
  if (pair ? !both : !near(a) && !near(b)) return false;
  const t = aim(s, big ? MITT.range + 3 : MITT.range) || behind(s);
  const yaw = t ? atan2(t.x - h.x, t.z - h.z) : heading(s);
  face(h, yaw);
  const reach = big ? MITT.range + 3 : MITT.range;
  const to = t
    ? { x: t.x, y: t.y + (t.aimY ?? t.h * 0.55), z: t.z }
    : { x: h.x + sin(yaw) * reach, y: h.y + 0.86, z: h.z + cos(yaw) * reach };
  const shot = { big, dmg: big ? 4 : 1, range: reach, target: t };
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
    h.combo++;
    h.wait = MITT.recharge;
  }
  h.chain = MITT.chain;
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
  h.fetch = max(0, (h.fetch || 0) - dt);
  s.focus = focus(s);
  s.gate = gateHere(s);
  if (!(s.buffer.hand > 0) || !isFree(h)) return;
  let done;
  if (h.carry) done = toss(s);
  else if (s.gate) {
    startSling(s, s.gate);
    done = true;
  } else if (s.focus) {
    const g = s.focus;
    done = true;
    if (g.kind === 'grip' || g.kind === 'boots') startZip(s, g);
    else if (g.kind === 'knob') startTug(s, g);
    else g.take(s);
  } else done = punch(s);
  if (done) s.buffer.hand = 0;
}

