// Two cut-paper layers in the shallow recess between the back wall and
// the pipes. The sunset returns from Breaker Beach, this time from inside
// the palace. No transparent layers or lights over the playing surface.
import * as T from 'three';
import {stageOrder,voiceColors} from '../core/palette.js';

const {cos,sin,PI}=Math;
const sides=[-1,1];
const ink=0x251430;
const night=new T.Color(0x17142d).toArray();
const mat=new T.MeshBasicMaterial({vertexColors:true,fog:false});

function scenery(name,draw){
  const pos=[],index=[],evening=[],dawn=[],steps=[];
  const tint=new T.Color();
  // The optional per-corner colours create broad bands of sky. All the
  // other cutouts are flat, with a second paint for their answer.
  draw((outline,z,from,to=from,beat=0)=>{
    const path=[],base=pos.length/3;
    for(const [x,y,a=from,b=to] of outline){
      path.push(new T.Vector2(x,y));
      pos.push(x,y,z);
      tint.setHex(a).toArray(evening,evening.length);
      tint.setHex(b).toArray(dawn,dawn.length);
      steps.push(beat);
    }
    for(const face of T.ShapeUtils.triangulateShape(path,[]))
      for(const i of face)index.push(i+base);
  });
  const geometry=new T.BufferGeometry();
  const color=new T.Float32BufferAttribute(evening,3);
  color.setUsage(T.DynamicDrawUsage);
  geometry.setIndex(index);
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geometry.setAttribute('color',color);
  const mesh=new T.Mesh(geometry,mat);
  mesh.name=name;
  let lastOpen=-1,lastWin=-1,lastBeat=-1;
  mesh.light=(open,win,beat)=>{
    if(open===lastOpen&&win===lastWin&&beat===lastBeat)return;
    lastOpen=open;lastWin=win;lastBeat=beat;
    for(let i=0;i<steps.length;i++){
      const change=steps[i]?Number(beat>=steps[i]):win;
      for(let j=0;j<3;j++){
        const k=i*3+j;
        color.array[k]=night[j]*(1-open)+open*(evening[k]+(dawn[k]-evening[k])*change);
      }
    }
    color.needsUpdate=true;
  };
  return mesh;
}

// Long before the curtain rises, the thin moon above Crown Peak shows
// through the pipes. Match the halo’s position when the sky opens in Fury.
function nocturne(cut){
  const violet=0x36235c,indigo=0x241840;
  cut([[-14,0,0x795083],[14,0,0x795083],[14,3.4,indigo],[-14,3.4,indigo]],-8.986);
  cut([[-14,3.4],[14,3.4],[14,6.6],[-14,6.6]],-8.986,indigo);
  for(const side of sides){
    const line=path=>path.map(([x,y])=>[x*side,y]);
    cut(line([[.29,.17],[2.71,.61],[4.53,1.31],[8,.91],[13,3.5],[14,3],[14,0],[.29,0]]),-8.954,violet);
    cut(line([[.18,.19],[3.71,.76],[5.06,.42],[4.02,.68]]),-8.938,0x9970b1);
    for(const [x,y,r] of [[1.62,1.32,.15],[2.83,2.08,.074],[3.76,1.8,.136],[5.81,2.82,.17],[8.25,3.53,.089]]){
      const h=y+(side<0?.45:0);
      cut(line([[x-r,h],[x-r*.24,h+r*.32],[x,h+r*1.61],[x+r*.24,h+r*.32],
        [x+r,h],[x+r*.24,h-r*.32],[x,h-r*1.61],[x-r*.24,h-r*.32]]),-8.906,0xcd96c5);
    }
  }
  // A shallow cutout. Avoid a full bright circle behind the first leap.
  cut([[-.35,2.63],[-.46,2.12],[-.29,1.71],[.12,1.45],[.57,1.45],[1,1.7],[.72,1.1],
    [.22,.82],[-.31,.85],[-.83,1.24],[-.94,1.82],[-.77,2.3]],-8.902,0xffb888);
  cut([[-.35,2.63],[-.46,2.12],[-.29,1.71],[.12,1.45],[.57,1.45],[1,1.7],[.52,1.18],
    [.04,1.15],[-.48,1.47],[-.65,2.08]],-8.88,0xffdfad);
}

