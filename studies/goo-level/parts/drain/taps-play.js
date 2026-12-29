// Two taps over the floor of the pit, each with a hand wheel to punch. They fill whichever loose sponge lies or is held under them.
import { PIT, TAPS } from './places.js';

const { min } = Math;

// => { taps, valves: [the wheel, what a fist can hit there] }
export function pitTaps(k) {
  const valves = [];
  const taps = TAPS.map(([x, z, vx, vz], i) => {
    const under = spotUnder(k.L, x, z);
    const tap = k.tap([x, PIT.y + 4.6, z], under, { on: i === 0, rate: 0.28 });
    tap.under = under;
    const valve = handWheel(k, vx, vz, i ? -0.5 : 0.5, tap);
    valves.push([valve, valve.target]);
    k.solid('hidden', [vx, PIT.y + 1.9, vz], k.disc(0.32, 10), 1.9, { slick: true });
    return tap;
  });
  return { taps, valves };
}

// What the tap pours on. b: the sponge that is there now, solid.top: how far down the water falls.
function spotUnder(L, x, z) {
  return {
    x,
    y: PIT.y,
    z,
    solid: { top: PIT.y },
    b: null,
    soak(n) {
      const { b } = this;
      if (!b || b.w >= 1) return;
      b.w = min(1, b.w + n * 1.15);
      if (b.w >= 1) L.emit('soaked', { x: b.x, y: b.y + 1, z: b.z });
    },
  };
}

function handWheel(k, x, z, yaw, tap) {
  const valve = k.thing({
    view: 'pitvalve',
    at: { x, y: PIT.y + 1.3, z },
    yaw,
    target: k.target({
      x,
      y: PIT.y + 0.5,
      z,
      r: 0.55,
      h: 1.6,
      kind: 'valve',
      hit() {
        tap.open(12);
        valve.spun = 0;
      },
    }),
  });
  return valve;
}
