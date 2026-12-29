// Pictures of the things of part 6: the tank, its jets, the bursting seam, the exam on the lid with the great valve. Owner: D. export const <view name> = (ctx, thing) => ({ tick?(dt, t) }).

import * as T from 'three';
import { spray } from '../../view/shapes/melted.js';

// The bubble that brings him back up.
export const liftbubble = (ctx, t) => {
  const u = { t: { value: 0 } },
    mat = new T.ShaderMaterial({
      name: 'liftbubble',
      transparent: true,
      depthWrite: false,
      uniforms: u,
      vertexShader:
        'varying vec3 n,v,p;uniform float t;void main(){p=position;vec3 q=position*(1.+.03*sin(position.y*4.+t*3.)+.025*sin(position.x*5.-t*2.3));vec4 m=modelViewMatrix*vec4(q,1.);v=-m.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*m;}',
      fragmentShader: `varying vec3 n,v,p;uniform float t;void main(){vec3 N=normalize(n),V=normalize(v);float s=1.-max(dot(N,V),0.),f=pow(s,2.4);vec3 c=mix(vec3(.72,1.,.25),.5+.5*cos(6.283*(vec3(.0,.33,.67)+s*1.3+.25*sin(p.y*2.+t*.7))),.45)*f*1.25;float g=smoothstep(.93,.985,dot(N,normalize(vec3(-.45,.65,.6))))+.45*smoothstep(.965,.99,dot(N,normalize(vec3(.5,-.55,.65))));gl_FragColor=vec4(c+g,f*.75+g+.06);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
    }),
    m = new T.Mesh(new T.SphereGeometry(1.25, 28, 18), mat);
  m.renderOrder = 4;
  m.frustumCulled = false;
  ctx.group(t.partId).add(m);
  ctx.on('pop', (e) => spray(ctx)(e.x, e.y, e.z, 6, { vy: 1, spread: 3, size: 0.08, life: 0.5 }));
  return {
    tick(dt, time) {
      u.t.value = time;
      const k = t.size;
      m.visible = k > 0.03;
      m.position.set(t.x, t.y, t.z);
      m.scale.set(k, k * (t.inside ? 1.06 : 1), k);
    },
  };
};
