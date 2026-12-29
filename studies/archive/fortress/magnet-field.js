// The light the magnet makes: halos on its lamps and poles, and faint curved lines when the current builds up.
import * as T from 'three';
import { MAG } from './magnet-parts.js';

const { PI, sin, cos } = Math;

export function makeField({ lamps }) {
  const root = new T.Group(),
    a = MAG.wide - MAG.leg / 2,
    uniforms = { uTime: { value: 0 }, uPower: { value: 0 }, uLamp: { value: 1 } };
  // ---- lines from pole to pole, as ribbons that always face the camera
  const N = 28,
    pos = [],
    next = [],
    side = [],
    run = [],
    idx = [];
  const line = (f, k) => {
    for (let i = 0; i <= N; i++)
      for (const s of [-1, 1]) {
        const base = pos.length / 3;
        pos.push(...f(i / N));
        next.push(...f(i / N + 0.01));
        side.push(s);
        run.push(i / N, k);
        if (i < N && s < 0) idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
      }
  };
  let k = 0;
  for (const z of [-0.45, 0, 0.45])
    for (const [drop, wide] of [[0.9, 0.86], [2.0, 1.0], [3.7, 1.16], [6.4, 1.36]]) {
      const w = a * wide,
        f = (t) => [-cos(t * PI) * w * (1 - 0.12 * sin(t * PI)), -MAG.down - Math.pow(sin(t * PI), 0.8) * drop, z * (1 + sin(t * PI) * 1.2)];
      line((t) => f(Math.min(1, Math.max(0, t))), k++ * 0.37);
    }
  const g = new T.BufferGeometry();
  for (const [n, v, s] of [['position', pos, 3], ['next', next, 3], ['side', side, 1], ['run', run, 2]]) g.setAttribute(n, new T.Float32BufferAttribute(v, s));
  g.setIndex(idx);
  const lines = new T.Mesh(
    g,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      vertexShader: `attribute vec3 next;attribute float side;attribute vec2 run;varying vec3 v;
        void main(){vec4 p=modelViewMatrix*vec4(position,1.),q=modelViewMatrix*vec4(next,1.);
        vec2 d=normalize(q.xy-p.xy+1e-5);p.xy+=vec2(-d.y,d.x)*side*.055;v=vec3(run,side);gl_Position=projectionMatrix*p;}`,
      fragmentShader: `uniform float uTime,uPower;varying vec3 v;void main(){
        float soft=exp(-v.z*v.z*5.),w=fract(v.x*1.5-uTime*.32+v.y),pulse=exp(-pow((w-.5)*4.2,2.));
        float a=soft*(.10+.75*pulse)*smoothstep(0.,.08,v.x)*smoothstep(1.,.92,v.x)*max(0.,uPower-.5)*1.3;
        gl_FragColor=vec4(vec3(1.,.62,.26)*a,a);}`,
    }),
  );
  lines.frustumCulled = false;
  lines.matrixAutoUpdate = false;
  lines.renderOrder = 4;
  root.add(lines);
  // ---- halos: the lamps stand still, the two at the poles hang on the magnet
  const n = lamps.length + 2,
    quad = new T.InstancedBufferGeometry();
  quad.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  quad.setIndex([0, 1, 2, 0, 2, 3]);
  const at = new Float32Array(n * 4);
  lamps.forEach((l, i) => at.set([l.at.x, l.at.y, l.at.z, l.r * 5.5], i * 4));
  at.set([-a, -MAG.down - 0.15, 0, -2.3], lamps.length * 4); // below zero: moves with the magnet, shines with the current
  at.set([a, -MAG.down - 0.15, 0, -2.3], lamps.length * 4 + 4);
  quad.setAttribute('spot', new T.InstancedBufferAttribute(at, 4));
  quad.instanceCount = n;
  const hung = { value: new T.Matrix4() },
    halos = new T.Mesh(
      quad,
      new T.ShaderMaterial({
        uniforms: { ...uniforms, uHung: hung },
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader: `attribute vec4 spot;uniform mat4 uHung;uniform float uLamp,uPower;varying vec2 v;varying float k;
          void main(){bool pole=spot.w<0.;vec4 p=viewMatrix*(pole?uHung*vec4(spot.xyz,1.):vec4(spot.xyz,1.));
          k=pole?uPower*.34:uLamp*.8;p.xy+=position.xy*abs(spot.w);p.z+=pole?1.:.3;v=position.xy;gl_Position=projectionMatrix*p;}`,
        fragmentShader: `varying vec2 v;varying float k;void main(){float r=length(v),a=pow(max(0.,1.-r),2.6)*k;gl_FragColor=vec4(vec3(1.,.46,.12)*a,a);}`,
      }),
    );
  halos.frustumCulled = false;
  halos.renderOrder = 5;
  root.add(halos);
  return {
    root,
    update(time, power, lamp, calm) {
      uniforms.uTime.value = calm ? 0 : time;
      uniforms.uPower.value = power;
      uniforms.uLamp.value = lamp;
      lines.visible = power > 0.5;
    },
    face(_, m) {
      hung.value.copy(m);
      lines.matrix.copy(m);
      lines.matrixWorldNeedsUpdate = true;
    },
    quality() {},
  };
}
