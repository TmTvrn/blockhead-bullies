// Walker's four lamps: hot lenses in an amber ring, and the light they spill into the air.
import * as T from 'three';

export function lightLamps(toy, { power = 1, halo = 1 } = {}) {
  const dome = [];
  for (let i = 0; i <= 8; i++) dome.push(new T.Vector2( Math.sin((i / 8) * 1.45), 0.42 * Math.cos((i / 8) * 1.45)));
  const lens = new T.InstancedMesh(
      new T.LatheGeometry(dome.reverse(), 24).rotateX(Math.PI / 2),
      new T.ShaderMaterial({
        side: T.DoubleSide,
        uniforms: { power: { value: power }, rings: { value: toy.lenses ? 1 : 0 } },
        vertexShader: 'varying float r;void main(){r=length(position.xy);gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
        fragmentShader: `varying float r;uniform float power,rings;void main(){
          vec3 c;if(rings>.5){c=mix(vec3(1.,.98,.86)*1.15,vec3(1.,.83,.22),smoothstep(.30,.56,r));c=mix(c,vec3(1.,.60,.03),smoothstep(.56,.80,r));
            // Rings pressed into the glass.
            c*=1.-.30*exp(-pow((r-.66)/.035,2.))+.35*exp(-pow((r-.72)/.03,2.))+.5*exp(-pow((r-.93)/.035,2.));c=mix(c,vec3(.62,.24,.02),smoothstep(.95,1.,r));}
          else{c=mix(vec3(1.,.97,.80),vec3(1.,.80,.30),smoothstep(.25,.62,r));c=mix(c,vec3(.95,.42,.05),smoothstep(.60,.78,r));
          c=mix(c,vec3(.45,.13,.02),smoothstep(.80,.98,r)*(1.-.6*smoothstep(.95,1.,r)));}gl_FragColor=vec4(c*mix(.75,1.,power),1.);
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
        vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;vec4 c=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);float s=length((modelMatrix*instanceMatrix)[0].xyz)*3.;c.xy+=position.xy*s;c.z+=.5*s;gl_Position=projectionMatrix*c;}',
        fragmentShader: 'varying vec2 u;uniform float power;void main(){float d=length(u);float g=pow(max(0.,1.-d),2.6);gl_FragColor=vec4(vec3(1.,.62,.22)*g*.32*power,1.);}',
      }),
      4,
    ),
    m = new T.Matrix4();
  let i = 0;
  const put = () => (lens.setMatrixAt(i, m), air.setMatrixAt(i++, m));
  if (toy.lenses) for (const l of toy.lenses) (m.copy(l.m).scale(new T.Vector3(l.r, l.r, l.r)).premultiply(new T.Matrix4().makeTranslation(...toy.rest.head.map((x) => -x))), put());
  else for (const x of [-1.52, 1.52]) for (const y of [5.14, 4.1]) (m.makeTranslation(x, y - 3.68, 1.12).scale(new T.Vector3(0.33, 0.33, 0.33)), put());
  lens.frustumCulled = air.frustumCulled = false;
  air.renderOrder = 9;
  toy.J.head.add(lens, air);
}
