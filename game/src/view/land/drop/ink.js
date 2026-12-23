// Which act's ink the quilt is printed in, and how one runs into the next.
import { Color } from 'three';
import { waysOf } from '../lie.js';
import { lookOf } from '../script.js';

const { floor, min, max } = Math;
// He looks north and down, so the floor he sees lies this far ahead of him for
// every metre he is above it.
const AHEAD = 1.95;
// How much nearer one act has to be than the next before its ink is pure.
const RUN = 130;

// The act whose stretch of the way is nearest, so the ink changes with the land,
// and how far its neighbour's ink has run into it: 0 to 0.5.
export function lookAt(course, lie) {
  const line = waysOf(course).map((p) => ({ ...p, z: p.z - (p.y - lie(p.x, p.z)) * AHEAD }));
  const looks = line.map((p) => lookOf(course, p.act));
  const names = [...new Set(looks)];
  return (x, z) => {
    const near = names.map(() => Infinity);
    line.forEach((p, i) => {
      const n = names.indexOf(looks[i]);
      near[n] = min(near[n], (p.x - x) ** 2 + (p.z - z) ** 2);
    });
    let a = 0;
    let b = -1;
    near.forEach((d, n) => {
      if (n && d < near[a]) [a, b] = [n, a];
      else if (n && (b < 0 || d < near[b])) b = n;
    });
    const d = Math.sqrt(near[a]);
    const run = b < 0 ? 0 : max(0, 0.5 - (Math.sqrt(near[b]) - d) / RUN);
    return { look: names[a], d, next: names[b], run };
  };
}

// One ink partly run into another, in steps, so there are few of them. Only
// inside a family: teal and orange make mud, so there the border just frays.
const WARM = new Set(['works', 'haul']);
export function mixer(inkOf) {
  const made = new Map();
  const mixed = (a, b, k) => {
    if (typeof a === 'number') return new Color(a).lerp(new Color(b), k).getHex();
    return Array.isArray(a) ? a.map((c, i) => mixed(c, b[i], k)) : a;
  };
  return ({ look, next, run }) => {
    const step = floor(run * 8) / 8;
    if (!step || WARM.has(look) !== WARM.has(next) || inkOf(look) === inkOf(next)) return inkOf(look);
    const key = `${look} ${next} ${step}`;
    if (!made.has(key)) {
      const [a, b] = [inkOf(look), inkOf(next)];
      made.set(key, Object.fromEntries(Object.keys(a).map((n) => [n, mixed(a[n], b[n] ?? a[n], step)])));
    }
    return made.get(key);
  };
}
