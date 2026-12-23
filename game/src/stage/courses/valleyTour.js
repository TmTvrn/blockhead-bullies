// How the pilot plays Spring Valley: one leg from every bell to the next.
const { sin, cos, abs, PI } = Math;

const kind = (p, name, more = () => true) => p.s.foes.filter((f) => f.kind === name && !f.dead && more(f));
const thing = (p, name) => p.s.things.all.filter((t) => t.kind === name);
const hold = (p, i) => thing(p, 'hook')[i].hold;
const round = (deg, r) => [r * sin(deg * PI / 180), -750 + r * cos(deg * PI / 180)];

export const legs = [
  function* home(p) {
    const { s, h } = p;
    p.mark('home');
    yield* p.wait(0.4);
    yield* p.walk(0, -10);
    const [hill] = thing(p, 'hill');
    yield* p.until(() => !hill.solid.on, 14, 'the hill never left');
    yield* p.leap(0, -21);
    p.mark('sleeping boing');
    yield* p.hopOn(kind(p, 'boing', (f) => f.sleep)[0], 3, -38);
    p.mark('keep-away');
    yield* p.clear(0, -45.6, 8);
    p.mark('first shooter');
    if (p.show) yield* p.rip(-8, -39);
    yield* p.walk(-7.6, -51);
    yield* p.leap(-12.9, -56.6, { up: true });
    yield* p.until(() => s.shooters[0], 1, 'no shooter');
    if (p.show) {
      p.mark('the cave');
      yield* p.leap(-2, -58.6);
      yield* p.walk(0, -64.4);
      yield* p.walk(-3, -59);
    }
    p.mark('hand-up gap');
    yield* p.leap(-5.4, -57.6, { land: false, still: p.show });
    yield* p.until(() => h.state === 'air', 3, 'the spring did nothing');
    yield* p.glide(-2, -66, { up: true });
  },
  function* yard(p) {
    p.mark('tent peg');
    yield* p.walk(1.4, -69.4);
    yield* p.leap(1.4, -75.4);
    yield* p.leap(0.6, -81);
    yield* p.clear(0, -91, 8);
    p.mark('first sling');
    yield* p.walk(0, -95.4);
    yield* p.leap(0, -100.4);
    yield* p.sling(p.s.gates[0]);
    p.mark('oi');
    yield* p.fool('oi', 24.5, -162.5);
  },
  function* row(p) {
    p.mark('hook row');
    yield* p.walk(34, -160);
    yield* p.hooks([hold(p, 0)], 61, -160);
    yield* p.clear(63.4, -161.6, 4);
    p.mark('two hooks');
    yield* p.walk(65, -160);
    yield* p.hooks([hold(p, 2), hold(p, 3)], 101, -159);
  },
  function* girder(p) {
    p.mark('pinata');
    yield* p.clear(107, -161, 6);
    p.mark('second shooter');
    yield* p.walk(99.6, -164.8);
    yield* p.hooks([hold(p, 4)], 88.6, -185.8, { up: true });
    yield* p.until(() => p.s.shooters[1], 1, 'no shooter');
    yield* p.leap(100, -188, { up: true });
    p.mark('door on the girder');
    yield* p.walk(106, -186.4);
    yield* p.clear(106, -189.6, 4);
    p.mark('drawer');
    if (p.show) yield* p.rip(111, -195.4);
    yield* p.walk(104, -196.4);
    yield* p.drawer(p.s.drawers[0], 104, -202.4);
  },
  function* trolley(p) {
    const { s, h } = p;
    p.mark('cliff');
    yield* p.clear(98, -208, 6);
    if (p.show) {
      p.mark('taxi');
      const [taxi] = kind(p, 'rotor', (f) => f.taxi);
      yield* p.walk(114.6, -205.8);
      yield* p.grab(taxi.grab);
      yield* p.until(() => h.state === 'ground', 14, 'the taxi never got there');
      yield* p.rip(142.4, -197);
      yield* p.wait(0.4);
      yield* p.ride(thing(p, 'cable')[0], 110, -205);
    }
    p.mark('trolley');
    yield* p.walk(94, -208);
    const t = hold(p, 5);
    yield* p.until(() => t.x > 82 && t.vx >= 0, 8, 'the trolley never came');
    yield* p.hooks([t], 56, -217, { until: () => t.x < 73 });
    p.mark('the crane');
    yield* p.crane(kind(p, 'crane')[0]);
    p.mark('boom');
    yield* p.until(() => s.won.crane, 6, 'no way out');
    yield* p.walk(47.4, -224);
    yield* p.walk(40.4, -232.6);
    yield* p.leap(35, -241);
  },
  function* works(p) {
    const { s, h } = p;
    p.mark('tea break');
    yield* p.clear(27, -249, 5);
    p.mark('sneeze lane');
    yield* p.walk(22, -246);
    yield* p.clear(-9.6, -246, 4);
    p.mark('third shooter');
    yield* p.walk(-17.4, -247.6);
    const [bomb] = kind(p, 'bomb');
    yield* p.until(() => {
      if (bomb.dead) p.fail('the bomb went off alone');
      if (s.focus === bomb.grab) p.keys.hand = true;
      else p.to(bomb.x, bomb.z, 0.5);
      return h.carry;
    }, 6, 'no bomb');
    yield* p.until(() => {
      p.to(-28, -245.4, 0.6);
      if (h.fetch <= 0 && p.gap(s.walls[0]) < 5.4) p.keys.hand = true;
      return s.walls[0].dead;
    }, 6, 'the wall held');
    yield* p.walk(-29, -245.4);
    yield* p.until(() => s.shooters[2], 1, 'no shooter');
    p.mark('clap stairs');
    yield* p.walk(-20, -248);
    yield* p.walk(-21.4, -251.6);
    yield* p.beatIs(0);
    yield* p.leap(-21, -254.4, { still: true });
    yield* p.flipTo(-17, -254.6, 1);
    yield* p.flipTo(-21.2, -254.6, 0);
    yield* p.leap(-20.6, -259, { still: true });
    p.mark('conk');
    yield* p.fool('conk', -19.4, -265.2);
  },
  function* bridge(p) {
    p.mark('clap bridge');
    yield* p.beatIs(0);
    yield* p.walk(-19, -265.4);
    yield* p.leap(-19, -270.4);
    yield* p.flipTo(-19, -274.9, 1);
    yield* p.flipTo(-19, -279.4, 0);
    yield* p.flipTo(-19, -283.9, 1);
    yield* p.leap(-19, -288);
    p.mark('chain gang');
    yield* p.clear(-19, -292, 6);
    p.mark('first cable');
    yield* p.walk(-20, -299);
    yield* p.ride(thing(p, 'cable')[1], -48, -330);
    p.mark('three presses');
    yield* p.walk(-48, -332.8);
    yield* p.under(kind(p, 'thud').slice(0, 3));
    yield* p.walk(-47, -355);
  },
  function* press(p) {
    if (p.show) {
      p.mark("foreman's yard");
      yield* p.walk(-52, -358.6);
      yield* p.hooks([hold(p, 6)], -70, -358.6);
      yield* p.clear(-77, -360, 6);
      yield* p.rip(-79, -365);
      yield* p.walk(-68, -358.6);
      yield* p.hooks([hold(p, 6)], -49.6, -356.6);
    }
    p.mark('press lift');
    yield* p.walk(-49.4, -356.6);
    yield* p.lifted(kind(p, 'thud')[3], -49, -365.6);
  },
  function* chase(p) {
    p.mark('the chase');
    yield* p.walk(-42, -368);
    yield* p.leap(-35, -368);
    yield* p.clear(-27, -369, 4);
    yield* p.clear(-17, -367, 4);
    yield* p.beatIs(0);
    yield* p.walk(-11, -368);
    yield* p.leap(-7.8, -368);
    yield* p.flipTo(-3.4, -368, 1);
    yield* p.leap(2, -368);
    yield* p.clear(5, -369, 4);
    p.mark('chase cable');
    yield* p.walk(8, -368);
    yield* p.ride(thing(p, 'cable')[2], 57, -368);
    yield* p.clear(66, -368, 4);
    yield* p.walk(72, -368);
    yield* p.hooks([hold(p, 7)], 97, -367);
  },
  function* saws(p) {
    const { s, h } = p;
    p.mark('yoink');
    yield* p.until(() => p.foe('yoink', 95, -371, 2)?.sight, 9, 'nobody looks up');
    yield* p.fool('yoink', 95, -371);
    p.mark('all aboard');
    yield* p.walk(98, -372.4);
    yield* p.lift(s.movers.filter((m) => m.role === 'lift')[0]);
    p.mark('first saw');
    yield* p.walk(98, -388.4);
    yield* p.clear(98, -397.6, 5);
    p.mark('two saws');
    yield* p.walk(98, -400);
    for (let z = -403; z >= -426; z -= 1.4) {
      const lane = s.foes.find((f) => f.patrol && abs(f.x - h.x) < 1.6 && (f.phase === 'strike' || f.phase === 'wind'));
      const side = lane ? (lane.x < 98 ? 100 : 96) : h.x < 98 ? 96 : 100;
      yield* p.dash(side, z);
    }
    yield* p.walk(99, -431);
  },
  function* imps(p) {
    const { s } = p;
    p.mark('imps over nothing');
    yield* p.walk(94, -432);
    yield* p.steps(kind(p, 'rotor', (f) => f.post), 58, -430);
    p.mark('trampoline');
    yield* p.clear(56.6, -433.6, 5);
    p.mark('conga line');
    yield* p.walk(50.6, -432);
    yield* p.conga(19, -432);
    s;
  },
  function* cables(p) {
    p.mark('long cable');
    yield* p.clear(13.4, -431, 5);
    if (p.show) {
      yield* p.walk(12, -434.6);
      yield* p.ride(thing(p, 'cable')[4], -1, -478, { off: 34, onto: thing(p, 'cable')[5] });
      yield* p.ride(thing(p, 'cable')[5], -55, -497);
      yield* p.walk(-55, -499);
      yield* p.ride(thing(p, 'cable')[6], -38, -541);
      return;
    }
    yield* p.walk(16, -434.6);
    yield* p.ride(thing(p, 'cable')[3], -36, -543);
  },
  function* airship(p) {
    p.mark('airship');
    yield* p.walk(-38, -545);
    yield* p.airship(kind(p, 'airship')[0]);
    yield* p.until(() => p.s.won.airship, 6, 'nobody opened the way');
    p.mark('three hooks');
    yield* p.walk(-38, -555.6);
    yield* p.hooks([8, 9, 10].map((i) => hold(p, i)), -38, -607, { up: true });
  },
  function* sling(p) {
    p.mark('oi and yoink');
    yield* p.fool('oi', -31, -610.4);
    yield* p.fool('yoink', -45, -611);
    p.mark('second sling');
    yield* p.sling(p.s.gates[1]);
  },
  function* climb(p) {
    p.mark('conk again');
    yield* p.fool('conk', ...round(-61.6, 75));
    p.mark('sleepy again');
    yield* p.hopOn(kind(p, 'boing', (f) => f.sleep).at(-1), ...round(-54, 77));
    p.mark('clap corner');
    yield* p.walk(...round(-51.4, 76.8));
    yield* p.beatIs(0);
    yield* p.leap(...round(-47.6, 76.5), { edge: 0.3 });
    yield* p.flipTo(...round(-44, 76.5), 1);
    yield* p.flipTo(...round(-40.4, 76.5), 0);
    yield* p.leap(...round(-38.4, 76), { still: true });
    p.mark('rail pair');
    yield* p.walk(...round(-38.2, 76));
    yield* p.cross(p.s.rails[0], ...round(-36, 76));
    yield* p.cross(p.s.rails[1], ...round(-33.8, 76));
  },
  function* gate(p) {
    p.mark('press up');
    yield* p.walk(...round(-33.4, 75.4));
    yield* p.lifted(kind(p, 'thud').at(-1), ...round(-26, 74.6));
    p.mark('double bonk');
    yield* p.clear(...round(-23.6, 74.6), 5);
    p.mark('last hook');
    yield* p.walk(...round(-21.4, 74.4));
    yield* p.hooks([hold(p, 11)], ...round(-7, 73));
    p.mark('door and horn');
    yield* p.fool('blockade', ...round(-4.4, 72.8));
    yield* p.fool('oi', ...round(1.6, 71));
    yield* p.clear(...round(-2, 72), 9);
    if (p.show) {
      p.mark('wardrobe');
      const [grip] = p.s.grips;
      yield* p.walk(...round(1.8, 71.6));
      yield* p.swing(grip, ...round(13.4, 71));
      yield* p.walk(...round(13.6, 70.6));
      yield* p.walk(...round(11.8, 71));
      yield* p.swing(grip, ...round(2.4, 71.2));
    }
    p.mark('last drawer');
    yield* p.walk(...round(1.4, 71.2));
    yield* p.drawer(p.s.drawers[1], 1.4, -686);
  },
  function* hall(p) {
    p.mark('the long hall');
    yield* p.walk(0, -690);
    yield* p.lift(p.s.movers.filter((m) => m.role === 'lift')[1]);
    yield* p.walk(3.6, -711.4);
  },
  function* king(p) {
    const { s, h } = p;
    p.mark('king vertex');
    yield* p.walk(0, -713);
    yield* p.walk(0, -717.6);
    const boss = s.foes.find((f) => f.kind === 'bruiser');
    yield* p.until(() => boss.awake, 5, 'he never woke');
    yield* p.duel(boss, () => boss.phase === 'last', 240);
    p.mark('last stand');
    while (h.state === 'sling' && h.stretch < 0.97) {
      p.keys.handHeld = true;
      yield;
    }
    yield* p.until(() => s.status === 'win', 20, 'no crown');
  },
];
