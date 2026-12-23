// Being hit, and clapping so that it does not count.
import { CLAP, PIP } from '../tuning.js';
import { dropMitts, sendHome } from './mitts.js';
import { small } from './aim.js';
import { haul, letGo } from './carry.js';
import { setState } from './body.js';

const { sin, cos, atan2, max, PI } = Math;

const SAFE = new Set(['zip', 'swing', 'fly', 'hoist', 'dead', 'win', 'rest', 'tug', 'ride', 'fall']);

export function hurt(s, from, { push = 7.5, flat = false, dmg = 1 } = {}) {
  const h = s.hero;
  if (h.inv > 0 || h.hp <= 0 || SAFE.has(h.state) || s.status !== 'live') return false;
  h.hp = max(0, h.hp - dmg);
  h.inv = PIP.mercy;
  h.charged = 0;
  // On a cable it costs a bead, never the grip. There is nothing below.
  if (h.state === 'cable' && h.hp > 0) {
    h.hits = (h.hits || 0) + 1;
    s.freeze = max(s.freeze, 0.05);
    s.emit({ type: 'hurt', x: h.x, y: h.y + 0.9, z: h.z, yaw: h.yaw, power: dmg });
    return true;
  }
  h.stretch = 0;
  if (h.carry) spill(s, h);
  const a = from ? atan2(h.x - from.x, h.z - from.z) : h.yaw + PI;
  h.vx = sin(a) * push;
  h.vz = cos(a) * push;
  h.vy = flat ? 2 : 6.4;
  h.floor = null;
  h.coyote = 0;
  h.air = 0;
  h.spent = false;
  h.cut = true;
  h.flat = flat ? 0.5 : 0;
  h.hits = (h.hits || 0) + 1;
  sendHome(s);
  s.freeze = max(s.freeze, 0.07);
  s.emit({ type: 'hurt', x: h.x, y: h.y + 0.9, z: h.z, yaw: a, power: dmg });
  if (h.hp <= 0) {
    setState(h, 'dead');
    s.emit({ type: 'dead', x: h.x, y: h.y, z: h.z });
  } else setState(h, 'hurt');
  return true;
}

// Whatever was overhead goes its own way.
export function spill(s, h) {
  if (h.carry.kind === 'bully') letGo(s);
  else s.drop(h);
}

export function clapping(h) {
  return h.clap < CLAP.window && h.caught > h.clap;
}

export function clap(s, h) {
  h.clap = 0;
  h.clapWait = CLAP.miss;
  s.buffer.clap = 0;
  if (h.state === 'air') h.vy = max(h.vy, -0.6);
  dropMitts(s, 'clap');
  s.emit({ type: 'clap', x: h.x, y: h.y + 0.95, z: h.z, yaw: h.yaw });
  s.flip();
}

// A blow landed between the palms.
// A caught blow goes into his mitts and comes back as one enormous punch. A
// caught thing is its own reward: it goes back where it came from.
export function caughtBlow(s, from, thing = false) {
  const h = s.hero;
  // Somebody small enough is not a blow. He is a thing.
  const light = !thing && !!from?.kind && small(from);
  h.caught = 0;
  h.clapWait = CLAP.hit;
  h.charged = thing || light ? 0 : CLAP.charge;
  h.catches = (h.catches || 0) + 1;
  h.inv = max(h.inv, 0.32);
  s.freeze = max(s.freeze, CLAP.stop);
  if (from) h.yaw = atan2(from.x - h.x, from.z - h.z);
  s.emit({ type: 'catch', x: h.x, y: h.y + 0.95, z: h.z, yaw: h.yaw, power: h.catches });
  if (light) haul(s, from);
  else if (!thing) s.emit({ type: 'bigmitts', x: h.x, y: h.y, z: h.z });
  s.learn('clap');
}
