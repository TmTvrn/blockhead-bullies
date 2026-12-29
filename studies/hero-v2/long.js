// Math.hypot to the last bit, for places that ask thousands of times. The browser's own takes any number of numbers, so each call makes a list and
// puts every number into an object of its own; written out for two and three it costs no memory and a fraction of the time.
const { abs, sqrt } = Math;

export function long2(x, y) {
  x = abs(x);
  y = abs(y);
  const most = x > y ? x : y;
  if (most === 0) return 0;
  x /= most;
  y /= most;
  return sqrt(x * x + y * y) * most;
}

export function long3(x, y, z) {
  x = abs(x);
  y = abs(y);
  z = abs(z);
  let most = x > y ? x : y;
  if (z > most) most = z;
  if (most === 0) return 0;
  x /= most;
  y /= most;
  z /= most;
  // Added up as the browser does it: what the first sum loses to rounding is given back to the second.
  const a = x * x,
    b = y * y,
    two = a + b;
  return sqrt(two + (z * z - (two - a - b))) * most;
}
