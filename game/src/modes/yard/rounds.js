// Ten rounds in the yard, three lots of bullies in each.

const w = (kind, x, z, more) => ({ kind, x, z, ...more });
const two = { tier: 2 };
const three = { tier: 3 };

// One idea each, and somebody who can be used against his friends. `use` is
// what the yard adds, `keep` how many may be left when the next lot drops in.
export const ROUNDS = [
  { name: 'Warm-up', sub: 'Throw one at the others', waves: [
    [w('boing', -2, -4), w('boing', 2, -4)],
    [w('boing', -5, -2), w('boing', 0, -5), w('boing', 5, -2)],
    [w('bonk', 0, -4), w('boing', -3.4, -5), w('boing', 3.4, -5)],
  ] },
  { name: 'Short Fuse', sub: 'Bombs are for sharing', waves: [
    [w('bomb', 0, -2.4), w('boing', -3, -5), w('boing', 3, -5)],
    [w('bomb', -5, -1), w('bonk', 2, -5), w('boing', 0, -6), w('boing', 4.4, -5)],
    [w('bomb', -5, -2), w('bomb', 5, -2), w('bonk', -2, -6), w('bonk', 2, -6)],
  ] },
  { name: 'Table Saws', sub: 'They cut everybody', use: ['saws'], waves: [
    [w('saw', 0, -6), w('boing', -4, -2), w('boing', 4, -2)],
    [w('bonk', -5, -1.4, two), w('boing', 0, -6, two), w('boing', 3, -6, two), w('boing', 6, -1.4)],
    [w('saw', -6, -2, two), w('saw', 6, -2), w('bonk', 0, -6, two)],
  ] },
  { name: 'Big Mouth', sub: 'Clap his shout back', waves: [
    [w('oi', 0, -6), w('boing', -3, -4), w('boing', 3, -4)],
    [w('oi', -5, -6), w('bonk', -1, -5, two), w('bonk', 3, -4, two), w('boing', -4, -2, two)],
    [w('oi', -5, -5), w('oi', 5, -5), w('saw', 0, -6, two), w('boing', 0, -3, two)],
  ] },
  { name: 'Wrecking Party', sub: 'Punch the ball', use: ['mallet'], waves: [
    [w('conk', 0, -6.4), w('boing', -5, -3, two), w('boing', 5, -3, two)],
    [w('conk', -6, -5), w('bonk', -3, -6, two), w('bomb', 3, -6), w('boing', 6, -3, two)],
    [w('conk', -6, -5), w('conk', 6, -5), w('bonk', 0, -6.4, two), w('bomb', 3, -6)],
  ] },
  { name: 'Trapdoor', sub: 'Clap and the floor goes', use: ['trap'], waves: [
    [w('achoo', -1.1, 0, { trap: true, ...two }), w('achoo', 1.1, 0, { trap: true, ...two }), w('boing', 0, -3, two)],
    [w('achoo', 0, 0, { trap: true, ...two }), w('imp', -4, -4, { y: 3, ...two }), w('imp', 4, -4, { y: 3, ...two }), w('bonk', 0, -4, two)],
    [w('achoo', -1.1, 0, { trap: true, ...two }), w('achoo', 1.1, 0, { trap: true, ...two }), w('oi', 5, -3), w('boing', -5, -3, two)],
  ] },
  { name: 'Lost Property', sub: 'Pull the net over him', use: ['hook'], waves: [
    [w('yoink', 0, -5), w('boing', -4, -4, two), w('boing', 4, -4, two)],
    [w('yoink', -5, -5), w('bonk', 5, -5, two), w('bonk', 2, -6, two), w('boing', 0, -3, two)],
    [w('yoink', -5, -5), w('yoink', 5, -5), w('saw', 0, -6, two), w('achoo', 7, -3, two)],
  ] },
  { name: 'Timber', sub: 'He falls on anybody', use: ['gates'], waves: [
    [w('timber', 0, -3, two), w('boing', -3.4, -5, three), w('boing', 3.4, -5, three)],
    [w('blockade', -3, -5, two), w('timber', 3, -4, two), w('bomb', 0, -6, three)],
    [w('timber', -3, -4, three), w('timber', 3, -4, three), w('blockade', 0, -6.4, three), w('boing', 0, -1, three)],
  ] },
  { name: 'Night Shift', sub: 'Everybody in', use: ['hook'], waves: [
    [w('thud', 0, -2.4, { stays: true }), w('conk', -6, -5), w('oi', 6, -5), w('bonk', 0, -6, three)],
    [w('yoink', 5, -5), w('achoo', -7, -5, three), w('imp', 0, -6, { y: 3, ...three }), w('bomb', 4, -2, three)],
    [w('walker', 0, -6, three), w('boing', -6, -3, three), w('boing', 6, -3, three)],
  ] },
  { name: 'His Turn', sub: 'Mind the ropes', use: ['king'], waves: [
    [w('king', 0, 0, { arena: 8.4, view: { dist: 3.5, lift: 1.7 } }), w('queen', 0, -13.4, { y: 3, quiet: true, stays: true })],
  ] },
];
