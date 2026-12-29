// The words the level is written in. A part file is `export default (k) => { ... }` and calls these. Every word returns the live object.
// Places are [x, y, z] with y = the height one stands on. Angles: 0 looks to +z, PI/2 to +x, PI to -z.
import { ease } from '../../../game/src/core/math.js';
import { disc, rect, turned } from '../../../game/src/game/course/solids.js';
import { groundWords } from './ground.js';
import { ropeWords, thingWords } from './machines.js';

const { sin, cos, PI } = Math;
const N = PI;
const S = 0;
const E = PI / 2;
const W = -PI / 2;

export function makeKit(L) {
  const k = { L, on: (name, fn) => L.offs.push(L.on(name, fn)), N, S, E, W, disc, rect, turned, ease };
  const now = { part: { id: 'start' }, ids: 0 };
  // Every word after this belongs to that part (view/ shows and hides by part).
  k.part = (id, title) => {
    now.part = { id, title };
    L.parts.push(now.part);
    return now.part;
  };
  groundWords(k, now);
  thingWords(k, now);
  ropeWords(k);
  findWords(k, now);
  wayWords(k, now);
  return k;
}

function findWords(k, now) {
  const { L } = k;
  k.gem = (x, y, z) => {
    const g = { x, y: y + 0.72, z, taken: false, partId: now.part.id };
    L.gems.push(g);
    return g;
  };
  k.trail = (a, b, n, arc = 0) => {
    for (let i = 0; i < n; i++) {
      const u = n > 1 ? i / (n - 1) : 0;
      k.gem(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + 4 * arc * u * (1 - u), a[2] + (b[2] - a[2]) * u);
    }
  };
  k.ring = ([x, y, z], r, n) => {
    for (let i = 0; i < n; i++) k.gem(x + r * sin((i * 2 * PI) / n), y, z + r * cos((i * 2 * PI) / n));
  };
  // A little sponge fellow. With `jar` he has to be punched out of a glass first.
  k.friend = (id, [x, y, z], o = {}) => {
    const f = { id, x, y, z, yaw: 0, free: false, jar: false, partId: now.part.id, ...o };
    L.friends.push(f);
    if (f.jar)
      k.thing({
        view: 'jar',
        friend: f,
        at: { x, y, z },
        target: k.target({
          x,
          y,
          z,
          r: 0.75,
          h: 1.6,
          kind: 'jar',
          hit() {
            this.dead = true;
            f.jar = false;
            L.emit('jar', { x, y: y + 0.8, z });
            L.free(f);
          },
        }),
      });
    return f;
  };
}

function wayWords(k, now) {
  const { L } = k;
  k.add = (foe) => {
    foe.partId = now.part.id;
    L.foes.push(foe);
    return foe;
  };
  k.check = (name, [x, y, z], yaw, r = 3) => {
    const c = { name, x, y, z, yaw, r, rung: false, part: now.part.id };
    L.checks.push(c);
    return c;
  };
  // Where the camera looks from while he is nearest to this: yaw is the way it LOOKS, so N = away to -z.
  k.zone = ([x, y, z], r, o = {}) => {
    const v = { x, y, z, r, pitch: 0.42, dist: 13, ...o };
    v.yaw = (o.look ?? N) + PI;
    v.home = v.yaw;
    L.zones.push(v);
    return v;
  };
  // Set dressing without any say in the game: view/ makes it. { name, at, yaw, size, ...}
  k.decor = (name, [x, y, z], o = {}) => {
    const d = { name, x, y, z, yaw: 0, size: 1, partId: now.part.id, ...o };
    L.decor.push(d);
    return d;
  };
  // What the automatic player does here, in order: see test/bot.js.
  k.route = (...steps) => L.routes.push({ part: now.part.id, steps: steps.flat() });
  // A moment to look at something, see L.film in film.js.
  k.film = (...shots) => L.film(shots.flat());
  k.hurt = (from, o) => L.s.blow(from, { clap: false, ...o });
}
