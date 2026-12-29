// The bullies' effects. Names and fields: README.md. One draw call per kind; nothing is drawn while a kind is at rest.
import * as T from 'three';
import { max, min } from './pool.js';
import { makeStrokes } from './strokes.js';
import { Dash, Swish, makeGhosts } from './swish.js';
import { makeSparks } from './sparks.js';
import { makeSprites } from './sprites.js';
import { makePuffs } from './puffs.js';
import { Stars, makeSolids } from './solids.js';
import { makeFloor } from './floor.js';
import { Beam, Lamp, makeBeams, makeBulbs } from './lamps.js';
import { Rocket, makeFlames, makeRockets } from './rocket.js';
import { makeFlares } from './flares.js';
import { makeOnce } from './once.js';
import { Fuse, Grind, Steam } from './held.js';
const none = {},
  V0 = new T.Vector3(),
  V1 = new T.Vector3();
// Name of a held effect: which number says how strong it is, and what draws it
const LIVE = {
  swish: ['spin', Swish],
  dash: ['power', Dash],
  grind: ['power', Grind],
  fuse: ['burn', Fuse],
  lamp: ['power', Lamp],
  beam: ['power', Beam],
  steam: ['power', Steam],
  stars: ['power', Stars],
  rocket: ['power', Rocket],
};
// Swishes, stars and jets that he keeps going in me.live stop: he is gone, or nobody poses him any more.
export function hush({ live }) {
  for (const k in live) {
    if (typeof live[k] === 'number') live[k] = 0;
    else live[k]?.fill?.(0);
  }
}

export function makeFx(scene, { floor: ground = 0, reduce = false } = {}) {
  const root = new T.Group(),
    live = [],
    wires = [];
  root.name = 'fx';
  const fx = {
    root,
    reduce,
    time: 0,
    eye: new T.Vector3(0, 1.5, 7),
    ground: typeof ground === 'function' ? ground : () => ground,
    light: null,
  };
  fx.strokes = makeStrokes();
  fx.ghosts = makeGhosts();
  fx.sparks = makeSparks(fx);
  fx.sprites = makeSprites(120);
  fx.puffs = makePuffs(fx);
  fx.solids = makeSolids(fx);
  fx.floor = makeFloor(fx);
  fx.bulbs = makeBulbs();
  fx.beams = makeBeams();
  fx.rockets = makeRockets();
  fx.flames = makeFlames();
  const pools = [
    fx.floor.pool,
    fx.bulbs,
    fx.ghosts,
    fx.beams,
    fx.puffs.pool,
    fx.flames,
    fx.strokes.pool,
    fx.sparks.pool,
    fx.sprites.pool,
  ];
  for (const p of pools) root.add(p.mesh);
  root.add(fx.solids.root, fx.rockets);
  scene.add(root);
  // The brightest shadow-casting light of the scene shades the smoke.
  function shine() {
    let sun = fx.light;
    if (!sun)
      for (let i = 0; i < scene.children.length; i++) {
        const c = scene.children[i];
        if (c.isDirectionalLight && c.castShadow) {
          sun = c;
          break;
        }
      }
    if (sun) {
      V0.setFromMatrixPosition(sun.matrixWorld).sub(V1.setFromMatrixPosition(sun.target.matrixWorld)).normalize();
      const u = fx.puffs.uniforms,
        k = min(1.25, 0.62 + 0.2 * sun.intensity),
        c = scene.background;
      u.uLight.value.copy(V0);
      u.uKey.value.copy(sun.color).multiplyScalar(k);
      if (c?.isColor) u.uSky.value.setRGB(0.22 + c.r * 0.9, 0.22 + c.g * 0.9, 0.24 + c.b * 0.9);
      fx.floor.uniforms.uLight.value.copy(V0);
      fx.floor.uniforms.uKey.value.copy(u.uKey.value);
    }
  }
  const flares = makeFlares(fx),
    once = makeOnce(fx, flares);
  Object.assign(fx, {
    emit(name, o = none) {
      if (!once.DO[name]) return console.warn('fx: no effect', name);
      once.DO[name](o);
    },
    attach(name, object, o = none) {
      const k = LIVE[name];
      if (!k) throw new Error('fx: nothing to attach called ' + name);
      const h = new k[1](fx, object, o);
      h.free = () => {
        const i = live.indexOf(h);
        if (i >= 0) live.splice(i, 1);
      };
      live.push(h);
      return h;
    },
    // Hangs up everything a bully lists in `sockets` and reads his `me.live` from then on.
    wire(me) {
      me.fx = fx;
      me.live ??= {};
      const mine = (me.sockets ?? []).map((s) => {
        const w = { me, s, key: LIVE[s.fx]?.[0], h: fx.attach(s.fx, me.joints[s.node], s.o) };
        wires.push(w);
        return w;
      });
      return {
        handles: mine.map((w) => w.h),
        free() {
          for (const w of mine) {
            w.h.free();
            const i = wires.indexOf(w);
            if (i >= 0) wires.splice(i, 1);
          }
        },
      };
    },
    size(h, fov = 24) {
      const px = (2 * Math.tan((fov * Math.PI) / 360)) / h;
      fx.strokes.px.value = fx.sparks.px.value = px;
    },
    tick(dt, camera) {
      dt = min(max(dt, 0), 0.1);
      fx.time += dt;
      if (camera) fx.eye.setFromMatrixPosition(camera.matrixWorld);
      shine();
      fx.strokes.time.value = fx.beams.uniforms.uTime.value = fx.flames.uniforms.uTime.value = fx.time;
      for (let i = 0; i < pools.length; i++) pools[i].clear();
      fx.solids.start();
      fx.rockets.count = 0;
      for (let i = 0; i < wires.length; i++) {
        const w = wires[i],
          x = w.me.live[w.s.live];
        w.h[w.key] = (typeof x === 'object' && x ? x[w.s.i ?? 0] : x) ?? 0;
      }
      for (let i = 0; i < live.length; i++) live[i].tick(dt);
      once.tick(dt);
      flares.tick(dt);
      fx.sparks.tick(dt);
      fx.puffs.tick(dt, fx.eye);
      fx.solids.tick(dt);
      fx.floor.tick(dt);
      for (let i = 0; i < pools.length; i++) pools[i].flush();
      fx.solids.flush();
      const o = fx.rockets;
      o.visible = o.count > 0;
      if (o.visible) o.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      scene.remove(root);
      root.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose?.();
      });
    },
  });
  return fx;
}
