// Chance that is the same every time, 0 to 1 from any number.
const { sin, floor, min, max } = Math;

export const hash = (n) => {
  const v = sin(n * 127.1 + 311.7) * 43758.5453;
  return v - floor(v);
};
export const clamp = (x, a = 0, b = 1) => max(a, min(b, x));
