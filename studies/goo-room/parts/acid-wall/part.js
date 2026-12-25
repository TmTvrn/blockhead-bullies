export const info = {id:'acid-wall', size:[2.2,2.2,.6], stages:[0,1,2,3], triangles:10000};
const {sin,cos,PI,exp,abs,max}=Math, tau=2*PI;
const humps=[[-.74,.12,.41],[-.53,.08,.26],[-.17,.09,.68],[.29,.15,.36],[.57,.08,.58],[.72,.08,.23]];
const bell=(x,c,w)=>exp(-(((x-c)/w)**2));
const rag=x=>humps.reduce((s,[c,w,h])=>s+h*bell(x,c,w),0);
export function make({Board,skin,screw,at},{stage=0}={}){
  const parts=[], frame=new Board();
  for(const d of [-1,1]){
    frame.box(1.04*d,1.1,0,.12,2.19,.21,{bevel:.018});
    frame.box(0,1.1+1.04*d,0,1.97,.12,.195,{bevel:.014});
  }
  for(const x of [-1.04,1.04]){
    frame.box(x,.078,0,.118,.156,.4,{bevel:.018});
    frame.box(x,2.105,0,.118,.17,.26,{bevel:.017});
  }
  parts.push(frame.take('violet','clamped frame'));
  for(const x of [-1.04,1.04]) for(const y of [.105,2.095]) screw(parts,x,y,y<1?.198:.128,.045,PI/2);
  if(!stage){
    frame.box(0,1.1,0,2,2,.062,{bevel:.012});
    parts.push(frame.take('clear','intact panel'));
    return {parts};
  }
  if(stage===1){
    for(const d of [1,-1]){
      parts.push(skin('clear','buckled pane '+d,(u,v)=>{
        const x=d*(2*u-1), y=2*v-1;
        const h=exp(-4*(x*x+(y+.12)**2));
        const bubbles=humps.reduce((sum,[c,w,b])=>sum+.12*b*bell(x,c*.75,w*1.1)*bell(y,.22*sin(13*c)-.12,.15),0);
        return [x,1.1+y-.17*h,d*.031+h*.16+bubbles];
      },40,36));
    }
    // A thin trail runs down the hot skin before the break.
    parts.push(skin('slime','etch trail',(u,v)=>{
      const x=-.12+.028*sin(8*v), y=.36-.75*v;
      const h=exp(-4*(x*x+(y+.12)**2));
      const bubbles=humps.reduce((sum,[c,w,b])=>sum+.12*b*bell(x,c*.75,w*1.1)*bell(y,.22*sin(13*c)-.12,.15),0);
      const width=sin(PI*v)**.5*(.023+.077*bell(v,.58,.13)+.048*bell(v,.94,.055));
      return [x+width*cos(tau*u),1.1+y-.17*h,.03+h*.16+bubbles+width*.45*sin(tau*u)];
    },16,25,true));
    return {parts};
  }
  // Polar fan. Front travels from the frame into the tear, back returns.
  function point(a,t,side) {
    const c=cos(a),s=sin(a), r=1/max(abs(c),abs(s)), X=c*r, Y=s*r;
    const b=stage===2 ? .56+.027*sin(7*a)+.038*cos(5*a) : 0;
    const x=X*(1-t)+t*b*c;
    const y=Y*(1-t)+t*(b*s-.12);
    if(stage===3){
      const length= Y>.999 ? .064+rag(X) : .045+.13*bell(Y,-.4,.16);
      return [X*(1-.08*t),1.1+Y*(1-length*t),side*(.028+.019*t**4)+.044*sin(11*a)*t];
    }

    const droop=stage===2 ? rag(.62*c)*.46*max(0,s)*t**5 : 0;
    return [x,1.1+y-droop,side*(.031+.037*t**5)+.044*sin(7*a)*t**3];
  }
  for(const d of [1,-1]) parts.push(skin('clear','pane '+d,(u,v)=>point(tau*u,d>0?v:1-v,d),128,9,true));
  if(stage>=2) parts.push(skin('lilac','edge',(u,v)=>{
    const a=tau*u, tip=point(a,1,cos(v*PI)), near=point(a,.98,cos(v*PI));
    if(stage===3) return point(a,1+.032*sin(PI*v),1-2*v);
    return tip.map((x,i)=>x+(x-near[i])*sin(PI*v)*2.5);
  },128,5,true));
  if(stage>1) {
    const anchors=stage===2?[15,38,49,91]:[21,35,47,26];
    for(const [i,k] of anchors.entries()) {
      const [x,y,z]=point(k*tau/128,1,1);
      const span=stage===2?[.16,.31,.13,.24][i]:[.85,1.16,.47,.23][i];
      const profile=[[0,0],[.023,.01],[.034,.038],[.028,.07],[.014,.15],[.012,.52],[.024,.84],[.047,.91],[.069,.98],[.064,1.04],[0,1.09]];
      frame.turned(profile.map(([r,h])=>[r*(i===3?.62:1),y+(h-1)*span+.034]),16,{at:at(x,0,z-.022)});
      parts.push(frame.take('slime','acid thread '+i));
    }
  }
  return {parts};
}
