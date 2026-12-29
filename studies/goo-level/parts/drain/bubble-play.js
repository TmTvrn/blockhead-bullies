// The bubble he rides out of the pit. It waits until he stands still on it, bursts when he leaves it on the way, and grows anew.
import { BUBBLE } from './places.js';

const { hypot, min } = Math;
const [HX, HY, HZ] = BUBBLE[0];
const UNDER = 36; // from here on up the way out must be free
// Metres from the start to each point of the way.
const FAR = [0];
for (let i = 1; i < BUBBLE.length; i++) FAR.push(FAR[i - 1] + hypot(...BUBBLE[i].map((v, a) => v - BUBBLE[i - 1][a])));
const ALL = FAR.at(-1);

function placeAt(s) {
  let i = 0;
  while (i < FAR.length - 2 && s > FAR[i + 1]) i++;
  const u = (s - FAR[i]) / (FAR[i + 1] - FAR[i]);
  return BUBBLE[i].map((v, a) => v + (BUBBLE[i + 1][a] - v) * u);
}

// openGrate(): who fell in past the hole, over the edge of the main way, still comes out through it.
export function risingBubble(k, openGrate) {
  const { L } = k;
  const ride = k.solid('hidden', BUBBLE[0], k.disc(1.35, 20), 0.35, { move: true });
  // Has he only hopped, straight over it? Then it waits.
  const isAbove = (h) =>
    h.state === 'air' && hypot(h.x - ride.x, h.z - ride.z) < 1.2 && h.y > ride.top && h.y < ride.top + 2.4;
  k.thing({
    view: 'bubble',
    at: { x: HX, y: HY, z: HZ },
    always: true,
    solid: ride,
    s: 0,
    v: 0,
    gone: 0,
    size: 1,
    wob: 0,
    wait: 0,
    before(_, dt) {
      const h = L.s.hero;
      const on = h.floor === ride && h.state === 'ground';
      const px = ride.x;
      const py = ride.top;
      const pz = ride.z;
      this.grow(dt);
      this.wait = on ? this.wait + dt : 0;
      if (on && this.wait > 0.35) {
        this.v = min(6.2, this.v + dt * 5);
        this.s = min(ALL, this.s + min(this.v, 1.2 + (ALL - this.s) * 2.6) * dt);
      } else if (!on && this.s > 0.3 && ride.on && !isAbove(h)) {
        ride.on = false;
        this.gone = 1.1;
        L.emit('pop', { x: ride.x, y: ride.top + 0.8, z: ride.z });
      }
      [ride.x, ride.top, ride.z] = placeAt(this.s);
      if (on && ride.top > UNDER) openGrate();
      if (this.gone > 0 || this.s === 0) ride.vx = ride.vy = ride.vz = 0;
      else k.moved(ride, px, py, pz, dt);
    },
    grow(dt) {
      if (this.gone <= 0) {
        this.size += (1 - this.size) * min(1, dt * 5);
        return;
      }
      this.size = 0;
      this.gone -= dt;
      if (this.gone > 0) return;
      ride.on = true;
      this.s = this.v = 0;
      L.emit('blub', { x: HX, y: HY, z: HZ });
    },
  });
}
