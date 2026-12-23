// Where cards are put. One at a time: whatever was there makes room at once.
import { el } from '../kit/desk.js';

export function makeSlate(board, reduce) {
  const box = el('div', 'cards', board);
  box.setAttribute('aria-live', 'polite');
  let up = null;
  let timer = 0;

  // Off the wall it comes, and down.
  function fall(e) {
    if (reduce) return void e.remove();
    e.animate([
      { transform: 'none', opacity: 1 }, { transform: 'translate(-40px,60px) rotate(-9deg)', opacity: 1, offset: 0.4 }, { transform: 'translate(-160px,520px) rotate(-31deg)', opacity: 0 },
    ], { duration: 330, easing: 'ease-in', fill: 'forwards' }).onfinish = () => e.remove();
  }

  return {
    box,
    // `e` is up now, for so many milliseconds or until the next one. `leave`
    // is how it goes when its time is over.
    hold(e, ms, leave = fall) {
      up = e;
      if (ms) {
        timer = setTimeout(() => {
          if (up === e) up = null;
          leave(e);
        }, ms);
      }
      return e;
    },
    wipe(still) {
      clearTimeout(timer);
      const e = up;
      up = null;
      if (!e) return;
      if (still) e.remove();
      else fall(e);
    },
    clear() {
      clearTimeout(timer);
      up = null;
      box.replaceChildren();
    },
  };
}
