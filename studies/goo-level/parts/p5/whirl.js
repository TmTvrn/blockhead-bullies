// What is left of the slime at low tide runs round and round before the old door: streaks and foam on the surface.

import { smooth } from '../../view/shapes/melted.js';
import { id } from './panels.js';

const { PI } = Math;

export function whirl(ctx, d) {
  const { L } = ctx;
  const T = ctx.T;
  const u = { uT: { value: 0 }, uA: { value: 1 } };
  const mat = new T.ShaderMaterial({
    name: 'whirl',
    uniforms: u,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -8,
    vertexShader:
      'varying vec2 q;void main(){q=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 q;uniform float uT,uA;void main(){float r=length(q),a=atan(q.y,q.x),s=a*3.+7.*log(r+.12)+uT*2.6,f=smoothstep(.45,.95,sin(s)*.75+.35*sin(s*2.3+r*9.-uT*1.7)),g=smoothstep(.55,.9,sin(a*5.+11.*log(r+.12)+uT*3.4));float e=smoothstep(1.,.72,r)*smoothstep(.05,.2,r);vec3 c=mix(vec3(.10,.26,.01),vec3(1.,1.,.88),f);float k=smoothstep(.3,.08,r);gl_FragColor=vec4(mix(c,vec3(.03,.08,.0),k),max(max(f*.95,(1.-g)*.42)*e,k*.92)*uA);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
  });
  const g = new T.PlaneGeometry(2, 2, 14, 14).rotateX(-PI / 2);
  const P = g.attributes.position;
  for (let i = 0; i < P.count; i++) P.setY(i, -0.34 * Math.exp(-7 * (P.getX(i) ** 2 + P.getZ(i) ** 2)));
  const o = new T.Mesh(g, mat);
  o.scale.setScalar(d.r);
  o.scale.y = 1;
  o.position.set(d.x, d.y, d.z);
  o.renderOrder = 1;
  ctx.group(id).add(o);
  return (time) => {
    const v = d.pool;
    const k =
      v.phase === 'low'
        ? 1
        : v.phase === 'fall'
          ? smooth((v.p - 0.45) / 0.4)
          : v.phase === 'rise'
            ? 1 - smooth(v.p * 5)
            : 0;
    o.visible = k > 0.01 && !L.flags.drained;
    u.uA.value = k;
    u.uT.value = ctx.calm ? time * 0.2 : time;
    o.position.y = v.y + 0.09;
  };
}
