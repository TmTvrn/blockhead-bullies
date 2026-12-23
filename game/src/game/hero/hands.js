// One button, and the hands know what to do with it. In front of a knob it
// pulls, under a grip it zips, between two posts it slings, with a bomb
// overhead it throws. Anywhere else it is a punch.
import { FLOW, FOLLOW, MITT, RIP, THROW } from '../tuning.js';
import { dropMitts, launch, sendHome } from './mitts.js';
import { isFree } from './body.js';
import { startSling } from './holds/sling.js';
import { startTug } from './holds/tug.js';
import { follow, startZip } from './holds/zip.js';
import { aim, behind, chase, focus, gateHere, heading, UP } from './aim.js';
import { haul, hurl, moveHurled, snatch } from './carry.js';

const { sin, cos, atan2, hypot, max } = Math;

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
