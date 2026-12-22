// Dressing. Nothing here blocks movement. Natural kinds are turned and soft,
// bully kinds are square, flat and hard. Everything merges per region.
import * as T from 'three';
import {valley,red,blue,gold,ink,mint} from '../../core/valley.js';
import {ease} from '../../core/math.js';
import {Bin,Batch} from './finish.js';
import {drawFace} from '../faces.js';
import {outline,topAt,inside} from './terrain.js';

const {PI,sin,cos,max,min,hypot,floor,abs}=Math;
const BULLY=[red,blue,gold];
const shadeTint=(hex,k)=>new T.Color(hex).multiplyScalar(k);
const blend=(a,b,k)=>new T.Color(a).lerp(new T.Color(b),k);
const random=seed=>()=>(seed=(seed*16807+11)%2147483647)/2147483647;

const stems=(b,x,z,h,r,lean=0,color=valley.trunk)=>b.lathe(x,0,z,
  [[r*.6,h],[r*.62,h*.6],[r*.7,h*.3],[r*1.02,h*.1],[r*1.5,.02],[r*1.55,-.06]],10,color,h0=>[.018*(h0/h)**2,.0,1,0],y=>.72+.28*min(1,y/.5),y=>[lean*(y/h)**2,0]);
// Canopies darken toward their own belly and sway from the trunk up.
const crown=(b,x,y,z,r,color,sway=.03,squash=.92,seg=16,deep=.7)=>b.ball(x,y,z,r,r*squash,r,color,
  {seg,rings:9,aux:()=>[sway,1,0,0],ao:h=>deep+(1-deep)*max(0,min(1,(h-y)/r*.75+.6))});

