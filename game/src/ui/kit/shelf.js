// Prints that are used again are kept for as long as the window keeps its
// shape. `board()` is that shape, `ready()` sees to the grain.
const MOST = 60;

export function makeShelf(board, ready) {
  const kept = new Map();
  let shape = null;
  return (key, make) => {
    const now = board();
    if (shape?.u !== now.u || shape.W !== now.W || shape.H !== now.H || kept.size > MOST) kept.clear();
    shape = now;
    if (!kept.has(key)) {
      ready();
      kept.set(key, make());
    }
    return kept.get(key);
  };
}
