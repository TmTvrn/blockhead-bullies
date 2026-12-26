// The light inside the heads: it spills through eyes and mouth, and off Bomb's star.
import * as T from 'three';

const seen = new WeakSet(),
  plane = new T.PlaneGeometry(2, 2);
const mat = (power) =>
  new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { power: { value: power } },
    vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);float s=length(modelMatrix[0].xyz);c.xy+=position.xy*s;c.z+=.25*s;gl_Position=projectionMatrix*c;}',
    fragmentShader: `varying vec2 u;uniform float power;void main(){float g=max(0.,1.-length(u));gl_FragColor=vec4(vec3(1.,.50,.08)*g*g*power,1.);
      #include <colorspace_fragment>
      }`,
  });
export const GLOWS = {};
// Paint of the fortress: holes stay dark, edges are rubbed pale, and the sky is only a breath on the lacquer.
function coat(m) {
  const before = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    before(s, r);
    s.fragmentShader = s.fragmentShader
      .replace(
        'float roughnessFactor=clamp(gRough',
        `{float hollow=step(.65,vKind.z)*(1.-step(.5,vKind.y));
        float rub=smoothstep(.62,.95,max(vKind.x,0.)*.76+(b.g-.5)*1.5+(a.g-.5)*1.1)*painted*(1.-hollow)*smoothstep(.02,.2,max(vColor.r,vColor.b));
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.80,.44,.30),diffuseColor.rgb*2.4+.06,.4),rub*.8);gRough+=rub*.2;
        // Fine wear: cloudy, with dark nicks.
        diffuseColor.rgb*=(.70+.62*a.g)*(1.-.55*smoothstep(.72,.86,b.r)*painted);
        if(hollow>.5){diffuseColor.rgb=vColor.rgb;gMetal=0.;gRough=.95;gDeep=0.;}}
        float roughnessFactor=clamp(gRough`,
      )
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
        #ifdef USE_CLEARCOAT
        material.clearcoat*=vKind.z>.65&&vKind.y<.5?0.:.45;
        #endif
        if(vKind.z>.65&&vKind.y<.5)material.specularColor*=.1;`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        {float k=mix(.30,1.,smoothstep(.3,.7,vKind.y));reflectedLight.indirectSpecular*=k;reflectedLight.directSpecular*=mix(.14,1.,smoothstep(.3,.7,vKind.y));
        #ifdef USE_CLEARCOAT
        clearcoatSpecularIndirect*=.22;clearcoatSpecularDirect*=.18;
        #endif
        }`)
      // Yellow stays yellow in bright light; tone mapping would turn it to cream.
      .replace('#include <tonemapping_fragment>', `#include <tonemapping_fragment>
        {float gold=smoothstep(.25,.4,vColor.r)*smoothstep(.12,.25,vColor.g)*(1.-smoothstep(.05,.2,vColor.b))*(1.-vKind.y);gl_FragColor.b*=1.-.72*gold;gl_FragColor.g*=1.+.12*gold;
        // Blue is dim on the side away from the key.
        float blue=step(vColor.r*1.8,vColor.b)*step(.05,vColor.b);gl_FragColor.rgb*=1.-vec3(.25,.25,.5)*blue*smoothstep(.2,.7,inverseTransformDirection(normal,viewMatrix).x);}`)
      // The bullies are the heroes of the picture: the haze lies thinner on them than on the wall behind.
      .replace('outgoingLight=haze(outgoingLight);', 'outgoingLight=mix(outgoingLight,haze(outgoingLight),.45);');
  };
  const key = m.customProgramCacheKey();
  m.customProgramCacheKey = () => 'fortress-toys' + key;
  m.needsUpdate = true;
}
export function dress(toy) {
  if (seen.has(toy)) return;
  seen.add(toy);
  coat(toy.skin.material);
  for (const [joint, list] of Object.entries(GLOWS[toy.kind] ?? {}))
    for (const [x, y, z, size, power] of list) {
      const m = new T.Mesh(plane, mat(power)),
        r = toy.rest[joint];
      m.position.set(x - r[0], y - r[1], z - r[2]);
      m.scale.setScalar(size);
      m.renderOrder = 7;
      m.frustumCulled = false;
      toy.J[joint].add(m);
    }
}
