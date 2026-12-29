// The one door through which bullies come into a level, and go. Meant for the goo level, the arena and the game; so far only its bench and its test use it.
//   const cast = makeStage(renderer, scene, { crew: { cobra: module, ... }, lists: { cobra: lists }, camera, fx, floor, land, size: 1024, budget: 160 });
//     module = his { makeModel, makeActing, CARD }       lists = far/lists/<name>.js (or a function that loads it). Without one he has no far version: working it out in the middle of a level would stop the picture
//     floor, land, gravity ... go to burst.js       budget: MB of paint on the graphics card       slice: ms of work per picture (4)       fine: 0..2, how much live grain
//   await cast.ready                       all programs are built. Do it behind the loading picture; without it the first one of all makes the page wait
//   await cast.expect('cobra', { n: 2, paint: true })      they stand ready in the wings with sheet, far version and falls, calling them costs nothing then; with `paint` painted too (unless the budget is full of bullies in sight: after 5 s it stops waiting). Behind the loading picture, or a room ahead (tick() has to go on)
//   const b = cast.call('cobra', { at: [x, y, z], yaw, near, boss })      there he is, in plain paint, and he can act
//     near: he is painted before all others (you are about to meet him)       boss: his blows are drawn finer
//     b.me  b.act  b.state  b.burst  b.fx     as from makeModel + dress, makeActing, makeBurst. They are the SAME objects as long as he lives: his paint changes, he does not. So nothing jumps, and nobody has to be told.
//     b.me.root is his place: move and turn that       b.me.damage.hit(), fight.js, open.js, touch.js work from the first moment on; what hits him before he is painted is on him afterwards
//     b.d (metres to the camera)  b.seen  b.asleep  b.look: 'plain' -> 'cut' (sheet laid out) -> 'painted'       b.far (or null)  b.far.on       b.awake = true: never let him sleep       b.hidden = true: not on stage just now
//     b.leave()        off the stage. His body waits in the wings for the next one of his kind
//   cast.tick(dt)      each picture, after you have set root and state (or `b.play` = (b, dt) => ...; it is called for you): poses, falls, far or near, sleep, and a little painting. Do not call b.act yourself
//   cast.report()      { bodies, awake, painted, megabytes, waiting, dropped, broken }       cast.dispose()
// Order of work: the nearest first. Plain paint at once; then his parts are laid out on a sheet; then, if he is far away, the far version, else his paint. Who is far away gets no paint at all before somebody comes within COME metres.
// Two of a kind share geometry, sheet and paint. Out of sight and more than CLOSE metres off he sleeps: not posed, not drawn. Is the budget used up, the paint of a kind goes that has not been looked at for the longest time.
// The files: stage/order.js who is next, stage/work.js the work in bits, stage/body.js one body, stage/clothes.js his paints, stage/programs.js the shaders.
import * as T from 'three';
import { baking, freeBake } from '../../bullies-v2/skin/bake.js';
import { SCALE, coat, tailoring } from '../../bullies-v2/rig.js';
import { hush } from '../../bullies-v2/fx/fx.js';
import { makeBurst } from './burst.js';
import { TEARS } from './tears.js';
import { far as farOf } from '../far/far.js';
import { COME, MB, nextStep } from './stage/order.js';
import { buildBody, dropBody } from './stage/body.js';
import { blowsOf } from './stage/clothes.js';
import { buildPrograms } from './stage/programs.js';
import { makeWork } from './stage/work.js';
export { nextStep, weigh, whoGoes } from './stage/order.js';
const CLOSE = 9,
  NAP = 0.5, // seconds out of sight before he sleeps
  SPARE = 3; // so many of a kind wait in the wings
const real = { layOut: tailoring, paint: baking, coat, far: farOf, burst: makeBurst };

