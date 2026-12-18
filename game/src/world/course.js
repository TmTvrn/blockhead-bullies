// Patrols live on a particular piece of street. Their home, attack limits
// and retreat point all travel with that stretch of the course.
import { BEAT, clamp01, dist } from '../core/math.js';
import { JUMP, PINCH, enemy } from '../combat/fight.js';
import { updateCrownSweep } from './crownSweepSim.js';
import { RAIL_RADIUS, railOffset } from './sawRailMath.js';
import { soundcheck } from './soundcheck.js';

const { abs, hypot, min, max, sqrt } = Math;

const MACHINE_SPECS = {
  hammer: { radius: 2.3, strikeBeats: 0.54, impact: 'stamp', contactBeat: 4, low: false },
  rail: { radius: RAIL_RADIUS, strikeBeats: 1.87, impact: 'return', contactBeat: 3, low: true },
  saw: { radius: 1.25, strikeBeats: 1.63, impact: 'return', contactBeat: 4, low: true },
  flame: { radius: 1.55, strikeBeats: 1.35, impact: 'flame', contactBeat: 4, low: false },
  spring: { radius: 1.55 },
  clam: { radius: 2.7, strikeBeats: 0.46, impact: 'pinch', contactBeat: 4, low: true },
  icicle: { radius: 3.1, strikeBeats: 0.76, impact: 'ice', contactBeat: 4, low: false },
};

export function heightAt(p, x, z) {
  if (!p.axis) return p.y;
  if (p.to === p.from) return p.a.y;
  const u = clamp01(((p.axis === 'x' ? x : z) - p.from) / (p.to - p.from));
  return p.a.y + (p.b.y - p.a.y) * u;
}

// First crossroads, west / east paths, then the upper crossing. Each
// district introduces a signature and remixes an earlier one on the way out.
const casts = [
  ['bonk', 'kick', 'wizard', 'stepper', 'saw', 'mimic', 'wheel'],
  ['drill', 'bunker', 'kick', 'saw', 'wheel', 'bomb', 'vault'],
  ['die', 'vault', 'poles', 'wizard', 'pincer', 'kick', 'drill'],
  ['bunker', 'wheel', 'saw', 'drill', 'bonk', 'stepper', 'die'],
  ['wizard', 'bomb', 'walker', 'bunker', 'saw', 'poles', 'wheel'],
  ['stepper', 'die', 'vault', 'poles', 'wheel', 'wizard', 'bonk'],
];
const themes = [
  ['hammer', 'saw', 'flame'],
  ['saw', 'hammer', 'saw'],
  ['flame', 'flame', 'hammer'],
  ['saw', 'saw', 'flame'],
  ['flame', 'hammer', 'saw'],
  ['hammer', 'saw', 'hammer'],
];

export function machine(kind, surface, x, z, offset, scale = 1) {
  return {
    kind,
    surface,
    x,
    home: x,
    z,
    y: heightAt(surface, x, z),
    r: MACHINE_SPECS[kind].radius * scale,
    scale,
    offset,
    phase: 'idle',
    p: 0,
    until: Infinity,
    launch: -Infinity,
    contacts: new Set(),
  };
}

