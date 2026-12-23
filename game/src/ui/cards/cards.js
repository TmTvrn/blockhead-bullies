// Everything that announces something while you play: places, acts, rounds,
// villains. `reel` does the lettering of the trailer with the same paper.
import { makeShelf } from '../kit/shelf.js';
import { sharpen } from '../kit/window.js';
import { LEAST, lowLane, placeSpot } from './lanes.js';
import { makeReel } from './reel.js';
import { makeSlate } from './slate.js';
import { makeStrips } from './strip.js';

const eyebrow = /^(world|act)\b/i;

// "World 1 / Spring Valley" reads the same whichever way round it arrives.
export function cardLines({ title = '', sub = '', act }) {
  const flip = sub && eyebrow.test(title);
  return { main: flip ? sub : title, under: flip ? title : sub, act: !!(act || /^act\b/i.test(title)) };
}

export function makeCards({ board, plan, art, paper, animate, reduce, reeling, onPlay }) {
  const slate = makeSlate(board, reduce);
  // Only the cards in play grow on a phone. The trailer fills the screen anyway.
  const once = makeShelf(plan, () => sharpen(plan().u * (reeling() ? 1 : plan().g)));
  const strips = makeStrips({ slate, plan, once, animate });
  const reel = makeReel({ board, slate, strips, paper, plan, once, art, animate, reduce, onPlay });

  // Something is called out while he plays, between the corners if its letters
  // can be read from there.
  function call(main, sub, lane) {
    const S = plan();
    const least = LEAST.act;
    const fits = !S.tall && strips.letters(main, lane) >= least;
    strips.place(main, sub, { ...lane, least, ...(fits ? {} : { h: 84, ...lowLane(S, lane) }) });
  }

  return {
    reel, place: call,
    // A mode or an act begins.
    act(data, lane) {
      const c = cardLines(data);
      if (c.act) call(c.main, c.under, { ...lane, hold: 1700 });
      else strips.place(c.main, c.under, { ...placeSpot(plan()), least: LEAST.place, hold: 2600, low: true });
    },
    // Up while the camera goes round him, gone before he swings.
    async villain({ kind, title, sub }) {
      slate.wipe();
      await paper.villain({ who: kind, title, sub });
      slate.hold(null, 750, () => paper.tear());
    },
    clear() {
      slate.clear();
      reel.clear();
      paper.clear();
    },
  };
}
