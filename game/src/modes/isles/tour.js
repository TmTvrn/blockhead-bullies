// How the pilot plays Crash Isles: the west first, then the east, then up.
import { gown } from '../../pilot/duel.js';
import { free, kind, thing } from '../../pilot/words.js';

export const legs = [
  function* beach(p) {
    p.mark('keep-away');
    yield* p.wait(0.4);
    yield* p.clear(0, -6.4, 7);
    yield* p.until(free(p, 'Fig'), 3, 'Fig is not free');
    p.mark('stepping stones');
    yield* p.walk(-1, -10);
    yield* p.leap(-2, -19);
    yield* p.leap(2.2, -24.6);
    yield* p.leap(1, -32);
    yield* p.walk(3, -34.6);
  },
  function* west(p) {
    p.mark('first bonk');
    yield* p.clear(0, -44.6, 6);
    p.mark('hook west');
    yield* p.walk(-9.4, -42);
    yield* p.hooks([thing(p, 'hook')[0].hold], -36, -42);
    yield* p.clear(-39.6, -43.4, 6);
    p.mark('teeth');
    yield* p.walk(-38, -49.4);
    yield* p.cross(p.s.rails[0], -38, -55.8);
    yield* p.cross(p.s.rails[1], -38, -61);
    yield* p.walk(-38, -65.4);
    yield* p.leap(-36, -69.4, { early: 5 });
  },
  function* otto(p) {
    p.mark('pinata');
    yield* p.clear(-38, -77.4, 6);
    yield* p.until(free(p, 'Bram'), 3, 'Bram is not free');
    p.mark('cable home');
    yield* p.walk(-33.4, -73.4);
    yield* p.ride(thing(p, 'cable')[0], -5, -42);
    p.mark('clap bridge');
    yield* p.walk(10, -42);
    yield* p.beatIs(0);
    yield* p.leap(15.6, -42);
    yield* p.flipTo(20.2, -42, 1);
    yield* p.flipTo(24.8, -42, 0);
    yield* p.flipTo(29.4, -42, 1);
    yield* p.leap(34.4, -41);
    p.mark('head cold');
    yield* p.clear(41, -45, 9);
    p.mark('two presses');
    yield* p.walk(40, -48);
    yield* p.under(kind(p, 'thud'));
    yield* p.walk(42.6, -69.4);
  },
  function* nell(p) {
    const { s, h } = p;
    p.mark('doorman');
    yield* p.clear(40, -79, 3);
    p.mark('the vault');
    yield* p.until(() => {
      const bomb = s.foes.filter((f) => f.kind === 'bomb' && !f.dead).sort((a, b) => p.gap(a) - p.gap(b))[0];
      if (s.walls[0].dead) return true;
      if (h.carry) {
        p.to(40, -80.4, 0.7);
        if (h.fetch <= 0 && p.gap({ x: 40, z: -84 }) < 5) p.keys.hand = true;
      } else if (bomb && s.focus === bomb.grab) p.keys.hand = true;
      else if (bomb) p.to(bomb.x, bomb.z, 0.6);
      return false;
    }, 20, 'the wall held');
    yield* p.walk(40, -85.4);
    yield* p.until(() => {
      p.to(40, -88, 0.3);
      p.keys.hand = s.time % 0.4 < 0.01;
      return free(p, 'Olive')();
    }, 6, 'Olive is not free');
    p.mark('sling home');
    yield* p.walk(40, -80);
    yield* p.sling(s.gates[0]);
    p.mark('up');
    yield* p.until(() => s.won.rescue, 4, 'the way never opened');
    yield* p.wait(1.4);
    yield* p.walk(0, -52.6);
    yield* p.leap(0, -58);
    yield* p.leap(0, -64);
    yield* p.leap(0, -70);
    yield* p.leap(0, -78);
  },
  function* queen(p) {
    p.mark('queen');
    const [boss] = kind(p, 'queen');
    yield* p.walk(0, -80);
    yield* gown(p, boss);
    yield* p.until(() => p.s.status === 'win', 12, 'nobody cheered');
  },
];