// Every template bakes into {craft, block} once and is stamped afterwards.
const kinds={
  tree(c,_b,v){
    const h=[2.5,2.9,2.2][v];
    stems(c,0,0,h,.2);
    crown(c,0,h+.62,0,1.22,valley.leaf,.035);
    crown(c,.82,h+.12,.42,.66,blend(valley.leaf,valley.leafPale,.35),.03,.92,12);
    crown(c,-.78,h+.2,.3,.56,blend(valley.leaf,valley.leafDeep,.35),.03,.92,12);
  },
  cone(c,_b,v){
    const n=[3,4,3][v],w=[1.05,1.12,.86][v];
    stems(c,0,0,.8,.17);
    for(let i=0;i<n;i++){
      const r=w*(1-i*.62/n),y=.55+i*.84,H=1.32,a=valley.leafDeep,k=blend(a,valley.leaf,.18+.24*i);
      c.lathe(0,y,0,[[0,H],[r*.13,H*.95],[r*.42,H*.58],[r*.8,H*.2],[r*.98,H*.05],[r,-.02],[r*.9,-.12],[r*.5,-.14],[0,-.1]],16,k,
        h=>[.014*(y+h),.9,0,0],h=>(h<-.05?.55:.74+.26*min(1,(h+.1)/.7)));
    }
  },
  blossom(c,_b,v){
    const h=2.3,l=[.35,-.3,.1][v];
    stems(c,0,0,h,.19,l);
    const puffs=[[0,.62,0,1.02],[.86,.2,.28,.72],[-.86,.28,.12,.76],[.1,.18,.78,.66],[-.15,.3,-.72,.7],[.42,1.12,-.1,.62]];
    puffs.forEach(([x,y,z,r],i)=>crown(c,x+l,h+y,z,r,blend(valley.blossom,valley.blossomPale,[.3,.85,.55,.95,.4,1][i]),.04,.9,12,.86));
  },
  bush(c,_b,v){
    const a=blend(valley.leaf,valley.leafPale,[.1,.5,.25][v]);
    crown(c,0,.42,0,.62,a,.012,.86);
    crown(c,.56,.28,.16,.42,blend(valley.leaf,valley.leafDeep,.35),.01,.86,12);
    if(v)crown(c,-.52,.27,.1,.4,valley.leafPale,.01,.86,12);
  },
  rock(c,_b,v){
    const g=blend(valley.stone[1],valley.pit,.28);
    const warp=(x,y,z)=>1+.09*sin(x*3+v*2)+.08*sin(z*3.4+y*2+v);
    c.ball(0,.3,0,.74,.52,.6,g,{seg:14,rings:8,aux:[0,.15,2,0],ao:h=>.68+.32*min(1,max(0,h/.45)),warp});
    c.ball(.66,.14,.3,.34,.26,.3,blend(valley.stone[1],valley.pit,.12),{seg:10,rings:6,aux:[0,.15,2,0],ao:h=>.68+.32*min(1,max(0,h/.3)),warp});
  },
  arch(c){
    // One smooth bent dowel with turned feet, wide enough to run through.
    const R=1.9,r=.3,rows=[],n=22,m=10,leg=1.5;
    for(let i=0;i<=n;i++){
      const t=i/n,a=PI*t;
      const cx=-cos(a)*R,cy=leg+sin(a)*R,tx=sin(a),ty=cos(a),k=r*(1+.12*cos(a*2));
      rows.push(Array.from({length:m+1},(_,j)=>{
        const w=-(j%m)*2*PI/m;return [cx-ty*k*cos(w),cy+tx*k*cos(w),-k*sin(w)];
      }));
    }
    c.sheet(rows,true,valley.wood,()=>[0,.2,1,0]);
    for(const s of [-1,1]){
      c.lathe(s*R,0,0,[[0,leg+.02],[r*1.08,leg],[r*1.2,leg-.05],[r*1.45,leg-.16],[r*1.2,leg-.3],[r*.95,leg-.42],[r*1.05,.7],[r*1.3,.42],[r*1.75,.34],[r*1.85,.2],[r*1.85,-.05]],14,
        (i,y)=>(y>1.3||y<.42?valley.leafDeep:valley.wood),h=>[0,.15,h>.42&&h<1.3?1:0,0],y=>.7+.3*min(1,y/.6));
    }
    crown(c,0,leg+R+.36,0,.3,valley.leafPale,0,.95,12);
  },
  fence(c){
    for(let i=-1;i<=1;i++)c.lathe(i*.95,0,0,[[0,.92],[.09,.9],[.13,.82],[.1,.74],[.075,.7],[.09,.6],[.1,.1],[.1,-.05]],9,valley.wood,[0,0,1,0],y=>.72+.28*min(1,y/.4));
    for(const y of [.32,.58])c.ball(0,y,0,1.12,.05,.06,blend(valley.wood,valley.trunk,.3),{seg:10,rings:6,aux:[0,0,1,0]});
  },
  stump(c){
    c.lathe(0,0,0,[[0,.5],[.2,.5]],14,valley.wood,[0,0,2,0]);
    c.lathe(0,0,0,[[.2,.5],[.22,.488],[.28,.488],[.3,.5],[.4,.5]],14,valley.plank[1],[0,0,2,0]);
    c.lathe(0,0,0,[[.4,.5],[.46,.46],[.45,.3],[.49,.12],[.62,0],[.64,-.05]],14,valley.trunk,[0,.1,1,0],y=>.66+.34*min(1,y/.35));
    crown(c,.62,.14,.2,.16,valley.leafPale,0,.8,8);
  },
  flowers(c){
    for(let i=0;i<7;i++){const a=i*2.4,r=.18+.13*i;daisy(c,cos(a)*r,sin(a)*r,1+.25*sin(i*3),i);}
    tuft(c,.1,.05,1);
  },
  pennant(_c,b,v){
    const k=BULLY[v];
    b.box(0,.09,0,.62,.18,.62,ink,{faces:31});
    b.box(0,1.75,0,.13,3.2,.13,ink,{faces:31});
    b.box(0,3.42,0,.3,.24,.3,k===gold?red:gold,{faces:63});
    // The square flag bends in four stiff panels, so it still reads as a block.
    const n=4,W=1.35,H=1.15,x0=.08,y0=2.08,pt=(i,j)=>[x0+W*i/n,y0+H*j,.09*sin(i*1.9)];
    const s=i=>[.085*(i/n)**1.4,0,0,0];
    for(let i=0;i<n;i++)for(const back of [0,1]){
      const q=[pt(i,0),pt(i+1,0),pt(i+1,1),pt(i,1)],w=[s(i),s(i+1),s(i+1),s(i)];
      if(back){q.reverse();w.reverse();}
      b.face(q,shadeTint(k,i&1?1:.93),w);
    }
    const c=k===gold?ink:gold;
    for(const e of [.016,-.016]){
      const q=[[.42,.36],[1.02,.36],[1.02,.8],[.42,.8]].map(([x,y])=>[x,y0+y,.09*sin((x-x0)/W*n*1.9)+e]);
      if(e<0)q.reverse();
      b.face(q,c,q.map(p=>[.085*((p[0]-x0)/W)**1.4,0,0,0]));
    }
  },
  tower(_c,b,v){
    const S=3,p=[[red,blue,red,gold],[blue,red,gold,blue],[gold,blue,red,red]][v];
    for(let i=0;i<4;i++){
      const w=S*(1.32-.16*i);
      b.box((i&1?.18:-.12)*(i>0),S*(i+.5),(i&1?-.1:.12)*(i>0),w,S,w,p[i],{cell:S/2,yaw:(i&1?.07:-.05)*(i>0)});
    }
    for(let i=0;i<4;i++)b.box((i&1?.9:-.9),S*4+.3,(i&2?.9:-.9),.7,.6,.7,ink,{faces:31});
    b.box(0,S*4+.9,0,.9,1.8,.9,gold,{});
  },
  crane(_c,b){
    const H=9;
    b.box(0,.5,0,2.8,1,2.8,blue,{cell:1.4});
    for(const x of [-.6,.6])for(const z of [-.6,.6])b.box(x,H/2+.8,z,.2,H,.2,ink,{faces:30});
    for(let i=0;i<5;i++){
      const y=1.6+i*1.75;
      b.box(0,y,.6,1.4,.18,.14,gold);b.box(0,y,-.6,1.4,.18,.14,gold);b.box(.6,y,0,.14,.18,1.4,gold);b.box(-.6,y,0,.14,.18,1.4,gold);
      if(i<4)for(const z of [.6,-.6])b.box(0,y+.88,z,.12,2,.1,gold,{roll:i&1?.62:-.62});
    }
    b.box(0,H+1.5,.1,1.9,1.5,1.9,red,{cell:.95});
    b.box(0,H+1.62,1.08,1.1,.62,.05,ink);
    b.box(3.2,H+2.6,0,10,.5,.6,gold,{cell:1});b.box(0,H+2.4,0,.5,1.4,.5,ink);
    b.box(-2.6,H+2,0,1.5,1.5,1.5,blue,{cell:.75});
    b.box(6.9,H+1,0,.1,3,.1,ink);b.box(6.9,H-1.5,0,2,2,2,red,{cell:1});b.box(6.9,H-.4,0,2.1,.25,.4,ink);
  },
  scaffold(_c,b){
    for(let j=0;j<3;j++)for(const x of [-1.9,1.9])for(const z of [-.7,.7])b.box(x,1.1+j*2.2,z,.16,2.2,.16,ink,{faces:31});
    for(let j=1;j<4;j++){
      b.box(0,j*2.2-.1,0,4.3,.18,1.75,j&1?gold:red,{cell:1.05});
      b.box(0,j*2.2-1.2,-.7,4.5,.13,.1,blue,{roll:j&1?.5:-.5});
    }
    b.box(-.9,7.1,0,1,1,1,blue,{cell:1});b.box(.4,6.98,.1,.75,.75,.75,red,{yaw:.3});
  },
  // A round islet to carry far-off decor. Its top sits at y.
  isle(c){
    c.lathe(0,0,0,[[0,0],[3.7,0],[3.92,-.06],[4,-.2],[3.98,-.42],[3.8,-.55]],28,(i)=>(i<2?valley.lawn[0]:valley.lawnLip),[0,.2,0,0]);
    c.lathe(0,0,0,[[3.75,-.45],[3.9,-1],[3.7,-1.8],[3.55,-1.9],[3.4,-2.7],[2.7,-3.5],[2.5,-3.55],[1.5,-4.6],[0,-5.2]],28,
      (_,y)=>(y>-1.85?valley.clay:y>-3.52?blend(valley.clay,valley.path[1],.38):valley.clayBand),[0,0,0,0],y=>.72+.28*min(1,-y/1.4));
  },
  castle(c,b,v,s){castle(c,b,v,s);}
};

