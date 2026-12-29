import { execFileSync } from 'node:child_process';

/** Runs a script with python3 (it needs Pillow) and returns what it says. -B: no __pycache__ between the sources. */
export const python = (script, ...args) =>
  execFileSync('python3', ['-B', script, ...args.map(String)])
    .toString()
    .trim();
