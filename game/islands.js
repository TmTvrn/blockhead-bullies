import * as T from 'three';
import {yard} from './yard.js';
import {courts,rail,ivory,voiceColors,goldNote} from './palette.js';

// Color is baked into the faces. One draw per rigid layer, regardless of how
// many sides, fronds or shards belong to it. The walking surfaces live in
// yardFloor.js so their silhouettes match the edge tests exactly.
const {PI,sin,cos,min}=Math;
const ends=[-1,1],turn=2*PI;
const ink=0x102c43,deep=0x124357,teal=0x137b7b,mint=0x62f9d4;
const rose=0xe0547f,pink=0xff8bac,berry=0xa01e59,white=ivory;
const lit=new T.MeshLambertMaterial({vertexColors:true});
const bright=new T.MeshBasicMaterial({vertexColors:true});

function batch(name,build,material=lit){
  const pos=[],rgb=[],color=new T.Color();
  function tri(a,b,c,tint){
    color.setHex(tint);
    pos.push(...a,...b,...c);
    for(let i=0;i<3;i++)rgb.push(color.r,color.g,color.b);
  }
  function quad(a,b,c,d,tint){
    tri(a,b,c,tint);tri(a,c,d,tint);
  }
  // Each row is a horizontal section, ordered bottom to top. Offsetting
  // successive sections gives the islands their lopsided, tapering shapes.
  function stack(rows,n=7,phase=0){
    let prev,radius;
    for(const [x,y,z,rx,col,rz=rx] of rows){
      const ring=Array.from({length:n},(_,i)=>{
        const a=phase+turn*(i+.5)/n;
        return [x+rx*cos(a),y,z+rz*sin(a)];
      });
      for(let i=0;i<n;i++){
        const j=(i+1)%n,c=Array.isArray(col)?col[i%col.length]:col;
        if(!prev){
          if(rx&&i>1)tri(ring[0],ring[i-1],ring[i],c);
          continue;
        }
        if(rx)tri(prev[i],ring[i],ring[j],c);
        if(radius)tri(prev[i],ring[j],prev[j],c);
        if(rx&&i>1&&y===rows.at(-1)[1])tri(ring[0],ring[i],ring[i-1],c);
      }
      prev=ring;radius=rx;
    }
  }
  // Extrude a graphic silhouette toward the player. Here the outline is
  // authored in X/Y, with the camera always on the positive Z side.
  function cut(points,z,depth,tint,edge=tint){
    const path=points.map(([x,y])=>new T.Vector2(x,y));
    if(T.ShapeUtils.isClockWise(path))path.reverse();
    const front=path.map(({x,y})=>[x,y,z]);
    const back=path.map(({x,y})=>[x,y,z-depth]);
    for(const [a,b,c] of T.ShapeUtils.triangulateShape(path,[])){
      tri(front[a],front[b],front[c],tint);
      if(depth)tri(back[a],back[c],back[b],edge);
    }
    if(depth)for(let i=0;i<front.length;i++){
      const j=(i+1)%front.length;
      quad(front[i],back[i],back[j],front[j],edge);
    }
  }
  build({tri,quad,stack,cut});
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  g.computeVertexNormals();
  const mesh=new T.Mesh(g,material);
  mesh.name=name;
  return mesh;
}

// The Bruiser played one note before he stole the choir. Use this same
// bent piece of brass at the challenge and in his hand after the bow.
// The gap on the right must survive the wide camera and small prop scale.
export function makeTriangle(open=true){
  return batch('The Bruiser’s triangle',draw=>{
    const {cut}=draw;
    const metal=open?0xffc657:0xc78563,side=open?0xa64731:0x60324b;
    cut([[-.14,.97],[-.14,2.03],[.14,2.03],[.14,.97]],.015,.19,night);
    cut([[-.055,1],[-.055,2],[.055,2],[.055,1]],.03,0,pink);
    const pipe=(r,z,d,c,e)=>{
      const h=1.31+r,b=-.94-r,tip=1.14+r*.85;
      cut([[-1.42-r*.86,b+.27],[-.18,h],[.18,h],[1.09+r*.86,-.16+r*.5],
        [1.09-r*.86,-.16-r*.5],[0,1.31-r*1.96],[-1.32+r*1.67,-.94+r],
        [tip,-.94+r],[tip,b],[-1.32-r*.61,b]],z,d,c,e);
    };
    pipe(.295,.13,.39,night,night);
    pipe(.196,.245,.119,metal,side);
    cut([[-1.11,-.89],[-1.03,-.77],[1.29,-.77],[1.29,-.89]],.25,0,open?white:rimLight);
    cut([[-1.51,-.96],[-.17,1.49],[.016,1.49],[-1.32,-.86]],.256,0,open?white:rimLight);
    cut([[-.39,1.82],[0,2.2],[.39,1.82],[0,1.45]],.28,.39,night);
    cut([[-.24,1.82],[0,2.06],[.24,1.82],[0,1.58]],.29,0,open?mint:rose);
    if(open)sparkle(draw,1.23,-.72,.32,.39,white);
  },bright);
}

