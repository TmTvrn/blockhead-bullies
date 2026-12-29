// Listens to the level and says which voice answers. play(name, x, y, z, loudness, pitch), duck(seconds, to): the music makes room.
import { HEAR, MACHINE, WARN } from './cues.js';
import { DARK, LIGHT } from './surroundings.js';

const { min, floor, hypot, random } = Math;
const TURN = [0.85, 1, 1.18];
const anyPitch = () => 0.97 + 0.06 * random();

export function listen(ctx, { play, duck, conductor }) {
  const { L } = ctx,
    H = L.me,
    habits = new Map(),
    flat = (e) => hypot(e.x - H.x, e.z - H.z);
  let breathed = -99;

  // What a machine does by itself, again and again at the same place: loud the first two times and close by, else a third,
  // falling off sooner, in three pitches by turns.
  const habit = (n, e) => {
    const key = `${n}${floor((e.x ?? 0) / 3)},${floor((e.z ?? 0) / 3)}`;
    let h = habits.get(key);
    if (!h) habits.set(key, (h = { last: -99, times: 0 }));
    h.times = L.time - h.last < 7 && L.time >= h.last ? h.times + 1 : 0;
    h.last = L.time;
    const d = hypot((e.x ?? H.x) - H.x, ((e.y ?? H.y) - H.y) * 1.3, (e.z ?? H.z) - H.z);
    return {
      pitch: h.times > 1 ? TURN[h.times % 3] : anyPitch(),
      loud: h.times < 2 || d < 4 ? 1 : ((d < 8 ? 0.6 : 0.33) * (1 + (d / 13) ** 2)) / (1 + (d / 7) ** 2),
    };
  };
  for (const [n, [voice, g, p]] of Object.entries(HEAR))
    ctx.on(n, (e) => {
      if (n === 'beaten' && (e.foe?.big || e.how === 'lost')) return;
      if ((n === 'wind' || n === 'notice') && flat(e) > 26) return;
      let loud = 1,
        pitch = anyPitch();
      if (MACHINE.has(n)) ({ loud, pitch } = habit(n, e));
      if (WARN.has(n) && flat(e) < 20) duck(0.7, 0.55);
      if (n === 'breath') breathed = L.time;
      play(voice, e.x, e.y, e.z, g * loud, (typeof p === 'function' ? p(e) : (p ?? 1)) * pitch);
    });

  // What he walks on: 0 hard, 1 dry sponge, 2 soaked sponge.
  const softness = () => {
    const f = L.s.hero.floor;
    if (!f) return 0;
    for (const s of L.sponges) if (s.solid === f) return s.w > 0.25 ? 2 : 1;
    return ['mat', 'cork', 'chute', 'raft'].includes(f.skin) ? 1 : 0;
  };
  ctx.on('step', () => {
    const soft = softness(),
      pitch = (soft === 1 ? 0.7 : 1.05) * (0.92 + 0.16 * random());
    play(soft === 2 ? 'wetstep' : 'step', undefined, 0, 0, [3.6, 3.4, 2.4][soft], pitch);
  });
  ctx.on('land', (e) => {
    const soft = softness(),
      k = min(1, (e.power ?? 6) / 14);
    play(soft === 2 ? 'squish' : 'land', undefined, 0, 0, 0.85 + 1.1 * k, soft === 1 ? 0.8 : 1.1 - 0.2 * k);
  });

  // Beads climb a scale as long as he keeps picking them up, in the key of the tune; at the top they start over half way.
  let run = 0,
    lastBead = -9;
  ctx.on('gem', (e) => {
    if (L.time - lastBead > 1.3) run = 0;
    lastBead = L.time;
    const scale = L.flags.chute ? LIGHT : DARK,
      k = run < 9 ? run : 4 + ((run - 9) % 5);
    run++;
    play('bead', e.x, e.y, e.z, 0.6, 2 ** ((scale[k] - 12) / 12));
  });

  ctx.on('tide', (e) => {
    if (!(flat(e) < 34)) return;
    if (e.phase === 'rise' && L.time - breathed > 1.5) {
      play('breath', undefined, 0, 0, 0.5);
      duck(1.7, 0.6);
    }
    if (e.phase === 'fall') play('sigh', undefined, 0, 0, 0.6);
  });
  ctx.on('breath', (e) => flat(e) < 34 && duck(1.7, 0.6));
  ctx.on('won', () => duck(4.6));
  ctx.on('drain', () => duck(6, 0.05));
  ctx.on('chute', () => conductor.begin());
  ctx.on('guzzler', () => duck(3));
  ctx.on('press', () => duck(3));
  ctx.on('wake', (e) => e.foe?.big && play('stab', undefined, 0, 0, 0.9));
  ctx.on('hiss', (e) => conductor.part === 'p5' && play('sigh', e.x, e.y, e.z, 1, 0.75)); // the horn lets the lung's air go
  ctx.on('friend', () => L.time > 0.1 && duck(1.3, 0.5));
}
