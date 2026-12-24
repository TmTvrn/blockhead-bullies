// A button that throws something away wants to be pressed twice. The first
// press only arms it. `armed` is what waits for its second press, if anything,
// and a press within `grace` milliseconds is a thumb still jumping.
export function press(armed, id, now, risky, grace) {
  if (!risky) return { armed: null, act: true };
  if (armed?.id !== id) return { armed: { id, at: now }, act: false };
  if (now - armed.at < grace) return { armed, act: false };
  return { armed: null, act: true };
}
