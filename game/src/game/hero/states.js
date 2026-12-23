// What Pip does while his feet are not his own. One function per state, called
// once a tick: (stage, pip, dt). Running and jumping are in run.js.
import { ease, mix } from '../../core/math.js';
import { bounce, setState } from './body.js';
import { cable } from './holds/cable.js';
import { hang, hoist } from './holds/ledge.js';
import { ride } from './holds/ride.js';
import { fly, sling } from './holds/sling.js';
import { swing } from './holds/swing.js';
import { dead, fall, hurt } from './holds/trouble.js';
import { tug } from './holds/tug.js';
import { zip } from './holds/zip.js';

// Down into something springy, and out of it again.
function press(s, h, dt) {
  const p = h.pad;
  const u = Math.min(1, h.age / p.time);
  h.x += h.vx * dt + (p.at.x - h.x) * Math.min(1, dt * 7);
  h.z += h.vz * dt + (p.at.z - h.z) * Math.min(1, dt * 7);
  h.y = mix(p.high, p.low, ease(u));
  if (u >= 1) bounce(s, h, p.height, p.power, p.at);
}

// A seat with a view. Any button gets him up.
function rest(s, h) {
  if (s.stick.m > 0.2 || s.buffer.jump > 0 || s.buffer.hand > 0) setState(h, 'ground');
}

export const states = { press, hang, hoist, zip, swing, cable, sling, fly, ride, tug, hurt, dead, fall, rest, win() {} };
