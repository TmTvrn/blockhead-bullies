// A rescue: one cage for everybody who is needed. They spring open one by one.
import { makeFriends } from '../../kit/friends.js';
import { put } from '../../kit/desk.js';
import { hop } from '../../kit/motion.js';
import { during, ribbon } from '../parts.js';
import { ROW, cagesOf, spotsOf } from '../taken.js';

export const crew = during('rescue', ({ S, touch, corner, art, animate, cards, lane, seen }, { need }) => {
  const { size, w, h } = cagesOf(S, need);
  const box = corner(spotsOf(S, touch, 'rescue', need).cages);
  box.classList.add('gathered');
  put(ribbon(w + 24, h + 20, [[14, 0], [w + 24, -6], [w + 18, h + 20], [0, h + 14]], 64), -14, -12, box, { rot: -0.6, z: 0 });
  const friends = makeFriends(box, art, need, size, ROW);
  let freed;
  let place;
  return {
    box,
    fits: (m) => m.need === need,
    update(m) {
      if (m.freed !== freed) {
        freed = m.freed;
        for (const s of friends.set(freed)) hop(animate, s, 1.7);
        friends.setAttribute('aria-label', `${freed} of ${need} Hums free`);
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
