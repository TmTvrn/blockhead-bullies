// Bubbles on the pools: they swell, stand, and burst. All of it in the shader.
import * as T from 'three';
import { hash } from './chance.js';
import { TAU, once, tube } from './goo.js';

const { sin, cos, min, ceil, floor } = Math;
const FIELD = 24; // metres
const FAR = 22; // metres: from here on a simple dome will do

export function makeBubbles({ now, slow, low, add }) {
  const skin = new T.MeshPhysicalMaterial({
    color: '#a8dc1c',
    transparent: true,
    depthWrite: false,
    roughness: 0.05,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    emissive: '#8ccc00',
    emissiveIntensity: 0.35,
    envMapIntensity: 1.6,
  });
  skin.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uTime: now, uCalm: slow });
    s.vertexShader = once(
      once(
        'uniform float uTime,uCalm;attribute vec4 aB;attribute float aP;varying float vPop,vUp_;\n' + s.vertexShader,
        '#include <beginnormal_vertex>',
        `float c=fract(uTime/aP+aB.w),k=floor(uTime/aP+aB.w),grow=smoothstep(0.,.5,c),pop=clamp((c-.93)*aP/.16,0.,1.),gone=step(1.,pop),b=position.y*1.5708,flat_=1.-pop;vPop=pop;vUp_=position.y;
      float R=aB.z*(.35+.65*grow)*(1.+.05*sin(uTime*2.3+aB.w*40.)*grow)*(1.+.3*pop)*(1.-gone),H=R*(.30+.72*grow)*(1.-.75*pop);vec3 objectNormal=normalize(vec3(position.x*cos(b),sin(b)*1.1+.02,position.z*cos(b)));`,
      ),
      '#include <begin_vertex>',
      `float foot=1.+.30*pow(1.-position.y,9.);vec3 transformed=vec3(aB.x,0.,aB.y)+vec3(position.x*cos(b)*R*foot,sin(b)*H,position.z*cos(b)*R*foot)+vec3(sin(k*7.1+aB.w*50.),0.,cos(k*5.3+aB.w*30.))*.45;transformed.y+=.02+.05*sin(uTime*.5+aB.x);`,
    );
    s.fragmentShader = once(
      'varying float vPop,vUp_;\n' + s.fragmentShader,
      '#include <opaque_fragment>',
      `float fr=1.-abs(dot(normalize(vViewPosition),normal));float rimmed=pow(fr,2.2),spark=smoothstep(.945,.975,dot(normal,vec3(-.42,.70,.577)))+.45*smoothstep(.90,.96,dot(normal,vec3(.55,-.05,.83)))*smoothstep(.2,.5,vUp_);diffuseColor.a=clamp(.20+rimmed*.9+.9*smoothstep(.14,.02,vUp_)+dot(reflectedLight.directSpecular+reflectedLight.indirectSpecular,vec3(.25)),0.,1.)*(1.-vPop*.6)+spark*.8*(1.-vPop);outgoingLight+=vec3(.95,1.,.7)*spark*.9+vec3(.75,1.,.18)*(rimmed*.75+.45*smoothstep(.14,.02,vUp_));\n#include <opaque_fragment>`,
    );
  };
  skin.customProgramCacheKey = () => 'goo-bubble';
  const shapeOf = ({ P, N, I }) => {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
    g.setIndex(I.flatMap((v, i, a) => (i % 3 ? [] : [a[i], a[i + 2], a[i + 1]])));
    return g;
  };
  const shapes = [shapeOf(tube([0, 0.05, 0.22, 0.48, 0.75, 1], low ? 12 : 18)), shapeOf(tube([0, 0.08, 0.5, 1], 9))];
  // The bubbles number `list` out of B (x, z, radius, phase) and S (seconds a round).
  function field(list, B, S) {
    const lod = new T.LOD(),
      at = new T.InstancedBufferAttribute(new Float32Array(list.flatMap((i) => B.slice(i * 4, i * 4 + 4))), 4),
      time = new T.InstancedBufferAttribute(new Float32Array(list.map((i) => S[i])), 1),
      mid = [0, 1].map((k) => (floor(B[list[0] * 4 + k] / FIELD) + 0.5) * FIELD);
    lod.position.set(mid[0], 0, mid[1]);
    shapes.forEach((shape, i) => {
      const g = new T.InstancedBufferGeometry();
      for (const name of ['position', 'normal']) g.setAttribute(name, shape.attributes[name]);
      g.setIndex(shape.index);
      g.setAttribute('aB', at);
      g.setAttribute('aP', time);
      g.instanceCount = list.length;
      const m = new T.Mesh(g, skin);
      m.position.set(-mid[0], 0, -mid[1]); // the shader puts each one where it belongs in the pool
      m.boundingSphere = new T.Sphere(new T.Vector3(mid[0], 0, mid[1]), FIELD * 0.71 + 2);
      m.renderOrder = 3;
      m.name = 'bubbles';
      m.castShadow = m.receiveShadow = false;
      lod.addLevel(m, i * (FAR + FIELD * 0.71));
    });
    return lod;
  }
  // o: a pool of pools.js, far(x, z): how far the next thing is. Gives a group, or null where there is no place for one.
  return function foam(o, far) {
    const { p } = o,
      area = o.w * o.d,
      n = min(low ? 40 : 110, ceil(area / 14)),
      B = [],
      S = [];
    let seed = p.x * 3.1 + p.z;
    const r = () => hash((seed += 1.37));
    for (let i = 0; i < n * 3 && B.length < n * 4; i++) {
      const x = (r() - 0.5) * o.w,
        z = (r() - 0.5) * o.d,
        big = 0.16 + 0.78 * r() ** 3,
        many = 1 + floor(r() * 4.5);
      for (let j = 0; j < many && B.length < n * 4; j++) {
        const a = r() * TAU,
          q = j ? big * (1.1 + 0.6 * r()) : 0,
          R = j ? big * (0.22 + 0.42 * r()) : big,
          X = x + q * cos(a),
          Z = z + q * sin(a);
        if (far(X + p.x, Z + p.z) < R + 0.75) continue;
        B.push(X, Z, R, r());
        S.push(4 + 7 * r());
      }
    }
    if (!S.length) return null;
    // Bubbles that stand together are one draw, and each such field is skipped or made simpler on its own.
    const fields = new Map();
    S.forEach((_, i) => {
      const k = [floor(B[i * 4] / FIELD), floor(B[i * 4 + 1] / FIELD)].join();
      fields.has(k) ? fields.get(k).push(i) : fields.set(k, [i]);
    });
    const m = new T.Group();
    for (const list of fields.values()) m.add(field(list, B, S));
    m.name = 'bubbles';
    add(m, p.partId);
    m.position.set(p.x, p.y, p.z);
    m.updateMatrixWorld();
    return m;
  };
}