// Bruiser's own face, laid flat on a wall whose front is at z.
function mural(b,x,y,z,size,id,mood){
  let lift=0;
  drawFace((color,pts,dz=0,_d=0,ox=0,oy=0)=>{
    const ring=[];
    for(let i=0;i<pts.length;i+=2)ring.push(new T.Vector2(pts[i]+ox,pts[i+1]+oy));
    lift+=.012;
    for(const t of T.ShapeUtils.triangulateShape(ring,[])){
      const q=t.map(k=>[x+ring[k].x*size,y+ring[k].y*size,z+(dz+lift)*size*.25]);
      const up=(q[1][0]-q[0][0])*(q[2][1]-q[0][1])-(q[2][0]-q[0][0])*(q[1][1]-q[0][1]);
      b.face(up<0?q.reverse():q,color);
    }
  },id,mood,ink,gold);
}

// The hill under the castle. The last climb goes round its south-west side, so
// that side is scooped out and the bullies have bolted their things into the
// scoop. All of it is paint gone dusty: a backdrop, never mistaken for a step.
// In castle units everything here stays inside r 34.2 between 70 west and south.
const BELLY=[[-3.4,37.2,37.2],[-4.4,37.6,33.4],[-6,38.2,31.6],[-9,36.4,31.2],[-9.3,35.6,30.7],[-13,35.4,30.4],[-17,32,29.6],[-17.3,30.6,29],[-20,29.6,28],[-23,28,26.6],[-26,25,24],[-29,20,20],[-29.3,19,19],[-32,15.4,15.4],[-34,12,12],[-36.5,.02,.02]];
function flank(c,b,band){
  const n=72,row=[...BELLY],span=(y,k)=>{
    let i=1;
    while(i<BELLY.length-1&&y<BELLY[i][0])i++;
    const [y0,...p]=BELLY[i-1],[y1,...q]=BELLY[i],t=(y-y0)/(y1-y0);
    return p[k]+(q[k]-p[k])*t;
  };
  const soft=x=>{x=max(0,min(1,x));return x*x*(3-2*x);};
  // Degrees from due south, west negative.
  const scoop=deg=>soft((deg+84)/12)*soft((20-deg)/12);
  const rows=row.map(([y,out,cut])=>Array.from({length:n+1},(_,i)=>{
    const t=(i%n)*2*PI/n,deg=((90-t*180/PI+540)%360)-180,k=scoop(deg);
    const r=(out+(cut-out)*k)*(1+.006*sin(t*9+y)*(y>-30));
    return [cos(t)*r,y,sin(t)*r];
  }));
  c.sheet(rows,true,r=>{const y=row[r][0];return band[y>-9.1?0:y>-17.1?1:y>-29.1?2:0];},()=>[0,0,0,0],r=>1-.3*min(1,-row[r][0]/36));

  const dust=(hex,k=.5)=>new T.Color(hex).lerp(new T.Color(0x6b5a50),k);
  // Blue dusted with clay turns purple, so it fades towards slate instead.
  const R=dust(red,.56),B=new T.Color(0x2f5a78),G=dust(gold,.54),K=blend(ink,valley.clayDeep,.34),lamp=new T.Color(0xffcf52).multiplyScalar(1.25);
  // Seat a box on the wall: `out` is how far its face stands proud.
  const seat=(deg,y,out)=>{const a=deg*PI/180,r=span(y,1)+out;return [sin(a)*r,y,cos(a)*r,a];};
  const bolt=(deg,y,w,h,out,color,o={})=>{
    const D=out+1.6,[x,,z,a]=seat(deg,y,out-D/2);
    b.box(x,y,z,w,h,D,color,{yaw:a,...o});
  };
  const gear=(deg,y,s,k,hub)=>{const [x,,z,a]=seat(deg,y,.75);b.stamp(cog(k,hub),x,y,z,a,s);};
  const window=(deg,y,w,h)=>{
    bolt(deg,y,w+.9,h+.9,.42,K);bolt(deg,y,w,h,.5,lamp);
    for(let i=0;i<3;i++)bolt(deg+((i-1)*w*.3)/span(y,1)*180/PI,y,.26,h,.72,K);
    bolt(deg,y-h/2-.55,w+1.4,.42,1,R);
  };
  const buttress=(deg,y,list,w=2.9)=>list.forEach((k,i)=>bolt(deg+(i&1?.5:-.4),y-i*w,w*(1-.1*i),w,2.15-.5*i,k,{cell:w/2}));
  const banner=(deg,y,w,h,k,mark)=>{
    bolt(deg,y,w+1.5,.5,1.3,K);
    bolt(deg,y-h/2-.2,w,h,.9,k);
    bolt(deg,y-h*.48,w*.5,w*.5,.98,mark);
    for(const i of [-1,1])bolt(deg+i*w*.3/span(y,1)*180/PI,y-h-.6,w*.24,.9,.9,k);
  };
  // Turf that never let go, with a small tree on it here and there.
  const turf=(deg,y,w,tree=0)=>{
    const [x,,z]=seat(deg,y,.35);
    c.ball(x,y,z,w,.7,1.5,blend(valley.lawn[1],valley.leaf,.35),{seg:14,rings:7,aux:[0,.5,0,0],ao:h=>.66+.34*max(0,min(1,(h-y)/.6+.4))});
    if(!tree)return;
    c.lathe(x,y+.3,z,[[.1,1.7*tree],[.16,.8],[.3,0]],8,valley.trunk,[0,0,1,0]);
    crown(c,x,y+2.4*tree,z,1.05*tree,blend(valley.leaf,valley.leafDeep,.3),.02,.95,12);
    crown(c,x+.7*tree,y+1.9*tree,z,.6*tree,valley.leaf,.02,.9,10);
  };

  // Five clusters with quiet clay between them, following the climb upward.
  gear(-66,-10.4,2.7,G,B);gear(-59.6,-13.3,1.9,R,K);window(-65,-17,2.4,2.2);turf(-71,-14.4,2.4,1);
  // A staircase nobody measured. It ends at a door with no room behind it.
  for(let i=0;i<9;i++)bolt(-54.5+i*2.25,-14.6+i*.86,1.55,.72,1.9-.1*(i%3),[R,B,G][i%3],{roll:[.05,-.09,.03,.12,-.04][i%5]});
  bolt(-33.6,-5.8,2.5,3.5,.9,K);bolt(-33.6,-5.95,1.7,2.8,1,B);bolt(-32.9,-6,.3,.3,1.2,G);
  turf(-46.5,-15.4,2.6);turf(-49,-6.6,2.2,.8);
  buttress(-28.4,-5.6,[B,R,B,G]);banner(-21.6,-5,3.4,5.6,R,G);
  window(-21.6,-14.2,2.3,2.1);turf(-26,-16.6,2.3,1);
  // The drain pipe: two square runs with an elbow, dripping onto the turf.
  bolt(-13.6,-7.2,.95,6.2,1.1,K);bolt(-13.6,-4.9,1.35,.5,1.2,G);bolt(-13.6,-8.6,1.35,.5,1.3,G);
  bolt(-12.2,-10.3,2.6,.95,1.1,K);bolt(-10.6,-11.8,.95,2.6,1.1,K);bolt(-10.6,-13.2,1.4,.5,1.3,G);
  turf(-10.4,-14.6,2.5,.9);
  gear(-4,-10,2.2,B,G);window(1.5,-13.4,2.2,2);buttress(5,-5.6,[R,B,R]);
}

