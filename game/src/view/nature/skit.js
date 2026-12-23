// Bullies who only have each other. They are drawn straight from the script in
// src/game/hums/gags.js, and nothing in the game knows they are there.
import * as T from 'three';
import { SKITS } from '../../game/hums/gags.js';
import { prop } from '../../actors/natives/props.js';

let paint;

export function skit(data, ctx) {
  const root = new T.Group();
  const gag = SKITS[data.name];
  const cast = gag.foes.map((kind) => {
    const actor = ctx.actor(kind);
    root.add(actor.root);
    return { actor, pose: { time: 0, phase: 'idle', p: 0, mode: '', move: 0, yaw: 0, reduce: ctx.reduce, extra: { calm: true, act: '' } } };
  });
  const props = {};
  let now = 0;
  const foe = (i, o) => {
    const { actor, pose } = cast[i];
    actor.root.position.set(o.x, o.y, o.z);
    actor.root.rotation.y = o.yaw;
    actor.root.visible = o.y > -9;
    pose.time = now + i * 1.7;
    pose.phase = o.phase;
    pose.p = o.p;
    pose.mode = o.mode;
    pose.move = o.move;
    pose.yaw = o.yaw + root.rotation.y;
    pose.extra.act = o.act;
    if (actor.root.visible) actor.pose(pose);
  };
  const lay = (name, o) => {
    let m = props[name];
    if (!m) {
      paint ||= new T.MeshLambertMaterial({ vertexColors: true });
      m = props[name] = new T.Mesh(prop(name), paint);
      m.castShadow = true;
      root.add(m);
    }
    m.position.set(o.x, o.y, o.z);
    m.rotation.set(o.spin, o.yaw, 0, 'YXZ');
  };
  return {
    root,
    far: 80,
    update(thing, t) {
      now = t;
      gag.play(thing.age % gag.time, foe, null, lay);
    },
  };
}
