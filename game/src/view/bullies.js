// Every bully on the stage, posed from the simulation. Bodies are kept when
// somebody goes down, because somebody just like him is around the corner.
import { clamp01, ease } from '../core/math.js';
import { makeActor } from '../actors/cast.js';
import { makeDoor } from '../actors/props/door.js';
import { makeFist } from '../actors/royals/king/hands.js';
import { makePool, shade } from './pool.js';

const { sin, cos, hypot, min, max, PI } = Math;
const FAR = 58;

export function makeBullies({ scene, course, fx, reduce }) {
  const shown = new Map();
  let doors = [];

  const pool = makePool((kind) => {
    const actor = makeActor(kind);
    scene.add(shade(actor.root));
    return actor;
  });

  // Only the King's fists ever leave him.
  const loose = (scale) => [-1, 1].map((side) => {
    const fist = shade(makeFist(side));
    fist.visible = false;
    fist.scale.setScalar(scale);
    scene.add(fist);
    return fist;
  });

  function enter(foe) {
    const actor = pool.take(foe.kind);
    actor.root.visible = true;
    if (foe.fists) actor.fists ??= loose(foe.scale);
    shown.set(foe, actor);
    return actor;
  }

  function leave(foe, actor) {
    actor.root.visible = false;
    for (const f of actor.fists || []) f.visible = false;
    pool.give(foe.kind, actor);
    shown.delete(foe);
  }

  function draw(f, actor, stage) {
    const { root } = actor;
    const pop = f.born ? 1 - (1 - clamp01((stage.time - f.born) / 0.4)) ** 3 : 1;
    root.position.set(f.x, f.y, f.z);
    root.rotation.y = f.yaw;
    root.scale.setScalar(f.scale * max(0.01, pop));
    actor.pose({
      time: stage.time + (f.home.x * 0.37) % 3, phase: f.rig(), p: f.p, move: f.move, flash: f.flash, mode: f.mode, yaw: f.yaw - stage.camera.yaw,
      extra: f.extra, enraged: f.round === 3, reduce, locked: f.p > 0.66,
    });
    if (actor.fists) f.fists.forEach((fist, i) => {
      const m = actor.fists[i];
      m.visible = fist.on;
      m.position.set(fist.x, fist.y, fist.z);
      m.rotation.y = fist.yaw;
    });
    if (!f.floor && f.y > f.home.y + 0.25 && f.kind !== 'thud' && f.phase !== 'held') fx.shadow(f.x, f.home.y, f.z, f.r * 0.9, 0.3);
    f.marks(fx, stage.hero);
  }

  // The door sails off and lands flat, somewhere behind Pip.
  function flyDoors(dt) {
    if (!doors.length) return;
    for (const d of doors) {
      const { position, rotation, scale } = d.root;
      d.age += dt;
      d.vy -= 20 * dt;
      position.x += d.vx * dt;
      position.y += d.vy * dt;
      position.z += d.vz * dt;
      if (position.y < d.floor + 0.2 && d.vy < 0) {
        position.y = d.floor + 0.2;
        d.vy *= -0.32;
        d.vx *= 0.5;
        d.vz *= 0.5;
        d.spin *= 0.3;
        d.down = true;
      }
      rotation.x += d.spin * dt;
      if (d.down) rotation.x += (-PI / 2 - rotation.x) * min(1, dt * 12);
      scale.setScalar(1 - ease((d.age - 1.7) / 0.35));
      if (d.age > 2.1) d.root.removeFromParent();
    }
    doors = doors.filter((d) => d.age <= 2.1);
  }

  return {
    // One of everybody who will turn up, for the hidden first frame.
    warm() {
      for (const kind of new Set(course.foes.map((f) => f.kind))) {
        const actor = pool.take(kind);
        actor.root.visible = false;
        pool.give(kind, actor);
      }
      return [shade(makeDoor()), shade(makeFist(1))];
    },
    bind() {
      for (const [foe, actor] of shown) leave(foe, actor);
      for (const d of doors) d.root.removeFromParent();
      doors = [];
    },
    update(stage, _t, dt) {
      const h = stage.hero;
      for (const [foe, actor] of shown) {
        if (foe.dead || !stage.foes.includes(foe)) leave(foe, actor);
      }
      for (const f of stage.foes) {
        const actor = shown.get(f);
        if (hypot(f.x - h.x, f.z - h.z) > FAR && !f.boss) {
          if (actor) leave(f, actor);
        } else draw(f, actor || enter(f), stage);
      }
      stage.rules.marks?.(fx);
      flyDoors(dt);
    },
    event(e) {
      if (e.type === 'ko' || e.type === 'bossKO') {
        const actor = shown.get(e.foe);
        if (!actor) return;
        if (e.foe.phase !== 'edge') fx.burst(actor.root, { x: e.x, y: e.y, z: e.z, groundY: e.groundY, yaw: e.yaw, power: e.power, boss: e.type === 'bossKO' });
        leave(e.foe, actor);
      } else if (e.type === 'boom' && e.kind !== 'rocket') {
        for (const [foe, actor] of shown) if (foe.kind === 'bomb' && foe.dead) leave(foe, actor);
      } else if (e.type === 'doorOff') {
        const root = shade(makeDoor());
        root.position.set(e.x, e.y + 0.16, e.z);
        root.rotation.set(0, e.yaw, 0, 'YXZ');
        scene.add(root);
        doors.push({ root, age: 0, vx: sin(e.yaw) * 6.5 + cos(e.yaw) * 3.2, vy: 8.5, vz: cos(e.yaw) * 6.5 - sin(e.yaw) * 3.2, spin: 9, floor: e.groundY });
      }
    },
  };
}
