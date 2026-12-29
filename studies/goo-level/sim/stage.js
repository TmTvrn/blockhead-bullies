// What the original game asks of the place its hero stands in, answered by a level full of sponge and slime. Handed to makeMoves.
import { floorAt, wallAt } from '../../../game/src/game/course/solids.js';
import { isFree } from '../../../game/src/game/hero/body.js';
import { caughtBlow, clapping, hurt } from '../../../game/src/game/hero/blows.js';
import { overhead as bodies } from '../../../game/src/game/systems/bodies.js';
import { boom, dropCargo, launch } from '../../../game/src/game/systems/missiles.js';

const { max, PI } = Math;
const FAR = 1e6;

// near: the bullies close enough to be awake.
export function placeOf(L, near) {
  return {
    rim: FAR,
    start: { x: 0, y: 30, z: 0, yaw: PI },
    blocks: [],
    solids: L.solids,
    hits: [],
    dummies: near,
    gate: { x: FAR, y: 0, z: FAR, yaw: 0, dx: 0, dz: 1, posts: [], off: true },
    hook: {
      tug(x, z) {
        L.s?.hero.swing?.hook?.tug?.(x, z);
      },
    },
    floorAt: (x, z, y = 200) => floorAt(L.solids, x, z, y, 0, 0.05, {})?.y ?? 0,
    wallAt: (x, y, z) => wallAt(L.solids, x, y, z),
    mark() {},
    tick() {},
    reset() {},
  };
}

export function stageOf(L) {
  // His last footing.
  let footing = 0;
  return {
    springs: [],
    grips: [],
    gates: [],
    cables: [],
    waves: [],
    walls: [],
    crates: [],
    later: L.later,
    // In slime he goes under. Where slime or floor is far, he falls 12 m below his last footing and no further, unless there is ground to land on.
    killY() {
      const h = L.s.hero;
      const p = L.poolAt(h.x, h.y, h.z);
      const low = p ? p.y - 0.22 : 3;
      if (h.state !== 'air') {
        footing = h.y;
        return low;
      }
      return h.below && h.groundY > low ? low : max(low, footing - 12);
    },
    danger(h) {
      return (
        L.work.danger.some((t) => t.danger?.(h)) ||
        L.pools.some((p) => p.high !== undefined && p.inside(h.x, h.z) && h.y < p.high + 0.1 && h.y > p.y - p.deep)
      );
    },
    overhead(h, before) {
      for (const s of L.sponges) if (s.catch?.(L.s, h, before)) return true;
      return bodies(L.s, h, before);
    },
    mayAttack(foe) {
      const { s } = L;
      return (
        s.status === 'live' &&
        isFree(s.hero) &&
        s.foes.filter(
          (f) => f !== foe && !f.dead && !f.fixed && (f.phase === 'wind' || f.phase === 'strike') && s.near(f, 11),
        ).length < 2
      );
    },
    blow(from, o = {}) {
      const { s } = L;
      const h = s.hero;
      if (h.hp <= 0 || s.status !== 'live') return 'miss';
      if (o.clap !== false && clapping(h)) {
        caughtBlow(s, o.at || from, o.silent);
        if (!o.silent) from.stun?.(s);
        return 'caught';
      }
      return hurt(s, o.at || from, o) ? 'hurt' : 'miss';
    },
    launch(o) {
      launch(L.s, o);
    },
    drop(h) {
      dropCargo(L.s, h);
    },
    wave(x, y, z, limit, speed, from) {
      L.s.waves.push({ x, y, z, r: 0.6, limit, speed, from });
    },
    boom(x, y, z, r, from) {
      boom(L.s, x, y, z, r, from);
    },
    revive() {},
    snapCamera() {
      L.s.camera.find(L.s.hero);
    },
  };
}
