// How the pilot plays Bully City: once round the outside, with a detour to
// everybody, and then up the middle. One leg from every bell to the next.
import { breach, fetch, kind, thing } from '../../pilot/words.js';

// Into a spring from right beside it, and off to somewhere.
function* bounce(p, x, z, tx, tz, up = false) {
  yield* p.leap(x, z, { still: p.gap({ x, z }) < 2.4, early: 3, land: false });
  yield* p.until(() => p.h.state === 'air', 3, 'the spring did nothing');
  yield* p.glide(tx, tz, { up });
}

export const legs = [
  function* start(p) {
    p.mark('market square');
    yield* p.wait(0.4);
    yield* p.walk(-3, 5.4);
  },
  function* alley(p) {
    yield* p.clear(0, -6, 6);
    yield* fetch(p, 'Kit');
    p.mark('site office');
    yield* p.walk(-8.4, -9.6);
    yield* p.leap(-9.6, -14.4, { early: 3.4 });
    yield* p.leap(-5, -18, { early: 4 });
    yield* p.clear(-1.6, -19.6, 6);
    yield* fetch(p, 'Otto');
    p.mark('the tower next door');
    yield* p.walk(5.6, -20.6);
    yield* p.leap(9.8, -20.6, { early: 3.6 });
    yield* p.leap(14.2, -17.6, { early: 3.8 });
    yield* p.leap(15.4, -21.8, { early: 3.6 });
    yield* fetch(p, 'Nell');
    p.mark('back down');
    yield* p.leap(8, -8);
    p.mark('off the lorry');
    yield* p.walk(-11.6, 3);
    yield* p.leap(-17.6, 3.6);
    yield* fetch(p, 'Jo');
    yield* bounce(p, -17.6, 1.4, -9, 1.4);
    p.mark('the cable west');
    yield* p.walk(-9, -2);
    yield* p.ride(thing(p, 'cable')[0], -52, -9);
    p.mark('depot');
    yield* p.walk(-52, -5);
  },
  function* copper(p) {
    yield* p.clear(-57.6, -10, 9);
    yield* fetch(p, 'Cleo');
    yield* fetch(p, 'Dot');
    p.mark('under the depot');
    yield* p.walk(-50, -3.4);
    yield* p.leap(-47, -2.6);
    yield* fetch(p, 'Rye');
    yield* bounce(p, -47.2, -4.4, -53, -5);
    p.mark('the line north');
    yield* p.walk(-60, -14);
    yield* p.ride(thing(p, 'cable')[1], -75, -28, { off: 14, up: true });
    yield* fetch(p, 'Nico');
    p.mark('back on the line');
    yield* p.walk(-73.6, -27.6);
    yield* p.ride(thing(p, 'cable')[1], -52, -50);
    p.mark('gardens');
    yield* p.walk(-43.4, -47.4);
  },
  function* gardens(p) {
    yield* p.clear(-48.5, -56, 9);
    yield* fetch(p, 'Ivy');
    yield* fetch(p, 'Lark');
    p.mark('head cold');
    yield* p.clear(-41.4, -61.4, 5);
    p.mark('up the greenhouses');
    yield* bounce(p, -52.6, -62.2, -53.4, -68.4, true);
    yield* p.clear(-53.4, -70, 5);
    yield* bounce(p, -50.6, -70.6, -45, -74, true);
    yield* fetch(p, 'Rue');
    p.mark('one got away');
    yield* p.leap(-49, -61);
    yield* p.walk(-57, -52);
    yield* p.leap(-68.8, -52, { up: true });
    yield* fetch(p, 'Poe');
    yield* p.leap(-56.4, -52, { up: true });
    p.mark('skyway');
    yield* p.walk(-41, -57);
    yield* p.ride(thing(p, 'cable')[2], 44, -56);
    p.mark('mill');
    yield* p.walk(43.4, -47.4);
  },
  function* mill(p) {
    yield* p.clear(50, -53, 7);
    yield* fetch(p, 'Patch');
    yield* fetch(p, 'Gus');
    yield* fetch(p, 'Zip');
    p.mark('wrecking ball');
    yield* p.clear(56, -57.4, 5);
    p.mark('strongroom');
    yield* breach(p, p.s.walls[0], 42, -58.6);
    yield* p.walk(42, -62);
    yield* fetch(p, 'Wren');
    yield* p.walk(42, -60);
    p.mark('with the freight');
    yield* p.walk(55.4, -49);
    yield* p.ride(thing(p, 'cable')[3], 60, -15);
    p.mark('harbor');
    yield* p.walk(53.4, -5);
  },
  function* harbor(p) {
    yield* p.clear(57, -11, 8);
    yield* fetch(p, 'Pearl');
    yield* fetch(p, 'Finn');
    p.mark('nobody looks under a harbour');
    yield* p.walk(50.6, -3);
    yield* p.leap(50, 1.4);
    yield* fetch(p, 'Skiff');
    yield* bounce(p, 50.8, -0.7, 52, -6);
    p.mark('crow’s nest');
    yield* p.walk(64, -12.6);
    yield* p.hooks([thing(p, 'hook')[2].hold], 88, -15.6, { up: true });
    yield* fetch(p, 'Echo');
    p.mark('sling home');
    yield* p.hooks([thing(p, 'hook')[2].hold], 63, -11, { up: true });
    yield* p.sling(p.s.gates[3]);
    p.mark('up the middle');
    yield* p.until(() => p.s.won.rescue, 4, 'the way never opened');
    yield* p.wait(1.6);
    yield* p.walk(-8.4, -9.6);
    yield* p.leap(-9.6, -14.4, { early: 3.4 });
    yield* p.leap(-4, -19, { early: 4 });
    yield* p.walk(5.6, -20.6);
    yield* p.leap(9.8, -20.6, { early: 3.6 });
    yield* p.leap(14.2, -17.6, { early: 3.8 });
    yield* p.leap(15, -21.8, { early: 3.6 });
    yield* p.ride(thing(p, 'cable')[4], 9, -47.4);
    yield* p.hooks([thing(p, 'hook')[3].hold], 3, -67, { up: true });
    yield* p.walk(-4, -66);
  },
  function* court(p) {
    p.mark('nut and bolt');
    const [crane] = kind(p, 'crane');
    yield* p.crane(crane);
    yield* p.until(() => crane.dead, 12, 'the crane still stands');
    p.mark('battlements');
    yield* p.until(() => p.s.status === 'win', 20, 'nobody cheered');
  },
];