// A two-lobed silhouette, cut bevel and a medical plus that stays legible
// when the floating repair part is only a handful of pixels on the map.
export function spareHeart(){
  const mesh=batch('Spare heart',({cut})=>{
    const edge=[[0,-1.21],[-1.34,.07],[-1.34,.72],[-.94,1.13],[-.38,1.13],[0,.76],
      [.38,1.13],[.94,1.13],[1.34,.72],[1.34,.07]];
    for(const [k,z,c,trim] of [[1,.16,ink,deep],[.91,.28,white,berry],[.79,.41,0xff397a,0xb4164d]]){
      cut(edge.map(([x,y])=>[k*x,k*y]),z,k===1?.53:.13,c,trim);
    }
    const cross=[[-.16,-.47],[.16,-.47],[.16,-.16],[.48,-.16],[.48,.16],[.16,.16],[.16,.47],
      [-.16,.47],[-.16,.16],[-.48,.16],[-.48,-.16],[-.16,-.16]];
    cut(cross.map(([x,y])=>[x,y+.13]),.5,.096,0xffffff,0xffb9b7);
    cut([[-.91,.43],[-.77,.66],[-.43,.66],[-.58,.43]],.425,.01,0xffc8cf);
  },bright);
  mesh.rotation.x=-.49;
  return mesh;
}

function jewel(draw,x,y,z,w,h,colors){
  const {tri}=draw,front=[x,y,z+w*.63],back=[x,y,z-w*.63];
  const rim=[[x-w,y,z],[x,y-h,z],[x+w,y,z],[x,y+h,z]];
  for(let i=0;i<4;i++){
    const a=rim[i],b=rim[(i+1)%4];
    tri(a,b,front,colors[i]);tri(b,a,back,colors[i]);
  }
}

// Faceted stone gives each landing a visible underside, even across the
// short hops. A few broken talons left hanging below sell the elevation.
function shelf(draw,p){
  const {quad,tri,stack}=draw;
  const {x,y,z,w,d,index}=p;
  const {rim,rock}=courts[index],shadow=rail;
  const section=(a,b,cut,h,dx=0)=>{
    const r=a-cut,s=b-cut;
    return [[-r,-b],[r,-b],[a,-s],[a,s],[r,b],[-r,b],[-a,s],[-a,-s]]
      .map(([u,v])=>[x+u+dx,y-h,z+v]);
  };
  let top=section(w/2-.36,d/2-.36,1,1.2);
  for(const [k,h,c,offset] of [[.94,1.73,rim,0],
    [.845,3.59,rock,.14],[.57,5.97,shadow,-.58],[.05,9.12,shadow,1.25]]){
    const bottom=section(k*w/2,k*d/2,min(k*3.28,1.41),h,offset);
    for(let i=0;i<8;i++){
      const j=(i+1)%8;
      quad(bottom[i],top[i],top[j],bottom[j],c);
    }
    top=bottom;
  }
  for(let i=2;i<8;i++)tri(top[0],top[i-1],top[i],shadow);
  for(let i=0;i<6;i++){
    const u=x+w*(i-2.5)/7.26,v=z+d*.422,h=y-(4.22+(i*13%5)*.66);
    stack([[u-.94,h,v-1.17,0,shadow],[u,y-2.8,v,1.47,i%3?rock:shadow],
      [u,y-1.27,v,1.27,i%2?rim:rock]],5,.53*i);
  }
}

function palm(draw,x,y,z,k,lean){
  const {stack,tri}=draw;
  const crown=[x+lean*k,y+4.38*k,z+.33*k];
  stack([[x,y-.12,z,.45*k,0x803f3f],[x+lean*k*.34,y+2.31*k,z,.31*k,0xae5e43],
    [crown[0],crown[1]-.28*k,crown[2],.24*k,0xe58047],
    [crown[0],crown[1],crown[2],.53*k,0x73423f]],6);
  const greens=[0x069974,0x26c474,0xb3eb64,0x70d55d];
  for(let j=0;j<9;j++){
    const angle=turn*j/9+.45;
    const ct=cos(angle),st=sin(angle);
    const at=(radius,h,side=0)=>[crown[0]+k*(ct*radius-st*side),crown[1]+k*h,crown[2]+k*(st*radius+ct*side)];
    const high=j%2,stem=at(0,0),tip=at(high?2.63:3.27,high?.22:-1.14);
    const spine=at(1.45,high?1.54:.75);
    const left=at(1.47,high?1.05:.31,-.74),right=at(1.47,high?.96:.15,.68);
    const shade=greens[high?1:0],light=greens[high?2:3];
    tri(stem,spine,left,light);tri(tip,left,spine,light);
    tri(stem,right,spine,shade);tri(tip,spine,right,shade);
    tri(stem,left,tip,0x06765c);tri(stem,tip,right,0x0f9161);
  }
  for(const s of ends)jewel(draw,crown[0]+s*.43*k,crown[1]-.29*k,crown[2]+.52*k,.43*k,.57*k,[berry,rose,0xff7591,0xffab7e]);
}

