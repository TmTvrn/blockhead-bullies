// The noises of the crew: toys and tin, made by code (noise/bake.js), chosen by one ear that watches each bully (noise/voices.js has a line for each). No humming, no tunes, no voices.
//   const noise = makeNoise({ on: false })     silent until the first press; { on: true } starts by itself with the first touch or key anywhere on the page
//   noise.hear(fx)        right after makeFx: every fx.emit is heard, the page's own too
//   noise.watch(b)        after fx.wire(me) or makeBody(). b = { id, me, state }, CARD if he has one. b.gone, b.down or b.dead: he makes no noise of his own.   noise.forget(b)
//   noise.tick(dt, camera, near = 7)          once a frame, after they are posed. near = metres at which a noise has its full loudness
//   noise.toggle(on?) -> on                   from a press: a button. noise.on tells
//   noise.fight(events, at, b)                what kit/fight.js hit() returned: "no", "yes", the face, the tool, the last blow     noise.land(joint, x, y, z, speed, b)   for makeBurst's `land`
//   noise.mount(e, b)                         an event of kit/open.js: mountOpen, mountShut, mountRing
//   noise.arena(A, fx)                        all of the arena at once: hears A's events and watches everybody on the stage
//   noise.play('tin', x, y, z, loudness = 1, pitch = 1, wait = 0)
// How it knows: what his acting asks of the effects; me.live (steam, dizzy, fuse ...); the steps of his clip; feet that come down; keys and cranks that turn; anything of his that moves fast and stops dead.
// At most 12 voices: when they are all taken, the least important and farthest one stops. Nothing runs while the page is hidden.
import { bakery } from '../noise/bake.js';
import { COMMON, LINES } from '../noise/voices.js';
const { min, max, abs, hypot, random, sqrt } = Math,
  ROOM = 12,
  none = {};
// [how loud, how important 0..9]. They all come out of the oven equally loud.
export const MIX = {
  tin: [0.8, 4],
  lid: [0.6, 3],
  clink: [0.55, 3],
  nick: [0.35, 2],
  brass: [1.3, 8],
  no: [1.3, 7],
  knock: [0.6, 3],
  clatter: [0.6, 3],
  thud: [0.9, 5],
  rubber: [0.65, 3],
  step: [0.42, 3],
  wetstep: [0.5, 3],
  slab: [0.6, 3],
  glass: [0.5, 3],
  stamp: [0.95, 6],
  slam: [1.25, 7],
  blast: [1.45, 8],
  chips: [0.42, 2],
  tick: [0.26, 1],
  tock: [0.36, 2],
  wind: [0.6, 4],
  crank: [0.6, 4],
  grit: [0.35, 2],
  unlatch: [0.5, 3],
  free: [0.5, 5],
  shut: [0.55, 4],
  tink: [0.95, 7],
  boing: [0.75, 5],
  sproing: [0.95, 6],
  ping: [0.45, 2],
  creak: [0.5, 4],
  creakup: [0.65, 5],
  creakdown: [0.65, 5],
  squeak: [0.42, 3],
  honk: [0.7, 5],
  flap: [0.9, 6],
  scrape: [0.6, 4],
  squelch: [0.7, 4],
  splat: [0.9, 6],
  drip: [0.35, 2],
  glug: [0.65, 4],
  spray: [0.75, 5],
  puff: [0.4, 1],
  steam: [0.6, 3],
  cough: [0.6, 3],
  whoosh: [0.6, 4],
  pop: [0.6, 4],
  suck: [0.7, 5],
  wheeze: [0.5, 4],
  spark: [0.45, 2],
  launch: [1, 6],
  face: [1.2, 8],
  clap: [1.1, 8],
  rip: [1.6, 9],
  last: [1.6, 9],
  settle: [0.65, 5],
  rattle: [0.5, 3],
  hiss: [0.38, 3],
  rocket: [0.75, 5],
  sizzle: [0.4, 3],
  grind: [0.6, 5],
  whir: [0.45, 3],
  rubble: [0.5, 4],
  marbles: [0.5, 4],
  slosh: [0.5, 4],
  rush: [0.45, 3],
  unwind: [0.5, 6],
};
const BED = {
    steam: 'hiss',
    rocket: 'rocket',
    fuse: 'sizzle',
    grind: 'grind',
    swish: 'whir',
    dash: 'rush',
    stars: 'unwind',
  },
  SKIN = {
    red: 'lid',
    blue: 'lid',
    yellow: 'lid',
    steel: 'clink',
    chrome: 'clink',
    brass: 'clink',
    black: 'rubber',
    dark: 'knock',
  };
const FOOT = /^(foot|boot|toes)/,
  STILL = /^(foot|boot|toes|shin|thigh|leg|sleeve|all$|ground$|stand$|size$|body$|hips$)/,
  TURNS = /key|crank|gear|lever|winch|pinion|screw|spool|tuner|slew|pawl/,
  WHEEL = /^(wheel|roll|tread)/;
