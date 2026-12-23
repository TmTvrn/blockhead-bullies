const PREFIX = 'bb.';

// Ignore localStorage access errors (private browsing, disabled storage, or quota limits)
// so offline play continues cleanly with in-memory defaults.
export function load(key) {
  try {
    return localStorage.getItem(PREFIX + key);
  } catch {
    return null;
  }
}

export function save(key, value) {
  try {
    localStorage.setItem(PREFIX + key, value);
  } catch {
    // Ignore storage write errors for the same reason as load().
  }
}

export function readNonNegInt(key) {
  const raw = load(key);
  if (raw === null || raw.trim() === '') return 0;
  const n = Number(raw);
  return Number.isSafeInteger(n) && n >= 0 ? n : 0;
}
