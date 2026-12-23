// How paper moves. Animations are extra: without motion things are simply
// where they belong.
export const SLAM = 'cubic-bezier(.2,1.5,.35,1)';
export const DROP = 'cubic-bezier(.1,.9,.2,1)';

export const mover = (reduce) => (e, frames, options) => (reduce || !e ? null : e.animate(frames, { fill: 'backwards', ...options }));

// Runs `fn` when a move is over, or at once where nothing moved.
export function after(move, fn) {
  if (move) move.onfinish = fn;
  else fn();
}

export const jolt = (animate, e, n = 12, ms = 260) => animate(e, [0, -n, n * 0.8, -n * 0.5, n * 0.3, 0].map((d) => ({ transform: `translate(${d}px,${d * 0.4}px) rotate(${d * 0.4}deg)` })), { duration: ms });
export const hop = (animate, e, k = 1.3) => animate(e, [{ transform: 'none' }, { transform: `scale(${k}) rotate(-5deg)`, offset: 0.3 }, { transform: 'none' }], { duration: 230, easing: 'ease-out' });
