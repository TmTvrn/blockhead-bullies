export const info = { id: 'foam-swell', size: [1.8, 1.2, 1.8], triangles: 10000, stages: [0, 1, 2, 3] };

// Revolve a different meridian for each phase: the skirt spreads first,
// then the core pushes the rounded cap up and finally thickens beneath the landing.
const profiles = [
  [[.22,0],[.25,.012],[.26,.045],[.245,.11],[.208,.165],[.16,.207],[.105,.23],[.05,.24],[0,.242]],
  [[.48,0],[.49,.02],[.478,.06],[.51,.087],[.56,.15],[.578,.23],[.56,.33],[.5,.4],[.38,.45],[.19,.47],[0,.48]],
  [[.43,0],[.45,.025],[.415,.09],[.35,.18],[.31,.31],[.32,.406],[.38,.435],[.56,.453],[.68,.505],[.74,.58],[.746,.66],[.703,.737],[.6,.8],[.414,.856],[.2,.879],[0,.886]],
  [[.63,0],[.665,.027],[.627,.10],[.545,.21],[.484,.41],[.51,.52],[.548,.601],[.729,.647],[.848,.726],[.875,.84],[.854,.946],[.814,1.018],[.74,1.062],[.64,1.087],[.5,1.096],[.28,1.099],[0,1.1]],
];
// Stations near each split follow a jagged line together. The center sinks,
// and either side turns out to a short rolled lip.
const splits = [
  [6,13,31], [16,16,27], [26,11,27], [34,16,21], [51,14,29], [68,17,26], [88,15,25],
];
function split(i,j) {
  for(const [col,first,last] of splits) {
    const k=i-Math.round(col*1.5), span=Math.abs(k);
    if(span>3 || j<=first || j>=last) continue;
    const s=(j-first)/(last-first), amount=Math.sin(Math.PI*s)**.64;
    const drift=1.19*Math.sin(j*.83+col)+.38*Math.sin(j*2.5);
    const offset=(drift*(1-span*.24)-Math.sign(k)*[0,.22,.6,.42][span])*amount;
    const torn=.91+.18*Math.sin(7*i+3*j);
    return [offset,[.04,-.017,-.004,0][span]*amount*torn];
  }
  return [0,0];
}

export function make({ T, noise, own }, { stage=0 }={}) {
  const curve=new T.CatmullRomCurve3(profiles[stage].map(([r,y])=>new T.Vector3(r,y,0)));
  const rows=profiles[stage].length*2, sides=stage===3 ? 144:96, points=[0,0,0], faces=[];
  const top=profiles[stage].at(-1)[1];
  const exponent=[2,3.8,2.4,2.16][stage];
  for (let j=0;j<rows;j++) {
    const t=j/rows, {x:r,y}=curve.getPoint(t);
    const tangent=curve.getTangent(t);
    for (let i=0;i<sides;i++) {
      const [off,depth]=stage===3?split(i,j):[0,0];
      const a=2*Math.PI*(i+off)/sides, x=Math.sin(a), z=Math.cos(a);
      const round=(Math.abs(x)**exponent+Math.abs(z)**exponent)**(-1/exponent);
      const bubbles=(noise(x*1.7,2*y,z*1.7)-.5)*.088;
      const lobe=Math.cos(3*a-.6)*[.08,.048,.04,.018][stage]+.04*Math.sin(5*a+1)/(1+stage*2);
      const R=r*round*(1+bubbles+lobe);
      const height=y*(1+.026*Math.sin(3*a+t)*r*(stage===3?(1-t):1));
      const radius=R-depth*tangent.y;
      points.push(radius*x,height+depth*tangent.x,radius*z);
    }
  }
  const end=points.push(0,top,0)/3-1;
  for(let i=0;i<sides;i++) {
    const a=1+i, b=1+(i+1)%sides, k=(rows-1)*sides;
    faces.push(0,b,a,end,a+k,b+k);
    for(let j=0;j<k;j+=sides) faces.push(a+j,b+j,b+j+sides,a+j,b+j+sides,a+j+sides);
  }
  const parts=[];
  // Tiny adjoining buds are subsumed in the full-size foot.
  if(stage<3) {
    const foot=[.225,.508,.406][stage];
    for (const [a,size] of [[.32,.121],[.726,.079],[3.35,.086],[3.712,.056]]) {
      const r=size*[.68,.94,1.12][stage];
      const bud=new T.SphereGeometry(r,24,14);
      bud.scale(1,.78,1);
      bud.translate(foot*Math.sin(a),r*.78,foot*Math.cos(a));
      parts.push(own('foam','seed bubble',bud));
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  parts.push(own('foam','swelling core',geometry));
  return { parts };
}
