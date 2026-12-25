// The example every modeller copies: a big flat screw that holds the floor plates down, sunk in a violet washer.
// Reference: the screw left of the hole in the picture.
export const info = { id: 'floor-screw', size: [0.42, 0.08, 0.42], triangles: 1200 };
export function make({ Board, screw }) {
  const parts = [], b = new Board();
  // Washer: from the inside up over a rolled rim and down to the floor. The third number marks worn edges.
  b.turned([[0, 0], [0.21, 0], [0.21, 0.018, 0.6], [0.195, 0.032, 1], [0.165, 0.036, 0.8], [0.15, 0.024], [0, 0.022]], 40);
  parts.push(b.take('violet', 'washer'));
  screw(parts, 0, 0.022, 0, 0.135);
  return { parts };
}
