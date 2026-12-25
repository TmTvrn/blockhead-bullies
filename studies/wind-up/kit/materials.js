// The materials of the winding road. Modellers only name them. For now simple colors; the material artist is making the real ones,
// under the same names, so nothing in your part has to change.
//   plank  pale peach satin wood of the road       rose    the pinker planks            gold   yellow painted wood: side edges of planks and slabs
//   meadow sage-green painted wood of the hills     leaf    deeper green, turned: trees  trunk  raw turned wood: trunks and posts
//   brass  old cast brass: gears, studs, seats      spring  steel coils                  steel  bolts, axles
//   river  pale blue cast resin                     rim     clear plastic lip            clear  clear plastic
//   cloud  soft white                               hill    far, misty hills             black  dark metal, rubber     dark  holes and slots
import * as T from 'three';
const LOOK = { plank: ['#dfb88f', 0.4, 0, 0.5], rose: ['#c89a86', 0.4, 0, 0.5], gold: ['#e8b041', 0.42, 0, 0.5], meadow: ['#82935c', 0.55, 0, 0.3], leaf: ['#5c7c3c', 0.45, 0, 0.5], trunk: ['#c08a55', 0.6, 0, 0.1], brass: ['#b98a3e', 0.38, 1, 0], spring: ['#b8b2aa', 0.28, 1, 0], steel: ['#b9b6b8', 0.32, 1, 0], river: ['#4fb4dc', 0.08, 0, 1], rim: ['#dcecf4', 0.1, 0, 1, 0.35], clear: ['#dfe8f0', 0.08, 0, 1, 0.2], cloud: ['#ffffff', 0.9, 0, 0], hill: ['#8ca07e', 0.9, 0, 0], black: ['#17141b', 0.45, 0, 0.3], dark: ['#0b0907', 0.8, 0, 0] };
export const KINDS = Object.keys(LOOK);
export function materials() {
  return Object.fromEntries(Object.entries(LOOK).map(([k, [color, roughness, metalness, clearcoat, opacity]]) => { const m = new T.MeshPhysicalMaterial({ color, roughness, metalness, clearcoat, clearcoatRoughness: 0.12 }); if (opacity) Object.assign(m, { transparent: true, opacity, side: T.DoubleSide, depthWrite: false }); m.name = k; return [k, m]; }));
}
