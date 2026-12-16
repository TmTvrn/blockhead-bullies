import {classic} from './palette.js';
// Crown Peak's songbook paints a constellation one beat at a time.
// The score drives the baton, the floor glyphs, contacts and Prism cue.
export const SCORE={beats:[.16,.45,.74],duration:1,r:1.08};
const {sin,cos,hypot,min,max,PI}=Math;
const ease=t=>(t=min(1,max(0,t)),t*t*(3-2*t));

// Work back from the note under Pip. Bend the middle note to the other
// side at a rail, then turn inward if the whole phrase won't fit.
export function planStars(a,h,deck){
  const margin=SCORE.r+h.r,bx=deck.w/2-margin,bz=deck.d/2-margin;
  const [first,middle,last]=a.stars;
  last.x=deck.x+max(-bx,min(bx,h.x-deck.x));
  last.z=deck.z+max(-bz,min(bz,h.z-deck.z));
  const inside=q=>Math.abs(q.x-deck.x)<=bx&&Math.abs(q.z-deck.z)<=bz;
  function place(yaw){
    const u=sin(yaw),v=cos(yaw);
    first.x=last.x-5.88*u;
    first.z=last.z-5.88*v;
    if(!inside(first))return false;
    for(const side of [a.swing,-a.swing]){
      middle.x=last.x-2.94*u+side*1.8*v;
      middle.z=last.z-2.94*v-side*1.8*u;
      if(inside(middle))return true;
    }
    return false;
  }
  if(!place(a.yaw))place(Math.atan2(last.x-deck.x,last.z-deck.z));
}

export function starIn(a,h){
  const elapsed=a.phase==='wind'?(a.p-1)*a.duration:a.p*a.duration;
  for(let i=0;i<SCORE.beats.length;i++){
    const q=a.stars[i],due=SCORE.beats[i]-elapsed;
    if(due>0&&hypot(h.x-q.x,h.z-q.z)<=SCORE.r+h.r)return due;
  }
  return Infinity;
}

// The pupils wear the Bell Wizard's flared robe. A hinged tome replaces
// his bell hands. The wand traces each tick of the three-note spell.
export function buildConductor(part,body,face){
  const {red,blue,gold,ink}=classic;
  const star=[0,.52,.117,.119,.47,0,.117,-.119,0,-.52,-.117,-.119,-.47,0,-.117,.119];
  const robe=part(body,({drum})=>{
    drum(blue,0,-.041,0,.858,.35,1.076,7);
    drum(red,0,-.521,0,.934,.818,.163,7);
    drum(red,0,.47,0,.42,.71,.27,7);
    drum(ink,0,.57,0,.72,.72,.08,7);
  });
  const head=part(robe,({box,drum,poly})=>{
    box(gold,0,0,0,.92,.92,.92);
    drum(blue,0,.49,0,.72,.69,.105,8);
    drum(red,0,.575,0,.492,.52,.19,8);
    poly(red,[-.53,0,-.65,.427,-.27,.192,0,.61,.27,.192,.65,.427,.53,0],-.12,.24,0,.593);
    poly(gold,[0,.164,.115,0,0,-.164,-.115,0],.132,.054,0,.845);
  },0,1.025,.015);
  const act=face(head,.92,undefined,'conductor');
  const books=[-1,1].map(side=>part(robe,({box,poly})=>{
    box(red,side*.484,0,0,.976,.91,.127);
    // A golden page block between two red covers is visible from above.
    box(gold,side*.491,0,-.14,.844,.812,.177);
    box(red,side*.484,0,-.243,.976,.91,.06);
    box(blue,side*.082,0,.061,.17,.93,.115);
    poly(gold,star.map(v=>v*.78),.063,.041,side*.537,0);
  }));
  const wand=part(robe,({box})=>{
    box(ink,0,.307,0,.144,1.42,.144);
    box(red,0,0,0,.413,.422,.4);
    box(gold,0,.754,0,.262,.145,.247);
  });
  const tip=part(wand,({poly})=>{
    poly(blue,star.map(v=>v*1.22),-.09,.18);
    poly(gold,star,.091,.079);
  },0,1.195,0);
  return (t,k,p,m,w)=>{
    const strike=k==='strike',recover=k==='recover',elapsed=p*SCORE.duration;
    let tap=0;
    if(strike)for(const beat of SCORE.beats){
      const dt=elapsed-beat;
      tap+=ease((dt+.135)/.135)*(1-ease(dt/.145));
    }
    const conducting=strike?1:recover?1-ease(p/.52):w;
    const bow=recover?sin(p*PI)*(1-p):0;
    const hover=sin(3.46*t)*(1-conducting);
    robe.position.set(0,.894+.084*hover+.218*conducting-.133*tap-.32*bow,0);
    robe.rotation.set(.12*m+.38*bow+.078*tap,0,.081*sin(t*1.73)-.079*conducting);
    head.rotation.set(-.47-.143*w+.078*tap,.17*sin(t*1.73)*(1-conducting),-.14+.24*conducting);
    act(tap>.43?'shock':strike?'manic':w>.61?'grit':bow>.24?'dazed':'idle');
    for(let i=0;i<2;i++){
      const book=books[i],side=i?1:-1;
      book.position.set(-.217,.135+.103*conducting+.077*tap,1.047+.12*conducting);
      book.rotation.set(-.49-.192*conducting+.118*tap,side*(.682-.544*conducting),0);
    }
    wand.position.set(1.1+.207*conducting,.406+.58*conducting-.342*tap,.295+.273*tap);
    wand.rotation.set(-.38+.166*conducting+.88*tap,0,-.56+.43*conducting+.12*sin(3.46*t)*(1-conducting));
    tip.rotation.set(-1.05*tap,0,.33*tap);
    tip.scale.setScalar(1.04+.13*conducting+.24*tap);
  };
}
