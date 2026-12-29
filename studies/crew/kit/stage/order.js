// What the stage does next, and for whom: pure sums, no bodies touched.
const MB = 1048576,
  COME = 30,
  CLOSE = 22; // metres: nearer than this his paint matters more than his far version
export { MB, COME };
export const weigh = (size) => size * size * 4 * (4 / 3) * 3 + 2 * MB; // paint of one kind, and one who has been hit
// Which kinds give up their paint so that `need` more bytes fit: those nobody looks at, the longest unseen first. null = it cannot be done now. `kinds`: [{ bytes, seen (is somebody looking), last (when) }]
export function whoGoes(kinds, need, budget) {
  let held = kinds.reduce((s, k) => s + k.bytes, 0);
  const out = [];
  if (held + need <= budget) return out;
  for (const k of kinds.filter((k) => k.bytes && !k.seen).sort((a, b) => a.last - b.last)) {
    out.push(k);
    held -= k.bytes;
    if (held + need <= budget) return out;
  }
  return null;
}
// What is to be done next for him. '' = nothing.
export function nextStep(b, { come = COME } = {}) {
  const near = b.near || b.d < CLOSE;
  if (!b.kind.cut) return 'lay out';
  if (b.look === 'plain') return 'put on';
  const far = b.lists && !b.far && !b.kind.stale,
    paint = b.look !== 'painted' && (b.near || (b.seen && (b.d < come || !b.far)));
  if (near && paint) return 'paint';
  if (far) return 'far';
  if (paint) return 'paint';
  return b.warmed ? '' : 'burst';
}
export const urgent = (b) => (b.near ? 0 : b.d) + (b.seen || b.near ? 0 : 40);