function sunset(cut){
  const stops=[[0,0xc44e69,0xfd9a81],[1.54,0xff9465,0xecaf9f],[2.25,0xec6f75,0x80caba],
    [3.68,0x722f6e,0x367599],[6.53,0x23163d,0x2f2053]];
  for(let i=1;i<stops.length;i++){
    const a=stops[i-1],b=stops[i];
    cut([[-14,...a],[14,...a],[14,...b],[-14,...b]],-8.97);
  }
  for(const side of sides){
    const mirror=pts=>pts.map(([x,y])=>[side*x,y]);
    cut(mirror([[2.82,3.38],[5.76,3.09],[10,1.56],[14,2.51],[14,4.24],[9.11,2.98],[6.42,3.58]]),
      -8.946,0xb84377,0x48adad);
    cut(mirror([[4.55,3.09],[7.36,2.16],[9.64,1.70],[13.11,2.28],[8.9,2.03],[6.25,2.78]]),
      -8.931,0xff927c,0x85efd3);
    cut(mirror([[2.76,.23],[5.07,1.72],[6.47,.89],[8.21,2.07],[10.81,1.34],
      [13.5,2.14],[14,.13],[14,0],[2.76,0]]),-8.912,0x9f345f,0x345877);
  }
  // Only the upper half of the halo is visible behind the battlements.
  for(const [radius,z,a,b] of [[2.99,-8.888,0xffa46c,0x9cf2cd],[2.7,-8.872,0xffca87,0xffedba]]){
    cut(Array.from({length:13},(_,i)=>[radius*cos(PI*i/12),.14+radius*sin(PI*i/12)]),z,a,b);
  }
}

function coronet(cut){
  const rim=(x,y,v,peak,w,h)=>[[-x,y],[-2.14,v],[0,peak],[2.14,v],[x,y],[w,h],[-w,h]];
  cut(rim(4.8,2.57,.96,1.69,4.08,0),-8.83,ink);
  cut(rim(4.55,2.22,.78,1.49,3.94,.14),-8.79,0xffae6b);
  cut(rim(4.27,1.85,.61,1.3,3.78,.29),-8.755,0x512040);
  // The same three diamond settings as the locked bells. As each singer
  // joins in, its stone stays lit through the release of the ring.
  for(const [i,x] of [-3.39,0,3.39].entries()){
    const y=x?.91:.78;
    const gem=(w,h)=>[[x-w,y],[x,y-h],[x+w,y],[x,y+h]];
    const color=voiceColors[stageOrder[i]];
    cut(gem(.68,.58),-8.72,ink);
    cut(gem(.50,.44),-8.69,0x9e4061,color,i+1);
    cut([[x-.49,y],[x,y+.43],[x+.14,y+.12],[x-.14,y-.09]],-8.66,0xcd5e68,0xfff5d7,i+1);
  }
}

export function makeFacade(){
  const sky=scenery('Last sunset',sunset),crown=scenery('Three voices',coronet);
  const gallery=new T.Group();
  const moon=scenery('Before dawn',nocturne);
  gallery.add(moon,sky,crown);
  gallery.play=(open,win,beat,dusk)=>{
    moon.visible=!open;
    if(moon.visible)moon.light(1-dusk,0,0);
    sky.visible=open>0;
    if(sky.visible)sky.light(open,win,0);
    const rise=open*(1-win);
    crown.visible=rise>.005;
    if(!crown.visible)return;
    // Retract as one solid piece behind the organ lip. Even on the
    // halfway frame the face and the three stones retain their shapes.
    crown.position.y=.41-2.91*(1-rise);
    crown.light(1,0,beat);
  };
  return gallery;
}
