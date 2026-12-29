// The shadow of the key. What stands still for ever (the herds of kit.js) is drawn once into a picture that is kept, until the box moves on.
// Every frame that picture is copied, and only what can move is drawn over it. follow(at, dir, half, step) puts the box round a place in whole
// steps and says how far that place is from its middle; the shader fades the shadow round the place, so no step is seen (light.js).
import * as T from 'three';
import { isShown } from './seen.js';

const { abs, round } = Math;
const STILL = 7; // the layer of what stands still, asked for only by the shadow
const BIG = 24; // what is large throws a shadow within so many metres of him
const SMALL = 12;
const SKIN = 1; // the fine skin of a piece: a coarse one sticks out here and there and speckles its own floor, and once in two metres it costs little
const BODY = 5; // no bully reaches further from his middle
const UP = new T.Vector3(0, 1, 0);
const nothing = () => {};

export function makeShadow({ ctx, renderer, key }) {
  const { shadow } = key,
    map = renderer.shadowMap,
    draw = map.render,
    X = new T.Vector3(),
    Y = new T.Vector3(),
    hero = new T.Vector3(),
    box = { half: 1, a: NaN, b: NaN, c: NaN, x: 0, y: 0, z: 0 },
    hidden = [], // bullies outside the box
    thinned = []; // moving things that lend their coarse skin
  let kept = null,
    stale = true,
    thick = null;

  function keep() {
    const size = shadow.map.width;
    if (kept?.width !== size) {
      kept?.dispose();
      kept?.depthTexture.dispose();
      kept = new T.WebGLRenderTarget(size, size, {
        depthTexture: new T.DepthTexture(size, size, T.UnsignedIntType),
      });
      renderer.initRenderTarget(kept);
    }
    renderer.copyTextureToTexture(shadow.map.depthTexture, kept.depthTexture);
  }
  // Rooms that are shut are no part of the picture. => whether one has opened or closed since the last time
  function rooms() {
    let news = false;
    for (const h of ctx.herds) {
      const open = isShown(h.group);
      news ||= open !== h.open;
      h.open = open;
    }
    return news;
  }
  function drawStill(lights, scene, camera) {
    for (const h of ctx.herds) {
      h.throws ??= h.mesh.castShadow;
      h.mesh.layers.enable(STILL);
      for (const p of h.pieces) {
        p.seen = p.level;
        p.level = SKIN;
        p.casts = p.shadow && p.lot.distanceToPoint(hero) < (p.reach < 40 ? SMALL : BIG);
      }
    }
    shadow.camera.layers.set(STILL);
    draw.call(map, lights, scene, camera);
    shadow.camera.layers.set(0);
    for (const h of ctx.herds) for (const p of h.pieces) p.level = p.seen;
  }
  const outside = (p) => abs(p.dot(X) - box.a) > box.half + BODY || abs(p.dot(Y) - box.b) > box.half + BODY;
  function lighten() {
    for (const h of ctx.herds) h.mesh.castShadow = false;
    for (const pool of Object.values(ctx.crew?.pools ?? {}))
      for (const { me } of pool)
        if (me.root.visible && outside(me.root.position)) {
          me.root.visible = false;
          hidden.push(me.root);
        }
    thick ??= ctx.list.filter((f) => f.shadow && f.coarse);
    for (const f of thick)
      if (f.m.castShadow && f.m.geometry === f.fine) {
        f.m.geometry = f.coarse;
        thinned.push(f);
      }
  }
  function restore() {
    for (const h of ctx.herds) h.mesh.castShadow = h.throws;
    for (const root of hidden) root.visible = true;
    for (const f of thinned) f.m.geometry = f.fine;
    hidden.length = thinned.length = 0;
  }
  map.render = (lights, scene, camera) => {
    if (!lights.includes(key)) return draw.call(map, lights, scene, camera);
    if (!map.autoUpdate && !map.needsUpdate) return;
    if (rooms() || stale || !shadow.map || kept?.width !== shadow.mapSize.x) {
      drawStill(lights, scene, camera);
      keep();
      stale = false;
    } else renderer.copyTextureToTexture(kept.depthTexture, shadow.map.depthTexture);
    // three.js would wipe the picture before it draws into it.
    const { clear } = renderer;
    lighten();
    renderer.clear = nothing;
    try {
      draw.call(map, lights, scene, camera);
    } finally {
      renderer.clear = clear;
      restore();
    }
  };

  return {
    follow(at, dir, half, step) {
      X.crossVectors(UP, dir).normalize();
      Y.crossVectors(dir, X);
      const x = at.dot(X),
        y = at.dot(Y),
        a = round(x / step) * step,
        b = round(y / step) * step,
        c = round(at.dot(dir) / step) * step;
      if (a !== box.a || b !== box.b || c !== box.c || dir.x !== box.x || dir.y !== box.y || dir.z !== box.z) {
        Object.assign(box, { half, a, b, c, x: dir.x, y: dir.y, z: dir.z });
        hero.copy(at);
        stale = true;
      }
      key.target.position.set(0, 0, 0).addScaledVector(X, a).addScaledVector(Y, b).addScaledVector(dir, c);
      key.position.copy(key.target.position).addScaledVector(dir, 30);
      // Two numbers in one, because three.js has only this one to spare for a shadow: SHIFT in light.js takes them apart.
      const pack = (d) => round((d / half + 0.5) * 4095);
      shadow.intensity = pack(x - a) * 4096 + pack(y - b);
    },
  };
}
