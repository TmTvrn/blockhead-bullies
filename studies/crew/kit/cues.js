// What happens once in a clip: a pose names it (`on`), `hear` plays it in the first picture that does. `heard` = what has been played.
export function playNew(on, heard, hear) {
  for (const n in on) if (!heard[n]) hear(n);
  for (const n in heard) if (!on[n]) delete heard[n];
  for (const n in on) heard[n] = true;
}
