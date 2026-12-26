// 1. The drip. A quiet ledge, one gap, one sponge. The great tank stands at the far end: that is where all of this goes.
export default function (k) {
  k.part('p1', 'The drip');
  k.pool({ x: 0, z: -4, w: 70, d: 48, y: 26, deep: 12, over: 60 });
  k.round([0, 30, 0], 6.5, { depth: 5 });
  k.check('The drip', [0, 30, 1.5], k.N, 4);
  k.zone([0, 30, -4], 10, { look: k.N, pitch: 0.3, dist: 14, lift: 1.2 });
  k.trail([0, 30, -4], [0, 30, -12], 5, 0.9);
  k.deck([0, 30, -14.5], 9, 9, { depth: 6 });
  k.sponge([0, 30, -16.6], [1.5], { kind: 'bale', dry: 1.1, spring: 5.4 });
  k.trail([0, 32.4, -17], [0, 36, -20], 4);
  k.route({ run: [0, -4] }, { jump: [0, -13] }, { jump: [0, -16.6], bounce: true }, { fly: [0, -21.5] });
}
