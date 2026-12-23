// Every character picture the interface uses, printed from the live models. Each
// is made when somebody first asks for it, and kept. Heads and whole figures
// are framed in portraits.js, the few that belong to one screen only here.
import * as T from 'three';
import { makeActor } from '../actors/cast.js';
import { BREEDS } from '../actors/natives/breeds.js';
import { Hum } from '../actors/natives/hum.js';
import { Soup } from '../actors/natives/soup.js';
import { makePip } from '../actors/pip/pip.js';
import { makePortraits } from './portraits.js';
import { makePrinter } from './printer.js';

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

// A machine that is all chain and girder is known by who drives it.
const DRIVER = { crane: 'nut' };

// How many pixels, and how much of him.
const SIZES = { page: [820, 'full'], card: [900, 'full'], face: [300, 'head'], thumb: [190, 'head'], hint: [250] };
const LUNGE = { shine: 1, cut: 0, pitch: 0.0105, outline: 0.0085, line: 0.0018 };
const TRIBES = Object.keys(BREEDS).filter((k) => k !== 'oom');

// Pip bursting through the title, his near fist apart so that it can move.
function printBurst(print, pip) {
  const root = pip.portrait('lunge');
  const near = pip.mitts[0];
  const shot = { root, camera: lens([-0.25, 0.95, 3.5], [0, 0.82, 0], 45, -0.08), w: 1800, h: 1300, sun: [5, 6, 3.4] };
  const fist = print({ ...shot, only: (o) => within(o, near) }, LUNGE);
  // His sleeve goes with the hand, and only the rig knows where that ends.
  near.visible = false;
  pip.sync();
  const body = print(shot, LUNGE);
  near.visible = true;
  pip.sync();
  return { body, fist };
}

// The same fist, straight at the lens, for tearing through a page.
function printFist(print, pip) {
  const root = pip.portrait('lunge');
  const [near] = pip.mitts;
  const at = near.getWorldPosition(new T.Vector3());
  return print({
    root, camera: lens([at.x * 0.6, at.y + 0.15, at.z + 2.6], [at.x, at.y, at.z], 26), w: 620, h: 620, sun: [-5, 6, 4], only: (o) => within(o, near),
  }, { shine: 1, cut: 0, pitch: 0.02, outline: 0.016, line: 0.004 });
}

// One of the natives, singing.
function printHum(print, breed) {
  const soup = new Soup(6000, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }));
  const one = new Hum(breed);
  for (let n = 0; n < 2; n++) {
    soup.begin();
    one.draw(soup, { x: 0, y: 0, z: 0, yaw: 0.25, mood: 'joy' }, 0.4 + n, 1);
  }
  for (const a of soup.parts) a.needsUpdate = true;
  soup.mesh.geometry.setDrawRange(0, soup.i);
  const { k } = one;
  const c = print({ root: soup.mesh, camera: lens([0.4, k.h * 1.9 + 0.3, 5], [0, k.h * 1.75, 0], 23), w: 200, h: 200, sun: [-4, 6, 5] }, { shade: 0x8a3a24 });
  soup.mesh.geometry.dispose();
  return c;
}

// The king in poster colours only: paper, amber, orange.
function printWall(print) {
  const king = makeActor('king');
  for (const time of [0, 9]) king.pose({ time, phase: 'idle', p: 0, yaw: 0, extra: {} });
  return print({ root: king.root, camera: lens([0.7, 3.4, 4.3], [0.05, 3.55, 0], 36, 0.05), w: 1000, h: 1000, sun: [7, 6, 3] }, {
    outline: 0, cut: 0, pitch: 0.015, line: 0.003, tone: [0.1, 0.8], shade: 0xf58200, map: [0xffdf08, 0xffbc00, 0xffac00],
  });
}

const kept = new WeakMap();

// One set per renderer, shared by the title, the HUD and the pages.
export function makeStickers(renderer) {
  if (kept.has(renderer)) return kept.get(renderer);
  const print = makePrinter(renderer);
  let me = null;
  const pip = () => (me ??= makePip());
  const people = makePortraits(print, pip);
  const made = new Map();
  const once = (key, make) => {
    if (!made.has(key)) made.set(key, make());
    return made.get(key);
  };
  const api = {
    pip: (mood, size) => once(`pip ${mood} ${size}`, () => people.pip(mood, ...SIZES[size])),
    foe: (kind, mood, size) => once(`${kind} ${mood} ${size}`, () => people.foe(DRIVER[kind] || kind, mood, ...SIZES[size])),
    burst: () => once('burst', () => printBurst(print, pip())),
    fist: () => once('fist', () => printFist(print, pip())),
    // One of each tribe. Never the same one twice running.
    hum: (i) => once(`hum ${i % 5}`, () => printHum(print, TRIBES[i % 5])),
    wall: () => once('wall', () => printWall(print)),
    // Where his crown sits in the picture of him winning, in shares of its
    // height from the middle, and how far his head is tipped.
    crown: [-0.035, -0.205, -6],
  };
  kept.set(renderer, api);
  return api;
}
