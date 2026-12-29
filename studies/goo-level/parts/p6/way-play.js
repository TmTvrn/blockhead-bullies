// The way through part 6, for the automatic player.

import { seamDeg, whereOnSeam } from './chase-play.js';
import { X, Z, at, rad, xz } from './places.js';
import { quiet } from './round-play.js';

const { sin, cos, PI, hypot, abs } = Math;

function jumpTo(k, deg, ty, o = {}) {
  const { L } = k;
  const hero = () => L.s.hero;
  const p = xz(deg);
  return {
    jump: p,
    ty,
    ...o,
    when: () =>
      (hero().age > 0.4 || !(hypot(hero().x - p[0], hero().z - p[1]) < 2.4 && abs(hero().y - ty) < 1)) &&
      (o.when?.() ?? true),
  };
}

function onSeam(k, p, ty, o = {}) {
  return jumpTo(k, seamDeg(p), ty, o);
}

export function theWay(k, { steps, lap, tower, dance }) {
  const { L } = k;
  const hero = () => L.s.hero;
  const swing = () => sin((L.time * 2 * PI) / 4.8) * 0.6;

  // On the basket: stand in its middle, and over whatever jet is next.
  let hop = 0;
  const ahead = [0, 0];
  const overTheLids = () => {
    if (hop && --hop === 0) L.release.jump();
    const h = hero();
    const p = whereOnSeam(h);
    const s = lap.run.seams.find((q) => q.early && q.p > p - 7 && q.p < p + 6.5);
    const up = h.state === 'air' && s;
    const a = up ? rad(seamDeg(s.p + 7)) : lap.basket.a - 0.03;
    ahead[0] = X + 12.7 * sin(a);
    ahead[1] = Z + 12.7 * cos(a);
    if (s && s.p > p && !hop && h.state === 'ground') {
      L.press.jump();
      hop = 22;
    }
  };
  let press = 0;
  const climbTower = () => {
    if (press && --press === 0) L.release.jump();
    if (!press && hero().state === 'ground' && hero().floor !== tower.solid && tower.w < 0.4) {
      L.press.jump();
      press = 12;
    }
  };
  k.route(
    { run: [15, -137.4] },
    { run: [13.8, -131] },
    jumpTo(k, 64, 63.4),
    jumpTo(k, 34, 65),
    jumpTo(k, 9, 66.6, { when: () => quiet(L, 0) }),
    { run: xz(-3) },
    { wait: () => L.time % 6.4 < 1.3, max: 9 },
    { jump: xz(-26, 12.8), ty: 66.9, when: () => hero().floor !== dance },
    { wait: () => dance.top > 71.2, max: 9 },
    jumpTo(k, -43, 71.4, { when: () => swing() < 0 }),
    { wait: () => swing() > 0.02 && swing() < 0.2 && cos((L.time * 2 * PI) / 4.8) > 0, max: 6 },
    { jump: xz(-62.5, 12), ty: 71.4, now: true, double: true, when: () => hero().x > -9.6 },
    jumpTo(k, -78, 72.6),
    { wait: () => tower.w < 0.5, max: 12 },
    {
      run: xz(-88, 12.5),
      until: () => {
        climbTower();
        return tower.solid.top > 75.7 && hero().floor === tower.solid;
      },
      max: 24,
    },
    jumpTo(k, -106, 77.4),
    { hook: at(-136, 13.8, 83), to: [...at(-164, 12.4, 0)] },
    { run: xz(-166, 12.8) },
    {
      jump: () => {
        const h = L.s.hero;
        return h.state === 'cable' || h.x > 11 || (h.y > 80.6 && h.state === 'ground') ? xz(-300) : xz(-186, 17);
      },
      now: true,
      ty: 81,
      when: () => hero().y < 79,
    },
    onSeam(k, 31, 82),
    onSeam(k, 54, 83),
    onSeam(k, 77, 83.6),
    onSeam(k, 100, 83.9),
    { wait: () => lap.cork.top > 86.1, max: 6 },
    { jump: xz(-424, 12.7), ty: 84, when: () => hero().floor !== lap.basket.solid, now: false },
    {
      run: ahead,
      until: () => {
        overTheLids();
        return lap.basket.u > 0.93;
      },
      max: 8,
    },
    onSeam(k, 180, 84.2),
    { jump: xz(-483), ty: 85.1 },
    { jump: xz(-118, 8), ty: 87, from: 'bounce' },
    ...steps,
  );
}
