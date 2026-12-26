// The walker as he is in studies/bullies-v2/walker, and what he needs to survive: racks one can knock off, and for later two bars where they were, with a swing on each.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeModel as original } from '../../../bullies-v2/walker/model.js';
import { FIRST } from '../../kit/fight.js';
import { hanging } from '../../kit/first.js';
import { RACK } from '../../../bullies-v2/walker/frame.js';
export * from '../../../bullies-v2/walker/frame.js';
export const LONG = 2.75, SIZE = 1.95, BAR = 4.15; // how far the straps hang (before SIZE), how much bigger his guests are than Saw's, where a swing hangs
export function makeModel() {
  const m = original(), guests = hanging(2, LONG), bars = new T.Mesh(mergeGeometries([-1, 1].map((d) => new T.BoxGeometry(2.9, 0.34, 0.34).translate(d * 3.1, RACK[1], 0))), new T.MeshPhysicalMaterial({ color: '#b9b4ae', metalness: 1, roughness: 0.32 }));
  bars.castShadow = bars.receiveShadow = true; bars.visible = false; m.nodes.push({ name: 'later', parent: 'head', at: [0, 0, 0] }, { name: 'swings', at: [0, 0, 0] }); m.parts.push({ node: 'later', mesh: bars, name: 'swing bars' }, { node: 'swings', mesh: guests, name: 'little ones' });
  return { ...m, ...FIRST.walker, guests, bars };
}
