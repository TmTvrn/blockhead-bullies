import { clampSym, dist } from '../core/math.js';
import { catchIn } from '../core/timing.js';
import { relayInput } from '../world/relay.js';
import { BLAST_RADIUS, CAST, PARADE, PINCH, POP, STAMP } from './fight.js';
import { snapIn } from './poles.js';
import { skateIn } from './rotor.js';

const IMPACT = { pincer: PINCH.beat, bonk: 0.61, stepper: STAMP.beat, drill: 0.755, flame: CAST.beat, frost: CAST.beat };
const RADIUS = { pincer: PINCH.r, bonk: 1.98, drill: 1.68, stepper: STAMP.r, flame: CAST.circle };
const OPEN_STRIKE_KINDS = new Set(['bunker', 'vault', 'walker', 'wizard']);
const LUNGE_MODES = new Set(['kick', 'saw', 'mimic', 'wheel']);
const DUEL_PARRY_MODES = new Set(['jab', 'hook']);

const edge = (n) => Math.sign(n) * Math.max(0, Math.abs(n) - 1);
const open = (a) => a.phase === 'recover' || a.phase === 'stun';

function steerToward(move, x, z) {
  const scale = Math.max(1, Math.hypot(x, z));
  move.x = x / scale;
  move.z = z / scale;
}

function applyBaseMovement(f, aim, move) {
  if (!aim) return;
  const h = f.hero;
  // Work in an arc just outside contact. At the rail, cut back into the
  // court. Keep the Bruiser close enough to show both halves of his hook.
  const d = dist(aim, h) || 1;
  const dx = (aim.x - h.x) / d;
  const dz = (aim.z - h.z) / d;
  const reach = aim.kind === 'bruiser' || aim.kind === 'bomb' ? 2.86 : 4.35;
  const side = Math.sin(f.time * 0.99) > 0 ? 1 : -1;
  const inward = clampSym(d - reach, 1);
  steerToward(
    move,
    dx * inward + dz * side * 0.53 - edge(h.x / 6) * 2.8,
    dz * inward - dx * side * 0.53 - edge(h.z / 3.35) * 2.8,
  );
  // In the boss duel hold back on his windup to catch the whole pattern.
  move.hit = aim.phase !== 'roar' && (
    h.riposte > 0
    || open(aim)
    || aim.phase === 'idle'
    || (aim.kind !== 'bruiser' && (aim.phase !== 'strike' || OPEN_STRIKE_KINDS.has(aim.kind)))
  );
  if (aim === f.crownDuel) {
    // A jab and hook are close enough to bank a Duet. Show the player
    // how to hold the first catch, then fire both hands on the second.
    if (h.chord === 1 && !open(aim) && (aim.mode === 'jab' || (aim.mode === 'hook' && !aim.deflected))) {
      move.hit = false;
    }
    if (h.counter && f.crownGuard) move.hit = true;
    // Don't chase the leap. Stay on the open side and make the boss
    // come to us, with room to jump the incoming sweep on reaction.
    if (aim.phase === 'bound' || (aim.phase === 'wind' && f.crownEcho?.phase === 'spin')) {
      steerToward(move, 0, 0);
    }
  }
}

