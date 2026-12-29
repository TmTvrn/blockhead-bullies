// The player's hands: keys, mouse, touch and gamepad. Turns them into presses of A and one direction in the world.
//   const hands = makeHands({ A, V, el, playing, menu, go, again, left })     A = sim.js, V = camera.js, el = the canvas
//     menu(on)   open or shut the menu       go(-1 | 1)   another bully       again()   once more       left()   the page is not looked at any more
//     hands.playing    false: presses do nothing       hands.steer()   once a picture, fills hands.want       hands.drop()   lets go of everything
import { thumbButton, thumbStick } from '../../shared/thumbs.js';
const { sin, cos, min, max, hypot, exp, abs, atan2, round, PI } = Math,
  wrap = (a) => a - 2 * PI * round(a / (2 * PI)),
  clamp = (x, a, b) => min(b, max(a, x));
export function makeHands({ A, V, el, playing, menu, go, again, left }) {
  let drag = null,
    padWas = 0;
  const keys = new Set(),
    stick = thumbStick(),
    want = { x: 0, z: 0 },
    GO = {
      KeyW: [0, 1],
      ArrowUp: [0, 1],
      KeyS: [0, -1],
      ArrowDown: [0, -1],
      KeyA: [-1, 0],
      ArrowLeft: [-1, 0],
      KeyD: [1, 0],
      ArrowRight: [1, 0],
    },
    DO = { Space: 'jump', KeyJ: 'hands', KeyX: 'hands', KeyK: 'clap', KeyC: 'clap' };
  const press = (n) => {
      if (me.playing) A.press[n]();
    },
    release = (n) => A.release[n]?.(),
    byHand = { t: 9 },
    turn = (x, y) => {
      V.turn(x, y);
      byHand.t = 0;
    },
    hold = { yaw: PI, way: 0, on: false, t: 0 };
  let last = 0;
  function bearing(x, y, m, now) {
    const t = A.stage.time,
      dt = clamp(t - last, 0, 0.1);
    last = t;
    byHand.t += dt;
    if (m < 0.25) {
      hold.on = false;
      hold.yaw = now;
      return now;
    }
    const way = atan2(x, y);
    if (!hold.on || abs(wrap(way - hold.way)) > 0.45 || byHand.t < 0.3) {
      hold.on = true;
      hold.way = way;
      hold.yaw = now;
      hold.t = 0;
      return now;
    }
    hold.t = A.stage.hero.state === 'ground' ? hold.t + dt : 0;
    if (hold.t > 0.6) hold.yaw += clamp(wrap(now - hold.yaw), -1.8 * dt, 1.8 * dt);
    return hold.yaw;
  }
  function steer() {
    let x = stick.x,
      y = stick.y;
    const pad = [...(navigator.getGamepads?.() ?? [])].find(Boolean);
    if (pad) {
      const d = (i) => pad.buttons[i]?.pressed,
        now =
          (d(0) ? 1 : 0) |
          (d(1) || d(2) || d(7) ? 2 : 0) |
          (d(3) || d(5) ? 4 : 0) |
          (d(9) ? 8 : 0) |
          (d(14) ? 16 : 0) |
          (d(15) ? 32 : 0) |
          (d(8) ? 64 : 0),
        yes = now & ~padWas,
        up = padWas & ~now;
      padWas = now;
      if (yes & 1) me.playing ? press('jump') : menu(false);
      if (yes & 2) press('hands');
      if (yes & 4) press('clap');
      if (yes & 8) menu(me.playing);
      if (yes & 16) go(-1);
      if (yes & 32) go(1);
      if (yes & 64) again();
      if (up & 1) release('jump');
      if (up & 2) release('hands');
      if (hypot(pad.axes[0], pad.axes[1]) > 0.18) {
        x += pad.axes[0];
        y -= pad.axes[1];
      }
      if (abs(pad.axes[2]) > 0.15) turn(-pad.axes[2] * 0.045, 0);
      if (abs(pad.axes[3]) > 0.15) turn(0, pad.axes[3] * 0.025);
    }
    for (const k of keys)
      if (GO[k]) {
        x += GO[k][0];
        y += GO[k][1];
      }
    const l = max(1, hypot(x, y)),
      now = atan2(V.dir.x, V.dir.z),
      c = bearing(x, y, hypot(x, y), now);
    x /= l;
    y /= l;
    want.x = sin(c) * y - cos(c) * x;
    want.z = cos(c) * y + sin(c) * x;
    return want;
  }
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  el.addEventListener('pointerdown', (e) => {
    el.setPointerCapture(e.pointerId);
    if (e.button === 2) return press('clap');
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0, at: performance.now(), hit: false };
    const f = A.stage.focus;
    if (e.pointerType === 'mouse' && f && !f.hp && !A.stage.hero.carry) {
      drag.hit = true;
      press('hands');
    }
  });
  el.addEventListener('pointermove', (e) => {
    if (drag?.id !== e.pointerId) return;
    drag.far += abs(e.clientX - drag.x) + abs(e.clientY - drag.y);
    if (drag.far >= 6) turn(-(e.clientX - drag.x) * 0.006, (e.clientY - drag.y) * 0.004);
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
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  el.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      V.zoom = clamp(V.zoom * exp(e.deltaY * 0.001), 0.6, 1.8);
    },
    { passive: false },
  );
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (!e.repeat) menu(me.playing);
      return;
    }
    if (!me.playing) return;
    if (GO[e.code]) {
      e.preventDefault();
      keys.add(e.code);
    } else if (DO[e.code]) {
      e.preventDefault();
      if (!e.repeat) press(DO[e.code]);
    } else if (!e.repeat && e.code === 'KeyR') again();
    else if (!e.repeat && e.code === 'KeyQ') go(-1);
    else if (!e.repeat && e.code === 'KeyE') go(1);
  });
  addEventListener('keyup', (e) => {
    keys.delete(e.code);
    if (DO[e.code]) release(DO[e.code]);
  });
  const away = () => {
    keys.clear();
    A.release.all();
    left();
  };
  addEventListener('blur', away);
  document.addEventListener('visibilitychange', () => document.hidden && away());
  addEventListener('gamepaddisconnected', away);
  for (const [id, n] of [
    ['tjump', 'jump'],
    ['thand', 'hands'],
    ['tclap', 'clap'],
  ])
    thumbButton(
      id,
      () => press(n),
      () => release(n),
    );
  const me = {
    playing,
    want,
    steer,
    drop() {
      A.release.all();
      keys.clear();
      drag = null;
    },
  };
  return me;
}