export function buildCourse(blocks, mask) {
  const patrols = [];
  const machines = [];
  for (const block of blocks) {
    const { first, last, district: d, roads, decks } = block;
    const c = casts[d];
    const theme = themes[d];
    const guard = (kind, zone, dx, dz, voice) => {
      // Re-entering a saved street keeps its rescued inhabitants safe.
      if (mask & (1 << voice)) return;
      const a = enemy(kind, zone.x + dx, zone.z + dz, 0.43);
      Object.assign(a, { zone, voice, dormant: true, locked: false, enraged: false });
      a.range = min(a.range, 9.2);
      patrols.push(a);
    };
    const place = (kind, surface, dx = 0, dz = 0, offset = 0) => {
      machines.push(machine(kind, surface, surface.x + dx, surface.z + dz, offset));
    };
    guard(c[0], first, 0, 3.35, first.index);
    guard(c[6], last, 0, 2.72, last.index);
    for (const s of [-1, 1]) {
      const j = s < 0 ? 1 : 2;
      const wing = decks.find((p) => p.index === first.index + j);
      const approach = roads.find((r) => r.b === wing);
      const rise = roads.find((r) => r.a === wing);
      const exit = roads.find((r) => r.b === last && r.dir === -s);
      const mid = rise.b;
      const turn = exit.a;
      guard(c[j], wing, -s * 5.56, 0, wing.index);
      // Guard the road itself, well away from the bell.
      if (s < 0) guard(c[j + 2], mid, 0, 0.6, last.index);
      else guard(c[j + 2], exit, 0, 0, last.index);
      if (s === block.side) guard(c[5], turn, 0, 0.6, last.index);
      if (d >= 2 && s !== block.side) guard(d % 2 ? 'kick' : 'bomb', mid, 0, -0.6, last.index);
      // A pair of enormous stamps frames the first Pogo landing.
      place(theme[0], first, s * (theme[0] === 'hammer' ? 4.13 : 3.56), 3.58, 2 * j);
      if (d > 0) place(theme[1], block.entry, s * 2.07, -2.21, j * 2);
      if (approach.gap) {
        const x = approach.gap.start - s * 1.56;
        place('spring', approach, x - approach.x, 0);
      } else {
        place(theme[j], approach, 0, 0, j);
      }
      place(theme[j], rise, 0, 0, j + 1);
      place(theme[0], turn, -s * 2.65, -0.55, j * 2);
      if (d > 0 || s < 0) place(theme[s < 0 ? 2 : 1], exit, s * exit.w * 0.23, 0, 1.5 * j);
      if (d >= 3) place(theme[2], wing, 3.81 * s, 1.04, j + 2);
    }
    const highway = roads.find((r) => r.gate >= 0 && !r.b.index);
    if (highway) place(theme[0], highway, 0, 0, d);
  }
  return { patrols, machines };
}

export function patrol(f) {
  const h = f.hero;
  const near = [];
  for (const a of f.patrols) {
    if (!a.hp && a.p >= 1) continue;
    const d = dist(a, h);
    if (!f.compact && d > 25) continue;
    // Distant patrols are visible silhouettes. They cannot fire from the
    // edge of the screen or aim across a channel at the bonus platforms.
    const zone = a.zone;
    const dx = max(0, abs(h.x - zone.x) - zone.w / 2);
    const dz = max(0, abs(h.z - zone.z) - zone.d / 2);
    // A defender can be punched all the way across a wide deck. Let it
    // walk back into range instead of stranding a locked bell in a corner.
    // The far sentry joins when Pip commits to its half of a deck.
    // Once awake it can chase a retreating player back to the entrance.
    const sentry = f.compact && ((a.element && a.kind === 'die') || a.kind === 'pincer' || a.kind === 'wizard');
    const waiting = sentry && a.dormant && d > 11.5;
    const sameDeck = f.compact && zone === f.surface;
    const sleep = waiting
      || (!sameDeck && (d > 10.8 || hypot(dx, dz) > 3.6))
      || (f.compact && ((a.kind === 'wheel' && (abs(h.z - zone.z) > zone.d / 2 + 1.5 || abs(h.x) > 11.5)) || !f.started));
    if (a.hp && a.phase === 'idle') a.dormant = sleep;
    a.level = heightAt(zone, a.x, a.z) - f.height;
    near.push(a);
  }
  f.foes = near.sort((a, b) => dist(a, h) - dist(b, h));
}

function launch(f, m) {
  const h = f.hero;
  if (f.air || f.surface !== m.surface || h.phase === 'stun' || f.time - m.launch < 0.92) return;
  if (!h.move) return;
  const forward = f.compact;
  const along = forward ? h.z - m.z : h.x - m.x;
  const across = forward ? h.x - m.x : h.z - m.z;
  const direction = forward ? -Math.cos(h.moveYaw) : Math.sin(h.moveYaw) * m.surface.dir;
  if (abs(along) > 0.5 || abs(across) > 1.42 || direction < 0.45) return;
  m.launch = f.time;
  h.jump = JUMP;
  h.y = 0.07;
  f.air = true;
  f.spring = true;
  f.event('jump', h, 'BOING!');
}

