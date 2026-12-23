// Feelings over heads, without a word. Stickers like the ones the HUD is made
// of: one shape, an ink line and a cream edge, big enough to read in passing.
// Whoever carries a string in `emote` wears that one until it is gone.
import {ShapeUtils,Vector2} from 'three';
import {clamp01,ease} from '../../core/math.js';
import {ink,red,gold} from '../../core/valley.js';
import {Layer} from './marks.js';

const {sin,cos,PI,abs,max,min,hypot,floor}=Math,TAU=2*PI;
const white=0xffffff,cream=0xfdf8ea,pink=0xff2f9a,sky=0x8fd4ff,storm=0x4a4358;
const LINE=.075,PAPER=.15,POOL=24;

// ---- Drawing the stickers, one unit is about 30 cm ------------------------
function piece(points,color){
  if(ShapeUtils.area(points.map(([x,y])=>new Vector2(x,y)))<0)points=[...points].reverse();
  const n=points.length,tris=ShapeUtils.triangulateShape(points.map(([x,y])=>new Vector2(x,y)),[]).flat();
  const out=points.map(([x,y],i)=>{
    const [ax,ay]=points[(i+n-1)%n],[bx,by]=points[(i+1)%n];
    const la=hypot(x-ax,y-ay)||1,lb=hypot(bx-x,by-y)||1;
    const n0x=(y-ay)/la,n0y=-(x-ax)/la,n1x=(by-y)/lb,n1y=-(bx-x)/lb,k=min(1.7,1/max(.35,(1+n0x*n1x+n0y*n1y)/2));
    return [(n0x+n1x)/2*k,(n0y+n1y)/2*k];
  });
  return {n,color,tris,xy:points.flat(),out:out.flat()};
}
const round=(cx,cy,rx,ry=rx,n=14,a0=0)=>Array.from({length:n},(_,i)=>[cx+rx*cos(a0+i*TAU/n),cy+ry*sin(a0+i*TAU/n)]);
const box=(x0,y0,x1,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
const star=(r0,r1,n)=>Array.from({length:n*2},(_,i)=>{const r=i%2?r1:r0,a=PI/2+i*PI/n;return [r*cos(a),r*sin(a)];});
const heart=Array.from({length:22},(_,i)=>{const t=i*TAU/22;return [.86*sin(t)**3,.06+.72*cos(t)-.27*cos(2*t)-.12*cos(3*t)-.04*cos(4*t)];});
const drop=Array.from({length:18},(_,i)=>{const t=i*TAU/18;return [.52*sin(t)*sin(t/2)**1.35,.72*cos(t)-.1];});
const puff=Array.from({length:30},(_,i)=>{const t=i*TAU/30,r=.8+.2*abs(cos(t*2.5));return [r*cos(t),r*.66*sin(t)];});

const art={
  sweat:[piece(drop,sky),piece(round(-.12,-.38,.1,.17,8),white)],
  // The whole bang is one wedge and one block.
  startled:[piece([[-.3,.95],[.3,.95],[.13,-.2],[-.13,-.2]],gold),piece(box(-.17,-.78,.17,-.45),gold)],
  puzzled:[piece([[-.46,.38],[-.4,.72],[-.02,.94],[.4,.76],[.48,.36],[.16,.04],[.13,-.18],[-.15,-.18],[-.14,.14],[.14,.4],[.1,.58],[-.08,.6],[-.16,.36]],gold),piece(box(-.17,-.78,.13,-.46),gold)],
  sulk:[piece(puff,storm),piece([[-.1,-.5],[.24,-.5],[.08,-.8],[.26,-.8],[-.18,-1.3],[-.02,-.92],[-.2,-.92]],gold)],
  heart:[piece(heart,pink),piece(round(-.34,.34,.13,.1,8,.4),white)],
  // Four corners that push outwards: something is about to burst.
  grudge:[0,1,2,3].map(i=>{const c=cos(i*PI/2),s=sin(i*PI/2);return piece([[.13,.82],[.13,.13],[.82,.13],[.82,.38],[.4,.4],[.38,.82]].map(([x,y])=>[x*c-y*s,x*s+y*c]),red);}),
  bulb:[piece(box(-.24,-.86,.24,-.5),ink),piece([[-.24,-.5],[.24,-.5],[.34,-.12],[.6,.16],[.62,.5],[.38,.84],[0,.96],[-.38,.84],[-.62,.5],[-.6,.16],[-.34,-.12]],gold),piece([[-.38,.42],[-.2,.72],[-.08,.66],[-.24,.38]],white)],
  snore:[piece([[-.5,.55],[.5,.55],[.5,.28],[-.12,-.28],[.5,-.28],[.5,-.55],[-.5,-.55],[-.5,-.28],[.12,.28],[-.5,.28]],white)],
  dizzy:[piece(star(.72,.33,5),gold)],
  laugh:[piece([[-.12,.62],[.2,.7],[.12,-.62],[-.06,-.62]],gold)],
  note:[piece(round(-.22,-.5,.32,.25,10,.3),ink),piece([[-.02,-.5],[.1,-.5],[.1,.42],[.5,.2],[.5,.5],[.1,.8],[-.02,.8]],ink)],
  steam:[piece(puff.map(([x,y])=>[x*.62,y*.72]),white)]
};

// How each one behaves: life, and up to three copies of itself.
// Every copy answers [x, y, size, tilt] for its age and the share of its life.
const bob=t=>.06*sin(t*5);
const acts={
  sweat:{life:1.1,copies:[(t,p)=>[.62,.1-.55*ease(p*1.1),1,-.3]]},
  startled:{life:.75,copies:[(t,p)=>[.03*sin(t*46)*(1-p),.12*(1-ease(p*4)),1.2,-.1]]},
  puzzled:{life:1.2,copies:[t=>[0,bob(t),1.1,.14*sin(t*4)]]},
  sulk:{life:2.2,copies:[t=>[.05*sin(t*2),bob(t*.5),1.1,0]]},
  heart:{life:1.5,copies:[(t,p)=>[.12*sin(t*5),.35+.9*p,1.1,.18*sin(t*5)],(t,p)=>[1.25+.1*sin(t*5+2),-.25+.8*p,.6,.3],(t,p)=>[-1.2-.1*sin(t*4),-.4+.7*p,.5,-.3]]},
  grudge:{life:1.2,copies:[t=>[.5,.1,.92+.16*abs(sin(t*9)),.2]]},
  bulb:{life:1.1,copies:[t=>[0,bob(t),1.15,-.08]]},
  snore:{life:3,copies:[0,1,2].map(i=>t=>{const p=(t/2.1+i/3)%1;return [-.1+.95*p+.1*sin(p*9),-.45+1.6*p,(.3+.62*p)*clamp01(p*6)*clamp01((1-p)*6),.2*sin(p*7)];})},
  dizzy:{life:1.1,copies:[0,1,2].map(i=>t=>{const a=t*5.4+i*TAU/3;return [1.05*cos(a),-.35+.26*sin(a),.56-.14*sin(a),a*.4];})},
  laugh:{life:1,copies:[-1,1].map(d=>t=>[d*(.78+.1*(floor(t*9)%2)),-.15,.62+.16*(floor(t*9)%2),-d*.62])},
  note:{life:1.6,copies:[(t,p)=>[-.35+.1*sin(t*4),.6*p,.9,.2*sin(t*6)],(t,p)=>[.5+.1*sin(t*4+2),-.3+.7*p,.66,-.2*sin(t*6)]]},
  steam:{life:1,copies:[-1,1].map(d=>t=>{const p=(t*2.2)%1;return [d*(.6+.75*p),-.4+.45*p,(.4+.5*p)*clamp01((1-p)*4),0];})}
};
export const EMOTES=Object.keys(art);

const FEELS={notice:'startled',laugh:'laugh',gasp:'startled',panic:'sweat',fume:'steam',stun:'dizzy',crownOff:'startled',queenOff:'startled',shriek:'grudge',hooded:'dizzy',conkBack:'dizzy',feedback:'dizzy',ladder:'sweat',stuck:'sweat',haywire:'sweat',bicker:'grudge',cageHit:'startled',humCheer:'heart',humHit:'dizzy',whimper:'sweat',lock:'grudge'};

export function makeEmotes({scene,reduce=false}){
  const layer=new Layer(scene,'Feelings',{verts:7000,overlay:true,order:12});
  const pool=Array.from({length:POOL},()=>({live:false,at:{x:0,y:0,z:0,h:0}}));

  // `who` is anybody with a place and a height, or just a place.
  function show(who,name,{life=acts[name]?.life,size=1,worn=false}={}){
    if(!acts[name])return null;
    // One head, one feeling. The newest is the true one.
    let o=pool.find(q=>q.live&&q.who===who);
    if(o?.name===name&&o.worn===worn&&o.age<o.life-.2){o.life=max(o.life,o.age+life*.6);return o;}
    if(o?.worn&&!worn&&o.name!==name)o=null;
    o??=pool.find(q=>!q.live)??pool.reduce((a,b)=>b.age>a.age?b:a);
    o.live=true;o.who=who;o.name=name;o.life=life;o.size=size;o.worn=worn;o.age=0;
    Object.assign(o.at,{x:who.x,y:who.y,z:who.z,h:who.h??0});
    return o;
  }

  // Events carry a place, not a person.
  function near(list,e,far=1.6){
    let best=null;
    for(const f of list||[]){
      if(f.dead)continue;
      const d=hypot(f.x-e.x,f.z-e.z);
      if(d<far&&(!e.kind||!f.kind||f.kind===e.kind||e.type.startsWith('hum'))){far=d;best=f;}
    }
    return best;
  }
  function event(e,stage){
    if(e.type==='humFree'){show(near(stage?.hums?.list,e)??e,'heart',{size:1.15});return;}
    const name=FEELS[e.type];
    if(!name)return;
    const big=e.kind==='bruiser'||e.kind==='blockade'||e.kind==='crane';
    // A machine reaches far, and its feelings live on top of it.
    show(e.foe??near(stage?.foes,e,big?14:undefined)??near(stage?.hums?.list,e)??e,name,{size:big?2:1});
  }
  function wear(list){
    if(list)for(const f of list){
      // Boing brings his own.
      if(!f.emote||f.dead||(f.emote==='snore'&&f.kind==='boing'))continue;
      const o=show(f,f.emote,{worn:true,size:f.big||f.boss?2:1});
      if(o)o.life=o.age+.25;
    }
  }

  function draw(p,s,c,X,Y,grow,color){
    if(!layer.room(p.n))return;
    layer.tint(color);
    const first=layer.n,ix=layer.idx.array;
    for(let i=0;i<p.n*2;i+=2){
      const x=p.xy[i]+p.out[i]*grow,y=p.xy[i+1]+p.out[i+1]*grow;
      layer.dot(X+x*c-y*s,Y+x*s+y*c);
    }
    for(const t of p.tris)ix[layer.i++]=first+t;
  }
  function frame(camera,stage,t,dt){
    wear(stage?.foes);wear(stage?.hums?.list);
    layer.reset();
    const lens=camera.matrixWorld,at=lens.elements;
    for(const o of pool){
      if(!o.live)continue;
      o.age+=dt;
      if(o.age>=o.life||o.who.dead){o.live=false;continue;}
      const {who}=o,h=who.h??0,p=o.age/o.life,x=who.x,y=who.y+h+.42*o.size,z=who.z;
      const far=hypot(x-at[12],y-at[13],z-at[14]);
      if(far>48)continue;
      // Pops past its size and settles, and shrinks away at the end.
      const pop=reduce?clamp01(o.age/.1):o.age<.09?1.35*ease(o.age/.09):1+.35*(1-ease((o.age-.09)/.1));
      // Never smaller on the screen than somebody can read.
      const unit=.31*o.size*pop*(1-ease((p-.88)/.12))*max(1,far/17);
      layer.upright(x,y,z,lens);
      for(let edge=0;edge<3;edge++)for(const f of acts[o.name].copies){
        const [px,py,k,tilt]=f(reduce?o.age*.4:o.age,p),q=k*unit;
        if(q<.01)continue;
        const c=cos(tilt)*q,s=sin(tilt)*q,X=px*unit,Y=py*unit;
        for(const a of art[o.name])draw(a,s,c,X,Y,edge===0?PAPER/k:edge===1?LINE/k:0,edge===0?cream:edge===1?ink:a.color);
      }
    }
    layer.flush();
  }
  function clear(){for(const o of pool)o.live=false;layer.reset();layer.flush();}
  return {show,event,update(){},frame,bind:clear,clear,get active(){return pool.reduce((n,o)=>n+(o.live?1:0),0);}};
}
