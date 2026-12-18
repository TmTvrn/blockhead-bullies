// A single friendly row demonstrates the organ before the two-row duel.
// Same two-beat lift and guard check, slower travel, no damage on a miss.
import { clamp01 } from '../core/math.js';
import { BAR } from '../combat/backbeat.js';
import { guarding } from '../combat/fight.js';

export function soundcheck(f) {
  const h = f.hero;
  const p = f.block.soundcheck;
  const t = f.time;
  let b = f.soundcheck;
  if (b?.returned != null) {
    if (b.hit) return;
    const u = clamp01((t - b.returned) / b.turn);
    b.z = b.from + (b.end - b.from) * u * (2 - u);
    if (u === 1) {
      b.hit = t;
      f.tune(f.block.last.index);
      f.event('keyReturn', { x: 0, z: b.end }, 'ROLLER OFF!');
    }
    return;
  }
  const floor = f.surface;
  // Pitch follows the pad, so taking the route backwards plays it in reverse.
  if (!f.air && floor !== f.lastPad) {
    f.lastPad = floor;
    if (floor.type === 'key' || floor === f.block.heart) f.event('relayLand', h, '', floor.type === 'key' ? 1 : 2);
  }
  if (floor !== p) {
    f.soundcheck = null;
    return;
  }
  const back = p.z - p.d / 2;
  const front = p.z + p.d / 2;
  if (!b || t - b.at > BAR.lead + BAR.flight + 0.9) {
    if (f.air) return;
    b = { at: t, z: back, front, turn: 0.49, passed: false, launched: false, returned: null };
    f.soundcheck = b;
    f.event('keyLift', p);
  }
  const age = t - b.at - BAR.lead;
  if (age >= 0 && !b.launched) {
    b.launched = true;
    f.event('keyRush', p);
  }
  b.z = back + p.d * clamp01(age / BAR.flight);
  if (b.passed) return;
  // The last fraction of the sweep can end between simulation ticks.
  // Test the front lip once before retiring the row.
  if (age >= BAR.flight) b.passed = true;
  // Don't catch from a neighbouring deck, even during a jump to the north.
  if (Math.abs(h.x - p.x) > p.w / 2 + 0.09 || h.z < back - 0.09 || h.z > front + 0.09) return;
  const due = clamp01((h.z - back) / p.d) * BAR.flight - age;
  if (due > 0) {
    f.dangerIn = Math.min(f.dangerIn, due);
    return;
  }
  b.passed = true;
  if (guarding(h, t) && f.threat({ x: h.x, z: b.z - 0.6 }, true)) {
    b.from = b.z;
    b.end = f.block.last.z + f.block.last.d / 2 - 2;
    b.returned = t;
  }
}
