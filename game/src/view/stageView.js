// Draws a Stage. Reads the simulation, never writes to it.
import * as T from 'three';
import { clamp01, ease, mix } from '../core/math.js';
import { makeActor } from '../actors/cast.js';
import { makeCube } from '../actors/bullies/achoo.js';
import { makeDoor } from '../actors/bullies/blockade.js';
import { makeCrown, makeFist } from '../actors/royals/king.js';
import { makePip } from '../actors/pip/pip.js';
import { aim } from '../game/hero/hands.js';
import { makeFx } from './fx/fx.js';
import { makeLights } from './light.js';
import {
  makeBell, makeCrate, makeDrawer, makeGate, makeGrip, makeMallet, makeMarbles, makeRailSaw, makeRocket,
  makeSawRail, makeShooter, makeSign, makeSpring, makeWall, makeYarn,
} from './props/props.js';
import { makeEmotes } from './fx/emotes.js';
import { makeFauna } from './nature/fauna.js';
import { makeFlora } from './nature/flora.js';
import { makeFortress } from './fortress/fortress.js';
import { makeHums } from './nature/hums.js';
import { makeLand } from './land/land.js';
import { makeOom } from './nature/oom.js';
import { makeThingViews } from './props/things.js';
import { makeWorks } from './works/works.js';
import { cache } from '../actors/kit/builder.js';

// A staged moment lies over the win picture and hands back to it, never to the
// play camera underneath.
const over = (base, top) => {
  if (!top?.k) return base;
  for (const key of ['x', 'y', 'z', 'tx', 'ty', 'tz', 'fov']) base[key] = mix(base[key], top[key], top.k);
  base.k = Math.max(base.k, top.k);
  return base;
};

const { sin, cos, hypot, min, max, PI, atan2 } = Math;
const FAR = 58;
const CROWN = 0.46;
// The top of the face on the keep, in castle units.
const BROW = { y: 34.4, z: 6 };
// Every picture is composed for 16:10. A wider window sees more to the sides.
// A narrower one opens the lens to win back most of the lost width.
const BOX = 1.6;
const framed = (fov, aspect) => (aspect >= BOX ? fov :
  (2 * Math.atan(Math.tan((fov * PI) / 360) * (BOX / aspect) ** 0.62) * 180) / PI);

const casts = (root) => {
  root.traverse((o) => {
    if (o.isMesh && o.name !== 'face') o.castShadow = o.receiveShadow = true;
  });
  return root;
};

export class StageView {
  constructor(renderer, { reduce = false } = {}) {
    this.renderer = renderer;
    this.reduce = reduce;
    this.scene = new T.Scene();
    this.camera = new T.PerspectiveCamera(46, 1.6, 0.3, 900);
    this.lights = makeLights(this.scene);
    this.fx = makeFx(this.scene, { reduce });
    this.pip = makePip();
    casts(this.pip.root);
    this.scene.add(this.pip.root);
    this.crown = casts(makeCrown());
    this.crown.visible = false;
    this.scene.add(this.crown);
    this.actors = new Map();
    this.spare = new Map();
    this.shots = new Map();
    this.debris = [];
    this.parts = [];
    this.shown = {};
    this.time = 0;
    this.eye = { x: 0, y: 0, z: 0 };
    this.lens = 46;
    this.shot = {
      set(x, y, z, tx, ty, tz, fov) {
        return Object.assign(this, { x, y, z, tx, ty, tz, fov });
      },
    };
  }

