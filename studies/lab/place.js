// The slime lab: the shared camera, the layout, and the pieces put together.
import * as T from 'three';

// Found by laying a grid over the picture until it lay on the painted floor: the horizon runs through
// row 450, and the tiles are turned by TILES (their long seams fall to the right).
export const SHOT = { w: 1536, h: 1024, f: 1100, eye: 3.4, pitch: Math.atan(62 / 1100) };
export const TILES = 0.28;
const aim = (px, py) => {
  const x = (px - SHOT.w / 2) / SHOT.f,
    y = -(py - SHOT.h / 2) / SHOT.f,
    c = Math.cos(SHOT.pitch),
    s = Math.sin(SHOT.pitch);
  return new T.Vector3(x, y * c - s, -c - y * s);
};
// The point under a pixel of scene B at height y, or at a distance d into the picture.
export const spot = (px, py, y = 0) => {
  const a = aim(px, py);
  return a.multiplyScalar((y - SHOT.eye) / a.y).add(new T.Vector3(0, SHOT.eye, 0));
};
export const ray = (px, py, d) => {
  const a = aim(px, py);
  return a.multiplyScalar(-d / a.z).add(new T.Vector3(0, SHOT.eye, 0));
};

// ---- the layout everybody builds to. The floor is y 0, the camera sits at (0, 3.4, 0) looking to -z.
export const SLIME = -2.3; // surface of the big pool
// The rim of the hole, from above, read off the picture; it closes behind the right edge of the view.
export const HOLE = [[700, 925], [655, 850], [700, 795], [830, 760], [960, 738], [1090, 700], [1230, 682], [1400, 690], [1536, 712], [1700, 760], [1850, 860], [1800, 1010], [1500, 1090], [1100, 1060], [850, 985]].map(([x, y]) => {
  const p = spot(x, y);
  return [p.x, p.z];
});
export const PUDDLES = [
  { ...flat(235, 690), rx: 3.4, rz: 1.5 }, // around Saw
  { ...flat(860, 695), rx: 1.7, rz: 0.8 }, // behind Bomb, runs into the hole
];
function flat(px, py) {
  const p = spot(px, py);
  return { x: p.x, z: p.z };
}
export const FALL = { top: ray(300, 60, 17), foot: ray(345, 345, 17), wide: 1.1 }; // slime pouring out of the big pipe
export const HOMES = { saw: spot(232, 690), bomb: spot(1030, 705), walker: spot(1300, 590) };
export const START = spot(640, 800);
