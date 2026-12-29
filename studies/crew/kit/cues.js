// What happens once in a clip: a pose names it (`on`), `hear` plays it in the first picture that does. `heard` = what has been played.
// `asked` = what pose() was asked for. If its p has gone back within the same phase, the clip plays once more (hit twice, say), and all of it is heard once more. Standing and walking have no beginning.
const LAST = Symbol('phase and p of the picture before');
export function playNew(on, heard, { phase = 'idle', p = 0 }, hear) {
  const last = (heard[LAST] ??= { phase, p });
  if (phase !== 'idle' && phase === last.phase && p < last.p) for (const n in heard) delete heard[n];
  last.phase = phase;
  last.p = p;
  for (const n in on) if (!heard[n]) hear(n);
  for (const n in heard) if (!on[n]) delete heard[n];
  for (const n in on) heard[n] = true;
}
// What a list of effects calls the clip he is asked for: phase + mode if his REEL has that one, else phase + act.
// So a mode left standing does not silence the clips that have none.
//   const nameOf = namer(REEL);   nameOf(asked)
export function namer(reel) {
  const moded = new Set();
  for (const [phase, , how] of Object.values(reel).flat()) if (how?.mode) moded.add(phase + how.mode);
  return ({ phase = 'idle', mode = '', extra }) =>
    moded.has(phase + mode) ? phase + mode : phase + (extra?.act ?? '');
}
// For a clip that lists its moments by second. `heard` = { name, at }: which clip was heard last, and how far. The answer says of a second whether it has come since then; what lies too far back stays unheard.
export function sinceLast(heard, name, u) {
  if (name !== heard.name || u < heard.at) {
    heard.at = -1e-6;
    heard.name = name;
  }
  const { at } = heard;
  heard.at = u;
  return (t) => t > at && t <= u && u - t < 0.2;
}
// until(u, 'stun', 0.2, 'shock', 0.5, 'smug'): stun before .2, shock before .5, then smug.
export function until(u, ...list) {
  for (let i = 1; i < list.length; i += 2) if (u < list[i]) return list[i - 1];
  return list.at(-1);
}
