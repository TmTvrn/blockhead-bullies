// Paints every map of him while the page loads: shared/bake/bake.js with his own formulas. He keeps every map apart and fine.
import { makeBaker } from '../../shared/bake/bake.js';
import { SCARS } from '../../shared/bake/surface.js';
import { FIELDS, KINDS } from './fields.js';
const { warm: heat, bakeMaps: bake } = makeBaker({ FIELDS, KINDS, SCARS });
export const warm = (renderer) => heat(renderer, true);
export const bakeMaps = (renderer, toys, options) => bake(renderer, toys, { ...options, whole: true });
