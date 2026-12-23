// Things that are there to be broken.
import {blue,gold,ink,ivory,red,valley} from '../../core/palette.js';
import {clamp01} from '../../core/math.js';
import {bake,group,matte,put} from './kit.js';
import {idle} from './parts.js';
import {octagon} from './spring.js';

const {PI,sin,cos,min,max,round}=Math;

export function makeCrate(){
  const root=group(),box0=group(root);
  put(box0,bake('crate',({box})=>{
    const [a,b]=valley.plank,s=1.4,e=s/2,y=e;
    box(valley.trunk,0,y,0,s-.14,s-.14,s-.14);
    for(let i=0;i<4;i++){
      const o=(i-1.5)*.31,c=i%2?a:b;
      for(const f of [-1,1]){
        box(c,o,y,f*(e-.06),.28,s-.2,.06);
        box(c,f*(e-.06),y,o,.06,s-.2,.28);
      }
      box(c,o,s-.06,0,.28,.06,s-.2);
    }
    // Red strapping, gold corners. Three bars per face, one of them a brace.
    for(const f of [-1,1])for(const g of [-1,1]){
      box(red,f*(e-.09),y,g*(e-.09),.18,s,.18);
      box(red,0,y+f*(e-.09),g*(e-.09),s,.18,.18);
      box(red,f*(e-.09),y+g*(e-.09),0,.18,.18,s);
      for(const h of [-1,1])box(gold,f*(e-.1),y+h*(e-.1),g*(e-.1),.26,.26,.26);
    }
    for(const f of [-1,1]){
      box(red,0,y,f*(e-.035),1.3,.17,.07,0,0,PI/4);
      box(red,f*(e-.035),y,0,.07,.17,1.3,PI/4);
    }
    box(ink,0,s-.022,0,.42,.044,.42);box(gold,0,s-.012,0,.26,.05,.26);
  }),matte);
  return {root,update(state=idle,t=0){
    const hit=clamp01(state.hit||0);
    box0.rotation.set(.1*hit*sin(t*38),0,.14*hit*sin(t*46));
    box0.scale.set(1+.1*hit,1-.14*hit,1+.1*hit);
  }};
}

export function makeWall(w=4,h=3,d=.9){
  const root=group();
  put(root,bake(`wall/${w}/${h}/${d}`,({box,poly})=>{
    const rows=max(2,round(h/.8)),rh=h/rows,cols=max(2,round(w/1.3)),cw=w/cols;
    box(ink,0,h/2,0,w-.06,h-.06,d-.08);
    for(let j=0;j<rows;j++){
      const shift=j%2?.5:0;
      for(let i=0;i<cols+(shift?1:0);i++){
        const x0=max(-w/2,(i-shift)*cw-w/2),x1=min(w/2,(i+1-shift)*cw-w/2);
        box((i+j)%2?blue:red,(x0+x1)/2,(j+.5)*rh,0,x1-x0-.05,rh-.05,d);
        if(j===rows-1)box((i+j)%2?blue:red,(x0+x1)/2,h+.05,0,(x1-x0)*.5,.12,d*.5);
      }
    }
    // Cracks run in square steps from the plate to the edges, both sides.
    const crack=(pts,width,flip)=>{
      for(let i=0;i+3<pts.length;i+=2){
        const [x0,y0,x1,y1]=pts.slice(i,i+4),l=Math.hypot(x1-x0,y1-y0),s=flip?-1:1;
        box(ink,s*(x0+x1)/2,h/2+(y0+y1)/2,s*(d/2+.004),l+width*.8,width*(1-i*.05),.03,0,0,s*Math.atan2(y1-y0,x1-x0));
      }
    };
    const u=w/2,v=h/2,r=min(w,h)*.24;
    for(const flip of [false,true]){
      crack([r*.8,r*.6,u*.5,v*.34,u*.55,v*.62,u*.86,v*.7,u*.92,v*.93],.13,flip);
      crack([-r*.8,r*.5,-u*.48,v*.58,-u*.66,v*.55,-u*.72,v*.92],.12,flip);
      crack([-r*.8,-r*.5,-u*.55,-v*.28,-u*.6,-v*.62,-u*.93,-v*.7],.13,flip);
      crack([r*.7,-r*.7,u*.42,-v*.62,u*.66,-v*.6,u*.74,-v*.92],.12,flip);
      crack([u*.55,v*.62,u*.42,v*.92],.08,flip);crack([-u*.55,-v*.28,-u*.9,-v*.12],.08,flip);
      const a=flip?PI:0,s=flip?-1:1,z=d/2;
      const paste=(color,pts,o,turn=0)=>poly(color,pts,s*(z+o-.03),.03,0,h/2,0,a,turn);
      const sq=e=>[-e,-e,e,-e,e,e,-e,e],oct=(e,x=0,y=0)=>Array.from({length:8},(_,i)=>
        [x+e*cos(i*PI/4+octagon),y+e*sin(i*PI/4+octagon)]).flat();
      paste(ink,sq(r*1.12),.02);paste(gold,sq(r),.035);
      paste(ink,oct(r*.6,-r*.08,-r*.16),.05);
      paste(ink,[r*.14,r*.26,r*.36,r*.04,r*.52,r*.2,r*.3,r*.42],.05);
      paste(ink,[r*.36,r*.36,r*.44,r*.28,r*.7,r*.56,r*.62,r*.64],.05);
      paste(red,[r*.52,r*.62,r*.62,r*.5,r*.6,r*.36,r*.74,r*.46,r*.9,r*.42,r*.82,r*.58,r*.92,r*.72,r*.76,r*.7,r*.66,r*.86,r*.64,r*.7],.06);
      paste(ivory,oct(r*.13,-r*.3,r*.06),.065);
    }
  }),matte);
  return {root,update(){}};
}