export function makeStage(
  renderer,
  scene,
  {
    crew,
    lists = {},
    camera,
    fx = null,
    into = scene,
    floor = 0,
    land,
    size = 1024,
    budget = 160,
    slice = 4,
    rays = 48,
    anisotropy = 4,
    fine = 2,
    tears = TEARS,
    come = COME,
    tools = {},
    ...fall
  } = {},
) {
  const work = { ...real, ...tools },
    kinds = new Map(),
    bodies = [], // on the stage
    wings = new Map(), // name -> those who wait
    asked = [], // expected, not built yet
    pending = [], // promises of expect()
    broken = [],
    stale = new Set(); // whose far lists are out of date
  const everybody = () => [...bodies, ...[...wings.values()].flat()],
    wingsOf = (name) => {
      if (!wings.has(name)) wings.set(name, []);
      return wings.get(name);
    };
  // What the workers of stage/work.js read and write as well.
  const house = {
    ...{ renderer, size, budget, slice, rays, anisotropy, tears, come, work },
    ...{ kinds, bodies, wings, asked, broken, stale, wingsOf },
    clock: 0,
    dropped: 0,
    wearers: (k) => everybody().filter((b) => b.kind === k),
  };
  let gone = false;

  const kindOf = (name) => {
    if (!crew[name]) throw new Error(`nobody called ${name} is in this crew`);
    if (!kinds.has(name))
      kinds.set(name, { name, cut: null, maps: null, sky: null, plain: null, bytes: 0, last: 0, seen: false, wait: 0 });
    return kinds.get(name);
  };
  function build(name) {
    const kind = kindOf(name),
      how = { size, tears, fine, fx, lists: lists[name], makeBurst: work.burst, fall: { into, floor, land, ...fall } },
      b = buildBody(name, crew[name], kind, how);
    b.leave = () => leave(b);
    return b;
  }

  const spot = new T.Vector3();
  function enter(b, { at = [0, 0, 0], yaw = 0, near = false, boss = false } = {}) {
    const d = camera ? camera.position.distanceTo(spot.set(...at)) : 0;
    Object.assign(b, { near, boss, d, ahead: false, hidden: false, awake: false, seen: true, asleep: false });
    Object.assign(b, { idle: 0, age: 0, play: null });
    const r = b.me.root;
    r.position.set(...at);
    r.rotation.set(0, yaw, 0);
    r.visible = true;
    into.add(r);
    if (fx) b.wires = fx.wire(b.me);
    b.act.pose(b.state);
    b.act.tick?.(1 / 60, camera ?? null);
    r.updateMatrixWorld(true);
    bodies.push(b);
    return b;
  }
  function leave(b) {
    const i = bodies.indexOf(b);
    if (i < 0) return;
    bodies.splice(i, 1);
    b.fallen()?.reset();
    b.me.damage.clear();
    b.far?.set(false);
    b.wires?.free();
    b.wires = null;
    hush(b.me);
    b.me.root.removeFromParent();
    b.near = b.seen = false;
    b.d = 99;
    Object.assign(b.state, { time: 0, phase: 'idle', p: 0, move: 0, flash: 0, mode: '', extra: { calm: true } });
    b.plain.shared.uFlash.value = 0;
    b.plain.shared.uGleam.value[0].w = 0;
    const l = wingsOf(b.name);
    if (l.length < SPARE) l.push(b);
    else dropBody(b);
  }

  const settle = async (o) => {
    if (renderer?.compileAsync) await renderer.compileAsync(o, camera ?? new T.PerspectiveCamera(), scene);
  };
  const ready = buildPrograms(renderer, { paint: work.paint, settle, size, tears, anisotropy }),
    workers = makeWork(house, { programs: ready, settle, build });

  const view = new T.Matrix4(),
    eye = new T.Frustum(),
    ball = new T.Sphere();
  /** Is he in sight, how far off, does he sleep? */
  function lookAt(b, dt) {
    const r = b.me.root,
      { x, y, z } = r.position;
    b.age += dt;
    ball.center.set(x, y + b.half, z);
    ball.radius = b.reach * (r.scale.x / SCALE);
    b.d = camera ? camera.position.distanceTo(ball.center) : 0;
    b.seen = !b.hidden && (!camera || eye.intersectsSphere(ball));
    b.idle = b.seen ? 0 : b.idle + dt;
    const sleeps = b.hidden || (!b.awake && !b.seen && b.idle > NAP && b.d > CLOSE && !b.falling);
    if (sleeps !== b.asleep) {
      b.asleep = sleeps;
      r.visible = !sleeps;
      if (sleeps) hush(b.me);
    }
    if (b.seen && !b.far?.on) b.kind.last = house.clock;
  }
  function move(b, dt) {
    b.play?.(b, dt);
    lookAt(b, dt);
    if (!b.asleep && !b.down) {
      b.act.pose(b.state);
      b.act.tick?.(dt, camera ?? null);
    }
    b.falling = b.fallen()?.tick(dt) ?? false;
    if (b.far && !(b.far.on && b.look !== 'painted')) b.far.at(b.d); // without paint the far one is the better sight: he stays till it is there
  }

  /** Who is expected is there, and nothing is left to do for him. */
  function isDone({ n, bodies: they, go }) {
    const stands = (b) => b.broken || bodies.includes(b) || !nextStep(b, { come }) || b.kind.refused >= 5;
    if (n || !they.every(stands)) return false;
    for (const b of they) if (!bodies.includes(b)) b.near = false;
    go(they);
    return true;
  }

  /** Bytes on the graphics card: sheets and skies of the kinds, and one sheet of blows for everybody who has been hit. */
  function bytes() {
    let sum = 0;
    for (const { maps, sky } of kinds.values()) sum += (maps?.bytes ?? 0) + (sky ? sky.width ** 2 * 4 * (4 / 3) : 0);
    for (const b of everybody()) if (b.blows && b.me.damage.blows.length) sum += blowsOf(b) ** 2 * 8 * (4 / 3);
    return sum;
  }

  return {
    ready,
    bodies,
    get kinds() {
      return kinds;
    },
    times: workers.times, // the longest bit of each kind of work, ms
    set camera(c) {
      camera = c;
    },
    set fine(n) {
      fine = n;
      for (const b of everybody()) b.plain.shared.uFine.value = n;
    },
    call(name, o) {
      const l = wings.get(name),
        b = l?.find((x) => x.look === 'painted') ?? l?.[0];
      if (b) l.splice(l.indexOf(b), 1);
      return enter(b ?? build(name), o);
    },
    // Resolves when they are there and, with `paint`, painted. tick() has to go on meanwhile.
    expect(name, { n = 1, paint = false } = {}) {
      kindOf(name);
      return new Promise((go) => {
        const wish = { name, n, paint, bodies: [], go };
        asked.push(wish);
        pending.push(wish);
      });
    },
    tick(dt) {
      if (gone) return;
      house.clock += dt;
      if (camera) {
        camera.updateMatrixWorld();
        eye.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      }
      for (const b of [...bodies]) move(b, dt); // a copy: his `play` may send him off
      workers.labour();
      for (let i = pending.length; i--;) if (isDone(pending[i])) pending.splice(i, 1);
    },
    report: () => ({
      bodies: bodies.length,
      waiting: everybody().length - bodies.length,
      awake: bodies.filter((b) => !b.asleep).length,
      painted: bodies.filter((b) => b.look === 'painted').length,
      far: bodies.filter((b) => b.far?.on).length,
      megabytes: bytes() / MB,
      dropped: house.dropped,
      broken,
      stale: [...stale],
    }),
    dispose() {
      gone = true;
      for (const b of [...bodies]) leave(b);
      for (const l of wings.values()) l.forEach(dropBody);
      wings.clear();
      for (const k of kinds.values()) {
        k.maps?.dispose();
        k.sky?.dispose();
        for (const t of [...(k.plain ?? []), ...(k.cut?.toys ?? [])]) t.geometry.dispose();
      }
      kinds.clear();
      workers.stop();
      if (renderer) freeBake(renderer);
    },
  };
}