function applyThreatReaction(f, a, enemies, move, guard) {
  const h = f.hero;
  const k = a.mode;
  const phase = a.phase;
  const d = dist(a, h);
  const wind = phase === 'wind' && a.locked;
  const strike = phase === 'strike';
  const left = (1 - a.p) * a.duration;

  if (a === f.crownDuel && (wind || phase === k)) {
    const due = catchIn(f);
    if (!a.contacts.has(h)) steerToward(move, 0, 0);
    if (DUEL_PARRY_MODES.has(k)) {
      if (due < 0.08) guard(a);
    } else if (due < 0.17) {
      move.jump = true;
    }
    return;
  }

  if (wind || strike) {
    // Sidestep the Dasher into a portal or let a solo wheel rebound.
    if ((f.gate?.saw === a && !f.gate.used) || (k === 'wheel' && !a.leg && enemies.length === 1)) {
      const u = Math.cos(a.yaw);
      const v = -Math.sin(a.yaw);
      const side = a.x * u + a.z * v > 0 ? -1 : 1;
      steerToward(move, u * side, v * side);
      return;
    }
    if (IMPACT[k]) {
      // Pause under the opening hammer to show the catch, then shoot
      // both hands on the first beat of the recovery.
      const due = strike ? (IMPACT[k] - a.p) * a.duration : Infinity;
      if (due > 0) steerToward(move, 0, 0);
      const near = k === 'frost'
        ? Math.min(Math.abs(a.aim.x - h.x), Math.abs(a.aim.z - h.z)) < CAST.cross + h.r
        : dist(a.aim, h) < h.r + RADIUS[k];
      if (near && due > 0) {
        // Let the first boot hit the floor so the audience gets the
        // whole one-two. Catch the other boot and trip him on the spot.
        const jump = (k === 'bonk' && enemies.length > 1) || (k === 'stepper' && !a.stamp.second && enemies.length === 1);
        if (jump && due < 0.16) move.jump = true;
        if (!jump && due < 0.092) guard(a);
      }
    }
    if (k === 'rotor') {
      const due = skateIn(a, h);
      if (due < 0.45) steerToward(move, 0, 0);
      if (due < 0.092) guard(a);
    }
    if (k === 'vault' || k === 'walker') {
      // Listen for the four laughs. Each descending note can be caught.
      steerToward(move, 0, 0);
      const range = (k === 'walker' ? PARADE.r : BLAST_RADIUS) + h.r;
      for (const s of a.shots) {
        if (s.launched && !s.landed && s.p > 0.89 && dist(s.aim, h) < range) guard(a);
      }
    }
    if (k === 'poles') {
      const due = snapIn(a, h);
      if (due < 0.34) steerToward(move, 0, 0);
      if (due < 0.092) guard(a);
    }
    if (k === 'bomb' && d <= POP.r + h.r) {
      if (enemies.length === 1 || left < 0.26) steerToward(move, 0, 0);
      if (left < 0.092) guard(a);
    }
    if (k === 'bunker') {
      // Run down the clear strip between the two saw paths.
      steerToward(move, a.x + Math.sin(a.yaw) * 2.12 - h.x, a.z + Math.cos(a.yaw) * 2.12 - h.z);
      if (strike) {
        for (const b of a.blades) if (!b.blocked && dist(b, h) < 1.7) guard(a);
      }
    }
    if (LUNGE_MODES.has(k)) {
      steerToward(move, 0, 0);
      if (wind && left < 0.05 && d < 2.65) guard(a);
      if (strike && d < (k === 'wheel' ? 3 : 3.45)) guard(a, k !== 'mimic' && d > 2.65);
    }
  }

  if (phase === 'bounce' && left < 0.05 && d < 2.25) guard(a);
  if (phase === 'jab' && a.p < 0.17 && d < 4.9) guard(a);
  if (phase === 'hook' && a.p > 0.1 && a.p < 0.25 && d < 4) guard(a);
  if ((phase === 'spin' || (phase === 'flat' && a.p > 0.04)) && d < 4.6) move.jump = true;
}

function applySpecialReaction(f, move, guard) {
  const h = f.hero;
  if (f.backbeat && f.backbeat.returned == null) {
    const b = f.backbeat;
    steerToward(move, 0, 0);
    move.hit = false;
    // Show both answers. Let the first line pass underneath, then
    // turn the second back with the same button as the hammer lesson.
    const due = catchIn(f);
    if (b.row === 1 && !b.passed && due < 0.18) move.jump = true;
    if (b.row === 2 && !b.passed && due < 0.08) guard(b);
  } else if (f.crownEcho && f.crownEcho.phase !== 'spin') {
    // Jump the first sweep, then catch its echo on the diamond cue.
    const due = catchIn(f);
    if (f.crownEcho.beat >= 2) move.hit = false;
    // Back off the landing during the count. A little space gives the
    // wave time to travel and keeps the player outside the following jab.
    const e = f.crownEcho;
    const safeX = e.x + (e.x > 0 ? -5 : 5);
    steerToward(move, safeX - h.x, Math.min(3.3, e.z + 2.5) - h.z);
    if (due < 0.42) steerToward(move, 0, 0);
    if (due < 0.08) guard(e);
  } else if (!move.parry && !h.jump) {
    for (const wave of f.rings) {
      if (!wave.passed && dist(wave, h) - wave.r < 1.82) move.jump = true;
    }
  }
}

// Attract mode reads the visible tells and steers the same two hands as a
// player. No future state, auto-damage or special rules during takeover.
export function demoInput(f) {
  if (f.relay) return relayInput(f);
  const h = f.hero;
  const enemies = f.foes.filter((a) => a.hp && a.phase !== 'enter');
  const move = { x: 0, z: 0, hit: false, jump: false, parry: false };
  applyBaseMovement(f, f.targetFoe, move);

  function guard(a, glide = false) {
    if (h.parry || h.guardHeld || h.phase === 'stun') return;
    move.parry = true;
    move.jump = false;
    if (glide) steerToward(move, a.x - h.x, a.z - h.z);
    else steerToward(move, 0, 0);
  }

  for (const a of enemies) {
    if (move.parry) break;
    applyThreatReaction(f, a, enemies, move, guard);
  }
  applySpecialReaction(f, move, guard);
  return move;
}
