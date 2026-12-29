// Saw as he is in studies/bullies-v2/saw, and what he needs to survive: places to hit, and the little ones who ride on his wheels later (hidden till then).
import { makeModel as original } from '../../../bullies-v2/saw/model.js';
import { FIRST } from '../../kit/fight.js';
import { hanging } from '../../kit/first.js';
export * from '../../../bullies-v2/saw/model.js';
export const LONG = 1.0,
  RIDERS = 4;
export function makeModel() {
  const m = original(),
    riders = hanging(RIDERS, LONG);
  m.nodes.push({ name: 'riders', parent: 'body', at: [0, 0, 0] });
  m.parts.push({ node: 'riders', mesh: riders, name: 'little ones' });
  return { ...m, ...FIRST.saw, riders };
}
