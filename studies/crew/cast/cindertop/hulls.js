// The outermost corners of each piece in 386 directions, to know what touches the floor first. Taken once, while he stands as he was built.
import { PI, cos, sides, sin } from '../../../../game/src/actors/kit/curves.js';
import { WAYS, cornersOf, lowPoint } from '../../kit/hull.js';
import { placeIn } from '../../kit/joints.js';
import { HIP, MID } from './model.js';
import { V } from './numbers.js';

const SKIP = new Set(['cracks', 'face', 'rope']),
  PIECES = [
    'head',
    'body',
    'halfL',
    'halfR',
    'buckle',
    'point',
    'bladeA',
    'bladeB',
    'bladeC',
    'legL',
    'legR',
    'footL',
    'footR',
  ];
// corners: of a joint. shell, withBlade: of a half of his skirt with the buckle, with its blade. home: where a joint sits in its parent, rest: seen from the floor.
export function hullsOf({ root, joints: J }) {
  root.updateMatrixWorld(true);
  const of = (joint, more = []) => cornersOf(J, [joint, ...more], SKIP),
    corners = Object.fromEntries(PIECES.map((n) => [n, of(n)]));
  corners.kid = of('kid', ['kidL', 'kidR']);
  const shell = { halfL: of('halfL', ['buckle']), halfR: corners.halfR },
    withBlade = { halfL: of('halfL', ['bladeC']), halfR: of('halfR', ['bladeB']) };
  for (let i = 0; i < 12; i++) corners.head.push(V(0.86 * cos((i * PI) / 6), 4.05, 0.86 * sin((i * PI) / 6)));
  for (const e of sides)
    for (const d of WAYS) corners.body.push(V(e * HIP[0], HIP[1] - MID, 0).addScaledVector(d, 0.52));
  const rest = {},
    home = {};
  for (const n in corners) rest[n] = placeIn(J.all, J[n]);
  for (const n of ['body', 'head', 'skirt', ...Object.keys(corners)]) home[n] = J[n].position.clone();
  return { corners, shell, withBlade, rest, home };
}
// How far below its joint a piece reaches in this turn.
export const lowOf = ({ corners }, n, q, pts = corners[n]) => lowPoint(pts, q);
