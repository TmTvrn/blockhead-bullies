// Draws a Stage. Reads the simulation, never writes to it.
//
// The picture is a list of parts, and none of them knows the others. A part is
//   { root?, machines?, warm?(), bind?(stage), update(stage, t, dt),
//     frame?(camera, stage, t, dt) once the camera stands,
//     event?(e, stage), dispose?() }
// To put something new in the world, write a part and add it to PARTS.
import * as T from 'three';
import { ease } from '../core/math.js';
import { cache } from '../actors/kit/builder.js';
import { makeActor } from '../actors/cast.js';
import { makeBullies } from './bullies.js';
import { makeFittings } from './fittings.js';
import { makeFortress } from './fortress/fortress.js';
import { makeEmotes } from './fx/emotes.js';
import { makeFx } from './fx/fx.js';
import { makeHero } from './hero.js';
import { makeLand } from './land/land.js';
import { makeLens } from './lens.js';
import { makeLights } from './light.js';
import { makeMissiles } from './missiles.js';
import { makeFauna } from './nature/fauna.js';
import { makeFlora } from './nature/flora.js';
import { makeHums } from './nature/hums.js';
import { makeOom } from './nature/oom.js';
import { shade } from './pool.js';
import { makeThingViews } from './props/things.js';
import { makeWorks } from './works/works.js';

const PARTS = [
  makeBullies, makeMissiles, makeFittings, makeHero,
  makeLand, makeWorks, makeFortress, makeOom, makeFlora, makeFauna, makeThingViews, makeHums, makeEmotes,
];

export class StageView {
  constructor(renderer, course, { reduce = false } = {}) {
    this.renderer = renderer;
    this.reduce = reduce;
    this.scene = new T.Scene();
    this.camera = new T.PerspectiveCamera(46, 1.6, 0.3, 900);
    this.fx = makeFx(this.scene, { reduce });
    this.time = 0;
    // Where the play camera is, whatever the picture is doing.
    const eye = { x: 0, y: 0, z: 0 };
    this.lens = makeLens(this.camera, { eye, reduce });
    const ctx = {
      renderer, course, reduce, eye, shade, scene: this.scene, camera: this.camera, fx: this.fx, lights: makeLights(this.scene),
      actor: (kind) => {
        const a = makeActor(kind);
        shade(a.root);
        return a;
      },
    };
    this.parts = PARTS.map((make) => make(ctx));
    for (const { root } of this.parts) if (root && !root.parent) this.scene.add(root);
    this.warm();
  }

  // Whatever makes a noise all day long. The sound engine wants to know.
  get machines() {
    return this.parts.flatMap((p) => p.machines || []);
  }

  // One hidden frame with everything in it. All the shaders the valley needs
  // are compiled here, so that nobody's entrance makes the picture catch.
  warm() {
    const { renderer, scene, camera } = this;
    const extras = this.parts.flatMap((p) => p.warm?.() || []);
    const hidden = [];
    const culled = [];
    scene.add(...extras);
    scene.traverse((o) => {
      if (!o.visible) hidden.push(o);
      if (o.frustumCulled) culled.push(o);
      o.visible = true;
      o.frustumCulled = false;
    });
    this.settings();
    renderer.setScissorTest(true);
    renderer.setScissor(0, 0, 1, 1);
    // Twice: the shadow shaders only count the lights from the second one on.
    renderer.render(scene, camera);
    renderer.render(scene, camera);
    renderer.setScissorTest(false);
    for (const o of hidden) o.visible = false;
    for (const o of culled) o.frustumCulled = true;
    for (const o of extras) o.removeFromParent();
  }

  // The title and the print shop use the same renderer.
  settings() {
    const { renderer } = this;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    renderer.autoClear = true;
    renderer.toneMapping = T.NoToneMapping;
    renderer.setRenderTarget(null);
  }

  // A fresh try. Same valley, everybody back on their feet.
  bind(stage) {
    this.stage = stage;
    for (const p of this.parts) p.bind?.(stage);
    this.fx.clear();
    this.lens.bind();
  }

  event(e) {
    for (const p of this.parts) p.event?.(e, this.stage);
    this.fx.event(e);
  }

  draw(stage, dt, { shot = null } = {}) {
    this.time += dt;
    const { fx, renderer, scene, camera, parts, time } = this;
    fx.begin(dt);
    for (const p of parts) p.update(stage, time, dt);
    for (const w of stage.waves) fx.wave(w.x, w.y, w.z, w.r, { fade: 1 - ease((w.r / w.limit - 0.8) / 0.2) });
    fx.end();
    this.lens.look(stage, time, dt, { shot, kick: this.reduce ? 0 : fx.kick, canvas: renderer.domElement });
    fx.update(dt, camera, stage);
    for (const p of parts) p.frame?.(camera, stage, time, dt);
    this.settings();
    renderer.render(scene, camera);
  }

  // Another place is about to be built. Shapes the rigs share stay.
  dispose() {
    for (const p of this.parts) p.dispose?.();
    const shared = new Set(cache.values());
    const gone = new Set();
    this.scene.traverse((o) => {
      // A batch keeps textures of its own, next to its shapes.
      if (o.isBatchedMesh) o.dispose();
      else if (o.geometry && !shared.has(o.geometry) && !o.geometry.userData.shared) o.geometry.dispose();
      o.skeleton?.dispose();
      for (const m of [].concat(o.material || [])) gone.add(m);
      o.shadow?.map?.dispose();
    });
    for (const m of gone) {
      m.map?.dispose();
      m.dispose();
    }
    this.renderer.renderLists.dispose();
  }
}
