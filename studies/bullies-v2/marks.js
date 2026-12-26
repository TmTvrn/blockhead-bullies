// What the floor says: where the next blow lands (the original's red marks), and the ring that runs along it. Metres.
import * as T from 'three';
const mat = (body) =>
  new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    uniforms: { p: { value: 0 }, lock: { value: 0 }, size: { value: new T.Vector2(1, 1) } },
    vertexShader:
      'varying vec2 u;uniform vec2 size;void main(){u=(uv-.5)*size;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 u;uniform float p,lock;uniform vec2 size;const vec3 A=vec3(1.,.62,.08),B=vec3(.95,.06,.04);float s(float d){return 1.-smoothstep(0.,fwidth(d)*1.4,d);}void main(){vec3 c=mix(A,B,lock);float a=0.;${body}gl_FragColor=vec4(c,a);
#include <colorspace_fragment>
}`,
  });
const DISC =
    'float r=size.x*.5,l=length(u),k=atan(u.y,u.x);float teeth=step(.5,fract(k*16./6.2832))*.05*r;a=.16*s(l-r*.97)+.85*s(abs(l-r*.95)-.022*r-teeth*.4)+.30*s(l-r*.92*p);',
  LANE =
    'vec2 h=size*.5;float d=max(abs(u.x)-h.x,abs(u.y)-h.y);float ch=fract((u.y+abs(u.x)*.7)/1.4-p*1.2);a=.14*s(d+.02)+.8*s(abs(d+.05)-.03)+.30*step(ch,.34)*s(d+.12)*smoothstep(-h.y,h.y,u.y+h.y*.4);',
  RING =
    'float r=size.x*.5,l=length(u);c=vec3(1.,.93,.8);a=.9*s(abs(l-r*.96)-.05)+.35*smoothstep(r*.96-.8,r*.96,l)*s(l-r*.96);';
export function makeMarks(scene) {
  const plane = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    pool = (n, body) =>
      Array.from({ length: n }, () => {
        const m = new T.Mesh(plane, mat(body));
        m.visible = false;
        m.renderOrder = 2;
        m.onBeforeRender = () => {};
        scene.add(m);
        return m;
      });
  const discs = pool(6, DISC),
    lanes = pool(2, LANE),
    rings = pool(3, RING);
  let d = 0,
    l = 0,
    r = 0;
  const put = (m, x, y, z, w, h, p, lock) => {
    if (!m) return;
    m.visible = true;
    m.position.set(x, y + 0.012, z);
    m.scale.set(w, 1, h);
    const u = m.material.uniforms;
    u.size.value.set(w, h);
    u.p.value = p;
    u.lock.value = lock ? 1 : 0;
    return m;
  };
  return {
    begin() {
      d = l = r = 0;
      for (const m of [...discs, ...lanes, ...rings]) m.visible = false;
    },
    disc(x, y, z, rad, o = {}) {
      put(discs[d++], x, y, z, rad * 2, rad * 2, o.p ?? 1, o.locked);
    },
    lane(x, y, z, yaw, len, wide, o = {}) {
      const m = put(
        lanes[l++],
        x + (Math.sin(yaw) * len) / 2,
        y,
        z + (Math.cos(yaw) * len) / 2,
        wide,
        len,
        o.p ?? 1,
        o.locked,
      );
      if (m) m.rotation.y = yaw + Math.PI;
    },
    ring(w) {
      put(rings[r++], w.x, w.y, w.z, w.r * 2, w.r * 2, 1, false);
    },
  };
}
