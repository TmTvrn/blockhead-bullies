// The player's hands: keys, mouse, touch and gamepad become a stick and three buttons.
//   play = { on, bot }: whether the game runs, who plays instead     menu(on) opens and closes the menu     wake(): the first press starts the sound
const { sin, cos, min, max, hypot, abs, atan2, round, exp, PI } = Math;
const $ = (id) => document.getElementById(id);
const clamp = (x, a, b) => min(b, max(a, x));
const wrap = (a) => a - 2 * PI * round(a / (2 * PI));

const GO = {
  KeyW: [0, 1],
  ArrowUp: [0, 1],
  KeyS: [0, -1],
  ArrowDown: [0, -1],
  KeyA: [-1, 0],
  ArrowLeft: [-1, 0],
  KeyD: [1, 0],
  ArrowRight: [1, 0],
};
const DO = { Space: 'jump', KeyJ: 'hands', KeyX: 'hands', KeyK: 'clap', KeyC: 'clap' };
const PAD = { jump: [0], hands: [1, 2, 7], clap: [3, 5], menu: [9] };

// Not always the first place: that one may be empty.
function firstPad() {
  for (const pad of navigator.getGamepads?.() ?? []) if (pad) return pad;
  return null;
}

export function makeHands({ L, play, camera, canvas, still, menu, wake }) {
  const keys = new Set(),
    stick = { id: null, x: 0, y: 0 }, // the one on the glass
    want = { x: 0, z: 0 };
  let drag = null;

  const press = (n) => {
    if (!play.on) return;
    if (L.show) {
      L.skipFilm();
      return;
    }
    wake();
    L.press[n]();
  };
  const release = (n) => L.release[n]?.();

  // A held stick keeps the direction it was pushed in, also when the camera turns in mid-air. On the ground it slowly follows the camera again.
  const hold = { yaw: PI, way: 0, on: false, t: 0, last: 0 };
  function bearing(x, y, far, now) {
    const dt = min(0.1, L.time - hold.last);
    hold.last = L.time;
    if (far < 0.25) {
      hold.on = false;
      hold.yaw = now;
      return now;
    }
    const way = atan2(x, y);
    if (!hold.on || abs(wrap(way - hold.way)) > 0.45 || camera.own.idle < 0.3) {
      hold.on = true;
      hold.way = way;
      hold.yaw = now;
      hold.t = 0;
      return now;
    }
    hold.t = L.s.hero.state === 'ground' ? hold.t + dt : 0;
    if (hold.t > 0.6) hold.yaw += clamp(wrap(now - hold.yaw), -1.8 * dt, 1.8 * dt);
    return hold.yaw;
  }

  const padWas = {};
  // `move` gets what the left stick says; the menu asks without it.
  function readPad(move) {
    const pad = firstPad();
    if (!pad) return;
    const down = [],
      up = [];
    for (const n in PAD) {
      const is = PAD[n].some((i) => pad.buttons[i]?.pressed);
      if (is && !padWas[n]) down.push(n);
      if (!is && padWas[n]) up.push(n);
      padWas[n] = is;
    }
    for (const n of down)
      if (n === 'menu' && play.on) menu(true);
      else if (!play.on && (n === 'menu' || n === 'jump')) {
        wake();
        menu(false);
      } else if (n === 'jump' && play.on && $('stay')?.closest('.on'))
        $('stay').click(); // the card at the end
      else press(n);
    for (const n of up) if (n === 'jump' || n === 'hands') release(n);
    if (!move) return;
    const [x, y, turn, tilt] = pad.axes;
    if (hypot(x, y) > 0.18) {
      move.x += x;
      move.y -= y;
    }
    if (abs(turn) > 0.15) camera.turn(-turn * 0.045, 0);
    if (abs(tilt) > 0.15) camera.turn(0, tilt * 0.025);
  }
  // steer() is only asked while the game runs. In the menu the pad is read here, picture by picture, or it could not start the game.
  let inMenu = false;
  function watchMenu() {
    inMenu = !play.on;
    if (!inMenu) return;
    readPad(null);
    requestAnimationFrame(watchMenu);
  }
  // Where he shall go, once a step.
  function steer() {
    const move = { x: stick.x, y: stick.y };
    readPad(move);
    for (const k of keys) {
      move.x += GO[k][0];
      move.y += GO[k][1];
    }
    const far = hypot(move.x, move.y),
      now = L.show ? hold.yaw : camera.heading(),
      c = bearing(move.x, move.y, far, now),
      x = move.x / max(1, far),
      y = move.y / max(1, far);
    want.x = sin(c) * y - cos(c) * x;
    want.z = cos(c) * y + sin(c) * x;
    return want;
  }

  listenToMouse();
  listenToKeys();
  listenToGlass();
  const away = () => {
    keys.clear();
    L.release.all();
    if (play.on && !play.bot && !still) menu(true);
  };
  addEventListener('blur', away);
  document.addEventListener('visibilitychange', () => document.hidden && away());
  addEventListener('gamepaddisconnected', away);

  // Drag to look round, click to punch. A click at something to grab takes hold as long as the button is down.
  function listenToMouse() {
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('pointerdown', (e) => {
      canvas.setPointerCapture(e.pointerId);
      if (e.button === 2) {
        press('clap');
        return;
      }
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0, at: performance.now(), hit: false };
      const f = L.s.focus;
      if (e.pointerType === 'mouse' && f && !f.hp && !L.s.hero.carry) {
        drag.hit = true;
        press('hands');
      }
    });
    canvas.addEventListener('pointermove', (e) => {
      if (drag?.id !== e.pointerId) return;
      drag.far += abs(e.clientX - drag.x) + abs(e.clientY - drag.y);
      if (drag.far < 6) return;
      camera.turn(-(e.clientX - drag.x) * 0.006, (e.clientY - drag.y) * 0.004);
      drag.x = e.clientX;
      drag.y = e.clientY;
    });
    const up = (e) => {
      if (drag?.id !== e.pointerId) return;
      const d = drag;
      drag = null;
      if (e.pointerType !== 'mouse') return;
      if (d.hit) release('hands');
      else if (d.far < 6 && performance.now() - d.at < 300) {
        press('hands');
        setTimeout(() => release('hands'), 60);
      }
    };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    const wheel = (e) => {
      e.preventDefault();
      camera.zoom(exp(e.deltaY * 0.001));
    };
    canvas.addEventListener('wheel', wheel, { passive: false });
  }
  function listenToKeys() {
    addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (!e.repeat) menu(play.on);
        return;
      }
      if (!play.on) return;
      if (GO[e.code]) {
        e.preventDefault();
        keys.add(e.code);
      } else if (DO[e.code]) {
        e.preventDefault();
        if (!e.repeat) press(DO[e.code]);
      }
    });
    addEventListener('keyup', (e) => {
      keys.delete(e.code);
      if (DO[e.code]) release(DO[e.code]);
    });
  }
  // The stick and the three buttons on a telephone.
  function listenToGlass() {
    for (const [id, n] of Object.entries({ tjump: 'jump', thand: 'hands', tclap: 'clap' })) {
      const button = $(id);
      button.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        button.setPointerCapture(e.pointerId);
        press(n);
      });
      for (const x of ['pointerup', 'pointercancel']) button.addEventListener(x, () => release(n));
    }
    const ring = $('stick'),
      nub = $('nub');
    const tilt = (e) => {
      const r = ring.getBoundingClientRect(),
        k = r.width / 2;
      let x = (e.clientX - r.left - k) / (k * 0.75),
        y = (e.clientY - r.top - k) / (k * 0.75);
      const l = max(1, hypot(x, y));
      x /= l;
      y /= l;
      stick.x = x;
      stick.y = -y;
      nub.style.transform = `translate(${x * k * 0.55}px,${y * k * 0.55}px)`;
    };
    ring.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      ring.setPointerCapture(e.pointerId);
      stick.id = e.pointerId;
      tilt(e);
    });
    ring.addEventListener('pointermove', (e) => e.pointerId === stick.id && tilt(e));
    for (const n of ['pointerup', 'pointercancel'])
      ring.addEventListener(n, () => {
        Object.assign(stick, { id: null, x: 0, y: 0 });
        nub.style.transform = '';
      });
  }
  return {
    steer,
    // the menu has come up: a finger that is still down turns nothing any more
    letGo() {
      drag = null;
      if (!inMenu) watchMenu();
    },
  };
}