function updateSpring(f, m) {
  launch(f, m);
  const t = f.time - m.launch;
  m.phase = t < 0.23 ? 'strike' : t < 0.67 ? 'recover' : 'idle';
  m.p = t < 0.23 ? t / 0.23 : t < 0.67 ? (t - 0.23) / 0.44 : 0;
}

function updateRailPrediction(f, m, h, active) {
  m.x = m.home + railOffset(m.phase, m.p);
  // Find the leading edge at this Z. Invert the same motion curve
  // as the mesh, including the acceleration at the start of travel.
  if (abs(h.z - m.z) >= m.r || (m.phase !== 'wind' && m.phase !== 'strike') || m.contacts.has(h)) return;
  const contact = h.x - m.home - sqrt(max(0, m.r * m.r - (h.z - m.z) ** 2));
  if (contact > railOffset('strike', 1) || contact < m.x - m.home - 0.08) return;
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 10; i++) {
    const u = (lo + hi) / 2;
    if (railOffset('strike', u) < contact) lo = u;
    else hi = u;
  }
  const due = (m.phase === 'wind' ? m.until : 0) + (hi - (m.phase === 'wind' ? 0 : m.p)) * active * BEAT;
  if (due > 0) f.dangerIn = min(f.dangerIn, due);
}

function updateTimedMachine(f, m, h) {
  // Six beats. Fully readable for two beats before contact. Pause and
  // hitstop suspend the cycle along with the rest of the simulation.
  const spec = MACHINE_SPECS[m.kind];
  const before = m.phase;
  const prev = m.p;
  const t = (f.time / BEAT + m.offset) % 6;
  const contactBeat = spec.contactBeat;
  const active = spec.strikeBeats;
  const end = contactBeat + active;
  const wind = contactBeat - 2;
  m.until = t < contactBeat ? (contactBeat - t) * BEAT : Infinity;
  m.phase = t < wind ? 'idle' : t < contactBeat ? 'wind' : t < end ? 'strike' : 'recover';
  m.p = t < wind ? t / wind : t < contactBeat ? (t - wind) / 2 : t < end ? (t - contactBeat) / active : (t - end) / (6 - end);
  if (m.kind === 'rail') updateRailPrediction(f, m, h, active);

  const near = dist(h, m);
  // The pool copies the Crawler's two warning clicks. Each click is
  // attached to the wrist that visibly closes on this beat.
  if (m.phase === 'wind' && before === 'wind' && near < 9) {
    if (m.kind === 'clam') {
      for (const at of PINCH.clicks) if (prev < at && m.p >= at) f.event('snip', m);
    } else if (m.kind === 'icicle' && prev < 0.65 && m.p >= 0.65) {
      f.event('iceClack', { ...m, y: m.y - f.height });
    }
  }
  if (m.phase === 'wind' && near <= m.r) f.dangerIn = min(f.dangerIn, m.until);
  if (m.phase !== 'strike') {
    m.contacts.clear();
    return;
  }
  if (before !== 'strike' && near < 8) {
    f.event(spec.impact, { ...m, y: m.y - f.height }, '', m.r);
  }
  if (near <= m.r && !m.contacts.has(h)) {
    // Clear the whole exposed arc in one jump. A catch silences the
    // hazard for Pip only, leaving the teeth live for pursuing bullies.
    if (!spec.low || h.y < (f.compact ? 0.91 : 0.43)) {
      m.contacts.add(h);
      f.threat(m, spec.low);
    }
  }
  for (const a of f.foes) {
    if (!a.hp || a.dormant || a.y < -0.35 || a.y > 1.55 || m.contacts.has(a) || dist(a, m) > m.r + a.r - 0.55) continue;
    m.contacts.add(a);
    f.damage(a, 5, m, 'BANK!');
  }
}

export function machinery(f) {
  const h = f.hero;
  f.nearby = f.compact ? f.machines : f.machines.filter((m) => abs(h.z - m.z) < 33 && abs(h.x - m.x) < 33);
  f.dangerIn = Infinity;
  if (f.compact) soundcheck(f);
  for (const m of f.nearby) {
    if (m.kind === 'crown') updateCrownSweep(f, m);
    else if (m.kind === 'spring') updateSpring(f, m);
    else updateTimedMachine(f, m, h);
  }
}
