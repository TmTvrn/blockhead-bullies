export const info = { id:'foam-chunks', size:[1.8,.9,1.6], triangles:10000, stages:[0,1] };
const half=[.5,.25,.4];
const N=9;

function fragment({T,noise,own}, signs, stage) {
  const positions=[], indices=[], vertices=new Map();
  const center=half.map((h,k)=>signs[k]*h*.5);
  // Share smooth normals across the crust, but split normals at torn edges.
  const vertex=(ijk,group)=>{
    const key=group+':'+ijk.join(',');
    if(vertices.has(key)) return vertices.get(key);
    // Both sides of a split use the same coordinates before the narrow
    // air gap opens. Outer edges roll off into a single soft crust.
    const p=ijk.map((i,k)=>signs[k]*(i===1 ? .078 : i/N));
    const vec=p.map((x,k)=>{
      const u=p[(k+1)%3], v=p[(k+2)%3];
      const jag=(noise(6*u,7*v,k*13)-.5)*.044;
      const tear=.042*Math.sin(u*4+1.4*k)+.033*v+jag;
      return x*half[k]+(1-x*x)*(tear+signs[k]*.002);
    });
    const q=vec.map((v,k)=>Math.abs(v/half[k]));
    const r=Math.max(...q);
    const scale=r? r/(q[0]**4+q[1]**4+q[2]**4)**.25:1;
    const id=positions.push(...vec.map((v,k)=>v*scale-center[k]))/3-1;
    vertices.set(key,id);
    return id;
  };
  for(let axis=0;axis<3;axis++) for(const plane of [0,N]) {
    const grid=(i,j)=>{
      const v=[];
      v[axis]=plane;
      v[(axis+1)%3]=i;
      v[(axis+2)%3]=j;
      return vertex(v,plane ? 3 : axis);
    };
    const forward=(plane?1:-1)*signs[0]*signs[1]*signs[2]>0;
    const face=(a,b,c)=>forward ? indices.push(a,b,c) : indices.push(a,c,b);
    // Replace a two-cell patch with a rounded, recessed bubble. The
    // eight outer samples are shared with the surrounding fracture.
    const mid=signs[(axis+1)%3]>0 ? 3 : 4;
    const holes=plane ? [] : [[mid,3,.036],[6,6,.028]].slice(0,axis===2?1:2);
    for(const [i,j,radius] of holes) {
      let ring=[[-1,-1],[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0]].map(([u,v])=>grid(i+u,j+v));
      const point=id=>new T.Vector3().fromArray(positions,id*3);
      const origin=point(ring[1]).add(point(ring[3])).add(point(ring[5])).add(point(ring[7])).multiplyScalar(.25);
      const shift=new T.Vector3().setComponent(axis,signs[axis]);
      const rx=Math.min(radius,half[(axis+1)%3]*.67/N);
      const ry=Math.min(radius,half[(axis+2)%3]*.67/N);
      for(const [size,dip] of [[1.08,0],[.97,.54],[.68,1.04]]) {
        const next=[];
        for(let k=0;k<8;k++) {
          const a=(k-3)*Math.PI/4;
          const offset=new T.Vector3().setComponent((axis+1)%3,rx*size*Math.cos(a))
            .setComponent((axis+2)%3,ry*size*Math.sin(a));
          const v=origin.clone().add(offset).addScaledVector(shift,dip*radius);
          next.push(positions.push(...v.toArray())/3-1);
        }
        for(let k=0;k<8;k++) {
          const l=(k+1)%8;
          face(ring[k],ring[l],next[l]); face(ring[k],next[l],next[k]);
        }
        ring=next;
      }
      const base=positions.push(...origin.addScaledVector(shift,1.17*radius).toArray())/3-1;
      for(let k=0;k<8;k++) face(ring[k],ring[(k+1)%8],base);
    }
    for(let i=0;i<N;i++) for(let j=0;j<N;j++) {
      if(holes.some(([x,y])=>i>=x-1 && i<x+1 && j>=y-1 && j<y+1)) continue;
      const a=grid(i,j), b=grid(i+1,j), c=grid(i+1,j+1), d=grid(i,j+1);
      face(a,b,c); face(a,c,d);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const name='crumb-'+signs.map(s=>s>0?1:0).join('');
  const [sx,sy,sz]=signs;
  const at=[center[0],center[1]+.25,center[2]];
  if(stage) {
    // Keep a clear sight line between the nearest and farthest fragments.
    at[0]+=sx*(sx===sz ? .41 : .34);
    at[2]+=sz*(sx===sz ? .225 : .345);
    geo.rotateX(sy<0 ? .24 : -.17);
    geo.rotateY(.17*sx*sz);
    geo.computeBoundingBox();
    at[1]=sy<0 ? -geo.boundingBox.min.y : .9-geo.boundingBox.max.y;
  }
  return {name,at,parts:[own('foam',name,geo)]};
}
export function make(kit,{stage=0}={}) {
  const moving=[];
  for(const x of [-1,1]) for(const y of [-1,1]) for(const z of [-1,1])
    moving.push(fragment(kit,[x,y,z],stage));
  // A crumb remains at the foot when all eight pieces lift.
  const crumb=new kit.T.SphereGeometry(.025,12,7);
  crumb.scale(1.45,.52,1); crumb.translate(.12,.013,.09);
  return {parts:[kit.own("foam","crumb at the foot",crumb)],moving};
}