// Coursed valley stone, x0..x1 by z0..z1, open below. Side faces count stones
// along the wall, tops take the checker, and a pale nose runs along the front.
const wallStone=0x9f8d76;
function ashlar(s,x0,x1,y0,y1,z0,z1,{sides=true,nose=.3,course=.7,k=1}={}){
  const wallTint=shadeTint(wallStone,k),top=shadeTint(valley.stone[0],k),lip=shadeTint(valley.stoneLip,k);
  const wall=(a,b)=>{
    const l=hypot(b[0]-a[0],b[1]-a[1])/1.5,at=(x,y)=>[x,y/course,0,0];
    s.face([[a[0],y0,a[1]],[b[0],y0,b[1]],[b[0],y1,b[1]],[a[0],y1,a[1]]],wallTint,[at(0,y0),at(l,y0),at(l,y1),at(0,y1)],[.7,.7,1,1]);
  };
  wall([x0,z1],[x1,z1]);
  if(sides){wall([x1,z1],[x1,z0]);wall([x1,z0],[x0,z0]);wall([x0,z0],[x0,z1]);}
  const n=z1-nose,h=y1;
  s.face([[x0,h,n],[x1,h,n],[x1,h,z0],[x0,h,z0]],top,[0,0,2,0]);
  s.box((x0+x1)/2,h-.06,z1-nose/2+.05,x1-x0,.2,nose+.1,lip,{aux:[0,.5,1,0]});
}
// The front of the house, between their gate and the ring: three broad steps
// cut into the footing, and a clipped hedge either side of the lawn Pip comes
// in by. The hedge stands exactly on the walls of the walkable ground.
function forecourt(c,s){
  const W=4.9,F=21,D=1.05,Y=1.4;
  ashlar(s,-28.5,-W,-.6,Y,-21,F);ashlar(s,W,28.5,-.6,Y,-21,F);
  ashlar(s,-W,W,Y*.7,Y,-21,F-3*D,{sides:false,k:.62});
  // Worn darker than the rest: the champion's gold head is seen against them.
  for(let i=0;i<3;i++)ashlar(s,-W,W,i?Y*i/4-.05:-.6,Y*(i+1)/4,F-(i+1)*D-.02,F-i*D,{sides:false,course:Y/4,k:.62});

  // Metres from here on: x from the middle, z from the hill's centre.
  const M=1/1.75,line=[],leaf=blend(valley.leafDeep,valley.leaf,.42);
  for(let i=0;i<=20;i++)line.push([13.6,67.4-i*.565,0]);
  for(let i=1;i<=5;i++){const a=i*PI/10;line.push([13.6-1*(1-cos(a)),56.1-1*sin(a),a]);}
  line.push([12.3,55.1,PI/2],[11.95,55.1,PI/2]);
  for(const side of [-1,1]){
    const n=12,rows=line.map(([x,z,a],i)=>{
      // Both ends round off; between them the shears wandered a little.
      const e=min(i,line.length-1-i),end=e===0?.55:e===1?.93:1,h=(1.2+.045*sin(i*1.7+side)+.03*sin(i*.6))*(.55+.45*end),w=(.5+.02*sin(i*2.3+side))*end;
      return Array.from({length:n+1},(_,k)=>{
        const t=k/n*PI,u=cos(t),v=sin(t),q=(abs(u)**5+v**5)**-.2;
        const o=u*q*w,X=x+o*cos(a),Z=z-o*sin(a);
        return [side*X*M,(v*q*h-.05)*M,Z*M];
      });
    });
    if(side>0)rows.forEach(r=>r.reverse());
    c.sheet(rows,false,(r,k)=>blend(leaf,valley.leafPale,.3*sin(k/n*PI)**3),()=>[0,.7,0,0],(r,k)=>.6+.4*sin(k/n*PI)**.7);
    for(const [r,flip] of [[rows[0],side>0],[rows[rows.length-1],side<0]])c.face(flip?[...r].reverse():r,leaf,[0,.4,0,0],.8);
    const plant=(kind,v,x,z,k,yaw)=>{const one=new Bin();kinds[kind](one,one,v);c.stamp(one,side*x*M,0,z*M,yaw,k*M);};
    plant('bush',1,15.4,63.4,1.25,.4);plant('bush',2,15.2,55.6,1.1,2);
    if(side<0){plant('blossom',0,17.2,54,1.25,1);plant('cone',0,17.4,66.6,1.1,0);}
    else{plant('cone',1,16.9,54.4,1.15,0);plant('tree',0,18,66.2,1.15,2);}
  }
}

