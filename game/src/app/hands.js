// Who is at the buttons: a person, or the pilot. Either way one picture turns
// into whole ticks of the simulation.
import { STEP } from '../game/tuning.js';

const { ceil, min, max } = Math;
const NONE = { x: 0, z: 0, jump: false, jumpHeld: false, hand: false, handHeld: false, clap: false };
const EDGES = ['jump', 'hand', 'clap'];

export function makePerson(input) {
  const pressed = { jump: false, hand: false, clap: false };
  const tick = { ...NONE };
  let now = NONE;

  return {
    // Once a frame. Says whether any button went down.
    read() {
      now = input.read();
      for (const k of EDGES) pressed[k] ||= now[k];
      return now.any || pressed.jump || pressed.hand || pressed.clap;
    },
    // Whole steps of 120 Hz where the display allows it, slightly shorter ones
    // where it does not, so motion never beats against the refresh.
    play(stage, dt, hold) {
      const n = max(1, min(11, ceil(dt / STEP - 0.02)));
      Object.assign(tick, hold ? NONE : now);
      for (const k of EDGES) tick[k] = !hold && pressed[k];
      for (let i = 0; i < n; i++) {
        stage.tick(tick, dt / n);
        for (const k of EDGES) tick[k] = false;
      }
    },
    // A press counts for one picture, whoever was at the buttons.
    done() {
      for (const k of EDGES) pressed[k] = false;
    },
    release: () => input.release(),
  };
}

// He learned to play at exactly 120 Hz. `read` throws when he is lost.
export function makePilotHands(pilot) {
  let lag = 0;
  let lost = false;
  function read() {
    try {
      return pilot.read();
    } catch {
      lost = true;
      return NONE;
    }
  }
  return {
    get lost() { return lost; },
    play(stage, dt, hold) {
      for (lag = min(0.1, lag + dt); lag >= STEP && !lost; lag -= STEP) stage.tick(hold ? NONE : read());
    },
  };
}
