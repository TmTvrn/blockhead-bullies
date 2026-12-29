// A moment to look at something: L.film([{ eye: [x, y, z], at: [x, y, z], eyeTo?, atTo?, time }, ...]). He stands still and safe meanwhile; any button ends it.
// An eye far away is a cut, there and back: a flight would go through walls. Shots after the first are cuts too.
// The page looks at L.show = { eye, at, blend 0..1 }.
const { hypot, max, min } = Math;
const soft = (u) => u * u * (3 - 2 * u);

export function addFilm(L) {
  L.film = (shots) => {
    const h = L.s.hero;
    const e = shots[0].eye;
    L.show = {
      cut: hypot(e[0] - h.x, e[1] - h.y, e[2] - h.z) > 26,
      shots,
      i: 0,
      t: 0,
      all: 0,
      blend: 0,
      end: 0,
      eye: [...shots[0].eye],
      at: [...shots[0].at],
    };
    L.emit('film', { n: shots.length });
  };
  L.skipFilm = () => {
    if (L.show && L.show.all > 0.5 && !L.show.end) L.show.end = 1e-6;
  };
}

export function rollFilm(L, dt) {
  const f = L.show;
  const c = f.shots[f.i];
  const u = min(1, f.t / c.time);
  const k = soft(u);
  f.t += dt;
  f.all += dt;
  L.s.hero.inv = max(L.s.hero.inv ?? 0, 0.5);
  for (let a = 0; a < 3; a++) {
    f.eye[a] = c.eye[a] + ((c.eyeTo ?? c.eye)[a] - c.eye[a]) * k;
    f.at[a] = c.at[a] + ((c.atTo ?? c.at)[a] - c.at[a]) * k;
  }
  if (f.t >= c.time) {
    if (f.i < f.shots.length - 1) {
      f.i++;
      f.t = 0;
    } else f.end ||= 1e-6;
  }
  if (f.end) {
    f.end += dt;
    const b = f.cut ? 0 : max(0, 1 - f.end / 0.7);
    f.blend = min(f.blend, soft(b));
    if (b <= 0) {
      L.show = null;
      L.emit('filmend', {});
    }
  } else {
    const b = f.cut ? 1 : min(1, f.all / 0.6);
    f.blend = soft(b);
  }
}
