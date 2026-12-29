// Damage that stays, the way sheet metal takes it. Same use as hero-v2/skin/damage.js (`hit`, `clear`, `texture`), another look: bowls with a bare ring, crooked chips, and tears.
// Chosen with dress(..., { tears: true }). Without it nothing here is used, and he looks as he always did.
// The picture holds fields, not colors, so that their borders stay sharp however near you come:
//   r how deep     g scratches     b how far inside a chip: from .5 the pale primer, from .58 bare iron     a how far inside a tear: from .62 you look through
// `soot` of a blow is the length of its tears here, 0 = none. A tear stays on the flat face it began on.
import { makeBlows } from '../../shared/blows.js';
const STAMP = {
  usual: { r: 0.36, chip: 1 },
  varyings: 'varying vec3 p,nn;',
  vertexShader: 'varying vec3 p,nn;void main(){p=position;nn=normal;gl_Position=vec4(uv*2.-1.,0.,1.);}',
  stamp: `void main(){vec3 d=p-at;float l=length(d);if(l>r*3.4)discard;vec3 N=normalize(nn),U=normalize(along-N*dot(along,N)+1e-4),W=cross(N,U);float run=dot(d,along);vec3 o=d-along*run;
          float big=noise(p*2.6+seed),n=noise(p*8.+seed),f=noise(p*23.+seed),e=l/r*(1.+.30*(big-.5)+.10*(n-.5));
          float dent=1.-smoothstep(.12,1.,e);
          // Bare where the fist sat, and a broken ring where the sheet turns down: there the paint could not follow.
          float mid=.5+(.20-e+(n-.5)*.55+(f-.5)*.25)*1.3,ring=.5+(.105-abs(e-.70)+(n-.5)*.30+(f-.5)*.14-.16*smoothstep(.45,.25,big))*1.7,flake=.5+(n*.6+f*.4-.70-.25*max(0.,e-.7))*2.4;
          float chip=clamp(max(max(mid,ring),step(e,1.5)*flake),0.,1.)*power.z;
          float line=noise(vec3(o.x*90.+seed,o.y*90.,o.z*90.)+along*run*4.),scrape=smoothstep(.62,.80,line)*smoothstep(r*.7,r*.2,length(o))*smoothstep(r*1.9,r*.5,abs(run));
          float tear=0.;
          if(power.w>.01&&abs(dot(d,N))<.09){vec2 q=vec2(dot(d,U),dot(d,W));for(int i=0;i<3;i++){float k=float(i),a=k*2.0944+1.3*(h(vec3(k,seed,3.))-.5);vec2 c=vec2(cos(a),sin(a));
            float s=dot(q,c),L=r*(1.0+1.3*h(vec3(seed,k,7.)))*power.w,go=clamp(s/L,0.,1.),x=dot(q,vec2(-c.y,c.x))-(abs(fract(s*(1.5+k*.25)+h(vec3(k,2.,seed)))-.5)-.25)*.30*smoothstep(0.,.35,s)-(f-.5)*.035;
            float past=max(max(-s,s-L),0.),w=(.024+.040*power.w)*pow(1.-go,.8);
            tear=max(tear,.62+(w-length(vec2(past,x)))*5.);
            chip=max(chip,.56+((.015+.055*power.w)*(1.-go)-length(vec2(past,x-w-.02)))*6.);}}
          gl_FragColor=vec4(dent*power.x,scrape*power.y,min(chip,1.),clamp(tear,0.,1.));}`,
};
export const makeTears = (renderer, toys, joints, size = 1024, lean = false) => ({
  ...makeBlows(renderer, toys, joints, { size, lean, ...STAMP }),
  tears: true,
});
// For skin/material.js, in place of its own lines about blows. PRIMER, IRON, BRIGHT are the colors of the old scars (enamel.js).
export const TEARS = {
  // The relief the light sees. Beside a tear one lip stands up: the one with the bare strip.
  head: 'float hurtHigh(vec4 t){return -.23*t.r-.004*t.g-.010*smoothstep(.46,.54,t.b)-.05*smoothstep(.55,.70,t.a)+.045*smoothstep(.30,.60,t.a)*(1.-smoothstep(.60,.66,t.a))*smoothstep(.45,.60,t.b);}\n',
  metal:
    'c0.rgb=mix(c0.rgb,mix(c0.rgb*.7,vec3(.55,.49,.50),.2),gHurt.g*.75);c0.rgb*=1.-.35*gHurt.r;gOrm.g=clamp(gOrm.g+gHurt.g*.2,0.,1.);',
  paint: `float line=gHurt.g,low_=gHurt.r;if(painted){float b=gHurt.b,w=max(fwidth(b)*.75,.012),prim=smoothstep(-w,w,b-.5),bare=smoothstep(-w,w,b-.58),lip=smoothstep(.40,.5,b)*(1.-prim);
    c0.rgb*=1.+.42*smoothstep(.0,.10,low_)*(1.-smoothstep(.14,.45,low_)); // stretched and polished where the sheet turns down
    c0.rgb=mix(c0.rgb,c0.rgb*1.35+vec3(.05,.045,.04),line*.55*(1.-prim));c0.rgb*=1.-.45*lip;
    c0.rgb=mix(c0.rgb,PRIMER,prim);c0.rgb=mix(c0.rgb,mix(IRON,BRIGHT,.80+.20*line),bare);c0.rgb*=1.-.46*smoothstep(.40,1.,low_);
    float a=gHurt.a,v=max(fwidth(a)*.75,.015),through=smoothstep(-v,v,a-.62),edge_=smoothstep(-v,v,a-.50)*(1.-through);
    c0.rgb=mix(c0.rgb,BRIGHT*1.15,edge_*(.25+.75*prim));c0.rgb=mix(c0.rgb,vec3(.012,.009,.008),through);
    gOrm.b=mix(gOrm.b,.75,max(bare,edge_*prim))*(1.-through);gOrm.g=mix(mix(gOrm.g,.66,prim),.42,bare);gOrm.g=clamp(mix(gOrm.g,.85,through)+line*.12,0.,1.);gCoat*=1.-max(max(prim,line*.6),max(edge_,through));}
    else{c0.rgb*=1.-.35*low_;gOrm.g=clamp(gOrm.g+line*.2,0.,1.);}`,
};
