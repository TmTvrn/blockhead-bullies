// The survivor at work: a bully the player let live turns up later and does something kind.
//
// k.add(helper(k, 'punchy3', [12, 55, -90], { yaw: 0, job: 'crank', body: 'punchy' }))
// the same fellow later, with his dents, doing something kind there. Only if the player let him live. He is never seen
// arriving. h.here says whether he is there. ALWAYS leave another way if he is not: he may only make it easier or funnier.
// He works (the body plays 'helps') and, when he sees his old friend, he greets him (4 s, 'waves'; the saw has only his wheels). Who comes
// close for the first time gets a heart and three beads from him. Options: size, yaw, greet: how far he sees (30), look: false (never turns),
// unseenFrom: he turns up only while the hero is further away than this (16), work(L, f, dt): something of your own every step,
// arrive(L, f). f.greeting is true while he waves, f.p runs from 0 to 1 over the 4 s of either act. Events: helper { foe }, gift { foe }.
// Bodies: saw (two Ferris wheels), cobra (lies down as a stair and a slide), slinger (lobs parcels), squeezer (presses berries), guzzler, punchy.
import { wrapAngle } from '../../../game/src/core/math.js';
import { pay } from './kit.js';

const { atan2, hypot, abs, min } = Math;
const WAVES = new Set(['cobra', 'slinger', 'squeezer', 'guzzler', 'punchy']);
const SIZES = { saw: 0.9, punchy: 1.2, cobra: 1.2, slinger: 1, squeezer: 1.3, guzzler: 1.7 };
// One act takes so long.
const LOOP = 4;

export function helper(k, id, at, o = {}) {
  const { L } = k;
  const f = bodyOf(id, at, o);
  k.thing({
    at: f,
    always: true,
    tick(_, dt) {
      const h = L.s.hero;
      const d = hypot(h.x - f.x, h.z - f.z);
      if (!f.here) {
        if (d > (o.unseenFrom ?? 16)) turnUp(L, f, id, o);
        return;
      }
      greet(L, f, o, d, dt);
      if (!f.gave && d < 4.2 && abs(h.y - f.y) < 2.5 && h.state === 'ground') giveBeads(L, f);
      o.work?.(L, f, dt);
    },
  });
  return f;
}

function bodyOf(id, [x, y, z], o) {
  const body = o.body ?? 'punchy';
  return {
    id: `helper-${id}`,
    kind: body,
    body,
    stand: o.stand ?? 'saw',
    size: o.size ?? SIZES[body],
    x,
    y,
    z,
    vx: 0,
    vz: 0,
    yaw: o.yaw ?? 0,
    r: 0.8,
    h: 2,
    hp: 1,
    phase: 'act',
    p: 0,
    move: 0,
    flash: 0,
    mode: '',
    extra: { act: 'helps', job: o.job ?? 'wave', off: {}, peek: 1, dents: 0.5, calm: true },
    dead: false,
    ghost: true,
    doomed: true,
    beaten: true,
    helps: true,
    here: false,
    unseen: true,
    job: o.job ?? 'wave',
    greeting: false,
    cheer: 0,
    mourn() {},
    top: () => y + 2,
    tick() {},
  };
}

// He is here once his old self is gone and out of sight.
function turnUp(L, f, id, o) {
  const who = L.flags.survivors?.[id];
  if (!who) return;
  const h = L.s.hero;
  const old = L.foes.find((b) => b.id === id);
  if (old && !old.dead && !(old.over && hypot(h.x - old.x, h.z - old.z) > 24)) return;
  if (old) old.dead = old.away = true;
  f.here = true;
  f.unseen = false;
  f.extra.dents = who.dents;
  L.flags.helpers = (L.flags.helpers ?? 0) + 1;
  o.arrive?.(L, f);
}

// He greets when he sees him, once in a while, and goes on working. One act always ends before the next begins.
function greet(L, f, o, d, dt) {
  const h = L.s.hero;
  f.cheer -= dt;
  f.p += dt / LOOP;
  if (f.p >= 1) {
    f.p -= 1;
    const near = d < (o.greet ?? 30) && abs(h.y - f.y) < 14;
    const wave = near && f.cheer <= 0 && WAVES.has(f.body);
    f.greeting = wave;
    f.extra.act = wave ? 'waves' : 'helps';
    if (wave || (near && f.cheer <= 0)) {
      f.cheer = 13;
      L.emit('helper', { foe: f, x: f.x, y: f.y + 1.6, z: f.z });
    }
  }
  f.extra.job = f.greeting ? 'wave' : f.job;
  const a = o.look !== false && f.greeting ? atan2(h.x - f.x, h.z - f.z) : (o.yaw ?? 0);
  f.yaw += wrapAngle(a - f.yaw) * min(1, dt * (f.greeting ? 4 : 2.5));
}

function giveBeads(L, f) {
  const h = L.s.hero;
  f.gave = true;
  if (h.hp < h.max) {
    h.hp++;
    L.emit('heal', {});
  }
  pay(L, f, 3);
  L.emit('gift', { foe: f, x: f.x, y: f.y + 1.4, z: f.z });
}
