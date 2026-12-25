// The car canyon: where everything stands. Owner: the director. Metres. The picture's camera looks to -z and a little down.
// All measurements come from the rough draft (../canyon/place.js, ../canyon/track-path.js), read off the picture. The road climbs and banks.
import * as T from 'three';
import * as OLD from '../canyon/place.js';
import { inner, nearest, outer, pairs, top as oldTop } from '../canyon/track-path.js';
export const M = 0.35; // metres in one unit of the rough draft; the hero is about 1.2 m tall
export const SHOT = OLD.SHOT;
export const CAMERA = { eye: [0, SHOT.eye * M, 0], pitch: -SHOT.pitch, fov: (2 * Math.atan(512 / SHOT.f) * 180) / Math.PI, middle: [-0.5, 0.5, -4], far: 9 };
// The point under a pixel of the picture (1536 x 1024), `d` rough-draft units deep; and the point of the road under a pixel.
export const ray = (px, py, d) => OLD.ray(px, py, d).multiplyScalar(M).toArray();
export const spot = (px, py) => OLD.spot(px, py).multiplyScalar(M).toArray();
export const top = (x, z) => oldTop(x / M, z / M) * M; // height of the road
export const SUN = OLD.SUN.toArray();
const scaled = (c) => ({ n: c.n, long: c.long * M, points: c.points.map((p) => [p[0] * M, p[1] * M]), normal: c.normal, run: c.run.map((r) => r * M) });
// The lap: `outer` and `inner` are the feet of the two rails, closed lines { points [x, z], normal (towards the middle), run, n }.
export const OUTER = scaled(outer), INNER = scaled(inner.rail), PAIRS = pairs.map(([a, b]) => [a.map((v) => v * M), b.map((v) => v * M)]);
export const near = (line, side, x, z) => { const o = nearest(line === 'outer' ? outer : inner.rail, side, x / M, z / M); return { ...o, x: o.x * M, z: o.z * M, s: o.s * M, run: o.run * M }; };
const on = (x, z) => [x * M, top(x * M, z * M), z * M], P = (id, at, box, turn = 0, more = {}) => ({ id, team: 'Claude 1', at, box, turn, ...more }), ROOM = { origin: 'the origin of the room', room: true };
const CAR = { at: on(0.35, -7.7), turn: 0.62 }, TRUCK = { at: spot(430, 612), turn: 0.42 };
export const LAYOUT = [
  P('track', [0, 0, 0], [27, 4, 20], 0, ROOM),
  P('loop', [0, 0, 0], [40, 9, 25], 0, ROOM),
  P('racer', CAR.at, [1.15, 0.62, 1.75], CAR.turn, { origin: 'middle of the ground under it, looking to +z' }),
  P('truck', TRUCK.at, [1.2, 0.85, 1.6], TRUCK.turn, { origin: 'middle of the ground under it, looking to +z' }),
  P('roller', ray(136, 743, 8.55), [0.85, 0.95, 0.75], 0, { origin: 'middle of the drum', waits: true }),
  P('rock-wall', [0, 0, 0], [24, 20, 12], 0, ROOM),
  P('rock-nook', [0, 0, 0], [6, 8, 4], 0, ROOM),
  P('buttes', [0, 0, 0], [140, 30, 140], 0, ROOM),
  P('rock-kit', [-1.5, 0, 2], [3.6, 1.6, 1.2], 0, { waits: true }),
];
// Where the four stand. The hero sits in his car, Bomb in the bed of the truck.
export const CAST = {
  hero: { at: CAR.at, turn: CAR.turn, size: 0.72 },
  saw: { at: spot(165, 497), size: 0.62, turn: 0.35, time: 0.4 },
  bomb: { at: [TRUCK.at[0], TRUCK.at[1] + 0.42, TRUCK.at[2]], size: 0.6, turn: 0.3, time: 0.6 },
  walker: { at: spot(1010, 612), size: 0.8, turn: -0.1, time: 0.2 },
};
