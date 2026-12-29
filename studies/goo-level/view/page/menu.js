// The menu: play, begin again, sound, full screen. While it is open the game stands still.
import { forget } from './keep.js';

const $ = (id) => document.getElementById(id);
const HELP = {
  touch:
    'Left thumb to move, right side to look. Jump twice for the hand-up. Hands punch, grab and throw. Clap catches a blow.',
  keys: 'WASD to move · Space to jump, twice for the hand-up · J or click to punch and grab · K to clap · drag to look around',
};

// play: { on }     again: he goes on with a kept game     letGo(): when it opens, whatever is held is let go
export function makeMenu({ L, play, again, touch, letGo, wake, toggleSound }) {
  // Ten minutes are not thrown away by one slip.
  let sure = false;
  const ask = (on) => {
    sure = on;
    $('again').textContent = on ? 'Really? Press again' : 'From the beginning';
  };
  const menu = (on) => {
    play.on = !on;
    document.body.classList.toggle('menu', on);
    if (!on) return;
    L.release.all();
    letGo();
    ask(false);
    $('go').textContent = L.won ? 'Look around' : L.clock > 1 || again ? 'Go on' : 'Play';
    $('text').textContent = touch ? HELP.touch : HELP.keys;
    $('go').focus();
  };
  $('go').onclick = () => {
    wake();
    menu(false);
  };
  $('again').onclick = () => {
    if (!L.won && !sure) {
      ask(true);
      return;
    }
    forget();
    location.reload();
  };
  $('pause').onclick = (e) => {
    e.currentTarget.blur();
    menu(true);
  };
  $('sound').onclick = () => {
    $('sound').textContent = toggleSound() ? 'Sound off' : 'Sound on';
  };
  $('full').onclick = () =>
    document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
  return menu;
}
