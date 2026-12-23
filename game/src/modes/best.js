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

// A course that has been rebuilt since cannot use what was kept.
const print = (c) => [c.solids, c.foes, c.hums, c.marbles, c.bells, c.things].map((l) => l.length).join('.');

export function keep(id, course, stage) {
  save(`run.${id}`, JSON.stringify({ print: print(course), at: stage.checkpoint, stage: stage.snapshot() }));
}

export function recall(id, course) {
  try {
    const kept = JSON.parse(load(`run.${id}`) || 'null');
    return kept?.print === print(course) ? kept : null;
  } catch {
    return null;
  }
}

export function forget(id) {
  save(`run.${id}`, '');
}
