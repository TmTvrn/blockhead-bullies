// The pit: glowing deep, dark machines, and a leg under every deck that stands free.
import { KIND, Mass } from './kit.js';
import { VIOLET, PLUM, SLATE, INK, AMBER } from './colors.js';
import { matrix, rnd } from './places.js';
import { TANKS } from './town.js';

const { hypot, floor, min } = Math;

export function glowingPit(hall, ctx) {
  const way = ctx.L.solids.filter((s) => !s.move && s.skin !== 'hidden');
  const pit = hall.mass('core').at();
  pit.ink('#3f7a08', KIND.lake).sheet((u, v) => [-60 + 186 * u, 0.4, 36 - 224 * v], 8, 8);
  darkMachines(hall, pit, way);
  lowPipes(pit);
  return deckLegs(ctx.L, way);
}

// Scattered where neither the way nor a great tank stands.
function darkMachines(hall, pit, way) {
  const busy = (x, z, r) =>
    way.some((s) => hypot(s.x - x, s.z - z) < s.reach + r) ||
    TANKS.some(([a, , b, q]) => hypot(a - x, b - z) < q + r + 1);
  for (let i = 0; i < 150; i++) {
    const x = -48 + 162 * rnd(i * 3.1);
    const z = 26 - 204 * rnd(i * 5.7 + 2);
    const w = 3 + 6 * rnd(i + 0.5);
    const h = 3 + 13 * rnd(i * 2.3) ** 2;
    if (busy(x, z, w * 0.6)) continue;
    pit.at(matrix(x, 0, z, floor(rnd(i) * 4) * 0.4));
    pit.ink([INK, PLUM, SLATE][i % 3]);
    if (i % 3) pit.box(0, h / 2, 0, w, h, w * (0.5 + rnd(i + 9)), 0.4).box(0, h, 0, w * 0.6, 1.2, w * 0.4, 0.2);
    else
      pit.drum(
        [
          [w / 2, 0],
          [w / 2, h],
          [w * 0.56, h + 0.2],
          [w * 0.56, h + 1],
          [w * 0.3, h + 2],
          [0, h + 2.2],
        ],
        18,
      );
    if (i % 4 === 1) {
      pit.ink(AMBER, KIND.lamp, 1.2).box(0, h + 0.9, w * 0.2, 0.5, 0.5, 0.5);
      hall.halo(x, h + 1.5, z, 2.4, '#ff9430', 0.6);
    }
  }
}

function lowPipes(pit) {
  for (let i = 0; i < 16; i++) {
    const x = -46 + 150 * rnd(i * 7.7);
    const z = 20 - 190 * rnd(i * 4.1);
    const y = 3 + 7 * rnd(i);
    pit
      .at()
      .ink(i % 2 ? PLUM : VIOLET)
      .tube(
        [
          [x, 0, z],
          [x, y, z],
          [x + 26 * (rnd(i) - 0.5), y, z + 30 * (rnd(i + 4) - 0.5)],
          [x + 26 * (rnd(i) - 0.5), 0, z + 32 * (rnd(i + 4) - 0.5)],
        ],
        0.8 + rnd(i * 9),
        10,
      );
  }
}

// A leg under every deck that stands free. They come and go with their part: => { part id: Mass }
function deckLegs(L, way) {
  const near = ({ x, z }, y) =>
    (L.chute?.line ?? []).some((p) => p[1] < y + 1 && hypot(p[0] - x, p[2] - z) < 4.6) ||
    way.some((s) => s.top < y - 3 && s.top - s.depth > 0 && hypot(s.x - x, s.z - z) < s.reach + 1.2);
  const legs = {};
  for (const s of way) {
    if (
      !['deck', 'round', 'stone', 'grate'].includes(s.skin) ||
      s.reach < 2.6 ||
      s.top - s.depth < 6 ||
      s.leg === false
    )
      continue;
    const y = s.top - s.depth - 2.4;
    if (near(s, y)) continue;
    const r = min(2.1, s.reach * 0.32);
    const m = (legs[s.partId] ??= new Mass(true));
    m.at(matrix(s.x, 0, s.z));
    m.ink(PLUM).drum(
      [
        [r * 2.1, 0],
        [r * 1.7, 5],
        [r * 1.05, 9],
        [r * 0.95, y],
      ],
      18,
    );
    m.ink(VIOLET);
    for (let j = 12; j < y - 2; j += 9.5)
      m.drum(
        [
          [r * 0.98, j - 0.6],
          [r * 1.25, j - 0.35],
          [r * 1.25, j + 0.35],
          [r * 0.98, j + 0.6],
        ],
        18,
      );
    m.ink(PLUM).drum(
      [
        [r * 0.95, y],
        [r * 1.5, y + 2.4],
      ],
      18,
    );
  }
  return legs;
}
