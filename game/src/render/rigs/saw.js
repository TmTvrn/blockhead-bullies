import {classic,glacier} from '../../core/palette.js';
import {clampSym,wrapAngle} from '../../core/math.js';
import {registerMask} from '../faces.js';
import {
  PI,sin,cos,max,half,sides,ease,recoil,ice,snow,ink,iceBlade
} from './builder.js';

registerMask('saw',{ // One lazy lid, one raised brow and a grin that climbs up his cheek
  eyes:['low','peak'],tense:['blade','hook'],side:1,gasp:3,
  teeth:[-35,-19,-21,-20,-13,-14,-1,-21,11,-10,22,-14,45,6,36,-22,21,-23,7,-37,-7,-28,-20,-33]
});

export function buildSaw(part,body,face,element){
  const frozen=element==='frost';
  const palette=frozen?glacier:classic;
  // Dasher is a sprinter. His wheels sit on a narrow waist, crest and
  // boot blades rake back, and the feet disappear as he folds into a roll.
  const hull=part(body,({drum,box})=>{
    drum(palette.red,0,-.24,0,.438,.785,.608,8);
    drum(palette.red,0,.267,0,.785,.538,.411,8);
    drum(ink,0,.492,0,.532,.482,.064,8);
    for(const s of sides){
      box(palette.blue,s*.811,.133,0,.373,.44,.54);
      drum(palette.blue,s*1.246,.133,0,.19,.19,.66,8,0,0,half);
    }
  });
  const head=part(hull,({box,poly})=>{
    box(palette.gold,0,0,0,.91,.91,.91);
    if(frozen){
      // One swept fin, broad enough to read above the wheels edge-on.
      poly(palette.blue,[-.293,.353,.476,.68,.92,.927,.448,.331],-.168,.336,0,0,0,half);
      poly(ice,[-.293,.353,.476,.68,.92,.927,.479,.869],-.168,.336,0,0,0,half);
    }else{
      // One raked fin, short and low. He thinks it makes him faster.
      poly(palette.red,[-.34,.42,.33,.42,.78,.76,.14,.68],-.13,.26,0,0,0,half);
      box(ink,0,.46,.02,.62,.04,.62);
    }
  },0,.92,.138);
  const act=face(head,.91);
  const wheels=sides.map(d=>{
    const leg=part(hull,({box,shell})=>{
      box(palette.red,0,-.21,0,.243,.505,.267,0,0,.218*d);
      shell([[-.579,.19,.408,palette.blue,.115],[-.44,.193,.383,palette.blue,.088],[-.306,.133,.237,palette.blue,-.022]]);
      if(frozen)box(snow,0,-.621,.102,.109,.101,.904);
    },.339*d,-.47);
    const blade=part(hull,({drum,poly,box})=>{
      if(frozen)return iceBlade({drum,poly},9,1.099);
      // Gold only at the rim. Ink and red inside keep the wheel apart from
      // the head, and ten big teeth still count at thumbnail size.
      const rim=[];
      for(let i=0;i<10;i++){
        const a=i*PI/5;
        rim.push(.86*cos(a),.86*sin(a),1.12*cos(a+.42),1.12*sin(a+.42),.9*cos(a+.47),.9*sin(a+.47));
      }
      poly(palette.gold,rim,0,.17,-.085,0,0,half);
      drum(ink,0,0,0,.745,.745,.21,10,0,0,half);
      drum(palette.red,0,0,0,.55,.55,.27,8,0,0,half);
      drum(palette.gold,0,0,0,.2,.2,.34,6,0,0,half);
      // A single notch makes the spin visible on a flat plate.
      box(ink,0,.4,0,.28,.2,.13);
    },1.603*d,.133);
    return {leg,blade,d};
  });
  return (t,k,p,m,w,c)=>{
    const roll=k==='strike'||k==='dash'||k==='spin', recover=k==='recover', edge=k==='edge';
    const rev=k==='wind'?p*p:roll?1+2*p:edge?t*1.6:recover?1-(1-p)**4:0;
    const brake=recover?1-ease(p/.42):0;
    const skid=recover?recoil(p,1.5):0;
    const tuck=recover?1-ease((p-.246)/.433):max(+roll,ease((w-.32)/.6),c.tuck);
    const drive=roll?ease(p/.09):brake;
    const ready=roll?1-drive:w;
    const loose=1-tuck;
    hull.position.y=1.07+loose*(.11+.033+.047*Math.abs(sin(t*10))*m+.018*(1+sin(t*4)))+.073*Math.abs(skid);
    // At rest he leans into a race nobody else is running.
    const lean=.17*loose*(1-ready)*(edge?0:1)+.1*m*loose;
    hull.rotation.x=lean-.176*ready+.286*drive-.61*skid;
    head.rotation.set(-.179-.8*lean+.067*ready-.194*drive+.229*skid,
      -.123*sin(t*3)*loose+.488*skid,.108-.24*ready+.42*skid);
    head.position.y=.92-.104*ready+.108*drive;
    act(edge?'shock':recover&&p<.47?'shock':recover&&p<.74?'dazed':drive>.24?'wink':ready>.54?'grit':'idle');
    for(const {leg,blade,d} of wheels){
      leg.rotation.x=.3*d*loose*(1-m)*(1-ready)+d*.462*sin(t*12)*m*loose+.917*skid*d;
      leg.position.y=-.492+.514*tuck+.11*Math.abs(sin(t*12))*m*loose;
      leg.scale.y=1-tuck*.72;
      blade.position.x=d*(1.603+.147*ready-.158*drive);
      blade.position.y=.133-.094*tuck;
      blade.rotation.set(t*1.79+rev*4*PI,d*.205*loose,d*(.285*ready-.087*drive+.317*skid),'ZXY');
    }
    if(edge){
      // Nothing under him yet. The legs know, the blades do not, and he has
      // just thought to check with you. Every so often he risks a look down.
      const look=(t*.62)%1,dread=ease((look-.62)/.07)*(1-ease((look-.84)/.06));
      const you=wrapAngle(-c.yaw),sag=.05*sin(t*7);
      hull.position.y=1.42+sag;
      hull.rotation.set(-.16+.05*sin(t*9),0,.06*sin(t*11));
      head.position.y=1.0-.12*dread+.03*sin(t*31);
      head.rotation.set(-.3+.95*dread,you*(1-dread)+.5*clampSym(you,1)*dread,.1*sin(t*5));
      for(const {leg,blade,d} of wheels){
        const a=t*23+d*half;
        leg.position.y=-.5+.07*cos(a);leg.scale.y=1.12;
        leg.rotation.x=1.15*sin(a);
        blade.position.y=.133+.2*sin(t*14+d);
        blade.rotation.z=d*(.3+.22*sin(t*14+d));
      }
    }
  };
}
