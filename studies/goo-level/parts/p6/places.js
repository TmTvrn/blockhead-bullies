// The big tank: its middle, its radius, and places round it, counted in degrees.

const { sin, cos, PI } = Math;

export const X = 0;
export const Z = -130;
export const R = 10;

export function rad(d) {
  return (d * PI) / 180;
}

export function at(deg, r, y) {
  return [X + r * sin(rad(deg)), y, Z + r * cos(rad(deg))];
}

export function xz(deg, r = 12.4) {
  return [X + r * sin(rad(deg)), Z + r * cos(rad(deg))];
}

// A ledge on the way up. Every one stands the same way from the wall.
export function step(k, deg, y, w = 4.4, o = {}) {
  return k.deck(at(deg, 12.4, y), w, 4.2, { yaw: rad(deg), depth: 0.8, skin: 'ledge', ...o });
}

// Where it is looked at from: always from outside, a little ahead of him, never through the tank.
export function view(k, deg, y, r = 5, o = {}) {
  return k.zone(at(deg, 12.4, y), r, { look: rad(deg - 14) + PI, pitch: 0.24, dist: 15, ...o });
}
