// One body for the stage: built in plain paint, with a door for blows and the way he falls. Everything else about him is a number that stage.js and its neighbours write on.
import * as T from 'three';
import { SCALE, frame, hang, hangOwn, plainly, sorted } from '../../../bullies-v2/rig.js';
import { makePlain } from '../../../bullies-v2/skin/plain.js';
import { hush } from '../../../bullies-v2/fx/fx.js';
const { max, hypot } = Math,
  KEEP = 24; // so many blows are remembered

/** How he stands about, as pose() wants to hear it. */
const standing = () => ({
  time: 0,
  phase: 'idle',
  p: 0,
  move: 0,
  flash: 0,
  mode: '',
  yaw: 0,
  enraged: false,
  locked: false,
  reduce: false,
  extra: { calm: true },
});
/** What is true of everybody who has just been built. */
const newcomer = () => ({
  lists: null,
  near: false,
  boss: false,
  hidden: false,
  awake: false,
  seen: true,
  asleep: false,
  d: 0,
  idle: 0,
  age: 0,
  far: null,
  warmed: false,
  wires: null,
  blows: null,
  play: null,
  act: null,
  state: standing(),
});

/** Blows go through here. Until he has his sheet they are only remembered. */
function doorForBlows(b, tears) {
  const door = {
    tears,
    hits: 0,
    blows: [],
    get texture() {
      return b.blows?.texture ?? null;
    },
    hit(toy, at, o = {}) {
      if (door.still) return;
      if (!o.along) o = { ...o, along: new T.Vector3().randomDirection() };
      door.blows.push({ toy, at: { x: at.x, y: at.y, z: at.z }, o });
      if (door.blows.length > KEEP) door.blows.shift();
      door.hits++;
      b.blows?.hit(toy, at, o);
    },
    clear() {
      door.blows.length = 0;
      b.blows?.clear();
    },
  };
  return door;
}

/** How he is before he has moved at all: ropes and springs bend, and then his far lists would not fit any more (far.js knows him by his corners). clothes.js puts him back into it for a moment. */
function atFirst({ root, own }) {
  const rest = [];
  root.traverse((o) => {
    const p = own.includes(o) && o.geometry?.attributes.position;
    rest.push({
      o,
      visible: o.visible,
      g: p ? o.geometry : null,
      p: p && !p.isInterleavedBufferAttribute ? p.array.slice() : null,
    });
  });
  return rest;
}

/** `b.burst`: worked out when it is first needed, or by the step 'burst' while nothing is going on. */
function readyToFall(b, makeBurst, fall) {
  let fallen = null;
  b.readyBurst = () => {
    if (fallen) return fallen;
    fallen = makeBurst(b.me, fall);
    const { burst, reset } = fallen; // in pieces he is not posed any more
    fallen.burst = (o) => {
      b.down = true;
      hush(b.me);
      return burst.call(fallen, o);
    };
    fallen.reset = () => {
      b.down = false;
      reset.call(fallen);
    };
    return fallen;
  };
  Object.defineProperty(b, 'burst', { get: b.readyBurst });
  b.fallen = () => fallen;
}

/** `lists` may be a function that loads them. */
function fetchLists(b, lists) {
  if (typeof lists !== 'function') {
    b.lists = lists ?? null;
    return;
  }
  Promise.resolve(lists()).then(
    (x) => (b.lists = x?.default ?? x),
    () => {},
  );
}

/** His meshes on his joints, in the clothes his kind has got so far. */
function assemble(name, kind, model, size) {
  const { root, joints } = frame(name, model.nodes),
    own = hangOwn(name, joints, model.parts),
    paint = makePlain();
  kind.scars ??= model.marks ?? [];
  kind.nodes ??= model.nodes;
  if (!kind.sets) {
    kind.sets = sorted(name, model.nodes, model.parts);
    kind.plain = kind.sets.map(plainly);
  }
  return Object.assign({}, model, {
    root,
    joints,
    own,
    meshes: hang(joints, kind.cut?.toys ?? kind.plain, paint),
    paint,
    stats: {},
    live: {},
    ...(kind.cut && { maps: { size, sky: kind.sky?.texture } }),
  });
}

/**
 * `made` = his { makeModel, makeActing, CARD }, `kind` = what he shares with others of his name.
 * `size`, `tears`, `fine`, `fx`: as in makeStage. `makeBurst` and `fall`: how he goes to pieces.
 */
export function buildBody(name, made, kind, { size, tears, fine, fx, lists, makeBurst, fall }) {
  const me = assemble(name, kind, made.makeModel(), size),
    b = { name, kind, me, look: kind.cut ? 'cut' : 'plain', plain: me.paint, card: made.CARD, ...newcomer() };
  me.damage = doorForBlows(b, tears);
  for (const o of me.own)
    if (o.material?.isMeshStandardMaterial && !o.material.transparent) o.castShadow = o.receiveShadow = true;
  me.root.scale.setScalar(SCALE);
  me.paint.shared.uFine.value = fine;
  me.live ??= {};
  b.fx = fx;
  if (fx) me.fx = fx;
  b.act = made.makeActing(me);
  fetchLists(b, lists);
  if (lists) {
    b.act.pose({ ...b.state, time: 3 });
    b.rest = atFirst(me);
  }
  readyToFall(b, makeBurst, fall);
  const [wide, high] = made.CARD?.size ?? [2, 3],
    half = max(0.6, high) / 2;
  b.half = half;
  b.reach = hypot(max(0.5, wide), half) * 1.15 + 0.6;
  return b;
}

/** Gives back what is his alone. The sheet, the paint and the corners belong to his kind. */
export function dropBody(b) {
  b.far?.dispose();
  b.blows?.texture?.dispose();
  b.me.root.traverse((o) => {
    if (o.name === 'welded') {
      o.skeleton?.dispose();
      o.material.dispose();
    } else if (b.me.own.includes(o)) {
      o.geometry?.dispose();
      for (const m of [o.material].flat()) m?.dispose?.();
    }
  });
  for (const paint of [b.plain, b.paint]) {
    paint?.shell.dispose();
    paint?.metal.dispose();
  }
}