function beach(draw){
  const {stack}=draw;
  for(const s of ends){
    // Cut away the inside edges at the south corners. The camera never has
    // to pass through a wide leaf when Pip hugs either side of the deck.
    for(const [dx,z,k,y] of [[15.84,-5.73,1.09,.2],[18.35,-.43,.79,-.32],[18.61,5.46,.88,-.84]]){
      const x=s*(dx+2.75);
      stack([[x+s,-5.38,z,0,deep],[x,y-.8,z,2.94,0x1b6860],
        [x,y-.42,z,2.99,0x20c0ab],[x,y,z,2.74,0xffc378]],7);
      palm(draw,x,y,z,k,s*1.11);
      for(const side of ends){
        const u=x+side*1.32,v=z+.85;
        stack([[u,y,v,.82,0x138358],[u,y+.72,v,.77,0x28b86b],
          [u,y+1.24,v,.39,0x8cdb4e]],5);
        jewel(draw,u+.33,y+1.27,v+.26,.42,.58,[0xed5673,0x993150,pink,0xffbd75]);
      }
    }
    // A sliver of beach and a few broad leaves mark the front corners.
    for(const z of [3.57,6.64]){
      const x=s*17.06;
      stack([[x,-3,z,0,deep],[x,-.61,z,1.97,0x008373],[x,-.12,z,1.66,0xfeb473]],6);
      for(let i=-1;i<=1;i++)stack([[x,0,z,.34,teal],
        [x+i*.4,.77,z+i*.25,.35,i?0x29bd74:0x0e9063],
        [x+i*1.11,1.51-i*i*.43,z+i*.49,0,i?0x7ce459:0xbcf072]],4);
    }
  }
}

// A shallow lagoon wraps the palm islands. White crests face inward
// toward the beach, below the playable lip, so no wave looks like a jump.
function breakers(draw){
  const {stack,quad}=draw;
  for(const s of ends){
    const q=(x,y,z)=>[x*s,y,z];
    const sea=0x009dab,aqua=0x21caba,crest=0xa1ffff;
    stack([q(18,-10,1).concat(0,deep),q(18,-3.7,1).concat(12,0x085578,13),
      q(18,-2.8,1).concat(12.3,sea,13),q(18,-2.7,1).concat(11.78,aqua,12.56),
      q(18,-2.6,1).concat(10.8,0x52ead1,11.96)],10);
    for(let j=0;j<4;j++){
      let last;
      const fx=16.05+2.57*j,depth=-5.03+j*1.1;
      for(let i=0;i<=9;i++){
        const a=i*.698,h=Math.max(0,sin(i*PI/9))*(.53+.16*cos(2.3*i+j));
        const x=fx+.64*sin(a*2+j),z=depth+1.54*i;
        const row=[[1.31,-2.61],[.36,-2.59+h],[0,-2.49+h],[-.34,-2.54+h],[-.82,-2.62]];
        const points=row.map(([u,y])=>q(x+u,y,z));
        if(last)for(let k=0;k<4;k++){
          const c=[sea,crest,white,teal][k];
          const [a,b,d,e]=[last[k],last[k+1],points[k+1],points[k]];
          if(s>0)quad(a,b,d,e,c);else quad(a,e,d,b,c);
        }
        last=points;
      }
    }
  }
}

function crystal(draw,x,y,z,r,h,sway){
  draw.stack([[x,y,z,r*.7,0x164866],[x+sway*.5,y+h*.73,z,r,[0x307e99,0x378fa7,0x6ab5cc,0x2c677f]],
    [x+sway,y+h,z-.26*r,0,[0x72c3d9,0xb1dce2,0xcfe9eb,0x4a94b2]]],5,.24);
}

function glacial(draw){
  const {stack}=draw;
  for(const [x,z,k] of [[-36.5,-16.07,.7],[-38.52,-24.7,1.15],[-36.9,-33.26,.8],
    [-26.32,-40.74,.95],[-17.33,-40.16,.67],[-5.47,-38.11,.23]]){
    const y=1.65,r=4*k;
    stack([[x,-8,z,0,ink],[x,y-.75,z,r,0x0c7194],
      [x,y-.5,z,r*1.07,0x5095b4],[x,y,z,r*.98,0xb6dbe2]],7);
    if(x===-26.32)continue; // the harp stands here
    crystal(draw,x,y,z,1.79*k,10.94*k,-2.33*k);
    crystal(draw,x-1.75*k,y,z+.54*k,1.1*k,4.78*k,-2.14*k);
    crystal(draw,x+1.67*k,y,z+.83*k,1.02*k,6.65*k,1.43*k);
    crystal(draw,x,y,z+2.41*k,1.23*k,3.69*k,.46*k);
  }
  for(const [x,z,k] of [[-39,-56,1.4],[-29,-48,1],[-46,-24,.86],[-50,-38,1.18]]){
    stack([[x,-12,z,0,deep],[x-2,0,z,10*k,0x186384],
      [x,9*k,z,6.21*k,0x5596b7],[x,10*k,z,6.31*k,0x88bad2],
      [x-1,16*k,z,2.7*k,0xc2dbe3],[x-2,18*k,z,0,0xc2dbe3]],6);
  }
}

