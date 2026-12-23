// What is called out on a strip of paper while you play.
import { PINK } from '../../../print/ink.js';

const CALLS = {
  round(e, stage) {
    const r = stage?.rules?.round;
    return [r?.name || `Round ${e.power + 1}`, r?.sub, { hold: 1500 }];
  },
  roundClear: (e) => [e.kind === 'clean' ? 'Not a scratch' : 'Clear', '', { hold: 1300, fill: PINK }],
  gateOpen: () => ['Way open', '', { hold: 1600, fill: PINK }],
};

export function calls({ cards, lane }) {
  return {
    event(e, stage) {
      const call = CALLS[e.type]?.(e, stage);
      if (call) cards.place(call[0], call[1], { ...lane(), ...call[2] });
    },
  };
}
