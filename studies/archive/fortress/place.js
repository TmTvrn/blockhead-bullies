// The magnet fortress: the shared camera and layout. The camera stands at the hero's waist and looks up,
// which is why everything towers. Read off the holes and seams of the floor in the picture: horizon in row 795.
import * as T from 'three';

export const SHOT = { w: 1536, h: 1024, f: 1100, eye: 1.6, pitch: Math.atan((512 - 795) / 1100) };
const aim = (px, py) => {
  const x = (px - SHOT.w / 2) / SHOT.f,
    y = -(py - SHOT.h / 2) / SHOT.f,
    c = Math.cos(SHOT.pitch),
    s = Math.sin(SHOT.pitch);
  return new T.Vector3(x, y * c - s, -c - y * s);
};
// The point under a pixel of scene D, `d` into the picture. The camera sits at (0, 1.6, 0) and looks to -z.
export const ray = (px, py, d) => {
  const a = aim(px, py);
  return a.multiplyScalar(-d / a.z).add(new T.Vector3(0, SHOT.eye, 0));
};
// The point under a pixel at height y (above the camera for rows above 795, below it for rows below).
export const spot = (px, py, y = 0) => {
  const a = aim(px, py);
  return a.multiplyScalar((y - SHOT.eye) / a.y).add(new T.Vector3(0, SHOT.eye, 0));
};
export const TILES = 0.262; // turn of the floor's seams around y
export const EDGE = spot(768, 875).z; // where the floor ends and the mist begins
export const SAW_D = 27,
  BOMB_D = 24,
  WALL_D = 34;
// Tops one can stand on.
export const SAW_Y = ray(520, 706, SAW_D).y,
  BOMB_Y = ray(1240, 722, BOMB_D).y,
  WALL_Y = ray(1200, 342, WALL_D).y;
export const HOMES = { saw: ray(510, 706, SAW_D), bomb: ray(1298, 722, BOMB_D), walker: ray(1246, 342, WALL_D + 1) };
export const START = spot(232, 943);
export const MAGNET = ray(765, 275, 28);
