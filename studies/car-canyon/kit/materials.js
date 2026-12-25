// The materials of the car canyon. Parts only name them; they are made in studies/materials/cast.js.
//   track   orange plastic of the road (with `way`: grain along the road)   rail  orange plastic of rails, loop    clip  lighter, glowing orange of the clips
//   silver  pearly old enamel of the racer, chipped to dark metal    stripe  black enamel    red, blue  die-cast enamel of the truck
//   chrome  brushed turned steel (drums, hubs)    worn   old chrome with grime and rust (bumper, grille, arches)    iron  gray cast metal (brackets, axles)
//   rubber  tires, with dust     teal  painted cast blocks    rock  bare gray cast blocks    haze  far buttes    glass  warm headlight
//   steel   bolts, springs       black  dark plastic, seat    dark   holes and slots
import * as T from 'three';
import * as make from '../../materials/index.js';
const PLAIN = { track: '#d8480c', rail: '#e4560f', clip: '#ff8420', silver: '#c9c2c4', stripe: '#151418', red: '#b3140f', blue: '#1f3f9c', chrome: '#c8c8cc', worn: '#8d8378', iron: '#77757a', rubber: '#1b1a1c', teal: '#1f6f6c', rock: '#7b777c', haze: '#a08078', glass: '#ffe2a0' };
export const KINDS = [...Object.keys(PLAIN), 'steel', 'black', 'dark'];
// A kind that is not made yet shows as plain color, so that nobody has to wait.
export function materials(options) {
  const ready = KINDS.filter((k) => make.KINDS.includes(k)), all = make.materials(ready, options);
  for (const k of KINDS) all[k] ??= new T.MeshStandardMaterial({ name: k, color: PLAIN[k], roughness: 0.4, metalness: ['chrome', 'worn', 'iron'].includes(k) ? 0.8 : 0 });
  return all;
}
