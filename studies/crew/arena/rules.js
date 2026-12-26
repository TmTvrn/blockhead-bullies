// What cannot be measured from a bully's files and is the game's own decision. Everything else comes from crew.json (made by tools/facts.mjs) and from what his body and his effects really do.
// Keys: name of the bully, then the clip. All in metres and seconds.
//   dash    he is moved forward at this speed (m/s) while he strikes: his clip plays on the spot     len    how far at most
//   from    the distance at which he likes to begin                          at     [x, z] where the blow lands, if crew.json cannot see it      t, r   when (seconds of the clip) and how wide
//   shots   real rockets leave me.mouth(i) at these seconds: caught with a clap they can be thrown back
//   chase   while he winds up he runs after the hero at this speed      spill   [t, x, z, r] slime, steam: from that second of the clip whoever stands on the floor there is hurt
//   core    blows on the face until he bursts (5)
//   skip    never in a fight
export const RULES = {
  saw: { 'Charge!': { dash: 15.5, len: 12, from: 7, near: 3.2 } },
  walker: { 'Stomp and rockets!': { from: 6.5, near: 3.5, shots: 'sparks' } },
  bomb: { 'Short fuse!': { chase: 2.7, from: 4.5, near: 2.2, boom: 2.5 }, Leap: { boom: 2.5 } },
  geyser: { 'Boil over': { spill: [4.05, 0, 0, 2.7], from: 2.2, near: 1.3 } },
  slinger: { core: 5, 'Fire!': { marks: [[3.98, 0.82, 2.41, 0.75]] } },
};
export const HERO = { tall: 1.45, wide: 0.5 };
// How many blows a tool takes here. On his own floor he is the whole evening: two or three rounds, not one lucky pair of fists.
export const blows = (mount, count, foes = 1) =>
  foes > 1
    ? Math.min(3, Math.max(mount.hits ?? 2, count === 1 ? 3 : 2))
    : Math.max(mount.hits ?? 2, count === 1 ? 5 : count === 2 ? 3 : 2);