const cones=[[44,-53,1.48],[29.5,-48,1],[50,-33,.93]];
function volcanic(draw){
  const {stack}=draw;
  const ash=0x271f36,stone=0x3c2236,slag=0x633041,heat=0xff602e,hot=0xffb45e;
  // Streams of molten rock run in the seams between obsidian pinnacles.
  for(const [x,z,k] of [[36,-16,.74],[38.44,-24.59,1.13],[37.44,-33,.86],
    [22.5,-40.3,.78],[16.88,-39.52,.4],[5.47,-38.11,.23]]){
    stack([[x,-7,z,0,ash],[x,1.2,z,3.84*k,stone],[x,1.43,z,3.93*k,heat],[x,1.7,z,3.76*k,hot]],7);
    if(x===22.5)continue; // the horns stand here
    for(let i=-1;i<=1;i++){
      const u=x+i*1.88*k,v=z+1.15*i*i*k,h=(i>0?4.61:i?3.5:7.35)*k;
      stack([[u,1.17,v,1.64*k,ash],[u,1.7+h*.51,v,1.44*k,i?stone:ash],
        [u,1.93+h*.51,v,1.5*k,heat],[u+.25*i,1.38+h,v,1.31*k,i?ash:stone],
        [u+.25*i,1.7+h,v,1.13*k,slag]],5,.38);
    }
  }
  for(const [x,z,k] of cones){
    const q=(px,y,pz,r,c)=>[x+k*px,y*k,z+pz*k,r*k,c];
    stack([q(0,-12,0,0,ash),q(0,-1,0,10.82,stone),q(.72,8,0,6.95,slag),
      q(.72,12.36,0,4.24,stone),q(.72,12.73,0,4.29,heat),q(.72,13.03,0,4,hot)],8);
  }
  torrents(draw);
}

// The inside face of each cone bleeds lava over three ledges. Keep the
// travel path identical for the static seams and the falling highlights.
const falls=[];
for(const [x,z,k] of cones)for(let i=-1;i<=1;i++){
  const a=PI/2+i*PI/4;
  falls.push({x:x+k*.72,z,k,dx:cos(a),dz:sin(a),w:i?.72:1.46});
}
for(const [x,z,k] of [[38.44,-24.59,1.13],[37.44,-33,.86]])
  falls.push({x,z,k,dx:0,dz:1,w:.94,small:true});
for(const x of [17.34,24.83,29.74])
  falls.push({x,z:-14.44,k:1,dx:0,dz:1,w:x>20?.92:1.26,lip:true});

function flow(f,p,u,offset=0,out){
  const {x,z,k,dx,dz,w,small,lip}=f;
  const y=lip?1.63-11*p:small?9.11-13.7*p:13.09-19.21*p;
  const r=offset+(lip?.08+.4*p:small?1.34+Math.min(p*3.8,1.64):4.04+Math.min(p,.27)*10.73+Math.max(0,p-.27)*7.8);
  const side=w*(u*(1+.63*p)+.31*sin(9*p));
  const a=x+k*(r*dx-side*dz),b=k*y,c=z+k*(r*dz+side*dx);
  return out?out.set(a,b,c):[a,b,c];
}
function torrents(draw){
  const stops=[0,.13,.27,.46,.64,.79,1];
  for(const f of falls){
    for(let i=1;i<stops.length;i++){
      const p=stops[i-1],q=stops[i];
      for(const [a,b,c] of [[-1,-.63,0xc74c2d],[-.63,.14,0xed772e],[.14,.65,0xd75421],[.65,1,0x993328]]){
        draw.quad(flow(f,q,b),flow(f,q,a),flow(f,p,a),flow(f,p,b),c);
      }
    }
    // A chipped, cooling crust at the edge of the island. Leave the
    // ramp and thresholds untouched, including the bright gate bars.
    if(f.lip)for(const s of ends){
      const x=f.x+s*(f.w+.63),z=f.z;
      draw.stack([[x+s*.36,-3.13,z-.56,0,night],[x,.61,z-.16,1.07,0x332032],
        [x,1.33,z-.31,.96,0x572b3b],[x,1.76,z-.46,.77,0x7a3937]],5);
    }
  }
}

