// Two physical hands, each with a single flight. There is no extra projectile pool.
// A shot commits to a line at release. Changing the lock can only aim the NEXT shot.
import { dist, socket } from '../core/math.js';

const { sin, cos, atan2, hypot, min, max, abs, PI } = Math;
const RELEASE = 0.05;
const RECALL = 0.12;
const SPEED = 22;
const ARMOR_PHASES = new Set(['spin', 'flat', 'jab', 'hook']);
const valid = (a) => !a?.dormant && a?.hp > 0 && a.phase !== 'enter' && a.y >= -0.35;
const available = (hand) => hand.phase === 'dock';

function dock(hand, h) {
  const u = sin(h.yaw);
  const pos = socket(h, hand.side, 0.15 + 0.4 * u ** 4);
  hand.x = pos.x;
  hand.z = pos.z;
  hand.y = h.y + 0.88;
  hand.yaw = h.yaw;
}

export function equip(h) {
  return [-1, 1].map((side) => {
    const hand = { side, phase: 'dock', age: 1, power: false };
    dock(hand, h);
    return hand;
  });
}

// Measure on the floor. A hopping rival keeps the same footprint. At
// exactly equal range, keep the current opponent to avoid a one-frame turn.
export function acquire(f) {
  const { hero: h, foes } = f;
  let target = null;
  let best = Infinity;
  for (const a of foes) {
    if (!valid(a)) continue;
    const d = (a.x - h.x) ** 2 + (a.z - h.z) ** 2;
    if (d < best || (d === best && a === f.targetFoe)) {
      best = d;
      target = a;
    }
  }
  // Inside the small bell circle a real hand can ring it, even while
  // the player is running past its defenders.
  if (f.bell) target = f.bell;
  f.targetFoe = target;
  if (target) h.yaw = atan2(target.x - h.x, target.z - h.z);
}

// Cancelling before the hand was thrown should never cost a shot.
export function cancelWindup(h, elapsed) {
  if (h.phase === 'fire' && elapsed < RELEASE) h.fist = 0;
}

export function windShot(f) {
  const { hero: h, hands } = f;
  const power = h.riposte > 0;
  // Don't waste a banked Encore between entrances.
  if (power && (!f.targetFoe || !hands.every(available))) return;
  const lead = hands.find((hand) => available(hand) && hand.side === h.nextSide) || hands.find(available);
  if (!lead) return;
  h.phase = 'fire';
  h.duration = 0.24;
  h.p = 0;
  h.side = power ? 0 : lead.side;
  h.mode = power ? 'encore' : 'shoot';
  h.fist = power ? 0.44 : 0.31;
}

function release(f) {
  const { hero: h, hands, targetFoe: target } = f;
  const power = h.side === 0;
  if (power) {
    h.riposte = 0;
    h.counter = 0;
    f.encoreHits.clear();
  } else {
    h.nextSide = -h.side;
  }
  for (const hand of hands) {
    if (!power && hand.side !== h.side) continue;
    dock(hand, h);
    hand.bell = target?.kind === 'bell' ? target.index : null;
    hand.phase = 'out';
    hand.age = 0;
    hand.recall = false;
    hand.power = power;
    hand.chord = power ? h.chord : 0;
    // Both Encore hands fly parallel down the same lane and share a hit list.
    if (target && !power) hand.yaw = atan2(target.x - hand.x, target.z - hand.z);
    hand.dx = sin(hand.yaw);
    hand.dz = cos(hand.yaw);
    hand.startY = hand.y;
    hand.endY = (target?.y || 0) + (target?.level || 0) + 1;
    hand.range = target ? max(1, dist(target, hand)) : 8;
    if (!power) f.event('shoot', hand);
  }
  if (power) {
    f.event('encore', h, '', h.chord);
    h.chord = 0;
  }
  const kick = power ? 3.7 : 0.84;
  h.vx -= sin(h.yaw) * kick;
  h.vz -= cos(h.yaw) * kick;
}

function turn(hand) {
  hand.phase = 'back';
  hand.age = 0;
  hand.fromX = hand.x;
  hand.fromZ = hand.z;
  hand.fromY = hand.y;
}

