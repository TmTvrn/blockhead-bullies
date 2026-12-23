// Which sign has something to say right now.
const { abs } = Math;

// Most signs go quiet once the move is learned, some once the bully they warn
// about has gone.
const quiet = (stage, s) => (s.foe
  ? !stage.foes.some((f) => f.kind === s.foe && !f.dead && stage.near(f, 15))
  : (stage.learned[s.hint] || 0) >= (s.count ?? 1));

const STRETCH = { hint: 'sling', text: 'Stretch the yarn' };
const RELEASE = { hint: 'release', text: 'Let go!' };

export function hintFor(stage) {
  const h = stage.hero;
  // The first sling and the last one talk him through it. Once the yarn is
  // tight the key picture goes, so nothing on screen still says hold.
  if (h.state === 'sling' && (h.gate.duel || !stage.learned.sling)) return h.stretch > 0.92 ? RELEASE : STRETCH;
  if (stage.status !== 'live') return null;
  for (const s of stage.signs) if (stage.near(s, s.r ?? 4.5) && abs(s.y - h.y) <= 3.5 && !quiet(stage, s)) return s;
  return null;
}