// One reusable batch of hot streaks. The long strokes are falling rock,
// the small chips rise on the updraft. All are behind the playable rim.
function firelight(){
  const chip=batch('Cinder',draw=>jewel(draw,0,0,0,1,1,
    [0xff8627,0xffcb4b,0xffae33,0xffefac]),bright);
  const mesh=new T.InstancedMesh(chip.geometry,bright,falls.length*6);
  mesh.name='Lava falls';
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.boundingSphere=new T.Sphere(new T.Vector3(36,6,-37),46);
  const pose=new T.Object3D();
  let still=false;
  function update(t,reduce,z,overview,x){
    mesh.visible=!overview&&x>-9&&z>-41;
    if(!mesh.visible||reduce&&still)return;
    still=reduce;
    let n=0;
    for(let j=0;j<falls.length;j++){
      const f=falls[j],k=f.k;
      if(!reduce&&f.lip&&z<-18)continue;
      if(!reduce&&Math.abs(f.x-x)>44)continue;
      for(let i=0;i<6;i++){
        const phase=((reduce?0:t)/(i<3?1.54:2.6)+i*.373+j*.67)%1;
        const fade=k*min(1,phase*9,(1-phase)*6);
        if(i<3){
          const p=phase*(.6+.4*phase);
          flow(f,p,(i-1)*.49,.082,pose.position);
          pose.rotation.set(f.lip?0:-.42,0,f.dx*.48,'ZXY');
          pose.scale.set(fade*f.w*.132,fade*(i===1?1.6:.94),fade*.117);
        }else{
          const angle=i*2.4+j;
          const pos=flow(f,f.lip?.44:f.small?.69:.57,.71*sin(angle),1.1,pose.position);
          pos.x+=k*phase*2.7*cos(angle);
          pos.y+=phase*(f.lip?4.55:9.34)*k;
          pos.z+=phase*2.34;
          pose.rotation.set(phase*4,0,angle+phase*6);
          pose.scale.setScalar(fade*(i===4?.26:.16));
        }
        pose.updateMatrix();
        mesh.setMatrixAt(n++,pose.matrix);
      }
    }
    mesh.count=n;
    mesh.instanceMatrix.needsUpdate=true;
  }
  return {mesh,update};
}

const night=0x231740,amethyst=0x5d3990,iris=0x9c64df,rimLight=0xffbb84;
const twinkle=[[0,1],[.23,.24],[.79,0],[.23,-.24],[0,-1],[-.23,-.24],[-.79,0],[-.23,.24]];
function sparkle({cut},x,y,z,r,c){
  cut(twinkle.map(([a,b])=>[x+r*a,y+r*b]),z,.1*r,c,iris);
}

// Three vaulted niches, one for each stolen voice. The centre is Kit;
// Otto and Nell face their own islands, regardless of rescue order.
export const niches=[0,-7.85,7.85];

// Profiles in the singer's local XY plane. Kit's forked frond, Otto's
// cut ice and Nell's flame also fit the small locks at either bridge.
// Each stroke is [x, y, width, height, angle, highlight].
export const voiceMotifs=[
  [[-.32,.24,.77,.33,-.50],[.265,.31,.72,.36,.78]],
  [[0,.29,.62,.62,PI/4],[0,.31,.26,.26,PI/4,true]],
  [[-.29,.22,.33,.57,.56],[.06,.31,.37,.84,-.32],[.33,.17,.28,.48,-.64],
    [0,.16,.265,.33,PI/4,true]]
];

function crest({cut},index){
  // Stamp the front below the lintel so even the central niche reads.
  let z=1.28;
  for(const [x,y,w,h,a,gleam] of voiceMotifs[index]){
    const points=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[
      1.42*(x+(u*w*cos(a)-v*h*sin(a))*.5),
      -1.58+1.42*(y+(v*h*cos(a)+u*w*sin(a))*.5)
    ]);
    cut(points,z,gleam?.06:.35,gleam?white:night,night);
    z+=.025;
  }
}

