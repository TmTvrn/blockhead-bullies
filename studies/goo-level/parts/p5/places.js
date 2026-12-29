// The middle of the breathing room, and places counted from there.

const { sin, cos, PI } = Math;

export const X = 54;
export const Z = -140;
export const TOP = 61.4;

export function rad(d) {
  return (d * PI) / 180;
}

export function loc(x, y, z) {
  return [X + x, y, Z + z];
}

export function onWall(deg, r, y) {
  return [X + r * sin(rad(deg)), y, Z + r * cos(rad(deg))];
}

export const HUB = loc(5.8, 57, -12);
export const MIDDLE = loc(-11.5, 0, 9);
