// Before anybody frees them: whimpering in a cage, or humming in a hiding place.
import { turn } from './hum.js';

const { sin, atan2, hypot, abs, min, max, PI } = Math;
const SEEN = 7.5;
const HEAR = 16;
const FOUND = 2.3;
// What the ones without a cage are up to when nobody is looking.
const ALONE = { hider: 'count', painter: 'hum', sandwich: 'whimper', waiter: 'sad', anchor: 'strain', conductor: 'hum', dancer: 'smug', knitter: 'smug', wigstand: 'sad' };

function threatened(foes, h) {
  for (const f of foes) if (f.awake && !f.dead && !f.doomed && !f.numb && hypot(f.x - h.x, f.z - h.z) < 8) return true;
  return false;
}

// Nobody walks through a cage.
function keepOut(h, hero) {
  const room = 0.62 * (h.large ? 2.5 : 1) + 0.42;
  const flat = hypot(hero.x - h.x, hero.z - h.z);
  if (flat >= room || abs(hero.y - h.y) >= 1.4 || (hero.state !== 'ground' && hero.state !== 'air')) return;
  const k = room / (flat || 1);
  hero.x = h.x + (hero.x - h.x || 1e-3) * k;
  hero.z = h.z + (hero.z - h.z) * k;
}

function feeling(h, d, close, trouble) {
  const alone = ALONE[h.kind];
  if (h.grab < 0.35) return 'startled';
  if (alone) return close && h.kind !== 'hider' ? 'curious' : alone;
  if (trouble) return 'cower';
  if (!h.held) return close ? 'curious' : 'hum';
  if (close) return d < 4 ? 'joy' : 'curious';
  return h.secret ? 'hum' : 'whimper';
}

function call(hums, h, d) {
  // A hidden one hums. That is how he is found.
  if (h.secret || !h.held) {
    hums.say(h.kind === 'hider' ? 'humCheer' : 'hum', h, { power: max(0, 1 - d / HEAR) });
    h.wait = 2.6;
  } else if (h.mood === 'whimper') {
    hums.say('whimper', h);
    h.sob = 0;
    h.wait = 3.1 + (h.index % 3) * 0.4;
  } else h.wait = 0.8;
}

// What a hidden one does all day.
function habit(h, time, close, dt) {
  const beat = time / 1.2;
  h.p = beat % 1;
  if (h.kind === 'conductor') {
    // For an audience, one deep bow.
    if (close) h.bow ??= 0;
    if (h.bow < 1) {
      h.bow = min(1, h.bow + dt / 1.1);
      h.spin = 0.75 * sin(PI * h.bow);
      h.mood = 'hum';
    }
  } else if (h.kind === 'dancer') {
    // Everybody else is down when he is up.
    h.y += 0.3 * abs(sin(((beat + 0.5) % 1) * PI));
    h.roll = 0.16 * sin(beat * PI);
  }
}

export function wait(hums, h, dt) {
  const { stage } = hums;
  const { hero } = stage;
  const d = hypot(hero.x - h.x, hero.y - h.y, hero.z - h.z);
  const trouble = threatened(stage.foes, h);
  const close = d < SEEN && !trouble;
  const alone = ALONE[h.kind];
  if (close && !h.seen && !alone) hums.say('humCurious', h);
  h.seen = close;
  h.squash = h.sob < 1 ? 0.13 * abs(sin(h.sob * 3 * PI)) * (1 - h.sob) : 0;
  h.y = h.home.y;
  if (h.held) keepOut(h, hero);
  h.mood = feeling(h, d, close, trouble);
  // Somebody is coming, and he is not made of boxes.
  if (h.mood === 'joy') h.y += 0.16 * abs(sin(h.age * 9));
  if (close || (h.held && d < 12)) turn(h, atan2(hero.x - h.x, hero.z - h.z), 5, dt);
  else turn(h, h.home.yaw, 3, dt);
  habit(h, stage.time, close, dt);
  h.wait -= dt;
  if (h.wait <= 0 && d < HEAR + 6) call(hums, h, d);
  // A place that is on nobody's way, and somebody found it.
  if (h.secret && !h.spotted && d < 8 && abs(hero.y - h.y) < 3) {
    h.spotted = true;
    stage.emit({ type: 'secret', x: h.x, y: h.y, z: h.z });
  }
  if (!h.held && d < FOUND && !trouble && hero.hp > 0) hums.release(h);
}
