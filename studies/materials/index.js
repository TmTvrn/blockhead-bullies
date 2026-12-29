// Every surface of the toy world, by formula. Owner: the material artist. See materials/bench.js for what each looks like.
//   import { materials, clock, GOO_ROOM, WIND_UP } from '../materials/index.js';
//   const mats = materials(WIND_UP);                       { plank: MeshPhysicalMaterial, ... }
//   const mats = materials(['slime'], { low: true });      smaller tiles and no fine layer, for weak phones
//   const mats = materials(GOO_ROOM, { mirror: 0 });      the floor at height 0 mirrors the room, small and blurred (one more pass a frame)
//   clock.value = seconds;                                 lets slime and river drift; leave it alone and they stand still
//   mesh.userData.seed = 3;                                a twin gets other marks. Instanced twins do by themselves.
//   mats.plank.userData.look.uLight.value.set('#...')      tune a color while the page runs
// Geometry gives position, normal and `edge` (0..1 on bevels). Patterns live in the space of the part, in metres.
// On `river`, `edge` says how near a bank is: 1 at the bank, falling to 0 within about half a metre.
import { shared as begin } from './base.js';
import { CAST } from './cast.js';
import { GOO } from './goo.js';
import { METAL } from './metal.js';
import { mirror as makeMirror } from './mirror.js';
import { PLASTIC } from './plastic.js';
import { ROAD } from './road.js';
import { SOFT } from './soft.js';
import { STONE } from './stone.js';
import { WOOD } from './wood.js';
export { clock, see } from './base.js';
const ALL = { ...PLASTIC, ...GOO, ...SOFT, ...METAL, ...WOOD, ...CAST, ...ROAD, ...STONE };
export const GOO_ROOM = [
  'violet',
  'lilac',
  'floor',
  'clear',
  'slime',
  'foam',
  'wall',
  'steel',
  'black',
  'dark',
  'lamp',
  'amber',
  'cream',
];
export const WIND_UP = [
  'plank',
  'rose',
  'gold',
  'meadow',
  'leaf',
  'trunk',
  'brass',
  'spring',
  'river',
  'rim',
  'cloud',
  'hill',
  'clear',
  'steel',
  'black',
  'dark',
];
export const CAR_CANYON = [
  'track',
  'rail',
  'clip',
  'plum',
  'terracotta',
  'sandstone',
  'apricot',
  'cliff',
  'bronze',
  'iron',
  'chrome',
  'chute',
  'magenta',
  'stripe',
  'chalk',
  'worn',
  'leather',
  'fin',
  'rubber',
  'whitewall',
  'glass',
  'red',
  'blue',
  'ball',
  'steel',
  'black',
  'dark',
];
export const KINDS = Object.keys(ALL);
const both = {}; // the tiles are drawn once per page, however many sets of materials there are
export function materials(names = KINDS, { low = false, mirror = null } = {}) {
  const s = { ...(both[low] ??= begin(low)), mirror: mirror === null || low ? null : makeMirror(mirror), floors: [] };
  const all = Object.fromEntries(
    names.map((name) => {
      if (!ALL[name]) throw new Error(`no material called ${name}`);
      return [name, ALL[name](s)];
    }),
  );
  if (all.floor) s.floors.push(all.floor);
  return all;
}
