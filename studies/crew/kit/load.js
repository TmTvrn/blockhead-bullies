// What every page that brings bullies in and out does alike: arena/load.js, arena/body.js, bench/showroom.js and bench/fight-mode.js.
import { PLAIN } from '../../bullies-v2/rig.js';
import { fallTimes } from './fight.js';
// Props that somebody forgot to give a shadow.
export function propShadows(own) {
  for (const o of own)
    if (o.material.isMeshStandardMaterial && !o.material.transparent) o.castShadow = o.receiveShadow = true;
}
// Everything of his leaves the graphics card. His two paints wait in `frees` until the next one wears the same programs, else they would be compiled again.
export function freeBody({ me, painted }, frees) {
  const own = new Set(),
    pics = new Set();
  me.root.removeFromParent();
  me.root.traverse((o) => {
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
    if (painted) frees.push(m);
    else m.dispose();
  }
  for (const t of pics) (t.renderTarget ?? t).dispose();
  me.maps?.dispose();
  me.damage?.texture.renderTarget?.dispose();
}
// When each of his tools falls while he plays `disarmed`, measured once per bully. Only who has more than one needs it.
const known = new Map();
export function fallsOf(id, me, act, mounts, REEL) {
  if (!known.has(id) && mounts.length > 1) {
    const disarmed = Object.values(REEL)
      .flat()
      .find((s) => s[2]?.extra?.act === 'disarmed');
    if (disarmed) known.set(id, fallTimes(me, act, mounts, disarmed[1]));
  }
  return known.get(id);
}
