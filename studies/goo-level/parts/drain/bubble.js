// The bubble he rides, and the ring it grows from: a nozzle in the floor that breathes little bubbles.
import * as T from 'three';
import { lathe, pose } from '../../view/shapes/rooms.js';

const { sin, cos } = Math;

// A thin film: bright at its rim, in the colours of soap.
function film() {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.FrontSide,
    uniforms: { t: { value: 0 }, k: { value: 1 } },
    vertexShader:
      'varying vec3 n,v,p;uniform float t;void main(){p=position;vec3 q=position*(1.+.03*sin(position.y*4.+t*3.)+.025*sin(position.x*5.-t*2.3));vec4 m=modelViewMatrix*vec4(q,1.);v=-m.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*m;}',
    fragmentShader: `varying vec3 n,v,p;uniform float t,k;void main(){vec3 N=normalize(n),V=normalize(v);float s=1.-max(dot(N,V),0.),f=pow(s,2.4);vec3 film=.5+.5*cos(6.283*(vec3(.0,.33,.67)+s*1.3+.25*sin(p.y*2.+t*.7)+.15*sin(p.x*3.-t)));vec3 c=mix(vec3(.72,1.,.25),film,.45)*f*1.25;float g=smoothstep(.93,.985,dot(N,normalize(vec3(-.45,.65,.6))))+.45*smoothstep(.965,.99,dot(N,normalize(vec3(.5,-.55,.65))));gl_FragColor=vec4((c+g)*k,(f*.75+g+.06)*k);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  });
}

// So that one sees from far that here something goes up.
function nozzle(ctx, t) {
  const K = ctx.shape;
  ctx.still(
    t.partId,
    [
      lathe(
        K,
        'violet',
        [
          [1.75, 0],
          [1.75, 0.1, 1],
          [1.62, 0.17, 1],
          [1.4, 0.17, 0.8],
          [1.3, 0.03, 0.4],
          [0.3, 0.02],
        ],
        48,
      ),
      lathe(
        K,
        'amber',
        [
          [1.52, 0.172],
          [1.52, 0.19],
          [1.46, 0.19],
          [1.46, 0.172],
        ],
        48,
      ),
    ],
    K.at(t.at.x, t.at.y, t.at.z),
  );
}

export const bubble = (ctx, t) => {
  const mat = film();
  const m = new T.Mesh(new T.SphereGeometry(1.5, 40, 28), mat);
  m.renderOrder = 4;
  ctx.group('bubble').add(m);
  ctx.groups.bubble.userData.always = true;
  nozzle(ctx, t);
  const { at } = t;
  const small = new T.InstancedMesh(new T.SphereGeometry(1, 14, 10), mat, 12);
  small.frustumCulled = false;
  small.renderOrder = 4;
  ctx.group(t.partId).add(small);
  return {
    tick(_, time) {
      mat.uniforms.t.value = time;
      const s = t.solid;
      const k = t.size;
      m.visible = k > 0.03;
      const sit = t.wait > 0 ? 0.07 : 0;
      m.position.set(s.x, s.top + 1.02 - sit, s.z);
      m.scale.set(k * (1 + sit), k * (0.97 - sit), k * (1 + sit));
      for (let i = 0; i < 12; i++) {
        const u = (time * 0.16 + i / 12) % 1;
        const a = i * 2.4;
        const r = 0.4 + (i % 4) * 0.4;
        small.setMatrixAt(
          i,
          pose(
            at.x + sin(a + time * 0.5) * r,
            at.y + 0.2 + u * 7.5,
            at.z + cos(a + time * 0.4) * r,
            0,
            0,
            0,
            0.05 + 0.07 * (i % 3) * (1 - u) + 0.03,
          ),
        );
      }
      small.instanceMatrix.needsUpdate = true;
    },
  };
};
