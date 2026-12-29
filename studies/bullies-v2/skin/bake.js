// Paints every map of a bully while the page loads: shared/bake/bake.js with the formulas of fields.js.
import { makeBaker } from '../../shared/bake/bake.js';
import { SCARS } from '../../shared/bake/surface.js';
import { FIELDS, KINDS } from './fields.js';
export { freeBake, skySheet } from '../../shared/bake/bake.js';
export const { baking } = makeBaker({ FIELDS, KINDS, SCARS });
