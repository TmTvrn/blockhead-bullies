// The materials of the goo room. Modellers only name them; they are made in studies/materials/ and nobody else edits this file.
//   violet  thick glossy purple plastic: collars, flanges, valve wheel      lilac  pale smoky plastic, a little see-through: melted lip, rims
//   floor   the dark, polished purple floor plates                          clear  clear plastic: tanks, tubes, domes (give it real thickness)
//   slime   glowing lime green slime                                        foam   porous orange foam
//   steel   screws, axles, bands        black  rubber and dark metal        dark   holes and slots
//   wall    dusty blue-gray plastic for the far hall, takes the mist
//   lamp    cool white light            amber  warm warning light           cream  off-white hard plastic
import { GOO_ROOM, materials as make } from '../../materials/index.js';
export const KINDS = GOO_ROOM;
export const materials = (options) => make(KINDS, { mirror: 0, ...options });
