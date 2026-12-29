// The work of the stage in small bits, a little in each picture: building who is expected, laying out, painting, far versions, falls. The nearest first.
import { skySheet } from '../../../bullies-v2/skin/bake.js';
import { MB, nextStep, urgent, weigh, whoGoes } from './order.js';
import { dressUp, goFar, putOn, undress } from './clothes.js';
const { max } = Math,
  now = () => performance.now();

/**
 * `house` = what stage.js knows: its options, `kinds`, `bodies`, `wings`, `asked`, `broken`, `stale`, `clock`, `dropped`.
 * `programs` = the promise that all programs are built, `settle` as in programs.js, `build(name)` makes a body.
 * -> { labour(): one picture's share, times: the longest bit of each kind of work in ms, stop() }
 */
export function makeWork(house, { programs, settle, build }) {
  const { renderer, size, budget, slice, rays, anisotropy, tears, come, work } = house,
    { kinds, bodies, wings, asked, broken, stale } = house,
    gl = renderer?.getContext?.(),
    times = {};
  let built = false,
    farIsReady = false,
    doing = '',
    held = null,
    fence = null;
  programs.then(
    () => (built = true),
    (e) => {
      built = true;
      broken.push(['programs', e.message]);
    },
  );

  // Every chore is a generator. It gives 'whole' = that was a big one, the rest of this picture is for others; a promise = go on when it is kept.
  const steps = {
    *'lay out'({ kind }) {
      const cut = yield* work.layOut(kind.name, kind.nodes, kind.sets, size);
      if (renderer) kind.sky = skySheet(size, renderer);
      kind.cut = cut;
      yield 'whole';
    },
    *'put on'(b) {
      putOn(b, size);
      yield 'whole';
    },
    *far(b) {
      goFar(b, work.far);
      if (b.far.stats?.from === 'worked out') noteOldLists(b.kind);
      if (!farIsReady && renderer?.compileAsync) {
        farIsReady = true;
        yield settle(b.far.mesh);
      }
      yield 'whole';
    },
    *burst(b) {
      b.warmed = true;
      b.readyBurst();
      yield 'whole';
    },
    *paint(b) {
      if (!b.kind.maps) {
        if (!makeRoom(b.kind)) return;
        yield* paintKind(b.kind);
        yield 'whole';
      }
      dressUp(b, work.coat, renderer, tears);
      yield 'whole';
    },
  };
  /** The next of his kind do without: once is enough. */
  function noteOldLists(kind) {
    if (stale.has(kind.name)) return;
    stale.add(kind.name);
    kind.stale = true;
    console.warn(
      `stage: the far lists of ${kind.name} are out of date, he had to work them out himself. Run node studies/crew/far/lists.mjs ${kind.name}`,
    );
  }

  /** Takes the paint of others off if there is none left for this kind. false: not now, ask again in a second. */
  function makeRoom(kind) {
    const list = [...kinds.values()];
    for (const k of list) k.seen = house.wearers(k).some((o) => (o.seen && !o.hidden && !o.far?.on) || o.near);
    const others = list.filter((k) => k !== kind);
    const out = whoGoes(others, weigh(size), budget * MB);
    if (!out) {
      kind.wait = house.clock + 1;
      kind.refused = (kind.refused ?? 0) + 1;
      return false;
    }
    kind.refused = 0;
    out.forEach(takePaintOff);
    return true;
  }
  function takePaintOff(kind) {
    for (const b of house.wearers(kind)) if (b.look === 'painted') undress(b);
    kind.maps.dispose();
    kind.maps = null;
    kind.bytes = 0;
    house.dropped++;
  }
  function* paintKind(kind) {
    const { cut, scars, sky } = kind;
    kind.maps = yield* work.paint(renderer, cut.toys, { size, texels: cut.texels, scars, rays, anisotropy, sky });
    kind.bytes = weigh(size);
    kind.last = house.clock;
  }

  /** The first of those who are expected goes into the wings. */
  function buildNext() {
    const a = asked[0];
    doing = 'build';
    let b;
    try {
      b = build(a.name);
    } catch (e) {
      broken.push([a.name, `build: ${e.message}`]);
      asked.shift();
      a.n = 0;
      return;
    }
    Object.assign(b, { d: 0, near: a.paint, ahead: true, seen: false });
    house.wingsOf(a.name).push(b);
    a.bodies.push(b);
    if (!--a.n) asked.shift();
  }

  /** The most urgent one for whom something can be done now -> [who, what]. */
  function mostUrgent() {
    let who = null,
      what = '',
      least = Infinity;
    const look = (b) => {
      const rank = urgent(b);
      if (b.broken || rank >= least) return;
      const step = nextStep(b, { come });
      if (!step || (step === 'paint' && !b.kind.maps && b.kind.wait > house.clock)) return;
      who = b;
      what = step;
      least = rank;
    };
    for (const b of bodies) if (!b.hidden) look(b);
    for (const l of wings.values()) for (const b of l) if (b.near || b.ahead) look(b);
    return [who, what];
  }

  function* chores() {
    for (;;) {
      if (!built) {
        yield programs.catch(() => {});
        continue;
      }
      if (asked.length) {
        buildNext();
        yield 'whole';
        continue;
      }
      const [b, step] = mostUrgent();
      if (!b) {
        yield 'idle';
        continue;
      }
      doing = step;
      try {
        yield* steps[step](b);
      } catch (e) {
        b.broken = e.message;
        broken.push([b.name, `${step}: ${e.message}`]);
        yield 'whole';
      }
    }
  }

  /** The graphics card has not finished the last bit. */
  function cardIsBusy() {
    if (!fence) return false;
    if (!gl.isContextLost() && gl.getSyncParameter(fence, gl.SYNC_STATUS) !== gl.SIGNALED) return true;
    gl.deleteSync(fence);
    fence = null;
    return false;
  }
  const job = chores();
  function labour() {
    if (held || cardIsBusy()) return; // three things to wait for: a promise, the card, the next picture
    const t = now();
    for (;;) {
      const { value } = job.next();
      if (value?.then) {
        held = value;
        const on = () => (held = null);
        value.then(on, on);
        break;
      }
      if (value === 'idle') return;
      if (value === 'whole' || now() - t >= slice) break;
    }
    times[doing] = max(times[doing] ?? 0, now() - t);
    if (gl?.fenceSync) {
      fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
    }
  }
  return {
    labour,
    times,
    stop() {
      if (fence) gl.deleteSync(fence);
    },
  };
}