  // Everything that never changes between tries.
  build(course) {
    this.course = course;
    const { scene } = this;
    const place = (list, make) => list.map((o) => {
      const prop = make(o);
      casts(prop.root);
      prop.root.position.set(o.x, o.y, o.z);
      prop.root.rotation.y = o.yaw || 0;
      scene.add(prop.root);
      return prop;
    });
    this.springs = place(course.springs, () => makeSpring());
    this.grips = place(course.grips, (g) => makeGrip(g.style, g.length ? { length: g.length } : {}));
    this.gates = place(course.gates, () => makeGate());
    this.drawers = place(course.drawers, (d) => makeDrawer(d.w, d.h, d.d));
    this.bells = place(course.bells, () => makeBell());
    this.bigs = place(course.shooters, () => makeShooter());
    this.yarns = place(course.yarns, () => makeYarn());
    this.mallets = place(course.mallets, (m) => makeMallet(m.len ?? 3, m.arms ?? 2));
    this.crates = place(course.crates, () => makeCrate());
    this.walls = place(course.walls, (w) => makeWall(w.w, w.h, w.d));
    place(course.signs, (s) => makeSign(s.kind));
    this.rails = course.rails.map((r) => {
      const l = hypot(r.to.x - r.from.x, r.to.z - r.from.z);
      const yaw = atan2(-(r.to.z - r.from.z), r.to.x - r.from.x);
      return [makeSawRail(l), makeRailSaw()].map((prop) => {
        prop.root.position.set((r.from.x + r.to.x) / 2, r.y, (r.from.z + r.to.z) / 2);
        prop.root.rotation.y = yaw;
        casts(prop.root);
        scene.add(prop.root);
        return prop;
      });
    });
    this.marbles = makeMarbles(course.marbles.length + 48);
    this.marbles.mesh.castShadow = false;
    scene.add(this.marbles.mesh);
    const ctx = {
      scene, renderer: this.renderer, course, lights: this.lights, reduce: this.reduce, eye: this.eye, shade: casts,
      actor: (kind) => {
        const a = makeActor(kind);
        casts(a.root);
        return a;
      },
    };
    for (const make of [makeLand, makeWorks, makeFortress, makeOom, makeFlora, makeFauna, makeThingViews, makeHums, makeEmotes]) this.add(make(ctx));
  }

  // Whatever else is drawn: { root, bind?(stage), update(stage, t, dt),
  // frame?(camera, stage, t, dt) once the camera stands, event?(e, stage), dispose? }.
  add(part) {
    this.parts.push(part);
    if (part.root && !part.root.parent) this.scene.add(part.root);
    return part;
  }

  // Whatever makes a noise all day long. The sound engine wants to know.
  get machines() {
    return this.parts.flatMap((p) => p.machines || []);
  }

