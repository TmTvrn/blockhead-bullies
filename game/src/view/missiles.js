// Whatever is in the air or over Pip's head and is not a person.
import * as T from 'three';
import { clamp01 } from '../core/math.js';
import { makeCube } from '../actors/bullies/achoo.js';
import { makeRocket } from './props/hazards.js';
import { makePool, shade } from './pool.js';

const { min, atan2, asin } = Math;
const MODELS = { cube: makeCube, rocket: () => makeRocket().root };
// Drawn by the bully they belong to.
const OWN = new Set(['bomb', 'fist']);

export function makeMissiles({ scene, fx }) {
  const pool = makePool((kind) => shade(MODELS[kind]?.() || new T.Group()));
  const shown = new Map();
  let frame = 0;

  function put(id, kind, x, y, z, yaw, pitch, roll) {
    if (OWN.has(kind)) return;
    let m = shown.get(id);
    if (!m) {
      m = { kind, root: pool.take(kind), frame };
      scene.add(m.root);
      shown.set(id, m);
    }
    m.frame = frame;
    m.root.position.set(x, y, z);
    m.root.rotation.set(pitch, yaw, roll, 'YXZ');
  }

  function drop(id, { kind, root }) {
    root.removeFromParent();
    pool.give(kind, root);
    shown.delete(id);
  }

  return {
    warm() {
      return Object.keys(MODELS).map((kind) => {
        const root = pool.take(kind);
        pool.give(kind, root);
        return root;
      });
    },
    bind() {
      for (const [id, m] of shown) drop(id, m);
    },
    update(stage) {
      const h = stage.hero;
      frame++;
      for (const s of stage.shots) {
        const spin = s.owner === 'pip' ? s.spin * 1.6 : 0;
        put(s.id, s.kind, s.x, s.y, s.z, atan2(s.vx, s.vz), s.kind === 'cube' ? spin : -asin(clamp01(s.vy / 22)), s.kind === 'rocket' ? s.spin : 0);
        if (s.owner === 'foe') fx.shadow(s.x, h.groundY > s.y - 4 ? min(s.y, h.groundY) : s.y - 0.8, s.z, 0.5, 0.3);
      }
      const c = h.carry;
      if (c && c.x !== undefined) put('carry', c.kind, c.x, c.y, c.z, h.yaw, 0, 0);
      for (const [id, m] of shown) if (m.frame !== frame) drop(id, m);
    },
  };
}
