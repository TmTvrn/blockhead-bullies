// What happens once in a clip: a pose names it (`on`), `hear` plays it in the first picture that does. `heard` = what has been played.
export function playNew(on, heard, hear) {
  for (const n in on) if (!heard[n]) hear(n);
  for (const n in heard) if (!on[n]) delete heard[n];
  for (const n in on) heard[n] = true;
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
