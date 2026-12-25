export const info = { id: 'goo-strings', size: [3, 2, 1], triangles: 9000 };
const {sin, cos, PI, exp} = Math;
const bell = t => exp(-t*t);

export function make({skin}) {
  const parts=[], swinging=[];
  // A cross-section in yz, travelling left to right. End plates press against the two walls.
  function draw(target,name,left,right,fn,count=42) {
    target.push(skin('slime',name,(u,v)=>{
      const a=2*PI*u;
      const t=Math.max(0,Math.min(1,(v*count-1)/(count-2)));
      const [y,z,ry,rz]=fn(t);
      const cap=Math.min(1,v*count,(1-v)*count);
      const rolled=.007*(1-cap)*(t<.5?-1:1);
      return [left+(right-left)*t+rolled,y+cap*ry*cos(a),z+cap*rz*sin(a)];
    },16,count,true));
  }
  function rope(name,yl,yr,z,sag,r,spread,bias,depth) {
    draw(parts,name,-1.45,1.45,t=>{
      const arch=4*t*(1-t);
      const h=spread*((1-t)**8+.68*t**6);
      return [yl+(yr-yl)*t-sag*arch*(1+bias*(2*t-1)), z+depth*sin(PI*t),r+h+.014*bell((t-.72-bias*.29)/.049),r+.58*h];
    });
  }
  rope('Drawn filament',.055,.17,-.081,.26,.025,.17,.28,-.121);
  rope('Deepest pull',-.095,-.042,.103,.72,.031,.222,-.49,.118);
  rope('Return strand',-.13,-.095,-.125,.47,.013,.104,.62,-.04);

  // Open tear, where a second peel leaves the first and merges back into it.
  draw(parts,'Lower lip of tear',-1.434,-.31,t=>{
    const s=.006+.387*t, gap=4*t*(1-t);
    const y=.055+.115*s-.26*4*s*(1-s)*(1+.28*(2*s-1));
    const w=.016+.115*(1-t)**7+.018*bell((t-.89)/.057)-.006*t**8;
    return [y-.194*gap*(1.38-.87*t),-.081-.121*sin(PI*s),w,.78*w];
  },30);

  // The line between the two contacts is also the pendulum axis.
  draw(swinging,'Slack strand',-1.45,1.45,t=>{
    const h=.11*((1-t)**9+t**10),w=.017+h+.025*bell((t-.54)/.035);
    return [-4*t*(1-t)*1.12,0,w,w*.86];
  });
  // A thin neck holds a little volume of liquid at the lowest point.
  function pendant(target,name,x,y,z,h,r) {
    const rings=[[0,1.1],[.11,.66],[.31,.38],[.48,.47],[.62,.74],[.73,.93],[.8,1],[.9,.85],[.97,.5],[1,0]];
    target.push(skin('slime',name,(u,v)=>{
      const j=v*(rings.length-1),i=Math.min(rings.length-2,Math.floor(j));
      const [d,w]=rings[i].map((a,k)=>a+(j-i)*(rings[i+1][k]-a));
      return [x+w*r*cos(2*PI*u),y-h*d,z+w*r*sin(2*PI*u)];
    },18,rings.length-1,true));
  }
  pendant(swinging,'Heavy swinging drop',.116,-1.12,0,.193,.035);
  pendant(parts,'Unravelling edge',-.32,-.129,-.195,.133,.021);
  return {parts, moving:[{name:'swing',at:[0,0,0],parts:swinging}],
    tick(t,nodes){nodes.swing.rotation.x=.072*sin(2.8*t)+.012*sin(5.6*t);}};
}
