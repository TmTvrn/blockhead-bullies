// The walker as he is in studies/bullies-v2/walker, and what he needs to survive: racks one can knock off, and for later two bars where they were, with a swing on each.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeModel as original } from '../../../bullies-v2/walker/model.js';
import { FIRST } from '../../kit/fight.js';
import { hanging } from '../../kit/first.js';
import { RACK } from '../../../bullies-v2/walker/frame.js';
import { at } from '../../../bullies-v2/kit/solid.js';
import { cable, loose, strands, strap, stump } from '../../kit/broken.js';
export * from '../../../bullies-v2/walker/frame.js';
export const LONG = 2.75, SIZE = 1.95, BAR = 4.15; // how far the straps hang (before SIZE), how much bigger his guests are than Saw's, where a swing hangs
export function makeModel() {
  const m = original(), guests = hanging(2, LONG), bars = new T.Mesh(mergeGeometries([-1, 1].map((d) => new T.BoxGeometry(2.9, 0.34, 0.34).translate(d * 3.1, RACK[1], 0))), new T.MeshPhysicalMaterial({ color: '#b9b4ae', metalness: 1, roughness: 0.32 }));
  bars.castShadow = bars.receiveShadow = true; bars.visible = false; m.nodes.push({ name: 'later', parent: 'head', at: [0, 0, 0] }, { name: 'swings', at: [0, 0, 0] }); m.parts.push({ node: 'later', mesh: bars, name: 'swing bars' }, { node: 'swings', mesh: guests, name: 'little ones' });
  // Where a rack was: the end of the axle, two brackets the weight has bent, a cable without a rocket and a screw that is thinking about it.
  for (const [n, d] of [['L', 1], ['R', -1]]) stump(m, { after: 'rack' + n, parent: 'head', at: [d * (RACK[0] - 0.12), RACK[1], 0], turn: [0, 0, (-d * Math.PI) / 2] }, (b, take) => {
    b.box(0, 0.05, 0, 1.5, 0.12, 1.25, { bevel: 0.035 }); take('black', 'bare seat');
    strap(b, [[0.1, -0.44], [0.62, -0.40], [0.86, -0.12], [0.82, 0.2]], 0.42, 0.09, { x: d * 0.42 }); strap(b, [[0.1, 0.40], [0.5, 0.46], [0.94, 0.86]], 0.42, 0.09, { x: -d * 0.34, tear: 0.16 }); b.turned([[0.2, 0.1], [0.2, 0.34, 1], [0.13, 0.38, 1], [0, 0.38]], 14); take('steel', 'bent brackets');
    const w = [[d * 0.1, 0.1, -0.1], [d * 0.05, 0.55, -0.05], [-d * 0.35, 0.8, 0.05], [-d * 0.85, 0.72, 0.1]]; cable(b, w, 0.075); take('blue', 'cable'); strands(b, w, 0.075); take('brass', 'strands');
    loose(b, at(-d * 0.52, 0.1, -0.36, 0.35, 0, 0.3), 0.13); take('steel', 'loose screw');
  });
  return { ...m, ...FIRST.walker, guests, bars };
}
