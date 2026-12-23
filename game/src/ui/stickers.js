// Every character picture the interface uses, printed from the live models and
// kept. Heads and whole figures come from the portrait service. The two that
// belong to one screen only are framed here.
import * as T from 'three';
import { makeActor } from '../render/cast.js';
import { makePip } from '../render/rigs/pip.js';
import { makePortraits } from '../render/stage/portraits.js';
import { makePrinter } from './print.js';

const lens = (eye, at, fov, roll = 0) => {
  const c = new T.PerspectiveCamera(fov, 1, 0.05, 200);
  c.position.set(...eye);
  c.lookAt(...at);
  c.rotateZ(roll);
  return c;
};
const within = (o, parent) => {
  for (let n = o; n; n = n.parent) if (n === parent) return true;
  return false;
};

const kept = new WeakMap();

// One set per renderer, shared by the title, the HUD and the pages.
export function makeStickers(renderer) {
  if (kept.has(renderer)) return kept.get(renderer);
  const people = makePortraits(renderer);
  const { print } = makePrinter(renderer);
  const made = new Map();
  const once = (key, make) => {
    if (!made.has(key)) made.set(key, make());
    return made.get(key);
  };
  const SIZES = { page: [820, 'full'], card: [900, 'full'], full: [420, 'full'], face: [300, 'head'], thumb: [190, 'head'] };

  // Pip bursting through the title, his near fist apart so that it can move.
  const burst = () => once('burst', () => {
    const pip = makePip();
    const root = pip.portrait('lunge');
    const shot = { root, camera: lens([-0.25, 0.95, 3.5], [0, 0.82, 0], 45, -0.08), w: 1500, h: 1300, sun: [5, 6, 3.4] };
    const look = { shine: 1, cut: 0, pitch: 0.0105, outline: 0.0085, line: 0.0018 };
    const body = print({ ...shot, only: (o) => !within(o, pip.mitts[0]) }, look);
    const fist = print({ ...shot, only: (o) => within(o, pip.mitts[0]) }, look);
    pip.dispose();
    return { body, fist };
  });

  const api = {
    pip: (mood, size = 'face') => people.pip(mood, ...SIZES[size]),
    foe: (kind, mood = 'ready', size = 'face') => people.foe(kind, mood, ...SIZES[size]),
    burst,
    // The same fist, straight at the lens, for tearing through a page.
    fist: () => once('fist', () => {
      const pip = makePip();
      const root = pip.portrait('lunge');
      const m = pip.mitts[0];
      const at = m.getWorldPosition(new T.Vector3());
      const c = print({
        root, camera: lens([at.x * 0.6, at.y + 0.15, at.z + 2.6], [at.x, at.y, at.z], 26), w: 620, h: 620, sun: [-5, 6, 4], only: (o) => within(o, m),
      }, { shine: 1, cut: 0, pitch: 0.02, outline: 0.016, line: 0.004 });
      pip.dispose();
      return c;
    }),
    // The king in poster colours only: paper, amber, orange.
    wall: () => once('wall', () => {
      const king = makeActor('bruiser');
      for (let i = 0; i < 2; i++) king.pose({ time: i * 9, phase: 'idle', p: 0, yaw: 0, extra: { stage: true, crown: true } });
      return print({ root: king.root, camera: lens([0.7, 3.4, 4.3], [0.05, 3.55, 0], 36, 0.05), w: 1000, h: 1000, sun: [7, 6, 3] }, {
        outline: 0, cut: 0, pitch: 0.015, line: 0.003, tone: [0.1, 0.8], shade: 0xf58200, map: [0xffdf08, 0xffbc00, 0xffac00],
      });
    }),
  };
  kept.set(renderer, api);
  return api;
}
