// The four lamps in his barrels, in two draws: a deep amber bowl with a hot bulb that sits off centre, and over it the domed glass with
// the glow in the air. `power` per lamp: 0 spent, 1 loaded, more is a flash. place(joints) moves them with their barrels.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BIG, FRONT_Z as MOUTH } from './frame.js';
const { sin, cos } = Math;
const tag = (g, what) => {
  g.deleteAttribute('uv');
  g.setAttribute('what', new T.BufferAttribute(new Float32Array(g.attributes.position.count).fill(what), 1));
  return g;
};
const lathe = (l, n = 20) =>
  new T.LatheGeometry(
    l.map(([r, z]) => new T.Vector2(r, z)),
    n,
  ).rotateX(Math.PI / 2);
const HEAD = 'attribute float what,power;varying float vPower,vWhat;varying vec3 vAt,vN,vEye,vWorldN;';
export function makeLamps() {
  const Z = MOUTH,
    bowl = lathe([
      [0, Z - 0.62],
      [0.27, Z - 0.6],
      [0.36, Z - 0.52],
      [0.4, Z - 0.4],
      [0.43, Z - 0.385],
      [0.46, Z - 0.26],
      [0.49, Z - 0.245],
      [0.52, Z - 0.13],
      [0.545, Z - 0.1],
    ]),
    cap = [];
  for (let i = 0; i <= 7; i++) {
    const a = (i / 7) * 1.75;
    cap.push([0.3 * sin(a), Z - 0.42 + 0.2 * cos(a)]);
  }
  const bulb = lathe(cap.reverse()).translate(-0.045, 0.04, 0),
    power = new T.InstancedBufferAttribute(new Float32Array(4).fill(1), 1).setUsage(T.DynamicDrawUsage);
  const body = mergeGeometries([tag(bowl, 0), tag(bulb, 1)]);
  body.setAttribute('power', power);
  const inside = new T.InstancedMesh(
    body,
    new T.ShaderMaterial({
      side: T.DoubleSide,
      vertexShader: `${HEAD}void main(){vPower=power;vWhat=what;vAt=position;mat3 R=mat3(instanceMatrix);vWorldN=normalize(mat3(modelMatrix)*R*normal);vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vEye=normalize(cameraPosition-w.xyz);vN=normal;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `varying float vPower,vWhat;varying vec3 vAt,vN,vEye,vWorldN;
      void main(){vec3 n=normalize(vWorldN),e=normalize(vEye);if(dot(n,e)<0.)n=-n;float r=length(vAt.xy),deep=clamp((${Z.toFixed(2)}-.10-vAt.z)/.52,0.,1.),p=clamp(vPower,0.,3.),f=pow(1.-max(dot(n,e),0.),3.);vec3 c;
        float sky=.35+.65*smoothstep(-.4,.9,n.y);
        if(vWhat>.5){vec3 cold=vec3(.16,.13,.10)*sky+.5*f;vec2 o=vAt.xy-vec2(-.045,.04);float core=smoothstep(.30,.04,length(o-vec2(-.03,.04)));
          vec3 hot=mix(vec3(1.,.66,.20)*1.25,vec3(1.,.93,.72)*2.6,core);c=cold*(1.-min(p,1.))+hot*p+vec3(.55,.05,.0)*exp(-pow((p-.12)/.10,2.))*.5;}
        else{// amber bowl: pressed rings that catch the bulb, darker into the depth where the bulb hides it
          vec2 to=vec2(-.045,.04)-vAt.xy;float near=1./(1.+9.*dot(to,to)),ring=.5+.5*sin(vAt.z*105.);
          vec3 amber=mix(vec3(.95,.36,.035),vec3(1.,.55,.09),near);c=amber*vec3(.10,.085,.08)*sky+.10*f;
          amber=mix(vec3(.80,.20,.012),vec3(1.,.42,.045),near);c+=amber*p*(.22+.95*near*near+.25*near)*(.62+.38*ring)*(1.-.35*deep);c+=vec3(1.,.62,.22)*p*.30*pow(ring,8.)*near;}
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }),
    4,
  );
  const dome = [];
  for (let i = 0; i <= 6; i++) {
    const a = (i / 6) * 1.05;
    dome.push([(0.535 * sin(a)) / sin(1.05), Z - 0.1 + (0.17 * (cos(a) - cos(1.05))) / (1 - cos(1.05))]);
  }
  const glass = tag(lathe(dome.reverse()), 0),
    flare = tag(new T.PlaneGeometry(2, 2).translate(0, 0, 0).toNonIndexed(), 1),
    air = mergeGeometries([glass.toNonIndexed(), flare]);
  air.setAttribute('power', power);
  const over = new T.InstancedMesh(
    air,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { halo: { value: 1 } },
      // The glow always turns to the eye and lies a little in front, so the barrel does not cut it.
      vertexShader: `${HEAD}varying vec2 u;void main(){vPower=power;vWhat=what;vAt=position;u=position.xy;mat4 M=modelMatrix*instanceMatrix;vWorldN=normalize(mat3(M)*normal);
      if(what>.5){vec4 c=viewMatrix*M*vec4(0.,0.,${(Z - 0.1).toFixed(2)},1.);float s=length(M[0].xyz);vec3 ax=normalize(mat3(M)*vec3(0.,0.,1.));vec3 to=normalize(cameraPosition-(M*vec4(0.,0.,${Z.toFixed(2)},1.)).xyz);vN=vec3(smoothstep(-.05,.55,dot(ax,to)),0.,0.);c.xy+=position.xy*s*1.75;c.xyz+=normalize(-c.xyz)*s*.9;gl_Position=projectionMatrix*c;}
      else{vec4 w=M*vec4(position,1.);vEye=normalize(cameraPosition-w.xyz);vN=normal;gl_Position=projectionMatrix*viewMatrix*w;}}`,
      fragmentShader: `uniform float halo;varying float vPower,vWhat;varying vec3 vAt,vN,vEye,vWorldN;varying vec2 u;
      void main(){float p=clamp(vPower,0.,3.);vec3 c;
        if(vWhat>.5){float d=length(u);c=vec3(1.,.55,.16)*(pow(max(0.,1.-d),3.)*.42+.35*exp(-d*d*26.))*min(p,1.+(p-1.)*.3)*halo*vN.x;}
        else{vec3 n=normalize(vWorldN),e=normalize(vEye);float f=pow(1.-max(dot(n,e),0.),4.);vec3 r=reflect(-e,n);
          // What the glass mirrors: a soft box above, a strip beside, and its own rim.
          float a=smoothstep(.10,.03,abs(dot(r,normalize(vec3(-.45,.80,.42)))-.93)),b=smoothstep(.05,.0,abs(r.x-.62))*smoothstep(.6,.2,abs(r.y));
          c=vec3(.95,.97,1.)*(a*.32+b*.16+f*.30);}
        gl_FragColor=vec4(c,1.); // meant for the finished picture: light laid over it
      }`,
    }),
    4,
  );
  inside.name = 'lamps';
  over.name = 'lamp glass';
  over.renderOrder = 9;
  inside.frustumCulled = over.frustumCulled = false;
  const size = new T.Matrix4().makeScale(BIG, BIG, BIG),
    m = new T.Matrix4(),
    rack = new T.Matrix4();
  return {
    meshes: [inside, over],
    power,
    halo: over.material.uniforms.halo,
    place(joints) {
      for (let i = 0; i < 4; i++) {
        const J = joints['barrel' + i],
          R = joints[i % 2 ? 'rackL' : 'rackR'];
        J.updateMatrix();
        R.updateMatrix();
        m.multiplyMatrices(rack.copy(R.matrix), J.matrix).multiply(size);
        inside.setMatrixAt(i, m);
        over.setMatrixAt(i, m);
      }
      inside.instanceMatrix.needsUpdate = over.instanceMatrix.needsUpdate = power.needsUpdate = true;
    },
  };
}