function royal(draw){
  const {stack,cut}=draw;
  for(const [i,x] of niches.entries()){
    const arch=[[-4.17,-1],[-4.17,5.46],[-3.21,7.57],[0,10.32],[3.21,7.57],[4.17,5.46],[4.17,-1]];
    for(const [k,z,c] of [[1,-56,amethyst],[.93,-55.8,iris],[.86,-55.6,night]]){
      cut(arch.map(([a,b])=>[x+a*k,3.5+b*k]),z,k===1?2:.22,c,night);
    }
    const h=i?9.69:8.81;
    cut([[x-.15,6],[x+.15,6],[x+.15,h],[x-.15,h]],-55.32,.12,iris);
    for(const side of ends){
      for(const [u,y,r] of [[2.6,5.23,.23],[2.14,7.15,.41],[2.6,8.25,.18],[1.95,9.41,.16]])
        sparkle(draw,x+u*side,y,-55.33,r,y>6?voiceColors[i]:iris);
    }
    if(i)sparkle(draw,x,10.62,-55.29,1.08,voiceColors[i]);
  }
  // Separate the floating roofs from their columns by a sliver of sky.
  for(const s of ends){
    for(const [x,z,h,k] of [[4,-54.47,8.84,.72],[12.38,-54.12,13,1],[15.47,-52.5,8.63,.87]]){
      const u=x*s;
      stack([[u,-6,z,0,night],[u,3,z,1.47*k,night],[u,h-1.7,z,1.19*k,amethyst],
        [u,h-1.58,z,1.24*k,iris],[u,h-.71,z,1.36*k,night],[u,h-.5,z,1.29*k,rimLight]],6);
      stack([[u,h+.13,z,1.18*k,night],[u,h+.76,z,1.13*k,amethyst],[u,h+.91,z,1.14*k,iris],
        [u,h+3.76*k,z,0,night]],6);
      jewel(draw,u,h+.52,z+.99*k,.48*k,.79*k,[berry,rose,pink,white]);
    }
    // Floating moons and stars run down the outside of the safe lanes.
    for(const [x,z,y,k] of [[17.51,-48.73,7.52,1.29],[17.72,-42.61,6.15,.98],[17.36,-36.81,4.28,.73]]){
      const u=x*s;
      stack([[u,-5,z,0,night],[u,2.17,z,1.74*k,amethyst],[u,y-1.1*k,z,1.46*k,night],
        [u,y-.98*k,z,1.49*k,iris],[u,y-.57*k,z,1.19*k,amethyst],[u,y-.46*k,z,1.36*k,rimLight]],6);
      const moon=[[-1.21,2.33],[-1.49,.94],[-.94,.14],[0,-.19],[.94,.14],[1.49,.94],
        [1.21,2.33],[.87,1.05],[0,.59],[-.87,1.05]];
      cut(moon.map(([a,b])=>[u+a*k,y+b*k]),z,.61*k,rimLight,berry);
      sparkle(draw,u,y+2.15*k,z+.06,k,white);
      jewel(draw,u,y-1.69*k,z+1.17*k,.45*k,.73*k,[iris,pink,white,rose]);
    }
  }
  // The keeper's crown hangs above the bells, leaving a dark recess
  // directly behind the small, bright face of the hovering wizard.
  const outline=[[-5,.38],[-7.54,9.02],[-3.05,6.28],[0,10.84],[3.05,6.28],[7.54,9.02],[5,.38]];
  const face=(pts,z,c,d=.19,e=berry)=>cut(pts.map(([x,y])=>[.71*x,8.51+.51*y]),z,d,c,e);
  for(const [k,z,c] of [[1,-53,night],[.92,-52.83,rose],[.81,-52.67,white],[.75,-52.5,rimLight]])
    face(outline.map(([x,y])=>[x*k,4.98+(y-4.98)*k]),z,c,k===1?2.69:.2,k===1?amethyst:berry);
  for(const s of ends){
    face([[.37*s,4.36],[2.94*s,5.84],[2.47*s,3.84]],-52.41,night);
    sparkle(draw,s*5.3,13.25,-53.15,.69,pink);
  }
  face([[-2.2,3.59],[-1.13,3.13],[0,3.53],[1.13,3.13],[2.2,3.59],[1.13,2.27],[0,2.69],[-1.13,2.27]],-52.41,night);
  face([[-5.14,-.57],[5.14,-.57],[5.33,.14],[-5.33,.14]],-52.6,rose,.91,berry);
  sparkle(draw,0,11.98,-52.34,.61,white);
}

function chime(draw,index,open){
  const {stack,cut}=draw;
  const light=voiceColors[index];
  const shell=open?light:0x794e94,trim=open?white:iris;
  stack([[0,-2.87,0,.18,night],[0,-2.53,0,.43,trim],[0,-2.25,0,.24,light],
    [0,-2.23,0,1.52,night],[0,-1.97,0,1.64,trim],[0,-1.77,0,1.57,shell],
    [0,-1.68,0,1.25,night],[0,-.67,0,1.02,shell],[0,-.31,0,.57,trim],
    [0,-.27,0,.26,night],[0,.02,0,.25,shell]],8);
  if(!open){
    for(const d of ends)cut([[-1.27,-2.16],[-.89,-2.46],[1.24,-.58],[.9,-.26]]
      .map(([x,y])=>[x*d,y]),1.58,.23,night);
    jewel(draw,0,-1.33,1.69,.51,.66,[berry,rose,pink,light]);
  }else{
    crest(draw,index);
    for(const s of ends){
      cut([[1.01,-.94],[2.36,-.25],[2,-.99],[1.51,-1.1],[1.99,-1.21],[1.53,-1.63],[1.06,-1.48]]
        .map(([x,y])=>[x*s,y]),.34,.38,white,light);
    }
  }
}

// The island's instrument and the matching bell are silenced by the
// same crossed bands. The clasp comes off here as the note flies home.
function binding(draw,x,y,z,k,index){
  for(const s of ends){
    const corners=[[-1.62,-.87],[-1.36,-1.34],[1.62,.87],[1.36,1.34]];
    draw.cut(corners.map(([u,v])=>[x+u*k*s,y+v*k]),z+s*.037,.17,night,amethyst);
  }
  jewel(draw,x,y,z+.12,.58*k,.72*k,[berry,rose,pink,voiceColors[index]]);
}