// 'creak .8 1.1 | .3 tick | ~.4 rattle': wait, name, loudness, pitch; ~ = again and again as long as this step lasts.
const known = new Map(),
  read = (s) => {
    let l = known.get(s);
    if (!l)
      known.set(
        s,
        (l = s.split('|').map((x) => {
          const w = x.trim().split(/\s+/),
            again = w[0][0] === '~',
            t = /^[~.\d]/.test(w[0]) ? +w.shift().replace('~', '') : 0;
          return { t, again, name: w[0], g: +(w[1] ?? 1), p: +(w[2] ?? 1) };
        })),
      );
    return l;
  };

export function makeNoise({
  on = false,
  make = () => new (globalThis.AudioContext ?? globalThis.webkitAudioContext)(),
} = {}) {
  let ac = null,
    desk = null,
    wanted = on,
    camera = null,
    near = 7,
    who = null,
    mute = 0,
    must = false,
    clock = 0,
    count = 0,
    worker = null;
  const shelf = new Map(),
    voices = [],
    ears = [],
    last = new Map(),
    hidden = () => globalThis.document?.hidden === true;
  const N = {
    // For tests and boards: (name, loudness, pitch, x, y, z, wait) of everything that would sound, also without a loudspeaker.
    // `shift`: seconds to add to the clock of an OfflineAudioContext, which stands still while the noises are put into it.
    log: null,
    shift: 0,
    get on() {
      return wanted;
    },
    get context() {
      return ac;
    },
    get voices() {
      return voices.length;
    },
    get ready() {
      return shelf.size;
    },
    get dropped() {
      return count;
    },
    toggle(v = !wanted) {
      wanted = v;
      if (v) press();
      else {
        hush();
        ac?.suspend?.();
      }
      return wanted;
    },
    play,
    hear,
    watch,
    forget,
    tick,
    fight,
    land,
    mount,
    arena,
    bed,
    open,
    free() {
      hush();
      worker?.terminate();
      ac?.close?.();
      ears.length = 0;
      globalThis.document?.removeEventListener('visibilitychange', seen);
      for (const k of KEYS) globalThis.removeEventListener?.(k, first, true);
    },
  };

  // ---- the loudspeaker
  function press() {
    if (!wanted || hidden()) return;
    if (!ac) open(make());
    if (ac.state !== 'running' && !ac.startRendering) ac.resume?.().catch?.(() => {});
  }
  const KEYS = ['pointerdown', 'keydown', 'touchend'],
    first = () => {
      if (wanted) press();
    },
    seen = () => {
      if (!ac) return;
      if (hidden()) {
        hush();
        ac.suspend?.();
      } else if (wanted) ac.resume?.();
    };
  if (globalThis.addEventListener && globalThis.document) {
    for (const k of KEYS) addEventListener(k, first, { capture: true, passive: true });
    document.addEventListener('visibilitychange', seen);
  }
  // A context of one's own (an OfflineAudioContext) may be given for measuring; then everything (true) or a list of names is baked at once.
  function open(context, now = false) {
    ac = context;
    const out = ac.createGain(),
      lid = ac.createDynamicsCompressor(),
      edge = ac.createWaveShaper(),
      room = ac.createConvolver(),
      wet = ac.createGain(),
      curve = new Float32Array(2049),
      R = ac.sampleRate;
    lid.threshold.value = -10;
    lid.knee.value = 8;
    lid.ratio.value = 14;
    lid.attack.value = 0.002;
    lid.release.value = 0.14;
    for (let i = 0; i < 2049; i++) {
      const x = i / 1024 - 1,
        a = abs(x);
      curve[i] = Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.25 * Math.tanh((a - 0.7) / 0.25));
    }
    edge.curve = curve;
    // A small wooden playroom: a few early answers, nothing that rings on.
    const n = Math.floor(R * 0.22),
      ir = ac.createBuffer(2, n, R);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      let lo = 0;
      for (let i = 0; i < n; i++) {
        lo += (random() * 2 - 1 - lo) * 0.45;
        d[i] = lo * (1 - i / n) ** 3 * (i % 7 === c ? 1 : 0.35);
      }
    }
    room.buffer = ir;
    wet.gain.value = 0.16;
    out.gain.value = 0.9;
    out.connect(lid);
    out.connect(room);
    room.connect(wet);
    wet.connect(lid);
    lid.connect(edge);
    edge.connect(ac.destination);
    desk = out;
    shelf.clear();
    voices.length = 0;
    for (const e of ears) e.beds.clear();
    const put = (name, data) => {
      const b = ac.createBuffer(1, data.length, 44100);
      b.copyToChannel(data, 0);
      if (!shelf.has(name)) shelf.set(name, []);
      shelf.get(name).push(b);
    };
    const B = bakery(44100),
      jobs = B.names
        .flatMap((name) => Array.from({ length: B.count(name) }, (_, k) => [name, k]))
        .sort((a, b) => a[1] - b[1] || MIX[b[0]][1] - MIX[a[0]][1]);
    if (now) {
      for (const [name, k] of jobs) if (now === true || now.includes(name)) put(name, B.bake(name, k).data);
      return N;
    }
    // Baked beside the page. Where no worker is allowed: one noise at a time, between the frames.
    const slow = () => {
      worker = null;
      let i = 0;
      const go = () => {
        if (!ac || i >= jobs.length) return;
        const [name, k] = jobs[i++];
        if ((shelf.get(name)?.length ?? 0) <= k) put(name, B.bake(name, k).data);
        setTimeout(go, 8);
      };
      go();
    };
    try {
      const url = URL.createObjectURL(
        new Blob(
          [
            `const B=(${bakery})(44100);for(const [n,k] of ${JSON.stringify(jobs)}){const d=B.bake(n,k).data;postMessage([n,d],[d.buffer]);}postMessage(0);`,
          ],
          { type: 'text/javascript' },
        ),
      );
      worker = new Worker(url);
      worker.onmessage = (e) => {
        if (e.data) put(...e.data);
        else {
          worker.terminate();
          worker = null;
          URL.revokeObjectURL(url);
        }
      };
      worker.onerror = (e) => {
        e.preventDefault?.();
        worker?.terminate();
        slow();
      };
    } catch {
      slow();
    }
    return N;
  }

  // ---- voices. Where a noise is: loudness by distance, left and right by the camera.
  let lx = 0,
    ly = 0,
    lz = 0,
    rx = 1,
    ry = 0,
    rz = 0;
  const far = (x, y, z) => {
      if (!camera) return 1;
      const d = hypot(x - lx, y - ly, z - lz);
      return near / max(near, near + (d - near) * 1.4);
    },
    side = (x, y, z) => {
      if (!camera) return 0;
      const a = x - lx,
        b = y - ly,
        c = z - lz,
        d = hypot(a, b, c) || 1;
      return max(-0.8, min(0.8, ((a * rx + b * ry + c * rz) / d) * 2.2));
    };
  function stop(v, t = 0.012) {
    const now = ac.currentTime + N.shift;
    v.gain.gain.cancelScheduledValues(now);
    v.gain.gain.setTargetAtTime(0, now, t / 3);
    try {
      v.src.stop(now + t + 0.01);
    } catch {
      /* it was over */
    }
    v.over = true;
    const i = voices.indexOf(v);
    if (i >= 0) voices.splice(i, 1);
  }
  function hush() {
    if (!ac) return;
    while (voices.length) stop(voices[0]);
    for (const e of ears) e.beds.clear();
  }
  function start(name, g, p, x, y, z, wait, loop) {
    const list = shelf.get(name);
    if (!list?.length) return null;
    const now = ac.currentTime + N.shift,
      k = MIX[name],
      worth = k[1] + min(2, g) * 1.5;
    for (let i = voices.length - 1; i >= 0; i--) if (voices[i].end < now) voices.splice(i, 1);
    if (voices.length >= ROOM) {
      let w = null;
      for (const v of voices) if (!w || v.worth < w.worth) w = v;
      if (w.worth >= worth) {
        count++;
        return null;
      }
      count++;
      stop(w);
    }
    const src = ac.createBufferSource(),
      gain = ac.createGain(),
      pan = ac.createStereoPanner?.() ?? ac.createGain(),
      at = now + wait,
      b = list[(random() * list.length) | 0];
    src.buffer = b;
    src.playbackRate.value = p;
    src.loop = !!loop;
    gain.gain.value = loop ? 0 : g * k[0];
    if (pan.pan) pan.pan.value = side(x, y, z);
    src.connect(gain);
    gain.connect(pan);
    pan.connect(desk);
    src.start(at, loop ? random() * b.duration : 0);
    const v = { src, gain, pan, worth, end: loop ? Infinity : at + b.duration / p, name, over: false, g: 0 };
    voices.push(v);
    return v;
  }
  function play(name, x = 0, y = 1, z = 0, loud = 1, pitch = 1, wait = 0) {
    if (!MIX[name]) return console.warn('noise: there is none called ' + name);
    if (hidden() || (!N.log && (!wanted || !desk))) return;
    if (clock - (last.get(name) ?? -9) < 0.03 && clock > 0 && !wait) return;
    if (!wait) last.set(name, clock);
    const g = loud * far(x, y, z),
      e = who;
    if (g * MIX[name][0] < 0.02) return;
    // Too many small noises at once are only a din: each of his costs a coin, and he earns seven a second. The big ones are free.
    if (e && MIX[name][1] < 4) {
      if (e.purse < 1 && !must) return;
      e.purse--;
    }
    const p = max(0.4, min(2.2, pitch * (0.95 + 0.1 * random())));
    N.log?.(name, g, p, x, y, z, wait);
    if (wanted && desk) start(name, g, p, x, y, z, wait, false);
  }

  // ---- the ear
  const P = [0, 0, 0],
    place = (o, m) => {
      const x = o.at ? o.at[0] : (o.x ?? 0),
        y = o.at ? o.at[1] : (o.y ?? 0),
        z = o.at ? o.at[2] : (o.z ?? 0);
      if (!m) {
        P[0] = x;
        P[1] = y;
        P[2] = z;
        return;
      }
      const e = m.elements;
      P[0] = e[0] * x + e[4] * y + e[8] * z + e[12];
      P[1] = e[1] * x + e[5] * y + e[9] * z + e[13];
      P[2] = e[2] * x + e[6] * y + e[10] * z + e[14];
    };
  function hear(fx) {
    const base = fx.emit;
    fx.emit = (n, o) => {
      if (N.log || (wanted && desk)) {
        must = true;
        effect(n, o ?? none);
        must = false;
      }
      return base.call(fx, n, o);
    };
    return N;
  }
  // Sparks or crumbs six times a second and more are no longer single noises but a stream: a bed.
  const FLOW = { sparks: 'sizzle', chips: 'rubble', steam: 'hiss', dust: '' };
  function flows(e, kind, x, y, z) {
    if (!e || e.line.flow === false || !(kind in FLOW)) return false;
    const f = (e.flow[kind] ??= { t: -9, k: 0, x: 0, y: 0, z: 0, bed: e.line.flow?.[kind] ?? FLOW[kind] }),
      gap = clock - f.t;
    f.t = clock;
    f.x = x;
    f.y = y;
    f.z = z;
    if (gap > 0.19) {
      f.n = 0;
      return false;
    }
    if (gap < 0.02) return f.k > 0.4;
    f.n++;
    if (f.n > 1) f.k = min(1, f.k + 0.35);
    return f.k > 0.4;
  }
  function effect(n, o) {
    const e = who,
      L = e?.line ?? none,
      big = e?.p ?? 1;
    place(o, o.on?.matrixWorld);
    const [x, y, z] = P,
      r = o.r ?? 0,
      own = (k, d) => L[k] ?? d,
      kind = n === 'puff' ? (o.kind === 'steam' ? 'steam' : o.kind === 'soot' ? 'soot' : 'dust') : n,
      say = (list, g, p = 1) => {
        if (!list) return;
        for (const s of read(list)) play(s.name, x, y, z, s.g * g, s.p * p * big, s.t);
        if (e) e.quiet = 0;
      };
    if (flows(e, kind, x, y, z)) return;
    if (n === 'slam') {
      if (e) e.stamped = 0;
      say(own('slam', r > 1.25 ? 'slam' : 'stamp'), min(1.25, 0.5 + 0.45 * (r || 1.6)), 1.12 - 0.1 * min(3, r || 1.6));
      if (L.wet) say('squelch', 0.7);
    } else if (n === 'clink') {
      if (mute <= 0) say(own('clink', 'clink'), min(1.2, 0.6 + 0.8 * (r || 0.5)));
    } else if (n === 'chips') say(own('chips', 'chips'), min(1.2, 0.4 + 0.07 * (o.n ?? 8)));
    else if (n === 'sparks') say(own('sparks', 'spark'), min(1.1, 0.35 + 0.035 * (o.n ?? 14)));
    else if (n === 'slash') say(own('slash', 'whoosh'), min(1.2, 0.6 + 0.4 * (r || 1)), 1.15 - 0.12 * min(3, r || 1));
    else if (n === 'blast') {
      if (mute > 0) return;
      /* the last blow brings its own bang, after half a breath of nothing */ say(
        e ? own('blast', 'blast') : 'blast',
        min(1.2, 0.6 + 0.35 * (r || 2)),
        1.15 - 0.1 * min(3, r || 2),
      );
    } else if (n === 'rocket') say('launch', 1);
    else if (n === 'oil') say('drip', 0.8);
    else if (n === 'puff') {
      const steam = o.kind === 'steam',
        soot = o.kind === 'soot',
        g = min(1.1, 0.25 + (o.n ?? 4) * 0.05 + (r || 0.28) * 0.8);
      if ((r || 0.28) < 0.11) return;
      if (!steam && !soot && e && e.stamped < 0.12) return;
      const q = e ? e.quiet : 9;
      if (e)
        if (e.puffed < 0.07) return;
        else e.puffed = 0;
      say(steam ? own('steam', 'steam') : soot ? own('soot', 'cough') : own('dust', 'puff'), g);
      if (e && !steam && !soot) e.quiet = q;
    }
  }
  const card = (b) => (b.CARD ?? b.c?.CARD ?? b.me.CARD)?.size?.[1] ?? b.facts?.height ?? 3;
  function watch(b) {
    if (ears.some((e) => e.b === b)) return N;
    const { me } = b,
      J = me.joints,
      line = LINES[b.id] ?? none,
      tally = {},
      h = card(b);
    let s = 7;
    for (const c of b.id) s = (s * 31 + c.charCodeAt(0)) % 997;
    for (const p of me.parts ?? []) {
      const t = (tally[p.node] ??= {}),
        k = p.kind ?? 'dark';
      t[k] = (t[k] ?? 0) + 1;
    }
    const stuff = (n) =>
        line.of?.[n] ?? SKIN[Object.entries(tally[n] ?? { steel: 1 }).sort((a, c) => c[1] - a[1])[0][0]] ?? 'knock',
      names = Object.keys(J),
      e = {
        b,
        line,
        p: (2.9 / max(1.2, min(6, h))) ** 0.55 * (0.96 + 0.08 * (s / 997)),
        quiet: 9,
        stamped: 9,
        puffed: 9,
        struck: 9,
        stopped: 9,
        ticked: 9,
        step: '',
        age: 0,
        sprung: 9,
        purse: 4,
        todo: [],
        flow: {},
        fallen: new Set(),
        beds: new Map(),
        mood: '',
        fresh: true,
      };
    e.feet = names
      .filter((n) => FOOT.test(n) && !/\d.*_|pal/.test(n))
      .map((n) => ({ j: J[n], y: 0, low: 0, fall: 0, up: false, rise: 0 }));
    if (line.feet) e.feet = line.feet.map((n) => ({ j: J[n], y: 0, low: 0, fall: 0, up: false, rise: 0 }));
    // Springs that follow by themselves, guests, and what only turns along are left out by name.
    e.parts = names
      .filter((n) => !STILL.test(n) && !line.not?.test(n))
      .map((n) => ({
        n,
        j: J[n],
        q: [0, 0, 0, 1],
        x: 0,
        y: 0,
        z: 0,
        w: 0,
        v: 0,
        turn: 0,
        stuff: stuff(n),
        ratchet: (line.turns ?? TURNS).test(n) ? 1 : WHEEL.test(n) ? 2 : 0,
      }));
    e.sockets = [];
    for (const s of me.sockets ?? []) {
      const bed = line.beds?.[s.live] ?? BED[s.fx];
      if (bed) e.sockets.push({ bed, live: s.live, i: s.i ?? 0, j: J[s.node] });
    }
    if (me.fx) {
      const base = me.fx;
      e.base = base;
      me.fx = Object.create(base, {
        emit: {
          writable: true,
          value: (n, o) => {
            const was = who;
            who = e;
            try {
              return base.emit(n, o);
            } finally {
              who = was;
            }
          },
        },
      });
      e.fx = me.fx;
    }
    ears.push(e);
    return N;
  }
  function forget(b) {
    const i = ears.findIndex((e) => e.b === b);
    if (i < 0) return;
    const e = ears[i];
    for (const v of e.beds.values()) if (!v.over && ac) stop(v, 0.05);
    if (e.fx && b.me.fx === e.fx) b.me.fx = e.base;
    ears.splice(i, 1);
  }

  // A bed follows a number 0..1 and goes when it has been still for a moment.
  function bed(e, name, k, x, y, z) {
    let v = e.beds.get(name);
    if (v?.over) {
      e.beds.delete(name);
      v = null;
    }
    const g = k * far(x, y, z) * MIX[name][0];
    if (N.log && k > 0.05 && !(e.said?.[name] > clock - 0.5)) {
      (e.said ??= {})[name] = clock;
      N.log(name, k, e.p, x, y, z, 0);
    }
    if (!wanted || !desk) return;
    if (!v) {
      if (g < 0.02) return;
      v = start(name, k, e.p * (0.9 + 0.2 * k), x, y, z, 0, true);
      if (!v) return;
      e.beds.set(name, v);
    }
    if (abs(g - v.g) > 0.01 + 0.05 * v.g) {
      v.g = g;
      v.gain.gain.setTargetAtTime(g, ac.currentTime + N.shift, 0.03);
      v.src.playbackRate.setTargetAtTime(e.p * (0.85 + 0.3 * min(1, k)), ac.currentTime + N.shift, 0.05);
      if (v.pan.pan) v.pan.pan.value = side(x, y, z);
    }
    if (g < 0.01) {
      v.rest = (v.rest ?? 0) + 1;
      if (v.rest > 20) {
        stop(v, 0.06);
        e.beds.delete(name);
      }
    } else v.rest = 0;
  }
  // While he laughs or shakes with fright, that is the joke; nothing else of his knocks.
  const BUSY = /laugh|panic|gasp|die/,
    LAUGH = [
      [0, 1, 1.12],
      [0.17, 0.9, 1.05],
      [0.32, 1, 1],
      [0.46, 0.85, 0.95],
      [0.62, 0.7, 0.9],
      [1.02, 0.8, 1.1],
      [1.17, 0.8, 1.02],
      [1.34, 0.6, 0.92],
    ];
  function listen(e, dt) {
    const { b, line, p } = e,
      { me, state: S } = b,
      root = me.root.matrixWorld.elements,
      X = root[12],
      Y = root[13],
      Z = root[14];
    e.quiet += dt;
    e.stamped += dt;
    e.puffed += dt;
    e.struck += dt;
    e.stopped += dt;
    e.ticked += dt;
    e.age += dt;
    e.sprung += dt;
    e.purse = min(4, e.purse + dt * 7);
    // Beds
    for (const s of e.sockets) s.k = 0;
    for (let i = 0; i < e.sockets.length; i++) {
      const s = e.sockets[i],
        x = me.live?.[s.live],
        k = max(0, min(1, (typeof x === 'object' && x ? x[s.i] : x) ?? 0));
      let t = s;
      for (let j = 0; j < i; j++)
        if (e.sockets[j].bed === s.bed) {
          t = e.sockets[j];
          break;
        }
      if (k > t.k) {
        t.k = k;
        t.from = s.j;
      }
    }
    for (let i = 0; i < e.sockets.length; i++) {
      const s = e.sockets[i];
      if (s.k > 0.03 || e.beds.has(s.bed)) {
        let twin = false;
        for (let j = 0; j < i; j++) if (e.sockets[j].bed === s.bed) twin = true;
        if (!twin) {
          const m = (s.from ?? s.j).matrixWorld.elements;
          bed(e, s.bed, s.k, m[12], m[13], m[14]);
        }
      }
    }
    for (const n in e.flow) {
      const f = e.flow[n];
      if (f.k <= 0) continue;
      if (clock - f.t > 0.18) f.k = max(0, f.k - dt * 5);
      if (f.bed) bed(e, f.bed, f.k * 0.8, f.x, f.y, f.z);
    }
    // The steps of his clip
    const act = S.extra?.act ?? '',
      key = S.phase + (S.mode ? '/' + S.mode : '') + (act ? ':' + act : '');
    if (key !== e.step || S.p < e.at - 0.5) {
      const was = e.step;
      e.step = key;
      e.todo.length = 0;
      e.age = 0;
      const say = line[key] ?? (S.mode ? undefined : line[S.phase]) ?? COMMON[key] ?? COMMON[S.phase];
      if (S.phase === 'laugh') {
        const L = read(line.laugh ?? 'creak');
        LAUGH.forEach(([t, g, q], i) => {
          const u = L[i % L.length];
          e.todo.push({ t, name: u.name, g: g * u.g, p: q * u.p });
        });
      } else if (S.phase === 'gasp') for (const s of read(line.gasp ?? 'creakup')) e.todo.push(s);
      else if (act === 'surrender') for (const s of read(line.sorry ?? 'creakdown')) e.todo.push(s);
      else if (S.phase === 'ouch') {
        if (e.struck > 0.3) for (const s of read('thud | .01 tin .7')) e.todo.push(s);
      } else if (say && !(was === '' && S.phase === 'idle')) for (const s of read(say)) e.todo.push(s);
    }
    e.at = S.p;
    for (let i = 0; i < e.todo.length; i++) {
      const s = e.todo[i];
      if (s.done || e.age < s.t) continue;
      play(s.name, X, Y + 1, Z, s.g, s.p * p);
      e.quiet = min(e.quiet, 0.03);
      if (s.again) e.todo[i] = { ...s, t: s.t + (s.every ?? s.t), every: s.every ?? s.t };
      else {
        e.todo[i] = { ...s, done: true };
      }
    }
    // Feet
    if (dt < 1e-4) return;
    const calm = S.phase === 'idle' && !S.move;
    let foot = 0,
      fx = 0,
      fy = 0,
      fz = 0,
      off = 0,
      up = 0;
    for (const f of e.feet) {
      const m = f.j.matrixWorld.elements,
        y = m[13],
        v = e.fresh ? 0 : (y - f.y) / dt;
      f.y = y;
      if (e.fresh) f.low = y;
      f.low = min(y, f.low + 0.25 * dt);
      if (v < -0.35) f.fall = max(f.fall * 0.9, min(9, -v));
      else if (f.fall && y < f.low + 0.07) {
        if (f.fall > foot) {
          foot = f.fall;
          fx = m[12];
          fy = y;
          fz = m[14];
        }
        f.fall = 0;
      } else f.fall *= 0.8;
      if (y > f.low + 0.25) off++;
      up = max(up, v < 20 ? v : 0);
    }
    if (foot > 0.45 && e.stamped > (S.phase === 'die' ? 0.3 : 0.11)) {
      e.stamped = 0;
      const g = min(1.6, 0.45 + 0.28 * foot);
      for (const s of read(line.step ?? 'step'))
        play(s.name, fx, fy, fz, g * s.g * (S.move || !calm ? 1 : 0.6), s.p * p * (1.08 - 0.03 * min(6, foot)), s.t);
    }
    // All feet off the floor, fast: a spring did that.
    if (e.feet.length && up > 2.6 && off < e.feet.length) e.push = up;
    else if (e.push && off === e.feet.length) {
      if (line.jump !== '' && e.sprung > 0.55)
        for (const s of read(line.jump ?? 'boing'))
          play(s.name, X, Y + 0.6, Z, s.g * min(1, 0.3 + e.push * 0.09), s.p * p, s.t);
      e.push = 0;
      e.sprung = 0;
    } else if (up < 0.5) e.push = 0;
    // Keys that tick, and whatever stops dead
    let best = 0,
      who_ = null,
      rolled = 0;
    for (const a of e.parts) {
      const q = a.j.quaternion,
        o = a.j.position,
        d = min(1, abs(q._x * a.q[0] + q._y * a.q[1] + q._z * a.q[2] + q._w * a.q[3])),
        w = e.fresh ? 0 : (2.828 * sqrt(1 - d)) / dt,
        v = e.fresh ? 0 : hypot(o.x - a.x, o.y - a.y, o.z - a.z) / dt;
      a.q[0] = q._x;
      a.q[1] = q._y;
      a.q[2] = q._z;
      a.q[3] = q._w;
      a.x = o.x;
      a.y = o.y;
      a.z = o.z;
      if (a.ratchet && w > 0.15 && w < 90 && !BUSY.test(S.phase)) {
        if (a.ratchet === 2) rolled = max(rolled, w);
        else if ((a.turn += w * dt) > 0.5) {
          a.turn = 0;
          if (e.ticked > 0.05 && e.purse > 1.6) {
            e.ticked = 0;
            const m = a.j.matrixWorld.elements;
            play(calm ? 'tick' : 'tock', m[12], m[13], m[14], calm ? 0.45 : min(1.2, 0.6 + w * 0.05), p);
          }
        }
      }
      if (a.w > 6 && a.w < 80 && w < a.w * 0.3 && a.w / 15 > best && !a.ratchet) {
        best = a.w / 15;
        who_ = a;
      }
      if (a.v > 2.2 && a.v < 40 && v < a.v * 0.25 && a.v / 5 > best) {
        best = a.v / 5;
        who_ = a;
      }
      a.w = w > a.w ? w : max(w, w < a.w * 0.3 ? w : a.w * 0.7);
      a.v = v > a.v ? v : max(v, v < a.v * 0.25 ? v : a.v * 0.7);
    }
    if (rolled > 0.8) {
      e.roll = (e.roll ?? 0) + rolled * dt;
      if (e.roll > 0.75) {
        e.roll = 0;
        if (e.ticked > 0.07 && e.purse > 1.6) {
          e.ticked = 0;
          for (const s of read(line.tread ?? 'grit'))
            play(s.name, X, Y + 0.2, Z, s.g * min(1, 0.4 + rolled * 0.06), s.p * p, s.t);
        }
      }
    }
    if (
      who_ &&
      best > 0.45 &&
      e.stopped > 0.1 &&
      e.quiet > 0.06 &&
      e.purse > 1 &&
      !BUSY.test(S.phase) &&
      me.root.visible
    ) {
      e.stopped = 0;
      const m = who_.j.matrixWorld.elements;
      for (const s of read(line.stop ?? who_.stuff))
        play(s.name, m[12], m[13], m[14], s.g * min(1, 0.35 + 0.4 * best) * (calm ? 0.6 : 1), s.p * p, s.t);
    }
    // A face that changes while he stands about
    const mood = me.face?.mood ?? '';
    if (mood !== e.mood) {
      if (e.mood && S.phase !== 'laugh' && e.quiet > 0.2 && clock - (e.felt ?? -9) > 1.3) {
        if (mood === 'haha' || mood === 'chuckle') {
          e.felt = clock;
          const u = read(line.laugh ?? 'creak')[0];
          for (let i = 0; i < 3; i++)
            play(u.name, X, Y + 1, Z, 0.7 * u.g, u.p * p * (1.1 - 0.06 * i), i * 0.16 + 0.001);
        } else if (mood === 'shock' && S.phase !== 'gasp' && (e.felt = clock))
          play(read(line.gasp ?? 'creakup')[0].name, X, Y + 1, Z, 0.7, p * 1.1);
        else if (mood === 'wink') play('tick', X, Y + 1, Z, 0.8, p);
      }
      e.mood = mood;
    }
    e.fresh = false;
  }
  function tick(dt, cam, close = 7) {
    if (hidden() || (!N.log && (!wanted || !desk))) {
      for (const e of ears) e.fresh = true;
      return;
    }
    clock += dt;
    mute -= dt;
    near = close;
    camera = cam ?? null;
    if (camera) {
      const m = camera.matrixWorld.elements;
      lx = m[12];
      ly = m[13];
      lz = m[14];
      rx = m[0];
      ry = m[1];
      rz = m[2];
    }
    if (stage)
      for (const f of stage.foes ?? [])
        if (f.body && !ears.some((e) => e.foe === f)) {
          watch(f.body);
          ears.at(-1).foe = f;
        }
    for (let i = ears.length - 1; i >= 0; i--) {
      const e = ears[i],
        { b } = e,
        f = e.foe;
      if (e.fallen.size) for (const n of e.fallen) if (!b.me.joints[n].userData.off) e.fallen.delete(n);
      if (f && !stage.foes.includes(f)) {
        forget(b);
        continue;
      }
      if (b.gone || b.down || f?.dead || !b.me.root.visible) {
        for (const v of e.beds.values()) if (!v.over && ac) stop(v, 0.05);
        e.beds.clear();
        e.fresh = true;
        continue;
      }
      who = e;
      listen(e, dt);
      who = null;
    }
  }

  // ---- the hero's blows
  const of = (b) => ears.find((e) => e.b === b || e.foe === b);
  function fight(events, at, b) {
    const x = at.x ?? at[0],
      y = at.y ?? at[1],
      z = at.z ?? at[2],
      e = of(b),
      p = e?.p ?? 1,
      is = (t) => events.find((k) => k.type === t);
    mute = 0.06;
    if (e) {
      e.struck = 0;
      e.quiet = 0;
    }
    const off = is('toolOff'),
      n = is('none'),
      c = is('crack');
    if (is('burst')) {
      play('last', x, y, z, 1, p);
      play('settle', x, 0.2, z, 0.8, p, 2.1);
      return;
    }
    if (off) {
      play('rip', x, y, z, 1, p);
      return;
    }
    if (is('mount')) {
      play('brass', x, y, z, 1, p);
      play('thud', x, y, z, 0.5, p);
      return;
    }
    if (c) {
      play('face', x, y, z, 0.8 + 0.12 * (c.level ?? 1), p * (1.1 - 0.05 * (c.level ?? 1)));
      return;
    }
    if (n?.why === 'closed') play('tink', x, y, z, 1, p);
    else if (n && n.why !== 'gone') play('no', x, y, z, 1, p);
    else if (is('release')) play('unlatch', x, y, z);
  }
  // What kit/open.js says of his mounts. Two in one moment are one noise.
  const LATCH = { mountOpen: ['free', 1], mountShut: ['shut', 1], mountRing: ['tink', 1] };
  function mount(m, b) {
    const l = LATCH[m.type],
      e = of(b ?? m.foe);
    if (!l || clock - (e?.[m.type] ?? -9) < 0.12) return;
    if (e) e[m.type] = clock;
    play(l[0], m.x, m.y, m.z, l[1], e?.p ?? 1);
  }
  let fell = -9;
  // A piece of him comes down. Heavy ones dull and low, small ones bright; the first big one ends with a lid that spins itself quiet.
  function land(joint, x, y, z, speed, b) {
    const e = of(b),
      p = e?.p ?? 1,
      a = e?.parts.find((k) => k.n === joint),
      g = min(1.1, 0.25 + speed * 0.11),
      rest = clock - fell;
    if (rest < 0.05 && speed < 5) return;
    fell = clock;
    if (e?.b.me.joints[joint]?.userData.off && !e.fallen.has(joint)) {
      e.fallen.add(joint);
      play('tin', x, y, z, 1.1, p);
      play('settle', x, y, z, 0.8, p, 0.22);
      return;
    }
    if (speed < 1.6) return play('nick', x, y, z, g, p);
    play(a?.stuff ?? (random() < 0.5 ? 'lid' : 'knock'), x, y, z, g, p * (0.85 + 0.35 * random()));
  }

  // ---- the arena
  let stage = null;
  const HERO = {
    jump: 'ping .7 | rubber .4',
    handup: 'sproing .6 1.3',
    land: 'rubber .8',
    step: 'rubber .28 1.3',
    skid: 'squeak .7',
    clap: 'clap',
    hurt: 'thud | .03 clatter .7',
    dead: 'clatter | .3 creakdown .7',
    heal: 'pop | .08 tick',
    crate: 'knock 1 .7 | .03 clatter | .1 chips',
    lift: 'creak .6 1.2',
    up: 'boing .7 1.2',
    shove: 'whoosh .6 1.2',
    punch: 'whoosh .55 1.3',
    throw: 'whoosh 1 .9',
    loose: 'unlatch 1.4 | .1 rattle',
  };
  function arena(A, fx) {
    stage = {
      get foes() {
        return A.foes ?? [];
      },
    };
    if (fx) hear(fx);
    const at = (e) => [e.x ?? 0, e.y ?? 0, e.z ?? 0],
      h = (n) =>
        A.on(n, (e) => {
          const g = n === 'land' ? min(1.4, 0.4 + (e.power ?? 6) * 0.06) : 1;
          for (const s of read(HERO[n])) play(s.name, ...at(e), s.g * g, s.p, s.t);
        });
    Object.keys(HERO).forEach(h);
    const hit = (type, more) => (e) => {
      const o = of(e.foe);
      if (o) o.struck = 0;
      fight([{ type, ...more, level: e.level ?? 1 }], e, e.foe);
    };
    A.on('clink', (e) => {
      mute = 0.06;
      hit('none', { why: 'body' })(e);
    });
    A.on('hit', (e) => {
      if (e.foe) hit(e.part === 'mount' ? 'mount' : 'crack')(e);
    });
    for (const n of ['mountOpen', 'mountShut', 'mountRing']) A.on(n, (e) => mount({ ...e, type: n }));
    A.on('toolOff', hit('toolOff'));
    A.on('ko', (e) => hit('burst')({ ...e, y: (e.h ?? 2) * 0.5 }));
    return N;
  }
  return N;
}
