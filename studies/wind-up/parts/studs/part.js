// The domed brass studs that hold the road down, and the slotted steel bolts in its gold side.
import { BOLTS, STUDS } from '../../layout.js';
export const info = { id: 'studs', size: [13, 1, 19], triangles: 9000 };
export function make({ T, Board, at }) {
  const parts = [], b = new Board();
  // A thin washer rim with a shadow groove, then a low dome. It sits a hair deep in the wood.
  STUDS.forEach(([x, y, z, r], i) => b.turned([[r * 1.02, -0.012], [r * 1.02, 0.004, 0.4], [r * 0.97, 0.013, 1], [r * 0.89, 0.012, 0.3], [r * 0.86, 0.005], [r * 0.83, 0.014], [r * 0.7, r * 0.17], [r * 0.5, r * 0.25], [r * 0.26, r * 0.295], [0, r * 0.31]], 32, { at: at(x, y, z, 0.02 * Math.sin(i * 7), i * 2.4, 0.02 * Math.cos(i * 5)) }));
  parts.push(b.take('brass', 'studs'));
  const slots = new Board(), rims = new Board();
  BOLTS.forEach(({ at: [x, y, z], turn, radius: r }, i) => {
    const m = at(x, y, z, 0, turn, 0).multiply(at(0, 0, 0, Math.PI / 2, 0, 0)).multiply(at(0, 0, 0, 0, 0.4 + i * 1.9, 0));
    rims.turned([[r * 1.35, -0.02], [r * 1.35, 0.004, 0.6], [r * 1.24, 0.012, 1], [r * 1.04, 0.012]], 28, { at: m });
    b.turned([[r, 0], [r, 0.014, 0.5], [r * 0.86, 0.027, 1], [r * 0.5, 0.035], [0, 0.037]], 28, { at: m });
    slots.box(0, 0.0365, 0, r * 1.5, 0.004, r * 0.22, { bevel: 0.001, at: m });
  });
  parts.push(b.take('steel', 'bolts'), rims.take('brass', 'cups'), slots.take('dark', 'slots'));
  return { parts };
}
