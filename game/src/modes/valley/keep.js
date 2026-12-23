// King Vertex's fortress. The mouth is the gate, the tongue is the hall, and the
// ring is the inside of the crown.
const { sin, cos, PI } = Math;

export const KEEP = { x: 0, y: 80, z: -750 };
export const FORT = {
  x: 0, y: 80, z: -709, w: 36, h: 30, d: 36,
  tongue: { x: 0, y: 80, w: 9, from: -683, to: -709.5 },
  slot: { x: 0, z: -711.6, w: 4.6, d: 4.6, from: 80, to: 110 },
  crown: { y: 110, x: 0, z: -727, w: 36, d: 36, wall: 15 },
  box: { x: 0, y: 113.4, z: -743, w: 5.4, d: 3.6 },
};

// The way up goes round the building, so it is written round it: an angle from
// due south, a distance from the middle and a height above the shoulders.
export const polar = (deg, r, y = 0) => {
  const a = deg * PI / 180;
  return { x: KEEP.x + r * sin(a), y: KEEP.y + y, z: KEEP.z + r * cos(a), a };
};
// The same as an x and a z, for whoever walks there.
export const spot = (deg, r) => {
  const { x, z } = polar(deg, r);
  return [x, z];
};
