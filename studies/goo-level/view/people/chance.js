// Chance that is the same every time.
const { sin, floor } = Math;

// 0 to 1 from any number
export const rnd = (n) => {
  const v = sin(n * 91.713 + 7.31) * 43758.5453;
  return v - floor(v);
};

// a number from a name
export const hash = (s) => {
  let h = 7;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 9973;
  return h;
};
