// Saw's platform: a thick board with golden sides on a fat steel coil in a stepped brass seat. It bobs slowly.
import { SLAB } from '../../layout.js';
import { slabOnSpring } from '../../kit/slab.js';
export const info = { id: 'spring-slab', size: [2.7, 1.4, 2.2], triangles: 16000 };
export const make = (kit) => slabOnSpring(kit, SLAB, { boards: [['plank', 0, 1, 3]], bolts: [0.07, 0.93], turns: 3.6, wire: 0.05, sink: 0.2, bob: 0.7, border: 0.06 });
