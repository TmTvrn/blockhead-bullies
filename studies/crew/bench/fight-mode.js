// The fight in the showroom: the visitor punches him himself. kit/fight.js decides what a blow does, kit/burst.js throws the pieces; this file is his small brain, the aim, the rings and the words.
//   const bout = makeBout(page)    page = { scene, camera, fx, noise, calm, size() -> [W, H], wide(k) = so many times farther away, change(on) = the layout has changed }
//   bout.start(b) · bout.stop() · bout.tap(x, y) in pixels · bout.tick(dt) before he is posed · bout.after(dt) when the camera stands · bout.on
//   b.down is true while he lies in pieces: the page must not pose him then. stop() puts everything back; call it before he is freed.
import * as T from 'three';
import { makeFight, fallTimes, FIRST } from '../kit/fight.js';
import { makeBurst } from '../kit/burst.js';
const { max, min, hypot, sin, exp } = Math,
  $ = (id) => document.getElementById(id),
  OUCH = 0.36,
  REACH = 26; // px a finger may miss a mount by
// What to hit, in his own word, where his card does not speak of brass. A short CARD.hit goes before all of it.
const WORD = {
  saw: 'the hubs',
  bomb: 'the foot of his fuse',
  walker: 'the axles of his racks',
  boxer: 'the big nut',
  bubbler: 'the collar',
  dredger: 'the eye of the hook',
  foldfrost: 'the steel latch',
  jugglers: 'the snap hook',
  piledriver: 'the yellow pin',
  pincers: 'the bayonet pins',
  potter: 'the steel pin',
  punchy: 'the steel latch',
  roller: 'the steel pins',
  slinger: 'the wind-up key',
  squeezer: 'the press lock',
  swingball: 'the cross pin',
};
const hint = ({ id, c }) =>
    `Hit ${c.CARD.hit ?? WORD[id] ?? (/brass/i.test(c.CARD.tool) ? 'the brass' : 'the ring')} to take his weapon, or the face.`,
  knownFalls = new Map();
