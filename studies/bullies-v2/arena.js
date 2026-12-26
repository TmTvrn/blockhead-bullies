// The three of them let loose: the original game's own bully brains (game/src/game/foes), its blasts, rockets and waves, against
// the hero with the original's moves. Metres. No drawing here.
import { Bomb } from '../../game/src/game/foes/bomb.js';
import { Saw } from '../../game/src/game/foes/saw.js';
import { Walker } from '../../game/src/game/foes/walker.js';
import { isFree } from '../../game/src/game/hero/body.js';
import { caughtBlow, clapping, hurt } from '../../game/src/game/hero/blows.js';
import { boom, dropCargo, launch, tickMissiles, tickWaves } from '../../game/src/game/systems/missiles.js';
import { rect, Solid, floorAt, wallAt } from '../../game/src/game/course/solids.js';
import { fence } from '../hero-v2/place.js';
import { makeMoves } from '../hero-v2/moves.js';
const LIFT = { bomb: 1.72, rocket: 2.02 },
  FAR = 1e5;
const MADE = {
  saw: () => new Saw({ x: -6, z: -7, yaw: 0, sight: 30 }),
  bomb: () => new Bomb({ x: 0, z: -8, yaw: 0, sight: 30 }),
  walker: () => new Walker({ x: 6.5, z: -9, yaw: 0, sight: 30 }),
};
export function makeArena(calm = false) {
  const solids = [new Solid({ id: 'floor', skin: 'stone', x: 0, z: 0, top: 0, depth: 6, poly: rect(120, 120) })];
  const place = {
    rim: 17,
    start: { x: 0, y: 0, z: 2, yaw: Math.PI },
    blocks: [],
    solids,
    hits: [],
    dummies: [],
    gate: { x: FAR, y: 0, z: FAR, yaw: 0, dx: 0, dz: 1, posts: [], arc: 1, time: 1, to: { x: 0, y: 0, z: 0 } },
    hook: { x: FAR, y: 0, z: FAR, lean: { x: 0, z: 0 }, tug() {}, held: false, hold: {} },
    floorAt: (x, z, y = 50) => floorAt(solids, x, z, y, 0, 0.05, {})?.y ?? 0,
    wallAt: (x, y, z) => wallAt(solids, x, y, z),
    mark() {},
    tick() {},
    reset() {
      place.dummies.splice(0, 9, MADE.saw(), MADE.bomb(), MADE.walker());
      timers = [];
      if (moves) Object.assign(moves.stage, { shots: [], waves: [], status: 'live', freed: 0 });
    },
  };
  let timers = [],
    moves = null;
  const stage = {
    waves: [],
    freed: 0,
    crates: [],
    walls: [],
    timeouts: 0,
    later(time, run) {
      timers.push({ time, run });
    },
    mayAttack(foe) {
      return (
        stage_().status === 'live' &&
        isFree(stage_().hero) &&
        stage_().foes.filter(
          (f) => f !== foe && !f.dead && (f.phase === 'wind' || f.phase === 'strike') && stage_().near(f, 11),
        ).length < 2
      );
    },
    blow(from, o = {}) {
      const s = stage_(),
        h = s.hero;
      if (h.hp <= 0 || s.status !== 'live') return 'miss';
      if (o.clap !== false && clapping(h)) {
        caughtBlow(s, o.at || from, o.silent);
        if (!o.silent) from.stun?.(s);
        return 'caught';
      }
      return hurt(s, o.at || from, o) ? 'hurt' : 'miss';
    },
    launch(o) {
      launch(stage_(), o);
    },
    drop(h) {
      dropCargo(stage_(), h);
    },
    revive() {},
    wave(x, y, z, limit, speed, from) {
      stage_().waves.push({ x, y, z, r: 0.6, limit, speed, from });
    },
    boom(x, y, z, r, own) {
      boom(stage_(), x, y, z, r, own);
    },
  };
  const stage_ = () => moves.stage;
  moves = makeMoves(place, calm, {
    stage,
    lift: (kind) => LIFT[kind] ?? 2.14,
    gather(s) {
      for (const f of place.dummies) if (f.grab && !f.dead) s.holds.push(f.grab);
      s.targets = s.targets.filter((f) => !f.dead);
    },
    after(s, dt) {
      tickMissiles(s, dt);
      tickWaves(s, dt);
      place.dummies.forEach((f, i) => {
        if (!f.ghost) fence(f);
        if (f.dead && !f.gone) {
          f.gone = true;
          s.later(3.2, () => {
            const n = MADE[f.kind]();
            s.emit({ type: 'revive', kind: n.kind, x: n.x, y: n.y, z: n.z });
            place.dummies[i] = n;
            n.again = true;
          });
        }
      });
      const due = [];
      timers = timers.filter((t) => ((t.time -= dt) > 0 ? true : (due.push(t), false)));
      due.forEach((t) => t.run());
      s.hero.hp = 9; // an exhibition: he never goes down for good
    },
  });
  moves.reset();
  return Object.assign(moves, {
    foes: place.dummies,
    get shots() {
      return moves.stage.shots;
    },
    get waves() {
      return moves.stage.waves;
    },
  });
}
