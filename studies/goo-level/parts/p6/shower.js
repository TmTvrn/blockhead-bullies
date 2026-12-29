// Cobra's shower: warm water and soap bubbles out of his sponges.
import * as T from 'three';
import { many, rnd } from '../../view/shapes/melted.js';

const { sin, cos, min } = Math;

// Count Cobra's shower: warm water and soap bubbles out of his sponges.
export const shower = (ctx, t) => {
  const N = 46;
  const id = t.partId;
  ctx.mats.soap ??= new T.ShaderMaterial({
    name: 'soap',
    transparent: true,
    depthWrite: false,
    vertexShader:
      'varying vec3 n,e;void main(){vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);n=normalize(normalMatrix*mat3(instanceMatrix)*normal);e=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
    fragmentShader: `varying vec3 n,e;void main(){float d=max(0.,dot(normalize(n),normalize(e))),r=pow(1.-d,1.8),s=smoothstep(.9,.96,dot(normalize(n),normalize(vec3(-.35,.62,.7))));gl_FragColor=vec4(mix(vec3(.62,.88,1.),vec3(1.,.8,.95),r)*(.75+.5*r)+s,.22+.6*r+s);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
  });
  const m = many(ctx, id, [{ kind: 'soap', geometry: new T.SphereGeometry(1, 9, 7) }], N);
  const P = Array.from({ length: N }, (_, i) => ({
    u: rnd(i),
    a: rnd(i + 60) * 6.28,
    r: 0.75 * Math.sqrt(rnd(i + 120)),
    s: rnd(i + 180),
    up: i % 5 === 0,
  }));
  let k = 0;
  return {
    tick(dt, time) {
      k += ((t.on ? 1 : 0) - k) * min(1, dt * 5);
      if (k < 0.02) return m.show(0);
      let n = 0;
      for (const o of P) {
        o.u += dt * (o.up ? 0.45 : 2.3);
        if (o.u > 1) {
          if (!t.on) {
            o.u = 1;
            continue;
          }
          o.u -= 1;
        }
        const x = t.at.x + o.r * sin(o.a);
        const z = t.at.z + o.r * cos(o.a);
        if (o.up) {
          const s = (0.1 + 0.17 * o.s) * min(1, o.u * 6) * k;
          m.set(n++, x + 0.5 * sin(time * 1.3 + o.a), t.at.y + 0.5 + 3 * o.u, z, s);
        } else {
          const s = (0.035 + 0.03 * o.s) * k;
          m.set(n++, x, t.at.y + 3 * (1 - o.u * o.u), z, s, s * 3.2, s);
        }
      }
      m.show(n);
      m.done();
    },
  };
};
