import { rnd } from './chance.js';

const { sin, PI, min, abs, hypot } = Math;

// Beads: a quad each, on which the shader draws a round glass marble. They bob, lean towards him when he is near, and shoot into him when he takes them.
export function makeBeads(ctx) {
  const { T, L, scene } = ctx,
    n = L.gems.length,
    q = new T.PlaneGeometry(2, 2),
    g = new T.InstancedBufferGeometry();
  g.index = q.index;
  g.setAttribute('position', q.attributes.position);
  const spot = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4),
    look = new T.InstancedBufferAttribute(new Float32Array(n * 2), 2);
  spot.setUsage(T.DynamicDrawUsage);
  g.setAttribute('spot', spot);
  g.setAttribute('look', look);
  const m = new T.ShaderMaterial({
      name: 'beads',
      uniforms: {
        uTime: { value: 0 },
        fogDensity: { value: 0 },
        uFog: { value: new T.Color() },
        uKey: { value: new T.Color('#fff') },
      },
      vertexShader: `attribute vec4 spot;attribute vec2 look;varying vec2 q,vL;varying float vD;varying vec3 vR;void main(){q=position.xy*1.25;vL=look;vec4 v=viewMatrix*vec4(spot.xyz,1.);vD=-v.z;v.xy+=q*spot.w*smoothstep(3.,6.,vD)*(1.-smoothstep(58.,74.,vD));vR=vec3(viewMatrix[1].x,viewMatrix[1].y,viewMatrix[1].z);gl_Position=projectionMatrix*v;}`,
      fragmentShader: `varying vec2 q,vL;varying float vD;varying vec3 vR;uniform float uTime,fogDensity;uniform vec3 uFog,uKey;void main(){float r=length(q),w=fwidth(r);if(r>1.25)discard;float in_=smoothstep(1.,1.-w*1.5,r);vec3 n=vec3(q,sqrt(max(0.,1.-r*r)));
      // colour by the bead: sky, magenta or gold glass, a white ribbon turning inside
      float h=vL.x;vec3 a=h<.6?vec3(.03,.34,.80):h<.85?vec3(.80,.03,.36):vec3(.95,.42,.02),b=h<.6?vec3(.30,.88,1.):h<.85?vec3(1.,.42,.70):vec3(1.,.86,.28);float t=uTime*1.1+vL.y*6.28;vec3 p=vec3(n.xy*.72,n.z*.5);p.xz=mat2(cos(t),-sin(t),sin(t),cos(t))*p.xz;float s=abs(p.x+.32*sin(p.y*4.2+.5)),rib=smoothstep(.20,.10,s),rib2=smoothstep(.09,.05,abs(s-.34));
      float up=dot(n,vR),fr=pow(1.-n.z,2.5);vec3 c=mix(a,b,smoothstep(-.9,.7,-up)*.85+.15);c=mix(c,vec3(1.,.97,.95),rib*.92);c=mix(c,b*1.15,rib2*.7);c*=.62+.5*smoothstep(-1.,.6,up);c+=b*fr*.9+vec3(.5,.9,.2)*fr*smoothstep(.2,-.9,up)*.6;
      vec2 l=q-vec2(-.34,.42);float spec=smoothstep(.27,.17,length(l*vec2(1.,1.5)))+.6*smoothstep(.10,.05,length(q-vec2(.42,-.50)));c+=uKey*spec*1.4;float calm_=smoothstep(12.,24.,vD),halo=(1.-in_)*smoothstep(1.25,1.,r)*.5*(1.-calm_);c=mix(c,a*.62+b*.10,calm_*.62);
      float f=1.-exp(-pow(vD*fogDensity*1.5,2.));c=mix(c,uFog,f*in_);float al=max(in_,halo);gl_FragColor=vec4(mix(b,c,in_),al*mix(1.,1.-f,1.-in_));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
      transparent: true,
    }),
    mesh = new T.Mesh(g, m);
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  scene.add(mesh);
  const got = new Float32Array(n),
    looks = L.gems.map((_, i) => [rnd(i * 3.7 + 1), rnd(i + 0.3)]),
    S = spot.array;
  return {
    tick(dt, t) {
      const h = L.me,
        c = ctx.camera.position;
      let k = 0;
      m.uniforms.uTime.value = ctx.calm ? 0 : t;
      m.uniforms.fogDensity.value = scene.fog?.density ?? 0;
      if (scene.fog) m.uniforms.uFog.value.copy(scene.fog.color);
      for (let i = 0; i < L.gems.length && i < n; i++) {
        const b = L.gems[i];
        if (b.taken) {
          if (got[i] >= 1) continue;
          got[i] = min(1, got[i] + dt * 5);
        } else {
          got[i] = 0;
          if ((b.late && !L.flags.chute) || (b.moat && !L.flags.guzzler)) continue;
        }
        if (abs(b.x - c.x) > 95 || abs(b.z - c.z) > 95) continue;
        let x = b.x,
          y = b.y + 0.08 * sin(t * 2.6 + i * 0.7),
          z = b.z,
          r = 0.27;
        const dx = h.x - x,
          dy = h.y + 0.8 - y,
          dz = h.z - z,
          d = hypot(dx, dy, dz);
        if (b.taken) {
          const u = got[i];
          x += dx * u * u;
          y += dy * u * u + 0.7 * sin(u * PI);
          z += dz * u * u;
          r *= 1.25 * (1 - u * u);
        } else if (d < 2.8) {
          const u = (1 - d / 2.8) ** 2 * 0.75;
          x += dx * u;
          y += dy * u;
          z += dz * u;
          r *= 1 + 0.15 * u;
        }
        S[k * 4] = x;
        S[k * 4 + 1] = y;
        S[k * 4 + 2] = z;
        S[k * 4 + 3] = r;
        look.array.set(looks[i], k * 2);
        k++;
      }
      g.instanceCount = k;
      mesh.visible = k > 0;
      spot.needsUpdate = look.needsUpdate = true;
    },
  };
}
