// What to hit on him, in his own word, where his card does not speak of brass. A short CARD.hit goes before all of it.
const WORD = {
  saw: 'the hubs',
  bomb: 'the foot of his fuse',
  walker: 'the axles of his racks',
  boxer: 'the big nut',
  bubbler: 'the collar',
  dredger: 'the eye of the hook',
  foldfrost: 'the steel latch',
  jugglers: 'the snap hook',
  piledriver: 'the yellow pin',
  pincers: 'the bayonet pins',
  potter: 'the steel pin',
  punchy: 'the steel latch',
  roller: 'the steel pins',
  slinger: 'the wind-up key',
  squeezer: 'the press lock',
  swingball: 'the cross pin',
};
// `own`: words of one page that go before these.
export const hitWord = (id, CARD, own = {}) =>
  CARD.hit ?? own[id] ?? WORD[id] ?? (/brass/i.test(CARD.tool) ? 'the brass' : 'the ring');
