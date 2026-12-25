// The far hill that carries the high road and Walker, with the niche of the fourth gear, and the smaller hills between.
import { GEARS, HILLS } from '../../layout.js';
import { hillside } from '../../kit/hills.js';
export const info = { id: 'walker-hill', size: [36, 5.5, 20], triangles: 26000 };
export const make = (kit) => ({ parts: hillside(kit, HILLS.walker, [GEARS[3]], { fine: (k) => (k ? [64, 16] : [112, 34]) }) });
