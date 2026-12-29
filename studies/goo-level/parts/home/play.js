// The way home. When the slime is gone a chute rises out of it: twice round the tank, a loop through the breathing room, past the throwing ground, the wringer hall,
// the stepping sponges, and with a last kick through a ring of beads to the goal. The hero's moves stay his own; the chute only runs under him.
//   path.js  its line; runs = the pieces of it, { from, to, lift(s) } in metres along the path. Between two pieces he has to jump, or drops to the lane below.
//   things  puddle (spins him round), beam (trips him), crate (run right through, there is a bead in it), one golden crate below and a stowaway above
//   The ride is a present: nothing on it takes a heart. Whoever hits something loses up to three beads, and they roll ahead of him, so that he can run them in again. Only the three holes are real.
// L.band = where he and his friends stand for the last picture, before the open door.
// L.chute = { runs: [{ line: [[x, y, z, across x, across z], ...] }], props: [{ kind, x, y, z, yaw, ... }], wide, line, rail, s how far he is, on, spin }. wait = seconds from the drain to the first piece. Events: chute, smash, whirl, clack, spill { n }, jackpot, whee, door, gong, won, topper (last gag, when both hidden bosses are beaten).
import { backToTheChute } from './bubble-play.js';
import { layRamps, openChute } from './chute-play.js';
import { BAND_X, BAND_Z, addGoal } from './goal-play.js';
import { ALL, FORK, GAPS, heightAt, pathAt } from './path.js';
import { layProps } from './props-play.js';
import { addRide, rideAgain } from './ride-play.js';

export default function (k) {
  k.part('slide', 'All of it runs out');
  const home = { ride: null, look: null, wide: null };
  const solids = layRamps(k);
  const props = layProps(k);
  openChute(k, solids, props);
  const rolling = addRide(k, home);
  backToTheChute(k, home);
  rideAgain(k, home, rolling);
  addGoal(k, home);
  theWay(k, home.ride);
}

// For the automatic player: over holes and beams he jumps, the rest he takes as it comes.
function theWay(k, ride) {
  const { L } = k;
  const line = [];
  for (let s = 2; s < ALL; s += 3) {
    const p = pathAt(s);
    line.push([p.x, heightAt(s), p.z]);
  }
  const start = pathAt(5);
  const isHoleAhead = (s) => GAPS.some((g) => s > g[0] - 4.5 && s < g[0]) || (s > FORK - 4 && s < FORK);
  const isBeamAhead = (s) => L.chute.props.some((q) => q.kind === 'beam' && q.s > s && q.s < s + 5);
  let held = 0;
  const hop = () => {
    const { s } = L.chute;
    if (held && --held === 0) L.release.jump();
    if (L.s.hero.state !== 'ground' || held) return;
    if (isHoleAhead(s) || isBeamAhead(s)) {
      L.press.jump();
      held = 16;
    }
  };
  k.route(
    { wait: () => L.flags.chute, max: 12 },
    { run: [6.6, -125.4] },
    { run: [start.x, start.z], until: () => ride.riding },
    {
      ride: line,
      until: () => {
        hop();
        return ride.flown > 0;
      },
      max: 90,
    },
    { run: [BAND_X, BAND_Z], until: () => L.won },
  );
}
