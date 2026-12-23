// What the device remembers about each mode.
import { load, save } from '../ui/storage.js';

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
