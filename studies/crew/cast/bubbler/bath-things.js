// The meshes of the bath in Helps: a little one, the mud on it, a bubble without slime, and suds. bath.js moves them; nobody sees them before. model.js makes them, so this file must not ask for anything that needs the model.
import * as T from 'three';
import { little } from '../../kit/little.js';
import { film, Skin } from './film.js';

export const SUDS = 16;
const MUD = 9; // as many spots as bath.js has

function mudMesh() {
  const g = new T.SphereGeometry(1, 9, 6),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getY(i), p.getX(i)),
      k = 1 + 0.16 * Math.sin(a * 3 + 1) + 0.1 * Math.sin(a * 5);
    p.setXY(i, p.getX(i) * k, p.getY(i) * k);
  }
  g.computeVertexNormals();
  return new T.InstancedMesh(
    g,
    new T.MeshPhysicalMaterial({ color: '#4a2a12', roughness: 0.55, clearcoat: 0.5, clearcoatRoughness: 0.35 }),
    MUD,
  );
}
export function bathThings() {
  const kids = little(1),
    mud = mudMesh(),
    clear = new Skin(30, 24, { clear: true }),
    suds = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), film({ tiny: true, clear: true }), SUDS);
  suds.renderOrder = 7;
  mud.castShadow = mud.receiveShadow = true;
  for (const m of [kids, mud, clear.mesh, suds]) {
    m.frustumCulled = false;
    m.visible = false;
    m.userData.stays = true;
  }
  return { kids, mud, clear, suds };
}
