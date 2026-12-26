// The showroom: every finished bully on one page, one dressed at a time. Built by tools/showroom.mjs, which hands over CREW; markup and looks in showroom.html.
//   He arrives at once in plain paint, then the last one's maps are already gone and his own are baked: never more than two bodies, one baked sheet.
//   ?still = no clock, for tests and pictures; ?size=512 smaller sheet (256 is for quick tests, the paint falls apart); ?quality=low|high; #name opens with him.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CREW } from 'the-crew';
import { makeRoom } from '../../hero-v2/room.js';
import { dress, rough, PLAIN, SCALE } from '../../bullies-v2/rig.js';
import { player, REEL as REELS } from '../../bullies-v2/reel.js';
import { makeFx } from '../../bullies-v2/fx/fx.js';
import { clock } from '../kit/stuff.js';
import { TEARS } from '../kit/fight.js';
import { makeNoise } from '../noise/ear.js';
import { makeBout } from './fight-mode.js';
const { sin, cos, tan, min, max, abs, exp, hypot, round, floor, PI } = Math,
  $ = (id) => document.getElementById(id),
  clamp = (x, a, b) => min(b, max(a, x)),
  q = new URLSearchParams(location.search),
  wait = (ms) => new Promise((r) => setTimeout(r, ms));
const still = q.has('still'),
  calm = matchMedia('(prefers-reduced-motion:reduce)').matches,
  weak = matchMedia('(pointer:coarse)').matches,
  make = (tag, o, ...kids) => {
    const e = Object.assign(document.createElement(tag), o);
    e.append(...kids);
    return e;
  };
const LEVELS = [
    { fine: 0, shadow: 1024, pixel: 0.75 },
    { fine: 1, shadow: 1024, pixel: 1 },
    { fine: 1, shadow: 2048, pixel: 1.5 },
    { fine: 2, shadow: 2048, pixel: 2 },
  ],
  asked = { low: 0, high: 3 }[q.get('quality')],
  size = max(256, +(q.get('size') ?? (weak ? 1024 : 2048))),
  FOV = 24,
  HALF = tan((FOV * PI) / 360),
  PIC = 168;
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(FOV, 1, 0.05, 200),
  eye = new T.PerspectiveCamera(FOV, 1, 0.05, 200),
  crew = new Map(),
  broken = new Map(),
  black = new T.MeshBasicMaterial({ color: '#0d0c10' });