// A scallop's seven ribs form a fan of pipes. Kit's pearl rises out
// of the clasp when the Beach starts to sing.
function shells(draw,free){
  const {cut}=draw;
  for(const s of ends){
    const x=s*17.88;
    for(let i=-3;i<=3;i++){
      const angle=i*.322,len=3.46-i*i*.068,z=.18-Math.abs(i)*.17;
      const rim=[[-.44,len-.29],[-.32,len],[.29,len],[.44,len-.29],[.13,0],[-.13,0]];
      const rotate=(u,v)=>[x+u*cos(angle)+v*sin(angle),u*-sin(angle)+v*cos(angle)];
      cut(rim.map(([u,v])=>rotate(u,v)),z,.62,i%2?0xef9569:0xffbf88,0xb76556);
      cut([[-.16,len-.54],[.16,len-.54],[.16,len-.25],[-.16,len-.25]]
        .map(([u,v])=>rotate(u,v)),z+.04,.06,free?white:0x623342);
    }
    cut([[-1.52,1.41],[-1.34,.49],[-.82,0],[.82,0],[1.34,.49],[1.52,1.41],[0,1.06]]
      .map(([u,v])=>[x+u,v]),.36,.89,teal,ink);
    if(free)jewel(draw,x,1.77,.69,.68,.78,[teal,mint,white,voiceColors[0]]);
    else binding(draw,x,1.37,.58,.88,0);
  }
}

function harp(draw,free){
  const {cut}=draw;
  const line=free?white:0x99d2dc;
  cut([[-3.11,6.29],[-1.56,4.65],[.29,4.53],[3.17,5.23],[2.11,.27],[1.17,.43]],-.36,.81,0x173655,ink);
  for(let i=0;i<6;i++){
    const x=-2.2+.82*i,top=4.69+Math.max(0,2-i)**2*.26+Math.max(0,i-3)*.32;
    const base=3.92-.75*i;
    cut([[x-.088,top],[x+.088,top],[x+.088,base],[x-.088,base]],.15,.19,line,teal);
  }
  const ice=0x6ab4cb,shade=0x236987;
  cut([[-3.83,6.24],[-3.19,7.63],[-1.22,5.52],[.53,5.39],[2.85,6.57],[3.41,5.63],
    [1.17,4.41],[-1.71,4.37]],.72,1.62,ice,shade);
  cut([[1.7,.15],[2.62,5.96],[3.9,7.13],[3.66,5.03],[2.99,.39]],.81,1.84,0x57a5c5,shade);
  cut([[-3.78,6.62],[2.65,.79],[2.94,0],[-1.37,0],[-1.72,1.32],[-3.27,4.62]],.88,1.92,shade,0x17445f);
  cut([[-3.63,6.19],[2.25,.68],[.43,1.18],[-3.17,4.84]],.95,.18,ice,shade);
  cut([[-3.17,7.31],[-1.11,5.36],[.49,5.23],[2.65,6.21],[1.14,4.87],[-1.42,4.93]],
    .77,.18,free?white:0xb5e2eb);
  if(free){
    for(const s of ends)sparkle(draw,s*1.56,3.22-s*.57,1.13,.46,white);
    jewel(draw,.64,1.08,1.07,.59,.74,[shade,ice,white,voiceColors[1]]);
  }else binding(draw,.47,2.43,1.07,1.21,1);
}

function horns(draw,free){
  const copper=0xce5632,ember=0xfa803a,coal=0x472435,gold=0xffbf73;
  for(let i=-1;i<=1;i++){
    const x=i*1.7,v=i*i*.7,h=i?4.04+i*.59:6.28;
    const pipe=(dx,y,r,c)=>[x+i*dx,y,v,r,c];
    const lip=x+i*.95;
    draw.stack([pipe(0,0,.73,coal),pipe(0,.64,.87,0x872d36),pipe(0,1.05,.65,ember),
      pipe(.19,h-1.96,.61,coal),pipe(.24,h-1.79,.71,copper),pipe(.34,h-1.1,.69,0x802938),
      pipe(.95,h-.17,1.34,ember),pipe(.95,h,1.37,gold),pipe(.95,h+.01,1.05,free?gold:copper),
      pipe(.95,h+.02,.86,free?white:coal)],8);
    if(free)jewel(draw,lip,h+.34,v,.52,.98,[copper,ember,gold,white]);
  }
  if(!free)binding(draw,0,2.05,1.54,1.5,2);
}

function instruments(root){
  const parts=[['Shell pipes',shells,0,.21,-4.16],['Crystal harp',harp,-26.32,1.65,-40.74],
    ['Lava horns',horns,22.5,1.7,-40.3]].map(([name,build,x,y,z])=>{
    const mesh=batch(name,draw=>build(draw,false));
    const free=batch(name,draw=>build(draw,true));
    mesh.position.set(x,y,z);
    if(build===harp)mesh.scale.y=.88;
    root.add(mesh);
    return {mesh,height:mesh.scale.y,locked:mesh.geometry,free:free.geometry};
  });
  return (t,mask,reduce,overview,last,at)=>{
    for(let i=0;i<parts.length;i++){
      const {mesh,height,locked,free}=parts[i],saved=mask&(1<<i);
      mesh.visible=!overview;
      mesh.geometry=saved?free:locked;
      const age=t-at;
      const chime=saved&&!reduce&&i===last&&age>=0&&age<.9?sin(age*PI/.3)*(1-age/.9):0;
      mesh.scale.y=height*(1+.146*chime);
    }
  };
}