// The felt rim is looked up at for most of the last climb, so it has a life of
// its own: moss cushions, round bushes and big daisies that face the climber.
function meadow(c,R){
  const rnd=random(4021),lerp=(a,b)=>a+(b-a)*rnd();
  const at=(deg,y,out=0)=>{const a=deg*PI/180,r=R-.1-.5*max(0,(y+1.6)/1.1)+out;return [sin(a)*r,y,cos(a)*r,a];};
  for(let deg=-82;deg<30;deg+=lerp(2.6,4.6)){
    const [x,y,z]=at(deg,lerp(-3,-1.1)),w=lerp(.7,1.7);
    c.ball(x,y,z,w,w*lerp(.3,.42),w,blend(valley.lawn[1],rnd()<.5?valley.leaf:valley.leafPale,lerp(.3,.6)),
      {seg:12,rings:6,aux:[0,.5,0,0],ao:h=>.7+.3*max(0,min(1,(h-y)/.4+.5))});
  }
  for(let deg=-79;deg<28;deg+=lerp(9,15)){
    const [x,y,z]=at(deg,lerp(-2.2,-1.3),.1),r=lerp(.55,.85);
    crown(c,x,y+r*.4,z,r,blend(valley.leaf,valley.leafDeep,lerp(.1,.5)),0,.9,12);
    crown(c,x+r*.9,y+r*.15,z,r*.62,blend(valley.leaf,valley.leafPale,.2),0,.9,10);
  }
  for(let deg=-80;deg<28;deg+=lerp(3.4,6.4)){
    const [x,y,z,a]=at(deg,lerp(-2.7,-.9),.12),s=lerp(.16,.25),turn=rnd()*PI,petal=blend(rnd()<.7?valley.cloud:valley.blossom,valley.leafPale,.2);
    for(let i=0;i<6;i++){
      const t=turn+i*PI/3,u=1.35*s*cos(t);
      c.ball(x+u*cos(a),y+1.35*s*sin(t),z-u*sin(a),s*.82,s*.82,s*.82,petal,{seg:6,rings:4});
    }
    c.ball(x+.55*s*sin(a),y,z+.55*s*cos(a),s*.8,s*.8,s*.8,0xdfa45c,{seg:8,rings:5});
  }
}

