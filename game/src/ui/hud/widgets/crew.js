// A rescue: one cage for everybody who is needed. They spring open one by one.
import { makeFriends } from '../../kit/friends.js';
import { hop } from '../../kit/motion.js';
import { during } from '../parts.js';

export const crew = during('rescue', ({ right, art, animate, cards, lane, seen }, { need }) => {
  const many = need > 7;
  const box = makeFriends(right, art, need, many ? 46 : 78, many ? 7 : need);
  box.style.cssText = `left:${-box.w - 24}px;top:190px`;
  let freed;
  let place;
  return {
    box,
    fits: (m) => m.need === need,
    update(m) {
      if (m.freed !== freed) {
        freed = m.freed;
        for (const s of box.set(freed)) hop(animate, s, 1.7);
        box.setAttribute('aria-label', `${freed} of ${need} Hums free`);
      }
      if (m.place === place) return;
      place = m.place;
      if (!place) return;
      // The first visit is announced as an act. After that a strip will do.
      if (seen.has(place)) cards.place(place, m.here ? `${m.home} of ${m.here} free` : '', { ...lane(), hold: 1500 });
      seen.add(place);
    },
  };
});
