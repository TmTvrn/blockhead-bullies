export const info = { id: 'bomb-splash', size:[2.4,1.3,1.6], triangles:10000 };
const tau = Math.PI*2, {sin,cos,PI} = Math;

// Base x,z, end x,y,z and width. The jets fan out behind the boot.
const jets = [
  [-.51,.14, -1.025,.271,.22,.96],
  [-.23,.01, -.797,.55,.09,1.08],
  [-.02,-.17, -.62,.91,-.3,1.19],
  [.22,-.23, -.269,1.19,-.47,.88],
  [.37,.14, .142,.672,.37,.72],
  [.55,-.02, .391,.29,-.13,.85]
];
export function make({skin,own,T}) {
  const parts = [];
  parts.push(skin('slime','impact pool',(u,v)=>{
    const a=tau*u, k=1-v;
    const lobe=1+.112*sin(5*a)+.08*sin(8*a+.6)+.052*cos(3*a);
    const r=k*lobe;
    const h=.057*(1-k**10)+.019*sin(k*12)**2*(1-k**8);
    return [r*1.03*sin(a),h,r*.68*cos(a)];
  },96,12,true));
  jets.forEach(([x,z,X,Y,Z,width],j)=>{
    const axis = new T.Vector3(X-x,Y,Z-z).normalize();
    const side = new T.Vector3(axis.y,-axis.x,0).normalize();
    const face = new T.Vector3().crossVectors(side,axis);
    parts.push(skin('slime','jet '+j,(u,v)=>{
      const a=u*tau, b=Math.min(1,v/.88);
      const bend = b*(1-b);
      const curl = j===3 ? .093*Math.sin(Math.PI*b**5) : 0;
      const pos=new T.Vector3(x+(X-x)*b+(.28+.155*sin(2*j))*bend-curl,Y*b+.06*bend,z+(Z-z)*b);
      const radius=width*(.027+.18*(1-b)**7+.045*b**12);
      const cap = Math.max(0,(v-.88)/.12)*Math.PI/2;
      const w=radius*cos(cap);
      // Turn the topmost bead back into the spray.
      if(j===3) {
        axis.set(X-x+(.28+.155*sin(2*j))*(1-2*b)-.465*PI*b**4*cos(PI*b**5),Y+.06*(1-2*b),Z-z).normalize();
        side.set(axis.y,-axis.x,0).normalize();
        face.crossVectors(side,axis);
      }
      pos.addScaledVector(side,w*sin(a)).addScaledVector(face,w*cos(a))
        .addScaledVector(axis,radius*1.22*sin(cap));
      pos.y = Math.max(.008,pos.y);
      return pos.toArray();
    },20,24,true));
  });
  const spray = [
    [-1.02,.636,.05,.035],[-.95,.822,-.15,.029],[-.48,.516,.28,.019],
    [-.053,.982,-.14,.021],[-.388,.75,.168,.024]
  ];
  spray.forEach(([x,y,z,r],j)=>{
    const g=new T.SphereGeometry(r,16,10);
    g.scale(.91,1.43,.93).rotateZ(.85-.13*j).translate(x,y,z);
    parts.push(own('slime','flying drop '+j,g));
  });
  return {parts};
}