function castle(c,b,_v,s){
  // They stomped it onto a hill that was here first: felt rim, clay belly.
  const R=39,band=[valley.clay,valley.clayBand,blend(valley.clay,valley.path[1],.4)];
  c.lathe(0,0,0,[[0,0],[R-2.5,0],[R-.6,-.5],[R,-1.6],[R-.1,-3.2],[R-1.6,-3.6]],48,(i)=>valley.lawn[i<1?0:1],[0,.3,0,0]);
  flank(c,b,band);
  for(const [x,z,r] of [[-33,-6,3],[33.5,-4,3.4],[-31,20,2.6],[30.5,21,2.8],[-12,34,2.4],[16,33,2.2]])crown(c,x,r*.5,z,r,valley.leaf,0,.86,14);
  meadow(c,R);
  const tier=(x,z,w,d,y0,y1,k,cell)=>b.box(x,(y0+y1)/2,z,w,y1-y0,d,k,{cell});
  // Pale stone footing keeps the primaries off the grass.
  forecourt(c,s);
  // The stepped keep is a Blockhead too: two shoulders, one huge head, one crown.
  tier(0,-3,36,26,1,11,red,3.4);b.box(0,11.4,-3,37,.9,27,ink);
  tier(0,-3,27,20,11.8,18,blue,3.1);b.box(0,18.3,-3,22,.9,20.6,ink);
  tier(0,-3,19,18,18.6,34.5,gold,0);mural(b,0,26.4,6.02,18,'bruiser','angry');
  for(const s of [-1,1]){
    b.box(s*15.6,13,7.6,3,3.2,3,gold,{cell:3});
    b.box(s*11.2,26,-3,3.6,7,7,red,{cell:3.5});b.box(s*13.6,26,-3,1.3,8.6,8.6,ink);
  }
  // Gate, with teeth.
  b.box(0,6.4,12.2,12.5,11.2,3.4,blue,{cell:2.8});b.box(0,4.9,13.95,6,7.2,.2,ink);
  b.box(0,12.6,12.2,13.6,1.8,4.6,gold,{cell:2.27});
  for(let i=-2;i<=2;i++)b.box(i*3,14.5,13.4,1.7,2,1.7,gold);
  for(const i of [-1.5,-.5,.5,1.5])b.box(i*1.5,7.7,14.05,.9,1.7,.3,gold);
  // Corner towers, curtain walls, square battlements.
  const tower=(x,z,h,k,top)=>{
    b.box(x,h/2+.7,z,8,h,8,k,{cell:2.7});b.box(x,h+1.6,z,9.8,1.9,9.8,top,{cell:2.45});
    for(const i of [-1,1])for(const j of [-1,1])b.box(x+i*3.8,h+3.6,z+j*3.8,2.2,2.2,2.2,top);
    b.box(x,h*.62+.7,z+4.05,1.5,3.2,.2,ink);
    b.box(x,h+7,z,.6,9,.6,ink);
    b.box(x+2.9,h+9.6,z,5.4,3.6,.3,k===red?blue:red);
  };
  tower(-24,14,16,blue,gold);tower(24,14,16,blue,gold);tower(-23,-14,23,red,gold);tower(23,-14,23,red,gold);
  for(const s of [-1,1]){
    b.box(s*13.1,5.2,14,14.5,8.4,3,red,{cell:2.8});
    for(let i=0;i<4;i++)b.box(s*(8+i*3.6),10.3,14,1.9,1.9,3,red);
    b.box(s*24,6,0,3.4,10.4,21,blue,{cell:3.4});
  }
  // The crown: a hollow gold band with stepped points, high in the middle, cut
  // stones on the front. It holds its shape from below, above and 200 m away.
  const y=34.6,W=21,q=W/2;
  b.box(0,y+.5,-3,W-1,1.2,W-2,ink);
  for(const [x,z,w,d] of [[0,q-.9,W,1.8],[0,-q+.9,W,1.8],[q-.9,0,1.8,W-3.6],[-q+.9,0,1.8,W-3.6]])b.box(x,y+3.4,z-3,w,4.8,d,gold);
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
    if(max(abs(i),abs(j))<2)continue;
    const n=abs(i)+abs(j),big=n===2||n===4,x=i*(q-.9)/2,z=j*(q-.9)/2-3;
    if(!big)continue;
    const h=n===2?5.6:4;
    b.box(x,y+5.8+h/2,z,3.6,h,1.8+(abs(i)===2?1.8:0),gold);
    b.box(x,y+5.8+h+1.3,z,1.8,2.6,1.8,gold);
    b.box(x,y+5.8+h+3.3,z,2.3,2.3,2.3,n===2?red:blue,{yaw:PI/4});
  }
  b.box(-6,y+3.5,q-2.9,2.7,2.7,.5,red);b.box(6,y+3.5,q-2.9,2.7,2.7,.5,red);b.box(0,y+3.5,q-2.9,3.2,3.2,.5,blue);
}

function tuft(c,x,z,s,k=0){
  const n=5;
  for(let i=0;i<n;i++){
    const a=i*2*PI/n+k,h=(.24+.1*((i*3)%n)/n)*s,l=.13*s,w=.05*s,dx=cos(a),dz=sin(a);
    const base=[x+dx*.03,-.02,z+dz*.03],mid=[x+dx*(.03+l*.4),h*.62,z+dz*(.03+l*.4)],tip=[x+dx*(.03+l),h,z+dz*(.03+l)];
    const color=blend(valley.lawnLip,valley.leaf,.4+.45*((i*2)%n)/n);
    const v=(p,o,ao,sw)=>c.v(p[0]-dz*o,p[1],p[2]+dx*o,dx*.35,.94,dz*.35,color,[sw,.25,0,0],ao);
    const A=v(base,-w,.7,0),B=v(base,w,.7,0),C=v(mid,w*.85,.95,.008),D=v(mid,-w*.85,.95,.008),E=v(tip,0,1.1,.022);
    // Blades are single sheets seen from both sides.
    for(const [p,q,r] of [[A,B,C],[A,C,D],[D,C,E]]){c.tri(p,q,r);c.tri(p,r,q);}
  }
}
function daisy(c,x,z,s,k=0){
  const h=.2*s,r=.105*s,n=6,petal=k%3===1?valley.blossom:valley.cloud,rows=[[],[]];
  c.lathe(x,0,z,[[.012,h],[.016,-.02]],5,valley.leaf,[.01,0,0,0]);
  for(let i=0;i<=n*2;i++){
    const a=(i%(n*2))/n*PI,q=i&1?.62:1;
    rows[0].push([x,h+.012,z]);rows[1].push([x+cos(a)*r*q,h+.03*s*q,z+sin(a)*r*q]);
  }
  c.sheet(rows,true,petal,()=>[.014,0,0,0]);
  c.ball(x,h+.02,z,.036*s,.026*s,.036*s,0xdfa45c,{seg:6,rings:4,aux:[.014,0,0,0]});
}
const small={
  tuft(c,v){tuft(c,0,0,1,v);if(v)tuft(c,.22,.1,.75,v*2);},
  daisy(c,v){daisy(c,0,0,1,v);daisy(c,.24,.13,.8,v+1);if(v>0)daisy(c,-.14,.24,.68,v);},
  pebble(c,v){
    const a=blend(valley.stone[0],valley.pit,.1+.12*v),o={seg:9,rings:5,aux:[0,.1,2,0],ao:h=>.72+.28*min(1,max(0,h/.1))};
    c.ball(0,.05,0,.17,.1,.13,a,o);c.ball(.21,.03,.09,.09,.06,.08,valley.stoneLip,o);
  },
  mushroom(c,v){
    const one=(x,z,s)=>{
      c.lathe(x,0,z,[[.035*s,.17*s],[.035*s,.1*s],[.055*s,-.02]],8,valley.cloud,[0,0,0,0]);
      c.lathe(x,0,z,[[0,.3*s],[.075*s,.285*s],[.135*s,.225*s],[.15*s,.17*s],[.12*s,.15*s],[0,.16*s]],10,(i)=>(i>3?valley.blossomPale:[valley.blossom,valley.clay,valley.path[0]][v]),[0,.5,0,0]);
    };
    one(0,0,1.25);one(.18,.1,.8);
  },
  clover(c,v){
    // A low felt cushion breaks up the lawn edge without hiding feet.
    c.ball(0,.02,0,.3,.13,.24,blend(valley.lawnLip,valley.leafPale,.4+.3*(v%2)),{seg:12,rings:6,aux:[0,.5,0,0],ao:h=>.76+.24*min(1,max(0,h/.1))});
    c.ball(.27,.01,.1,.17,.08,.15,valley.leafPale,{seg:10,rings:5,aux:[0,.5,0,0]});
  }
};

