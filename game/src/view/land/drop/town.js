// Where towers stand, the fields have been built over: streets pressed straight
// through them, lamps down the middle, low houses with somebody in.
import { middle, paint } from '../shape.js';

const { hypot, floor } = Math;
// Their slant, a block, a street, how far they run.
const TOWN = { turn: 0.3, block: 44, wide: 7, reach: 176, lamp: 0xffc65c };
const C = Math.cos(TOWN.turn);
const S = Math.sin(TOWN.turn);

function house({ books, lie, inkAt, roll }, x, z, r, tall) {
  const ink = inkAt(x, z);
  const sheet = books.at(x, z);
  const loop = [[-r, -r], [r, -r], [r, r], [-r, r]].map(([p, q]) => [x + p * C - q * S, z + p * S + q * C]);
  const y = lie(x, z);
  const top = y + tall;
  sheet.flat(loop, top, paint(ink.hill[1 + floor(roll() * 3)]));
  loop.forEach((p, i) => {
    const q = loop[(i + 1) % 4];
    const wall = (from, to, low, high, out, k) => {
      const on = (t, h) => [p[0] + (q[0] - p[0]) * t + (q[1] - p[1]) / r * -out, h, p[1] + (q[1] - p[1]) * t + (q[0] - p[0]) / r * out];
      sheet.quad(on(from, high), on(from, low), on(to, low), on(to, high), paint(k));
    };
    wall(0, 1, y - 2, top, 0, ink.side);
    // Only the sides the camera ever sees have windows.
    if (i !== 1 && i !== 2) return;
    for (const t of [0.16, 0.58]) for (let h = 3; h < tall - 2.4; h += 4) if (roll() < 0.6) wall(t, t + 0.26, y + h, y + h + 2, -0.1, TOWN.lamp);
  });
}

export function buildTown(d) {
  const { mid, books, ground, inkAt, inPit, shore, hills, roll } = d;
  const at = (u, w) => [mid[0] + u * C - w * S, mid[1] + u * S + w * C];
  const { block, wide, reach: ends } = TOWN;
  const slab = (u0, u1, w0, w1, lift, k) => {
    const loop = [at(u0, w0), at(u1, w0), at(u1, w1), at(u0, w1)];
    books.at(...middle(loop)).flat(loop, ground(lift), paint(k));
  };
  for (let a = -ends; a <= ends; a += block) for (let b = -ends; b < ends; b += block) for (const across of [false, true]) {
    const lay = (from, to, half, lift, k) => (across ? slab(a - half, a + half, from, to, lift, k) : slab(from, to, a - half, a + half, lift, k));
    const [x, z] = across ? at(a, b + block / 2) : at(b + block / 2, a);
    if (inPit(x, z, block / 2)) continue;
    const ink = inkAt(x, z);
    lay(b - wide / 2, b + block + wide / 2, wide / 2, across ? 2.05 : 2.2, ink.bank);
    for (let i = 0; i < 4; i++) lay(b + (i + 0.35) * block / 4, b + (i + 0.62) * block / 4, 0.4, 2.5, ink.river);
  }
  for (let a = -ends; a < ends; a += block) for (let b = -ends; b < ends; b += block) for (const [u, w] of [[0.27, 0.3], [0.72, 0.28], [0.3, 0.73], [0.7, 0.7]]) {
    const [x, z] = at(a + u * block, b + w * block);
    const [r, tall] = [4 + roll() * 2.5, 6 + roll() * 9];
    if (roll() < 0.25 || inPit(x, z, r + 3) || shore(x, z) < r + 4 || hills.some((h) => hypot(h.x - x, h.z - z) < h.r + r)) continue;
    house(d, x, z, r, tall);
  }
}