export function makeBout({ scene, camera, fx, noise, calm, size, wide, change }) {
  let b = null,
    fight,
    burst,
    mounts,
    core,
    mode = '',
    plan = 0,
    left = 0,
    next = null,
    press = 0,
    shake = 0,
    look = 0,
    rings = [],
    was = [],
    aimed = 1;
  const ray = new T.Raycaster(),
    at = new T.Vector3(),
    c = new T.Vector3(),
    v = new T.Vector3(),
    ndc = new T.Vector2(),
    away = [0, 0, -1],
    inv = new T.Matrix4();
  const clip = (r) => Object.keys(b.c.REEL).find((n) => r.test(n)),
    walk = () => Object.keys(b.c.REEL).find((n) => b.c.REEL[n].every((s) => s[0] === 'idle' && s[2]?.move)),
    play = (n) => {
      if (n) b.player.play(n);
      else b.player.stop();
    };
  const words = (t) => {
    if ($('tip').textContent !== t) $('tip').textContent = t;
  };
  const choose = (...list) =>
    $('choice').replaceChildren(
      ...list.map(([text, press], i) =>
        Object.assign(document.createElement('button'), {
          className: i ? 'pill' : 'pill main',
          textContent: text,
          onclick: press,
        }),
      ),
    );

  // ---- where a blow lands
  const seen = (o) => {
      for (; o; o = o.parent) {
        if (!o.visible) return false;
        if (o === b.me.root) return true;
      }
      return false;
    },
    solid = (m) => {
      const a = [m.material].flat()[0];
      return (
        m.isMesh &&
        !m.isInstancedMesh &&
        !m.userData.stays &&
        m.parent &&
        seen(m.parent) &&
        m.matrixWorld.getMaxScaleOnAxis() > 0.01 &&
        a.blending !== T.AdditiveBlending &&
        (b.me.meshes.includes(m) || (m.visible && !a.transparent))
      );
    };
  const walls = () => {
    scene.updateMatrixWorld(true);
    return [...b.me.meshes, ...(b.me.own ?? [])].filter(solid);
  };
  const pixel = (p) => {
    const [W, H] = size();
    v.copy(p).project(camera);
    return [(v.x * 0.5 + 0.5) * W, (0.5 - v.y * 0.5) * H];
  };
  const through = (x, y, list) => {
    const [W, H] = size();
    ray.setFromCamera(ndc.set((x / W) * 2 - 1, 1 - (y / H) * 2), camera);
    return ray.intersectObjects(list, false);
  };
  // Is a mount open to a fist from the camera's side? The same rules as for a real blow, tried on a copy of the fight. Returns the place on it.
  function open(i, list) {
    if (!(fight.record.mounts[i] > 0) || !fight.where(i, c)) return null;
    const p = pixel(c),
      hits = through(...p, list),
      far = ray.ray.origin.distanceTo(c),
      hit = hits[0],
      q = hit && hit.distance < far ? hit.point.clone() : c.clone();
    const e = makeFight({ joints: b.me.joints, mounts, core, record: { ...fight.record, fate: 'armed' } }).hit({
      point: q,
      dir: ray.ray.direction,
      fresh: true,
    })[0];
    return e.type === 'mount' && e.mount === i ? { point: q, hits, p } : null;
  }
  function tap(x, y) {
    if (!b || b.gone || b.down || mode === 'helps') return '';
    const list = walls();
    let hits = through(x, y, list),
      point = hits[0]?.point;
    const dir = ray.ray.direction.clone(),
      sure = point && struck(point, dir);
    // Close to an open mount is on it, unless he meant the face.
    if (sure !== 'mount' && sure !== 'crack' && fight.state !== 'surrendered') {
      let best = REACH;
      for (let i = 0; i < mounts.length; i++) {
        const o = open(i, list);
        if (!o) continue;
        const d = hypot(o.p[0] - x, o.p[1] - y);
        if (d < best) {
          best = d;
          point = o.point;
          hits = o.hits;
        }
      }
    }
    if (!point) return '';
    return blow(point, dir, hits);
  }
  const struck = (point, dir) =>
    makeFight({ joints: b.me.joints, mounts, core, record: { ...fight.record, fate: 'armed' } }).hit({
      point,
      dir,
      fresh: true,
    })[0].type;

  function blow(point, dir, hits = []) {
    const said = fight.hit({ point, dir, fresh: true, press: ++press }),
      is = (t) => said.find((e) => e.type === t),
      miss = is('none'),
      given = fight.state === 'surrendered';
    away[0] = dir.x;
    away[2] = dir.z;
    noise?.fight(said, point, b);
    const on = is('mount') || is('burst');
    fx.emit('clink', { at: point.toArray(), dir: [-dir.x, -dir.y, -dir.z], r: on ? 0.75 : is('crack') ? 0.62 : 0.45 });
    shake = on ? 1 : 0.6;
    if (mode === 'fight') words('');
    if (miss && (given || miss.why === 'cancelled')) return miss.why;
    // The dent stays where the fist was. On his face plate it is two blows wide, with scratches running out.
    const skin = hits.find((h) => h.object.userData.toy !== undefined && h.point.distanceTo(point) < 0.35);
    if (skin && b.me.damage && !is('burst')) {
      const own = skin.object.worldToLocal(skin.point.clone()),
        t = skin.object.userData.toy;
      fight.scar(b.me.damage, t, own, is('crack'));
    }
    const off = is('toolOff');
    if (off) {
      b.me.root.getWorldPosition(v);
      fight.where(off.mount, c);
      room(1, 1.3);
      lies = 0;
      burst.toolOff(off.tool, {
        dir: [c.x < v.x - 0.05 ? -1 : 1, 0, -0.1] /* to his side: in front it would hide him */,
      });
    }
    if (is('burst')) {
      over();
      return 'burst';
    }
    // He takes the blow first, then he answers: shocked by what is gone, or he gives up.
    inv.copy(b.me.root.matrixWorld).invert();
    v.copy(dir).transformDirection(inv);
    b.act.punch?.([v.x, v.y, v.z], on ? 1 : 0.7);
    if (given) {
      next = null;
      if (is('surrender')) {
        mode = 'sorry';
        hurt(giveUp);
      } else hurt(() => play(clip(/surrender/i)));
      words('He gives up.');
    } else {
      const t = is('tough');
      hurt(
        t
          ? () => {
              play(t.play === 'gasp' ? 'Gasp' : clip(/disarm/i));
              wait(t.play === 'gasp' ? 0.55 : t.until - 1 / 60, () => {
                b.player.stop();
                rest(0.9);
              });
            }
          : () => {
              b.player.stop();
              rest(0.7);
            },
      );
    }
    return (off ?? is('mount') ?? is('crack') ?? miss).type;
  }
  let lies = -1; // seconds since the last lost tool came to rest; -1 = the camera stands as usual
  const room = (k, tall) => {
    const [W, H] = size();
    wide(W < H ? tall : k);
  }; // on a phone what lies beside him is out of the picture sooner
  const wait = (s, then) => {
      left = s;
      next = then;
    },
    hurt = (then) => {
      play(b.c.REEL.Punched ? 'Punched' : '');
      wait(OUCH, then);
    },
    rest = (s) => {
      plan = 0;
      wait(s, brain);
    };
  function giveUp() {
    play(clip(/surrender/i));
    choose(['Let him help', help], ['Again', again]);
  }
  // Standing, a few steps, standing, his main attack.
  function brain() {
    const w = walk(),
      what = [w, '', Object.keys(b.c.REEL)[0], ''][plan++ % 4];
    if (!what) {
      b.player.stop();
      wait(1.6, brain);
    } else if (!fight.mayAttack) rest(0.5);
    else {
      play(what);
      next = null;
    }
  }
  function over() {
    mode = 'over';
    next = null;
    b.player.stop();
    b.state.flash = 0;
    b.down = true;
    burst.burst({ dir: away, stay: Infinity });
    fight.where('core', c);
    fx.emit('blast', { at: c.toArray(), r: 1.1, colors: ['red', 'yellow', 'blue'] });
    lies = -1;
    room(1.3, 1.65);
    words('In pieces.');
    choose(['Again', again]);
  }

  // ---- beginning and end
  function whole() {
    burst?.reset();
    b.me.damage?.clear?.();
    b.down = b.gone = false;
    b.player.stop();
    b.state.flash = 0;
    b.state.time = 0;
    b.me.root.visible = true;
  }
  function again() {
    lies = -1;
    wide(1);
    whole();
    fresh();
  }
  function fresh() {
    fight = makeFight({ id: b.id, joints: b.me.joints, mounts, core, falls: knownFalls.get(b.id) });
    mode = 'fight';
    look = 0;
    choose();
    words(hint(b));
    aimed = 1;
    was = mounts.map(() => ({ open: false, age: 9, shown: 0 }));
    rest(1.2);
    plan = 1;
  }
  function help() {
    lies = -1;
    wide(1);
    burst.reset();
    b.player.stop();
    b.state.time = 0;
    mode = 'helps';
    next = null;
    words('');
    choose(['Again', again]);
    play(clip(/help/i));
  }
  function start(who) {
    if (b) stop();
    b = who;
    mounts = b.me.mounts ?? FIRST[b.id]?.mounts ?? [];
    core = b.me.core ?? FIRST[b.id]?.core;
    burst = makeBurst(b.me, {
      floor: 0,
      seed: 7,
      land(j, x, y, z, speed) {
        noise?.land(j, x, y, z, speed, b);
        if (speed > 2) fx.emit('puff', { x, y, z, n: 2, r: 0.1, speed: 0.8 });
      },
    });
    b.player.stop();
    b.gone = false;
    if (!knownFalls.has(b.id) && mounts.length > 1) {
      const fall = Object.values(b.c.REEL)
        .flat()
        .find((s) => s[2]?.extra?.act === 'disarmed');
      if (fall) knownFalls.set(b.id, fallTimes(b.me, b.act, mounts, fall[1]));
    }
    b.state.time = 0;
    rings = mounts.map(() => document.createElement('i'));
    $('rings').replaceChildren(...rings);
    document.body.classList.add('fight');
    fresh();
    change(true);
  }
  function stop() {
    if (!b) return;
    whole();
    b = null;
    mode = '';
    next = null;
    $('rings').replaceChildren();
    choose();
    words('');
    document.body.classList.remove('fight');
    change(false);
  }

  // ---- time
  function tick(dt) {
    if (!b) return;
    fight.tick(dt);
    burst.tick(dt);
    if (b.down) return;
    // The camera saw the tool land. Two seconds later it comes back to him.
    if (lies >= 0) {
      lies = burst.pieces.some((x) => x.state === 'fly' && !x.touched) ? 0 : lies + dt;
      if (lies > 2) {
        lies = -1;
        wide(1);
      }
    }
    if (next) {
      left -= dt;
      if (left <= 0) {
        const f = next;
        next = null;
        f();
      }
    } else if (!b.player.name) {
      if (mode === 'fight') wait(1.2, brain);
      else if (mode === 'helps') wait(0.8, () => play(clip(/help/i)));
    }
  }
  // After the last picture of his surrender he stays as he is, instead of standing there as if nothing had been.
  function hold() {
    if (mode !== 'sorry' || b.player.name || next) return;
    const s = b.c.REEL[clip(/surrender/i)]?.at(-1);
    if (s)
      Object.assign(b.state, {
        phase: s[0],
        p: 1,
        move: 0,
        mode: '',
        extra: { calm: false, from: 0.6, ...s[2]?.extra },
      });
  }
  function after(dt) {
    if (!b) return;
    if (shake > 0.01 && !calm) {
      shake *= exp(-11 * dt);
      const k = 0.035 * shake,
        t = fx.time;
      camera.position.x += k * sin(t * 91);
      camera.position.y += k * sin(t * 77 + 1);
      camera.updateMatrixWorld();
    }
    // A soft ring for a moment on every mount that comes within reach, and again every four seconds. Never while he strikes.
    const can = mode === 'fight' && !b.gone && !b.down && !['wind', 'strike', 'ouch'].includes(b.state.phase);
    look -= dt;
    const now = look <= 0;
    if (now) look = 0.12;
    const list = now && can ? walls() : null;
    for (let i = 0; i < rings.length; i++) {
      const w = was[i],
        e = rings[i];
      w.age += dt;
      if (now) {
        const o = can && !!open(i, list);
        if (o && (!w.open || w.age > 4)) w.age = 0;
        w.open = o;
      }
      const on = !!w.open && w.age < 1.7 && fight.record.mounts[i] > 0;
      if (on || w.on) {
        const r = fight.where(i, c),
          [x, y] = pixel(c),
          [, H] = size(),
          px = max(44, min(150, (r / (0.4252 * camera.position.distanceTo(c))) * H * 2));
        e.style.width = e.style.height = `${px}px`;
        e.style.translate = `${x - px / 2}px ${y - px / 2}px`;
      }
      if (on !== w.on) {
        e.classList.toggle('on', on);
        w.on = on;
      }
    }
  }
  return {
    start,
    stop,
    tap,
    tick,
    hold,
    after,
    again,
    help,
    get on() {
      return !!b;
    },
    get mode() {
      return mode;
    },
    get state() {
      return fight?.state;
    },
    get record() {
      return fight?.record;
    },
    get rings() {
      return was.map((w) => w.open);
    },
    get count() {
      return mounts?.length ?? 0;
    },
    // For tests: a blow on the middle of a mount or of the face, and where that is in the picture.
    strike(which) {
      scene.updateMatrixWorld(true);
      if (!fight.where(which, at)) return 'nowhere';
      return blow(at.clone(), new T.Vector3(0, 0, -1));
    },
    where(which) {
      scene.updateMatrixWorld(true);
      fight.where(which, at);
      return pixel(at);
    },
  };
}
