// The words over the fight, the line of help under it, and the hero's beads.
//   const { say, tip, hearts, tick } = makeWords()      say(text, seconds)   tip(text, seconds), '' = away   hearts(hero)   tick(dt)
const $ = (id) => document.getElementById(id);
export function makeWords() {
  let sayT = 0,
    tipT = 0;
  const say = (t, s = 2) => {
      $('say').textContent = t;
      $('say').classList.add('on');
      sayT = s;
    },
    tip = (t, s = 6) => {
      if (t) $('tip').textContent = t;
      $('tip').classList.toggle('on', !!t);
      tipT = t ? s : 0;
    };
  const dots = [];
  let hp = -1;
  function hearts(h) {
    if (h.hp === hp) return;
    while (dots.length < h.max) {
      const i = document.createElement('i');
      $('hearts').append(i);
      dots.push(i);
    }
    dots.forEach((d, i) => (d.className = i < h.hp ? (i >= hp && hp >= 0 ? 'pop' : '') : 'off'));
    hp = h.hp;
    $('hearts').setAttribute('aria-label', `${hp} beads left`);
    $('hearts').classList.toggle('low', hp === 1);
  }
  function tick(dt) {
    if (sayT > 0 && (sayT -= dt) <= 0) $('say').classList.remove('on');
    if (tipT > 0 && (tipT -= dt) <= 0) $('tip').classList.remove('on');
  }
  return { say, tip, hearts, tick };
}