// Only a fresh rescue sends a note across the gap. Reloads and reduced
// motion restore the same three bells directly from the rescue mask.
function songNote(color){
  const note=batch('Returning voice',({cut})=>{
    const quaver=[[-.14,-.34],[-.14,1.04],[.92,.69],[.92,.21],[.26,.39],[.26,-.73],
      [-.04,-1.01],[-.67,-1.01],[-.92,-.73],[-.92,-.42],[-.62,-.21],[-.3,-.21]];
    cut(quaver.map(([x,y])=>[1.26*x,1.26*y]),0,.29,night,amethyst);
    cut(quaver,.05,.09,color,rimLight);
    for(const s of ends)cut(twinkle.map(([x,y])=>[1.28*s+x*.32,.33*s+y*.32]),0,.11,white,iris);
  },bright);
  return note.geometry;
}

function belfry(){
  const root=new T.Group();
  root.name='Crown Peak';
  root.position.z=yard.last.z-yard.last.d/2+52;
  const notes=[...voiceColors,goldNote].map(songNote),note=new T.Mesh(notes[0],bright);
  note.name='Returning voice';
  note.visible=false;
  root.add(batch('The silent court',royal),note);
  const bells=niches.map((x,i)=>{
    const mute=batch('Bound bell',draw=>chime(draw,i,false));
    const free=batch('Singing bell',draw=>chime(draw,i,true));
    const hinge=new T.Mesh(mute.geometry,lit);
    hinge.position.set(x,i?8.07:8.27,-53.94);
    if(!i)hinge.scale.setScalar(.8);
    root.add(hinge);
    return {mute,free,hinge};
  });
  function update(t,mask,reduce,last,at,departed,{golden,origin}){
    const elapsed=at?t-at:Infinity;
    note.visible=false;
    for(let i=0;i<bells.length;i++){
      const {hinge,free,mute}=bells[i];
      hinge.visible=!departed;
      const ringing=!reduce&&last===i&&elapsed>=0&&!!(mask&(1<<i));
      const traveling=ringing&&elapsed<1.62;
      const awake=(mask&(1<<i))&&!traveling;
      if(traveling){
        const p=yard.decks[i],q=elapsed/1.62;
        // Hold the note near its singer for the first beat. A linear
        // launch takes it behind the score before the bell can answer.
        const flight=origin?q*q*(2-q):q,u=flight*flight*(3-2*flight);
        note.geometry=notes[golden&(1<<i)?3:i];
        note.visible=true;
        const start=origin||{x:p.bx,y:p.y+2.25,z:p.bz,size:0};
        const hold=1-min(1,q*5),arc=origin?1.55:3.98;
        note.position.set(start.x*(1-u)+hinge.position.x*u,
          start.y*(1-u)+(hinge.position.y-1.12)*u+arc*sin(PI*flight),
          (start.z-root.position.z)*(1-u)+(hinge.position.z+1.97)*u);
        note.rotation.set(-.32,(origin?.tilt.y||0)*hold,(origin?.tilt.z||0)*hold+.28*sin(3*PI*q));
        note.scale.setScalar(min(1-(1-start.size)*hold,(1-q)*9)*(1+u*.67));
      }
      hinge.geometry=awake?free.geometry:mute.geometry;
      hinge.name=awake?free.name:mute.name;
      const swing=ringing&&elapsed<2.42?.49*sin(PI*(elapsed-1.62)/.8):0;
      hinge.rotation.z=awake&&!reduce?(.26+swing)*sin(PI*t*111/60-i*1.87):0;
    }
  }
  return {root,note,update};
}

export function makeIslands(){
  const root=new T.Group(),embers=firelight();
  root.name='The high islands';
  const crown=belfry(),play=instruments(root);
  const surf=batch('Whitecaps',breakers);
  const peaks=batch('Ice peaks',glacial),lava=batch('Lava fields',volcanic);
  root.add(surf,batch('Island roots',draw=>{
    for(const p of yard.decks)if(p.type==='court')shelf(draw,p);
    beach(draw);
  }),peaks,lava,crown.root,embers.mesh);
  return {root,note:crown.note,update(t,mask,reduce,z,overview,x,last,at,departed=false,flight={}){
    crown.update(t,mask,reduce,last,at,departed,flight);
    play(t,mask,reduce,overview,last,at);
    embers.update(t,reduce,z,overview,x);
    // The volcano craters and snowy peaks read as extra destinations
    // from overhead. Leave only the playable land and the belfry on the map.
    peaks.visible=lava.visible=!overview;
    surf.visible=z> -17||overview;
    const wave=reduce?0:sin(t*1.94);
    surf.scale.x=1+wave*.013;
    surf.position.y=wave*.13;
    surf.position.z=reduce?0:.22*cos(t*1.94);
  }};
}
