// How well did it go? One letter, from things a player can feel: how many
// Hums came home, how rarely he was hit, how quickly it went by.
const { min, max, round } = Math;
const clamp = (v) => min(1, max(0, v));
const LETTERS = [[92, 'S'], [78, 'A'], [60, 'B'], [0, 'C']];

export const letter = (points) => LETTERS.find(([least]) => points >= least)[1];

export function gradeRun({ time, hits = 0, falls = 0, freed = 0, hums = 0, par = 330 }) {
  const care = clamp(1 - (hits + falls) / 14);
  const pace = clamp(1 - (time - par) / (par * 1.4));
  const hearts = hums ? freed / hums : 1;
  const points = round(40 * hearts + 32 * care + 28 * pace);
  return { points, letter: letter(points) };
}

export function gradeArena({ round: reached, rounds, hits = 0, won }) {
  const points = round(70 * (won ? 1 : (reached - 1) / rounds) + (won ? 30 * clamp(1 - hits / 16) : 0));
  return { points, letter: letter(points) };
}