  // Another place is about to be built. Shapes the rigs share stay.
  dispose() {
    for (const p of this.parts) p.dispose?.();
    const shared = new Set(cache.values());
    const gone = new Set();
    this.scene.traverse((o) => {
      if (o.geometry && !shared.has(o.geometry) && !o.geometry.userData.shared) o.geometry.dispose();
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

  // One hidden frame with everything in it. All the shaders the valley needs
  // are compiled here, so that nobody's entrance makes the picture catch.
  warm() {
    const { renderer, scene, camera, spare } = this;
    const hidden = [];
    const culled = [];
    const extras = ['cube', 'rocket'].map((k) => this.shotModel(k));
    extras.push(casts(makeDoor()), casts(makeFist(1)));
    for (const kind of new Set(this.course.foes.map((f) => f.kind))) {
      const a = makeActor(kind);
      casts(a.root);
      a.root.visible = false;
      scene.add(a.root);
      spare.set(kind, [a]);
    }
    scene.add(...extras);
    scene.traverse((o) => {
      if (!o.visible) hidden.push(o);
      if (o.frustumCulled) culled.push(o);
      o.visible = true;
      o.frustumCulled = false;
    });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    renderer.toneMapping = T.NoToneMapping;
    renderer.setScissorTest(true);
    renderer.setScissor(0, 0, 1, 1);
    // Twice: the shadow shaders only count the lights from the second one on.
    renderer.render(scene, camera);
    renderer.render(scene, camera);
    renderer.setScissorTest(false);
    for (const o of hidden) o.visible = false;
    for (const o of culled) o.frustumCulled = true;
    for (const o of extras) {
      o.removeFromParent();
      const { key } = o.userData;
      if (key) spare.set(key, [o]);
    }
  }

  // A fresh try. Same valley, everybody back on their feet.
  bind(stage) {
    this.stage = stage;
    for (const p of this.parts) p.bind?.(stage);
    for (const [foe, actor] of this.actors) this.retire(foe, actor);
    for (const [id, m] of this.shots) this.dropShot(id, m);
    for (const d of this.debris) d.root.removeFromParent();
    this.debris.length = 0;
    this.fx.clear();
    this.crown.removeFromParent();
    this.scene.add(this.crown);
    this.crown.visible = false;
    this.crown.scale.setScalar(1);
    this.worn = false;
    this.won = 0;
  }

  // ---- Bullies ------------------------------------------------------------

  actor(foe) {
    let actor = this.actors.get(foe);
    if (!actor) {
      const pool = this.spare.get(foe.kind);
      actor = pool?.pop() || makeActor(foe.kind);
      if (!actor.root.parent) {
        casts(actor.root);
        this.scene.add(actor.root);
      }
      actor.root.visible = true;
      this.actors.set(foe, actor);
      if (foe.kind === 'king') actor.fists = [-1, 1].map((side) => {
        const f = casts(makeFist(side));
        f.visible = false;
        f.scale.setScalar(foe.scale);
        this.scene.add(f);
        return f;
      });
    }
    return actor;
  }

  retire(foe, actor) {
    actor.root.visible = false;
    for (const f of actor.fists || []) f.visible = false;
    if (!this.spare.has(foe.kind)) this.spare.set(foe.kind, []);
    this.spare.get(foe.kind).push(actor);
    this.actors.delete(foe);
  }

  drawFoes(stage, dt) {
    const h = stage.hero;
    for (const [foe, actor] of this.actors) {
      if (foe.dead || !stage.foes.includes(foe)) this.retire(foe, actor);
    }
    for (const f of stage.foes) {
      const far = hypot(f.x - h.x, f.z - h.z) > FAR && !f.boss;
      if (far) {
        const a = this.actors.get(f);
        if (a) this.retire(f, a);
        continue;
      }
      const actor = this.actor(f);
      const { root } = actor;
      const pop = f.born ? 1 - (1 - clamp01((stage.time - f.born) / 0.4)) ** 3 : 1;
      root.position.set(f.x, f.y, f.z);
      root.rotation.y = f.yaw;
      root.scale.setScalar(f.scale * max(0.01, pop));
      actor.pose({
        time: stage.time + (f.home.x * 0.37) % 3, phase: f.rig(), p: f.p, move: f.move, flash: f.flash, mode: f.mode, yaw: f.yaw - stage.camera.yaw,
        extra: f.extra, enraged: f.round === 3, reduce: this.reduce, locked: f.p > 0.66,
      });
      if (actor.fists) f.fists.forEach((fist, i) => {
        const m = actor.fists[i];
        m.visible = fist.on;
        m.position.set(fist.x, fist.y, fist.z);
        m.rotation.y = fist.yaw;
      });
      if (!f.floor && f.y > f.home.y + 0.25 && f.kind !== 'thud' && f.phase !== 'held') this.fx.shadow(f.x, f.home.y, f.z, f.r * 0.9, 0.3);
      f.marks(this.fx);
    }
    stage.rules.marks?.(this.fx);
    this.flyDebris(dt);
  }

  // The door sails off and lands flat, somewhere behind Pip.
  flyDebris(dt) {
    for (const d of this.debris) {
      d.age += dt;
      d.vy -= 20 * dt;
      d.root.position.x += d.vx * dt;
      d.root.position.y += d.vy * dt;
      d.root.position.z += d.vz * dt;
      if (d.root.position.y < d.floor + 0.2 && d.vy < 0) {
        d.root.position.y = d.floor + 0.2;
        d.vy *= -0.32;
        d.vx *= 0.5;
        d.vz *= 0.5;
        d.spin *= 0.3;
        d.down = true;
      }
      d.root.rotation.x += d.spin * dt;
      if (d.down) d.root.rotation.x += (-PI / 2 - d.root.rotation.x) * min(1, dt * 12);
      d.root.scale.setScalar(1 - ease((d.age - 1.7) / 0.35));
      if (d.age > 2.1) d.root.removeFromParent();
    }
    this.debris = this.debris.filter((d) => d.age <= 2.1);
  }

  // ---- Things in the air ---------------------------------------------------

  shotModel(kind) {
    const key = 'shot/' + kind;
    const pool = this.spare.get(key);
    if (pool?.length) return pool.pop();
    const root = kind === 'cube' ? makeCube() : kind === 'rocket' ? makeRocket().root : new T.Group();
    casts(root);
    root.userData.key = key;
    return root;
  }

  dropShot(id, m) {
    m.removeFromParent();
    const { key } = m.userData;
    if (!this.spare.has(key)) this.spare.set(key, []);
    this.spare.get(key).push(m);
    this.shots.delete(id);
  }

  drawShots(stage) {
    const live = new Set();
    const show = (id, kind, x, y, z, yaw, pitch, roll) => {
      if (kind === 'bomb' || kind === 'fist') return;
      live.add(id);
      let m = this.shots.get(id);
      if (!m) {
        m = this.shotModel(kind);
        this.scene.add(m);
        this.shots.set(id, m);
      }
      m.position.set(x, y, z);
      m.rotation.set(pitch, yaw, roll, 'YXZ');
    };
    for (const s of stage.shots) {
      const yaw = atan2(s.vx, s.vz);
      const spin = s.owner === 'pip' ? s.spin * 1.6 : 0;
      show(s.id, s.kind, s.x, s.y, s.z, yaw, s.kind === 'cube' ? spin : -Math.asin(clamp01(s.vy / 22)), s.kind === 'rocket' ? s.spin : 0);
      if (s.owner === 'foe') this.fx.shadow(s.x, stage.hero.groundY > s.y - 4 ? min(s.y, stage.hero.groundY) : s.y - 0.8, s.z, 0.5, 0.3);
    }
    const c = stage.hero.carry;
    if (c && c.x !== undefined) show('carry', c.kind, c.x, c.y, c.z, stage.hero.yaw, 0, 0);
    for (const [id, m] of this.shots) if (!live.has(id)) this.dropShot(id, m);
  }

  // ---- Course -------------------------------------------------------------

  drawCourse(stage, dt) {
    const t = this.time;
    const h = stage.hero;
    const near = (o, d = FAR) => hypot(o.x - h.x, o.z - h.z) < d;
    const each = (models, states, state, range) => states.forEach((s, i) => {
      const m = models[i];
      m.root.visible = !s.taken && !s.dead && near(s, range);
      if (m.root.visible) m.update(state(s, m), t, dt);
    });
    each(this.springs, stage.springs, (s) => ({ press: h.state === 'press' && h.pad.at === s ? ease(h.age / h.pad.time) : 0, age: s.age }));
    each(this.grips, stage.grips, (g, m) => {
      m.near = (m.near || 0) + ((stage.focus === g ? 1 : 0) - (m.near || 0)) * min(1, dt * 14);
      return { near: m.near, held: g.held };
    }, 75);
    each(this.gates, stage.gates, (g) => {
      const on = h.state === 'sling' && h.gate === g;
      // The band stretches in the gate's own frame.
      const dx = h.x - g.x;
      const dz = h.z - g.z;
      const s = sin(g.yaw);
      const c = cos(g.yaw);
      return { pull: on ? h.stretch : 0, x: dx * c - dz * s, y: 0.8, z: dx * s + dz * c };
    }, 80);
    stage.drawers.forEach((d, i) => {
      const m = this.drawers[i];
      m.root.visible = near(d);
      if (!m.root.visible) return;
      m.root.position.set(d.x + sin(d.yaw) * d.out * (d.d - 0.12), d.y, d.z + cos(d.yaw) * d.out * (d.d - 0.12));
      m.update({ out: d.out }, t, dt);
    });
    each(this.bells, stage.bells, (b) => ({ rung: b.rung, age: b.age }), 75);
    each(this.bigs, stage.bigs, () => ({ spin: t * 1.4 }), 75);
    each(this.yarns, stage.yarns, () => ({}));
    each(this.mallets, stage.mallets, (m) => ({ angle: m.angle }));
    each(this.crates, stage.crates, () => ({ hit: 0 }));
    each(this.walls, stage.walls, () => ({}));
    stage.rails.forEach((r, i) => {
      const [rail, saw] = this.rails[i];
      rail.root.visible = saw.root.visible = !r.dead && near(r.from);
      if (saw.root.visible) saw.update({ x: r.at, spin: t * 14 }, t, dt);
    });
    let n = 0;
    const { eye } = this;
    const bead = (x, y, z, k, size = 1) => {
      // Nothing may fill the lens.
      const d = hypot(x - eye.x, y - eye.y, z - eye.z);
      if (d < 3.2) return;
      size *= clamp01((d - 3.2) / 2);
      this.marbles.set(n++, x, y + 0.08 * sin(t * 2.6 + x + z), z, t * 1.8 + k, size);
    };
    stage.gems.forEach((g, i) => {
      if (!g.taken && near(g, 70)) bead(g.x, g.y, g.z, i);
    });
    for (const g of stage.loose) if (g.age >= 0 && n < this.course.marbles.length + 48) bead(g.x, g.y, g.z, n, 0.86);
    this.marbles.count = n;
  }

  drawHero(stage, dt) {
    const h = stage.hero;
    const pose = Object.assign(this.shown, h);
    if (h.state === 'press') {
      pose.state = 'ground';
      pose.land = min(h.land, 0.03);
    } else if (h.state === 'fall') pose.state = 'air';
    this.pip.update(pose, stage.mitts, dt, { reduce: this.reduce, eye: this.camera.position });
    this.pip.root.visible = !(h.state === 'fall' && h.age > 0.34);
    const { fx } = this;
    const drop = h.y - h.groundY;
    if (drop < 30 && h.hp > 0) {
      const lift = clamp01(drop / 7);
      fx.shadow(h.x, h.groundY, h.z, mix(0.5, 0.3, lift), mix(0.5, 0.32, lift));
      if (drop > 0.6 && h.state !== 'hang' && h.state !== 'hoist') fx.landing(h.x, h.groundY, h.z, 0.46);
    }
    if (stage.focus) {
      const g = stage.focus;
      fx.reticle(g.x, g.y, g.z, g.kind === 'bomb' ? 0.8 : 0.52, { kind: 'grab', p: 1 });
    }
    if (h.carry || h.charged > 0) {
      const t = aim(stage, h.carry ? 17 : 10, 1.15);
      if (t) fx.reticle(t.x, t.y + (t.aimY ?? t.h * 0.55), t.z, t.r * 0.9, { kind: 'foe', p: 1 });
    }
    const { crown } = this;
    if (h.crowned) {
      if (!this.worn) {
        this.worn = true;
        this.pip.head.add(crown);
        crown.position.set(0, -0.06, 0);
        crown.rotation.set(0, 0, 0);
        crown.scale.setScalar(CROWN);
        crown.visible = true;
      }
    } else if (stage.crown) {
      const c = stage.crown;
      const u = min(1, c.age / c.time);
      crown.visible = true;
      crown.position.set(c.x, c.y, c.z);
      crown.rotation.set(this.reduce ? 0 : (1 - u) * 9, u * 7, 0);
      crown.scale.setScalar(mix(1.3, CROWN, ease(u * 1.15)));
    }
  }

  // ---- Events and frames ----------------------------------------------------

  event(e) {
    this.pip.event?.(e);
    if (e.type === 'ko' || e.type === 'bossKO') {
      const actor = this.actors.get(e.foe);
      if (actor) {
        if (e.foe.phase !== 'edge') this.fx.burst(actor.root, { x: e.x, y: e.y, z: e.z, groundY: e.groundY, yaw: e.yaw, power: e.power, boss: e.type === 'bossKO' });
        this.retire(e.foe, actor);
      }
    } else if (e.type === 'boom' && e.kind !== 'rocket') {
      for (const [foe, actor] of this.actors) {
        if (foe.kind === 'bomb' && foe.dead) this.retire(foe, actor);
      }
    } else if (e.type === 'doorOff') {
      const root = casts(makeDoor());
      root.position.set(e.x, e.y + 0.16, e.z);
      root.rotation.set(0, e.yaw, 0, 'YXZ');
      this.scene.add(root);
      this.debris.push({ root, age: 0, vx: sin(e.yaw) * 6.5 + cos(e.yaw) * 3.2, vy: 8.5, vz: cos(e.yaw) * 6.5 - sin(e.yaw) * 3.2, spin: 9, floor: e.groundY });
    }
    for (const p of this.parts) p.event?.(e, this.stage);
    this.fx.event(e);
  }

  // The last picture. Every other one is a shot for the Director.
  winShot(stage) {
    const { shot } = this;
    const h = stage.hero;
    // From the boards up past the falling crown to the castle, out cold.
    // Once it lands, come round to the front of the new king.
    const t = min(1, h.age / 6);
    const k = ease((h.age - 2.35) / 1.4);
    const { keep } = stage.course;
    // Wide enough for his boots and the top of that face, from anywhere.
    const top = atan2(keep.y + BROW.y * keep.s - h.y, h.z + 4.5 - keep.z - BROW.z * keep.s);
    const tilt = (top - 0.11) / 2;
    shot.set(h.x + mix(1.1, mix(1.8, -1, t), k), h.y + mix(0.42, 0.95, k), h.z + mix(4.5, 5.1, k),
      h.x - mix(0.3, 0.1, k), h.y + mix(0.42 + Math.tan(tilt) * 4.5, 1.42, k), h.z,
      mix(min(80, ((top + 0.16) * 180) / PI), 43, k));
    return shot;
  }

  // `shot` is an eye, a target, a lens and k: 1 is all shot, 0 the play camera.
  look(stage, dt, shot) {
    const cam = stage.camera;
    const { camera, eye, reduce } = this;
    cam.eye(eye);
    const kick = reduce ? 0 : this.fx.kick;
    const a = this.time * 61;
    let tx = cam.x + sin(a) * kick * 0.16;
    let ty = cam.y + sin(a * 1.37 + 1) * kick * 0.2;
    let tz = cam.z;
    let { x, y, z } = eye;
    const lens = this.lens + (stage.hero.state === 'fly' ? 7 : 0);
    this.fov = mix(this.fov ?? lens, lens, 1 - Math.exp(-4 * dt));
    let { fov } = this;
    if (shot?.k > 0) {
      const { k } = shot;
      const c = shot;
      x = mix(x, c.x, k);
      y = mix(y, c.y, k);
      z = mix(z, c.z, k);
      tx = mix(tx, c.tx, k);
      ty = mix(ty, c.ty, k);
      tz = mix(tz, c.tz, k);
      fov = mix(fov, c.fov, k);
    }
    camera.position.set(x + sin(a * 1.1) * kick * 0.1, y, z);
    camera.lookAt(tx, ty, tz);
    const { width, height } = this.renderer.domElement;
    const aspect = width / (height || 1);
    fov = framed(fov, aspect);
    if (camera.aspect !== aspect || camera.fov !== fov) {
      camera.aspect = aspect;
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    camera.updateMatrixWorld();
  }

  draw(stage, dt, { shot = null } = {}) {
    this.time += dt;
    if (stage.hero.state === 'win') {
      this.won = this.reduce ? 1 : min(1, this.won + dt / 1.15);
      if (stage.course.keep) shot = over(Object.assign(this.winShot(stage), { k: ease(this.won) }), shot);
    }
    const { fx, renderer, scene, camera } = this;
    fx.begin(dt);
    this.drawFoes(stage, dt);
    this.drawShots(stage);
    this.drawCourse(stage, dt);
    this.drawHero(stage, dt);
    for (const p of this.parts) p.update(stage, this.time, dt);
    for (const w of stage.waves) fx.wave(w.x, w.y, w.z, w.r, { fade: 1 - ease((w.r / w.limit - 0.8) / 0.2) });
    fx.end();
    this.look(stage, dt, shot);
    fx.update(dt, camera, stage);
    for (const p of this.parts) p.frame?.(camera, stage, this.time, dt);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    renderer.autoClear = true;
    renderer.toneMapping = T.NoToneMapping;
    renderer.setRenderTarget(null);
    renderer.render(scene, camera);
  }
}
