// Nut and Bolt in whatever they have built this time. Every machine seats the
// two of them side by side, Bolt lower and larger, and tells them what to do.
import { joint } from '../kit/builder.js';
import { sides } from '../kit/curves.js';
import { buildBolt } from '../royals/bolt.js';
import { buildNut } from '../royals/nut.js';

// `apart` is how far out they sit, `at` how high, `size` how big, Nut first.
export function seatDrivers(part, face, cab, { apart, at, size, z = 0 }) {
  const crew = [buildNut, buildBolt].map((build, i) => {
    const seat = joint(cab, sides[i] * apart, at[i], z);
    seat.scale.setScalar(size[i]);
    return { seat, play: build(part, seat, face) };
  });
  return {
    seats: crew.map((one) => one.seat),
    // A moment apart, or they look like one toy.
    play(t, nut, bolt, p, c) {
      crew[0].play(t, nut, p, 0, 0, c);
      crew[1].play(t + 0.4, bolt, p, 0, 0, c);
    },
  };
}
