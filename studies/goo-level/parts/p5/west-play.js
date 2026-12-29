// The west lung: the stirrer, Cobra's valve that fills it half way, and the way out.

import { mouth, throat } from './lungs-play.js';
import { MIDDLE, TOP, loc, onWall, rad } from './places.js';

const { sin, cos, PI, min, max } = Math;

export const MID = 57.4; // the west lung stays up longer than a pad needs to go round then (8 s): wherever he stood, he comes past the way out once
const LONG = 4.6;
const NAVE = 1.2;

// His valve. t: seconds since he was beaten. The wheel jumps onto the spindle (0.7 s), the pipe swings round (to 1.7 s), then it pours.
const SPIN = loc(-6.1, TOP, 4);

// The way out is too far from the dam and from Cobra's ground: only the full lung lifts him near enough.
export function wayOut(k, west) {
  const { L } = k;
  const out = k.deck([31.2, 62, -140.7], 4.2, 6, { depth: 3, slick: true });
  let stood = false;
  k.thing({
    at: { x: 31.2, y: 62, z: -140.7 },
    range: 40,
    before() {
      stood ||= L.s.hero.floor === out;
      out.slick = !stood && west.y < 60;
    },
  });
}

// Three pads on arms, slowly round, up and down with the slime, and a sponge on the hub.
export function stirrer(k, west) {
  const pads = Array.from({ length: 3 }, () =>
    k.round([MIDDLE[0], 55, MIDDLE[2]], 1.75, { skin: 'pad', move: true, depth: 0.5 }),
  );
  const B2 = k.sponge([MIDDLE[0], west.y + NAVE, MIDDLE[2]], [0.85], {
    kind: 'post',
    dry: 0.8,
    full: 2,
    spring: 2.4,
    aim: mouth(k, throat(k, ...onWall(296, 20.6, 62.2), west, rad(116))),
  });
  k.thing({
    view: 'stirrer',
    at: { x: MIDDLE[0], y: 58, z: MIDDLE[2] },
    a: 0.6,
    v: 0.38,
    pads,
    long: LONG,
    pool: west,
    before(_, dt) {
      const up = west.phase === 'rise' || west.phase === 'high';
      this.v += ((up && west.y > MID + 0.3 ? 0.78 : 0.38) - this.v) * min(1, dt * 1.4);
      this.a += dt * this.v;
      pads.forEach((s, i) => {
        const u = this.a + (i * 2 * PI) / 3;
        const px = s.x;
        const py = s.top;
        const pz = s.z;
        s.x = MIDDLE[0] + LONG * sin(u);
        s.z = MIDDLE[2] + LONG * cos(u);
        s.top = west.y + 0.6;
        k.moved(s, px, py, pz, dt);
      });
      B2.y = west.y + NAVE;
    },
  });
  return { B2, pads };
}

// t: seconds since he was beaten. The wheel jumps onto the spindle (0.7 s), the pipe swings round (to 1.7 s), then it pours.
export function cobrasValve(k, cob, B2, west) {
  const { L } = k;
  const home = cob.home ?? { x: cob.x, y: TOP, z: cob.z };
  k.thing({
    view: 'cobravalve',
    at: { x: SPIN[0], y: TOP, z: SPIN[2] },
    from: { x: home.x, z: home.z },
    hub: { x: MIDDLE[0], z: MIDDLE[2] },
    sponge: B2,
    t: -1,
    turn: 0,
    on: false,
    range: 50,
    tick(_, dt) {
      if (this.t < 0) {
        if (cob.beaten || cob.dead) this.t = 0;
        return;
      }
      const was = this.t;
      const past = (s) => was < s && this.t >= s;
      this.t += dt;
      if (past(0.7)) {
        L.emit('lock', { x: SPIN[0], y: TOP + 1, z: SPIN[2] });
        L.emit('valve', { x: SPIN[0], y: TOP + 1, z: SPIN[2], n: 1 });
        west.settle(MID);
      }
      if (past(1.7)) {
        L.emit('tap', { x: MIDDLE[0], y: 64, z: MIDDLE[2] });
        this.on = true;
        B2.leak = -0.32;
      }
      this.turn = k.ease(max(0, min(1, (this.t - 0.7) / 1)));
      if (L.flags.drained) {
        this.on = false;
        B2.leak = 0.2;
      }
    },
  });
}
