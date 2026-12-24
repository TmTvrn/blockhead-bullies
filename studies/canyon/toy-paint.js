// The lacquer of the bullies in this picture: pure color, crisp chips along the edges down to pale metal, few specks
// on the faces. Everything is noise, no pictures. Takes the dents of a fist like the coat in valley/bullies.js.
import * as T from 'three';
import { NOISE } from '../common/pbr.js';

export function toyPaint(mist, { dents, hit = { value: 0 }, worn = 1, size = 1, torn = [0, 0, 0, 0] } = {}) {
  const m = new T.MeshPhysicalMaterial({ vertexColors: true, envMapIntensity: 0.5, specularIntensity: 0.14 });
  dents ??= Array.from({ length: 8 }, () => new T.Vector4());
  m.userData = { dents, hit };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uDents: { value: dents }, uHit: hit, uWorn: { value: worn }, uSize: { value: size }, uTorn: { value: new T.Vector4(...torn) } });
    s.vertexShader = 'attribute vec4 kind;varying vec4 vKind;varying vec3 vAt;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt=position;vKind=kind;');
    s.fragmentShader = (`varying vec4 vKind;varying vec3 vAt;uniform vec4 uDents[8],uTorn;uniform float uHit,uWorn,uSize;float gRough,gMetal,gDeep;vec3 gGlow;${NOISE}\n` + s.fragmentShader)
      .replace(
        '#include <color_fragment>',
        `vec3 p=vAt*uSize;float edge=max(vKind.x,0.),painted=1.-smoothstep(.3,.7,vKind.y);
        float big=fbm(p*1.3+3.),mid=n3(p*5.5),fine=n3(p*17.),tiny=n3(p*46.);
        // Along the edges: here a hair line, there a bite.
        float line=edge*.95+(big-.5)*2.1+(mid-.5)*.75+(fine-.5)*.55+(tiny-.5)*.16-1.24+(uWorn-1.)*.5;
        // Specks, in loose groups.
        float aa=fwidth(line),speck=.8*smoothstep(.87,.93,n3(p*24.+40.)+(tiny-.5)*.12)*smoothstep(.45,.65,fbm(p*1.7+9.))*uWorn*smoothstep(.012,.05,max(vColor.r,vColor.b));
        gDeep=0.;
        for(int i=0;i<8;i++){vec4 d=uDents[i];if(d.w<=0.)continue;float r=length(vAt-d.xyz)/d.w;
          line=max(line,(1.-smoothstep(.75,1.15,r+(mid-.5)*.5))*.5-.22+(fine-.5)*.5);
          gDeep-=d.w*.55*pow(max(0.,1.-r*r*.7),2.);}
        float rip=0.,crease=0.;
        // One place where the lacquer was torn off and the sheet lies bare and crumpled.
        if(uTorn.w>0.){vec3 o_=vAt-uTorn.xyz;float r=length(o_)/uTorn.w+(fbm(p*3.3+11.)-.5)*1.5+(fine-.5)*.35;rip=smoothstep(1.,.98-aa,r);crease=clamp(.55+(fbm(p*5.+vec3(.12,.16,.1))-fbm(p*5.))*3.2,0.,1.);line=max(line,(1.-r)*.6);}
        float bare=clamp(max(smoothstep(-.5*aa,.5*aa+.02,line),speck),0.,1.)*painted,rim=smoothstep(-.09,-.02,line)*(1.-bare)*painted;
        vec3 col=vColor.rgb*(.76+.48*big+.11*(tiny-.5)+.06*(fine-.5));
        // Old lacquer: faint cloudy scuffs, dirt in the corners.
        float scuff=smoothstep(.60,.80,fbm(p*vec3(3.,7.,3.)+21.))*painted;
        col=mix(col,col*.72+vec3(.018),scuff*.35);
        col=mix(col,vec3(.05,.022,.016),rim*.8);
        vec3 raw=mix(vec3(.72,.62,.54),vec3(.36,.21,.14),smoothstep(.45,.75,fbm(p*4.+5.)))*(.75+.5*fine);
        raw=mix(raw,vec3(.46,.36,.29)*(.22+1.15*crease),rip);
        col=mix(col,raw,bare);
        // The lacquer is thin and bright where it runs over an edge.
        col=mix(col,col*1.35+vec3(.05,.045,.045),smoothstep(.35,.9,edge)*(1.-bare)*painted*.6);
        // Bright metal gets brown freckles.
        float fleck=(1.-painted)*smoothstep(.58,.75,fbm(p*5.+2.));col=mix(col,vec3(.30,.18,.12),fleck*.6);
        gMetal=mix(vKind.y,.75-.55*rip,bare)*(1.-fleck*.4);gRough=mix(vKind.z+scuff*.16+(mid-.5)*.06,.42,bare)+fleck*.25;
        gGlow=vColor.rgb*vKind.w;col=mix(col,vec3(1.),uHit*.4);gDeep-=bare*.004+rim*.002-(fine-.5)*.0006;
        diffuseColor.rgb=col*.74;`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(gRough,.08,1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gMetal;')
      .replace(
        '#include <normal_fragment_maps>',
        `{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1);
        vec3 g=sign(det)*(dFdx(gDeep)*r1+dFdy(gDeep)*r2);normal=normalize(abs(det)*normal-g);}`,
      )
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gGlow;')
;
    mist(s);
    // Deep lacquer: no gray veil over the color.
    s.fragmentShader = s.fragmentShader.replace('outgoingLight=haze', '{float l_=dot(outgoingLight,vec3(.3,.6,.1));outgoingLight=max(vec3(0.),mix(vec3(l_),outgoingLight,1.+.14*painted*step(.3,vColor.g)));}outgoingLight=haze');
  };
  m.customProgramCacheKey = () => 'canyon-toy';
  return m;
}
// Walker's lamps: a white-hot bulb, seen a little from the side, in a ribbed amber bowl.
export function lampGlass() {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexShader: 'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 q;void main(){float r=length(q),b=length(q-vec2(.16,.0));
      vec3 c=mix(vec3(1.,.70,.20),vec3(.62,.23,.02),smoothstep(.55,.95,r));
      c*=1.-.22*(.5+.5*sin(r*44.))*smoothstep(.45,.6,r);
      c=mix(c,vec3(1.,.42,.05),.8*exp(-pow((r-.94)/.05,2.)));
      c=mix(c,vec3(1.,.86,.42),smoothstep(.80,.50,b));c=mix(c,vec3(1.,.985,.90),smoothstep(.56,.42,b));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      }`,
  });
}
