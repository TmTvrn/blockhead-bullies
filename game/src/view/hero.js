// Pip, his shadow, what his hands are pointing at, and the crown.
import { clamp01, ease, mix } from '../core/math.js';
import { makePip } from '../actors/pip/pip.js';
import { makeCrown } from '../actors/royals/king/crown.js';
import { aim } from '../game/hero/aim.js';
import { shade } from './pool.js';

const { min } = Math;
const CROWN = 0.46;

export function makeHero({ scene, camera, fx, reduce }) {
  const pip = makePip();
  const crown = makeCrown();
  const shown = {};
  let worn = false;
  scene.add(shade(pip.root));

  function pose(h) {
    Object.assign(shown, h);
    if (h.state === 'press') {
      shown.state = 'ground';
      shown.land = min(h.land, 0.03);
    } else if (h.state === 'fall') shown.state = 'air';
    return shown;
  }

  function marks(stage, h) {
    const drop = h.y - h.groundY;
    if (drop < 30 && h.hp > 0) {
      const lift = clamp01(drop / 7);
      fx.shadow(h.x, h.groundY, h.z, mix(0.5, 0.3, lift), mix(0.5, 0.32, lift));
      if (drop > 0.6 && h.state !== 'hang' && h.state !== 'hoist') fx.landing(h.x, h.groundY, h.z, 0.46);
    }
    const g = stage.focus;
    if (g) fx.reticle(g.x, g.y, g.z, g.kind === 'bomb' ? 0.8 : 0.52, { kind: 'grab', p: 1 });
    if (h.carry || h.charged > 0) {
      const t = aim(stage, h.carry ? 17 : 10, 1.15);
      if (t) fx.reticle(t.x, t.y + (t.aimY ?? t.h * 0.55), t.z, t.r * 0.9, { kind: 'foe', p: 1 });
    }
  }

  // It tumbles down from the King and ends up on the only bare head.
  function crowned(stage, h) {
    if (h.crowned) {
      if (worn) return;
      worn = true;
      pip.head.add(crown);
      crown.position.set(0, -0.06, 0);
      crown.rotation.set(0, 0, 0);
      crown.scale.setScalar(CROWN);
      crown.visible = true;
    } else if (stage.crown) {
      const c = stage.crown;
      const u = min(1, c.age / c.time);
      crown.visible = true;
      crown.position.set(c.x, c.y, c.z);
      crown.rotation.set(reduce ? 0 : (1 - u) * 9, u * 7, 0);
      crown.scale.setScalar(mix(1.3, CROWN, ease(u * 1.15)));
    }
  }

  function bare() {
    worn = false;
    scene.add(crown);
    crown.visible = false;
    crown.scale.setScalar(1);
  }
  shade(crown);
  bare();

  return {
    bind: bare,
    update(stage, _t, dt) {
      const h = stage.hero;
      pip.update(pose(h), stage.mitts, dt, { reduce, eye: camera.position });
      pip.root.visible = !(h.state === 'fall' && h.age > 0.34);
      marks(stage, h);
      crowned(stage, h);
    },
    event: (e) => pip.event?.(e),
  };
}
