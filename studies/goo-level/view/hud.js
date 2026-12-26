// Hearts, beads, a word now and then, the veil after a fall.
export default function (ctx) {
  const { L } = ctx, $ = (id) => document.getElementById(id), say = $('say'); let left = 0;
  const speak = (text, time = 2.6) => { say.textContent = text; say.classList.add('on'); left = time; };
  ctx.on('check', (e) => speak(e.name)); ctx.on('friend', () => speak('Free!', 1.6)); ctx.on('drain', () => speak('All of it runs out', 3)); ctx.on('won', () => speak('The Slime Lab is quiet', 8));
  ctx.on('fall', () => { $('veil').style.opacity = 1; setTimeout(() => ($('veil').style.opacity = 0), 620); });
  return { speak, tick(dt) { if (left > 0 && (left -= dt) <= 0) say.classList.remove('on'); const h = L.s.hero, a = '●'.repeat(h.hp) + '○'.repeat(Math.max(0, h.max - h.hp)); if ($('hearts').textContent !== a) $('hearts').textContent = a; const c = String(L.beads); if ($('count').textContent !== c) $('count').textContent = c; } };
}
