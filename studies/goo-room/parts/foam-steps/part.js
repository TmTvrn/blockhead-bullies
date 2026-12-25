export const info = { id: 'foam-steps', size: [3.6, 1.1, 2.6], triangles: 20000 };

// Four broad treads, with the edge of a fifth loaf peeking out behind them.
// x, z, top, width, depth, skew
const loaves = [
  [-1.16, -.31, 1.10, 1.18, 1.79, -.02],
  [-.392, -.04, .838, 1.19, 1.80, .075],
  [.455, .25, .548, 1.23, 1.945, -.045],
  [1.252, .36, .27, .99, 1.83, -.09],
  [.595, -.91, .626, 1.43, .71, -.085],
];

// Each opening replaces a quad in the outer wall. The lip rolls out slightly,
// then curls into a small pocket, with no film across its mouth.
function pocket(T, P, I, corners, radius) {
  const [a,b,c,d]=corners.map(i=>new T.Vector3().fromArray(P,i*3));
  const mid=a.clone().add(b).add(c).add(d).multiplyScalar(.25);
  const u=b.clone().sub(a).add(c).sub(d).multiplyScalar(.5);
  const v=d.clone().sub(a).add(c).sub(b).multiplyScalar(.5);
  const normal=u.clone().cross(v).normalize();
  const rx=Math.min(u.length()*.39, radius), ry=Math.min(v.length()*.39, radius*.97);
  u.normalize();
  v.crossVectors(normal,u);
  const add=q=>P.push(...q.toArray())/3-1;
  let prev;
  for(const [scale,depth] of [[1.22,0],[1,.08],[.9,-.15],[.78,-.88],[.72,-1.15]]) {
    const ring=[];
    for(let j=0;j<12;j++) {
      const angle=Math.PI*(j/6-.75);
      const r=scale*(1+.06*Math.sin(3*angle+corners[0]));
      ring.push(add(mid.clone().addScaledVector(u,rx*r*Math.cos(angle))
        .addScaledVector(v,ry*r*Math.sin(angle)).addScaledVector(normal,depth*rx)));
    }
    for(let j=0;j<12;j++) {
      const k=(j+1)%12;
      if(prev) I.push(prev[j],prev[k],ring[k],prev[j],ring[k],ring[j]);
      else {
        const q=Math.floor(j/3), m=corners[q], n=corners[(q+1)%4];
        if(j%3===1) I.push(m,n,ring[k]);
        I.push(j%3===2?n:m,ring[k],ring[j]);
      }
    }
    prev=ring;
  }
  const base=add(mid.addScaledVector(normal,-1.5*rx));
  for(let j=0;j<12;j++) I.push(prev[j],prev[(j+1)%12],base);
}

// Perimeter station, row relative to shoulder, pore radius.
const pores=[
  [[13,2,.029],[14,2,.014],[11,1,.022],[76,-1,.021],[74,0,.017],[35,-2,.026]],
  [[16,2,.029],[12,2,.029],[13,3,.014],[17,0,.016],[14,3,.024],[6,0,.021],[73,-1,.028],[72,1,.017],[38,0,.018]],
  [[11,2,.026],[12,1,.021],[14,2,.016],[79,0,.024],[76,1,.019]],
  [[12,3,.029],[11,4,.023],[14,2,.017],[18,1,.025],[75,2,.02]],
  [[34,1,.017],[35,0,.023]],
];

function loaf({ T, own, noise }, [cx, cz, h, w, d, turn], seed) {
  const P = [], I = [], n = 80;
  const point = (x,y,z) => P.push(cx + x + z*turn, y, cz + z - x*turn)/3 - 1;
  const bottom = point(0,0,0);
  const shoulder = Math.min(.209, h*.58);
  const rows = [[0,.025],[.009,.005],[.027,0],[.06,.01]];
  for (let j=1; j<=Math.ceil((h-shoulder-.06)/.08); j++) {
    const t = j/Math.ceil((h-shoulder-.06)/.08);
    const y=.06+(h-shoulder-.06)*t, notch=(h-.3-y)/.09;
    rows.push([y,.02+.013*Math.cos(7*y),.047*Math.exp(-notch*notch)]);
  }
  const rim=rows.length-1;
  for (let j=1; j<=7; j++) {
    const a = j*Math.PI/14;
    rows.push([h-shoulder*(1-.90*Math.sin(a)), shoulder*(1-Math.cos(a))]);
  }
  rows.push([h-.009,shoulder+.04],[h-.004,shoulder+.09]);
  // Sweep a rounded rectangle, allocating more vertices to its tight corners.
  for (const [y,inset,fold=0] of rows) {
    const a=w/2-inset, b=d/2-inset, r=Math.min(.34-inset*.68,a*.94,b*.94);
    for (let i=0;i<n;i++) {
      const q=Math.floor(i/20), k=i%20, sx=[1,1,-1,-1][q], sz=[1,-1,-1,1][q];
      const phi=(q+Math.min(1,k/9))*Math.PI/2;
      let x=sx*(a-r)+r*Math.sin(phi), z=sz*(b-r)+r*Math.cos(phi);
      if (k>9) {
        if(q%2) x*=1-2*(k-9)/11;
        else z*=1-2*(k-9)/11;
      }
      x -= fold * Math.max(0,x/a);
      const wave=noise(2*x+seed,y,2*z)-.5;
      point(x*(1+.065*wave), y*(1+.022*wave+.014*x), z*(1+.045*wave));
    }
  }
  const top=point(0,h,0);
  const idx=(i,j)=>1+j*n+i%n;
  for (let i=0;i<n;i++) {
    I.push(bottom,idx(i+1,0),idx(i,0),top,idx(i,rows.length-1),idx(i+1,rows.length-1));
    for(let j=1;j<rows.length;j++) {
      const a=idx(i,j-1), b=idx(i+1,j-1), c=b+n, d=a+n;
      const pore=pores[seed].find(([col,row])=>i===col && j===rim+row);
      if(pore) pocket(T,P,I,[a,b,c,d],pore[2]);
      else I.push(a,b,c,a,c,d);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));
  g.setIndex(I);
  g.computeVertexNormals();
  return own('foam','loaf '+seed,g);
}
export function make(kit) {
  return { parts:loaves.map((p,i)=>loaf(kit,p,i)) };
}
