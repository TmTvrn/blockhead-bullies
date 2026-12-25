export const info = { id: 'foam-steps', size: [3.6, 1.1, 2.6], triangles: 20000 };

// Four broad treads, with the edge of a fifth loaf peeking out behind them.
// x, z, top, width, depth, skew
const loaves = [
  [-1.13,-.32,1.104,1.26,1.83,-.225],
  [-.43,-.038,.85,1.43,1.91,.15],
  [.449,.173,.59,1.23,2.17,-.135],
  [1.163,.385,.332,1.092,1.776,.127],
  [.63,-.917,.661,1.69,.7,-.19],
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
  const point = (x,y,z) => P.push(.982*(cx + x + z*turn), y, .965*(cz + z - x*turn))/3 - 1;
  const bottom = point(0,0,0);
  // Rounded dough section with a low spreading skirt. Shift the widest
  // part uphill in height on taller loaves so it hangs over the next step.
  const lip=[.85,.59,.332,.0,.332][seed];
  const belly=h - Math.min(.178,h*.44);
  const rim=10, rows=20;
  for (let j=0;j<rows;j++) {
    const t=j/rim;
    const a=(t-1)*Math.PI/2;
    const y=t<1?belly*t:belly+(h-belly)*Math.sin(a);
    const scale=t<1?1-(seed === 3 ? .069 : .122)*Math.sin(a)**2+.031*Math.exp(-10*t)+(seed === 3 ? .047 : .097)*Math.sin(Math.PI*t):Math.cos(a)**(seed === 3 ? .32 : .395);
    const fold=Math.exp(-(((y-lip+.06)/.073)**2));
    for (let i=0;i<n;i++) {
      const phi=i*2*Math.PI/n;
      const u=Math.sin(phi), v=Math.cos(phi);
      const shape=[2.63,2.94,2.57,2.85,2.35][seed];
      const span=scale/(Math.abs(u)**shape+Math.abs(v)**shape)**(1/shape);
      const wobble=noise(2*u+seed,y,2*v)-.5;
      const x=u*span*w*.5*(1+.068*wobble);
      const z=v*span*d*.5*(1+.049*wobble);
      const front=Math.max(0,u+.24*v);
      const overhang=seed<3 ? (.075-.123*fold)*front*span : 0;
      point(x+overhang, y*(1+.021*wobble+.018*z), z+.27*overhang);
    }
  }
  const top=point(0,h,0);
  const idx=(i,j)=>1+j*n+i%n;
  for (let i=0;i<n;i++) {
    I.push(bottom,idx(i+1,0),idx(i,0),top,idx(i,rows-1),idx(i+1,rows-1));
    for(let j=1;j<rows;j++) {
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
