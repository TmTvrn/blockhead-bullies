// Pure simulation logic for the Crown Peak spiked roller sweep.
import { BEAT, ease } from '../core/math.js';

const { abs, max, min } = Math;

const WIND_BEATS = 2.25;
const ROLL_BEATS = 3.375;
const IDLE_BEATS = 2;
const CYCLE_BEATS = 9;
const ROLL_DURATION = BEAT * ROLL_BEATS;

export const CROWN_TRAVEL = 10.8;
export const CROWN_RADIUS = 1.1;
export const CROWN_HALF = 7;

// The upper bell and the two approach lanes are outside the sweep.
// Only the leading edge has teeth. Jumping over it clears that whole pass.
export function createCrownSweep(surface) {
  const { x, y } = surface;
  const from = surface.z - 3.3;
  return {
    kind: 'crown',
    surface,
    x,
    home: x,
    y,
    z: from,
    from,
    scale: 1,
    r: CROWN_RADIUS,
    halfWidth: CROWN_HALF,
    phase: 'idle',
    p: 0,
    drop: 0,
    until: Infinity,
    contacts: new Set(),
  };
}

export function crownSweepDistance(phase, p) {
  if (phase === 'strike') return p * CROWN_TRAVEL;
  if (phase === 'recover') return CROWN_TRAVEL;
  return 0;
}

export function updateCrownSweep(f, m) {
  if (f.soundcheck?.hit != null) {
    // The returning keyboard drops the spikes where they are. Retire
    // the warning and collision on the same frame.
    if (m.phase !== 'muted') {
      if (m.phase === 'strike') m.drop = 1;
      else if (m.phase === 'wind') m.drop = ease(m.p / 0.52);
      else if (m.phase === 'recover') m.drop = 1 - ease(m.p / 0.46);
      else m.drop = 0;
      m.contacts.clear();
      m.phase = 'muted';
      m.until = Infinity;
    }
    m.p = m.drop * (1 - ease((f.time - f.soundcheck.hit) / 0.31));
    return;
  }

  const h = f.hero;
  const t = (f.time / BEAT) % CYCLE_BEATS;
  const start = IDLE_BEATS + WIND_BEATS;
  const end = start + ROLL_BEATS;
  const last = m.phase;

  if (t < IDLE_BEATS) {
    m.phase = 'idle';
    m.p = t / IDLE_BEATS;
  } else if (t < start) {
    m.phase = 'wind';
    m.p = (t - IDLE_BEATS) / WIND_BEATS;
  } else if (t < end) {
    m.phase = 'strike';
    m.p = (t - start) / ROLL_BEATS;
  } else {
    m.phase = 'recover';
    m.p = (t - end) / (CYCLE_BEATS - end);
  }

  m.z = m.from + crownSweepDistance(m.phase, m.p);
  const live = m.phase === 'strike';
  const near = abs(h.x - m.x) < CROWN_HALF + 5 && abs(h.z - m.z) < 14;
  m.until = m.phase === 'wind' ? (start - t) * BEAT : Infinity;
  if (!live) m.contacts.clear();

  if (last !== m.phase && near && (live || m.phase === 'wind')) {
    f.event(live ? 'stamp' : 'lock', { x: m.x, y: m.y - f.height, z: m.z }, '', live ? 0.8 : 0.5);
  }

  // Predict the first frame of overlap with the same edge painted below.
  // During travel a player can also step into the side of the drum.
  const ahead = h.z - m.z - m.r;
  if (
    abs(h.x - m.x) <= CROWN_HALF
    && !m.contacts.has(h)
    && h.z >= m.z - m.r
    && h.z <= m.from + CROWN_TRAVEL + m.r
  ) {
    if (live && ahead <= 0) {
      m.contacts.add(h);
      f.threat({ x: h.x, z: m.z }, true);
    } else if (live || m.phase === 'wind') {
      const due = (live ? 0 : m.until) + (max(0, ahead) * ROLL_DURATION) / CROWN_TRAVEL;
      f.dangerIn = min(f.dangerIn, due);
    }
  }

  if (!live) return;
  for (const a of f.foes) {
    if (!a.hp || a.dormant || a.y < -0.35 || a.y > 1.55 || m.contacts.has(a)) continue;
    if (abs(a.x - m.x) > CROWN_HALF || abs(a.z - m.z) > m.r) continue;
    m.contacts.add(a);
    f.damage(a, 5, { x: a.x, z: m.z }, 'BANK!');
  }
}