export function recallHands(h, finishEncore = false) {
  for (const hand of h.hands) {
    if (available(hand)) continue;
    // A second island catch can arrive before the first Encore lands.
    // Finish its original line, then use the fast return for the next pair.
    hand.recall = true;
    if (finishEncore && hand.phase === 'out' && hand.power) continue;
    turn(hand);
  }
}

function home(f, hand, dt) {
  const h = f.hero;
  const x = hand.x;
  const y = hand.y;
  const z = hand.z;
  dock(hand, h);
  const dx = hand.x - x;
  const dy = hand.y - y;
  const dz = hand.z - z;
  const gap = hypot(dx, dy, dz);
  if (hand.recall ? hand.age >= RECALL : gap <= dt * 32) {
    hand.phase = 'dock';
    hand.age = 0;
    hand.power = false;
    if (!hand.recall) f.event('returnHand', hand);
    return;
  }
  hand.yaw = atan2(dx, dz);
  if (hand.recall) {
    // A recalled hand takes the same time to come home from any distance.
    const t = 1 - hand.age / RECALL;
    hand.x += (hand.fromX - hand.x) * t * t;
    hand.z += (hand.fromZ - hand.z) * t * t;
    hand.y += (hand.fromY - hand.y) * t * t + sin(PI * t) * 0.46;
  } else {
    const t = (dt * 32) / gap;
    hand.x = x + dx * t;
    hand.z = z + dz * t;
    hand.y = y + dy * t;
  }
}

function contact(f, hand) {
  const { hero: h, encoreHits } = f;
  if (f.bell && dist(hand, f.bell) < 1.36) {
    f.ring(hand.power);
    return true;
  }
  for (const a of f.foes) {
    if (!valid(a) || (hand.power && encoreHits.has(a))) continue;
    if (dist(hand, a) > a.r + 0.30 || abs(hand.y - (a.y + (a.level || 0) + 1)) > 1.35) continue;
    const ranged = a.kind === 'bunker' || a.kind === 'vault' || a.kind === 'walker';
    // At Crown Peak, both a successful Slip and a caught Encore pierce
    // the guard. Movement and patience still earn the double-damage opening.
    const armor = a === f.crownDuel
      ? f.crownGuard && !h.counter
      : (a.phase === 'strike' && !ranged) || ARMOR_PHASES.has(a.phase);
    if (a.phase === 'roar' || (armor && !hand.power)) {
      // A normal shot bounces off committed attacks. Never cancel their route.
      f.event('clink', hand);
      return true;
    }
    const open = a.phase === 'recover' || a.phase === 'stun';
    const bonus = hand.power ? 4 + 6 * (hand.chord - 1) : h.counter ? 2 : 0;
    const label = hand.power ? 'ENCORE!' : bonus ? 'COUNTER!' : '';
    h.counter = 0;
    f.damage(a, (open ? 2 : 1) + bonus, h, label, hand.power, hand.yaw);
    if (!hand.power) return true;
    encoreHits.add(a);
  }
  return false;
}

export function tickHands(f, dt, previous) {
  const h = f.hero;
  for (const hand of f.hands) {
    hand.age += dt;
    if (available(hand)) {
      dock(hand, h);
      continue;
    }
    if (hand.phase === 'back') {
      home(f, hand, dt);
      continue;
    }
    const speed = hand.power ? 30 : SPEED;
    hand.x += hand.dx * dt * speed;
    hand.z += hand.dz * dt * speed;
    const t = min(1, (hand.age * speed) / hand.range);
    hand.y = hand.startY + (hand.endY - hand.startY) * t;
    // A wrist can hang just outside the court when the hero hugs a rail.
    // Only turn a shot at the wall if it is travelling out of the court.
    const end = f.city
      ? t >= 1
      : (abs(hand.x) > 10 && hand.x * hand.dx > 0) || (abs(hand.z) > 6 && hand.z * hand.dz > 0);
    if (contact(f, hand) || end) turn(hand);
  }
  if (h.phase === 'fire' && previous < RELEASE && h.p * h.duration >= RELEASE) release(f);
}
