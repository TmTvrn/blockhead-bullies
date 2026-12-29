// The song, and how the solo runs. A hit = [time, hand 0 right 1 left 2 both, power, 2 = one hand does what both did, where on the skin (+ = his left)].
import { GRAV, side } from './numbers.js';
const { max, sqrt } = Math;
const BAR = [
  [0, 0, 0.75],
  [0.25, 1, 0.6],
  [0.375, 0, 0.45],
  [0.5, 1, 0.65],
  [0.75, 2, 1],
];
export const bar = (at, long, k = 1) => BAR.map(([u, h, p]) => [at + u * long, h, p * k]);
export const roll = (at, long, n, k = 0.4) => Array.from({ length: n }, (_, i) => [at + (i / n) * long, i % 2, k]);
// Before it he counts to four: wood on wood, or with one stick on his own hood.
export const TICKS = [0.46, 0.8, 1.14, 1.48],
  KNOCKS = [0.94, 1.18, 1.42],
  COUNT = 1.74;
export const FIRST = 0.13,
  BARS = [1.2, 0.88, 0.64, 0.48, 0.36],
  SOLO = [],
  STARTS = [];
{
  let t = FIRST;
  for (const l of BARS) {
    STARTS.push(t);
    SOLO.push(...bar(t, l));
    t += l;
  }
  STARTS.push(t);
  SOLO.push(...roll(t, 0.5, 9, 0.5));
}
// BOOM, boom (off the floor), ba-boom (in the air), BOOM (down again): one hop in each bar, as high as its time allows, so lower and quicker each time. Rings run out only from beats on the floor.
export const JUMPS = BARS.map((l, n) => [STARTS[n] + 0.25 * l, STARTS[n] + 0.75 * l]);
const onFloor = ([x, , k]) => k >= 0.44 && !JUMPS.some(([a, b]) => x > a + 0.01 && x < b - 0.01);
// With one arm he plays two bars with holes in them, then the one hand hurries to do both parts: later and wider with every beat. ONE[i] = the song without arm i, HOLES[i] = what arm i would have beaten.
export const ONE = [[], []],
  HOLES = [[], []];
for (const i of [0, 1]) {
  let last = -9;
  for (const [t, h, k] of SOLO) {
    const n = STARTS.filter((x) => t >= x - 1e-6).length - 1,
      m = max(0, n - 2),
      s = side[1 - i];
    if (n < 2) {
      if (h === i) HOLES[i].push(t);
      else {
        ONE[i].push([t, 1 - i, h === 2 ? k * 0.75 : k, h === 2 ? 2 : 0, s * 0.62]);
        last = t;
      }
      continue;
    }
    const at = max(t + (h === i ? 0.04 : 0), last + 0.135);
    if (at > STARTS[5] + 0.28) break;
    last = at;
    ONE[i].push([
      at,
      1 - i,
      h === 2 ? k * 0.75 : max(k, 0.5),
      h === 2 ? 2 : 0,
      h === i ? -s * (0.66 + 0.16 * m) : s * (0.66 + 0.2 * m),
    ]);
  }
}
// The same songs, only the beats that send a ring over the floor.
export const GROUND = SOLO.filter(onFloor),
  ONEGROUND = ONE.map((l) => l.filter(onFloor));
// The right one comes down on his own hoop at MISS. The stick flies up, lands on his skin and hops out.
export const MISS = STARTS.at(-1) + 0.6,
  RISE = 1.75,
  UPV = sqrt(2 * GRAV * RISE),
  LAND1 = MISS + 0.03 + (UPV + sqrt(2 * GRAV * (RISE + 0.45))) / GRAV,
  HOPS = [0.62, 0.42, 0.27, 0.17, 0.11, 0.07];
export const LANDS = [LAND1];
for (const h of HOPS) LANDS.push(LANDS.at(-1) + h);
export const FALLEN = LANDS.at(-1) + 0.27,
  STRIKE = FALLEN + 0.06;
export const STICK_HITS = LANDS.map((t, i) => [t, 0, 0.9 * 0.7 ** i]);
