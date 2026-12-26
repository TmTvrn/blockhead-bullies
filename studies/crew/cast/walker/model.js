// The walker as he is in studies/bullies-v2/walker, and what he needs to survive: racks one can knock off, and for later two bars where they were, with a swing on each.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeModel as original } from '../../../bullies-v2/walker/model.js';
import { FIRST } from '../../kit/fight.js';
import { hanging } from '../../kit/first.js';
import { RACK } from '../../../bullies-v2/walker/frame.js';
import { Board, at } from '../../../bullies-v2/kit/solid.js';
import { cable, loose, facing, strands, strap, stump } from '../../kit/broken.js';
export * from '../../../bullies-v2/walker/frame.js';
export const LONG = 2.75, SIZE = 1.95, BAR = 4.15; // how far the straps hang (before SIZE), how much bigger his guests are than Saw's, where a swing hangs
export function makeModel() {
  const m = original(), guests = hanging(2, LONG), bars = new T.Mesh(mergeGeometries([-1, 1].map((d) => new T.BoxGeometry(2.9, 0.34, 0.34).translate(d * 3.1, RACK[1], 0))), new T.MeshPhysicalMaterial({ color: '#b9b4ae', metalness: 1, roughness: 0.32 }));
  bars.castShadow = bars.receiveShadow = true; bars.visible = false; m.nodes.push({ name: 'later', parent: 'head', at: [0, 0, 0] }, { name: 'swings', at: [0, 0, 0] }); m.parts.push({ node: 'later', mesh: bars, name: 'swing bars' }, { node: 'swings', mesh: guests, name: 'little ones' });
  // The brass nut that holds a rack on its axle: a washer over both housings and six sides to hit.
  for (const [n, d] of [['L', 1], ['R', -1]]) { const b = new Board(), way = at(0, 0, -0.1, 0, 0, (-d * Math.PI) / 2); b.turned([[0, 2.0], [0.82, 2.0, 1], [0.82, 2.14, 1], [0, 2.14]], 12, { at: way }); b.turned([[0.62, 2.1], [0.62, 2.5, 1], [0.5, 2.6, 1], [0, 2.6]], 6, { at: way }); m.parts.push(b.take('rack' + n, 'brass', 'nut of the rack')); }
  // Where a rack was: the end of the axle, two brackets the weight has bent, a cable without a rocket and a screw that is thinking about it.
  for (const [n, d] of [['L', 1], ['R', -1]]) stump(m, { after: 'rack' + n, parent: 'head', at: [d * (RACK[0] - 0.14), RACK[1], 0], turn: facing([d, 0, 0]) }, (b, take) => {
    b.box(0, 0.04, 0, 1.3, 0.12, 1.75, { bevel: 0.035 }); take('black', 'bare seat');
    strap(b, [[0.08, -0.62], [0.72, -0.60], [1.02, -0.42], [1.16, -0.02]], 0.8, 0.11, { tear: 0.1 }); strap(b, [[0.08, 0.60], [0.52, 0.62], [0.8, 0.98]], 0.8, 0.11, { tear: 0.16 }); take('steel', 'bent brackets');
    b.turned([[0.24, 0.06], [0.24, 0.42, 1], [0.17, 0.48, 1], [0, 0.48]], 16); take('chrome', 'end of the axle');
    const w = [[0.3 * d, 0.1, 0.25], [0.34 * d, 0.5, 0.2], [0.42 * d, 0.62, 0.7], [0.4 * d, 0.5, 1.3]]; cable(b, w, 0.085); take('blue', 'cable'); strands(b, w, 0.085); take('brass', 'strands');
    loose(b, at(-0.42 * d, 0.1, 0.12, 0.4, 0, 0.25 * d), 0.15); take('steel', 'loose screw');
  });
  return { ...m, ...FIRST.walker, guests, bars };
}