// Glow, steam, slime on the floor: whatever is only air lives on layer 1, which the silhouettes leave out. Glass stays, it belongs to his outline.
const air = (m) => m.transparent && (!m.isMeshPhysicalMaterial || m.polygonOffset || m.blending === T.AdditiveBlending);
for (const c of [camera, eye]) c.layers.enable(1);
async function start() {
  let renderer;
  try {
    renderer = new T.WebGLRenderer({
      canvas: $('stage'),
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: still,
    });
  } catch {
    throw new Error('this browser has 3D graphics (WebGL) switched off.');
  }
  const room = makeRoom(renderer, scene),
    fx = makeFx(scene, { reduce: calm }),
    tidy = () => {
      for (const k in room.raw) (room.raw[k].dispose(), delete room.raw[k]);
    },
    fixed = new Set(scene.children),
    noise = makeNoise().hear(fx);
  tidy();
  for (const c of CREW) {
    try {
      const b = c.load ? { ...(await c.load()), id: c.id } : c;
      if (!b.CARD?.name || !b.REEL || !Object.keys(b.REEL).length) throw new Error('empty CARD or REEL');
      if (!crew.has(b.id)) {
        REELS[b.id] = b.REEL;
        crew.set(b.id, b);
      }
    } catch (e) {
      broken.set(c.id, e.message);
      console.info(`${c.id} stays away: ${e.message}`);
    }
  }
  const ids = [...crew.keys()],
    view = { yaw: 0.5, pitch: 0.12, zoom: 1, lift: 0, turn: 0, far: 8, y: 1 },
    aim = { zoom: 1, lift: 0 };
  let stage = [],
    want = '',
    have = '',
    busy = false,
    inRow = false,
    level = asked ?? (weak ? 1 : 3),
    pixel = 1,
    frees = [],
    rest = 0,
    frames = 0,
    home = '',
    spot = 0,
    roam = 0,
    W = 1,
    H = 1,
    frame = { top: 0, low: 0 },
    blasts = 0,
    attack = 0;
  const bout = makeBout({
    scene,
    camera,
    fx,
    noise,
    calm,
    size: () => [W, H],
    wide: (k) => {
      aim.zoom = k;
      aim.lift = 0;
    },
    change(on) {
      attack = roam = 0;
      aim.zoom = 1;
      aim.lift = 0;
      if (on) tell(false);
      measure();
    },
  });
  let eager = false;
  const emit = fx.emit;
  fx.emit = (n, o) => {
    if (n === 'blast') blasts++;
    emit(n, o);
  };

  // ---- bodies
  // Plain paint has one mesh per part: parts of one kind on one joint become one.
  function fewer(parts) {
    const sets = new Map(),
      out = [];
    for (const p of parts) {
      const k = `${p.node}|${p.kind}`;
      if (p.mesh || !p.geometry.index) out.push(p);
      else sets.has(k) ? sets.get(k).push(p) : sets.set(k, [p]);
    }
    for (const l of sets.values()) {
      for (const p of l)
        for (const k in p.geometry.attributes) if (k !== 'position' && k !== 'normal') p.geometry.deleteAttribute(k);
      const g = l.length > 1 && mergeGeometries(l.map((p) => p.geometry));
      if (g) out.push({ ...l[0], geometry: g });
      else out.push(...l);
    }
    return out;
  }
  function body(id, painted) {
    const c = crew.get(id),
      m = c.makeModel(),
      rig = painted
        ? dress(renderer, id, m.nodes, m.parts, {
            size,
            rays: still ? 16 : 48,
            anisotropy: weak ? 4 : 8,
            scars: m.marks ?? [],
            tears: TEARS,
          })
        : rough(id, m.nodes, fewer(m.parts)),
      me = Object.assign({}, m, rig),
      state = {
        time: 0,
        phase: 'idle',
        p: 0,
        move: 0,
        flash: 0,
        mode: '',
        yaw: 0,
        enraged: false,
        locked: false,
        reduce: calm,
        extra: { calm: true },
      },
      b = { id, c, me, rig, state, painted, x: 0, player: player(id, state), gone: false };
    // Props that somebody forgot to give a shadow.
    if (painted)
      for (const o of rig.own)
        if (o.material.isMeshStandardMaterial && !o.material.transparent) o.castShadow = o.receiveShadow = true;
    me.root.traverse((o) => {
      if (o.isMesh && [o.material].flat().every(air)) o.layers.set(1);
    });
    me.live ??= {};
    b.act = c.makeActing(me);
    b.wires = fx.wire(me);
    noise.watch(b);
    if (painted) me.paint.shared.uFine.value = LEVELS[level].fine;
    b.act.pose(state);
    b.size = sizeOf(b);
    return b;
  }
  // [half width, height, camera distance]: his CARD's, but never less than he measures at rest. `calm` keeps the rest alone, for the line-up and the small pictures.
  function sizeOf(b) {
    b.me.root.updateMatrixWorld(true);
    const x = new T.Box3().setFromObject(b.me.root),
      w = clamp(max(-x.min.x, x.max.x), 0.4, 5),
      h = clamp(x.max.y, 0.6, 7),
      s = b.c.CARD.size,
      ok = Array.isArray(s) && s.length > 2 && s.every((k) => k > 0.1 && k < 60);
    b.calm = [w, h];
    return ok ? [max(w, s[0]), max(h, s[1]), s[2]] : [w, h, max(w * 1.3, h * 0.75) / HALF];
  }
  // Everything of his leaves the graphics card. His two paints wait in `frees` until the next one wears the same programs, else they would be compiled again.
  function free(b) {
    noise.forget(b);
    b.wires.free();
    const own = new Set(),
      pics = new Set();
    b.me.root.removeFromParent();
    b.me.root.traverse((o) => {
      o.geometry?.dispose();
      if (o.isInstancedMesh) o.dispose();
      o.skeleton?.dispose();
      for (const m of [o.material ?? []].flat()) own.add(m);
      if (o.customDepthMaterial) own.add(o.customDepthMaterial);
    });
    for (const m of own) {
      if (Object.values(PLAIN).includes(m)) continue;
      for (const v of [...Object.values(m), ...Object.values(m.uniforms ?? {}).map((u) => u?.value)])
        if (v?.isTexture) pics.add(v);
      b.painted ? frees.push(m) : m.dispose();
    }
    for (const t of pics) t.renderTarget ? t.renderTarget.dispose() : t.dispose();
    b.me.maps?.dispose();
    b.me.damage?.texture.renderTarget?.dispose();
  }
  function clear() {
    bout.stop();
    attack = roam = 0;
    for (const b of stage) free(b);
    stage = [];
    for (const o of [...scene.children])
      if (!fixed.has(o)) {
        o.removeFromParent();
        o.traverse((x) => {
          x.geometry?.dispose();
          x.material?.dispose?.();
        });
      }
    for (let i = 0; i < 30; i++) fx.tick(0.1, camera); /* old smoke goes too */
  }
  const lose = (id, e) => {
    broken.set(id, e.message);
    console.info(`${id} broke: ${e.stack}`);
  };

  // ---- who is on stage. `want` is a name, or 'row:n' for page n of the line-up; only the newest wish is worked on.
  const per = () => clamp(floor(W / 118), 3, 8),
    pages = () => Math.ceil(ids.length / per()),
    isRow = (x) => x.startsWith('row:'),
    group = (x) => {
      const n = +x.slice(4) * per();
      return ids.slice(n, n + per());
    };
  // A page of the line-up depends on the width too: `key` tells one from the other. `home` is who comes back after the line-up, `spot` who the page was opened for: turning the phone there and back ends on the same page.
  const key = () => (isRow(want) ? `${want}/${per()}` : want);
  function show(id, turned) {
    if (isRow(id)) {
      want = `row:${clamp(+id.slice(4) || 0, 0, pages() - 1)}`;
      if (!turned) spot = +want.slice(4) * per();
    } else want = home = id;
    label();
    return work();
  }
  let job = null;
  const work = () =>
    (job ??= (async () => {
      while (key() !== have) {
        const id = want,
          k = key();
        try {
          await (isRow(id) ? line(id) : solo(id));
        } catch (e) {
          lose(id, e);
          say(`${crew.get(id)?.CARD.name ?? 'He'} could not be built.`, true);
        }
        have = k;
      }
    })().finally(() => (job = null)));
  async function solo(id) {
    clear();
    eager = inRow = false;
    mode();
    say('Painting him…');
    const r = body(id, false);
    stage = [r];
    scene.add(r.me.root);
    fit();
    aim.zoom = 1;
    aim.lift = 0;
    view.yaw = 0.5;
    view.pitch = 0.12;
    view.turn = 0;
    if (calm || still) settle();
    if (still) await wait(0);
    else {
      const n = frames;
      await wait(200);
      for (let i = 0; i < 40 && frames < n + 2; i++) await wait(25);
    }
    /* he is seen before the paint takes the machine */ if (want !== id) return;
    const t0 = performance.now(),
      d = body(id, true);
    try {
      await renderer.compileAsync(d.me.root, camera, scene);
    } catch (e) {
      free(d);
      throw e;
    }
    if (want !== id) return free(d);
    d.ms = round(performance.now() - t0);
    d.state.time = r.state.time;
    stage = [d];
    scene.add(d.me.root);
    free(r);
    for (const m of frees) if (!d.rig.meshes.some((x) => x.material === m)) m.dispose();
    frees = [];
    say('');
    picture(d);
    const clip = r.player.name;
    if (eager) bout.start(d);
    else if (clip) play(clip);
    else if (!calm && !still) attack = 0.35;
  }
  async function line(id) {
    clear();
    inRow = true;
    mode();
    view.yaw = 0.35;
    view.pitch = 0.08;
    view.turn = 0;
    aim.zoom = 1;
    aim.lift = 0;
    $('names').replaceChildren();
    const list = group(id),
      page = key();
    for (const k of list) {
      say(`Lining up ${stage.length + 1} of ${list.length}…`);
      try {
        const b = body(k, false);
        stage.push(b);
        scene.add(b.me.root);
        b.tag = make('button', { textContent: b.c.CARD.name, onclick: () => show(k) });
        $('names').append(b.tag);
      } catch (e) {
        lose(k, e);
      }
      const wide = stage.reduce((s, b) => s + b.calm[0] * 2 + 0.25, 0);
      let x = -wide / 2;
      for (const b of stage) {
        b.x = x + b.calm[0] + 0.125;
        x += b.calm[0] * 2 + 0.25;
      }
      fit();
      if (calm || still) settle();
      if (!$('strip').querySelector(`[data-id="${k}"].seen`) && stage.at(-1)?.id === k) picture(stage.at(-1));
      await wait(0);
      if (key() !== page) return;
    }
    say('');
    label();
  }
  const move = (d) =>
    show(
      inRow || isRow(want)
        ? `row:${(+want.slice(4) + d + pages()) % pages()}`
        : ids[(ids.indexOf(want) + d + ids.length) % ids.length],
    );
  // Asked while he is still being painted: as soon as he is ready.
  const fight = () => {
    if (bout.on) bout.stop();
    else if (inRow || isRow(want)) return;
    else if (stage[0]?.painted && !job) bout.start(stage[0]);
    else eager = true;
  };
  const toggle = () => show(isRow(want) ? home || group(want)[0] : `row:${floor(ids.indexOf(want) / per())}`);

  // ---- words and buttons
  const say = (t, sad) => {
    $('busy').textContent = t;
    $('busy').classList.toggle('sad', !!sad);
  };
  const button = (text, press, o) => make('button', { className: 'pill', textContent: text, onclick: press, ...o });
  function label() {
    const row = isRow(want),
      c = crew.get(want)?.CARD,
      list = row ? group(want) : [want],
      clips = row
        ? list.map((k) => Object.keys(crew.get(k).REEL)).reduce((a, b) => a.filter((x) => b.includes(x)))
        : Object.keys(crew.get(want).REEL);
    $('name').textContent = row ? 'Line-up' : c.name;
    $('says').textContent = row ? 'Drag to turn them all. Tap one to meet him.' : (c.line ?? '');
    $('count').textContent = row
      ? `Page ${+want.slice(4) + 1} of ${pages()}`
      : `${ids.indexOf(want) + 1} of ${ids.length}`;
    $('more').replaceChildren(
      ...[
        ['Weapon', c?.weapon],
        ['Disarm', c?.tool],
        ['Afterwards', c?.helps],
      ]
        .filter((x) => x[1])
        .flatMap(([a, b]) => [make('dt', { textContent: a }), make('dd', { textContent: b })]),
    );
    $('clips').replaceChildren(
      ...(row ? ['Attack!', ...clips] : clips).map((x, i) =>
        button(x, () => play(x), { className: i ? 'pill' : 'pill main' }),
      ),
    );
    $('clips').scrollLeft = 0;
    mark();
    for (const t of $('strip').children) {
      const on = list.includes(t.dataset.id);
      t.setAttribute('aria-current', on);
      t.tabIndex = t.dataset.id === list[0] ? 0 : -1;
    }
    const s = $('strip'),
      t = s.querySelector(`[data-id="${list[0]}"]`),
      to = row ? t.offsetLeft - 12 : t.offsetLeft - (s.clientWidth - t.offsetWidth) / 2;
    if (s.contains(document.activeElement)) t.focus({ preventScroll: true });
    s.scrollTo({ left: to, behavior: calm || still ? 'auto' : 'smooth' });
    try {
      history.replaceState(null, '', '#' + want);
    } catch {
      /* some viewers forbid it */
    }
    measure();
  }
  const mode = () => {
    document.body.classList.toggle('row', inRow);
    $('line').setAttribute('aria-pressed', inRow);
    if (!inRow) dark(false);
    measure();
  };
  const mark = () => {
    const n = stage.find((b) => b.player.name)?.player.name ?? '',
      all = isRow(want);
    if (n === mark.was && mark.of === want) return;
    mark.was = n;
    mark.of = want;
    for (const o of $('clips').children) o.setAttribute('aria-pressed', !all && o.textContent === n);
  };
  function play(name) {
    attack = roam = 0;
    for (const b of stage) {
      const n = name === 'Attack!' && !b.c.REEL[name] ? Object.keys(b.c.REEL)[0] : name;
      if (!b.c.REEL[n]) continue;
      b.gone = false;
      blasts = 0;
      if (b.c.REEL[n][0][2]?.calm) b.state.time = 0;
      b.player.play(n);
    }
    mark();
  }
  const dark = (on) => {
    scene.overrideMaterial = on ? black : null;
    camera.layers[on ? 'disable' : 'enable'](1);
    fx.root.visible = room.floor.visible = !on;
    $('dark').setAttribute('aria-pressed', on);
  };
  const tell = (on) => {
    $('more').hidden = !on;
    $('tell').setAttribute('aria-expanded', on);
  };
  for (const id of ids) {
    const c = make('canvas', { width: PIC, height: PIC }),
      t = make(
        'button',
        { className: 'tile', title: crew.get(id).CARD.name, onclick: () => show(id) },
        c,
        make('span', { textContent: crew.get(id).CARD.name }),
      );
    t.dataset.id = id;
    $('strip').append(t);
  }
  for (const [n, label_, css] of [
    ['studio', 'Gray studio', '#a3a2a1'],
    ['sunset', 'Sunset', '#f08a4c'],
    ['neon', 'Neon', 'linear-gradient(120deg,#ff3c8e,#2f8dff)'],
  ]) {
    const i = make('i');
    i.style.background = css;
    $('rooms').append(make('button', { ariaLabel: label_, title: label_, onclick: () => paintRoom(n) }, i));
    $('rooms').lastChild.dataset.room = n;
  }
  const paintRoom = (n) => {
    room.set(n);
    tidy();
    for (const b of $('rooms').children) b.setAttribute('aria-pressed', b.dataset.room === n);
    document.documentElement.style.background = '#' + scene.background.getHexString();
  };
  $('prev').onclick = () => move(-1);
  $('next').onclick = () => move(1);
  $('line').onclick = toggle;
  $('fight').onclick = $('leave').onclick = fight;
  $('dark').onclick = () => dark(!scene.overrideMaterial);
  $('noise').onclick = () => $('noise').setAttribute('aria-pressed', noise.toggle());
  $('tell').onclick = () => tell($('more').hidden);
  for (const o of [$('strip'), $('clips')])
    o.addEventListener(
      'wheel',
      (e) => {
        if (abs(e.deltaY) > abs(e.deltaX)) o.scrollLeft += e.deltaY;
      },
      { passive: true },
    );

  // ---- small pictures: one at a time, in quiet moments, only for the tiles in sight
  function picture(b) {
    const to = $('strip').querySelector(`[data-id="${b.id}"]`),
      px = min(PIC, renderer.domElement.height),
      k = px / pixel,
      [w, h] = b.calm,
      alone = b.me.root.parent,
      shown = stage.map((s) => s.me.root.visible),
      back = scene.background,
      over = scene.overrideMaterial,
      floor_ = room.floor.visible,
      name = room.name,
      fxOn = fx.root.visible,
      turn = b.me.root.rotation.y,
      x = b.me.root.position.x;
    for (const s of stage) s.me.root.visible = false;
    scene.add(b.me.root);
    b.me.root.visible = true;
    b.me.root.rotation.y = 0;
    b.me.root.position.x = 0;
    room.set('studio');
    scene.background = new T.Color('#6f6e6d');
    scene.overrideMaterial = null;
    room.floor.visible = true;
    fx.root.visible = false;
    const d = (max(w * 1.05, h * 0.56) / HALF) * 1.06;
    eye.position.set(sin(0.45) * d, h * 0.46 + 0.14 * d, cos(0.45) * d);
    eye.lookAt(0, h * 0.46, 0);
    eye.updateMatrixWorld();
    light(w, h, 0);
    renderer.setViewport(0, 0, k, k);
    renderer.setScissor(0, 0, k, k);
    renderer.setScissorTest(true);
    renderer.render(scene, eye);
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, W, H);
    to.firstChild
      .getContext('2d')
      .drawImage(renderer.domElement, 0, renderer.domElement.height - px, px, px, 0, 0, PIC, PIC);
    to.classList.add('seen');
    if (alone) stage.forEach((s, i) => (s.me.root.visible = shown[i]));
    else {
      b.me.root.removeFromParent();
      stage.forEach((s, i) => (s.me.root.visible = shown[i]));
    }
    b.me.root.rotation.y = turn;
    b.me.root.position.x = x;
    room.set(name);
    scene.background = back;
    scene.overrideMaterial = over;
    room.floor.visible = floor_;
    fx.root.visible = fxOn;
    draw();
  }
  function next() {
    const s = $('strip'),
      a = s.scrollLeft - 40,
      z = a + s.clientWidth + 80,
      t = [...s.children].find(
        (o) =>
          !o.classList.contains('seen') &&
          !broken.has(o.dataset.id) &&
          o.offsetLeft + o.offsetWidth > a &&
          o.offsetLeft < z,
      );
    if (!t) return false;
    let b;
    try {
      b = body(t.dataset.id, false);
      picture(b);
    } catch (e) {
      lose(t.dataset.id, e);
    }
    if (b) free(b);
    return true;
  }

  // ---- camera and light
  function measure() {
    const p = $('panel').getBoundingClientRect(),
      t = $('rooms').getBoundingClientRect();
    document.documentElement.style.setProperty('--panel', `${round(p.height)}px`);
    frame = { top: t.bottom + 6, low: p.height };
    const mid = `${round((frame.top + max(frame.top + 90, H - frame.low)) / 2)}px`;
    if (measure.mid !== mid) document.documentElement.style.setProperty('--middle', (measure.mid = mid));
    fit();
  }
  function resize() {
    W = innerWidth;
    H = innerHeight;
    pixel = asked === undefined || !still ? min(devicePixelRatio, LEVELS[level].pixel) : 1;
    renderer.setPixelRatio(pixel);
    renderer.setSize(W, H, false);
    room.shadow(LEVELS[level].shadow);
    fx.size(H * pixel, FOV);
    for (const b of stage) if (b.painted) b.me.paint.shared.uFine.value = LEVELS[level].fine;
    measure();
  }
  // How far away everything fits into what the panel leaves free.
  function fit() {
    const clearH = max(90, H - frame.top - frame.low),
      k = H / clearH,
      a = W / H;
    if (!stage.length) return;
    if (inRow) {
      const wide = stage.reduce((s, b) => s + b.calm[0] * 2 + 0.25, 0),
        h = max(...stage.map((b) => b.calm[1]));
      aim.far = max(((wide / 2) * 1.04) / (HALF * a * (W > 640 ? 1 - 170 / W : 1)), (h * 0.62 * k) / HALF) + 1.2;
      aim.y = h * 0.45;
      aim.span = [wide / 2, h];
    } else {
      const [w, h, far] = stage[0].size;
      aim.far = max((h * 0.6 * k) / HALF, (w * 1.25) / (HALF * a), min(far * k * 0.86, far * 1.45), (far * 0.8) / a);
      aim.y = h * 0.48;
      aim.span = [w, h];
    }
  }
  function light(w, h, x) {
    const r = max(2.4, w * 1.5, h * 0.95),
      k = (r / 3.4) * 0.9;
    if (abs(room.key.shadow.camera.right - r) > 0.05) room.span(r, 26 * k);
    room.follow(x, 0, 0, k);
  }
  // Whoever would leave the picture in his move gets a step back of the camera, and is slowly let in again. Measured by the outermost corners of each piece.
  const corners = new WeakMap(),
    WAYS = [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
      [1, 1, 1],
      [1, 1, -1],
      [1, -1, 1],
      [-1, 1, 1],
    ].flatMap((w) => [w, w.map((x) => -x)]),
    c3 = new T.Vector3();
  let beat = 0;
  function outer(g) {
    // of a welded mesh: the outermost corners of every joint in it
    if (corners.has(g)) return corners.get(g);
    const P = g.attributes.position,
      I = g.attributes.skinIndex,
      sets = new Map();
    let best, at;
    for (let i = 0; i < P.count; i++) {
      const n = I ? I.getX(i) : 0;
      if (!sets.has(n)) sets.set(n, { best: WAYS.map(() => -1e9), at: WAYS.map(() => 0) });
      ({ best, at } = sets.get(n));
      const x = P.getX(i),
        y = P.getY(i),
        z = P.getZ(i);
      for (let j = 0; j < 14; j++) {
        const w = WAYS[j],
          d = x * w[0] + y * w[1] + z * w[2];
        if (d > best[j]) {
          best[j] = d;
          at[j] = i;
        }
      }
    }
    const l = [...new Set([...sets.values()].flatMap((s) => s.at))];
    corners.set(g, l);
    return l;
  }
  // As in sheet.cjs: what a joint has shrunk away counts for nothing, wherever it is parked, and a corner of a welded mesh stands where its bones say, or not at all if its joint is hidden.
  const tiny = (o) => o.matrixWorld.getMaxScaleOnAxis() < 0.01,
    shown = (o) => {
      for (; o; o = o.parent) if (!o.visible) return false;
      return true;
    };
  function follow(b) {
    if (!b?.player.name) {
      roam = 0;
      return;
    }
    if (calm || inRow || b.gone || aim.zoom < 0.98 || b.state.phase === 'die' || beat++ % 3) return;
    const d = view.far * view.zoom,
      side = (HALF * W * 0.94) / H,
      top = HALF * (1 - (frame.low - frame.top) / H);
    let need = 0;
    b.me.root.updateMatrixWorld();
    b.me.root.traverseVisible((o) => {
      if (
        !o.isMesh ||
        o.isInstancedMesh ||
        o.layers.mask !== 1 ||
        !o.geometry.drawRange.count ||
        (!o.isSkinnedMesh && tiny(o))
      )
        return;
      const own = o.isSkinnedMesh && o.geometry.attributes.skinIndex,
        off = own && o.skeleton.bones.map((j) => tiny(j) || !shown(j));
      for (const i of outer(o.geometry)) {
        if (own && off[own.getX(i)]) continue;
        o.getVertexPosition(i, c3).applyMatrix4(o.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
        need = max(need, d + c3.z + max(abs(c3.x) / side, c3.y / top));
      }
    });
    need = min(need, aim.far * (b.state.extra.act === 'disarmed' ? 1.25 : 1.6));
    roam = max(need, roam + (need - roam) * 0.05); // back at once, closer again without haste
  }
  function settle() {
    view.far = aim.far;
    view.y = aim.y;
    view.zoom = aim.zoom;
    view.lift = aim.lift;
  }
  function look(dt) {
    const g = 1 - exp(-7 * dt);
    for (const k of ['far', 'y', 'zoom', 'lift'])
      view[k] += ((k === 'far' ? max(aim.far, roam) : aim[k]) - view[k]) * g;
    view.yaw += view.turn * dt;
    view.turn *= exp(-4 * dt);
    const d = view.far * view.zoom,
      yaw = inRow ? 0 : view.yaw,
      y = view.y + view.lift;
    camera.position.set(
      sin(yaw) * cos(view.pitch) * d,
      max(0.06, y + sin(view.pitch) * d),
      cos(yaw) * cos(view.pitch) * d,
    );
    camera.aspect = W / H;
    camera.setViewOffset(W, H, 0, (frame.low - frame.top) / 2, W, H);
    camera.lookAt(0, y, 0);
    camera.updateMatrixWorld();
  }
  const p3 = new T.Vector3();
  function draw() {
    if (stage.length) light(...aim.span, 0);
    renderer.render(scene, camera);
    if (!inRow) return;
    const at = (x) => (p3.set(x, 0, 0.3).project(camera).x * 0.5 + 0.5) * W;
    for (const b of stage) {
      b.tag.style.width = `${floor(at(b.x + b.calm[0] + 0.12) - at(b.x - b.calm[0] - 0.12)) - 4}px`;
      at(b.x);
      b.tag.style.transform = `translate(calc(${round((p3.x * 0.5 + 0.5) * W)}px - 50%),${round(min(H - frame.low - 46, (0.5 - p3.y * 0.5) * H + 8))}px)`;
    }
  }

  // ---- time
  const hush = (me) => {
    for (const k in me.live) {
      const l = me.live[k];
      if (typeof l === 'number') me.live[k] = 0;
      else l?.fill?.(0);
    }
  };
  function tick(b, dt) {
    const { state: s, me } = b,
      turn = inRow ? -view.yaw : 0,
      [, h] = b.size;
    me.root.position.set(b.x, 0, 0);
    me.root.rotation.y = turn;
    s.yaw = inRow ? turn : -view.yaw;
    s.time += dt;
    s.flash = max(0, s.flash - dt * 7);
    clock.value = s.time;
    if (b.down) return hush(me);
    const said = b.player.tick(dt),
      boom = (o) => emit('blast', { x: b.x, y: h * 0.5, z: 0, ...o });
    // Who bursts by himself keeps lying there; the others get the page's blast.
    if (said === 'boom') {
      boom({ r: 2.4 });
      b.gone = true;
    } else if (said === 'gone') {
      if (!blasts) {
        boom({ r: h * 0.55, colors: ['red', 'yellow', 'blue'] });
        b.gone = true;
      }
    } else if (said === 'back') {
      b.gone = false;
      emit('puff', { x: b.x, y: 0.2, z: 0, kind: 'steam', n: 6 });
    }
    me.root.visible = !b.gone;
    if (bout.on) bout.hold();
    b.act.pose(s);
    if (dt) b.act.tick?.(dt, camera);
    if (b.gone) hush(me);
    if (b.painted) me.paint.shared.uFlash.value = s.flash * (calm ? 0.02 : 0.1);
  }
  function step(dt) {
    if (attack > 0 && (attack -= dt) <= 0 && stage[0]) play(Object.keys(stage[0].c.REEL)[0]);
    try {
      bout.tick(dt);
    } catch (e) {
      lose(stage[0].id, e);
      bout.stop();
    }
    for (const b of [...stage])
      try {
        tick(b, dt);
      } catch (e) {
        lose(b.id, e);
        bout.stop();
        stage = stage.filter((x) => x !== b);
        b.tag?.remove();
        free(b);
        say(`${b.c.CARD.name} fell apart.`, true);
      }
    look(dt);
    follow(stage[0]);
    bout.after(dt);
    noise.tick(dt, camera, view.far);
    fx.tick(dt, camera);
    mark();
    document.body.classList.toggle('near', aim.zoom < 0.72);
  }

  // ---- fingers, mouse, keys
  const el = renderer.domElement,
    touches = new Map();
  let drag = null,
    gap = 0;
  const touched = () => (rest = 0);
  const zoom = (k, y) => {
    const was = aim.zoom;
    aim.zoom = clamp(was * k, 0.22, 1.8);
    const h = stage[0]?.size[1] ?? 2,
      half = HALF * aim.far * was,
      at = (1 - (y / H) * 2) * half - ((frame.low - frame.top) / H) * half;
    aim.lift = aim.zoom >= 1 ? 0 : clamp(aim.lift + at * (1 - aim.zoom / was), -h * 0.5, h * 0.55);
    touched();
  };
  el.addEventListener('pointerdown', (e) => {
    el.setPointerCapture(e.pointerId);
    touches.set(e.pointerId, e);
    gap = 0;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0 };
    view.turn = 0;
    touched();
  });
  el.addEventListener('pointermove', (e) => {
    if (!touches.has(e.pointerId)) return;
    touches.set(e.pointerId, e);
    touched();
    if (touches.size > 1) {
      const [m, n] = [...touches.values()],
        d = hypot(m.clientX - n.clientX, m.clientY - n.clientY);
      if (gap) zoom(gap / d, (m.clientY + n.clientY) / 2);
      gap = d;
      drag.far = 99;
      return;
    }
    if (drag?.id !== e.pointerId) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    Object.assign(drag, { x: e.clientX, y: e.clientY, far: drag.far + abs(dx) + abs(dy) });
    view.yaw -= dx * 0.009;
    view.pitch = clamp(view.pitch + dy * 0.005, -0.05, 1.35);
    view.turn = calm ? 0 : -dx * 0.22;
  });
  const up = (e) => {
    touches.delete(e.pointerId);
    gap = 0;
    if (drag?.id !== e.pointerId) {
      drag = touches.size
        ? {
            ...drag,
            id: [...touches.keys()][0],
            x: [...touches.values()][0].clientX,
            y: [...touches.values()][0].clientY,
          }
        : null;
      return;
    }
    if (e.type === 'pointerup' && bout.on && drag.far < 8) bout.tap(e.clientX, e.clientY);
    if (e.type === 'pointerup' && inRow && drag.far < 8 && stage.length) {
      const x = (e.clientX / W) * 2 - 1,
        b = stage.reduce((a, c) =>
          abs(p3.set(c.x, 0, 0).project(camera).x - x) < abs(p3.set(a.x, 0, 0).project(camera).x - x) ? c : a,
        );
      show(b.id);
    }
    drag = null;
  };
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey) e.preventDefault();
    },
    { passive: false },
  );
  el.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      zoom(exp(clamp(e.deltaY, -80, 80) * (e.ctrlKey ? 0.01 : 0.0016)), e.clientY);
    },
    { passive: false },
  );
  for (const n of ['gesturestart', 'gesturechange']) addEventListener(n, (e) => e.preventDefault()); // Safari would zoom the page
  // A swipe over his name goes on to the next one; on the stage a finger turns him.
  const card = $('card');
  let from = null;
  const drop = (e) => {
    if (!from) return;
    const dx = e.clientX - from;
    from = null;
    card.style.transform = '';
    if (e.type === 'pointerup' && abs(dx) > 48) move(dx < 0 ? 1 : -1);
  };
  card.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('button')) {
      from = e.clientX;
      card.setPointerCapture(e.pointerId);
    }
  });
  card.addEventListener('pointermove', (e) => {
    if (from !== null) card.style.transform = calm ? '' : `translateX(${clamp((e.clientX - from) * 0.5, -70, 70)}px)`;
  });
  card.addEventListener('pointerup', drop);
  card.addEventListener('pointercancel', drop);
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key,
      n = '1234567890'.indexOf(k),
      on = document.activeElement?.closest?.('button');
    if (k === 'f') {
      if (!e.repeat) fight();
    } else if (bout.on && k === 'Escape') bout.stop();
    else if (bout.on && ((k === ' ' && !on) || n >= 0)) void 0;
    else if (k === 'ArrowRight' || k === 'ArrowLeft') {
      const d = k === 'ArrowRight' ? 1 : -1;
      if (e.shiftKey || bout.on) view.yaw += d * 0.25;
      else move(d);
    } else if (k === 'ArrowUp' || k === '+' || k === '=') zoom(0.85, H / 2 - (frame.low - frame.top) / 2);
    else if (k === 'ArrowDown' || k === '-') zoom(1.18, H / 2);
    else if (k === 'Home' || k === 'End') {
      if (!inRow) show(ids.at(k === 'Home' ? 0 : -1));
    } else if (k === ' ' && !on) $('clips').firstChild.click();
    else if (n >= 0 && $('clips').children[n]) $('clips').children[n].click();
    else if (k === 'l') toggle();
    else if (k === 'm') {
      if (!e.repeat) $('noise').click();
    } else if (k === 's' && inRow) $('dark').click();
    else if (k === 'Escape') {
      if (inRow) toggle();
      else tell(false);
    } else return;
    e.preventDefault();
    touched();
  });
  addEventListener('resize', () => {
    const n = per();
    resize();
    if (isRow(want) && per() !== n) show(`row:${floor(spot / per())}`, true);
  });
  addEventListener('hashchange', () => {
    const n = location.hash.slice(1);
    if (n !== want && crew.has(n)) show(n);
  });
  el.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    say('The graphics card let go. Starting again…');
    setTimeout(() => location.reload(), 600);
  });

  const memory = () => {
    const { geometries, textures } = renderer.info.memory;
    return { geometries, textures, programs: renderer.info.programs.length, bodies: stage.length };
  };
  window.go = {
    T,
    bout,
    noise,
    fight,
    renderer,
    scene,
    camera,
    room,
    fx,
    view,
    aim,
    ids,
    broken,
    memory,
    show,
    play,
    step,
    draw,
    zoom,
    next,
    toggle,
    dark,
    settle,
    paintRoom,
    get stage() {
      return stage;
    },
    get want() {
      return want;
    },
    get level() {
      return level;
    },
    info: renderer.info,
    run(s, each) {
      for (let i = 0; i < s * 60; i++) {
        each?.(i / 60);
        step(1 / 60);
      }
    },
    shot() {
      step(0);
      draw();
      return el.toDataURL('image/png');
    },
    // Both ways, blow by blow: disarmed until he gives up, he helps; again, on the face until he bursts, and again. Everything must be where it was.
    async brawl(id) {
      await show(id);
      const b = stage[0],
        bad = [];
      if (!b?.painted) return { error: broken.get(id) ?? 'not dressed' };
      const run = (s) => {
          for (let i = 0; i < s * 30; i++) step(1 / 30);
        },
        body = [...b.me.meshes, ...b.me.own],
        sum = () =>
          [...body, ...Object.values(b.me.joints)].map(
            (o) =>
              `${o.parent?.name} ${o.isMesh || o.visible ? '' : 'hidden '}${o.userData.off ? 'lost' : ''}${body.includes(o) ? body.indexOf(o) : ''}`,
          ),
        whole = (when) => {
          const n = sum().filter((x, i) => x !== was[i]).length;
          if (n) bad.push(`${n} parts not back ${when}`);
        };
      let was = [];
      bout.start(b);
      step(0);
      was = sum();
      const open = new Set(); // he stands: guests of the last clip have left
      for (let i = 0; i < 540; i++) {
        step(1 / 30);
        if (i % 45 === 0) view.yaw = [0.5, 0, -0.5, 1.2, -1.2][(i / 45) % 5];
        bout.rings.forEach((x, k) => x && open.add(k));
      }
      draw();
      if (!b.player.name && !bout.on) bad.push('he does nothing');
      for (let i = 0; i < bout.count; i++)
        for (let n = 0; n < 5 && bout.record.mounts[i] > 0; n++) {
          const x = bout.strike(i);
          if (x !== 'mount' && x !== 'toolOff') bad.push(`mount ${i}: ${x}`);
          run(n % 2 ? 2.5 : 0.2);
        }
      if (bout.count && bout.state !== 'surrendered') bad.push('does not give up');
      run(6);
      draw();
      if (bout.count) {
        if ($('choice').children.length !== 2) bad.push('no two buttons');
        bout.help();
        run(3);
        draw();
        if (bout.mode !== 'helps') bad.push('does not help');
      }
      bout.again();
      step(0);
      whole('after he helped');
      let last = '';
      for (let n = 0; n < 9 && last !== 'burst'; n++) {
        last = bout.strike('core');
        run(0.7);
      }
      draw();
      if (last !== 'burst') bad.push(`no burst: ${last}`);
      run(2);
      bout.again();
      step(0);
      whole('after the burst');
      run(1);
      bout.stop();
      draw();
      return { error: broken.get(id) ?? bad.join(', '), mounts: bout.count, open: open.size };
    },
    async test(id) {
      await show(id);
      const b = stage[0];
      if (!b?.painted) return { error: broken.get(id) ?? 'not dressed' };
      const clips = Object.keys(b.c.REEL);
      draw();
      const { triangles, draws } = b.rig.stats;
      for (const c of clips) {
        play(c);
        for (let i = 0; i < 900 && b.player.name; i++) step(1 / 30);
        draw();
      }
      return { error: broken.get(id), clips: clips.length, triangles, draws, ms: b.ms, memory: memory() };
    },
  };
  paintRoom(['sunset', 'neon'].find((n) => n === q.get('room')) ?? 'studio');
  resize();
  const first = location.hash.slice(1);
  document.body.classList.add('ready');
  $('busy').classList.add('small');
  resize();
  const come = show(crew.has(first) ? first : ids[0]).then(() => (still && step(0), draw(), (window.go.ready = true)));
  if (still) return come;
  // Too slow: one level down. A step that gained nothing (a browser that saves power) is taken back.
  const N = 60,
    times = [];
  let last = performance.now(),
    was = 0,
    done = asked !== undefined;
  const judge = () => {
    const t = times.sort((a, b) => a - b)[N >> 1];
    times.length = 0;
    if (was && t > was * 0.92) {
      level++;
      resize();
      done = true;
    } else if (t < 0.021 || !level) done = true;
    else {
      was = t;
      level--;
      resize();
    }
  };
  renderer.setAnimationLoop((now) => {
    const raw = max(0, now - last) / 1000;
    last = now;
    frames++;
    rest += raw;
    /* a frame's own time can lie before `last` */ step(min(0.05, raw));
    draw();
    if (!done && !job && raw < 0.4 && stage[0]?.painted && times.push(raw) === N) judge();
    if (!job && !bout.on && rest > 0.5 && !attack && !drag && !stage.some((b) => b.player.name)) {
      rest = 0.2;
      next();
    }
  });
  return come;
}
requestAnimationFrame(() =>
  setTimeout(
    () =>
      start().catch((e) => {
        $('busy').textContent = 'The room could not be opened: ' + e.message;
        $('busy').classList.add('sad');
        console.error(e);
      }),
    20,
  ),
);
