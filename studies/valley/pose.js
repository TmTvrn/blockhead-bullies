// The moment of the picture: every part of the bullies goes back to where it was read off. It holds until somebody plays.
import * as T from 'three';
import { lightLamps } from '../common/lamps.js';
import { thin } from './paint.js';
import { toyPaint } from './toy-paint.js';
import { stands } from './toys.js';

const v = new T.Vector3(), q = new T.Quaternion(), e = new T.Euler(), one = new T.Vector3(), m = new T.Matrix4(), back = new T.Matrix4();
const places = {};
const SCALE = { saw: 1.1, bomb: 0.8, walker: 1.0 };
// What the eye sees of a fast blade: rings of light, and a veil of its color.
const whirl = new T.ShaderMaterial({
  transparent: true, depthWrite: false, side: T.DoubleSide,
  vertexShader: 'varying vec2 q;void main(){q=position.yz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec2 q;float h(float n){return fract(sin(n*91.7)*4375.5);}
    void main(){float r=length(q),a=atan(q.y,q.x),k=r*17.,i=floor(k),f=fract(k),on=smoothstep(.1,.9,sin(a*2.+h(i)*2.5-.6)*.6+.45);
    float ring=h(i)*smoothstep(0.,.3,f)*smoothstep(1.,.6,f)*on,veil=.10*smoothstep(1.95,1.5,r);
    gl_FragColor=vec4(mix(vec3(.95,.72,.35),vec3(1.,.93,.80),ring),(ring*.75+veil)*smoothstep(1.98,1.85,r)*smoothstep(1.2,1.45,r));
    #include <colorspace_fragment>
    }`,
});
export function dress(bullies) {
  for (const { toy, kind } of bullies) {
    toy.skin.material = toyPaint(thin, { ...toy.skin.material.userData, size: SCALE[kind], line: kind === 'walker' ? 0.18 : 0.85 });
    if (kind === 'saw') for (const n of ['left', 'right']) { const o = new T.Mesh(new T.RingGeometry(1.2, 2.0, 48).rotateY(Math.PI / 2), whirl); o.renderOrder = 4; toy.J[n].add(o); }
    if (kind === 'walker') lightLamps(toy, { halo: 0.5 });
  }
}
export function holdToys({ bullies, time, calm }) {
  const rock = calm ? 0 : Math.sin(time * 2.1) * 0.02 * Math.min(1, time);
  for (const { kind, toy, pad } of bullies) {
    const { J, rest, link, root } = toy, { out } = (places[kind] ??= stands(kind));
    root.updateMatrixWorld(true);
    for (const n in J) {
      if (!out[n]) {
        J[n].position.set(...rest[n]);
        J[n].quaternion.identity();
        continue;
      }
      // Whoever stands on a spring rides it.
      m.makeTranslation(0, pad ? pad.g.dy : 0, 0).multiply(out[n]).premultiply(back.copy(root.matrixWorld).invert()).decompose(v, q, one);
      J[n].position.set(...rest[n]).applyMatrix4(m);
      J[n].quaternion.copy(q);
      if (n === 'head' || n === 'crest' || n === 'star') J[n].quaternion.multiply(q.setFromEuler(e.set(0, 0, rock)));
      if (n === 'left' || n === 'right') J[n].quaternion.multiply(q.setFromEuler(e.set(calm ? 0 : time * 9, 0, 0)));
      // A key turns by clicks, and starts out flat to us.
      if (n === 'key' && !calm) { const b = time * 1.6; J[n].quaternion.multiply(q.setFromEuler(e.set(0, 0, ((Math.floor(b) + 1 - Math.exp(-6 * (b % 1))) * Math.PI) / 6 * Math.min(1, time * 4)))); }
    }
    link();
  }
}