function cog(rim=gold,hub=blue){
  const b=new Bin(),n=8,R=1,d=.36,pts=[];
  for(let i=0;i<n;i++)for(const [o,r] of [[-.3,.76],[-.2,1],[.2,1],[.3,.76]]){
    const a=(i+o)*2*PI/n;pts.push([cos(a)*R*r,sin(a)*R*r]);
  }
  const mid=[0,0,d/2],m=pts.length;
  pts.forEach((p,i)=>{
    const q=pts[(i+1)%m];
    b.face([mid,[...p,d/2],[...q,d/2]],rim);b.face([[0,0,-d/2],[...q,-d/2],[...p,-d/2]],rim);
    b.face([[...p,-d/2],[...q,-d/2],[...q,d/2],[...p,d/2]],shadeTint(rim,.72));
  });
  b.box(0,0,0,.72,.72,d+.16,hub);b.box(0,0,0,.3,.3,d+.3,ink);
  return b;
}

// How far the castle has stepped back as a backdrop: 0 raw paint, 1 all dust.
// Takes the root of the scenery that holds it. Shared by that finish.
export function dustCastle(root,k){
  root.userData.dust.value=max(0,min(1,k));
}

// What the castle looks like once its champion is down: the same face knocked
// cold, and Pip's colours over the gate. In castle units, to hang on its root.
export function makeTrophy(finish){
  const root=new T.Group();
  const mesh=(fill,x=0,y=0,z=0)=>{
    const b=new Bin();fill(b);
    const m=new T.Mesh(b.geometry(),finish.block);
    m.position.set(x,y,z);m.frustumCulled=false;root.add(m);
    return m;
  };
  mesh(b=>{b.box(0,26.55,6.3,19,15.9,.5,gold);mural(b,0,26.4,6.6,18,'bruiser','ko');});
  // A pawn on a pennant: a long one unrolled down each curtain wall, and a
  // slim one either side of the gate.
  const pennant=(w,h,p)=>b=>{
    const z=.16,ivory=valley.cloud,flat=(pts,k,d)=>b.face(pts.map(([x,y])=>[x,y,z+d]),k);
    b.box(0,-.05,0,w+.7,.45,.7,ink);
    b.box(0,-h/2,0,w,h,.3,mint);
    flat([[-w/2,-h],[0,-h-w*.32],[w/2,-h]],mint,-.02);
    flat([[-w/2,-h+.1],[w/2,-h+.1],[w/2,-h+.1+w*.16],[-w/2,-h+.1+w*.16]],ivory,.02);
    const y=-h*.42,disc=[];
    for(let i=0;i<18;i++)disc.push([p*cos(i*PI/9),y+p*(.9+sin(i*PI/9))]);
    flat(disc,ivory,.03);
    flat([[-1.29*p,y-2.1*p],[1.29*p,y-2.1*p],[.48*p,y+.1*p],[-.48*p,y+.1*p]],ivory,.03);
  };
  const banners=[-1,1].flatMap(d=>[mesh(pennant(5.4,7.4,1.05),d*13.4,9.9,15.75),mesh(pennant(2.5,7.6,.62),d*4.62,11.3,14.25)]);
  const flags=[[-24,14,16],[24,14,16],[-23,-14,23],[23,-14,23]].map(([x,z,h])=>
    mesh(b=>b.box(2.75,0,0,5.9,4,.6,mint),x+.15,h+9.6,z));
  return {
    root,
    // `cold` is on or off. `k` unrolls the colours, 0 to 1.
    pose(cold,k){
      root.visible=cold;
      if(!cold)return;
      const roll=min(1,k*1.25),back=1+.12*sin(PI*min(1,roll*1.35))*(roll>.4?1:0);
      for(const m of banners){m.visible=k>0;m.scale.y=max(.01,ease(roll)*back);}
      for(const m of flags){m.visible=k>.3;m.scale.x=max(.01,ease((k-.3)/.5));}
    },
    dispose(){root.traverse(o=>o.geometry?.dispose());root.removeFromParent();}
  };
}

