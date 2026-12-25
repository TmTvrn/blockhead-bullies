// The materials of the winding road. Modellers only name them; they are made in studies/materials/ and nobody else edits this file.
// Wood grain runs along the x axis of a part (gold, leaf, trunk: upright on their sides). Build planks along x.
// For a plank that bends, give the geometry an attribute `way`: per point (metres along the plank, metres across it, 1).
//   plank  pale peach satin wood of the road       rose    the pinker planks            gold   yellow painted wood: side edges of planks and slabs
//   meadow sage-green painted wood of the hills     leaf    deeper green, turned: trees  trunk  raw turned wood: trunks and posts
//   brass  old cast brass: gears, studs, seats      spring  steel coils                  steel  bolts, axles
//   river  pale blue cast resin                     rim     clear plastic lip            clear  clear plastic
//   cloud  soft white                               hill    far, misty hills             black  dark metal, rubber     dark  holes and slots
import { WIND_UP, materials as make } from '../../materials/index.js';
export const KINDS = WIND_UP;
export const materials = (options) => make(KINDS, options);
