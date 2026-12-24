// Walker's four lamps: hot lenses in an amber ring, and the light they spill into the air.
import * as T from 'three';

export function lightLamps(toy, { power = 1, halo = 1 } = {}) {
  const dome = [];
  for (let i = 0; i <= 8; i++) dome.push(new T.Vector2(0.33 * Math.sin((i / 8) * 1.45), 0.14 * Math.cos((i / 8) * 1.45)));
  const lens = new T.InstancedMesh(
      new T.LatheGeometry(dome.reverse(), 24).rotateX(Math.PI / 2),
      new T.ShaderMaterial({
        side: T.DoubleSide,
        uniforms: { power: { value: power } },
        vertexShader: 'varying float r;void main(){r=length(position.xy)/.33;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
        fragmentShader: `varying float r;uniform float power;void main(){
          vec3 c=mix(vec3(1.,.97,.80),vec3(1.,.80,.30),smoothstep(.25,.62,r));c=mix(c,vec3(.95,.42,.05),smoothstep(.60,.78,r));
          c=mix(c,vec3(.45,.13,.02),smoothstep(.80,.98,r)*(1.-.6*smoothstep(.95,1.,r)));gl_FragColor=vec4(c*mix(.75,1.,power),1.);
          #include <colorspace_fragment>
          }`,
      }),
      4,
    ),
    air = new T.InstancedMesh(
      new T.PlaneGeometry(2.0, 2.0),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        uniforms: { power: { value: power * halo } },
        // Always turned to the eye, and a little in front, so that it lies over the housing.
        vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;vec4 c=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);float s=length(modelMatrix[0].xyz);c.xy+=position.xy*s;c.z+=.5*s;gl_Position=projectionMatrix*c;}',
        fragmentShader: 'varying vec2 u;uniform float power;void main(){float d=length(u);float g=pow(max(0.,1.-d),2.6);gl_FragColor=vec4(vec3(1.,.62,.22)*g*.32*power,1.);}',
      }),
      4,
    ),
    m = new T.Matrix4();
  let i = 0;
  for (const x of [-1.52, 1.52])
    for (const y of [5.14, 4.1]) {
      m.makeTranslation(x, y - 3.68, 1.12);
      lens.setMatrixAt(i, m);
      air.setMatrixAt(i++, m);
    }
  lens.frustumCulled = air.frustumCulled = false;
  air.renderOrder = 9;
  toy.J.head.add(lens, air);
}
