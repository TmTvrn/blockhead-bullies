// The second slab on a spring, before Walker's hill: two thick boards side by side on one fat coil.
import { FAR_SLAB } from '../../layout.js';
import { slabOnSpring } from '../../kit/slab.js';
export const info = { id: 'far-slab', size: [4.3, 1.7, 2.4], triangles: 14000 };
export const make = (kit) => slabOnSpring(kit, FAR_SLAB, { boards: [['plank', 0, 0.655, 2], ['rose', 0.665, 1, 1]], bolts: [0.06, 0.58, 0.72, 0.95] });