export function makeScenery(solids,{decor=[],clear=[],seed=1,finish}={}){
  const root=new T.Group(),batch=new Batch(),rnd=random(seed*7919+17),baked=new Map();
  root.name='scenery';root.userData.dust=finish.uniforms.uDust;
  const template=(table,kind,v)=>{
    const key=kind+v;
    if(!baked.has(key)){
      const craft=new Bin(),block=new Bin(),stone=new Bin();
      table[kind](craft,table===small?v:block,v,stone);
      baked.set(key,{craft,block,stone});
    }
    return baked.get(key);
  };
  function place(layer,table,kind,v,x,y,z,yaw,s,tint){
    const t=template(table,kind,v);
    if(t.craft.n)layer.bin('craft',x,z).stamp(t.craft,x,y,z,yaw,s,s,tint);
    if(t.block.n)layer.bin(kind==='castle'?'dusty':'block',x,z).stamp(t.block,x,y,z,yaw,s);
    if(t.stone.n)layer.bin('stone',x,z).stamp(t.stone,x,y,z,yaw,s);
  }

  const gears=[],trees=[];
  decor.forEach((d,i)=>{
    const {kind,x,y=0,z,s=1,yaw=0}=d;
    if(kind==='gear'){gears.push(d);return;}
    if(!Object.hasOwn(kinds,kind))throw new Error('Unknown decor '+kind);
    // Yaw 0 must be the same model every build, so the variant comes from the index.
    const v=d.v??(kind==='castle'||kind==='crane'||kind==='scaffold'||kind==='arch'||kind==='isle'?0:i%3);
    place(batch,kinds,kind,v,x,y,z,yaw,s);
    if(kind==='blossom')trees.push(x,y+2.9*s,z,1.5*s);
  });
  batch.flush(root,finish);

  // Scatter: clusters just inside lawn edges, away from the running line.
  const points=clear.map(line=>line.map(p=>(Array.isArray(p)?[p[0],p[p.length-1]]:[p.x,p.z])));
  const nearPath=(x,z)=>points.some(l=>l.some((a,i)=>{
    const b=l[i+1]||a,dx=b[0]-a[0],dz=b[1]-a[1],q=dx*dx+dz*dz,t=q?max(0,min(1,((x-a[0])*dx+(z-a[1])*dz)/q)):0;
    return hypot(x-a[0]-dx*t,z-a[1]-dz*t)<1.45;
  }));
  const plots=solids.map(s=>({s,p:outline(s)})),bits=new Batch();
  const buried=(me,x,y,z)=>plots.some(o=>o!==me&&inside(o.p,x,z,.3)&&topAt(o.s,x,z)>y-.05&&topAt(o.s,x,z)-(o.s.depth||1)<y+1.4);
  const crowded=(x,y,z)=>decor.some(d=>abs((d.y||0)-y)<1.5&&hypot(d.x-x,d.z-z)<({arch:2.4,isle:4,castle:30,tower:2.6,crane:2,scaffold:2.4}[d.kind]||.75)*(d.s||1));
  const bag=['tuft','tuft','tuft','daisy','daisy','clover','clover','pebble','mushroom'];
  for(const plot of plots){
    const {s,p}=plot;
    if(s.skin!=='lawn')continue;
    p.forEach((a,i)=>{
      const b=p[(i+1)%p.length],l=hypot(b[0]-a[0],b[1]-a[1]),n=l*.5+rnd();
      for(let k=1;k<=n;k++){
        const t=rnd(),kind=bag[floor(rnd()*bag.length)],mates=kind==='pebble'||kind==='mushroom'?1:1+floor(rnd()*3);
        for(let m=0;m<mates;m++){
          const e=.32+rnd()*.75,u=t+(m?(rnd()-.5)*1.6/l:0);
          const x=a[0]+(b[0]-a[0])*u-(b[1]-a[1])/l*e,z=a[1]+(b[1]-a[1])*u+(b[0]-a[0])/l*e,y=topAt(s,x,z);
          if(!inside(p,x,z,-.26)||nearPath(x,z)||buried(plot,x,y,z)||crowded(x,y,z))continue;
          place(bits,small,m&&kind==='daisy'?'tuft':kind,floor(rnd()*3),x,y,z,rnd()*2*PI,.85+rnd()*.5);
        }
      }
    });
  }
  // Small bits skip the shadow pass. Their baked base shade grounds them.
  const litter=new T.Group();root.add(litter);
  bits.flush(litter,finish,{cast:false});

  const wheel=gears.length?cog().geometry():null;
  const turning=gears.map((d,i)=>{
    const g=new T.Group(),m=new T.Mesh(wheel,finish.block);
    m.castShadow=m.receiveShadow=true;
    g.position.set(d.x,d.y||0,d.z);g.rotation.y=d.yaw||0;g.scale.setScalar(d.s||1);
    g.add(m);root.add(g);
    return {m,rate:(i&1?-1:1)*.5/(d.s||1)};
  });

  // A few petals fall from each blossom tree and start over.
  const PETALS=trees.length?min(64,trees.length*4):0;
  let petals=null;
  if(PETALS){
    const g=new T.CircleGeometry(.075,6).scale(1,.62,1);
    petals=new T.InstancedMesh(g,new T.MeshBasicMaterial({color:valley.blossomPale,side:T.DoubleSide}),PETALS);
    petals.frustumCulled=false;petals.name='petals';root.add(petals);
  }
  const M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),P=new T.Vector3(),S=new T.Vector3();
  const clock=finish.uniforms.uTime;
  return {
    root,
    update(t,focus,{reduce=false}={}){
      clock.value=reduce?0:t;
      for(const w of turning)w.m.rotation.z=reduce?0:t*w.rate;
      if(!petals)return;
      petals.visible=!reduce;
      if(reduce)return;
      for(let i=0;i<PETALS;i++){
        const k=i%(trees.length/4)*4,a=i*2.39,life=(t*.13+i*.381)%1,r=trees[k+3]*(.4+.6*((i*.618)%1));
        P.set(trees[k]+cos(a)*r+life*2.2+.35*sin(t*1.1+i),trees[k+1]-life*3.4,trees[k+2]+sin(a)*r+life*.9+.3*cos(t*.9+i*2));
        const far=focus&&hypot(P.x-focus.x,P.z-focus.z)>45;
        S.setScalar(far?0:min(1,life*8,(1-life)*6));
        petals.setMatrixAt(i,M.compose(P,Q.setFromEuler(E.set(t*1.3+i,t*.9+i*2,i)),S));
      }
      petals.instanceMatrix.needsUpdate=true;
    },
    dispose(){root.traverse(o=>o.geometry?.dispose());petals?.material.dispose();root.removeFromParent();}
  };
}
