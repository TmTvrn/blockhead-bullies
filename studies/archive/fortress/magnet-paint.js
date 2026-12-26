// Paint and light of the magnet's parts: worn blue steel with warm rust on what faces up, brass, chipped red
// enamel, bare pole tips. One material for everything; the vertex says which.
import * as T from 'three';
import { pbr } from '../common/pbr.js';
import { MAG } from './magnet-parts.js';
import { turned } from './magnet-kit.js';

const lit = (s, uniforms) => {
  Object.assign(s.uniforms, uniforms);
  s.vertexShader = 'attribute vec3 tint,kind;varying vec3 vTint,vKind;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvTint=tint;vKind=kind;');
};
export function metalPaint(mist, uniforms) {
  const inv = turned(MAG.at, ...MAG.rot).invert();
  uniforms.uMag = { value: inv };
  return pbr({
    color: '#ffffff', drift: 0.5, scale: 1.7, grain: 3, height: 0.012, roughness: 0.4, vary: 0.22, scratches: 0.35,
    chip: 0, grime: 0.55, grimeColor: '#191320', dust: 0, world: false, side: T.DoubleSide, uniforms, key: 'magnet',
    mist(s) {
      lit(s, uniforms);
      mist(s);
      // Less haze gathers inside a hollow girder than in front of it.
      s.fragmentShader = s.fragmentShader.replace('outgoingLight=haze(outgoingLight);', 'outgoingLight=haze(outgoingLight)*(gl_FrontFacing&&vKind.z<4.5?1.:.45);').replace(
        '#include <lights_physical_fragment>',
        '#include <lights_physical_fragment>\nmaterial.specularColor*=gS;material.specularColorBlended*=gS;material.specularF90*=gS;',
      );
    },
    head: `varying vec3 vTint,vKind;uniform mat4 uMag;uniform float uPower,uLamp,uWarn;float gS=1.;`,
    paint: `
      float ty=vKind.z;col*=vTint;metal=vKind.x;rough+=vKind.y-.4;
      float a1=fbm(p*1.6+3.),a2=fbm(p*5.2+11.),a3=n3(p*10.),a4=n3(p*15.);
      float topward=smoothstep(.45,.85,n.y),fleck=smoothstep(.72,.82,n3(p*6.+5.)*.6+a3*.4);
      float ragged=edge_*1.25+(a2-.5)*1.1+(a3-.5)*.35;
      if(ty<.5){
        // Blue steel. Rust and rubbed-off paint gather on top.
        float rust=smoothstep(.44,.70,a1*.55+a2*.45+topward*.10);
        vec3 warm=mix(vec3(.30,.135,.06),vec3(.56,.31,.16),a2);
        col=mix(col,warm*(.75+.5*a3),rust*(.15+.25*topward));
        col=mix(col,mix(vec3(.36,.25,.19),vec3(.58,.37,.22),smoothstep(3.,8.,p.y))*(.7+.6*a3),topward*(.30+.34*smoothstep(.3,.7,a1*.7+a2*.3)));
        col=mix(col,vec3(.62,.44,.30),fleck*.55);
        col*=1.-.45*smoothstep(.74,.84,n3(p*6.+31.));
        rough+=rust*.2;metal*=1.-.6*rust;up-=fleck*.012;
        float bare=smoothstep(.62,1.15,ragged);
        col=mix(col,vec3(.62,.38,.20),bare*.8);metal=mix(metal,.6,bare);rough=mix(rough,.34,bare);
        glowing+=vec3(1.,.44,.13)*bare*.3;
      }else if(ty<1.5){
        // Brass, brown in the hollows, bright where hands and wrenches were.
        col*=.62+.75*a1;col=mix(col,vec3(.16,.075,.03),smoothstep(.56,.8,a2)*.35);
        col*=1.-.3*fleck;
        gS=.55;float bare=smoothstep(.55,1.2,ragged);
        col=mix(col,vec3(1.,.66,.24),bare*.7);rough=mix(rough,.26,bare);
        glowing+=vec3(1.,.50,.10)*bare*.2;
      }else if(ty<2.5){
        // Enamel: deep red, chipped to dark iron, the chips ringed with pale metal.
        vec3 l=(uMag*vec4(p,1.)).xyz;
        col*=.72+.5*a1;
        float c=n3(p*3.4+17.)*.6+n3(p*7.6+3.)*.4,fw=fwidth(c),chip=smoothstep(.76-fw,.79+fw,c),ringed=smoothstep(.735-fw,.76+fw,c)-chip;
        col=mix(col,vec3(.075,.04,.055),chip*.9);rough=mix(rough,.55,chip);metal=mix(metal,.5,chip);up-=chip*.008;gS=.22;
        col=mix(col,vec3(.75,.42,.38),ringed*.3+fleck*step(.55,a4)*.6);
        float bare=smoothstep(.85,1.35,ragged);
        col=mix(col,mix(vec3(.90,.12,.05),vec3(.95,.50,.30),smoothstep(1.1,1.5,ragged)),bare*.75);
        glowing+=vec3(1.,.10,.03)*(edge_*.10+bare*.12);
        // The joint of the two halves at the crown.
        float line=abs(l.x+.06+.05*sin(l.y*9.)+.03*sin(l.y*23.)+.05*l.z);
        float crack=(1.-smoothstep(.012,.03,line))*step(.6,l.y);
        col*=1.-.93*crack;glowing*=1.-crack;up-=crack*.05;
      }else if(ty<3.5){
        // Bare pole tips, cast and dented, glowing when the current runs.
        vec3 l=(uMag*vec4(p,1.)).xyz;
        col*=.66+.6*a1;col=mix(col,vec3(.30,.15,.08),smoothstep(.42,.68,a2*.6+n3(p*2.3)*.4)*.65);
        float pv=n3(p*3.5+40.)*.65+n3(p*7.+2.)*.35,pit=smoothstep(.74,.80,pv);
        col*=1.-.6*pit;up-=pit*.012;gS=.6;col=mix(col,vec3(.9,.7,.5),fleck*.5);
        float bare=smoothstep(.45,.95,ragged);
        col*=1.-.45*step(.7,vKind.x)*smoothstep(.35,.7,a2);col=mix(col,vec3(1.,.66,.36),bare*.65);rough=mix(rough,.3,bare);
        glowing+=vec3(1.,.56,.2)*bare*.13;
        float low=smoothstep(-${(MAG.down - MAG.steel).toFixed(2)},-${MAG.down.toFixed(2)},l.y);
        glowing+=vec3(1.,.42,.10)*low*low*uPower*uPower*(.25+.5*step(.7,vKind.x))*(.6+.7*a2);
      }else if(ty<4.5){
        glowing=mix(vec3(1.,.36,.05),vec3(1.,.80,.36),smoothstep(.2,1.,abs(dot(normalize(vViewPosition),normalize(vNormal)))))*uLamp;
        col*=.4;rough=.3;metal=0.;fleck=0.;
      }
      if(ty>4.5){col=vec3(.012,.008,.012);glowing=vec3(0.);rough=1.;metal=0.;gS=0.;}
      if(ty<3.5){
        // Dusk from the left, the gate's fire from below, and the lamps' amber on every girder that is about to move.
        glowing+=vec3(1.,.45,.12)*edge_*uWarn*step(0.,p.y-4.8)*step(p.y,14.2)*step(p.z,-28.6)*.5;
        if(!gl_FrontFacing){col*=.05;glowing=vec3(0.);metal=0.;rough=.8;}
      }
    `,
  });
}
export const chainPaint = (mist) =>
  pbr({
    color: '#94643c', color2: '#c98a3e', drift: 1.2, scale: 2.5, grain: 8, height: 0.015, roughness: 0.42, metalness: 0.6, scratches: 0.4, grime: 0.6, dust: 0, mist,
    paint: 'float hi=smoothstep(.55,.8,fbm(p*4.));col=mix(col,vec3(.9,.6,.36),hi*.35);col*=.7+.5*smoothstep(-.3,.8,n.y);',
  });
