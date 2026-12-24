const { sin, cos, PI, exp, abs, max, hypot } = Math;
const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function controls(pip, renderer, view, openingPose) {
  const me = pip.me;
  // ---- controls
  const keys = new Set(),
    stick = { id: null, x: 0, y: 0 },
    want = { x: 0, z: 0, jump: false },
    MOVES = {
      KeyW: [0, 1],
      ArrowUp: [0, 1],
      KeyS: [0, -1],
      ArrowDown: [0, -1],
      KeyA: [-1, 0],
      ArrowLeft: [-1, 0],
      KeyD: [1, 0],
      ArrowRight: [1, 0],
    };
  const go = () => {
    view.opening = false;
    document.body.classList.add('off');
    $('picture').setAttribute('aria-pressed', 'false');
  };
  let padKeys = 0;
  function steer() {
    let x = stick.x,
      y = stick.y;
    const pad = navigator.getGamepads?.()[0];
    if (pad) {
      const down = (i) => pad.buttons[i]?.pressed;
      const now = Number(down(0)) | (down(1) || down(2) ? 2 : 0) | (down(3) || down(5) ? 4 : 0);
      const edge = now & ~padKeys;
      if (edge & 1) jump();
      if (edge & 2) hit();
      if (edge & 4) clap();
      if (padKeys & ~now & 1) unjump();
      padKeys = now;
      if (hypot(pad.axes[0], pad.axes[1]) > 0.18) {
        x += pad.axes[0];
        y -= pad.axes[1];
      }
      x += (down(15) ? 1 : 0) - (down(14) ? 1 : 0);
      y += (down(12) ? 1 : 0) - (down(13) ? 1 : 0);
    } else if (padKeys) {
      padKeys = 0;
      unjump();
    }
    for (const k of keys) if (MOVES[k]) ((x += MOVES[k][0]), (y += MOVES[k][1]));
    const l = max(1, hypot(x, y)),
      // While the picture's camera still looks on, up means up in the picture.
      a = view.k < 0.5 ? PI : view.yaw;
    x /= l;
    y /= l;
    want.x = sin(a) * y - cos(a) * x;
    want.z = cos(a) * y + sin(a) * x;
    if (x || y) go();
  }
  const jump = () => (go(), (want.jump = true), pip.jump()),
    unjump = () => (want.jump = false),
    hit = () => (go(), pip.fire()),
    unhit = () => {};
  const clap = () => {
    go();
    pip.clap();
  };
  const home = () => {
    pip.reset();
    Object.assign(view, { opening: true, yaw: PI, x: me.x, y: me.y, z: me.z });
    openingPose();
    me.turn = PI;
    $('picture').setAttribute('aria-pressed', 'true');
  };
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const onButton = e.target.tagName === 'BUTTON';
    if (MOVES[e.code]) {
      keys.add(e.code);
      e.preventDefault();
    } else if (e.repeat) return;
    else if (e.code === 'KeyC' || (e.code === 'Space' && !onButton)) (e.preventDefault(), jump());
    else if (['KeyJ', 'KeyV'].includes(e.code)) hit();
    else if (e.code === 'KeyR') home();
    else if (['KeyK', 'KeyX'].includes(e.code)) clap();
    else if (e.code === 'KeyF') $('picture').click();
    else if (e.code === 'KeyQ') $('quality').click();
  });
  addEventListener('keyup', (e) => {
    keys.delete(e.code);
    if (e.code === 'Space' || e.code === 'KeyC') unjump();
    if (['KeyJ', 'KeyV'].includes(e.code)) unhit();
  });
  addEventListener('blur', () => (keys.clear(), unjump(), unhit()));
  const press = (el, on, off) => {
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      on();
    });
    for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, off);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('keydown', (e) => ['Enter', 'Space'].includes(e.code) && !e.repeat && (e.preventDefault(), on()));
    el.addEventListener('keyup', (e) => ['Enter', 'Space'].includes(e.code) && off());
  };
  press($('clap'), clap, () => {});
  press($('jump'), jump, unjump);
  press($('punch'), hit, unhit);
  const pad = $('stick'),
    nub = $('nub'),
    tilt = (e) => {
      const b = pad.getBoundingClientRect(),
        r = b.width / 2;
      let x = (e.clientX - b.left - r) / (r * 0.75),
        y = (e.clientY - b.top - r) / (r * 0.75);
      const l = max(1, hypot(x, y));
      x /= l;
      y /= l;
      const live = hypot(x, y) > 0.14;
      stick.x = live ? x : 0;
      stick.y = live ? -y : 0;
      nub.style.transform = `translate(${x * r * 0.55}px,${y * r * 0.55}px)`;
    };
  pad.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    pad.setPointerCapture(e.pointerId);
    stick.id = e.pointerId;
    tilt(e);
  });
  pad.addEventListener('pointermove', (e) => e.pointerId === stick.id && tilt(e));
  for (const n of ['pointerup', 'pointercancel'])
    pad.addEventListener(n, (e) => {
      if (e.pointerId !== stick.id) return;
      Object.assign(stick, { id: null, x: 0, y: 0 });
      nub.style.transform = '';
    });
  // Drag anywhere else to look around.
  const el = renderer.domElement;
  let drag = null,
    clickStart;
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  el.addEventListener('pointerup', (e) => {
    if (
      e.pointerType === 'mouse' &&
      e.button === 0 &&
      clickStart &&
      hypot(e.clientX - clickStart[0], e.clientY - clickStart[1]) < 6
    )
      hit();
    clickStart = null;
  });

  el.addEventListener('pointerdown', (e) => {
    if (e.button === 2) return clap();
    clickStart = [e.clientX, e.clientY];
    el.setPointerCapture(e.pointerId);
    drag = [e.pointerId, e.clientX, e.clientY];
  });
  el.addEventListener('pointermove', (e) => {
    if (!drag || drag[0] !== e.pointerId) return;
    if (view.opening && abs(e.clientX - drag[1]) + abs(e.clientY - drag[2]) < 8) return;
    if (clickStart && hypot(e.clientX - clickStart[0], e.clientY - clickStart[1]) >= 6) clickStart = null;
    go();
    view.yaw -= (e.clientX - drag[1]) * 0.006;
    view.pitch = clamp(view.pitch + (e.clientY - drag[2]) * 0.004, 0.06, 1.1);
    view.held = 1.6;
    drag = [e.pointerId, e.clientX, e.clientY];
  });
  for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, () => (drag = null));
  el.addEventListener('wheel', (e) => (e.preventDefault(), (view.far = clamp(view.far * exp(e.deltaY * 0.001), 6, 20))), {
    passive: false,
  });
  $('picture').onclick = () => {
    if (view.opening) go();
    else home();
  };
  $('again').onclick = home;
  return { steer, want };
}
