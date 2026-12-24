// What the device remembers about each mode.
import { load, save } from '../core/storage.js';

export function best(id) {
  try {
    const kept = JSON.parse(load(`best.${id}`) || 'null');
    if (kept) return kept;
  } catch {
    // Something else wrote there. Start over.
  }
  const old = id === 'valley' ? Number(load('valleyBest')) : 0;
  return old > 0 ? { time: old } : {};
}

// Keeps the better of each number and says which ones are new.
export function record(id, run) {
  const was = best(id);
  const now = { ...was };
  const fresh = {};
  const better = { time: (a, b) => a < b, score: (a, b) => a > b, freed: (a, b) => a > b, points: (a, b) => a > b };
  for (const [key, wins] of Object.entries(better)) {
    if (!Number.isFinite(run[key])) continue;
    if (was[key] === undefined || wins(run[key], was[key])) {
      now[key] = run[key];
      if (key === 'points') now.letter = run.letter;
      fresh[key] = true;
    }
  }
  save(`best.${id}`, JSON.stringify(now));
  return { was, now, fresh };
}

// ---- A run that goes on another day -------------------------------------------

// Raised when what is written down changes its shape.
const VERSION = 2;

const { round } = Math;
const tidy = (v) => (typeof v === 'number' ? round(v * 100) : v);
const stands = (o) => (Array.isArray(o) ? o : [o.kind ?? o.skin, o.x, o.y ?? o.top, o.z]).map(tidy);

// A save counts things by their place in a list, so a course where anything has
// been added, moved or swapped cannot use it. One number says what stands where.
function print(c) {
  const lists = [c.solids, c.foes, c.hums, c.marbles, c.shooters, c.bells, c.things, c.crates, c.walls];
  const text = JSON.stringify(lists.map((list) => (list || []).map(stands)));
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(36);
}

// Enough of a look that nothing half written gets into the game.
function sound({ at, stage: k }, c) {
  const fits = (list, like) => Array.isArray(list) && list.length === (like?.length ?? 0);
  return Number.isInteger(at) && at >= -1 && at < c.bells.length && !!k
    && fits(k.gems, c.marbles) && fits(k.bigs, c.shooters) && fits(k.hums, c.hums) && fits(k.things, c.things)
    && [k.marbles, k.kos, k.clock].every(Number.isFinite) && Array.isArray(k.shooters) && typeof k.learned === 'object';
}

export function keep(id, course, stage) {
  save(`run.${id}`, JSON.stringify({ v: VERSION, print: print(course), at: stage.checkpoint, stage: stage.snapshot() }));
}

export function recall(id, course) {
  const text = load(`run.${id}`);
  if (!text) return null;
  try {
    const kept = JSON.parse(text);
    if (kept.v === VERSION && kept.print === print(course) && sound(kept, course)) return kept;
  } catch {
    // Half a line, or something else wrote there.
  }
  putAside(id);
  return null;
}

// Out of the way of the next visit, and still there for whoever wants a look.
export function putAside(id) {
  save(`bad.${id}`, load(`run.${id}`) || '');
  forget(id);
}

export function forget(id) {
  save(`run.${id}`, '');
}
